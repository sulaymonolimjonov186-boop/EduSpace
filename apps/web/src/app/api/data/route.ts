import { connectBot } from "bot/config";
import { Api } from "grammy";
import { db, cache, refresh } from "@/lib/db";
import { viewer } from "@/lib/auth";
import { read } from "@/lib/read";
import { action, day } from "shared/input";
import { send, alertAdmin } from "bot/send";
import { digest, authenticate } from "@/lib/staff";
import { randomBytes, createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
const fail = (status = 403) => Response.json({ error: true }, { status });
export async function GET() {
  const u = await viewer();
  return u
    ? Response.json(await read(u), {
        headers: { "Cache-Control": "private,no-store" },
      })
    : fail(401);
}
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !==
      (process.env.NEXTAUTH_URL
        ? new URL(process.env.NEXTAUTH_URL).origin
        : new URL(req.url).origin) ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail();
  const parsed = action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400);
  const a = parsed.data;
  try {
    if (a.op === "activate") {
      const expected =
        process.env.OWNER_SETUP_HASH ||
        (process.env.VERCEL_ENV === "production" &&
        process.env.VERCEL_PROJECT_PRODUCTION_URL ===
          "eduspace-academy-186.vercel.app"
          ? "d163d66e7611104f0597d963b96bd2b85d53aaf9f7cd98d6f72d64b496bfe080"
          : "");
      if (
        !expected ||
        createHash("sha256").update(a.code).digest("hex") !== expected ||
        (await db.staff.count({ where: { owner: true } }))
      )
        return fail();
      await db.user.create({
        data: {
          name: a.name,
          email: a.email,
          role: "ADMIN",
          staff: { create: { owner: true, digest: await digest(a.password) } },
        },
      });
    } else if (a.op === "lead" || a.op === "inquiry") {
      if (cache) {
        const key = "lead:" + a.phone.replace(/\D/g, "");
        if (!(await cache.set(key, "1", "EX", 60, "NX"))) return fail(429);
      }
      const { op, ...data } = a;
      if (
        await db.lead.findFirst({
          where: {
            phone: data.phone,
            createdAt: { gt: new Date(Date.now() - 60000) },
          },
        })
      )
        return fail(429);
      await db.lead.create({ data });
      await alertAdmin("📩 " + a.name + " · " + a.phone);
    } else {
      const u = await viewer();
      if (!u) return fail(401);
      const admin = u.role === "ADMIN",
        teacher = u.role === "TEACHER",
        student = u.role === "STUDENT";
      const canTeach = async (id: string) =>
        admin ||
        (teacher &&
          !!(await db.group.count({ where: { id, teacherId: u.id } })));
      if (
        !admin &&
        !["mark", "task", "submit", "grade", "quiz", "link"].includes(a.op)
      )
        return fail();
      if (
        "studentId" in a &&
        !(await db.user.count({
          where: { id: a.studentId, role: "STUDENT", active: true },
        }))
      )
        return fail();
      switch (a.op) {
        case "center": {
          const { op, ...data } = a;
          await db.center.upsert({
            where: { id: 1 },
            create: { id: 1, ...data },
            update: data,
          });
          break;
        }
        case "price":
          await db.course.update({
            where: { id: a.id },
            data: { price: a.price },
          });
          break;
        case "setupBot": {
          if (!(await db.staff.count({ where: { owner: true, userId: u.id } })))
            return fail();
          try {
            return Response.json({ result: "✓ @" + (await connectBot()) });
          } catch {
            return fail(409);
          }
        }

        case "newAdmin":
        case "revoke": {
          if (!(await db.staff.count({ where: { userId: u.id, owner: true } })))
            return fail();
          if (a.op === "newAdmin")
            await db.user.create({
              data: {
                name: a.name,
                email: a.email,
                role: "ADMIN",
                staff: { create: { digest: await digest(a.password) } },
              },
            });
          else
            await db.user.update({
              where: { id: a.id, role: "ADMIN", staff: { owner: false } },
              data: { active: false },
            });
          break;
        }
        case "password": {
          const row = await authenticate(u.email, a.current);
          if (!row || a.current === a.password) return fail();
          await db.staff.update({
            where: { userId: u.id, version: row.version },
            data: {
              digest: await digest(a.password),
              version: { increment: 1 },
            },
          });
          break;
        }
        case "person": {
          const { op, id, ...fields } = a;
          const data = {
            ...fields,
            groupId: a.role === "TEACHER" ? null : (a.groupId ?? null),
          };
          if (id)
            await db.user.update({
              where: { id, role: a.role, email: a.email },
              data,
            });
          else await db.user.create({ data });
          break;
        }
        case "archive":
          await db.user.update({
            where: { id: a.id, role: { not: "ADMIN" }, teaching: { none: {} } },
            data: { active: false },
          });
          break;
        case "move":
          await db.lead.update({
            where: { id: a.id },
            data: { stage: a.stage },
          });
          break;
        case "group": {
          const { op, ...data } = a;
          if (
            !(await db.user.count({
              where: { id: a.teacherId, active: true, role: "TEACHER" },
            }))
          )
            return fail();
          await db.group.create({ data });
          break;
        }
        case "meeting": {
          const { op, ...data } = a;
          await db.$transaction(
            async (tx) => {
              const group = await tx.group.findUniqueOrThrow({
                where: { id: a.groupId },
              });
              if (
                await tx.meeting.count({
                  where: {
                    date: a.date,
                    time: a.time,
                    group: { teacherId: group.teacherId },
                  },
                })
              )
                throw Error("conflict");
              await tx.meeting.create({ data });
            },
            { isolationLevel: "Serializable" },
          );
          break;
        }
        case "mark": {
          const { op, status, ...key } = a;
          const m = await db.meeting.findUniqueOrThrow({
            where: { id: a.meetingId },
          });
          if (
            !(await canTeach(m.groupId)) ||
            !(await db.user.count({
              where: { id: a.studentId, groupId: m.groupId },
            }))
          )
            return fail();
          await db.attendance.upsert({
            where: { meetingId_studentId: key },
            create: { ...key, status },
            update: { status },
          });
          break;
        }
        case "pay": {
          const { op, ...data } = a;
          const p = await db.payment.create({
            data,
            include: { student: true },
          });
          await alertAdmin("💳 " + p.student.name + " · " + a.amount + " UZS");
          break;
        }
        case "remind": {
          const s = await db.user.findUniqueOrThrow({
            where: { id: a.studentId },
            include: {
              group: { include: { course: true } },
              payments: { where: { month: day().slice(0, 7) } },
            },
          });
          const amount =
            (s.group?.course.price || 0) -
            s.payments.reduce((sum, p) => sum + p.amount, 0);
          if (
            amount <= 0 ||
            !(await send(
              s.telegram,
              "EduSpace · " +
                ({ uz: "Qolgan to‘lov", ru: "К оплате", en: "Amount due" }[
                  s.language
                ] || "UZS") +
                " " +
                amount +
                " UZS",
            ))
          )
            return fail(409);
          break;
        }
        case "notice": {
          const { op, ...fields } = a;
          await db.notice.create({
            data: { ...fields, groupId: a.groupId || null },
          });
          await refresh();
          const recipients = await db.user.findMany({
            where: {
              active: true,
              role: "STUDENT",
              groupId: a.groupId,
              telegram: { not: null },
            },
          });
          let sent = 0;
          for (const s of recipients)
            if (await send(s.telegram, a.text, a.image)) sent++;
          return Response.json({
            result: "Telegram " + sent + "/" + recipients.length,
          });
        }
        case "task": {
          if (!(await canTeach(a.groupId))) return fail();
          const { op, ...data } = a;
          await db.task.create({ data });
          break;
        }
        case "submit": {
          const task = await db.task.findUniqueOrThrow({
            where: { id: a.taskId },
            include: { group: { include: { teacher: true } } },
          });
          if (!student || task.groupId !== u.groupId) return fail();
          await db.submission.create({
            data: { taskId: a.taskId, text: a.text, studentId: u.id },
          });
          await send(
            task.group.teacher.telegram,
            "📚 " + u.name + " · " + task.title,
          );
          break;
        }
        case "grade": {
          const sub = await db.submission.findUniqueOrThrow({
            where: { id: a.id },
            include: { task: true },
          });
          if (!(await canTeach(sub.task.groupId))) return fail();
          await db.submission.update({
            where: { id: a.id },
            data: { score: a.score },
          });
          break;
        }
        case "course": {
          const { op, ...data } = a;
          await db.course.create({ data });
          break;
        }
        case "module": {
          const { op, ...data } = a;
          await db.module.create({
            data: { ...data, position: await db.module.count() },
          });
          break;
        }
        case "lesson": {
          const { op, ...data } = a;
          if (a.kind === "Quiz" ? !a.answer : !a.url) return fail(400);
          await db.lesson.create({
            data: { ...data, position: await db.lesson.count() },
          });
          break;
        }
        case "quiz": {
          const l = await db.lesson.findUniqueOrThrow({
            where: { id: a.id },
            include: { module: true },
          });
          if (
            !admin &&
            !(await db.group.count({
              where: {
                courseId: l.module.courseId,
                ...(teacher ? { teacherId: u.id } : { id: u.groupId || "-" }),
              },
            }))
          )
            return fail();
          return Response.json({
            result:
              l.answer?.toLowerCase() === a.text.toLowerCase() ? "✓" : "✗",
          });
        }
        case "swap": {
          if (a.kind === "module") {
            const [x, y] = await db.module.findMany({
              where: { id: { in: [a.id, a.other] } },
            });
            if (x.courseId !== y.courseId) return fail();
            await db.$transaction([
              db.module.update({
                where: { id: x.id },
                data: { position: y.position },
              }),
              db.module.update({
                where: { id: y.id },
                data: { position: x.position },
              }),
            ]);
          } else {
            const [x, y] = await db.lesson.findMany({
              where: { id: { in: [a.id, a.other] } },
            });
            if (x.moduleId !== y.moduleId) return fail();
            await db.$transaction([
              db.lesson.update({
                where: { id: x.id },
                data: { position: y.position },
              }),
              db.lesson.update({
                where: { id: y.id },
                data: { position: x.position },
              }),
            ]);
          }
          break;
        }
        case "certificate": {
          const { op, ...data } = a;
          await db.certificate.create({ data });
          break;
        }
        case "link": {
          if (!process.env.TELEGRAM_BOT_TOKEN) return fail(409);
          const username = (
            await new Api(process.env.TELEGRAM_BOT_TOKEN).getMe()
          ).username;
          const token = randomBytes(24).toString("hex");
          await db.$transaction([
            db.link.deleteMany({ where: { userId: u.id } }),
            db.link.create({
              data: {
                userId: u.id,
                token,
                expires: new Date(Date.now() + 300000),
              },
            }),
          ]);
          return Response.json({
            url: "https://t.me/" + username + "?start=" + token,
          });
        }
      }
    }
    await refresh();
    return Response.json({ ok: true });
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError))
      await alertAdmin("EduSpace API · " + a.op + " ⚠");
    return fail(409);
  }
}
