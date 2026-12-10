const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 3000);
const DB_FILE = path.join(__dirname, 'educontrol_database.json');
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const SUPABASE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
let memoryDb = null;

function readLocalJsonDb() {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      memoryDb = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return memoryDb;
    }
  } catch (e) {}
  return null;
}

function writeLocalJsonDb(data) {
  memoryDb = data;
  try { fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8'); } catch (e) {}
}

async function loadCloudDb() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return readLocalJsonDb();
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/educontrol_state?id=eq.main&select=payload`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows[0] && rows[0].payload) {
        writeLocalJsonDb(rows[0].payload);
        return rows[0].payload;
      }
    }
  } catch (e) {}
  return readLocalJsonDb();
}

async function saveCloudDb(data) {
  writeLocalJsonDb(data);
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/educontrol_state`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify({ id: 'main', payload: data, updated_at: new Date().toISOString() })
    });
  } catch (e) {}
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function normLogin(val) {
  const raw = String(val || '').trim().toLowerCase();
  const d = raw.replace(/\D/g, '');
  return d.length >= 9 ? d.slice(-9) : raw;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname;

  if (reqUrl === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, storage: SUPABASE_URL ? 'supabase_cloud' : 'local_json' }));
    return;
  }
  if (reqUrl === '/api/state' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, data: await loadCloudDb() }));
    return;
  }
  if (reqUrl === '/api/state' && (req.method === 'POST' || req.method === 'PUT')) {
    const body = await readJsonBody(req);
    await saveCloudDb(body && body.data ? body.data : body);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  if (reqUrl === '/api/auth/login' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const db = await loadCloudDb();
    if (!db || !Array.isArray(db.users) || !db.users.length) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    const inRaw = String(body.login || '').trim().toLowerCase();
    const inNorm = normLogin(body.login);
    const inPass = String(body.password || '').trim();
    const m = db.users.find((u) => {
      const p = String(u.password || (u.role === 'admin' ? 'admin123' : 'student123')).trim();
      if (p !== inPass) return false;
      return [u.login, u.phone, u.email, u.name, u.role === 'admin' ? 'admin' : ''].some(
        (k) => k && (String(k).trim().toLowerCase() === inRaw || normLogin(k) === inNorm)
      );
    });
    if (!m) { res.writeHead(401, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false })); return; }
    const { password, ...safe } = m;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, user: safe }));
    return;
  }
  if (reqUrl.startsWith('/api/verify/')) {
    const code = decodeURIComponent(reqUrl.replace('/api/verify/', '')).trim().toLowerCase();
    const db = await loadCloudDb();
    const cert = (db && db.certificates || []).find((c) => String(c.code || c.id || '').toLowerCase() === code);
    res.writeHead(cert ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(cert ? { ok: true, certificate: cert } : { ok: false }));
    return;
  }
  if (reqUrl === '/api/telegram/proxy' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const r = await fetch(`https://api.telegram.org/bot${body.token}/${body.method}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body.payload || {})
    });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(await r.json()));
    return;
  }

  const legacyIndex = path.join(__dirname, '.legacy', 'index.html');
  let fp = reqUrl === '/' ? legacyIndex : path.join(__dirname, reqUrl);
  if (!fp.startsWith(__dirname) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = legacyIndex;
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

loadCloudDb().then(() => server.listen(PORT, () => console.log('Server ready on port ' + PORT)));
