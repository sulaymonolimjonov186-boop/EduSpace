import { notFound, redirect } from "next/navigation";
import { demo, viewer } from "@/lib/auth";
import { db } from "@/lib/db";
import Client from "@/components/Client";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; page?: string[] }>;
}) {
  const { locale, page } = await params;
  if (
    !["uz", "ru", "en"].includes(locale) ||
    (page &&
      (!"dashboard students teachers groups schedule attendance courses tasks finance leads notices settings certificates"
        .split(" ")
        .includes(page[0]) ||
        page.length > 1))
  )
    notFound();
  const user = await viewer();
  if (!user && page) redirect("/" + locale);
  if (user && !page) redirect("/" + locale + "/dashboard");
  return (
    <Client
      locale={locale as "uz" | "ru" | "en"}
      messages={
        (await import("../../../../messages/" + locale + ".json")).default
      }
      page={page?.[0]}
      catalog={user ? [] : await db.course.findMany()}
      demo={demo}
      google={!!process.env.GOOGLE_CLIENT_ID}
      bot={process.env.TELEGRAM_BOT_USERNAME || ""}
    />
  );
}
