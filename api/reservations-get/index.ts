import { Context, HttpRequest } from "@azure/functions";
import { reservationsTable } from "../shared/storage";

export default async function (context: Context, req: HttpRequest): Promise<void> {
  const date = req.query.date;
  if (!date) {
    context.res = {
      status: 400,
      body: { error: "date required" },
      headers: { "Content-Type": "application/json" },
    };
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
  context.res = {
    status: 200,
    body: result,
    headers: { "Content-Type": "application/json" },
  };
}
