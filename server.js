const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT || 3000);
const DB_FILE = path.join(__dirname, 'educontrol_database.json');
const BACKUP_DIR = path.join(__dirname, 'backups');

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

function normalizePhoneOrLogin(val) {
  const raw = String(val || '').trim().toLowerCase();
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 9) return digits.slice(-9);
  return raw;
}

function defaultPasswordForRole(role) {
  if (role === 'admin') return 'admin123';
  if (role === 'teacher') return 'teacher123';
  if (role === 'parent') return 'parent123';
  return 'student123';
}

function ensureCredentials(db) {
  if (!db || !Array.isArray(db.users)) return db;
  db.users = db.users.map((u, idx) => {
    const fallbackLogin = u.role === 'admin' ? 'admin' : (u.phone || u.email || 'user' + (idx + 1));
    return {
      ...u,
      login: String(u.login || fallbackLogin).trim(),
      password: String(u.password || defaultPasswordForRole(u.role)).trim()
    };
  });
  return db;
}

function readServerDb() {
  try {
    if (!fs.existsSync(DB_FILE)) return null;
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return ensureCredentials(db);
  } catch (e) {
    return null;
  }
}

function writeServerDb(db) {
  ensureCredentials(db);
  db._updatedAt = Date.now();
  const json = JSON.stringify(db, null, 2);
  fs.writeFileSync(DB_FILE, json, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const dailyBackup = path.join(BACKUP_DIR, `backup-${today}.json`);
  fs.writeFileSync(dailyBackup, json, 'utf8');
}

function sanitizeDbForClient(db, role, userId) {
  if (!db) return null;
  const copy = JSON.parse(JSON.stringify(db));
  if (Array.isArray(copy.users)) {
    copy.users = copy.users.map(({ password, ...rest }) => rest);
  }
  if (role === 'student' && Array.isArray(copy.tests)) {
    copy.tests = copy.tests.map((t) => {
      const alreadyDone = Array.isArray(t.results) && t.results.some((r) => r.studentId === userId);
      if (alreadyDone) return t;
      return {
        ...t,
        questions: (t.questions || []).map(({ correctIndex, explanation, ...safeQ }) => safeQ)
      };
    });
  }
  return copy;
}

function getLocalNetworkIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 15 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload juda katta'));
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch (e) {
        reject(new Error('JSON format xatosi'));
      }
    });
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, apikey, Authorization, x-user-role, x-user-id');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = (req.url || '/').split('?')[0];

  // Telegram Bot API Proxy (CORS va tarmoq barqarorligi uchun)
  if (reqUrl === '/api/telegram/proxy' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const token = String(body.token || '').trim();
      const tgMethod = String(body.method || '').trim();
      const payloadStr = JSON.stringify(body.payload || {});

      if (!token || !/^[a-zA-Z0-9_]+$/.test(tgMethod)) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, description: "Noto'g'ri token yoki metod" }));
        return;
      }

      const tgReq = https.request(
        {
          hostname: 'api.telegram.org',
          path: '/bot' + token + '/' + tgMethod,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payloadStr)
          }
        },
        (tgRes) => {
          let data = '';
          tgRes.on('data', (chunk) => (data += chunk));
          tgRes.on('end', () => {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(data);
          });
        }
      );
      tgReq.on('error', (err) => {
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, description: err.message }));
      });
      tgReq.write(payloadStr);
      tgReq.end();
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, description: err.message }));
    }
    return;
  }

  // 1. Server-side Login tekshiruvi
  if (reqUrl === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const db = readServerDb();
      if (!db || !Array.isArray(db.users) || db.users.length === 0) {
        // Server bazasi hali bo'sh bo'lsa, brauzerning local bazasiga ruxsat berish
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'fallback_local' }));
        return;
      }
      const inputRaw = String(body.login || '').trim().toLowerCase();
      const inputNorm = normalizePhoneOrLogin(body.login);
      const inputPass = String(body.password || '').trim();

      const matched = db.users.find((u) => {
        const uPass = String(u.password || defaultPasswordForRole(u.role)).trim();
        if (uPass !== inputPass) return false;
        const candidates = [
          String(u.login || '').trim().toLowerCase(),
          normalizePhoneOrLogin(u.login),
          String(u.phone || '').trim().toLowerCase(),
          normalizePhoneOrLogin(u.phone),
          String(u.email || '').trim().toLowerCase(),
          String(u.name || '').trim().toLowerCase(),
          u.role === 'admin' ? 'admin' : ''
        ].filter(Boolean);
        return candidates.includes(inputRaw) || candidates.includes(inputNorm);
      });

      if (!matched) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: "Login/telefon raqam yoki parol noto'g'ri!" }));
        return;
      }
      const { password, ...safeUser } = matched;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, user: safeUser }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  // 2. Server-side Mock-Lab Test Baholash (Javoblarni brauzerga bermasdan tekshirish)
  const gradeMatch = reqUrl.match(/^\/api\/tests\/([^/]+)\/grade$/);
  if (gradeMatch && req.method === 'POST') {
    try {
      const testId = gradeMatch[1];
      const body = await readJsonBody(req);
      const db = readServerDb();
      if (!db || !Array.isArray(db.tests)) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Server bazasi topilmadi' }));
        return;
      }
      const test = db.tests.find((t) => t.id === testId);
      const student = (db.users || []).find((u) => u.id === body.studentId);
      if (!test || !student) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: "Test yoki o'quvchi topilmadi" }));
        return;
      }

      const answers = Array.isArray(body.answers) ? body.answers : [];
      let score = 0;
      test.questions.forEach((q, idx) => {
        if (Number(answers[idx]) === Number(q.correctIndex)) score++;
      });
      const total = test.questions.length || 1;
      const percentage = Math.round((score / total) * 100);
      const passPct = Number(test.passingScorePercent || 80);
      const certNo = percentage >= passPct ? `CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` : '';

      const result = {
        id: 'res_' + Date.now().toString(36),
        studentId: student.id,
        studentName: student.name,
        answers,
        score,
        total,
        percentage,
        timeSpentSeconds: Number(body.timeSpentSeconds || 60),
        violations: Number(body.violations || 0),
        certNo,
        date: new Date().toISOString().slice(0, 10)
      };

      if (!Array.isArray(test.results)) test.results = [];
      test.results = test.results.filter((r) => r.studentId !== student.id);
      test.results.unshift(result);

      writeServerDb(db);
      const safeDb = sanitizeDbForClient(db, 'student', student.id);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, result, gradedTest: test, db: safeDb }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  // 3. Baza sinxronizatsiyasi (O'quvchilar uchun javob kalitlari avtomatik yashiriladi)
  if (reqUrl === '/api/sync/db' && req.method === 'GET') {
    const db = readServerDb();
    const role = String(req.headers['x-user-role'] || 'guest');
    const userId = String(req.headers['x-user-id'] || '');
    const safeDb = sanitizeDbForClient(db, role, userId);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, db: safeDb }));
    return;
  }

  if (reqUrl === '/api/sync/db' && req.method === 'POST') {
    try {
      const parsed = await readJsonBody(req);
      if (!parsed.db || !Array.isArray(parsed.db.users)) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Noto‘g‘ri baza formati' }));
        return;
      }
      // Mavjud server bazasidagi parollar va javob kalitlarini saqlab qolish
      const existing = readServerDb();
      if (existing) {
        parsed.db.users = parsed.db.users.map((u) => {
          const prevUser = (existing.users || []).find((eu) => eu.id === u.id);
          return {
            ...u,
            password: u.password || prevUser?.password || defaultPasswordForRole(u.role)
          };
        });
        if (Array.isArray(parsed.db.tests)) {
          parsed.db.tests = parsed.db.tests.map((t) => {
            const prevTest = (existing.tests || []).find((et) => et.id === t.id);
            if (!prevTest) return t;
            return {
              ...t,
              questions: (t.questions || []).map((q, idx) => ({
                ...q,
                correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : prevTest.questions?.[idx]?.correctIndex ?? 0,
                explanation: q.explanation || prevTest.questions?.[idx]?.explanation || ''
              }))
            };
          });
        }
      }
      writeServerDb(parsed.db);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, savedAt: new Date().toISOString() }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  const safePath = reqUrl === '/' ? '/index.html' : reqUrl;
  const filePath = path.normalize(path.join(__dirname, safePath));
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Topilmadi');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalNetworkIPs();
  console.log('\n======================================================');
  console.log('🔐 EDUCONTROL HIMOYALANGAN SERVERI ISHGA TUSHDI!');
  console.log(`💻 Shu kompyuterda:  http://localhost:${PORT}`);
  ips.forEach((ip) => {
    console.log(`📱 Wi-Fi tarmoqda:   http://${ip}:${PORT}`);
  });
  console.log(`💾 Baza fayli:       ${DB_FILE}`);
  console.log('======================================================\n');
});
