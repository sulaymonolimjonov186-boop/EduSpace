import { createWebhook, alertAdmin } from "bot/index";
let handler: ReturnType<typeof createWebhook> | undefined;
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (
    !secret ||
    !process.env.TELEGRAM_BOT_TOKEN ||
    req.headers.get("x-telegram-bot-api-secret-token") !== secret
  )
    return new Response(null, { status: 403 });
  try {
    return await (handler ??= createWebhook())(req);
  } catch {
    await alertAdmin("⚠ EduSpace webhook");
    return new Response(null, { status: 500 });
  }
}
