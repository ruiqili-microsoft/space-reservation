import { Context, HttpRequest } from "@azure/functions";
import { ensureSeeded, spacesTable } from "../shared/storage";

export default async function (context: Context, req: HttpRequest): Promise<void> {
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
  context.res = {
    status: 200,
    body: result,
    headers: { "Content-Type": "application/json" },
  };
}
