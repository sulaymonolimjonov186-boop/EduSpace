import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const secret = () => randomBytes(32).toString("hex");
const password = secret();
const env = readFileSync(".env.example", "utf8")
  .replaceAll("localdev", password)
  .replace("NEXTAUTH_SECRET=", "NEXTAUTH_SECRET=" + secret())
  .replace("TELEGRAM_WEBHOOK_SECRET=", "TELEGRAM_WEBHOOK_SECRET=" + secret());
writeFileSync(".env", env, { flag: "wx", mode: 0o600 });
