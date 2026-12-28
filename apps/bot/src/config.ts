import { createHmac } from "node:crypto";
import { Api } from "grammy";
export function webhookSecret() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return (
    process.env.TELEGRAM_WEBHOOK_SECRET ||
    (token
      ? createHmac("sha256", token)
          .update("eduspace-telegram-webhook-v1")
          .digest("hex")
      : undefined)
  );
}
export async function connectBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw Error("Missing bot");
  const api = new Api(token);
  const base =
    process.env.NEXTAUTH_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "");
  const url = new URL("/api/telegram", base);
  if (url.protocol !== "https:") throw Error("HTTPS required");
  const old = await api.getWebhookInfo();
  if (old.url && old.url !== url.href) throw Error("Bot already connected");
  await api.setWebhook(url.href, {
    secret_token: webhookSecret(),
    allowed_updates: ["message", "callback_query"],
  });
  if ((await api.getWebhookInfo()).url !== url.href)
    throw Error("Webhook unavailable");
  return (await api.getMe()).username;
}
