import { db, cache } from "./db";
import type { User } from "@prisma/client";
export async function read(u: User) {
  const admin = u.role === "ADMIN",
    student = u.role === "STUDENT";
  const groups = await db.group.findMany({
    where: admin
      ? {}
      : student
        ? { id: u.groupId ?? "-" }
        : { teacherId: u.id },
    orderBy: { name: "asc" },
    include: { teacher: { select: { name: true } } },
  });
  const groupId = { in: groups.map((g) => g.id) };
  const users = await db.user.findMany({
    where: {
      active: true,
      ...(admin
        ? {}
        : student
          ? { id: u.id }
          : { OR: [{ groupId }, { id: u.id }] }),
    },
    orderBy: { createdAt: "desc" },
  });
  const studentId = { in: users.map((x) => x.id) };
  if (cache && student) await cache.zadd("online", Date.now(), u.id);
  const [
    courses,
    meetings,
    marks,
    payments,
    leads,
    tasks,
    notices,
    certificates,
    online,
  ] = await Promise.all([
    db.course.findMany({
      where: admin ? {} : { id: { in: groups.map((g) => g.courseId) } },
      include: {
        modules: {
          orderBy: { position: "asc" },
          include: {
            lessons: { orderBy: { position: "asc" }, omit: { answer: true } },
          },
        },
      },
    }),
    db.meeting.findMany({
      where: { groupId },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    }),
    db.attendance.findMany({ where: { studentId, meeting: { groupId } } }),
    admin || student
      ? db.payment.findMany({
          where: { studentId },
          orderBy: { createdAt: "desc" },
        })
      : [],
    admin ? db.lead.findMany({ orderBy: { createdAt: "desc" } }) : [],
    db.task.findMany({
      where: { groupId },
      include: { submissions: { where: { studentId } } },
      orderBy: { due: "desc" },
    }),
    db.notice.findMany({
      where: admin ? {} : { OR: [{ groupId: null }, { groupId }] },
      orderBy: { createdAt: "desc" },
    }),
    db.certificate.findMany({ where: { studentId } }),
    admin && cache ? cache.zcount("online", Date.now() - 60000, "+inf") : null,
  ]);
  return {
    me: u.id,
    center: await db.center.findUnique({ where: { id: 1 } }),
    botConfigured: !!process.env.TELEGRAM_BOT_TOKEN,
    owner: !!(await db.staff.count({ where: { owner: true, userId: u.id } })),
    role: u.role,
    name: u.name,
    groups,
    users: users.map(({ telegram, ...rest }) => ({
      ...rest,
      linked: !!telegram,
    })),
    courses,
    meetings,
    marks,
    payments,
    leads,
    tasks,
    notices,
    certificates,
    online,
    bot: process.env.TELEGRAM_BOT_USERNAME || "",
  };
}
export type Data = Awaited<ReturnType<typeof read>>;
