import { Context, HttpRequest } from "@azure/functions";
import { reservationsTable, MAX_CAPACITY } from "../shared/storage";

export default async function (context: Context, req: HttpRequest): Promise<void> {
  const body: any = req.body;
  const { spaceId, date, startTime, endTime, userName, userEmail, partySize: rawParty } = body;
  const partySize = Math.max(1, Math.min(rawParty ?? 1, MAX_CAPACITY));
  if (!spaceId || !date || !startTime) {
    context.res = {
      status: 400,
      body: { error: "Missing fields" },
      headers: { "Content-Type": "application/json" },
    };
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
    context.res = {
      status: 409,
      body: { error: "You already booked this slot" },
      headers: { "Content-Type": "application/json" },
    };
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
    context.res = {
      status: 409,
      body: {
        error: spotsLeft > 0
          ? `Only ${spotsLeft} spot(s) left, but you requested ${partySize}.`
          : `Slot full (max ${MAX_CAPACITY} people per slot)`,
      },
      headers: { "Content-Type": "application/json" },
    };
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
  context.res = {
    status: 201,
    body: { id: rowKey, ...body, createdAt: entity.createdAt },
    headers: { "Content-Type": "application/json" },
  };
}
