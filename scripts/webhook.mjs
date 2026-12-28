import { Bot } from "grammy";
const { TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXTAUTH_URL } =
  process.env;
if (
  !TELEGRAM_BOT_TOKEN ||
  !TELEGRAM_WEBHOOK_SECRET ||
  !NEXTAUTH_URL?.startsWith("https://")
)
  throw Error("Check .env");
const bot = new Bot(TELEGRAM_BOT_TOKEN);
await bot.api.setWebhook(new URL("/api/telegram", NEXTAUTH_URL).href, {
  secret_token: TELEGRAM_WEBHOOK_SECRET,
  allowed_updates: ["callback_query", "message"],
});
console.log("Webhook OK");
