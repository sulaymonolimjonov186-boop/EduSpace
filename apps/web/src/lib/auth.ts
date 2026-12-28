import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { getServerSession, type NextAuthOptions } from "next-auth";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { db, refresh } from "./db";
import { authenticate } from "./staff";
const e = process.env;
export const demo = e.LOCAL_DEMO === "true" && e.NODE_ENV === "development";
export const auth: NextAuthOptions = {
  secret:
    e.NEXTAUTH_SECRET ||
    (e.DATABASE_URL
      ? createHmac("sha256", e.DATABASE_URL)
          .update("EduSpace session signing v1")
          .digest("hex")
      : undefined),
  session: { strategy: "jwt", maxAge: 43200 },
  providers: [
    Credentials({
      id: "staff",
      name: "Staff",
      credentials: { email: {}, password: { type: "password" } },
      async authorize(c) {
        const row = await authenticate(c?.email || "", c?.password || "");
        return row
          ? {
              id: row.userId,
              email: row.user.email,
              name: row.user.name,
              version: row.version,
            }
          : null;
      },
    }),
    Google({
      clientId: e.GOOGLE_CLIENT_ID || "",
      clientSecret: e.GOOGLE_CLIENT_SECRET || "",
    }),
    Credentials({
      id: "telegram",
      name: "Telegram",
      credentials: { payload: { type: "text" } },
      async authorize(c) {
        if (!e.TELEGRAM_BOT_TOKEN || !c) return null;
        const { hash, ...fields } = JSON.parse(c.payload);
        if (
          !/^\d+$/.test(fields.id) ||
          !(Math.abs(Date.now() / 1000 - Number(fields.auth_date)) < 300) ||
          !/^[a-f0-9]{64}$/.test(hash)
        )
          return null;
        const sig = createHmac(
          "sha256",
          createHash("sha256").update(e.TELEGRAM_BOT_TOKEN).digest(),
        )
          .update(
            Object.keys(fields)
              .sort()
              .map((k) => k + "=" + fields[k])
              .join("\n"),
          )
          .digest();
        if (!timingSafeEqual(sig, Buffer.from(hash, "hex"))) return null;
        return db.user.findFirst({
          where: { telegram: String(fields.id), staff: null, active: true },
        });
      },
    }),
    ...(demo
      ? [
          Credentials({
            id: "demo",
            name: "Demo",
            credentials: { role: {} },
            async authorize(c) {
              if (!["admin", "teacher", "student"].includes(c?.role || ""))
                return null;
              return db.user.findUnique({
                where: { email: c?.role + "@demo.invalid" },
              });
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return !!user;
      if (
        !user.email ||
        !(profile as { email_verified?: boolean })?.email_verified
      )
        return false;
      const email = user.email.toLowerCase();
      if (await db.staff.findFirst({ where: { user: { email } } }))
        return false;
      const admin = false;
      const row = await db.user.upsert({
        where: { email },
        create: {
          email,
          name: user.name || email,
          role: admin ? "ADMIN" : "STUDENT",
        },
        update: admin ? { role: "ADMIN" } : {},
      });
      user.id = row.id;
      await refresh();
      return row.active;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.version = (user as { version?: number }).version ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user)
        Object.assign(session.user, { id: token.sub, version: token.version });
      return session;
    },
  },
};
export async function viewer() {
  const session = (await getServerSession(auth))?.user as
    { id?: string; version?: number } | undefined;
  if (!session?.id) return null;
  const user = await db.user.findFirst({
    where: { id: session.id, active: true },
    include: { staff: { select: { version: true } } },
  });
  return user && (user.staff?.version ?? 0) === (session.version ?? 0)
    ? user
    : null;
}
