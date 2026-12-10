'use strict';

const assert = require('node:assert/strict');
const { mkdtemp, stat } = require('node:fs/promises');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomBytes } = require('node:crypto');

async function main() {
  const dir = await mkdtemp(join(tmpdir(), 'educontrol-check-'));
  const password = randomBytes(20).toString('hex');
  const port = String(38000 + Math.floor(Math.random() * 9000));
  const origin = `http://localhost:${port}`;
  const env = { ...process.env, EDUCONTROL_DB: join(dir, 'test.sqlite'), EDU_ADMIN_PASSWORD: password, PORT: port, APP_ORIGIN: origin };
  const server = spawn(process.execPath, ['server.cjs'], { env });
  let serverLog = '';
  server.stderr.on('data', (data) => { serverLog += data.toString(); });
  const running = once(server.stdout, 'data');
  const stopped = once(server, 'exit');
  const ready = await Promise.race([running.then(() => true), stopped.then(() => false)]);
  if (!ready) throw new Error('Server ishga tushmadi. ' + serverLog);
  try {
    async function request(method, path, body, cookie, expected = 200) {
      const headers = method === 'GET' ? {} : { 'Content-Type': 'application/json', Origin: origin };
      if (cookie) headers.Cookie = cookie;
      const response = await fetch(origin + path, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
      const result = await response.json();
      assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(result)}`);
      const session = response.headers.get('set-cookie');
      if (session) assert.match(session, /HttpOnly; SameSite=Strict/);
      return { ...result, cookie: session?.split(';', 1)[0] };
    }
    const call = request;
    const styles = await fetch(origin + '/assets/styles.css');
    assert.equal(styles.status, 200);
    assert.match(await styles.text(), /font-family: Manrope/);
    const font = await fetch(origin + '/assets/fonts/manrope-latin.woff2');
    assert.equal(font.headers.get('content-type'), 'font/woff2');
    const workspace = await fetch(origin + '/assets/workspace.js');
    assert.equal(workspace.status, 200);
    await call('GET', '/api/state', null, null, 401);
    const admin = await call('POST', '/api/auth/login', { login: 'admin', password });
    assert.equal(admin.user.role, 'admin');
    const teacher = (await call('POST', '/api/teachers', { name: 'O‘qituvchi X', phone: '000000101', username: 'test-teacher' }, admin.cookie)).teacher;
    const group = (await call('POST', '/api/groups', { name: 'Sinov guruhi', teacherId: teacher.id, monthlyFee: 550000 }, admin.cookie)).group;
    const student = (await call('POST', '/api/students', { name: 'O‘quvchi Y', phone: '000000102', groupId: group.id }, admin.cookie)).student;
    const test = (await call('POST', '/api/tests', { title: 'Sinov testi', groupId: group.id, teacherId: teacher.id,
      durationMinutes: 1, passingScorePercent: 80, questions: [{ text: '2+3?', options: ['5','8'], correctIndex: 0 }] }, admin.cookie)).test;
    const accounts = [
      ['teacher', teacher],
      ['student', student],
      ['parent', (await call('POST', '/api/accounts', { name: 'Ota-ona Z', phone: '000000103', role: 'parent', childId: student.id }, admin.cookie)).user],
      ['cashier', (await call('POST', '/api/accounts', { name: 'Kassir A', phone: '000000104', role: 'cashier' }, admin.cookie)).user]
    ];
    const sessions = {};
    for (const [role, account] of accounts) {
      const { code } = await call('POST', '/api/accounts/invite', { userId: account.id }, admin.cookie);
      sessions[role] = (await call('POST', '/api/auth/invite', { code, password })).cookie;
      await call('POST', '/api/auth/invite', { code, password }, null, 401);
    }
    await call('POST', '/api/public/leads', { name: 'Murojaat', course: 'SAT', phone: '000000105' }, null, 201);
    const lead = (await call('GET', '/api/state', null, admin.cookie)).leads[0];
    assert.equal(lead.stage, 'new');
    const reminderPath = `/api/leads/${lead.id}/follow-up`;
    const reminder = { date: '2026-12-10', note: 'Qayta bog‘lanish' };
    await call('PATCH', reminderPath, reminder, sessions.teacher, 403);
    assert.equal((await call('PATCH', reminderPath, reminder, admin.cookie)).lead.followUpDate, reminder.date);
    assert.equal((await call('GET', '/api/state', null, admin.cookie)).leads[0].followUpNote, reminder.note);
    await call('POST', '/api/attendance/manual', { groupId: group.id, studentId: student.id, status: 'Keldi' }, sessions.teacher);
    await call('POST', '/api/attendance/manual', { groupId: group.id, studentId: student.id, status: 'Keldi' }, sessions.cashier, 403);
    const body = { studentId: student.id, amount: 100000, method: 'Naqd', requestId: randomBytes(20).toString('hex') };
    const [first, second] = await Promise.all([
      call('POST', '/api/payments', body, sessions.cashier),
      call('POST', '/api/payments', body, sessions.cashier)
    ]);
    assert.equal(first.payment.receiptNo, second.payment.receiptNo);
    const parentState = await call('GET', '/api/state', null, sessions.parent);
    assert.equal(parentState.attendanceRecords[0].status, 'Keldi');
    assert.equal(parentState.payments.length, 1);
    assert.equal((await call('GET', '/api/verify/' + first.payment.receiptNo)).document.amount, 100000);
    assert.equal((await call('GET', '/api/verify/EDU-UNKNOWN?name=example')).document, null);
    assert.equal('correctIndex' in (await call('GET', '/api/state', null, sessions.student)).tests[0].questions[0], false);
    const { token } = await call('POST', `/api/tests/${test.id}/start`, {}, sessions.student);
    const { result } = await call('POST', `/api/tests/${test.id}/submit`, { studentId: student.id, answers: [0], submissionId: token }, sessions.student);
    assert.equal(result.score, 1);
    assert.equal((await call('GET', '/api/verify/' + result.certNo)).document.score, 100);
    assert.ok(!JSON.stringify(await call('GET', '/api/state', null, admin.cookie)).includes('passwordHash'));
    const registration = { fullName: 'Yangi sinov o‘quvchisi', phone: '000000106', role: 'student' };
    await call('POST', '/api/auth/register', { ...registration, role: 'admin' }, null, 400);
    await call('POST', '/api/auth/register', registration, null, 202);
    await call('POST', '/api/auth/register', registration, null, 202);
    await call('POST', '/api/auth/login', { login: registration.phone, password }, null, 401);
    const registerQueue = (await call('GET', '/api/state', null, admin.cookie)).authRequests;
    assert.equal(registerQueue.length, 1);
    const approve = { requestId: registerQueue[0].id, groupId: group.id, action: 'approve' };
    await call('POST', '/api/accounts/requests/resolve', approve, sessions.teacher, 403);
    const activation = await call('POST', '/api/accounts/requests/resolve', approve, admin.cookie);
    assert.equal(activation.minutes, 1440);
    const account = await call('POST', '/api/auth/invite', { code: activation.code, password });
    assert.equal(account.user.role, 'student');
    assert.equal(account.user.groupId, group.id);
    await call('POST', '/api/auth/invite', { code: activation.code, password }, null, 401);

    const recoveryPath = '/api/auth/recovery/request';
    const known = await call('POST', recoveryPath, { phone: registration.phone }, null, 202);
    const unknown = await call('POST', recoveryPath, { phone: '000000199' }, null, 202);
    assert.deepEqual(known, unknown);
    const recoveryQueue = (await call('GET', '/api/state', null, admin.cookie)).authRequests;
    assert.equal(recoveryQueue.length, 1);
    const recovery = await call('POST', '/api/accounts/requests/resolve',
      { requestId: recoveryQueue[0].id, action: 'approve' }, admin.cookie);
    assert.equal(recovery.minutes, 30);
    const nextPassword = randomBytes(20).toString('hex');
    const reset = await call('POST', '/api/auth/invite', { code: recovery.code, password: nextPassword });
    assert.equal(reset.user.id, account.user.id);
    await call('GET', '/api/state', null, account.cookie, 401);
    await call('POST', '/api/auth/login', { login: registration.phone, password }, null, 401);
    await call('POST', '/api/auth/login', { login: registration.phone, password: nextPassword });
    await call('POST', '/api/auth/invite', { code: recovery.code, password: nextPassword }, null, 401);
    const backupPath = join(dir, 'backup.sqlite');
    execFileSync(process.execPath, ['server.cjs', 'backup', backupPath], { env });
    assert.ok((await stat(backupPath)).size > 0);
    console.log('Server: kirish, ro‘yxatdan o‘tish, tiklash, bir martalik kod, rollar, murojaat va eslatma, davomat, parallel to‘lov, QR tekshiruvi, Mock-Lab, SQLite zaxirasi — OK');
  } finally {
    server.kill();
    await stopped;
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
