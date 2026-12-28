import { useState, useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  GraduationCap,
  UsersRound,
  Wallet,
  CalendarCheck,
  CalendarDays,
  ArrowUpRight,
  ChevronRight,
  NotebookPen,
  Bell,
  BookOpen,
} from "lucide-react";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { animate } from "framer-motion";
import type { Data } from "@/lib/read";
import { day } from "shared/input";
const colors = ["#357665", "#d9a35d", "#839ac6", "#b08998"];
function uzDate() {
  const d = new Date(day());
  const month =
    "yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr".split(
      " ",
    )[d.getUTCMonth()];
  const weekday =
    "Yakshanba Dushanba Seshanba Chorshanba Payshanba Juma Shanba".split(" ")[
      d.getUTCDay()
    ];
  return (
    weekday + ", " + d.getUTCDate() + "-" + month + ", " + d.getUTCFullYear()
  );
}
function Count({ v }: { v: number }) {
  const [n, set] = useState(0);
  useEffect(() => {
    const c = animate(0, v, {
      duration: 0.55,
      onUpdate: (x) => set(Math.round(x)),
    });
    return () => c.stop();
  }, [v]);
  return <>{n.toLocaleString("fr-FR")}</>;
}
export default function Dashboard({
  d,
  locale,
}: {
  d: Data;
  locale: "uz" | "en" | "ru";
}) {
  const t = useTranslations(),
    [days, period] = useState(7),
    [growth, mode] = useState(false);
  const url = (p: string) => "/" + locale + "/" + p;
  const date = (v: Date) =>
    new Date(new Date(v).getTime() + 18000000).toISOString().slice(0, 10);
  const students = d.users.filter((u) => u.role === "STUDENT");
  const today = d.meetings.filter((m) => m.date === day());
  const series = Array.from({ length: days }, (_, i) => {
    const dt = day(i - days + 1);
    return {
      label: dt.slice(8) + "." + dt.slice(5, 7),
      income: d.payments
        .filter((p) => date(p.createdAt) === dt)
        .reduce((a, p) => a + p.amount, 0),
      growth: students.filter((u) => date(u.createdAt) <= dt).length,
    };
  });
  const income = series.reduce((a, b) => a + b.income, 0);
  const percentage = d.marks.length
    ? (100 *
        d.marks.filter((m) => ["LATE", "PRESENT"].includes(m.status)).length) /
      d.marks.length
    : null;
  const admin = d.role === "ADMIN",
    student = d.role === "STUDENT";
  const metrics = [
    student
      ? { key: "courses", v: d.courses.length, icon: BookOpen }
      : { key: "students", v: students.length, icon: GraduationCap },
    { key: "groups", v: d.groups.length, icon: UsersRound },
    { key: "attendance", v: percentage, icon: CalendarCheck, suffix: "%" },
    admin
      ? { key: "daily", v: series.at(-1)!.income, icon: Wallet, suffix: " UZS" }
      : { key: "tasks", v: d.tasks.length, icon: NotebookPen },
  ];
  const distribution = d.courses
    .map((c) => ({
      name: c[locale],
      value: students.filter(
        (u) => d.groups.find((g) => g.id === u.groupId)?.courseId === c.id,
      ).length,
    }))
    .filter((c) => c.value);
  const feed = [
    ...students.map((s) => ({
      name: s.name,
      at: s.createdAt,
      value: t("STUDENT"),
    })),
    ...d.payments.map((p) => ({
      name: students.find((s) => s.id === p.studentId)?.name,
      at: p.createdAt,
      value: "+ " + p.amount.toLocaleString("fr-FR"),
    })),
    ...d.leads.map((l) => ({ name: l.name, at: l.createdAt, value: t("new") })),
  ]
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, 5);
  const schedule = (
    <section>
      <div className="row">
        <h2>{t("today")}</h2>
        <Link href={url("schedule")}>
          <ArrowUpRight />
        </Link>
      </div>
      {!today.length && <p>{t("empty")}</p>}
      {today.map((m, i) => (
        <Link
          key={m.id}
          href={url("attendance") + "?id=" + m.id}
          className="slot"
        >
          <b>{m.time}</b>
          <div style={{ borderColor: colors[i % 4] }}>
            <strong>{d.groups.find((g) => g.id === m.groupId)?.name}</strong>
            <p>
              {t("room")} {m.room}
            </p>
          </div>
          <ChevronRight />
        </Link>
      ))}
    </section>
  );
  return (
    <>
      <div className="hero">
        <div className="dateline">
          <CalendarDays />
          {locale === "uz"
            ? uzDate()
            : new Date(day() + "T12:00Z").toLocaleDateString(locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Tashkent",
              })}
        </div>
        <h1>
          {t("hello")}, {d.name.split(" ")[0]}!
        </h1>
        <div className="meta">
          <Link href={url("schedule")}>
            {t("today")} <b>{today.length}</b>
          </Link>
          {admin && (
            <>
              <Link href={url("leads")}>
                {t("leads")} <b>{d.leads.filter((l) => !l.stage).length}</b>
              </Link>
              {d.online !== null && (
                <span>
                  ● {t("online")} {d.online}
                </span>
              )}
            </>
          )}
        </div>
      </div>
      <div className="metrics">
        {metrics.map(({ key, v, icon: Icon, suffix }, i) => (
          <Link key={key} href={url(key === "daily" ? "finance" : key)}>
            <i className={"tone" + i}>
              <Icon />
            </i>
            <div>
              <p>{t(key === "groups" ? "active" : key)}</p>
              <strong>
                {v === null ? "—" : <Count v={v} />}
                <small>{suffix}</small>
              </strong>
            </div>
          </Link>
        ))}
      </div>
      <div className="charts">
        {admin ? (
          <section>
            <div className="row">
              <select
                className="chartName"
                value={growth ? "growth" : "income"}
                onChange={(e) => mode(e.target.value === "growth")}
              >
                <option value="income">{t("income")}</option>
                <option value="growth">{t("growth")}</option>
              </select>
              <select value={days} onChange={(e) => period(+e.target.value)}>
                <option value={7}>{t("week")}</option>
                <option value={30}>{t("month")}</option>
              </select>
            </div>
            <h2 className="total">
              <Count v={growth ? students.length : income} />{" "}
              <small>{!growth && "UZS"}</small>
            </h2>
            <ResponsiveContainer width="100%" height={225}>
              {growth ? (
                <LineChart data={series}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="label" />
                  <YAxis width={32} />
                  <Tooltip />
                  <Line
                    name={t("students")}
                    dataKey="growth"
                    stroke="#468978"
                    strokeWidth={3}
                  />
                </LineChart>
              ) : (
                <AreaChart
                  data={series}
                  margin={{ left: 0, right: 15, top: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor="#61ab92" stopOpacity={0.38} />
                      <stop offset="1" stopColor="#61ab92" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 5"
                    vertical={false}
                    stroke="var(--line)"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    dy={8}
                  />
                  <YAxis
                    tickFormatter={(n) =>
                      n >= 1e6 ? n / 1e6 + "M" : n >= 1000 ? n / 1000 + "k" : n
                    }
                    axisLine={false}
                    tickLine={false}
                    width={43}
                  />
                  <Tooltip
                    formatter={(v) => Number(v).toLocaleString("fr-FR")}
                  />
                  <Area
                    name={t("income")}
                    type="monotone"
                    dataKey="income"
                    stroke="#38826e"
                    fill="url(#fill)"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "var(--card)", strokeWidth: 2 }}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </section>
        ) : (
          <section>
            <h2>{t("tasks")}</h2>
            {d.tasks.map((a) => (
              <Link key={a.id} className="slot" href={url("tasks")}>
                {a.title}
                <small>{a.due}</small>
              </Link>
            ))}
            {!d.tasks.length && <p>{t("empty")}</p>}
          </section>
        )}
        {schedule}
      </div>
      {admin ? (
        <div className="charts">
          <section>
            <h2>{t("activity")}</h2>
            {feed.map((v, i) => (
              <div key={i} className="slot">
                <i>
                  <GraduationCap />
                </i>
                <div>
                  <b>{v.name}</b>
                  <p>{date(v.at)}</p>
                </div>
                <b>{v.value}</b>
              </div>
            ))}
          </section>
          <section>
            <h2>{t("split")}</h2>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={distribution}
                  dataKey="value"
                  innerRadius={54}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {distribution.map((x, i) => (
                    <Cell key={i} fill={colors[i % 4]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            {distribution.map((x, i) => (
              <div className="row" key={i}>
                <span>
                  <b style={{ color: colors[i % 4] }}>●　</b>
                  {x.name}
                </span>
                {x.value}
              </div>
            ))}
          </section>
        </div>
      ) : (
        <section>
          <h2>
            <Bell /> {t("notices")}
          </h2>
          {d.notices.map((n) => (
            <p key={n.id}>{n.text}</p>
          ))}
        </section>
      )}
    </>
  );
}
