import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
for (const entry of [
  "src",
  "messages",
  "public",
  "postcss.config.js",
  "next.config.js",
])
  cpSync("apps/web/" + entry, entry, {
    recursive: true,
    errorOnExist: true,
    force: false,
  });
const config = JSON.parse(readFileSync("apps/web/tsconfig.json", "utf8"));
config.compilerOptions.paths["shared/*"] = ["./packages/shared/*"];
config.compilerOptions.paths["bot/*"] = ["./apps/bot/src/*"];
config.include = [
  "next-env.d.ts",
  "src/**/*.ts",
  "src/**/*.tsx",
  ".next/types/**/*.ts",
];
writeFileSync("tsconfig.json", JSON.stringify(config), { flag: "wx" });
execSync("npx prisma generate", { stdio: "inherit" });
if (process.env.DATABASE_URL && process.env.VERCEL_ENV === "production")
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL:
        process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
    },
  });
execSync("npx next build", { stdio: "inherit" });
