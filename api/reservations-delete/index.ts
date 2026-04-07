import { Context, HttpRequest } from "@azure/functions";
import { reservationsTable } from "../shared/storage";

export default async function (context: Context, req: HttpRequest): Promise<void> {
  const id = context.bindingData.id as string;
  const date = req.query.date;
  if (!id || !date) {
    context.res = {
      status: 400,
      body: { error: "id and date required" },
      headers: { "Content-Type": "application/json" },
    };
    return;
  }

  const tc = reservationsTable();
  try {
    await tc.deleteEntity(date, id);
  } catch (e: any) {
    if (e.statusCode === 404) {
      context.res = {
        status: 404,
        body: { error: "Not found" },
        headers: { "Content-Type": "application/json" },
      };
      return;
    }
    throw e;
  }
  context.res = { status: 204 };
}
