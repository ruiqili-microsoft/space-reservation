import { TableClient } from "@azure/data-tables";

export const MAX_CAPACITY = 4;

const connStr =
  process.env.AzureWebJobsStorage ?? "UseDevelopmentStorage=true";

export function spacesTable(): TableClient {
  return TableClient.fromConnectionString(connStr, "Spaces");
}

export function reservationsTable(): TableClient {
  return TableClient.fromConnectionString(connStr, "Reservations");
}

// Seed default spaces if table is empty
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

export async function ensureSeeded(): Promise<void> {
  if (!seeded) {
    await ensureDefaults();
    seeded = true;
  }
}
