import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    if (!process.env.DATABASE_URL) throw Error();
    await db.$transaction([
      db.course.findFirst({ select: { id: true } }),
      db.attendance.findFirst({ select: { meetingId: true } }),
      db.user.findFirst({ select: { id: true } }),
    ]);
    return Response.json(
      { database: "connected", schema: "ready" },
      { headers },
    );
  } catch {
    return Response.json({ database: "unavailable" }, { status: 503, headers });
  }
}
