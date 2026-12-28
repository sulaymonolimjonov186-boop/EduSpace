import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const [center, catalog] = await db.$transaction([
    db.center.findUnique({ where: { id: 1 } }),
    db.course.findMany({ orderBy: { id: "asc" } }),
  ]);
  return Response.json(
    { center, catalog },
    { headers: { "Cache-Control": "no-store" } },
  );
}
