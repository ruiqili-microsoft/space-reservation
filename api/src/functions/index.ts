import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import {
  TableClient,
} from "@azure/data-tables";

// ── Constants ────────────────────────────────────────────────────────
const MAX_CAPACITY = 4;

// ── Storage helpers ──────────────────────────────────────────────────
const connStr =
  process.env.AzureWebJobsStorage ?? "UseDevelopmentStorage=true";

function spacesTable(): TableClient {
  return TableClient.fromConnectionString(connStr, "Spaces");
}

function reservationsTable(): TableClient {
  return TableClient.fromConnectionString(connStr, "Reservations");
}

// ── Seed default spaces if table is empty ────────────────────────────
async function ensureDefaults() {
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

// ── GET /api/spaces ──────────────────────────────────────────────────
async function getSpaces(
  req: HttpRequest,
  ctx: InvocationContext
): Promise<HttpResponseInit> {
  if (!seeded) {
    await ensureDefaults();
    seeded = true;
  }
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
  return { jsonBody: result };
}

app.http("spaces-get", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "spaces",
  handler: getSpaces,
});

// ── POST /api/spaces ─────────────────────────────────────────────────
async function createSpace(
  req: HttpRequest,
  ctx: InvocationContext
): Promise<HttpResponseInit> {
  const body: any = await req.json();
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
  return { status: 201, jsonBody: body };
}

app.http("spaces-create", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "spaces",
  handler: createSpace,
});

// ── GET /api/reservations?date=YYYY-MM-DD ────────────────────────────
async function getReservations(
  req: HttpRequest,
  ctx: InvocationContext
): Promise<HttpResponseInit> {
  const date = req.query.get("date");
  if (!date) return { status: 400, jsonBody: { error: "date required" } };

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
  return { jsonBody: result };
}

app.http("reservations-get", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "reservations",
  handler: getReservations,
});

// ── POST /api/reservations ───────────────────────────────────────────
async function bookReservation(
  req: HttpRequest,
  ctx: InvocationContext
): Promise<HttpResponseInit> {
  const body: any = await req.json();
  const { spaceId, date, startTime, endTime, userName, userEmail, partySize: rawParty } = body;
  const partySize = Math.max(1, Math.min(rawParty ?? 1, MAX_CAPACITY));
  if (!spaceId || !date || !startTime)
    return { status: 400, jsonBody: { error: "Missing fields" } };

  const tc = reservationsTable();
  await tc.createTable();

  // RowKey includes user hash to allow multiple people per slot
  const userHash = userEmail.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
  const slotKey = `${spaceId}_${startTime.replace(":", "")}`;
  const rowKey = `${slotKey}_${userHash}`;

  // Check if this user already booked this slot
  try {
    await tc.getEntity(date, rowKey);
    return { status: 409, jsonBody: { error: "You already booked this slot" } };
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
    return {
      status: 409,
      jsonBody: {
        error: spotsLeft > 0
          ? `Only ${spotsLeft} spot(s) left, but you requested ${partySize}.`
          : `Slot full (max ${MAX_CAPACITY} people per slot)`,
      },
    };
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
  return {
    status: 201,
    jsonBody: { id: rowKey, ...body, createdAt: entity.createdAt },
  };
}

app.http("reservations-create", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "reservations",
  handler: bookReservation,
});

// ── DELETE /api/reservations/{id}?date=YYYY-MM-DD ────────────────────
async function cancelReservation(
  req: HttpRequest,
  ctx: InvocationContext
): Promise<HttpResponseInit> {
  const id = req.params.id;
  const date = req.query.get("date");
  if (!id || !date)
    return { status: 400, jsonBody: { error: "id and date required" } };

  const tc = reservationsTable();
  try {
    await tc.deleteEntity(date, id);
  } catch (e: any) {
    if (e.statusCode === 404)
      return { status: 404, jsonBody: { error: "Not found" } };
    throw e;
  }
  return { status: 204 };
}

app.http("reservations-delete", {
  methods: ["DELETE"],
  authLevel: "anonymous",
  route: "reservations/{id}",
  handler: cancelReservation,
});
