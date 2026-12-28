import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { db } from "./db";
async function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 67108864 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
export async function digest(password: string) {
  const salt = randomBytes(24).toString("hex");
  return salt + ":" + (await derive(password, salt)).toString("hex");
}
export async function authenticate(email: string, password: string) {
  if (!password || password.length > 128 || email.length > 254) return null;
  const row = await db.staff.findFirst({
    where: {
      user: { email: email.trim().toLowerCase(), role: "ADMIN", active: true },
    },
    include: { user: true },
  });
  if (!row || (row.lockedUntil && row.lockedUntil > new Date())) return null;
  const [salt, key] = row.digest.split(":");
  const ok = timingSafeEqual(
    await derive(password, salt),
    Buffer.from(key, "hex"),
  );
  const where = { userId: row.userId, version: row.version };
  if (!ok) {
    const updated = await db.staff.update({
      where,
      data: { failures: { increment: 1 } },
    });
    if (updated.failures >= 6)
      await db.staff.update({
        where,
        data: { failures: 0, lockedUntil: new Date(Date.now() + 600000) },
      });
    return null;
  }
  await db.staff.update({ where, data: { failures: 0, lockedUntil: null } });
  return row;
}
