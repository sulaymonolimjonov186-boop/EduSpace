"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { ThemeProvider, useTheme } from "next-themes";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { create } from "zustand";
import { signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BookOpen,
  GraduationCap,
  Users,
  UsersRound,
  CalendarDays,
  ClipboardCheck,
  Wallet,
  LayoutGrid,
  Settings,
  Inbox,
  Bell,
  Menu,
  Moon,
  Sun,
  LogOut,
  X,
  Plus,
  ArrowRight,
  Check,
  Clock,
  CalendarCheck,
  Search,
  FileBadge,
  NotebookPen,
  ChevronRight,
  Send,
  Download,
  GripVertical,
} from "lucide-react";
import { action, day } from "shared/input";
import type { Course } from "@prisma/client";
import type { Data } from "@/lib/read";
import { Button } from "./ui/button";
import Dashboard from "./Dashboard";
type Props = {
  info: string;
  locale: "uz" | "ru" | "en";
  messages: Record<string, string>;
  page?: string;
  initialCenter: Data["center"];
  catalog: Course[];
  setup: boolean;
  enroll: boolean;
  demo: boolean;
  google: boolean;
  bot: string;
};
const useUI = create<{ menu: boolean; toggle: (menu: boolean) => void }>(
  (set) => ({ menu: false, toggle: (menu) => set({ menu }) }),
);
const icons = {
  dashboard: LayoutGrid,
  schedule: CalendarDays,
  attendance: CalendarCheck,
  students: GraduationCap,
  teachers: Users,
  groups: UsersRound,
  courses: BookOpen,
  tasks: NotebookPen,
  certificates: FileBadge,
  finance: Wallet,
  leads: Inbox,
  notices: Bell,
  settings: Settings,
};
type Page = keyof typeof icons;
const pages = Object.keys(icons) as Page[];
const initials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");
type Person = Data["users"][number];
export const money = (v: number) => v.toLocaleString("fr-FR") + " UZS";
const marks = ["PRESENT", "ABSENT", "LATE", "EXCUSED"];
export default function Client(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <NextIntlClientProvider
      locale={props.locale}
      messages={props.messages}
      timeZone="Asia/Tashkent"
    >
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
      >
        <QueryClientProvider client={client}>
          <Panel {...props} />
        </QueryClientProvider>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
function Telegram({ bot }: { bot: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !bot) return;
    const w = window as Window & { eduLogin?: (u: unknown) => void };
    w.eduLogin = (user) =>
      void signIn("telegram", { payload: JSON.stringify(user) });
    const s = document.createElement("script");
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.setAttribute("data-telegram-login", bot);
    s.setAttribute("data-size", "large");
    s.setAttribute("data-onauth", "eduLogin(user)");
    ref.current.replaceChildren(s);
    return () => {
      delete w.eduLogin;
    };
  }, [bot]);
  return <div ref={ref} />;
}
function Panel({
  info,
  page,
  locale,
  catalog: initialCatalog,
  initialCenter,
  demo,
  google,
  bot,
  enroll,
  setup,
}: Props) {
  const t = useTranslations(),
    router = useRouter(),
    client = useQueryClient(),
    { resolvedTheme, setTheme } = useTheme(),
    { menu, toggle } = useUI();
  const { data: published } = useQuery<{
    center: Data["center"];
    catalog: Course[];
  }>({
    queryKey: ["published"],
    enabled: !page,
    initialData: { center: initialCenter, catalog: initialCatalog },
    refetchInterval: 10000,
    queryFn: async () => {
      const r = await fetch("/api/public", { cache: "no-store" });
      if (!r.ok) throw Error();
      return r.json();
    },
  });
  const { catalog, center } = published;
  const description =
    center?.[locale] || center?.uz || center?.en || center?.ru;
  const contactDetails = (
    <div className="centerDetails">
      {center?.phone && (
        <a href={"tel:" + center.phone.replace(/[^+0-9]/g, "")}>
          {center.phone}
        </a>
      )}
      {center?.address && (
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(center.address)
          }
        >
          {center.address} ↗
        </a>
      )}
    </div>
  );
  const [startCmd, setStartCmd] = useState("");
  const [topic, choose] = useState(""),
    [sent, finish] = useState(false);
  useEffect(() => {
    choose(new URLSearchParams(location.search).get("topic") || "");
    finish(false);
  }, [info]);
  const [toast, msg] = useState(""),
    [modal, open] = useState(""),
    [edit, setEdit] = useState<Person>(),
    [group, filter] = useState(""),
    [q, search] = useState(""),
    [date, setDate] = useState(day()),
    [meeting, pick] = useState(""),
    [busy, wait] = useState(false),
    [sort, order] = useState(false),
    [kind, type] = useState("Video");
  const [receipt, setReceipt] = useState("");
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.has("login") && !page) open("login");
    filter(p.get("group") || "");
    pick(p.get("id") || "");
    setDate(p.get("date") || day());
    toggle(false);
  }, [page, toggle]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function notify(s: string) {
    msg(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => msg(""), 3400);
  }
  const { data: d, isError } = useQuery<Data>({
    queryKey: ["data"],
    enabled: !!page,
    queryFn: async () => {
      const r = await fetch("/api/data");
      if (r.status === 401) location.assign("/" + locale);
      if (!r.ok) throw Error();
      return r.json();
    },
    refetchInterval: 15000,
    retry: 1,
  });
  useEffect(() => {
    document.documentElement.lang = locale;
    if (!page) return;
    const es = new EventSource("/api/events");
    es.onmessage = () => void client.invalidateQueries();
    return () => es.close();
  }, [page, locale, client]);
  async function post(op: string, fields: Record<string, unknown> = {}) {
    if (busy) return;
    const parsed = action.safeParse({ op, ...fields });
    if (!parsed.success) return notify(t("invalid"));
    wait(true);
    try {
      const r = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!r.ok) throw Error();
      const data = await r.json();
      if (op === "password") {
        await signOut({ redirect: false });
        location.assign("/" + locale);
        return;
      }
      if (op === "activate") {
        location.assign("/" + locale + "?login=1");
        return;
      }
      if (data.url) {
        setStartCmd("/start " + new URL(data.url).searchParams.get("start"));
        window.open(data.url, "_self");
      }
      await client.invalidateQueries();
      if (op === "inquiry") finish(true);
      notify(data.result || t("saved"));
      if (op !== "quiz") open("");
    } catch {
      notify(t("error"));
    } finally {
      wait(false);
    }
  }
  const path = (p: string) => "/" + locale + "/" + p;
  const logo = (
    <Link className="logo" href={"/" + locale}>
      <i>
        <BookOpen size={23} />
      </i>
      EduSpace
    </Link>
  );
  const tools = (
    <>
      <select
        aria-label="Language"
        className="lang"
        value={locale}
        onChange={(e) =>
          router.push("/" + e.target.value + "/" + (page || info || ""))
        }
      >
        {["uz", "ru", "en"].map((k) => (
          <option key={k} value={k}>
            {k.toUpperCase()}
          </option>
        ))}
      </select>
      <button
        aria-label={t("theme")}
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      >
        <Moon className="night" />
        <Sun className="sun" />
      </button>
    </>
  );
  const toastUI = toast && (
    <div role="status" className="toast">
      {toast}
    </div>
  );
  const field = (
    key: string,
    label = key,
    input = "text",
    v = "",
    optional = false,
  ) => (
    <label>
      {label === "email" || label === "URL" ? label : t(label)}{" "}
      {optional && "(" + t("optional") + ")"}
      <input
        name={key}
        readOnly={key === "email" && !!edit}
        type={input}
        defaultValue={v}
        required={!optional}
        min={input === "number" ? 0 : undefined}
        max={key === "score" ? 100 : undefined}
      />
    </label>
  );
  const select = (
    key: string,
    label: string,
    list: { id: string; name: string }[],
    v = "",
    optional = false,
  ) => (
    <label>
      {t(label)}
      <select name={key} required={!optional} defaultValue={v}>
        <option value="">{t(optional ? "all" : "choose")}</option>
        {list.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  );
  const form = (
    op: string,
    children: ReactNode,
    extra: Record<string, unknown> = {},
    button = "save",
  ) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void post(op, {
          ...extra,
          ...Object.fromEntries(
            [...new FormData(e.currentTarget)].filter(([, v]) => v !== ""),
          ),
        });
      }}
    >
      {children}
      <Button disabled={busy} className="primary">
        {busy ? "…" : t(button)}
      </Button>
    </form>
  );
  const dialog = (name: string, body: ReactNode) => (
    <div className="shade" onClick={() => open("")}>
      <motion.section
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row">
          <h2>{t(name)}</h2>
          <button aria-label="×" onClick={() => open("")}>
            <X />
          </button>
        </div>
        {body}
      </motion.section>
    </div>
  );
  const pass = (name = "password") => (
    <label>
      {t(name)}
      <input
        required
        type="password"
        autoComplete={name === "current" ? "current-password" : "new-password"}
        minLength={12}
        maxLength={128}
        name={name}
      />
    </label>
  );
  const courseList = (items: Course[]) =>
    items.map((c) => ({ id: c.id, name: c[locale] }));
  const programs = [
    "General English",
    "Speaking Club",
    "IELTS Preparation",
    "Business English",
  ];
  const links = [
    ["", "home"],
    ["about", "about"],
    ["programs", "courses"],
    ["contact", "reach"],
  ];
  const steps = (
    <>
      <h2>{t("steps")}</h2>
      <div className="gridCards">
        {["first", "second", "third"].map((k, i) => (
          <section key={k}>
            <span className="tag">0{i + 1}</span>
            <h3>{t(k)}</h3>
            <p>{t(k + "Text")}</p>
          </section>
        ))}
      </div>
    </>
  );
  if (!page)
    return (
      <div className="public">
        <header>
          {logo}
          <div className="siteLinks">
            {links.map(([href, title]) => (
              <Link
                key={title}
                href={path(href)}
                aria-current={info === href ? "page" : undefined}
              >
                {t(title)}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {tools}
            {
              <Button className="primary" onClick={() => open("login")}>
                {t("login")}
              </Button>
            }
          </div>
        </header>
        <main>
          {info === "contact" ? (
            <div className="contactGrid">
              <section className="contactIntro">
                <small>EDUSPACE / ENGLISH ACADEMY</small>
                <h1>{t("question")}</h1>
                {contactDetails}
                <p>{t("privacy")}</p>
              </section>
              <section>
                {sent ? (
                  <h2 role="status">✓ {t("sent")}</h2>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const data = new FormData(e.currentTarget);
                      void post("inquiry", {
                        name: data.get("name"),
                        phone: data.get("phone"),
                        message:
                          (topic ? topic + " · " : "") + data.get("question"),
                      });
                    }}
                  >
                    {field("name")}
                    {field("phone", "phone", "tel")}
                    <label>
                      {t("topic")}
                      <select
                        value={topic}
                        onChange={(e) => choose(e.target.value)}
                      >
                        <option value="">{t("other")}</option>
                        {programs.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {t("question")}
                      <textarea name="question" required maxLength={900} />
                    </label>
                    <Button disabled={busy} className="primary">
                      {t("send")}
                      <Send />
                    </Button>
                  </form>
                )}
              </section>
            </div>
          ) : (
            <>
              <div className="hero">
                <small>EDUSPACE　/　ENGLISH ACADEMY</small>
                <h1>
                  {t(
                    info === "about"
                      ? "mission"
                      : info === "programs"
                        ? "ideas"
                        : "hero",
                  )}
                </h1>
                <p>
                  {t(
                    info === "about"
                      ? "focus"
                      : info === "programs"
                        ? "ideasText"
                        : "intro",
                  )}
                </p>
                <Button asChild className="primary">
                  <Link href={path(info ? "contact" : "programs")}>
                    {t(info ? "reach" : "courses")}
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
              {description && info !== "programs" && (
                <section>
                  <h2>{t("about")}</h2>
                  <p className="whitespace-pre-wrap">{description}</p>
                  {contactDetails}
                </section>
              )}
              {info === "about" ? (
                steps
              ) : (
                <>
                  {!info && (
                    <div className="row">
                      <h2>{t("ideas")}</h2>
                      <Link href={path("about")}>{t("about")} ↗</Link>
                    </div>
                  )}
                  {!info && <p>{t("ideasText")}</p>}
                  <div className="gridCards">
                    {programs.map((x, i) => {
                      const Icon = [
                        BookOpen,
                        UsersRound,
                        GraduationCap,
                        NotebookPen,
                      ][i];
                      return (
                        <section className="program" key={x}>
                          <i className={"tone" + i}>
                            <Icon />
                          </i>
                          <small>
                            {["A1 – A2", "A2 – B2", "B1 – C1", "B1 – C1"][i]}
                          </small>
                          <h2>{x}</h2>
                          <p>{t("g" + (i + 1))}</p>
                          <Button asChild>
                            <Link
                              href={
                                path("contact") +
                                "?topic=" +
                                encodeURIComponent(x)
                              }
                            >
                              {t("ask")} <ArrowRight />
                            </Link>
                          </Button>
                        </section>
                      );
                    })}
                  </div>
                  {catalog.length > 0 && <h2>{t("openNow")}</h2>}
                  <div className="gridCards">
                    {catalog.map((c) => (
                      <section key={c.id}>
                        <span className="tag">{c.level}</span>
                        <h2>{c[locale]}</h2>
                        <p>{t("price")}</p>
                        <strong>{money(c.price)}</strong>
                        {enroll && (
                          <Button onClick={() => open(c.id)}>
                            {t("join")}
                          </Button>
                        )}
                      </section>
                    ))}
                  </div>
                </>
              )}
              {!info && steps}
            </>
          )}
          {demo && (
            <section>
              <b>LOCAL DEMO</b>
              <div className="flex flex-wrap gap-2">
                {["ADMIN", "TEACHER", "STUDENT"].map((role) => (
                  <Button
                    key={role}
                    onClick={() => signIn("demo", { role: role.toLowerCase() })}
                  >
                    {t(role)}
                  </Button>
                ))}
              </div>
            </section>
          )}
        </main>
        <footer className="row">
          <strong>EduSpace</strong>
          {contactDetails}
          <Link href={path("contact")}>{t("reach")} ↗</Link>
        </footer>
        {modal === "login"
          ? dialog(
              "login",
              <>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const credentials = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    wait(true);
                    try {
                      const result = await signIn("staff", {
                        ...credentials,
                        redirect: false,
                      });
                      if (result?.ok && !result.error)
                        location.assign(path("dashboard"));
                      else notify(t("badLogin"));
                    } catch {
                      notify(t("error"));
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  {field("email", "email", "email")}
                  <label>
                    {t("secret")}
                    <input
                      required
                      type="password"
                      name="password"
                      autoComplete="current-password"
                    />
                  </label>
                  <Button className="primary" disabled={busy}>
                    {t("login")}
                  </Button>
                </form>
                {setup && (
                  <button onClick={() => open("activate")}>
                    {t("activate")}
                  </button>
                )}
                {google && (
                  <Button onClick={() => signIn("google")}>
                    Google · {t("login")}
                  </Button>
                )}
                {bot && <Telegram bot={bot} />}
              </>,
            )
          : modal === "activate" && setup
            ? dialog(
                "activate",
                form(
                  "activate",
                  <>
                    {field("code", "code", "password")}
                    {field("name")}
                    {field("email", "email", "email")}
                    {pass()}
                  </>,
                ),
              )
            : modal &&
              dialog(
                "join",
                form(
                  "lead",
                  <>
                    {field("name")}
                    {field("phone", "phone", "tel")}
                    {select("courseId", "course", courseList(catalog), modal)}
                  </>,
                  {},
                  "send",
                ),
              )}
        {toastUI}
      </div>
    );
  if (isError) return <main>{t("error")}</main>;
  if (!d)
    return (
      <main className="animate-pulse">
        <div className="hero">EduSpace</div>
      </main>
    );
  const admin = d.role === "ADMIN",
    student = d.role === "STUDENT",
    allowed = pages.filter(
      (p) =>
        admin ||
        ![
          "leads",
          ...(student ? ["students", "teachers"] : ["finance"]),
        ].includes(p),
    );
  const students = d.users.filter((u) => u.role === "STUDENT"),
    teachers = d.users.filter((u) => u.role === "TEACHER");
  const people = (page === "teachers" ? teachers : students)
    .filter(
      (x) =>
        (!group || x.groupId === group) &&
        [x.name, x.phone, x.email]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) => (sort ? a.name.localeCompare(b.name) : 0));
  const who = (id: string) => d.users.find((u) => u.id === id)?.name || "—",
    gn = (id?: string | null) => d.groups.find((g) => g.id === id)?.name || "—",
    course = (id: string) => d.courses.find((c) => c.id === id);
  const cost = (u: Person) =>
    course(d.groups.find((g) => g.id === u.groupId)?.courseId || "")?.price ||
    0;
  const debt = (u: Person) =>
    Math.max(
      0,
      cost(u) -
        d.payments
          .filter((p) => p.studentId === u.id && p.month === day().slice(0, 7))
          .reduce((a, b) => a + b.amount, 0),
    );
  const groupSelect = select(
    "groupId",
    "group",
    d.groups,
    edit?.groupId || group,
  );
  const studentSelect = select("studentId", "STUDENT", students);
  const filterUI = (
    <select
      aria-label={t("group")}
      value={group}
      onChange={(e) => filter(e.target.value)}
    >
      <option value="">{t("all")}</option>
      {d.groups.map((g) => (
        <option key={g.id} value={g.id}>
          {g.name}
        </option>
      ))}
    </select>
  );
  const meetings = d.meetings.filter(
    (m) => m.date === date && (!group || m.groupId === group),
  );
  const current = meetings.find((m) => m.id === meeting) || meetings[0];
  const table = (keys: string[], rows: ReactNode[][]) => (
    <div className="tablebox">
      <table>
        <thead>
          <tr>
            {keys.map((k, i) => (
              <th key={i}>{k ? t(k) : ""}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <motion.tr
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key={i}
            >
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>{t("empty")}</p>}
    </div>
  );
  const person = (u: Person) => (
    <button
      className="person"
      onClick={() => {
        setEdit(u);
        open("profile");
      }}
    >
      <i>{initials(u.name)}</i>
      {u.name}
    </button>
  );
  function csv() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            [
              [t("name"), t("phone"), "Email", t("group")],
              ...people.map((u) => [u.name, u.phone, u.email, gn(u.groupId)]),
            ]
              .map((r) =>
                r
                  .map(
                    (v) =>
                      '"' +
                      v.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') +
                      '"',
                  )
                  .join(","),
              )
              .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = page + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const add = (p: string, label = "add") => (
    <Button
      className="primary"
      onClick={() => {
        setEdit(undefined);
        open(p);
      }}
    >
      <Plus />
      {t(label)}
    </Button>
  );
  const drag = (id: string, kind: string) => ({
    draggable: admin,
    onDragStart: (e: React.DragEvent) => {
      e.stopPropagation();
      e.dataTransfer.setData(kind, id);
    },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => {
      e.stopPropagation();
      const other = e.dataTransfer.getData(kind);
      if (other && other !== id) void post("swap", { kind, id, other });
    },
  });
  const name = edit?.name || "";
  const forms: Record<string, ReactNode> = {
    students: form(
      "person",
      <>
        {field("name", "name", "text", name)}
        {field("email", "email", "email", edit?.email)}
        {field("phone", "phone", "tel", edit?.phone)}
        {page === "students" && groupSelect}
      </>,
      { id: edit?.id, role: page === "teachers" ? "TEACHER" : "STUDENT" },
    ),
    groups: form(
      "group",
      <>
        {field("name", "title")}
        {select("teacherId", "TEACHER", teachers)}
        {select("courseId", "course", courseList(d.courses))}
      </>,
    ),
    schedule: form(
      "meeting",
      <>
        {groupSelect}
        {field("date", "date", "date", date)}
        {field("time", "time", "time")}
        {field("room")}
      </>,
    ),
    finance: form(
      "pay",
      <>
        {studentSelect}
        {field("amount", "amount", "number")}
        {field("month", "period", "month", day().slice(0, 7))}
        <select name="provider">
          {["CASH", "CLICK", "PAYME", "UZUM"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {field("reference", "receipt", "text", "", true)}
      </>,
    ),
    notices: form(
      "notice",
      <>
        {select("groupId", "group", d.groups, "", true)}
        <label>
          {t("text")}
          <textarea required name="text" />
        </label>
        {field("image", "image", "url", "", true)}
      </>,
      {},
      "send",
    ),
    tasks: form(
      "task",
      <>
        {groupSelect}
        {field("title")}
        {field("due", "due", "date")}
      </>,
    ),
    certificates: form(
      "certificate",
      <>
        {studentSelect}
        {field("title")}
        {field("url", "URL", "url")}
      </>,
    ),
    leads: form(
      "lead",
      <>
        {field("name")}
        {field("phone")}
        {select("courseId", "course", courseList(d.courses))}
      </>,
    ),
    courses: form(
      "course",
      <>
        {["uz", "ru", "en"].map((x) => (
          <label key={x}>
            {x.toUpperCase()}
            <input name={x} required />
          </label>
        ))}
        {field("level")}
        {field("price", "price", "number")}
      </>,
    ),
    module: form(
      "module",
      <>
        {select("courseId", "course", courseList(d.courses))}
        {field("title")}
      </>,
    ),
    lesson: form(
      "lesson",
      <>
        {select(
          "moduleId",
          "module",
          d.courses.flatMap((c) =>
            c.modules.map((m) => ({
              id: m.id,
              name: c[locale] + " / " + m.title,
            })),
          ),
        )}
        {field("title")}
        <select name="kind" value={kind} onChange={(e) => type(e.target.value)}>
          {["Video", "Audio", "PDF", "Quiz"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {kind === "Quiz" ? field("answer") : field("url", "URL", "url")}
      </>,
    ),
    profile: edit && (
      <>
        <h3>{name}</h3>
        <p>
          {edit.email} · {edit.phone} · Telegram {edit.linked ? "✓" : "—"}
        </p>
        <h3>{gn(edit.groupId)}</h3>
        {table(
          ["date", "attendance"],
          d.marks
            .filter((m) => m.studentId === edit.id)
            .map((m) => [
              d.meetings.find((a) => a.id === m.meetingId)?.date,
              t(m.status),
            ]),
        )}
        {table(
          ["tasks", "score"],
          d.tasks.flatMap((a) =>
            a.submissions
              .filter((s) => s.studentId === edit.id)
              .map((s) => [a.title, s.score ?? "—"]),
          ),
        )}
        {admin &&
          table(
            ["period", "amount"],
            d.payments
              .filter((p) => p.studentId === edit.id)
              .map((p) => [p.month, money(p.amount)]),
          )}
        {admin && (
          <div className="row">
            <Button onClick={() => open(page)}>{t("edit")}</Button>
            <Button
              onClick={() =>
                confirm(t("confirm")) && post("archive", { id: edit.id })
              }
            >
              {t("archive")}
            </Button>
          </div>
        )}
      </>
    ),
  };
  forms.teachers = forms.students;
  const when = (
    <div className="tools">
      {filterUI}
      <input
        aria-label={t("date")}
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
    </div>
  );
  const stages = ["new", "contact", "trial", "paid"];
  const content = () => {
    switch (page) {
      case "dashboard":
        return <Dashboard d={d} locale={locale} />;
      case "teachers":
      case "students":
        return (
          <section>
            <div className="tools">
              <label className="search">
                <Search />
                <input
                  placeholder={t("search")}
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              {page === "students" && filterUI}
              <Button onClick={() => order(!sort)}>{sort ? "↓" : "A–Z"}</Button>
              <Button onClick={csv}>
                <Download /> CSV
              </Button>
            </div>
            {table(
              ["name", "phone", page === "students" ? "group" : "groups", ""],
              people.map((u) => [
                person(u),
                u.phone,
                page === "students"
                  ? gn(u.groupId)
                  : d.groups.filter((g) => g.teacherId === u.id).length,
                <button
                  onClick={() => {
                    setEdit(u);
                    open("profile");
                  }}
                >
                  <ChevronRight />
                </button>,
              ]),
            )}
          </section>
        );
      case "groups":
        return (
          <div className="gridCards">
            {d.groups.map((g) => (
              <section key={g.id}>
                <span className="tag">{course(g.courseId)?.level}</span>
                <h2>{g.name}</h2>
                <p>{g.teacher.name}</p>
                {!student && (
                  <b>
                    {t("students")} ·{" "}
                    {students.filter((u) => u.groupId === g.id).length}
                  </b>
                )}
                <Button asChild>
                  <Link href={path("schedule") + "?group=" + g.id}>
                    {t("schedule")}
                    <ArrowRight />
                  </Link>
                </Button>
              </section>
            ))}
          </div>
        );
      case "schedule":
        return (
          <section>
            {when}
            {table(
              ["time", "group", "TEACHER", "room", ""],
              meetings.map((m) => [
                m.time,
                gn(m.groupId),
                d.groups.find((g) => g.id === m.groupId)?.teacher.name,
                m.room,
                <Button asChild>
                  <Link
                    href={path("attendance") + "?id=" + m.id + "&date=" + date}
                  >
                    {t("attendance")}
                  </Link>
                </Button>,
              ]),
            )}
          </section>
        );
      case "attendance":
        return (
          <section>
            {when}
            <div className="tools">
              {meetings.map((m) => (
                <Button
                  key={m.id}
                  className={current?.id === m.id ? "primary" : ""}
                  onClick={() => pick(m.id)}
                >
                  {m.time} · {gn(m.groupId)}
                </Button>
              ))}
            </div>
            {current ? (
              <>
                {table(
                  ["STUDENT", "attendance"],
                  students
                    .filter((u) => u.groupId === current.groupId)
                    .map((u) => {
                      const status = d.marks.find(
                        (m) =>
                          m.studentId === u.id && m.meetingId === current.id,
                      )?.status;
                      return [
                        person(u),
                        student ? (
                          status ? (
                            t(status)
                          ) : (
                            "—"
                          )
                        ) : (
                          <div className="marks">
                            {marks.map((s, i) => {
                              const Icon = [Check, X, Clock, ClipboardCheck][i];
                              return (
                                <button
                                  key={s}
                                  disabled={busy}
                                  aria-pressed={status === s}
                                  aria-label={u.name + " " + t(s)}
                                  title={t(s)}
                                  className={status === s ? s : ""}
                                  onClick={() =>
                                    post("mark", {
                                      studentId: u.id,
                                      meetingId: current.id,
                                      status: s,
                                    })
                                  }
                                >
                                  <Icon />
                                  <span>{t(s)}</span>
                                </button>
                              );
                            })}
                          </div>
                        ),
                      ];
                    }),
                )}
                <div className="legend">
                  {marks.map((m, i) => (
                    <small key={m}>
                      {["✓", "×", "◷", "▣"][i]} {t(m)}
                    </small>
                  ))}
                </div>
              </>
            ) : (
              <p>{t("empty")}</p>
            )}
          </section>
        );
      case "courses":
        return (
          <>
            {admin && (
              <div className="tools">
                {add("module", "module")}
                {add("lesson", "lesson")}
              </div>
            )}
            {d.courses.map((c) => (
              <section key={c.id}>
                <div className="row">
                  <h2>
                    {c[locale]} · {c.level}
                  </h2>
                  <b>{money(c.price)}</b>
                  {admin && (
                    <details className="priceEdit" key={c.price}>
                      <summary>
                        {t("edit")} · {t("price")}
                      </summary>
                      {form(
                        "price",
                        <>
                          {field("price", "price", "number", String(c.price))}
                          <p>{t("impact")}</p>
                        </>,
                        { id: c.id },
                      )}
                    </details>
                  )}
                </div>
                {c.modules.map((m) => (
                  <article key={m.id} {...drag(m.id, "module")}>
                    <h3>
                      {admin && <GripVertical />}
                      {m.title}
                    </h3>
                    {m.lessons.map((l) => (
                      <div
                        key={l.id}
                        {...drag(l.id, "lesson")}
                        className="lesson"
                      >
                        <p>
                          {admin && <GripVertical />}
                          {l.kind} · {l.title}
                        </p>
                        {l.kind === "Quiz" ? (
                          form(
                            "quiz",
                            field("text", "answer"),
                            { id: l.id },
                            "send",
                          )
                        ) : l.kind === "Audio" ? (
                          <audio controls src={l.url!} />
                        ) : l.kind === "Video" ? (
                          <video controls src={l.url!} />
                        ) : (
                          <a href={l.url!} target="_blank" rel="noreferrer">
                            PDF ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </article>
                ))}
              </section>
            ))}
          </>
        );
      case "tasks":
        return d.tasks.map((a) => (
          <section key={a.id}>
            <span className="tag">
              {gn(a.groupId)} · {a.due}
            </span>
            <h2>{a.title}</h2>
            {student &&
              !a.submissions.length &&
              form(
                "submit",
                <textarea name="text" required />,
                { taskId: a.id },
                "send",
              )}
            {a.submissions.map((s) => (
              <article key={s.id}>
                <b>{who(s.studentId)}</b>
                <p>{s.text}</p>
                {student ? (
                  <strong>
                    {t("score")} · {s.score ?? "—"}
                  </strong>
                ) : (
                  form(
                    "grade",
                    field("score", "score", "number", String(s.score ?? "")),
                    { id: s.id },
                  )
                )}
              </article>
            ))}
          </section>
        ));
      case "finance":
        return (
          <>
            <section>
              <h2>
                {t("debt")} · {day().slice(0, 7)}
              </h2>
              {table(
                ["STUDENT", "amount", ""],
                students.filter(debt).map((u) => [
                  u.name,
                  money(debt(u)),
                  admin && u.linked && (
                    <Button onClick={() => post("remind", { studentId: u.id })}>
                      <Send />
                      {t("remind")}
                    </Button>
                  ),
                ]),
              )}
            </section>
            <section>
              {table(
                ["STUDENT", "period", "amount", "receipt"],
                d.payments.map((p) => [
                  who(p.studentId),
                  p.month,
                  money(p.amount),
                  <button
                    onClick={() => {
                      open("receipt");
                      setReceipt(p.id);
                    }}
                  >
                    {p.provider} ↗
                  </button>,
                ]),
              )}
            </section>
          </>
        );
      case "leads":
        return (
          <div className="kanban">
            {stages.map((k, i) => (
              <div
                key={k}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) =>
                  post("move", {
                    stage: i,
                    id: e.dataTransfer.getData("text/plain"),
                  })
                }
              >
                <h3>{t(k)}</h3>
                {d.leads
                  .filter((l) => l.stage === i)
                  .map((l) => (
                    <section
                      key={l.id}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", l.id)
                      }
                    >
                      <b>{l.name}</b>
                      <p>{l.phone}</p>
                      <small>
                        {l.courseId ? course(l.courseId)?.[locale] : t("reach")}
                      </small>
                      <p className="whitespace-pre-wrap">{l.message}</p>
                      <select
                        value={i}
                        onChange={(e) =>
                          post("move", { id: l.id, stage: e.target.value })
                        }
                      >
                        {stages.map((v, j) => (
                          <option key={v} value={j}>
                            {t(v)}
                          </option>
                        ))}
                      </select>
                    </section>
                  ))}
              </div>
            ))}
          </div>
        );
      case "notices":
        return d.notices.map((n) => (
          <section key={n.id}>
            <small>
              {String(n.createdAt).slice(0, 10)} ·{" "}
              {n.groupId ? gn(n.groupId) : t("all")}
            </small>
            <h2>{n.text}</h2>
            {n.image && <img alt="" src={n.image} />}
          </section>
        ));
      case "certificates":
        return (
          <section>
            {table(
              ["STUDENT", "title"],
              d.certificates.map((c) => [
                who(c.studentId),
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.title} ↗
                </a>,
              ]),
            )}
          </section>
        );
      case "settings":
        return (
          <section>
            <h2>{d.name}</h2>
            <p>
              {d.owner ? "Superadmin" : t(d.role)} ·{" "}
              {d.users.find((u) => u.id === d.me)?.email}
            </p>
            <div className="tools">{tools}</div>
            {admin && (
              <article
                className="centerEditor"
                key={String(d.center?.updatedAt)}
              >
                <h3>{t("center")}</h3>
                {form(
                  "center",
                  <>
                    {field(
                      "phone",
                      "phone",
                      "tel",
                      d.center?.phone || "",
                      true,
                    )}
                    {field(
                      "address",
                      "address",
                      "text",
                      d.center?.address || "",
                      true,
                    )}
                    {(["uz", "ru", "en"] as const).map((lang) => (
                      <label key={lang}>
                        {t("about")} · {lang.toUpperCase()}
                        <textarea
                          name={lang}
                          defaultValue={d.center?.[lang] || ""}
                          maxLength={3000}
                        />
                      </label>
                    ))}
                  </>,
                )}
                <Link href={path("about")} target="_blank">
                  {t("about")} ↗
                </Link>
              </article>
            )}
            {d.owner && (
              <article>
                <h3>Telegram</h3>
                <p>{t("botHelp")}</p>
                {d.botConfigured && (
                  <Button disabled={busy} onClick={() => post("setupBot")}>
                    {t("setupBot")}
                  </Button>
                )}
              </article>
            )}
            {admin && (
              <article>
                <h3>{t("change")}</h3>
                {form(
                  "password",
                  <>
                    {pass("current")}
                    {pass()}
                  </>,
                )}
              </article>
            )}
            {d.owner && (
              <article>
                <h3>{t("newAdmin")}</h3>
                {form(
                  "newAdmin",
                  <>
                    {field("name")}
                    {field("email", "email", "email")}
                    {pass()}
                  </>,
                  {},
                  "add",
                )}
                {d.users
                  .filter((x) => x.role === "ADMIN" && x.id !== d.me)
                  .map((x) => (
                    <div className="row" key={x.id}>
                      {x.name} · {x.email}
                      <Button
                        onClick={() =>
                          confirm(t("confirm")) && post("revoke", { id: x.id })
                        }
                      >
                        {t("revoke")}
                      </Button>
                    </div>
                  ))}
              </article>
            )}
            {startCmd && !d.users.find((x) => x.id === d.me)?.linked && (
              <article>
                <p>{t("manualLink")}</p>
                <code style={{ overflowWrap: "anywhere" }}>{startCmd}</code>
                <Button
                  onClick={() =>
                    navigator.clipboard
                      .writeText(startCmd)
                      .then(() => notify("✓"))
                      .catch(() => notify(t("error")))
                  }
                >
                  {t("copy")}
                </Button>
              </article>
            )}
            {d.botConfigured && (
              <Button onClick={() => post("link")}>
                {t("link")}{" "}
                {d.users.find((u) => u.id === d.me)?.linked ? "✓" : ""}
              </Button>
            )}
            <Button onClick={() => signOut({ callbackUrl: "/" + locale })}>
              {t("logout")}
            </Button>
          </section>
        );
    }
  };
  const payment = d.payments.find((p) => p.id === receipt);
  if (payment)
    forms.receipt = (
      <article>
        <h2>EduSpace · {payment.provider}</h2>
        <p>{payment.id}</p>
        <p>
          {who(payment.studentId)} · {payment.month}
        </p>
        <h2>{money(payment.amount)}</h2>
        <p>{payment.reference}</p>
        <Button onClick={() => window.print()}>PDF</Button>
      </article>
    );
  return (
    <div className="shell">
      {menu && <div className="veil" onClick={() => toggle(false)} />}
      <aside className={menu ? "open" : ""}>
        {logo}
        <nav>
          {allowed.map((p) => {
            const Icon = icons[p];
            return (
              <div key={p}>
                {["dashboard", "attendance", "finance"].includes(p) && (
                  <small>
                    {t(
                      p === "dashboard"
                        ? "main"
                        : p === "attendance"
                          ? "study"
                          : "manage",
                    )}
                  </small>
                )}
                <Link
                  onClick={() => toggle(false)}
                  className={p === page ? "active" : ""}
                  href={path(p)}
                >
                  <Icon />
                  {t(p)}
                  {p === "leads" && (
                    <em>{d.leads.filter((l) => !l.stage).length}</em>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="account">
          <i>{initials(d.name)}</i>
          <div>
            <b>{d.name}</b>
            <p>{d.owner ? "Superadmin" : t(d.role)}</p>
          </div>
          <button
            aria-label={t("logout")}
            onClick={() => signOut({ callbackUrl: "/" + locale })}
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <div className="tools">
            <button className="hamb" onClick={() => toggle(true)}>
              <Menu />
            </button>
            <b>{t(page)}</b>
          </div>
          <div className="tools">
            {tools}
            <Link aria-label={t("notices")} href={path("notices")}>
              <Bell />
            </Link>
            <Link href={path("settings")}>
              <i>{initials(d.name)}</i>
            </Link>
          </div>
        </header>
        <motion.main
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {page !== "dashboard" && (
            <div className="row">
              <h1>{t(page)}</h1>
              {forms[page] &&
                (admin || (page === "tasks" && !student)) &&
                add(page)}
            </div>
          )}
          {allowed.includes(page as Page) ? content() : t("error")}
          {(["tasks", "notices", "courses", "groups"] as const).map(
            (k) =>
              page === k &&
              !d[k].length && <section key={k}>{t("empty")}</section>,
          )}
        </motion.main>
      </div>
      {modal && dialog(modal, forms[modal])}
      {toastUI}
    </div>
  );
}
