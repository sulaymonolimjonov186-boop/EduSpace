import { webhookSecret } from "./config";
import { Bot, InlineKeyboard, webhookCallback } from "grammy";
import { db, refresh } from "@/lib/db";
import { day } from "shared/input";
import { send, alertAdmin } from "./send";
export function createWebhook() {
  const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN!);
  bot.use(async (ctx, next) => {
    if (ctx.chat?.type === "private") await next();
  });
  const settings = (lang: string) =>
    new URL(
      "/" + lang + "/settings",
      process.env.NEXTAUTH_URL ||
        "https://" +
          (process.env.VERCEL_PROJECT_PRODUCTION_URL ||
            "eduspace-academy-186.vercel.app"),
    ).href;
  bot.command("start", async (ctx) => {
    if (/^[0-9a-f]{48}$/.test(ctx.match)) {
      try {
        await db.$transaction(async (tx) => {
          const link = await tx.link.delete({
            where: { token: ctx.match, expires: { gt: new Date() } },
          });
          await tx.user.update({
            where: { id: link.userId, active: true },
            data: { telegram: String(ctx.from!.id) },
          });
        });
        await refresh();
      } catch {
        await ctx.reply(
          "⌛ Yangi havola oling · Get a new link · Создайте новую ссылку\n" +
            settings("uz"),
        );
        return;
      }
    }
    await ctx.reply(
      (ctx.match && /^[0-9a-f]{48}$/.test(ctx.match)
        ? "✅ Telegram ulandi · Connected · Подключено\n"
        : "") + "EduSpace · UZ / RU / EN",
      {
        reply_markup: new InlineKeyboard()
          .text("O‘zbek", "uz")
          .text("Русский", "ru")
          .text("English", "en"),
      },
    );
  });
  bot.use(async (ctx) => {
    const telegram = String(ctx.from?.id),
      cb = ctx.callbackQuery?.data || "";
    if (cb) await ctx.answerCallbackQuery();
    if (["uz", "ru", "en"].includes(cb))
      await db.user.updateMany({ where: { telegram }, data: { language: cb } });
    const u = await db.user.findUnique({
      where: { telegram },
      include: {
        group: { include: { course: true } },
        certificates: true,
        payments: { where: { month: day().slice(0, 7) } },
      },
    });
    const tr = (uz: string, ru: string, en: string) =>
      [uz, ru, en][
        Math.max(0, ["uz", "ru", "en"].indexOf(cb || u?.language || ""))
      ];
    if (!u?.active) {
      const url = settings(tr("uz", "ru", "en"));
      await ctx.reply(
        tr(
          "Hisob ulanmagan. Saytdagi Sozlamalarda «Telegramni ulash»ni bosing. Keyin botda Start tugmasini bosing.",
          "Откройте настройки сайта, нажмите «Подключить Telegram», затем Start в боте.",
          "Open site settings, choose Link Telegram, then press Start in the bot.",
        ) +
          "\n" +
          url,
        {
          reply_markup: new InlineKeyboard().url(
            tr("Sozlamalarni ochish", "Открыть настройки", "Open settings"),
            url,
          ),
        },
      );
      return;
    }
    const cmd = ctx.message?.text || cb,
      teacher = u.role === "TEACHER",
      student = u.role === "STUDENT";
    const group = teacher
      ? { teacherId: u.id }
      : student
        ? { id: u.groupId || "-" }
        : {};
    const reply = async (lines: string[]) => {
      await ctx.reply(
        lines.join("\n").slice(0, 4000) ||
          tr("Hozircha bo‘sh", "Пока пусто", "No records"),
      );
    };
    if (cmd === "/schedule") {
      const meetings = await db.meeting.findMany({
        where: { group, date: { gte: day() } },
        include: { group: true },
        orderBy: [{ date: "asc" }, { time: "asc" }],
        take: 15,
      });
      await reply(
        meetings.map(
          (m) =>
            m.date + " · " + m.time + " · " + m.group.name + " / " + m.room,
        ),
      );
      if (teacher)
        for (const m of meetings.filter((m) => m.date === day())) {
          const users = await db.user.findMany({
            where: { groupId: m.groupId, active: true },
          });
          for (const s of users)
            await ctx.reply(m.time + " · " + s.name, {
              reply_markup: new InlineKeyboard()
                .text("✓", "p:" + m.id + ":" + s.id)
                .text("✗", "a:" + m.id + ":" + s.id),
            });
        }
    } else if (teacher && /^[pa]:/.test(cb)) {
      const [v, meetingId, studentId] = cb.split(":");
      const meeting = await db.meeting.findFirst({
        where: {
          id: meetingId,
          date: day(),
          group: {
            teacherId: u.id,
            students: { some: { id: studentId, active: true } },
          },
        },
      });
      if (!meeting) return;
      const key = { meetingId, studentId },
        status = v === "p" ? "PRESENT" : "ABSENT";
      await db.attendance.upsert({
        where: { meetingId_studentId: key },
        create: { ...key, status },
        update: { status },
      });
      await refresh();
      await ctx.reply(v === "p" ? "✓" : "✗");
    } else if (cmd === "/courses") {
      await reply(
        (await db.course.findMany()).map(
          (c) => tr(c.uz, c.ru, c.en) + " · " + c.price + " UZS",
        ),
      );
    } else if (cmd === "/profile") {
      await reply([
        u.name,
        u.role,
        u.group?.name || "",
        student
          ? tr("Qoldiq", "К оплате", "Balance") +
            " " +
            Math.max(
              0,
              (u.group?.course.price || 0) -
                u.payments.reduce((a, p) => a + p.amount, 0),
            ) +
            " UZS"
          : "",
      ]);
    } else if (cmd === "/certificates") {
      if (!u.certificates.length) await reply([]);
      for (const c of u.certificates)
        await ctx.replyWithDocument(c.url, { caption: c.title });
    } else if (cmd === "/tasks" && student) {
      const tasks = await db.task.findMany({
        where: { group },
        include: { submissions: { where: { studentId: u.id } } },
      });
      await reply(
        tasks.map(
          (a) =>
            a.title +
            " · " +
            a.due +
            "\n" +
            (a.submissions.length
              ? (a.submissions[0].score ?? "✓")
              : "/submit " + a.id + " " + tr("javob", "ответ", "answer")),
        ),
      );
    } else if (student && cmd.startsWith("/submit ")) {
      const [, taskId, ...words] = cmd.split(" "),
        text = words.join(" ").trim();
      if (!taskId || !text || text.length > 1000) return;
      const task = await db.task.findFirst({
        where: {
          id: taskId,
          group,
          submissions: { none: { studentId: u.id } },
        },
        include: { group: { include: { teacher: true } } },
      });
      if (!task) {
        await ctx.reply("✗");
        return;
      }
      await db.submission.create({ data: { taskId, studentId: u.id, text } });
      await refresh();
      await send(
        task.group.teacher.telegram,
        "📚 " + u.name + " · " + task.title,
      );
      await ctx.reply("✓");
    } else if (u.role === "ADMIN" && cmd === "/leads") {
      const leads = await db.lead.findMany({ where: { stage: 0 }, take: 10 });
      if (!leads.length) await reply([]);
      for (const l of leads)
        await ctx.reply(l.name + " " + l.phone, {
          reply_markup: new InlineKeyboard().text(
            tr("Bog‘lanildi", "Связались", "Contacted"),
            "lead:" + l.id,
          ),
        });
    } else if (u.role === "ADMIN" && cb.startsWith("lead:")) {
      await db.lead.updateMany({
        where: { id: cb.slice(5), stage: 0 },
        data: { stage: 1 },
      });
      await refresh();
      await ctx.reply("✓");
    } else
      await reply([
        tr("Menyu", "Меню", "Menu"),
        "/profile",
        "/schedule",
        "/courses",
        student ? "/tasks\n/certificates" : u.role === "ADMIN" ? "/leads" : "",
      ]);
  });
  return webhookCallback(bot, "std/http", {
    secretToken: webhookSecret(),
  });
}
export { alertAdmin };
