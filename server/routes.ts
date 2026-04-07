import { Router, Request, Response } from "express";
import { TableClient } from "@azure/data-tables";

// ---------------------------------------------------------------------------
// Storage helpers (replicated from api/shared/storage.ts)
// ---------------------------------------------------------------------------

export const MAX_CAPACITY = 4;

const connStr =
  process.env.AZURE_STORAGE_CONNECTION ?? process.env.AzureWebJobsStorage ?? "UseDevelopmentStorage=true";

function spacesTable(): TableClient {
  return TableClient.fromConnectionString(connStr, "Spaces");
}

function reservationsTable(): TableClient {
  return TableClient.fromConnectionString(connStr, "Reservations");
}

async function ensureDefaults(): Promise<void> {
  const tc = spacesTable();
  await tc.createTable();
  const existing = tc.listEntities();
  let count = 0;
  for await (const _ of existing) {
    count++;
    break;
  }
  if (count === 0) {
    const defaults = [
      {
        partitionKey: "space",
        rowKey: "pingpong-room",
        displayName: "Ping Pong Room",
        location: "Beijing, Building 2, Floor 1",
        slotDurationMin: 30,
        openTime: "07:00",
        closeTime: "21:00",
      },
    ];
    for (const s of defaults) {
      await tc.upsertEntity(s, "Replace");
    }
  }
}

let seeded = false;

async function ensureSeeded(): Promise<void> {
  if (!seeded) {
    await ensureDefaults();
    seeded = true;
  }
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const router = Router();

// GET /api/spaces — list spaces (seed defaults on first call)
router.get("/api/spaces", async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const tc = spacesTable();
    const result: any[] = [];
    for await (const entity of tc.listEntities()) {
      result.push({
        id: entity.rowKey,
        displayName: entity.displayName,
        location: entity.location,
        slotDurationMin: entity.slotDurationMin,
        openTime: entity.openTime,
        closeTime: entity.closeTime,
      });
    }
    res.status(200).json(result);
  } catch (err: any) {
    console.error("GET /api/spaces error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/spaces — create / upsert a space
router.post("/api/spaces", async (req: Request, res: Response) => {
  try {
    const body: any = req.body;
    const tc = spacesTable();
    await tc.createTable();
    const entity = {
      partitionKey: "space",
      rowKey: body.id,
      displayName: body.displayName,
      location: body.location ?? "",
      slotDurationMin: body.slotDurationMin ?? 30,
      openTime: body.openTime ?? "09:00",
      closeTime: body.closeTime ?? "18:00",
    };
    await tc.upsertEntity(entity, "Replace");
    res.status(201).json(body);
  } catch (err: any) {
    console.error("POST /api/spaces error:", err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reservations?date=YYYY-MM-DD — list reservations for a date
router.get("/api/reservations", async (req: Request, res: Response) => {
  try {
    const date = req.query.date as string | undefined;
    if (!date) {
      res.status(400).json({ error: "date required" });
      return;
    }

    const tc = reservationsTable();
    await tc.createTable();

    const result: any[] = [];
    for await (const entity of tc.listEntities({
      queryOptions: { filter: `PartitionKey eq '${date}'` },
    })) {
      result.push({
        id: entity.rowKey,
        spaceId: entity.spaceId,
        date: entity.partitionKey,
        startTime: entity.startTime,
        endTime: entity.endTime,
        userName: entity.userName,
        userEmail: entity.userEmail,
        partySize: (entity.partySize as number) ?? 1,
        createdAt: entity.createdAt,
      });
    }
    res.status(200).json(result);
  } catch (err: any) {
    console.error("GET /api/reservations error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reservations — create a reservation (with capacity checks)
router.post("/api/reservations", async (req: Request, res: Response) => {
  try {
    const body: any = req.body;
    const {
      spaceId,
      date,
      startTime,
      endTime,
      userName,
      userEmail,
      partySize: rawParty,
    } = body;
    const partySize = Math.max(1, Math.min(rawParty ?? 1, MAX_CAPACITY));

    if (!spaceId || !date || !startTime) {
      res.status(400).json({ error: "Missing fields" });
      return;
    }

    const tc = reservationsTable();
    await tc.createTable();

    // RowKey includes user hash to allow multiple people per slot
    const userHash = userEmail.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
    const slotKey = `${spaceId}_${startTime.replace(":", "")}`;
    const rowKey = `${slotKey}_${userHash}`;

    // Check if this user already booked this slot
    try {
      await tc.getEntity(date, rowKey);
      res.status(409).json({ error: "You already booked this slot" });
      return;
    } catch (e: any) {
      if (e.statusCode !== 404) throw e;
    }

    // Sum total people in this slot (not just row count)
    let totalPeople = 0;
    for await (const entity of tc.listEntities({
      queryOptions: {
        filter: `PartitionKey eq '${date}' and spaceId eq '${spaceId}' and startTime eq '${startTime}'`,
      },
    })) {
      totalPeople += (entity.partySize as number) ?? 1;
    }
    if (totalPeople + partySize > MAX_CAPACITY) {
      const spotsLeft = MAX_CAPACITY - totalPeople;
      res.status(409).json({
        error:
          spotsLeft > 0
            ? `Only ${spotsLeft} spot(s) left, but you requested ${partySize}.`
            : `Slot full (max ${MAX_CAPACITY} people per slot)`,
      });
      return;
    }

    const entity = {
      partitionKey: date,
      rowKey,
      spaceId,
      startTime,
      endTime,
      userName,
      userEmail,
      partySize,
      createdAt: new Date().toISOString(),
    };
    await tc.createEntity(entity);
    res.status(201).json({ id: rowKey, ...body, createdAt: entity.createdAt });
  } catch (err: any) {
    console.error("POST /api/reservations error:", err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/reservations/:id?date=YYYY-MM-DD — cancel a reservation
router.delete("/api/reservations/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const date = req.query.date as string | undefined;
    if (!id || !date) {
      res.status(400).json({ error: "id and date required" });
      return;
    }

    const tc = reservationsTable();
    try {
      await tc.deleteEntity(date, id);
    } catch (e: any) {
      if (e.statusCode === 404) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      throw e;
    }
    res.sendStatus(204);
  } catch (err: any) {
    console.error("DELETE /api/reservations/:id error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
