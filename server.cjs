'use strict';

const { createServer } = require('node:http');
const { openSync, closeSync } = require('node:fs');
const { readFile, mkdir, chmod } = require('node:fs/promises');
const { DatabaseSync, backup } = require('node:sqlite');
const { createHash, randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { join, dirname, resolve } = require('node:path');
const core = require('./assets/core.js');

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const origin = new URL(process.env.APP_ORIGIN || `http://localhost:${port}`);
if ((!['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) || !['127.0.0.1', 'localhost', '::1'].includes(host)) && origin.protocol !== 'https:') {
  throw new Error('Tarmoqqa ochiq server uchun APP_ORIGIN HTTPS bo‘lishi kerak.');
}
const dbPath = resolve(process.env.EDUCONTROL_DB || 'data/educontrol.sqlite');
const secured = origin.protocol === 'https:';
const cookieName = secured ? '__Host-educontrol' : 'educontrol';
const ttl = 12 * 60 * 60 * 1000;
const staticPaths = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ...['app.js', 'client.js', 'core.js', 'vendor.js', 'workspace.js', 'auth.js'].map((file) => ['/assets/' + file, ['assets/' + file, 'text/javascript; charset=utf-8']]),
  ...['inter-latin', 'inter-latin-ext', 'manrope-latin', 'manrope-latin-ext']
    .map((file) => ['/assets/fonts/' + file + '.woff2', ['assets/fonts/' + file + '.woff2', 'font/woff2']]),
  ...['styles.css', 'tailwind.css'].map((file) => ['/assets/' + file, ['assets/' + file, 'text/css; charset=utf-8']])
]);

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

function passwordHash(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) core.fail('Parol 12–128 belgidan iborat bo‘lishi kerak');
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}

const dummyHash = passwordHash(randomBytes(24).toString('hex'));

function correctPassword(input, hash) {
  if (typeof input !== 'string' || input.length < 12 || input.length > 128) return false;
  const [salt, target] = (hash || dummyHash).split(':');
  return timingSafeEqual(scryptSync(input, salt, 64), Buffer.from(target, 'hex'));
}

async function openStorage() {
  await mkdir(dirname(dbPath), { recursive: true, mode: 0o700 });
  closeSync(openSync(dbPath, 'a', 0o600));
  await chmod(dbPath, 0o600);
  const store = new DatabaseSync(dbPath);
  store.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id = 1), payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invites (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS exam_attempts (
      token TEXT PRIMARY KEY, user_id TEXT NOT NULL, test_id TEXT NOT NULL, started INTEGER NOT NULL,
      deadline INTEGER NOT NULL, UNIQUE(user_id, test_id)
    );
  `);
  return store;
}

function transaction(store, action) {
  store.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    store.exec('COMMIT');
    return result;
  } catch (error) {
    store.exec('ROLLBACK');
    throw error;
  }
}

function readDb(store) {
  const row = store.prepare('SELECT payload FROM state WHERE id = 1').get();
  return row ? core.normalizeDb(JSON.parse(row.payload)) : core.emptyDb();
}

function saveDb(store, db) {
  store.prepare('INSERT INTO state (id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload').run(JSON.stringify(db));
}

function setupAdmin(store) {
  transaction(store, () => {
    const db = readDb(store);
    if (db.users.some((user) => user.role === 'admin')) return;
    const login = core.required(process.env.EDU_ADMIN_LOGIN || 'admin', 'Admin logini', 80);
    const user = {
      id: core.makeId('u'), role: 'admin', name: process.env.EDU_ADMIN_NAME || 'Administrator',
      username: login, passwordHash: passwordHash(process.env.EDU_ADMIN_PASSWORD)
    };
    db.users.push(user);
    saveDb(store, db);
  });
}

function requestSession(request) {
  const cookie = (request.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + '='));
  const raw = cookie?.slice(cookieName.length + 1);
  return raw && /^[a-f0-9]{64}$/.test(raw) ? digest(raw) : '';
}

function actorFor(store, db, hash) {
  if (!hash) return null;
  const session = store.prepare('SELECT user_id FROM sessions WHERE hash = ? AND expires > ?').get(hash, Date.now());
  return session ? db.users.find((user) => user.id === session.user_id && !user.archived) : null;
}

function issueInvite(store, userId, minutes) {
  const code = randomBytes(18).toString('base64url');
  store.prepare(`INSERT INTO invites (hash, user_id, expires) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET hash=excluded.hash, expires=excluded.expires`)
    .run(digest(code), userId, Date.now() + minutes * 60000);
  return code;
}

function setSession(store, response, user) {
  const raw = randomBytes(32).toString('hex');
  store.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
  store.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?, ?, ?)').run(digest(raw), user.id, Date.now() + ttl);
  response.setHeader('Set-Cookie', cookie(raw, ttl / 1000));
}

function cookie(value, age) {
  return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secured ? '; Secure' : ''}`;
}

function reply(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

async function readBody(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || '')) core.fail('JSON so‘rovi talab qilinadi', 415);
  if (Number(request.headers['content-length'] || 0) > 1500000) core.fail('So‘rov juda katta', 413);
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 1500000) core.fail('So‘rov juda katta', 413);
    chunks.push(chunk);
  }
  if (!bytes) return {};
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { core.fail('JSON so‘rovi noto‘g‘ri'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) core.fail('JSON obyekt talab qilinadi');
  return body;
}

const rateCounters = new Map();
function rateLimit(request, key, limit, duration) {
  const now = Date.now();
  if (rateCounters.size > 10000) {
    for (const [entry, value] of rateCounters) if (value.expires <= now) rateCounters.delete(entry);
    if (rateCounters.size > 10000) core.fail('So‘rovlar soni ko‘p. Birozdan keyin urinib ko‘ring.', 429);
  }
  const address = request.socket.remoteAddress || 'local';
  const id = key + '|' + address;
  const entry = rateCounters.get(id);
  if (!entry || entry.expires <= now) {
    rateCounters.set(id, { count: 1, expires: now + duration });
    return;
  }
  if (entry.count >= limit) core.fail('So‘rovlar soni ko‘p. Birozdan keyin urinib ko‘ring.', 429);
  entry.count++;
}

function audit(db, actor, action) {
  db.auditLogs.unshift({ id: core.makeId('aud'), actor: actor.name, action, time: core.todayISO() + ' ' + core.nowHHMM() });
  if (db.auditLogs.length > 5000) db.auditLogs.length = 5000;
}

function requireAdmin(actor) {
  if (actor?.role !== 'admin') core.fail('Bu amal administrator uchun', 403);
}

function reviewTest(db, actor, testId) {
  const test = db.tests.find((item) => item.id === testId && !item.archived && core.allowedGroupIds(db, actor).has(item.groupId));
  if (!test || actor.role !== 'student') core.fail('Test topilmadi', 404);
  const results = test.results.filter((item) => item.studentId === actor.id);
  if (!results.length) core.fail('Avval testni topshiring', 403);
  return { test: { ...test, results } };
}

function createExam(store, db, actor, testId) {
  if (actor.role !== 'student') core.fail('Bu amal o‘quvchi uchun', 403);
  const test = db.tests.find((item) => item.id === testId && !item.archived && core.allowedGroupIds(db, actor).has(item.groupId));
  if (!test) core.fail('Test topilmadi', 404);
  const existing = store.prepare('SELECT token, deadline FROM exam_attempts WHERE user_id = ? AND test_id = ?').get(actor.id, test.id);
  const now = Date.now();
  if (existing && existing.deadline + 15000 >= now) return { token: existing.token, deadline: existing.deadline };
  const token = core.makeId('attempt');
  const deadline = now + test.durationMinutes * 60000;
  store.prepare(`INSERT INTO exam_attempts (token, user_id, test_id, started, deadline) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, test_id) DO UPDATE SET token=excluded.token, started=excluded.started, deadline=excluded.deadline`)
    .run(token, actor.id, test.id, now, deadline);
  return { token, deadline };
}

async function telegram(store, response, actor, body) {
  requireAdmin(actor);
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !/^\d+:[a-zA-Z0-9_-]+$/.test(token)) core.fail('Serverda Telegram bot tokeni sozlanmagan', 409);
  const chatId = String(body.chatId || '').trim();
  if (!/^-?\d{4,24}$/.test(chatId)) core.fail('Chat ID noto‘g‘ri');
  const text = core.required(body.text, 'Xabar', 1500);
  let status = 'Yuborilmadi';
  try {
    const remote = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }), signal: AbortSignal.timeout(8000)
    });
    if (remote.ok && (await remote.json()).ok) status = 'Yetkazish uchun qabul qilindi';
  } catch {
    // Keep connection errors and the bot token out of client responses.
  }
  transaction(store, () => {
    const db = readDb(store);
    db.telegramLogs.unshift({ id: core.makeId('tg'), status, time: core.todayISO() + ' ' + core.nowHHMM() });
    audit(db, actor, 'Telegram · ' + status);
    saveDb(store, db);
  });
  reply(response, status === 'Yuborilmadi' ? 502 : 200, status === 'Yuborilmadi' ? { error: 'Telegram xabarni qabul qilmadi' } : { ok: true });
}

function validateWrite(db, actor, method, path, body) {
  if (method !== 'POST' && method !== 'PATCH') return;
  if (path === '/api/leads') {
    core.required(body.name, 'Ism');
    core.required(body.course, 'Kurs');
    if (!core.phoneKey(body.phone)) core.fail('Telefon raqami noto‘g‘ri');
  }
  if (path === '/api/students' || path === '/api/teachers') {
    core.required(body.name, 'Ism');
    const phone = core.phoneKey(body.phone);
    if (!phone || db.users.some((user) => core.phoneKey(user.phone) === phone)) core.fail('Telefon noto‘g‘ri yoki band');
  }
  if (path === '/api/students' || path === '/api/timetable' || path === '/api/homeworks' || path === '/api/tests') {
    if (!db.groups.some((group) => group.id === body.groupId && !group.archived)) core.fail('Guruh topilmadi');
  }
  if (path === '/api/tests') {
    core.required(body.title, 'Test sarlavhasi');
    if (!Number.isSafeInteger(body.durationMinutes) || body.durationMinutes < 1 || body.durationMinutes > 180 ||
        !Number.isSafeInteger(body.passingScorePercent) || body.passingScorePercent < 1 || body.passingScorePercent > 100 ||
        !Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > 200) core.fail('Test sozlamalari noto‘g‘ri');
    for (const question of body.questions) {
      core.required(question.text, 'Savol', 4000);
      if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 8 ||
          !Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= question.options.length) core.fail('Savol javoblarini tekshiring');
      for (const option of question.options) core.required(option, 'Variant', 2000);
    }
  }
  if (path === '/api/branding') {
    const { logoDataUrl } = body;
    if (logoDataUrl && (typeof logoDataUrl !== 'string' || logoDataUrl.length > 550000 ||
      !/^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(logoDataUrl))) core.fail('Logotip formati yoki hajmi noto‘g‘ri');
    core.required(body.centerName, 'Markaz nomi');
  }
}

function writeAction(store, actorHash, method, path, body) {
  return transaction(store, () => {
    const db = readDb(store);
    const actor = actorFor(store, db, actorHash);
    if (!actor) core.fail('Avval tizimga kiring', 401);
    validateWrite(db, actor, method, path, body);
    const submit = /^\/api\/tests\/([^/]+)\/submit$/.exec(path);
    let attempt;
    if (submit && method === 'POST') {
      if (actor.role !== 'student' || body.studentId !== actor.id) core.fail('Bu amal uchun ruxsat yo‘q', 403);
      const test = db.tests.find((item) => item.id === submit[1] && !item.archived && core.allowedGroupIds(db, actor).has(item.groupId));
      if (!test) core.fail('Test topilmadi', 404);
      const complete = test.results.find((item) => item.studentId === actor.id && item.submissionId === body.submissionId);
      if (complete) return { result: complete, test: reviewTest(db, actor, test.id).test };
      attempt = store.prepare('SELECT token, started, deadline FROM exam_attempts WHERE user_id = ? AND test_id = ?').get(actor.id, test.id);
      if (!attempt || body.submissionId !== attempt.token || Date.now() > attempt.deadline + 15000) core.fail('Test urinishining muddati tugagan', 409);
      body.timeSpentSeconds = Math.max(1, Math.min(Math.ceil((Date.now() - attempt.started) / 1000), test.durationMinutes * 60));
    }
    const result = core.mutate(db, method, path, body, actor);
    for (const user of db.users) delete user.password;
    if (attempt) store.prepare('DELETE FROM exam_attempts WHERE token = ?').run(attempt.token);
    audit(db, actor, method + ' ' + path);
    saveDb(store, db);
    if (result.user) result.user = core.safeUser(result.user);
    if (result.teacher) result.teacher = core.safeUser(result.teacher);
    if (result.student) result.student = core.safeUser(result.student);
    if (attempt) result.test = reviewTest(db, actor, submit[1]).test;
    return result;
  });
}

async function apiRoute(store, request, response, path) {
  const method = request.method;
  const hash = requestSession(request);
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) core.fail('Usulga ruxsat yo‘q', 405);
  if (method !== 'GET' && request.headers.origin !== origin.origin) core.fail('So‘rov manzili tasdiqlanmadi', 403);
  const body = method === 'GET' ? {} : await readBody(request);
  const db = readDb(store);
  if (method === 'GET' && path === '/api/public') return reply(response, 200, { branding: db.branding });
  if (method === 'GET' && path.startsWith('/api/verify/')) {
    rateLimit(request, 'verify', 120, 60000);
    return reply(response, 200, { document: core.verifyDocument(db, decodeURIComponent(path.slice(12))) });
  }
  if (method === 'POST' && path === '/api/public/leads') {
    rateLimit(request, 'lead', 10, 3600000);
    const name = core.required(body.name, 'Ism');
    const course = core.required(body.course, 'Kurs');
    if (!core.phoneKey(body.phone)) core.fail('Telefon raqami noto‘g‘ri');
    transaction(store, () => {
      const latest = readDb(store);
      if (!latest.leads.some((lead) => lead.createdAt === core.todayISO() && core.phoneKey(lead.phone) === core.phoneKey(body.phone) && lead.course.toLowerCase() === course.toLowerCase())) {
        latest.leads.unshift({ id: core.makeId('lead'), name, phone: body.phone, course, stage: 'new', source: 'Sayt', createdAt: core.todayISO() });
        saveDb(store, latest);
      }
    });
    return reply(response, 201, { ok: true });
  }
  if (method === 'POST' && ['/api/auth/register', '/api/auth/recovery/request'].includes(path)) {
    const registration = path === '/api/auth/register';
    rateLimit(request, registration ? 'register' : 'recovery', 10, 3600000);
    transaction(store, () => {
      const latest = readDb(store);
      core.addAuthRequest(latest, registration ? 'registration' : 'recovery', body);
      saveDb(store, latest);
    });
    return reply(response, 202, { ok: true });
  }
  if (method === 'POST' && path === '/api/auth/login') {
    rateLimit(request, 'login', 15, 15 * 60000);
    const user = core.loginAccount(db, body.login);
    if (!correctPassword(body.password, user?.passwordHash) || !user?.passwordHash) core.fail('Login yoki parol noto‘g‘ri', 401);
    if (hash) store.prepare('DELETE FROM sessions WHERE hash = ?').run(hash);
    setSession(store, response, user);
    return reply(response, 200, { user: core.safeUser(user) });
  }
  if (method === 'POST' && path === '/api/auth/invite') {
    rateLimit(request, 'invite', 12, 15 * 60000);
    const code = String(body.code || '').trim();
    if (!/^[a-zA-Z0-9_-]{24}$/.test(code)) core.fail('Taklif kodi noto‘g‘ri yoki muddati tugagan', 401);
    const user = transaction(store, () => {
      const active = store.prepare('SELECT user_id FROM invites WHERE hash = ? AND expires > ?').get(digest(code), Date.now());
      const data = readDb(store);
      const account = data.users.find((item) => item.id === active?.user_id && !item.archived);
      if (!account) core.fail('Taklif kodi noto‘g‘ri yoki muddati tugagan', 401);
      account.passwordHash = passwordHash(body.password);
      store.prepare('DELETE FROM invites WHERE user_id = ?').run(account.id);
      store.prepare('DELETE FROM sessions WHERE user_id = ?').run(account.id);
      data.authRequests = data.authRequests.filter((entry) =>
        entry.userId !== account.id && !(entry.kind === 'registration' && core.phoneKey(entry.phone) === core.phoneKey(account.phone)));
      audit(data, account, 'Bir martalik kod ishlatildi');
      saveDb(store, data);
      return account;
    });
    if (hash) store.prepare('DELETE FROM sessions WHERE hash = ?').run(hash);
    setSession(store, response, user);
    return reply(response, 200, { user: core.safeUser(user) });
  }
  if (method === 'POST' && path === '/api/logout') {
    store.prepare('DELETE FROM sessions WHERE hash = ?').run(hash);
    response.setHeader('Set-Cookie', cookie('', 0));
    return reply(response, 200, { ok: true });
  }
  const actor = actorFor(store, db, hash);
  if (!actor) core.fail('Avval tizimga kiring', 401);
  if (method === 'GET' && path === '/api/state') return reply(response, 200, core.scopeState(db, actor));
  if (method === 'POST' && path === '/api/accounts/invite') {
    requireAdmin(actor);
    const user = db.users.find((item) => item.id === body.userId && !item.archived && item.role !== 'admin');
    if (!user) core.fail('Hisob topilmadi', 404);
    return reply(response, 200, { code: issueInvite(store, user.id, 24 * 60) });
  }
  if (method === 'POST' && path === '/api/accounts/requests/resolve') {
    requireAdmin(actor);
    const result = transaction(store, () => {
      const latest = readDb(store);
      const { entry, account } = core.resolveAuthRequest(latest, body.requestId, body);
      const minutes = entry.kind === 'recovery' ? 30 : 24 * 60;
      const code = account ? issueInvite(store, account.id, minutes) : null;
      audit(latest, actor, account ? 'Hisob so‘rovi tasdiqlandi' : 'Hisob so‘rovi yopildi');
      saveDb(store, latest);
      return { code, minutes, login: account?.username || account?.phone };
    });
    return reply(response, 200, result);
  }
  const exam = /^\/api\/tests\/([^/]+)\/(start|review)$/.exec(path);
  if (exam && exam[2] === 'start' && method === 'POST') return reply(response, 200, createExam(store, db, actor, exam[1]));
  if (exam && exam[2] === 'review' && method === 'GET') return reply(response, 200, reviewTest(db, actor, exam[1]));
  if (method === 'POST' && path === '/api/notifications/telegram') return telegram(store, response, actor, body);
  if (method === 'GET') core.fail('Sahifa topilmadi', 404);
  return reply(response, 200, writeAction(store, hash, method, path, body));
}

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};

async function run() {
  const command = process.argv[2];
  const store = await openStorage();
  if (command === 'backup') {
    const destination = process.argv[3];
    if (!destination) throw new Error('Zaxira fayli manzilini bering.');
    const target = resolve(destination);
    closeSync(openSync(target, 'wx', 0o600));
    await backup(store, target);
    await chmod(target, 0o600);
    store.close();
    console.log('Zaxira yaratildi:', target);
    return;
  }
  if (command === 'reset-admin') {
    transaction(store, () => {
      const db = readDb(store);
      const admin = db.users.find((user) => user.role === 'admin');
      if (!admin) core.fail('Administrator topilmadi');
      admin.passwordHash = passwordHash(process.env.EDU_ADMIN_PASSWORD);
      store.prepare('DELETE FROM sessions WHERE user_id = ?').run(admin.id);
      saveDb(store, db);
    });
    store.close();
    console.log('Administrator paroli yangilandi.');
    return;
  }
  setupAdmin(store);
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (request, response) => {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) response.setHeader(key, value);
    if (secured) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const path = new URL(request.url, origin).pathname;
      if (path.startsWith('/api/')) return await apiRoute(store, request, response, path);
      if (request.method !== 'GET' && request.method !== 'HEAD') core.fail('Usulga ruxsat yo‘q', 405);
      if (path === '/assets/runtime-config.js') {
        response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
        return response.end(request.method === 'HEAD' ? '' : "window.EDUCONTROL_MODE = 'server';");
      }
      const entry = staticPaths.get(path);
      if (!entry) core.fail('Sahifa topilmadi', 404);
      const content = await readFile(join(__dirname, entry[0]));
      response.writeHead(200, { 'Content-Type': entry[1], 'Cache-Control': 'no-cache' });
      return response.end(request.method === 'HEAD' ? '' : content);
    } catch (error) {
      const status = error.status || 500;
      if (status === 500) console.error(error.name, error.message);
      if (!response.headersSent) reply(response, status, { error: status === 500 ? 'Serverda xatolik yuz berdi' : error.message });
      else response.end();
    }
  });
  server.listen(port, host, () => console.log('Educontrol ochildi:', origin.origin));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
