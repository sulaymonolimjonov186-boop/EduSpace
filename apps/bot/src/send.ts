import { db } from "@/lib/db";
import { Api } from "grammy";
export async function send(
  chat: string | null | undefined,
  text: string,
  image?: string,
) {
  if (!chat || !process.env.TELEGRAM_BOT_TOKEN) return false;
  const api = new Api(process.env.TELEGRAM_BOT_TOKEN);
  try {
    if (image) await api.sendPhoto(chat, image, { caption: text });
    else await api.sendMessage(chat, text);
    return true;
  } catch {
    return false;
  }
}
export async function alertAdmin(text: string) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return false;
  try {
    const owner = await db.user.findFirst({
      where: { staff: { owner: true }, active: true },
      select: { telegram: true },
    });
    return await send(owner?.telegram || process.env.TELEGRAM_ADMIN_CHAT, text);
  } catch {
    return false;
  }
}
