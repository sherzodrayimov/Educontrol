const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const initialData = {
  users: [
    { id: 'u1', role: 'admin', username: 'admin', password: '123', name: 'Sardor Rahimov', title: 'Markaz Direktori' },
    { id: 'u2', role: 'teacher', username: 'teacher', password: '123', name: 'Jasur Karimov', subject: 'Ingliz tili (IELTS)', sharePercent: 45, lessonsCount: 24, bonus: 600000 },
    { id: 'u3', role: 'teacher', username: 'teacher2', password: '123', name: 'Nilufar Alimova', subject: 'Matematika & SAT', sharePercent: 50, lessonsCount: 20, bonus: 400000 },
    { id: 'u4', role: 'student', username: 'student', password: '123', name: 'Azizbek Tursunov', groupId: 'g1', phone: '+998 90 123 45 67', parentId: 'u6', balance: 650000, paid: true },
    { id: 'u5', role: 'student', username: 'student2', password: '123', name: 'Madina Sobirova', groupId: 'g1', phone: '+998 91 234 56 78', parentId: 'u6', balance: 0, paid: false },
    { id: 'u6', role: 'parent', username: 'parent', password: '123', name: 'Otabek Tursunov', childIds: ['u4', 'u5'], phone: '+998 93 555 44 33', telegramChatId: '104928172' }
  ],
  groups: [
    { id: 'g1', name: 'IELTS Intensive A1', teacherId: 'u2', room: '1-xona', days: 'Du-Cho-Ju', time: '14:00 - 16:00', fee: 650000 },
    { id: 'g2', name: 'SAT Math Pro', teacherId: 'u3', room: '2-xona', days: 'Se-Pa-Sha', time: '16:00 - 18:00', fee: 700000 },
    { id: 'g3', name: 'General English B2', teacherId: 'u2', room: '3-xona', days: 'Du-Cho-Ju', time: '16:00 - 18:00', fee: 550000 }
  ],
  leads: [
    { id: 'l1', name: 'Javohir Qodirov', phone: '+998 90 987 65 43', course: 'IELTS Intensive', stage: 'new', createdAt: '2026-11-22' },
    { id: 'l2', name: 'Sevara Yusupova', phone: '+998 93 456 78 90', course: 'SAT Math Pro', stage: 'trial_booked', createdAt: '2026-11-21' },
    { id: 'l3', name: 'Dilshod Mamatov', phone: '+998 99 111 22 33', course: 'General English', stage: 'attended', createdAt: '2026-11-20' },
    { id: 'l4', name: 'Kamola Rustamova', phone: '+998 97 333 44 55', course: 'IELTS Intensive', stage: 'enrolled', createdAt: '2026-11-19' }
  ],
  payments: [
    { id: 'p1', receiptNo: 'EDU-2026-1001', studentId: 'u4', studentName: 'Azizbek Tursunov', groupName: 'IELTS Intensive A1', amount: 650000, method: 'Payme', date: '2026-11-05' },
    { id: 'p2', receiptNo: 'EDU-2026-1002', studentId: 'u5', studentName: 'Madina Sobirova', groupName: 'IELTS Intensive A1', amount: 650000, method: 'Naqd', date: '2026-10-06' }
  ],
  expenses: [
    { id: 'e1', category: 'Ijara', title: 'Bino ijarasi (Noyabr)', amount: 8500000, date: '2026-11-01' },
    { id: 'e2', category: 'Reklama', title: 'Instagram va Telegram Target', amount: 2200000, date: '2026-11-10' },
    { id: 'e3', category: 'Kommunal', title: 'Elektr va Internet', amount: 950000, date: '2026-11-12' },
    { id: 'e4', category: 'Soliq', title: 'Yagona soliq to\'lovi', amount: 1800000, date: '2026-11-15' }
  ],
  tests: [
    {
      id: 't1',
      title: 'IELTS Grammar & Vocabulary Checkpoint',
      groupId: 'g1',
      teacherId: 'u2',
      durationMinutes: 15,
      questions: [
        {
          id: 'q1',
          text: 'Choose the correct academic synonym for "significant":',
          options: ['Trivial', 'Substantial', 'Ambiguous', 'Negligible'],
          correctIndex: 1
        },
        {
          id: 'q2',
          text: 'By the time the lecture started, most students ___ their seats.',
          options: ['take', 'have taken', 'had taken', 'will take'],
          correctIndex: 2
        }
      ],
      results: [
        { studentId: 'u4', studentName: 'Azizbek Tursunov', score: 2, total: 2, date: '2026-11-20' }
      ]
    }
  ],
  timetable: [
    { id: 'tt1', day: 'Dushanba', time: '14:00 - 16:00', room: '1-xona', groupId: 'g1', groupName: 'IELTS Intensive A1', teacherName: 'Jasur Karimov' },
    { id: 'tt2', day: 'Chorshanba', time: '14:00 - 16:00', room: '1-xona', groupId: 'g1', groupName: 'IELTS Intensive A1', teacherName: 'Jasur Karimov' },
    { id: 'tt3', day: 'Juma', time: '14:00 - 16:00', room: '1-xona', groupId: 'g1', groupName: 'IELTS Intensive A1', teacherName: 'Jasur Karimov' },
    { id: 'tt4', day: 'Seshanba', time: '16:00 - 18:00', room: '2-xona', groupId: 'g2', groupName: 'SAT Math Pro', teacherName: 'Nilufar Alimova' },
    { id: 'tt5', day: 'Payshanba', time: '16:00 - 18:00', room: '2-xona', groupId: 'g2', groupName: 'SAT Math Pro', teacherName: 'Nilufar Alimova' }
  ],
  attendanceRecords: [
    { id: 'att1', date: '2026-11-20', groupId: 'g1', groupName: 'IELTS Intensive A1', studentId: 'u4', studentName: 'Azizbek Tursunov', status: 'Keldi', time: '14:02', method: 'QR-Skaner' },
    { id: 'att2', date: '2026-11-20', groupId: 'g1', groupName: 'IELTS Intensive A1', studentId: 'u5', studentName: 'Madina Sobirova', status: 'Kechikdi', time: '14:14', method: 'QR-Skaner' }
  ],
  telegramLogs: [
    { id: 'tg1', recipient: 'Otabek Tursunov (+998 93 555 44 33)', type: 'To\'lov eslatmasi', message: 'Hurmatli ota-ona! Farzandingiz Madina Sobirova uchun oylik to\'lov muddati yaqinlashmoqda.', status: 'Yuborildi', time: '2026-11-22 10:30' }
  ],
  telegramConfig: {
    botToken: '',
    defaultChatId: ''
  }
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDb(data) {
  ensureDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

const activeQrSessions = new Map();
const QR_STEP_MS = 10000;

function signQrWindow(secret, sessionId, windowIndex) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${sessionId}:${windowIndex}`)
    .digest('hex')
    .slice(0, 16);
}

app.post('/api/login', (req, res) => {
  const { role, username, password } = req.body;
  const db = readDb();
  const user = db.users.find(
    (u) => u.role === role && u.username.toLowerCase() === String(username || '').trim().toLowerCase() && u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: 'Login, parol yoki rol noto\'g\'ri!' });
  }
  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.get('/api/state', (req, res) => {
  const db = readDb();
  const safeUsers = db.users.map(({ password, ...rest }) => rest);
  const sessions = Array.from(activeQrSessions.values()).map((s) => ({
    sessionId: s.sessionId,
    groupId: s.groupId,
    groupName: s.groupName,
    teacherId: s.teacherId,
    teacherName: s.teacherName,
    startedAt: s.startedAt,
    attendees: s.attendees
  }));
  res.json({
    users: safeUsers,
    groups: db.groups,
    leads: db.leads,
    payments: db.payments,
    expenses: db.expenses,
    tests: db.tests,
    timetable: db.timetable,
    attendanceRecords: db.attendanceRecords,
    telegramLogs: db.telegramLogs,
    telegramConfig: db.telegramConfig,
    activeSessions: sessions
  });
});

app.post('/api/attendance/session/start', (req, res) => {
  const { groupId, teacherId } = req.body;
  const db = readDb();
  const group = db.groups.find((g) => g.id === groupId);
  const teacher = db.users.find((u) => u.id === teacherId) || { id: teacherId, name: 'O\'qituvchi' };
  if (!group) {
    return res.status(404).json({ error: 'Guruh topilmadi' });
  }

  for (const [key, sess] of activeQrSessions.entries()) {
    if (sess.groupId === groupId) {
      activeQrSessions.delete(key);
    }
  }

  const sessionId = 'SESS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const secret = crypto.randomBytes(16).toString('hex');
  const session = {
    sessionId,
    secret,
    groupId: group.id,
    groupName: group.name,
    teacherId: teacher.id,
    teacherName: teacher.name,
    startedAt: new Date().toISOString(),
    attendees: []
  };
  activeQrSessions.set(sessionId, session);
  res.json({ sessionId, groupId: group.id, groupName: group.name });
});

app.get('/api/attendance/session/:sessionId/qr', (req, res) => {
  const session = activeQrSessions.get(req.params.sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Faol davomat sessiyasi topilmadi' });
  }
  const now = Date.now();
  const windowIndex = Math.floor(now / QR_STEP_MS);
  const expiresInMs = QR_STEP_MS - (now % QR_STEP_MS);
  const sig = signQrWindow(session.secret, session.sessionId, windowIndex);
  const payloadObj = {
    app: 'EDUCONTROL',
    sid: session.sessionId,
    gid: session.groupId,
    win: windowIndex,
    sig
  };
  res.json({
    sessionId: session.sessionId,
    groupId: session.groupId,
    groupName: session.groupName,
    payload: JSON.stringify(payloadObj),
    displayCode: `${session.sessionId}-${windowIndex}-${sig.slice(0, 6).toUpperCase()}`,
    windowIndex,
    expiresInMs,
    stepSeconds: QR_STEP_MS / 1000,
    attendees: session.attendees
  });
});

app.post('/api/attendance/session/stop', (req, res) => {
  const { sessionId } = req.body;
  activeQrSessions.delete(sessionId);
  res.json({ ok: true });
});

app.post('/api/attendance/scan', (req, res) => {
  const { studentId, qrPayload } = req.body;
  const db = readDb();
  const student = db.users.find((u) => u.id === studentId && u.role === 'student');
  if (!student) {
    return res.status(404).json({ error: 'O\'quvchi profili topilmadi' });
  }

  let parsed;
  try {
    parsed = typeof qrPayload === 'string' ? JSON.parse(qrPayload) : qrPayload;
  } catch (e) {
    return res.status(400).json({ error: 'Noto\'g\'ri QR kod formati' });
  }

  if (!parsed || parsed.app !== 'EDUCONTROL' || !parsed.sid || typeof parsed.win !== 'number' || !parsed.sig) {
    return res.status(400).json({ error: 'Yaroqsiz EDUCONTROL QR kodi' });
  }

  const session = activeQrSessions.get(parsed.sid);
  if (!session) {
    return res.status(410).json({ error: 'Davomat sessiyasi yakunlangan yoki mavjud emas' });
  }

  const currentWin = Math.floor(Date.now() / QR_STEP_MS);
  const validCurrent = signQrWindow(session.secret, session.sessionId, currentWin);
  const validPrev = signQrWindow(session.secret, session.sessionId, currentWin - 1);

  const isSignatureOk =
    (parsed.win === currentWin && parsed.sig === validCurrent) ||
    (parsed.win === currentWin - 1 && parsed.sig === validPrev);

  if (!isSignatureOk) {
    return res.status(403).json({ error: 'QR kod muddati tugagan (10 soniya o\'tdi). Yangi QR kodni skanerlang!' });
  }

  if (session.attendees.some((a) => a.studentId === student.id)) {
    return res.status(409).json({ error: 'Siz ushbu dars uchun davomatdan allaqachon o\'tgansiz!' });
  }

  const nowDate = new Date();
  const timeStr = nowDate.toTimeString().slice(0, 5);
  const dateStr = nowDate.toISOString().slice(0, 10);

  const attendeeEntry = {
    studentId: student.id,
    studentName: student.name,
    time: timeStr,
    status: 'Keldi'
  };
  session.attendees.push(attendeeEntry);

  const dbRecord = {
    id: 'att_' + Date.now(),
    date: dateStr,
    groupId: session.groupId,
    groupName: session.groupName,
    studentId: student.id,
    studentName: student.name,
    status: 'Keldi',
    time: timeStr,
    method: 'Jonli QR-Skaner'
  };
  db.attendanceRecords.unshift(dbRecord);
  writeDb(db);

  res.json({
    ok: true,
    message: `${session.groupName} darsiga davomat muvaffaqiyatli tasdiqlandi!`,
    record: dbRecord
  });
});

app.post('/api/attendance/manual', (req, res) => {
  const { groupId, studentId, status, reason, date } = req.body;
  const db = readDb();
  const group = db.groups.find((g) => g.id === groupId);
  const student = db.users.find((u) => u.id === studentId && u.role === 'student');
  if (!group || !student) {
    return res.status(404).json({ error: 'Guruh yoki o\'quvchi topilmadi' });
  }
  const allowedStatuses = ['Keldi', 'Kelmadi', 'Kechikdi', 'Sababli'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Noto\'g\'ri davomat holati' });
  }
  const trimmedReason = String(reason || '').trim();
  if (status === 'Sababli' && !trimmedReason) {
    return res.status(400).json({ error: 'Sababli holati uchun izoh kiritish majburiy!' });
  }

  const nowDate = new Date();
  const timeStr = nowDate.toTimeString().slice(0, 5);
  const targetDate = date || nowDate.toISOString().slice(0, 10);

  const existingIdx = db.attendanceRecords.findIndex(
    (r) => r.date === targetDate && r.groupId === group.id && r.studentId === student.id
  );

  const record = {
    id: existingIdx >= 0 ? db.attendanceRecords[existingIdx].id : 'att_' + Date.now() + '_' + Math.floor(Math.random() * 100),
    date: targetDate,
    groupId: group.id,
    groupName: group.name,
    studentId: student.id,
    studentName: student.name,
    status,
    reason: status === 'Sababli' ? trimmedReason : trimmedReason || '',
    time: timeStr,
    method: 'Qo\'lda belgilandi'
  };

  if (existingIdx >= 0) {
    db.attendanceRecords[existingIdx] = record;
  } else {
    db.attendanceRecords.unshift(record);
  }

  for (const sess of activeQrSessions.values()) {
    if (sess.groupId === group.id) {
      const idx = sess.attendees.findIndex((a) => a.studentId === student.id);
      const entry = {
        studentId: student.id,
        studentName: student.name,
        time: timeStr,
        status,
        reason: record.reason
      };
      if (idx >= 0) {
        sess.attendees[idx] = entry;
      } else {
        sess.attendees.push(entry);
      }
    }
  }

  writeDb(db);
  res.json({ ok: true, record });
});

app.post('/api/leads', (req, res) => {
  const { name, phone, course } = req.body;
  const db = readDb();
  const lead = {
    id: 'l_' + Date.now(),
    name,
    phone,
    course,
    stage: 'new',
    createdAt: new Date().toISOString().slice(0, 10)
  };
  db.leads.unshift(lead);
  writeDb(db);
  res.json({ lead });
});

app.patch('/api/leads/:id/stage', (req, res) => {
  const { stage } = req.body;
  const db = readDb();
  const lead = db.leads.find((l) => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lid topilmadi' });
  lead.stage = stage;
  writeDb(db);
  res.json({ lead });
});

app.post('/api/leads/:id/convert', (req, res) => {
  const { groupId } = req.body;
  const db = readDb();
  const lead = db.leads.find((l) => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lid topilmadi' });
  lead.stage = 'enrolled';
  const newStudent = {
    id: 'u_' + Date.now(),
    role: 'student',
    username: 'student_' + Math.floor(100 + Math.random() * 900),
    password: '123',
    name: lead.name,
    groupId: groupId || (db.groups[0] && db.groups[0].id) || 'g1',
    phone: lead.phone,
    parentId: 'u6',
    balance: 0,
    paid: false
  };
  db.users.push(newStudent);
  writeDb(db);
  const { password, ...safeStudent } = newStudent;
  res.json({ student: safeStudent, lead });
});

app.post('/api/students', (req, res) => {
  const { name, phone, groupId, username } = req.body;
  const db = readDb();
  const student = {
    id: 'u_' + Date.now(),
    role: 'student',
    username: username || 'st_' + Math.floor(1000 + Math.random() * 9000),
    password: '123',
    name,
    groupId,
    phone,
    parentId: 'u6',
    balance: 0,
    paid: false
  };
  db.users.push(student);
  writeDb(db);
  const { password, ...safeStudent } = student;
  res.json({ student: safeStudent });
});

app.post('/api/payments', (req, res) => {
  const { studentId, amount, method } = req.body;
  const db = readDb();
  const student = db.users.find((u) => u.id === studentId);
  if (!student) return res.status(404).json({ error: 'O\'quvchi topilmadi' });
  const group = db.groups.find((g) => g.id === student.groupId) || { name: 'Umumiy kurs' };
  const numericAmount = Number(amount) || 0;
  student.balance = (student.balance || 0) + numericAmount;
  student.paid = true;
  const payment = {
    id: 'p_' + Date.now(),
    receiptNo: 'EDU-2026-' + Math.floor(1000 + Math.random() * 9000),
    studentId: student.id,
    studentName: student.name,
    groupName: group.name,
    amount: numericAmount,
    method: method || 'Naqd',
    date: new Date().toISOString().slice(0, 10)
  };
  db.payments.unshift(payment);
  writeDb(db);
  res.json({ payment });
});

app.post('/api/expenses', (req, res) => {
  const { category, title, amount } = req.body;
  const db = readDb();
  const expense = {
    id: 'e_' + Date.now(),
    category,
    title,
    amount: Number(amount) || 0,
    date: new Date().toISOString().slice(0, 10)
  };
  db.expenses.unshift(expense);
  writeDb(db);
  res.json({ expense });
});

app.patch('/api/teachers/:id/kpi', (req, res) => {
  const { sharePercent, lessonsCount, bonus } = req.body;
  const db = readDb();
  const teacher = db.users.find((u) => u.id === req.params.id && u.role === 'teacher');
  if (!teacher) return res.status(404).json({ error: 'O\'qituvchi topilmadi' });
  if (sharePercent !== undefined) teacher.sharePercent = Number(sharePercent);
  if (lessonsCount !== undefined) teacher.lessonsCount = Number(lessonsCount);
  if (bonus !== undefined) teacher.bonus = Number(bonus);
  writeDb(db);
  const { password, ...safeTeacher } = teacher;
  res.json({ teacher: safeTeacher });
});

app.post('/api/tests', (req, res) => {
  const { title, groupId, teacherId, durationMinutes, questions } = req.body;
  const db = readDb();
  const test = {
    id: 't_' + Date.now(),
    title,
    groupId,
    teacherId,
    durationMinutes: Number(durationMinutes) || 15,
    questions: questions || [],
    results: []
  };
  db.tests.unshift(test);
  writeDb(db);
  res.json({ test });
});

app.post('/api/tests/:id/submit', (req, res) => {
  const { studentId, answers } = req.body;
  const db = readDb();
  const test = db.tests.find((t) => t.id === req.params.id);
  const student = db.users.find((u) => u.id === studentId);
  if (!test || !student) return res.status(404).json({ error: 'Test yoki o\'quvchi topilmadi' });

  let score = 0;
  test.questions.forEach((q, idx) => {
    if (Number(answers[idx]) === Number(q.correctIndex)) {
      score += 1;
    }
  });

  const result = {
    studentId: student.id,
    studentName: student.name,
    score,
    total: test.questions.length,
    date: new Date().toISOString().slice(0, 10)
  };
  test.results = test.results.filter((r) => r.studentId !== student.id);
  test.results.push(result);
  writeDb(db);
  res.json({ result });
});

app.post('/api/timetable', (req, res) => {
  const { day, time, room, groupId } = req.body;
  const db = readDb();
  const conflict = db.timetable.find((slot) => slot.day === day && slot.time === time && slot.room === room);
  if (conflict) {
    return res.status(409).json({
      error: `To'qnashuv! ${day} kuni ${time} da ${room} band (${conflict.groupName}).`
    });
  }
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: 'Guruh topilmadi' });
  const teacher = db.users.find((u) => u.id === group.teacherId) || { name: 'O\'qituvchi' };
  const slot = {
    id: 'tt_' + Date.now(),
    day,
    time,
    room,
    groupId: group.id,
    groupName: group.name,
    teacherName: teacher.name
  };
  db.timetable.push(slot);
  writeDb(db);
  res.json({ slot });
});

app.post('/api/telegram/send', async (req, res) => {
  const { botToken, chatId, recipient, type, message } = req.body;
  const db = readDb();
  if (botToken) db.telegramConfig.botToken = botToken;
  if (chatId) db.telegramConfig.defaultChatId = chatId;

  let deliveryStatus = 'Yuborildi (Simulyatsiya)';
  const tokenToUse = botToken || db.telegramConfig.botToken;
  const targetChat = chatId || db.telegramConfig.defaultChatId;

  if (tokenToUse && targetChat) {
    try {
      const tgRes = await fetch(`https://api.telegram.org/bot${tokenToUse}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: targetChat, text: `EDUCONTROL: ${message}` })
      });
      const tgJson = await tgRes.json();
      deliveryStatus = tgJson.ok ? 'Telegram API orqali yuborildi' : `Xatolik: ${tgJson.description || 'API rad etdi'}`;
    } catch (err) {
      deliveryStatus = 'Tarmoq xatosi (Lokal saqlandi)';
    }
  }

  const logEntry = {
    id: 'tg_' + Date.now(),
    recipient: recipient || targetChat || 'Ota-ona',
    type: type || 'Xabarnoma',
    message,
    status: deliveryStatus,
    time: new Date().toISOString().replace('T', ' ').slice(0, 16)
  };
  db.telegramLogs.unshift(logEntry);
  writeDb(db);
  res.json({ log: logEntry });
});

app.listen(PORT, () => {
  ensureDb();
  console.log(`EDUCONTROL server running at http://localhost:${PORT}`);
});

