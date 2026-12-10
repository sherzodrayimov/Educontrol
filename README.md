# Educontrol

O‘quv markazi boshqaruvi, davomat, kassa va Mock-Lab. To‘plamda GitHub Pages uchun brauzerda ishlaydigan demo hamda bitta markazga mo‘ljallangan Node.js va SQLite serveri bor.

## Yangilangan ish maydoni

- Boshqaruv panelida bugungi darslar, belgilanmagan davomat, murojaat eslatmalari va oylik pul oqimi ko‘rinadi.
- **Qidirish** yoki `⌘ K` / `Ctrl K` orqali bo‘limga o‘ting. Admin o‘quvchini ism yoki telefon orqali topib, kartochkasidan to‘lovga o‘tishi mumkin.
- **Murojaatlar** bo‘limida qayta bog‘lanish uchun sana qo‘ying. **Mock-Lab** bo‘limida oldingi urinish, tahlil va berilgan sertifikatlar ochiladi.

## Yangilangan versiyani Mac’da ishga tushirish

Yangilangan SQLite serveri uchun Node.js 24 yoki undan yangi versiya kerak. Tayyor fayllar bilan quyidagicha boshlang.

```zsh
npm ci
npm test
npm run test:server
npm run demo
```

Demo manzili — <http://localhost:4173/Educontrol/>. Sinov hisoblarini shu brauzerda yaratish, ularga kirish va bir martalik sinov kodi bilan parolini tiklash mumkin. Demo uchun uydirma telefon va parol kiriting. **Sinov rollari bilan tezkor kirish** bo‘limida namunaviy kabinetlar saqlangan. CSS yoki brauzer kutubxonalari o‘zgarganda `npm run build` ni bajaring.

Server rejimini alohida terminal oynasida ishga tushiring.

```zsh
read -rs "EDU_ADMIN_PASSWORD?Admin uchun kamida 12 belgili parol: "
printf '\n'
export EDU_ADMIN_PASSWORD
npm run start:sqlite
```

<http://localhost:3000/> manzilida `admin` logini va kiritgan parolingiz bilan kiring. Dastlabki ishga tushirish bo‘sh SQLite bazasini yaratadi. Admin parolini yaratgach, server jarayoniga qayta yuborish talab qilinmaydi. Parolni terminal buyrug‘iga ochiq yozmang yoki GitHub’ga yuklamang.

1. Admin guruh va xodimlarni yaratadi. O‘quvchilarni bitta-bitta yoki CSV orqali kiritadi.
2. **Hisoblar va zaxira** bo‘limida ota-ona va kassir hisoblarini qo‘shadi. Ota-ona ro‘yxatdagi farzandga bog‘lanadi.
3. Qabul qiluvchining shaxsi tekshirilgach, admin bir martalik taklif kodini beradi. Kod 24 soat amal qiladi. Foydalanuvchi kirish oynasida **Taklif** orqali parol yaratadi.
4. O‘quvchi va ota-ona kirish sahifasidan ro‘yxatdan o‘tish so‘rovini yuborishi mumkin. **Hisoblar va zaxira → Hisob so‘rovlari** bo‘limida admin telefon egasini tekshiradi, ota-onani farzandga bog‘laydi va 24 soat amal qiladigan faollashtirish kodini beradi.
5. **Login yoki parolni unutdingizmi?** tugmasi ro‘yxatdagi telefon orqali tiklash so‘rovini yuboradi. Admin hisob egasini tasdiqlab, 30 daqiqalik tiklash kodini beradi. Kod faqat bir marta ishlaydi. Admin paroli server terminalida `node server.cjs reset-admin` orqali, yangi `EDU_ADMIN_PASSWORD` bilan almashtiriladi.

## Mavjud Render va Supabase versiyasi

`npm start`, `node server.js` va `EDUCONTROL_Start.command` mavjud serverni ishga tushiradi. U avvalgi kirish interfeysini `.legacy/index.html` dan ochadi va amaldagi Render hamda Supabase sozlamalaridan foydalanadi. Avvalgi `public/` interfeysi va SQL fayli ham repozitoriyda qolgan. `npm run start:sqlite` yangilangan serverni alohida ishga tushiradi. Ikkalasini bir vaqtda ochish uchun turli portlardan foydalaning.

## Hosting, baza va zaxira

- GitHub Pages statik demoni nashr qiladi. Markaz uchun serverni HTTPS domenida ishga tushiring. Node jarayoniga `APP_ORIGIN=https://edu.sizning-domeningiz.uz` bering. Reverse proxy so‘rovlarni loopback’dagi Node portiga yo‘naltirsin. `EDUCONTROL_DB` uchun doimiy diskdagi fayl manzilini tanlang.
- `data/educontrol.sqlite`, uning WAL fayli, zaxira, parol va Telegram tokeni serverda qoladi. Eski brauzer saqlagichi yangi demo yoki serverga avtomatik ko‘chmaydi. Mavjud haqiqiy yozuvlar bo‘lsa, alohida eksport va tekshirilgan migratsiya kerak. CSV faqat o‘quvchi, guruh va ota-ona bog‘lanishini import qiladi.
- SQLite zaxirasi olish uchun `node server.cjs backup /xavfsiz-jild/educontrol-2026-12-10.sqlite` buyrug‘ini ishlating. Tiklashni sinash uchun zaxiraning nusxasini yangi manzilga ko‘chiring va serverni o‘sha faylga `EDUCONTROL_DB` orqali yo‘naltiring. Ishlayotgan server bazasini ustidan ko‘chirmang.
- Kassa naqd, karta hamda Click/Payme orqali avval qabul qilingan to‘lovni hisobga yozadi. Provayderdan avtomatik to‘lov qabul qilish uchun shartnoma, test kalitlari va server integratsiyasi kerak. Ichki kvitansiya bo‘yicha QR tizim yozuvini ko‘rsatadi. Davomat hozir qo‘lda belgilanadi.
- Qo‘lda Telegram yuborish uchun server muhitida `TELEGRAM_BOT_TOKEN` belgilanadi. Botni birinchi bo‘lib qabul qiluvchi ochadi. Telegram yetkazilishi, maxfiylik sahifasi, filiallar, chegirma va qaytarish jarayoni, shuningdek avtomatik xabarnomalar relizning keyingi bosqichida markaz talablari bo‘yicha sinovdan o‘tkaziladi.
- Moliya oy bo‘yicha to‘lov va oyliklarni hisoblaydi. Tarixiy to‘lovlar ro‘yxati saqlanadi. Guruh tarifi tarixi va oyma-oy alohida hisob-faktura modeli hali qo‘shilmagan.
