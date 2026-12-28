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
      (!"about contact programs dashboard students teachers groups schedule attendance courses tasks finance leads notices settings certificates"
        .split(" ")
        .includes(page[0]) ||
        page.length > 1))
  )
    notFound();
  const e = process.env;
  const google = !!(
    e.NEXTAUTH_SECRET &&
    e.NEXTAUTH_URL &&
    e.GOOGLE_CLIENT_ID &&
    e.GOOGLE_CLIENT_SECRET
  );
  const bot =
    e.NEXTAUTH_SECRET &&
    e.NEXTAUTH_URL &&
    e.TELEGRAM_BOT_TOKEN &&
    e.TELEGRAM_WEBHOOK_SECRET
      ? e.TELEGRAM_BOT_USERNAME || ""
      : "";
  const user = await viewer();
  const setup = !user && !(await db.staff.count({ where: { owner: true } }));
  const info =
    page && ["about", "contact", "programs"].includes(page[0]) ? page[0] : "";
  if (!user && page && !info) redirect("/" + locale);
  const courses = !page || info ? await db.course.findMany({orderBy:{id:"asc"}}) : [];
  if (user && !page) redirect("/" + locale + "/dashboard");
  return (
    <Client
      locale={locale as "uz" | "ru" | "en"}
      messages={
        (await import("../../../../messages/" + locale + ".json")).default
      }
      info={info}
      page={info ? undefined : page?.[0]}
      catalog={courses} initialCenter={await db.center.findUnique({where:{id:1}})}
      setup={setup}
      demo={demo}
      google={google}
      bot={bot}
      enroll={!setup || demo || google}
    />
  );
}
