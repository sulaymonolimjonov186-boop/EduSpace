# EduSpace

Ingliz tili markazi uchun Next.js va TypeScript ilovasi. PostgreSQL, Prisma, Redis, Auth.js (NextAuth 4), next-intl, next-themes, Tailwind, Radix Slot, Framer Motion, TanStack Query, Zustand, Recharts va grammY ishlatiladi. Veb va bot bitta ma’lumotlar bazasidan foydalanadi.

## 1. Kompyuterda sinash

Node.js 22, npm, Docker Compose v2 va bo‘sh 3000, 5432, 6379 portlari kerak. Barcha buyruqlarni loyiha ildizida bajaring.

~~~sh
npm ci
npm run setup
docker compose up -d --wait postgres redis
npx prisma generate
npx prisma migrate deploy
~~~

Setup tasodifiy maxfiy qiymatlarni ildizdagi .env ga yozadi va mavjud faylni almashtirmaydi. Sinov uchun ushbu faylda LOCAL_DEMO=true qiling. Faqat bo‘sh mahalliy bazada quyidagilarni bajaring.

~~~sh
npm run seed
npm run dev
~~~

[Mahalliy sayt](http://localhost:3000/uz) pastida LOCAL DEMO bo‘limidan rolni tanlang. Boshqa rolga kirish uchun avval hisobdan chiqing. Demo ma’lumotlari sun’iy. Demo bazasini internetga chiqarmang. Ishlab chiqarish rejimida demo orqali kirish o‘chirilgan.

## 2. Markazni sozlash

1. Haqiqiy markaz uchun alohida toza bazadan boshlang. LOCAL_DEMO=false qoldiring. ADMIN_EMAIL ga rahbarning Google manzilini kiriting.
2. Google OAuth Web client uchun NEXTAUTH_URL ga mos origin va /api/auth/callback/google bilan tugaydigan redirect URI kiriting. Mahalliy misol http://localhost:3000/api/auth/callback/google. GOOGLE_CLIENT_ID va GOOGLE_CLIENT_SECRET ni .env ga yozing. Serverni qayta boshlang.
3. Administrator Google orqali kiradi. Kurslar bo‘limidan uch tildagi nom, daraja va oylik narxni kiriting. Modullar va darslarni qo‘shing. Audio, video va PDF HTTPS havolalari to‘g‘ridan to‘g‘ri faylga olib borishi kerak. Quiz qisqa matnli javobni tekshiradi. Bir moduldagi darslarni yoki bir kursdagi modullarni sichqoncha bilan sudrab almashtiring.
4. O‘qituvchilar bo‘limida o‘qituvchini birinchi Google kirishidan avval aniq Google manzili bilan yarating. Guruhlar bo‘limida kurs va o‘qituvchini biriktiring. O‘quvchini oldindan yarating yoki Google orqali o‘zi kirgan bo‘lsa, profilidan guruhga biriktiring. O‘quvchi bir vaqtda bir guruhda o‘qiydi. Email o‘zgartirish yopilgan.
5. Dars jadvaliga guruh, sana, boshlanish vaqti va xona qo‘shing. Sana Toshkent vaqti bilan ishlaydi. Bir vaqtdagi aynan bir xil boshlanishlar tekshiriladi. Dars davomiyligi va qisman kesishuv hisoblanmaydi.
6. O‘qituvchi Davomat bo‘limida sana va darsni tanlaydi. ✓ keldi, × kelmadi, soat kechikdi, hujjat sababli. Har bosish darhol saqlanadi. Boshqa belgini bosish yozuvni yangilaydi. Davomat foizi belgilangan yozuvlardan hisoblanadi. Keldi va kechikdi qatnashgan deb olinadi.
7. Uy vazifalari bo‘limida topshiriq va muddat bering. O‘quvchi javobni bir marta yuboradi. O‘qituvchi 0–100 ball qo‘yadi.
8. Moliya bo‘limida faqat tasdiqlangan to‘lovlarni qo‘lda kiriting. Oylik qoldiq joriy narxdan shu oy uchun yozilgan summani ayiradi. Click, Payme va Uzum to‘lov manbalari sifatida qayd etiladi. Bankdan pul yechish, provayder callbacklari va fiskal chek integratsiyasi yo‘q. Chek oynasi ichki kvitansiyani chop etadi.
9. Sinov darsiga yozilganlar Murojaatlar bo‘limiga keladi. Bosqichni sudrab yoki ro‘yxatdan tanlab o‘zgartiring. E’lon yuborishda guruh tanlanmasa, e’lon barcha o‘quvchilarga ko‘rinadi. Telegram faqat hisobini ulaganlarga yuboradi.

## 3. Telegram

BotFather orqali bot yarating. TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME (@ belgisiz), TELEGRAM_ADMIN_CHAT (adminning shaxsiy chat ID raqami) ni belgilang. Admin botga /start yuborsin. BotFather /setdomain orqali sayt domenini ulang. NEXTAUTH_URL saytning tashqaridan ochiladigan HTTPS origin manzili bo‘lsin. Sozlamalar o‘zgargach ilovani qayta boshlang.

~~~sh
node --env-file=.env scripts/webhook.mjs
~~~

Webhook manzili /api/telegram. Foydalanuvchi saytda Sozlamalar → Telegramni ulash orqali 5 daqiqalik bir martalik havolani oladi. Botda Start tugmasini bosib tilni tanlaydi. Keyingi safar saytdagi Telegram widget orqali ham kirishi mumkin.

- /profile, /schedule va /courses barcha rollar uchun.
- /tasks topshiriqlar va baholarni ko‘rsatadi. /submit ID javob matni orqali yuboriladi.
- /certificates admin joylagan PDF havolalarini hujjat sifatida qaytaradi.
- /schedule bugungi darslarda o‘qituvchiga ✓ va × tugmalarini chiqaradi.
- /leads orqali ulangan admin yangi murojaatni bog‘lanildi holatiga o‘tkazadi.

## 4. Server

Yangi serverda npm run setup bilan .env yarating. Domen va xizmat kalitlarini kiriting. Docker ichida baza va Redis manzillari Compose tomonidan beriladi. Agar tashqi baza ishlatilsa, Compose sozlamalarini ham moslashtiring.

~~~sh
docker compose up -d --build
docker compose logs -f web
~~~

HTTPS reverse proxy orqali 127.0.0.1:3000 ga yo‘naltiring. /api/events uchun buffering va siqishni o‘chiring. Redis Pub/Sub hamda Server-Sent Events yangi yozuv haqida signal beradi. TanStack Query ruxsat etilgan ma’lumotni qayta so‘raydi. Qo‘shimcha tekshiruv har 15 soniyada. Onlayn ko‘rsatkichi oxirgi 60 soniyadagi o‘quvchi so‘rovlariga asoslanadi. Redis sozlanmasa, signal va onlayn hisob ishlamaydi, davriy yangilanish saqlanadi.

## 5. Tekshiruv

~~~sh
npx prisma validate
npm run build
npm run check
~~~

Brauzer sinovi uchun lokal demo serverini alohida terminalda ishga tushiring. Faqat test bazasida bajaring, sinov davomat yozadi.

~~~sh
npx playwright install chromium
npm test
~~~

## Tuzilishi va chegaralar

- apps/web/src/app — lokalizatsiyalangan marshrutlar va server API. Ommaviy, o‘quvchi va xodim ekranlari yagona parametrli marshrutdan foydalanadi.
- apps/web/src/components — panel, grafiklar va UI. apps/web/messages — uch tildagi lug‘atlar.
- apps/bot/src — grammY webhook va yuborish funksiyalari. packages/database — sxema, SQL migratsiya va demo. packages/shared — Zod sxemalari.
- Kalitlarni, o‘quvchi ro‘yxatlarini va baza nusxalarini GitHub ga qo‘ymang. Server rollarni bazadan tekshiradi. Interfeysda admin huquqiga o‘tish tugmasi yo‘q.
- Bu dastlabki versiya. Mustaqil imtihon banki, avtomatik sertifikat yaratish, Telegram Mini App, API kalitlarini paneldan boshqarish, navbatli ommaviy yuborish va keng ko‘lamli yuklama sinovi hali yo‘q. Katta bazalar uchun sahifalash va agregat so‘rovlar qo‘shilishi kerak. Ishga tushirishdan avval haqiqiy Google va Telegram hisoblari bilan yopiq sinov, zaxiralash va huquqlar tekshiruvini bajaring.
