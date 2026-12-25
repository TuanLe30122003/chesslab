import { connection } from "next/server";
import { unavailable } from "@/server/http";
import { repertoireOptions } from "@/server/repertoires";

export async function GET() {
  await connection();
  try {
    return Response.json(await repertoireOptions());
  } catch (error) {
    return unavailable(error);
  }
}
