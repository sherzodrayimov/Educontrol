const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../assets/core.js');

function sample() {
  const db = core.normalizeDb(core.createSeedDatabase());
  return { db, admin: db.users[0], teacher: db.users[1], student: db.users.find((user) => user.id === 'u4') };
}

test('different tariffs, monthly debt and payment retries stay consistent', () => {
  const { db, admin } = sample();
  const student = db.users.find((user) => user.groupId === 'g2');
  assert.equal(core.getFinance(db, student, '2025-08').debt, 550000);
  const body = { studentId: student.id, amount: 100000, method: 'Karta', month: '2025-08', requestId: core.makeId('txn') };
  const { payment } = core.mutate(db, 'POST', '/api/payments', body, admin);
  const retry = core.mutate(db, 'POST', '/api/payments', body, admin).payment;
  assert.equal(retry.receiptNo, payment.receiptNo);
  assert.equal(core.getFinance(db, student, '2025-08').debt, 450000);
  assert.equal(core.getFinance(db, student, '2025-09').debt, 550000);
  assert.throws(() => core.mutate(db, 'POST', '/api/payments', { ...body, amount: 200000 }, admin), { status: 409 });
  assert.equal(core.verifyDocument(db, payment.receiptNo).amount, 100000);
  assert.equal(core.verifyDocument(db, 'CERT-NOT-REGISTERED'), null);
});

test('attendance is restricted to assigned groups and updates the same record', () => {
  const { db, teacher, student } = sample();
  const body = { studentId: student.id, groupId: student.groupId, date: '2025-10-03', status: 'Keldi' };
  const first = core.mutate(db, 'POST', '/api/attendance/manual', body, teacher).record;
  const second = core.mutate(db, 'POST', '/api/attendance/manual', { ...body, status: 'Kechikdi' }, teacher).record;
  assert.equal(second.id, first.id);
  assert.equal(second.status, 'Kechikdi');
  assert.throws(() => core.mutate(db, 'POST', '/api/attendance/manual', { ...body, groupId: 'g3' }, teacher), { status: 403 });
});

test('CRM moves a lead and persists only one conversion', () => {
  const { db, admin } = sample();
  const { lead } = core.mutate(db, 'POST', '/api/leads', { name: 'Sinov', phone: '000000051', course: 'SAT' }, admin);
  core.mutate(db, 'PATCH', `/api/leads/${lead.id}/stage`, { stage: 'attended' }, admin);
  assert.equal(lead.stage, 'attended');
  core.mutate(db, 'POST', `/api/leads/${lead.id}/convert`, { groupId: 'g3' }, admin);
  assert.equal(lead.stage, 'enrolled');
  assert.throws(() => core.mutate(db, 'POST', `/api/leads/${lead.id}/convert`, { groupId: 'g3' }, admin));
});

test('mock attempts retain previous results and never grade blank as first answer', () => {
  const { db, student } = sample();
  const exam = db.tests.find((test) => test.groupId === student.groupId);
  const path = `/api/tests/${exam.id}/submit`;
  const before = exam.results.length;
  const blank = core.mutate(db, 'POST', path, { studentId: student.id, answers: [null], timeSpentSeconds: 1, submissionId: 'run-one' }, student);
  assert.equal(blank.result.score, 0);
  const full = core.mutate(db, 'POST', path, {
    studentId: student.id, answers: exam.questions.map((question) => question.correctIndex), timeSpentSeconds: 20, submissionId: 'run-two'
  }, student);
  assert.equal(exam.results.length, before + 2);
  assert.equal(full.result.percentage, 100);
  assert.equal(core.verifyDocument(db, full.result.certNo).score, 100);
  assert.equal('correctIndex' in core.scopeState(db, student).tests[0].questions[0], false);
});

test('CSV supports quoted delimiters and warns about malformed rows', () => {
  const rows = core.parseBulkCsvRows('Name,Telefon,Guruh,Narx\r\n"Test, O‘quvchi",000000052,"SAT, Math",700000\nTest,123,SAT,x');
  assert.equal(rows[0].name, 'Test, O‘quvchi');
  assert.equal(rows[0].groupName, 'SAT, Math');
  assert.equal(rows[0].fee, 700000);
  assert.ok(rows[1].error);
  assert.equal(core.csvCell('=1+2'), '"\'=1+2"');
});

test('student and parent state contains only linked records', () => {
  const { db, student } = sample();
  const state = core.scopeState(db, student);
  assert.equal(state.users.some((user) => user.id === 'u5'), false);
  assert.equal(state.timetable.every((slot) => slot.groupId === student.groupId), true);
  const parent = db.users.find((user) => user.role === 'parent');
  assert.equal(core.scopeState(db, parent).payments.every((payment) => parent.childIds.includes(payment.studentId)), true);
});

test('freezes use the group tariff and group schedules compare time ranges', () => {
  const { db, admin } = sample();
  const student = db.users.find((user) => user.groupId === 'g3');
  const body = { studentId: student.id, fromDate: '2025-07-01', toDate: '2025-07-03' };
  const item = core.mutate(db, 'POST', '/api/freezes', body, admin).freezeRec;
  assert.equal(item.creditAmount, 70000);
  assert.equal(core.getFinance(db, student, '2025-07').debt, 630000);
  assert.throws(() => core.mutate(db, 'POST', '/api/freezes', body, admin));
  assert.ok(core.timeOverlap('14:00 - 16:00', '15:30 - 17:00'));
  assert.equal(core.timeOverlap('14:00 - 16:00', '16:00 - 17:00'), false);
});

test('CRM follow-up reminders can be scheduled, rescheduled and completed by an administrator', () => {
  const { db, admin, teacher } = sample();
  const lead = db.leads.find((item) => item.stage === 'new');
  const path = `/api/leads/${lead.id}/follow-up`;
  const reminder = { date: '2026-12-10', note: '  Sinov darsi vaqtini tasdiqlash  ' };
  assert.throws(() => core.mutate(db, 'PATCH', path, reminder, teacher), { status: 403 });
  assert.throws(() => core.mutate(db, 'PATCH', path, { ...reminder, date: '2026-02-30' }, admin), { status: 400 });
  assert.equal(core.mutate(db, 'PATCH', path, reminder, admin).lead.followUpNote, reminder.note.trim());
  core.mutate(db, 'PATCH', path, { ...reminder, date: '2026-12-11' }, admin);
  assert.equal(core.scopeState(db, admin).leads.find((item) => item.id === lead.id).followUpDate, '2026-12-11');
  core.mutate(db, 'PATCH', path, { date: '', note: '' }, admin);
  assert.equal(lead.followUpDate, '');
  assert.equal(lead.followUpNote, '');
});

test('parent request needs a child link and an existing live account cannot be taken over via registration', () => {
  const { db, student } = sample();
  const phone = '000000111';
  core.addAuthRequest(db, 'registration', { fullName: 'Sinov ota-ona', phone, role: 'parent' });
  const id = db.authRequests[0].id;
  assert.throws(() => core.resolveAuthRequest(db, id, { action: 'approve' }), { status: 400 });
  assert.equal(db.authRequests.length, 1);
  const result = core.resolveAuthRequest(db, id, { action: 'approve', childId: student.id });
  assert.deepEqual(result.account.childIds, [student.id]);
  assert.equal(db.authRequests.length, 0);
  result.account.passwordHash = 'existing';
  core.addAuthRequest(db, 'registration', { fullName: 'Sinov ota-ona', phone, role: 'parent' });
  assert.throws(() => core.resolveAuthRequest(db, db.authRequests[0].id, { action: 'approve' }), { status: 409 });
});
