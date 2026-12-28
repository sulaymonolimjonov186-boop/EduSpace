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
  const preview =
    !process.env.DATABASE_URL ||
    (!demo &&
      (!process.env.NEXTAUTH_SECRET ||
        !process.env.GOOGLE_CLIENT_ID ||
        !process.env.GOOGLE_CLIENT_SECRET));
  const courses =
    process.env.DATABASE_URL && !page ? await db.course.findMany() : [];
  const user = preview ? null : await viewer();
  if (!preview && !user && page) redirect("/" + locale);
  if (user && !page) redirect("/" + locale + "/dashboard");
  return (
    <Client
      locale={locale as "uz" | "ru" | "en"}
      messages={
        (await import("../../../../messages/" + locale + ".json")).default
      }
      page={page?.[0]}
      preview={preview}
      catalog={
        preview && !courses.length && !page
          ? (await import("@/lib/sample.json")).default.courses
          : courses
      }
      demo={demo}
      google={!!process.env.GOOGLE_CLIENT_ID}
      bot={process.env.TELEGRAM_BOT_USERNAME || ""}
    />
  );
}
