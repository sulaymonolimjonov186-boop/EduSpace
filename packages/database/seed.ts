import { PrismaClient } from "@prisma/client";
import { day } from "../shared/input";
const db = new PrismaClient();
async function seed() {
  if (process.env.LOCAL_DEMO !== "true" || (await db.user.count()))
    throw Error("Only for empty LOCAL_DEMO databases");
  await db.$transaction(
    async (d) => {
      await d.user.create({
        data: {
          name: "Aziz Karimov",
          email: "admin@demo.invalid",
          role: "ADMIN",
        },
      });
      const names = [
        "Madina Aliyeva",
        "Jasur Akramov",
        "Sevara Nosirova",
        "Asilbek Sobirov",
        "Malika Saidova",
        "Javohir Ismoilov",
        "Aziza Valiyeva",
        "Ali Anvarov",
        "Shahnoza Rasulova",
        "Kamron Hakimov",
        "Nodira Yunusova",
        "Lola Ergasheva",
      ];
      for (const [i, en] of [
        "General English",
        "IELTS Intensive",
        "Speaking Club",
        "Business English",
      ].entries()) {
        const course = await d.course.create({
          data: {
            en,
            uz: [
              "Umumiy ingliz tili",
              "IELTS intensiv",
              "Suhbat klubi",
              "Biznes ingliz tili",
            ][i],
            ru: [
              "Общий английский",
              "Интенсив IELTS",
              "Разговорный клуб",
              "Деловой английский",
            ][i],
            price: [650000, 890000, 420000, 780000][i],
            level: ["A2", "C1", "B1", "B2"][i],
            modules: {
              create: {
                title: "Everyday English",
                lessons: {
                  create: {
                    title: "She ___ to work every day. (go)",
                    kind: "Quiz",
                    answer: "goes",
                  },
                },
              },
            },
          },
        });
        const teacher = await d.user.create({
          data: {
            role: "TEACHER",
            email: (i ? "t" + i : "teacher") + "@demo.invalid",
            name: [
              "Nilufar Ahmedova",
              "Timur Akbarov",
              "Kamola Rustamova",
              "Bobur Azizov",
            ][i],
          },
        });
        const g = await d.group.create({
          data: {
            name: [
              "General English • A2",
              "IELTS • 7.0",
              "Speaking • B1",
              "Business • B2",
            ][i],
            teacherId: teacher.id,
            courseId: course.id,
            tasks: {
              create: {
                title: "Describe your favourite place in 100 words.",
                due: day(3),
              },
            },
          },
        });
        const meetings = [];
        for (let j = -3; j <= 3; j++)
          meetings.push(
            await d.meeting.create({
              data: {
                groupId: g.id,
                date: day(j),
                time: ["09:00", "11:30", "14:00", "16:00"][i],
                room: "20" + (i + 1),
              },
            }),
          );
        for (let j = 0; j < 12 - 2 * i; j++) {
          const idx = i * 12 + j,
            student = await d.user.create({
              data: {
                name: names[(j + i) % 12],
                email: (idx ? "s" + idx : "student") + "@demo.invalid",
                phone: "+998 00 000 00 " + String(idx).padStart(2, "0"),
                groupId: g.id,
                createdAt: new Date(day(-idx - 1)),
              },
            });
          for (const m of meetings.slice(0, 3))
            await d.attendance.create({
              data: {
                meetingId: m.id,
                studentId: student.id,
                status: j === 3 ? "ABSENT" : j === 6 ? "LATE" : "PRESENT",
              },
            });
          if (j !== 2) {
            const date = day(-[0, 1, 1, 2, 3, 3, 3, 4, 5, 6, 6, 6][j]);
            await d.payment.create({
              data: {
                month: date.slice(0, 7),
                studentId: student.id,
                amount: course.price,
                provider: "CASH",
                createdAt: new Date(date + "T08:00:00+05:00"),
              },
            });
          }
        }
        await d.lead.create({
          data: {
            name: names[i],
            phone: "+998 00 000 01 0" + i,
            courseId: course.id,
            stage: i,
          },
        });
      }
    },
    { timeout: 30000 },
  );
}
seed().finally(() => db.$disconnect());
