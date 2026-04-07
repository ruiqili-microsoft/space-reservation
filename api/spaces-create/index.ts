import { Context, HttpRequest } from "@azure/functions";
import { spacesTable } from "../shared/storage";

export default async function (context: Context, req: HttpRequest): Promise<void> {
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
  context.res = {
    status: 201,
    body,
    headers: { "Content-Type": "application/json" },
  };
}
