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
if (process.env.VERCEL_ENV==="production" && Date.now()<Date.parse("2026-12-28T20:50:00Z")) {
 const {Api}=await import("grammy")
 const {PrismaClient}=await import("@prisma/client")
 const db=new PrismaClient()
 let step="credentials"
 try{
 const token=process.env.TELEGRAM_BOT_TOKEN
 if(!token)throw Error()
 const api=new Api(token)
 step="getMe"
 const me=await api.getMe()
 console.log("EDUCHECK bot",me.is_bot)
 step="webhook"
 const info=await api.getWebhookInfo()
 console.log("EDUCHECK webhook",!info.url?"missing":info.url==="https://eduspace-academy-186.vercel.app/api/telegram"?"matched":"different", "pending",info.pending_update_count, "lastError",!!info.last_error_date)
 step="owner"
 const owner=await db.user.findFirst({where:{role:"ADMIN",active:true,staff:{owner:true}},select:{telegram:true}})
 if(!owner?.telegram)console.log("EDUCHECK unlinked")
 else{
 step="delivery"
 const chat=await api.getChat(owner.telegram)
 if(chat.type!=="private"||String(chat.id)!==owner.telegram)throw Error()
 const guard="test-telegram-private-20261229"
 const sent=await db.link.createMany({data:[{token:guard,userId:(await db.staff.findFirstOrThrow({where:{owner:true}})).userId,expires:new Date(0)}],skipDuplicates:true})
 if(sent.count){
 const msg=await api.sendMessage(chat.id,"✅ EduSpace · Sinov xabari. Saytdan Telegram hisobingizga xabar yuborish ishlayapti.")
 console.log("EDUCHECK delivered",!!msg.message_id)
 }
 }
 }catch(e){console.log("EDUCHECK failed",step,Number(e.error_code)||0)}finally{await db.$disconnect()}
}
