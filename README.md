# EDUCONTROL — To'liq Ishlaydigan O'quv Markazi Boshqaruv Tizimi

## Loyiha Tuzilishi
- `server.js` — Node.js + Express backend API, JSON ma'lumotlar bazasi (`data/db.json`) va har 10 soniyada HMAC-SHA256 bilan yangilanuvchi dinamik QR davomat serveri.
- `public/index.html` — Asosiy veb-interfeys (geometrik fon naqshi bilan).
- `public/styles.css` — Uslublar, modal oynalar va PDF/Chek chop etish qoidalari.
- `public/app.js` — 4 ta rol (Admin, O'qituvchi, O'quvchi, Ota-ona), jonli QR generator, kamera QR skaneri, CRM voronka, KPI oylik, P&L moliya, test tuzish va Telegram bot interfeysi.

## Ishga Tushirish
```bash
npm install
npm start
```
Brauzerda `http://localhost:3000` manzilini oching.
