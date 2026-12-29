import { type APIRoute } from "astro";
import { prisma } from "../../../server/db.ts";

// Health check per monitor esterni (es. UptimeRobot): 200 = app e DB rispondono,
// 503 = il DB non risponde. Senza auth: espone solo un booleano sullo stato del DB.
export const GET: APIRoute = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return new Response(JSON.stringify({ ok: true, db: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, db: false }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
};