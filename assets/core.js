(function (factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else window.EduCore = core;
})(function () {
  'use strict';

  const arrayFields = ['users', 'groups', 'leads', 'payments', 'attendanceRecords', 'expenses', 'timetable', 'tests', 'homeworks', 'customFlashcards', 'telegramLogs', 'freezes', 'auditLogs', 'authRequests'];
  const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' });
  const timeFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

  function todayISO() { return dateFormat.format(new Date()); }
  function nowHHMM() { return timeFormat.format(new Date()); }

  function futureDateISO(days) {
    const date = new Date(todayISO() + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function makeId(prefix) {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    return prefix + '_' + [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function fail(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    throw error;
  }

  function required(value, label, limit = 160) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) fail(label + ' noto‘g‘ri');
    return value.trim();
  }

  function integer(value, min, max = 1e12) {
    if (value === '' || value === null || value === undefined) fail('Miqdorni kiriting');
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < min || number > max) fail('Miqdor noto‘g‘ri');
    return number;
  }

  function validateDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('Sana noto‘g‘ri');
    const date = new Date(value + 'T12:00:00Z');
    if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) fail('Sana noto‘g‘ri');
    return value;
  }

  function accountingMonth(value = todayISO().slice(0, 7)) {
    return validateDate(value + '-01').slice(0, 7);
  }

  function choose(value, options, label) {
    if (!options.includes(value)) fail(label + ' noto‘g‘ri');
    return value;
  }

  function safeLink(value) {
    if (!value) return '';
    let link;
    try { link = new URL(value); } catch { fail('Havola noto‘g‘ri'); }
    if (!['https:', 'http:'].includes(link.protocol)) fail('Havola http yoki https orqali ochilishi kerak');
    return link.href;
  }

  function timeRange(value) {
    const match = /^([01]\d|2[0-3]):([0-5]\d)\s*-\s*([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    if (!match) fail('Vaqtni HH:MM - HH:MM shaklida kiriting');
    const start = Number(match[1]) * 60 + Number(match[2]);
    const end = Number(match[3]) * 60 + Number(match[4]);
    if (start >= end) fail('Dars tugashi boshlanishidan keyin bo‘lishi kerak');
    return [start, end];
  }

  function timeOverlap(a, b) {
    const [startA, endA] = timeRange(a);
    const [startB, endB] = timeRange(b);
    return startA < endB && startB < endA;
  }

  function phoneKey(value) {
    const digits = String(value || '').replace(/\D/g, '');
    if (/^998\d{9}$/.test(digits)) return digits.slice(3);
    return /^\d{9}$/.test(digits) ? digits : '';
  }

  function groupFor(db, id) {
    const group = db.groups.find((item) => item.id === id && !item.archived);
    if (!group) fail('Guruh topilmadi', 404);
    return group;
  }

  function safeUser(user) {
    const { password, passwordHash, inviteHash, ...record } = user;
    return record;
  }

  function registrationDetails(body) {
    const key = phoneKey(required(body.phone, 'Telefon', 24));
    if (!key) fail('Telefon raqamini +998 XX XXX XX XX ko‘rinishida kiriting');
    return {
      name: required(body.fullName, 'Ism va familiya'),
      phone: '+998' + key,
      role: choose(body.role, ['student', 'parent'], 'Rol')
    };
  }

  function loginAccount(db, identifier) {
    const login = String(identifier || '').trim().toLowerCase();
    if (!login) return null;
    const phone = phoneKey(login);
    return db.users.find((user) => !user.archived &&
      (String(user.username || '').toLowerCase() === login || Boolean(phone && phoneKey(user.phone) === phone))) || null;
  }

  function addAuthRequest(db, kind, body) {
    let details;
    if (kind === 'registration') {
      details = registrationDetails(body);
    } else {
      const key = phoneKey(required(body.phone, 'Telefon', 24));
      if (!key) fail('Ro‘yxatdan o‘tgan telefon raqamini kiriting');
      const account = db.users.find((user) => !user.archived && phoneKey(user.phone) === key);
      if (!account?.passwordHash || account.role === 'admin') return;
      details = { userId: account.id, name: account.name, phone: '+998' + key, role: account.role };
    }
    const cutoff = Date.now() - 30 * 86400000;
    const pending = db.authRequests.filter((item) => Date.parse(item.requestedAt) >= cutoff);
    if (!pending.some((item) => item.kind === kind && item.phone === details.phone) && pending.length < 500) {
      pending.unshift({ id: makeId('auth'), kind, ...details, requestedAt: new Date().toISOString(), requestedDate: todayISO() });
    }
    db.authRequests = pending;
  }

  function resolveAuthRequest(db, id, body) {
    const index = db.authRequests.findIndex((entry) => entry.id === id && Date.parse(entry.requestedAt) >= Date.now() - 30 * 86400000);
    if (index === -1) fail('So‘rov topilmadi yoki muddati tugagan', 404);
    const entry = db.authRequests[index];
    const action = choose(body.action, ['approve', 'dismiss'], 'Amal');
    if (action === 'dismiss') {
      db.authRequests.splice(index, 1);
      return { entry };
    }
    let account = entry.userId
      ? db.users.find((user) => user.id === entry.userId && !user.archived)
      : db.users.find((user) => !user.archived && phoneKey(user.phone) === phoneKey(entry.phone));
    if (entry.kind === 'recovery') {
      if (!account?.passwordHash || account.role === 'admin' || phoneKey(account.phone) !== phoneKey(entry.phone)) {
        fail('Hisobni qayta tekshiring', 409);
      }
    } else {
      if (account && (account.passwordHash || account.role !== entry.role)) {
        fail('Bu raqam bilan faol hisob bor. Hisobni tiklash bo‘limidan foydalaning.', 409);
      }
      if (db.users.some((user) => user.archived && phoneKey(user.phone) === phoneKey(entry.phone))) {
        fail('Bu telefon arxivdagi hisobga tegishli', 409);
      }
      const group = body.groupId ? groupFor(db, body.groupId) : null;
      const child = body.childId ? db.users.find((user) => user.id === body.childId && user.role === 'student' && !user.archived) : null;
      if (entry.role === 'parent' && !child && !account?.childIds?.length) fail('Avval ota-onaning farzandini tanlang');
      if (!account) {
        account = { id: makeId('u'), name: entry.name, phone: entry.phone, role: entry.role };
        db.users.push(account);
      }
      if (account.role === 'student' && group) account.groupId = group.id;
      if (account.role === 'parent' && child) account.childIds = [...new Set([...(account.childIds || []), child.id])];
    }
    db.authRequests.splice(index, 1);
    return { entry, account };
  }

  function emptyDb() {
    return { ...Object.fromEntries(arrayFields.map((field) => [field, []])), flashcardProgress: {}, branding: {}, telegramConfig: {} };
  }

  function normalizeDb(db) {
    for (const field of arrayFields) if (!Array.isArray(db[field])) db[field] = [];
    for (const field of ['flashcardProgress', 'branding', 'telegramConfig']) db[field] ||= {};
    delete db.telegramConfig.botToken;
    delete db.telegramConfig.detectedChats;
    for (const lead of db.leads) lead.stage ||= 'new';
    for (const group of db.groups) group.monthlyFee = Number(group.monthlyFee ?? group.fee ?? 0);
    for (const test of db.tests) test.results ||= [];
    for (const payment of db.payments) payment.month ||= payment.date?.slice(0, 7) || todayISO().slice(0, 7);
    return db;
  }

  function allowedGroupIds(db, actor) {
    if (['admin', 'cashier'].includes(actor.role)) return new Set(db.groups.filter((g) => !g.archived).map((g) => g.id));
    if (actor.role === 'teacher') return new Set(db.groups.filter((g) => !g.archived && g.teacherId === actor.id).map((g) => g.id));
    const studentIds = actor.role === 'parent' ? actor.childIds || [] : [actor.id];
    return new Set(db.users.filter((user) => user.role === 'student' && studentIds.includes(user.id) && !user.archived).map((user) => user.groupId));
  }

  function scopeState(db, actor) {
    const result = emptyDb();
    const groupIds = allowedGroupIds(db, actor);
    const staff = actor.role === 'admin' || actor.role === 'cashier';
    const teacher = actor.role === 'teacher';
    const studentIds = staff || teacher
      ? new Set(db.users.filter((user) => user.role === 'student' && (staff || groupIds.has(user.groupId))).map((user) => user.id))
      : new Set(actor.role === 'parent' ? actor.childIds || [] : [actor.id]);
    const byStudent = (item) => studentIds.has(item.studentId);
    const byGroup = (item) => groupIds.has(item.groupId);
    const teacherIds = new Set(db.groups.filter((group) => groupIds.has(group.id)).map((group) => group.teacherId));
    result.viewer = safeUser(actor);
    result.branding = db.branding;
    result.users = db.users.filter((user) => user.id === actor.id || actor.role === 'admin' ||
      studentIds.has(user.id) || teacherIds.has(user.id)).map((user) => {
        if (actor.role === 'admin' || user.id === actor.id || staff && user.role === 'student') return safeUser(user);
        return {
          id: user.id, name: user.name, role: user.role, subject: user.subject, archived: user.archived,
          groupId: user.groupId
        };
      });
    result.groups = db.groups.filter(byId.bind(null, groupIds));
    result.timetable = db.timetable.filter(byGroup);
    result.payments = staff || actor.role === 'parent' || actor.role === 'student' ? db.payments.filter(byStudent) : [];
    result.attendanceRecords = actor.role === 'cashier' ? [] : db.attendanceRecords.filter((item) => staff || byGroup(item) && byStudent(item));
    result.homeworks = actor.role === 'cashier' ? [] : db.homeworks.filter(byGroup)
      .map((hw) => ({ ...hw, submissions: hw.submissions.filter(byStudent) }));
    result.tests = actor.role === 'cashier' ? [] : db.tests.filter((test) => !test.archived && byGroup(test))
      .map((test) => ({
        ...test,
        questions: staff || teacher ? test.questions : test.questions.map(({correctIndex, explanation, ...question}) => question),
        results: test.results.filter(byStudent)
      }));
    if (actor.role === 'student') {
      for (const test of result.tests) {
        const recent = test.results[0];
        if (!recent) continue;
        const original = db.tests.find((item) => item.id === test.id);
        test.results = test.results.map((item) => item !== recent ? item : {
          ...item,
          reviewedQuestions: original.questions.map((question, index) =>
            item.answers?.[index] !== question.correctIndex ? question : {})
        });
      }
      result.customFlashcards = db.customFlashcards.filter(byStudent);
      result.flashcardProgress = { [actor.id]: db.flashcardProgress[actor.id] || {} };
    }
    if (staff) result.freezes = db.freezes.filter(byStudent);
    if (actor.role === 'admin') {
      result.groups = db.groups;
      for (const field of ['leads', 'expenses', 'telegramConfig', 'telegramLogs', 'auditLogs']) result[field] = db[field];
      result.authRequests = db.authRequests.filter((item) => Date.parse(item.requestedAt) >= Date.now() - 30 * 86400000);
    }
    if (teacher) {
      result.payroll = payrollFor(db, actor, todayISO().slice(0, 7));
      result.payrollByMonth = Object.fromEntries([...new Set([...db.payments.map((payment) => payment.month), ...Object.keys(actor.payrollByMonth || {})])]
        .map((month) => [month, payrollFor(db, actor, month)]));
    }
    return result;
  }

  function byId(ids, record) { return ids.has(record.id); }

  function authorize(db, actor, method, url, body) {
    if (!actor || actor.archived || !['admin', 'cashier', 'teacher', 'student', 'parent'].includes(actor.role)) fail('Avval tizimga kiring', 401);
    const parts = url.split('/');
    const [, , module, id, action] = parts;
    if (actor.role === 'admin') return;
    if (actor.role === 'cashier' && (module === 'payments' || module === 'freezes')) return;
    const groupIds = allowedGroupIds(db, actor);
    if (actor.role === 'teacher') {
      if (module === 'attendance' && groupIds.has(body.groupId)) return;
      const collection = module === 'homeworks' ? db.homeworks : module === 'tests' ? db.tests : [];
      if (method === 'POST' && !id && body.teacherId === actor.id && groupIds.has(body.groupId)  && ['homeworks', 'tests'].includes(module)) return;
      if (['DELETE', 'PATCH'].includes(method) && collection.some((item) => item.id === id && item.teacherId === actor.id && groupIds.has(item.groupId))) return;
    }
    if (actor.role === 'student' && body.studentId === actor.id && method === 'POST') {
      if (module === 'flashcards') return;
      const items = module === 'homeworks' ? db.homeworks : module === 'tests' ? db.tests : [];
      if (action === 'submit' && items.some((item) => item.id === id && !item.archived && groupIds.has(item.groupId))) return;
    }
    fail('Bu amalga ruxsat berilmagan', 403);
  }

  function getFinance(db, student, month) {
    const group = db.groups.find((item) => item.id === student.groupId);
    const monthlyFee = group?.monthlyFee || 0;
    const paid = db.payments.filter((item) => item.studentId === student.id && item.month === month)
      .reduce((sum, item) => sum + item.amount, 0);
    const credit = db.freezes.filter((item) => item.studentId === student.id && item.status !== 'cancelled')
      .reduce((sum, item) => sum + Number(item.creditsByMonth?.[month] || 0), 0);
    const debt = Math.max(0, monthlyFee - paid - credit);
    return { groupName: group?.name || 'Guruh biriktirilmagan', monthlyFee, paid, credit, debt, isPaid: monthlyFee > 0 && debt === 0 };
  }

  function payrollFor(db, teacher, month) {
    const terms = teacher.payrollByMonth?.[month] || {};
    const rate = terms.sharePercent ?? teacher.sharePercent ?? 40;
    const lessonsCount = terms.lessonsCount ?? 0;
    const bonus = terms.bonus ?? 0;
    const revenue = db.payments.filter((item) => {
      if (item.month !== month) return false;
      const groupId = item.groupId || db.users.find((user) => user.id === item.studentId)?.groupId;
      return (item.teacherId || db.groups.find((group) => group.id === groupId)?.teacherId) === teacher.id;
    }).reduce((sum, item) => sum + item.amount, 0);
    const share = Math.round(revenue * rate / 100);
    const lessonsPay = lessonsCount * 35000;
    return { revenue, rate, lessonsCount, bonus, share, lessonsPay, total: share + lessonsPay + bonus };
  }

  function monthlyTotals(db, month) {
    const revenue = db.payments.filter((payment) => payment.month === month).reduce((sum, payment) => sum + payment.amount, 0);
    const expenses = db.expenses.filter((expense) => expense.date?.startsWith(month)).reduce((sum, expense) => sum + expense.amount, 0);
    const payroll = db.users.filter((user) => user.role === 'teacher').reduce((sum, teacher) => sum + payrollFor(db, teacher, month).total, 0);
    return { revenue, expenses, payroll, profit: revenue - expenses - payroll };
  }

  function verifyDocument(db, code) {
    if (!/^(?:CERT|EDU)-[A-Z0-9-]{4,60}$/.test(code)) return null;
    const payment = db.payments.find((item) => item.receiptNo === code);
    if (payment) return { kind: 'To‘lov kvitansiyasi', code, date: payment.date, amount: payment.amount };
    for (const test of db.tests) {
      const result = test.results.find((item) => item.certNo === code);
      if (result) return { kind: 'Mock-Lab sertifikati', code, date: result.date, title: test.title, score: result.percentage };
    }
    return null;
  }

  function splitCsv(text, separator) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    for (let index = 0; index < text.length; index++) {
      const char = text[index];
      if (char === '"' && quoted && text[index + 1] === '"') { field += '"'; index++; }
      else if (char === '"' && (quoted || field === '')) quoted = !quoted;
      else if (!quoted && char === separator) { row.push(field); field = ''; }
      else if (!quoted && (char === '\r' || char === '\n')) {
        if (char === '\r' && text[index + 1] === '\n') index++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else field += char;
    }
    if (quoted) fail('CSV faylida yopilmagan qo‘shtirnoq bor');
    row.push(field);
    rows.push(row);
    return rows.filter((item) => item.some((value) => value.trim()));
  }

  function parseBulkCsvRows(rawText) {
    const text = String(rawText || '').replace(/^\uFEFF/, '');
    if (text.length > 512000) fail('CSV fayli juda katta');
    const header = text.split(/\r?\n/, 1)[0].replace(/"(?:[^"]|"")*"/g, '');
    const separator = header.includes('\t') ? '\t' : header.includes(';') ? ';' : ',';
    const table = splitCsv(text, separator);
    const hasHeader = /^(ism|f\.?i\.?sh|name|o‘quvchi|o'quvchi)/i.test(table[0]?.[0]?.trim() || '');
    const rows = hasHeader ? table.slice(1) : table;
    if (rows.length > 500) fail('Bir importda ko‘pi bilan 500 qator yuklang');
    return rows.map((row, index) => {
      const [name = '', phone = '', groupName = '', fee = '', parentPhone = ''] = row.map((value) => value.trim());
      const line = index + (hasHeader ? 2 : 1);
      const error = row.length < 4 || row.length > 5 || !name || !phoneKey(phone) || !groupName ||
        !/^\d+$/.test(fee) || Number(fee) > 1e12 || Boolean(parentPhone && !phoneKey(parentPhone));
      return { name, phone, groupName, fee: Number(fee), parentPhone, line, error: error ? 'Ism, telefon, guruh va tarifni tekshiring' : '' };
    });
  }

  function csvCell(value) {
    let text = String(value ?? '');
    if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }

  function extraAction(db, actor, method, url, id, body) {
    if (url === '/api/freezes' && method === 'POST') {
      const student = db.users.find((user) => user.id === body.studentId && user.role === 'student' && !user.archived);
      if (!student) fail('O‘quvchi topilmadi', 404);
      const group = groupFor(db, student.groupId);
      const fromDate = validateDate(body.fromDate);
      const toDate = validateDate(body.toDate);
      const creditsByMonth = {};
      const days = (Date.parse(toDate) - Date.parse(fromDate)) / 86400000 + 1;
      if (days < 1 || days > 90) fail('Muzlatish oralig‘i 1–90 kun bo‘lishi kerak');
      if (db.freezes.some((item) => item.studentId === student.id && item.status !== 'cancelled' && fromDate <= item.toDate && item.fromDate <= toDate)) fail('Bu davrda boshqa muzlatish mavjud');
      for (let offset = 0; offset < days; offset++) {
        const date = new Date(Date.parse(fromDate) + offset * 86400000).toISOString().slice(0, 10);
        const month = date.slice(0, 7);
        creditsByMonth[month] = (creditsByMonth[month] || 0) + 1;
      }
      for (const [month, count] of Object.entries(creditsByMonth)) creditsByMonth[month] = Math.round(group.monthlyFee * count / 30);
      const freezeRec = { id: makeId('frz'), studentId: student.id, studentName: student.name, groupName: group.name,
        fromDate, toDate, creditsByMonth, creditAmount: Object.values(creditsByMonth).reduce((sum, value) => sum + value, 0),
        durationFee: group.monthlyFee, days, reason: String(body.reason || '').trim(), status: 'active', createdBy: actor.name };
      db.freezes.unshift(freezeRec);
      return { freezeRec };
    }
    if (method === 'PATCH' && /^\/api\/freezes\/[^/]+\/resume$/.test(url)) {
      const freeze = db.freezes.find((item) => item.id === id && item.status === 'active');
      if (!freeze) fail('Faol muzlatish topilmadi', 404);
      const end = futureDateISO(-1);
      if (end < freeze.fromDate) {
        freeze.status = 'cancelled';
        return { freeze };
      }
      if (end < freeze.toDate) {
        freeze.toDate = end;
        const counts = {};
        for (let cursor = Date.parse(freeze.fromDate); cursor <= Date.parse(end); cursor += 86400000) {
          const month = new Date(cursor).toISOString().slice(0, 7);
          counts[month] = (counts[month] || 0) + 1;
        }
        freeze.creditsByMonth = Object.fromEntries(Object.entries(counts).map(([month, days]) => [month, Math.round((freeze.durationFee || 0) * days / 30)]));
        freeze.creditAmount = Object.values(freeze.creditsByMonth).reduce((sum, value) => sum + value, 0);
        freeze.days = Object.values(counts).reduce((sum, value) => sum + value, 0);
      }
      freeze.status = 'resumed';
      return { freeze };
    }
    if (method === 'POST' && url === '/api/import/students') {
      if (!Array.isArray(body.rows) || body.rows.length > 500) fail('Import faylini tekshiring');
      let addedStudents = 0;
      let addedGroups = 0;
      for (const row of body.rows) {
        if (row.error || !phoneKey(row.phone)) fail(`CSV ${row.line || ''}-qatorni tekshiring`);
        if (db.users.some((user) => phoneKey(user.phone) === phoneKey(row.phone))) continue;
        const name = required(row.name, 'O‘quvchi');
        const groupName = required(row.groupName, 'Guruh');
        const monthlyFee = integer(row.fee, 0);
        let group = db.groups.find((item) => !item.archived && item.name.toLowerCase() === groupName.toLowerCase());
        if (group && group.monthlyFee !== monthlyFee) fail(`«${groupName}» tarifi mavjud guruh tarifiga mos kelmadi (${row.line}-qator)`);
        if (!group) {
          group = { id: makeId('grp'), name: groupName, monthlyFee, teacherId: '', days: '', time: '', room: '' };
          db.groups.push(group);
          addedGroups++;
        }
        const student = { id: makeId('st'), name, phone: row.phone, role: 'student', groupId: group.id };
        db.users.push(student);
        if (row.parentPhone) {
          const key = phoneKey(row.parentPhone);
          if (!key || key === phoneKey(row.phone)) fail(`Ota-ona telefoni noto‘g‘ri (${row.line}-qator)`);
          let parent = db.users.find((user) => user.role === 'parent' && !user.archived && phoneKey(user.phone) === key);
          if (!parent) {
            if (db.users.some((user) => phoneKey(user.phone) === key)) fail(`Ota-ona telefoni band (${row.line}-qator)`);
            parent = { id: makeId('u'), name: name + ' (ota-onasi)', role: 'parent', phone: row.parentPhone, childIds: [] };
            db.users.push(parent);
          }
          parent.childIds.push(student.id);
        }
        addedStudents++;
      }
      return { addedStudents, addedGroups };
    }
    if (method === 'POST' && url === '/api/accounts') {
      const role = choose(body.role, ['parent', 'cashier'], 'Rol');
      const phone = required(body.phone, 'Telefon');
      if (!phoneKey(phone) || db.users.some((user) => phoneKey(user.phone) === phoneKey(phone))) fail('Telefon noto‘g‘ri yoki band');
      const childIds = role === 'parent' ? [body.childId] : [];
      if (role === 'parent' && !db.users.some((user) => user.role === 'student' && !user.archived && childIds.includes(user.id))) fail('O‘quvchini tanlang');
      const user = { id: makeId('u'), role, name: required(body.name, 'Ism'), phone, childIds };
      db.users.push(user);
      return { user };
    }
    if (method === 'POST' && url === '/api/branding') {
      db.branding = body;
      return { ok: true };
    }
    fail('Amal topilmadi', 404);
  }

    function createSeedDatabase() {
      const today = todayISO();
      return {
        users: [
          {
            id: 'u1',
            role: 'admin',
            name: 'Demo administrator',
            username: 'admin',

            phone: '+998 00 000 00 01'
          },
          {
            id: 'u2',
            role: 'teacher',
            name: 'Demo o‘qituvchi A',
            username: 'teacher',

            phone: '+998 00 000 00 02',
            subject: 'Ingliz tili (IELTS)',
            sharePercent: 40,
            lessonsCount: 24,
            bonus: 350000
          },
          {
            id: 'u3',
            role: 'teacher',
            name: 'Demo o‘qituvchi B',
            username: 'nilufar',

            phone: '+998 00 000 00 03',
            subject: 'Matematika & SAT',
            sharePercent: 45,
            lessonsCount: 20,
            bonus: 250000
          },
          {
            id: 'u4',
            role: 'student',
            name: 'Demo o‘quvchi A',
            username: 'student',

            phone: '+998 00 000 00 04',
            parentChatId: '104928172',
            groupId: 'g1',
            balance: 650000
          },
          {
            id: 'u5',
            role: 'student',
            name: 'Demo o‘quvchi B',
            username: 'madina',

            phone: '+998 00 000 00 05',
            parentChatId: '104928173',
            groupId: 'g1',
            balance: 400000
          },
          {
            id: 'u6',
            role: 'student',
            name: 'Demo o‘quvchi C',
            username: 'sardor',

            phone: '+998 00 000 00 06',
            parentChatId: '104928174',
            groupId: 'g2',
            balance: 550000
          },
          {
            id: 'u7',
            role: 'student',
            name: 'Demo o‘quvchi D',
            username: 'zarina',

            phone: '+998 00 000 00 07',
            parentChatId: '104928175',
            groupId: 'g3',
            balance: 0
          },
          {
            id: 'u8',
            role: 'parent',
            name: 'Demo ota-ona',
            username: 'parent',

            phone: '+998 00 000 00 08',
            childIds: ['u4', 'u5']
          }
        ],
        groups: [
          {
            id: 'g1',
            name: 'IELTS Intensive A1',
            teacherId: 'u2',
            days: 'Du-Chor-Jum',
            time: '14:00 - 16:00',
            room: '1-xona',
            monthlyFee: 650000
          },
          {
            id: 'g2',
            name: 'General English B2',
            teacherId: 'u2',
            days: 'Se-Pay-Shan',
            time: '16:00 - 18:00',
            room: '2-xona',
            monthlyFee: 550000
          },
          {
            id: 'g3',
            name: 'SAT Math Pro',
            teacherId: 'u3',
            days: 'Du-Chor-Jum',
            time: '16:00 - 18:00',
            room: '3-xona',
            monthlyFee: 700000
          }
        ],
        leads: [
          { id: 'l1', name: 'Demo murojaat A', phone: '+998 00 000 00 09', course: 'IELTS Intensive', stage: 'new' },
          { id: 'l2', name: 'Demo murojaat B', phone: '+998 00 000 00 10', course: 'General English', stage: 'trial_booked' },
          { id: 'l3', name: 'Demo murojaat C', phone: '+998 00 000 00 11', course: 'SAT Math Pro', stage: 'attended' },
          { id: 'l4', name: 'Demo murojaat D', phone: '+998 00 000 00 12', course: 'IELTS Intensive', stage: 'enrolled' }
        ],
        payments: [
          {
            id: 'p1',
            receiptNo: 'EDU-2026-1001',
            studentId: 'u4',
            studentName: 'Demo o‘quvchi A',
            groupName: 'IELTS Intensive A1',
            amount: 650000,
            method: 'Payme',
            date: today
          },
          {
            id: 'p2',
            receiptNo: 'EDU-2026-1002',
            studentId: 'u5',
            studentName: 'Demo o‘quvchi B',
            groupName: 'IELTS Intensive A1',
            amount: 400000,
            method: 'Click',
            date: today
          },
          {
            id: 'p3',
            receiptNo: 'EDU-2026-1003',
            studentId: 'u6',
            studentName: 'Demo o‘quvchi C',
            groupName: 'General English B2',
            amount: 550000,
            method: 'Naqd',
            date: today
          }
        ],
        expenses: [
          { id: 'e1', category: 'Ijara', title: 'O‘quv markaz binosi ijarasi', amount: 450000, date: today },
          { id: 'e2', category: 'Reklama', title: 'Instagram va Telegram targeting', amount: 220000, date: today },
          { id: 'e3', category: 'Kommunal', title: 'Elektr energiyasi va internet', amount: 110000, date: today }
        ],
        attendanceRecords: [
          {
            id: 'att1',
            date: today,
            time: '14:03',
            groupId: 'g1',
            groupName: 'IELTS Intensive A1',
            studentId: 'u4',
            studentName: 'Demo o‘quvchi A',
            status: 'Keldi',
            reason: ''
          },
          {
            id: 'att2',
            date: '2026-12-04',
            time: '14:00',
            groupId: 'g1',
            groupName: 'IELTS Intensive A1',
            studentId: 'u4',
            studentName: 'Demo o‘quvchi A',
            status: 'Keldi',
            reason: ''
          },
          {
            id: 'att3',
            date: '2026-12-02',
            time: '14:01',
            groupId: 'g1',
            groupName: 'IELTS Intensive A1',
            studentId: 'u4',
            studentName: 'Demo o‘quvchi A',
            status: 'Keldi',
            reason: ''
          }
        ],
        timetable: [
          { id: 'tt1', day: 'Dushanba', time: '14:00 - 16:00', room: '1-xona', groupId: 'g1', groupName: 'IELTS Intensive A1', teacherId: 'u2', teacherName: 'Demo o‘qituvchi A' },
          { id: 'tt2', day: 'Chorshanba', time: '14:00 - 16:00', room: '1-xona', groupId: 'g1', groupName: 'IELTS Intensive A1', teacherId: 'u2', teacherName: 'Demo o‘qituvchi A' },
          { id: 'tt3', day: 'Juma', time: '14:00 - 16:00', room: '1-xona', groupId: 'g1', groupName: 'IELTS Intensive A1', teacherId: 'u2', teacherName: 'Demo o‘qituvchi A' },
          { id: 'tt4', day: 'Seshanba', time: '16:00 - 18:00', room: '2-xona', groupId: 'g2', groupName: 'General English B2', teacherId: 'u2', teacherName: 'Demo o‘qituvchi A' },
          { id: 'tt5', day: 'Payshanba', time: '16:00 - 18:00', room: '2-xona', groupId: 'g2', groupName: 'General English B2', teacherId: 'u2', teacherName: 'Demo o‘qituvchi A' },
          { id: 'tt6', day: 'Dushanba', time: '16:00 - 18:00', room: '3-xona', groupId: 'g3', groupName: 'SAT Math Pro', teacherId: 'u3', teacherName: 'Demo o‘qituvchi B' }
        ],
        tests: [
          {
            id: 't1',
            title: 'IELTS Grammar & Vocabulary Mock #1',
            groupId: 'g1',
            teacherId: 'u2',
            difficulty: 'Intermediate',
            durationMinutes: 10,
            passingScorePercent: 80,
            questions: [
              {
                topic: 'Grammar',
                text: 'Choose the correct form: By the time we arrived, the lecture ___.',
                options: ['already started', 'had already started', 'has already started', 'was starting'],
                correctIndex: 1,
                explanation: 'O\'tmishdagi boshqa bir harakatdan (arrived) oldin tugallangan ish-harakat uchun Past Perfect (had + V3) ishlatiladi.'
              },
              {
                topic: 'Vocabulary',
                text: 'Which word is closest in meaning to "ubiquitous"?',
                options: ['Rare', 'Everywhere', 'Temporary', 'Hidden'],
                correctIndex: 1,
                explanation: '"Ubiquitous" — hamma joyda uchraydigan, keng tarqalgan (found everywhere) degan ma\'noni anglatadi.'
              },
              {
                topic: 'Grammar',
                text: 'If she ___ harder, she would have passed the exam.',
                options: ['studied', 'studies', 'had studied', 'would study'],
                correctIndex: 2,
                explanation: 'Third Conditional (o\'tmishdagi amalga oshmagan shart): If + Past Perfect (had studied), would have + V3.'
              },
              {
                topic: 'Grammar',
                text: 'Neither the teacher nor the students ___ aware of the schedule change.',
                options: ['was', 'were', 'is', 'has been'],
                correctIndex: 1,
                explanation: '"Neither ... nor ..." bog\'lovchisida fe\'l o\'ziga eng yaqin turgan ega ("students" — ko\'plik) bilan moslashadi.'
              }
            ],
            results: [
              {
                id: 'res1',
                certNo: 'CERT-2026-4812',
                studentId: 'u4',
                studentName: 'Demo o‘quvchi A',
                score: 4,
                total: 4,
                percentage: 100,
                timeSpentSeconds: 94,
                date: today,
                answers: [1, 1, 2, 1]
              },
              {
                id: 'res2',
                certNo: '',
                studentId: 'u5',
                studentName: 'Demo o‘quvchi B',
                score: 3,
                total: 4,
                percentage: 75,
                timeSpentSeconds: 142,
                date: today,
                answers: [1, 0, 2, 1]
              }
            ]
          },
          {
            id: 't2',
            title: 'SAT Math & Algebra Intensive Mock #2',
            groupId: 'g3',
            teacherId: 'u3',
            difficulty: 'Pro',
            durationMinutes: 15,
            passingScorePercent: 80,
            questions: [
              {
                topic: 'Algebra',
                text: 'If 3x + 7 = 22, what is the value of 6x - 5?',
                options: ['20', '25', '30', '35'],
                correctIndex: 1,
                explanation: '3x = 15 → x = 5. Shunda 6(5) - 5 = 30 - 5 = 25 ga teng.'
              },
              {
                topic: 'Linear Functions',
                text: 'A line passes through (2, 5) and (4, 11). What is its slope?',
                options: ['2', '3', '4', '6'],
                correctIndex: 1,
                explanation: 'Burchak koeffitsiyenti m = (y2 - y1) / (x2 - x1) = (11 - 5) / (4 - 2) = 6 / 2 = 3.'
              },
              {
                topic: 'Quadratics',
                text: 'If f(x) = x² - 4x + 7, what is the minimum value of f(x)?',
                options: ['2', '3', '4', '7'],
                correctIndex: 1,
                explanation: 'Kvadrat funksiyaning uchi x = -b / 2a = 4 / 2 = 2 nuqtada. f(2) = 4 - 8 + 7 = 3.'
              }
            ],
            results: [
              {
                id: 'res3',
                certNo: 'CERT-2026-7390',
                studentId: 'u6',
                studentName: 'Demo o‘quvchi C',
                score: 3,
                total: 3,
                percentage: 100,
                timeSpentSeconds: 118,
                date: today,
                answers: [1, 1, 1]
              }
            ]
          },
          {
            id: 't3',
            title: 'General English Starter Placement Mock',
            groupId: 'g2',
            teacherId: 'u2',
            difficulty: 'Beginner',
            durationMinutes: 8,
            passingScorePercent: 80,
            questions: [
              {
                text: 'She ___ to the university every morning by metro.',
                options: ['go', 'goes', 'going', 'gone'],
                correctIndex: 1,
                explanation: 'Present Simple zamonida 3-shaxs birlik (She) uchun fe\'lga -es qo\'shimchasi qo\'shiladi: goes.'
              },
              {
                text: 'How ___ students are there in your group?',
                options: ['much', 'many', 'any', 'little'],
                correctIndex: 1,
                explanation: '"Students" sanaladigan ko\'plikdagi ot bo\'lgani uchun "How many" ishlatiladi.'
              },
              {
                text: 'We have lived in Tashkent ___ 2021.',
                options: ['for', 'since', 'from', 'at'],
                correctIndex: 1,
                explanation: 'Aniq boshlanish nuqtasi (2021-yil) ko\'rsatilganda "since" predlogi qo\'llaniladi.'
              }
            ],
            results: []
          }
        ],
        telegramConfig: {
          botToken: '',
          defaultChatId: '104928172'
        },
        telegramLogs: [
          {
            id: 'tg1',
            recipient: 'Demo o‘quvchi A ota-onasi',
            type: "To'lov tasdiqlandi",
            message: "Hurmatli ota-ona! Farzandingiz Demo o‘quvchi A uchun 650 000 so'm to'lov qabul qilindi.",
            status: 'Yuborildi (Local)',
            time: `${today} 10:15`
          }
        ],
        homeworks: [
          {
            id: 'hw1',
            title: 'IELTS Writing Task 2: Education & Technology Essay',
            groupId: 'g1',
            teacherId: 'u2',
            description: "Kamida 250 ta so'zdan iborat opinion essay yozing. Kirish, 2 ta asosiy paragraf va xulosa bo'lishi shart.",
            deadline: futureDateISO(2),
            maxScore: 100,
            createdAt: today,
            submissions: [
              {
                studentId: 'u4',
                studentName: 'Demo o‘quvchi A',
                answerText: 'In the modern digital era, technology has fundamentally reshaped how students access knowledge and collaborate in classrooms...',
                linkUrl: 'https://docs.google.com/document/d/example-essay',
                submittedAt: `${today} 11:20`,
                score: 92,
                feedback: "Struktura va akademik lug'at boyligi a'lo darajada! Xulosa qismini biroz ixchamlashtiring."
              }
            ]
          },
          {
            id: 'hw2',
            title: "Conditionals (Zero, First, Second, Third) Mashqlar To'plami",
            groupId: 'g1',
            teacherId: 'u2',
            description: "Darsda o'tilgan shart ergash gaplar bo'yicha 15 ta gap tuzing va Google Docs yoki matn ko'rinishida topshiring.",
            deadline: futureDateISO(4),
            maxScore: 100,
            createdAt: today,
            submissions: []
          },
          {
            id: 'hw3',
            title: 'SAT Quadratic Equations & Functions Practice Set',
            groupId: 'g3',
            teacherId: 'u3',
            description: 'Kvadrat funksiyalar grafigi va diskriminantga oid 20 ta misolning yechimlarini yuboring.',
            deadline: futureDateISO(3),
            maxScore: 100,
            createdAt: today,
            submissions: []
          }
        ],
        customFlashcards: [
          {
            id: 'cf1',
            studentId: 'u4',
            topic: 'IELTS Vocabulary',
            front: 'Ubiquitous (adj.)',
            back: 'Hamma joyda uchraydigan, keng tarqalgan (found everywhere)',
            explanation: 'Misol: Smartphones have become ubiquitous in modern society.'
          },
          {
            id: 'cf2',
            studentId: 'u4',
            topic: 'Grammar Rule',
            front: 'Third Conditional formulasi qanday?',
            back: 'If + Past Perfect (had + V3), would have + V3',
            explanation: "O'tmishda amalga oshmagan shart va uning natijasini ifodalash uchun ishlatiladi."
          }
        ],
        flashcardProgress: {}
      };
    }


    function mutate(db, method, url, body = {}, actor) {
      const cleanUrl = url.split('?')[0];
      const pathId = cleanUrl.split('/')[3];
      authorize(db, actor, method, cleanUrl, body);

      if (method === 'POST' && cleanUrl === '/api/leads') {
        const lead = {
          id: makeId('lead'),
          name: String(body.name || '').trim(),
          phone: String(body.phone || '').trim(),
          course: String(body.course || '').trim(),
          stage: 'new'
        };
        db.leads.unshift(lead);
        return { lead };
      }

      if (method === 'PATCH' && /^\/api\/leads\/[^/]+\/stage$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const lead = db.leads.find((l) => l.id === id);
        if (!lead) throw new Error('Lid topilmadi');
        if (!['new', 'trial_booked', 'attended', 'enrolled'].includes(body.stage)) fail('Bosqich noto‘g‘ri');
        lead.stage = body.stage;
        return { lead };
      }

      if (method === 'PATCH' && /^\/api\/leads\/[^/]+\/follow-up$/.test(cleanUrl)) {
        const lead = db.leads.find((item) => item.id === pathId && item.stage !== 'enrolled');
        if (!lead) fail('Faol murojaat topilmadi', 404);
        if (typeof body.note !== 'string' || body.note.trim().length > 300) fail('Izoh 300 belgidan oshmasligi kerak');
        lead.followUpDate = body.date === '' ? '' : validateDate(body.date);
        lead.followUpNote = lead.followUpDate ? body.note.trim() : '';
        return { lead };
      }

      if (method === 'POST' && /^\/api\/leads\/[^/]+\/convert$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const lead = db.leads.find((l) => l.id === id);
        if (!lead) throw new Error('Lid topilmadi');
        if (lead.studentId) fail('Bu murojaat allaqachon guruhga qo‘shilgan');
        const groupId = groupFor(db, body.groupId).id;
        const baseUser = lead.name.toLowerCase().split(' ')[0].replace(/[^a-z0-9]/g, '') || 'student';
        const student = {
          id: makeId('st'),
          role: 'student',
          name: lead.name,
          username: baseUser + Math.floor(10 + Math.random() * 89),

          phone: lead.phone,
          parentChatId: String(body.parentChatId || '').trim(),
          groupId,
          balance: 0
        };
        db.users.push(student);
        lead.stage = 'enrolled';
        lead.studentId = student.id;
        return { student };
      }

      if (method === 'DELETE' && /^\/api\/leads\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        db.leads = db.leads.filter((l) => l.id !== id);
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/teachers') {
        const username = String(body.username || '').trim();
        if (db.users.some((u) => String(u.username || '').toLowerCase() === username.toLowerCase())) {
          throw new Error('Bu login allaqachon band!');
        }
        const teacher = {
          id: makeId('tch'),
          role: 'teacher',
          name: String(body.name || '').trim(),
          subject: String(body.subject || '').trim(),
          phone: String(body.phone || '').trim(),
          username,

          sharePercent: Number(body.sharePercent || 40),
          lessonsCount: 0,
          bonus: 0
        };
        db.users.push(teacher);
        return { teacher };
      }

      if (method === 'PATCH' && /^\/api\/teachers\/[^/]+\/kpi$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const teacher = db.users.find((u) => u.id === id && u.role === 'teacher');
        if (!teacher) throw new Error('O\'qituvchi topilmadi');
        const month = accountingMonth(body.month);
        teacher.payrollByMonth ||= {};
        teacher.payrollByMonth[month] = {
          sharePercent: integer(body.sharePercent, 0, 100),
          lessonsCount: integer(body.lessonsCount, 0, 250),
          bonus: integer(body.bonus, 0)
        };
        return { teacher };
      }

      if (method === 'DELETE' && /^\/api\/teachers\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const target = db.users.find((u) => u.id === id && u.role === cleanUrl.split('/')[2].slice(0, -1));
        if (!target) fail('Foydalanuvchi topilmadi', 404);
        if (target.role === 'teacher' && db.groups.some((group) => !group.archived && group.teacherId === id)) {
          fail('Avval guruhga boshqa o‘qituvchi tayinlang');
        }
        target.archived = true;
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/groups') {
        const group = {
          id: makeId('grp'),
          name: String(body.name || '').trim(),
          teacherId: body.teacherId,
          monthlyFee: integer(body.monthlyFee, 0),
          days: String(body.days || '').trim(),
          time: String(body.time || '').trim(),
          room: String(body.room || '').trim()
        };
        db.groups.push(group);
        return { group };
      }

      if (method === 'PATCH' && /^\/api\/groups\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const group = db.groups.find((g) => g.id === id);
        if (!group) throw new Error('Guruh topilmadi');
        group.name = String(body.name || group.name).trim();
        group.teacherId = body.teacherId || group.teacherId;
        group.monthlyFee = integer(body.monthlyFee ?? group.monthlyFee, 0);
        group.days = String(body.days || group.days).trim();
        group.time = String(body.time || group.time).trim();
        group.room = String(body.room || group.room).trim();
        return { group };
      }

      if (method === 'DELETE' && /^\/api\/groups\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const group = groupFor(db, id);
        if (db.users.some((user) => !user.archived && user.groupId === id)) fail('Avval o‘quvchilarni boshqa guruhga o‘tkazing');
        group.archived = true;
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/students') {
        const name = String(body.name || '').trim();
        const baseUser = name.toLowerCase().split(' ')[0].replace(/[^a-z0-9]/g, '') || 'student';
        const student = {
          id: makeId('st'),
          role: 'student',
          name,
          username: baseUser + Math.floor(10 + Math.random() * 89),

          phone: String(body.phone || '').trim(),
          parentChatId: String(body.parentChatId || '').trim(),
          groupId: body.groupId,
          balance: 0
        };
        db.users.push(student);
        return { student };
      }

      if (method === 'PATCH' && /^\/api\/students\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const student = db.users.find((u) => u.id === id && u.role === 'student');
        if (!student) throw new Error('O\'quvchi topilmadi');
        student.name = String(body.name || student.name).trim();
        student.phone = String(body.phone || '').trim();
        student.parentChatId = String(body.parentChatId || '').trim();
        student.groupId = body.groupId || student.groupId;
        return { student };
      }

      if (method === 'DELETE' && /^\/api\/students\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const target = db.users.find((u) => u.id === id && u.role === cleanUrl.split('/')[2].slice(0, -1));
        if (!target) fail('Foydalanuvchi topilmadi', 404);
        if (target.role === 'teacher' && db.groups.some((group) => !group.archived && group.teacherId === id)) {
          fail('Avval guruhga boshqa o‘qituvchi tayinlang');
        }
        target.archived = true;
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/payments') {
        const student = db.users.find((u) => u.id === body.studentId && u.role === 'student' && !u.archived);
        if (!student) throw new Error('O\'quvchi topilmadi');
        const amount = integer(body.amount, 1);
        const requestId = String(body.requestId || '');
        if (!/^[a-zA-Z0-9_-]{12,80}$/.test(requestId)) fail('To‘lov amalini qayta boshlang');
        const method = choose(body.method, ['Naqd', 'Karta', 'Click', 'Payme', 'Click/Payme', 'Click / Payme'], 'To‘lov turi');
        const month = accountingMonth(body.month);
        const previous = db.payments.find((payment) => payment.requestId === requestId);
        if (previous) {
          if (previous.studentId !== student.id || previous.amount !== amount || previous.method !== method || previous.month !== month || body.date && previous.date !== body.date) {
            fail('To‘lov so‘rovi boshqa summa yoki o‘quvchi uchun ishlatilgan', 409);
          }
          return { payment: previous };
        }
        const group = groupFor(db, student.groupId);
        const id = makeId('pay');
        const payment = {
          id, requestId, receiptNo: 'EDU-' + id.slice(4).toUpperCase(),
          studentId: student.id, studentName: student.name, groupId: group.id, teacherId: group.teacherId,
          groupName: group.name, amount, method, date: body.date ? validateDate(body.date) : todayISO(), month,
          note: String(body.note || '').trim().slice(0, 240)
        };
        db.payments.unshift(payment);
        return { payment };
      }

      if (method === 'POST' && cleanUrl === '/api/attendance/manual') {
        const { groupId, studentId, status, reason, date } = body;
        const attDate = date || todayISO();
        const group = db.groups.find((g) => g.id === groupId);
        const student = db.users.find((u) => u.id === studentId);
        if (!group || group.archived || !student || student.groupId !== groupId) fail('O‘quvchi bu guruhga biriktirilmagan');
        validateDate(attDate);
        choose(status, ['Keldi', 'Kechikdi', 'Kelmadi', 'Sababli'], 'Davomat holati');

        if (status === 'Sababli' && !String(reason || '').trim()) {
          throw new Error('Sababli izoh kiritish majburiy!');
        }

        const existingIdx = db.attendanceRecords.findIndex(
          (r) => r.date === attDate && r.groupId === groupId && r.studentId === studentId
        );
        const record = {
          id: existingIdx >= 0 ? db.attendanceRecords[existingIdx].id : makeId('att'),
          date: attDate,
          time: nowHHMM(),
          groupId: group.id,
          groupName: group.name,
          studentId: student.id,
          studentName: student.name,
          status,
          reason: String(reason || '').trim()
        };

        if (existingIdx >= 0) {
          db.attendanceRecords[existingIdx] = record;
        } else {
          db.attendanceRecords.unshift(record);
        }

        return { record, autoNotified: false };
      }

      if (method === 'POST' && cleanUrl === '/api/expenses') {
        const expense = {
          id: makeId('exp'),
          category: body.category || 'Boshqa',
          title: String(body.title || '').trim(),
          amount: integer(body.amount, 1),
          date: body.date ? validateDate(body.date) : todayISO()
        };
        db.expenses.unshift(expense);
        return { expense };
      }

      if (method === 'DELETE' && /^\/api\/expenses\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        db.expenses = db.expenses.filter((e) => e.id !== id);
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/timetable') {
        const { day, time, groupId } = body;
        const room = required(body.room, 'Xona', 60);
        timeRange(time);
        choose(day, ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'], 'Hafta kuni');
        const group = db.groups.find((g) => g.id === groupId);
        if (!group) throw new Error('Guruh topilmadi');
        const teacher = db.users.find((u) => u.id === group.teacherId);

        const roomConflict = db.timetable.find((t) => t.day === day && timeOverlap(t.time, time) && t.room.toLowerCase() === room.toLowerCase());
        if (roomConflict) {
          throw new Error(`Xona band! ${day} ${time} da ${room} "${roomConflict.groupName}" guruhiga ajratilgan.`);
        }

        if (teacher) {
          const teacherConflict = db.timetable.find(
            (t) => t.day === day && timeOverlap(t.time, time) && t.teacherId === teacher.id
          );
          if (teacherConflict) {
            throw new Error(`O'qituvchi band! ${teacher.name} ${day} ${time} da "${teacherConflict.groupName}" guruhida dars o'tadi.`);
          }
        }

        const slot = {
          id: makeId('tt'),
          day,
          time,
          room,
          groupId: group.id,
          groupName: group.name,
          teacherId: teacher ? teacher.id : '',
          teacherName: teacher ? teacher.name : 'Belgilanmagan'
        };
        db.timetable.push(slot);
        return { slot };
      }

      if (method === 'DELETE' && /^\/api\/timetable\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        db.timetable = db.timetable.filter((t) => t.id !== id);
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/tests') {
        const test = {
          id: makeId('tst'),
          title: String(body.title || '').trim(),
          groupId: body.groupId,
          teacherId: body.teacherId,
          difficulty: body.difficulty || 'Intermediate',
          durationMinutes: Number(body.durationMinutes || 15),
          passingScorePercent: Number(body.passingScorePercent || 80),
          questions: (body.questions || []).map((q) => ({
            topic: String(q.topic || 'Umumiy').trim() || 'Umumiy',
            text: String(q.text || '').trim(),
            options: q.options || [],
            correctIndex: Number(q.correctIndex || 0),
            explanation: String(q.explanation || '').trim()
          })),
          results: []
        };
        db.tests.unshift(test);
        return { test };
      }

      if (method === 'DELETE' && /^\/api\/tests\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const test = db.tests.find((item) => item.id === id && !item.archived);
        if (!test) fail('Test topilmadi', 404);
        test.archived = true;
        return { ok: true };
      }

      if (method === 'POST' && /^\/api\/tests\/[^/]+\/submit$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const test = db.tests.find((t) => t.id === id);
        const student = db.users.find((u) => u.id === body.studentId && u.role === 'student' && !u.archived);
        if (!test || !student) throw new Error('Test yoki o\'quvchi topilmadi');

        let score = 0;
        const answers = test.questions.map((question, index) => {
          const answer = body.answers?.[index];
          return Number.isInteger(answer) && answer >= 0 && answer < question.options.length ? answer : -1;
        });
        test.questions.forEach((q, idx) => {
          if (answers[idx] === Number(q.correctIndex)) score++;
        });

        const total = test.questions.length || 1;
        const percentage = Math.round((score / total) * 100);
        const passThreshold = Number(test.passingScorePercent ?? 80);
        const passed = percentage >= passThreshold;
        const timeSpentSeconds = integer(body.timeSpentSeconds ?? 1, 1, test.durationMinutes * 60);
        const submissionId = String(body.submissionId || '');
        const previous = test.results.find((result) => result.studentId === student.id && result.submissionId === submissionId);
        if (previous && submissionId) return { result: previous, test };
        const resultId = makeId('res');

        const result = {
          id: resultId,
          submissionId,
          submittedAt: new Date().toISOString(),
          certNo: passed ? 'CERT-' + resultId.slice(4).toUpperCase() : '',
          studentId: student.id,
          studentName: student.name,
          score,
          total,
          percentage,
          timeSpentSeconds,
          violations: Number(body.violations || 0),
          date: todayISO(),
          answers
        };

        test.results.unshift(result);

        return { result, test };
      }

      if (method === 'POST' && cleanUrl === '/api/homeworks') {
        const hw = {
          id: makeId('hw'),
          title: String(body.title || '').trim(),
          groupId: body.groupId,
          teacherId: body.teacherId,
          description: String(body.description || '').trim(),
          deadline: body.deadline || futureDateISO(3),
          maxScore: Number(body.maxScore || 100),
          createdAt: todayISO(),
          submissions: []
        };
        if (!hw.title) throw new Error('Vazifa sarlavhasini kiriting');
        db.homeworks.unshift(hw);
        return { homework: hw };
      }

      if (method === 'DELETE' && /^\/api\/homeworks\/[^/]+$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        db.homeworks = db.homeworks.filter((h) => h.id !== id);
        return { ok: true };
      }

      if (method === 'POST' && /^\/api\/homeworks\/[^/]+\/submit$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const hw = db.homeworks.find((h) => h.id === id);
        const student = db.users.find((u) => u.id === body.studentId && u.role === 'student' && !u.archived);
        if (!hw || !student) throw new Error("Vazifa yoki o'quvchi topilmadi");
        const answerText = String(body.answerText || '').trim();
        const linkUrl = safeLink(body.linkUrl);
        if (!answerText && !linkUrl) throw new Error('Javob matni yoki havola kiriting!');

        const existingIdx = hw.submissions.findIndex((s) => s.studentId === student.id);
        const submission = {
          studentId: student.id,
          studentName: student.name,
          answerText,
          linkUrl,
          submittedAt: `${todayISO()} ${nowHHMM()}`,
          score: null,
          feedback: ''
        };
        if (existingIdx >= 0) hw.submissions[existingIdx] = submission;
        else hw.submissions.unshift(submission);

        return { submission };
      }

      if (method === 'PATCH' && /^\/api\/homeworks\/[^/]+\/grade$/.test(cleanUrl)) {
        const id = cleanUrl.split('/')[3];
        const hw = db.homeworks.find((h) => h.id === id);
        if (!hw) throw new Error('Vazifa topilmadi');
        const sub = hw.submissions.find((s) => s.studentId === body.studentId);
        if (!sub) throw new Error("O'quvchi javobi topilmadi");
        const maxS = Number(hw.maxScore || 100);
        const numScore = Math.max(0, Math.min(maxS, Number(body.score)));
        if (Number.isNaN(numScore)) throw new Error("Ball noto'g'ri kiritildi");
        sub.score = numScore;
        sub.feedback = String(body.feedback || '').trim();
        sub.gradedAt = `${todayISO()} ${nowHHMM()}`;
        return { submission: sub };
      }

      if (method === 'POST' && cleanUrl === '/api/flashcards/status') {
        const { studentId, cardKey, status } = body;
        if (!/^[a-zA-Z0-9_:\-.]{1,180}$/.test(cardKey) || ['__proto__', 'prototype', 'constructor'].includes(cardKey)) fail('Kartochka noto‘g‘ri');
        if (!db.flashcardProgress[studentId]) db.flashcardProgress[studentId] = {};
        db.flashcardProgress[studentId][cardKey] = {
          status,
          updatedAt: `${todayISO()} ${nowHHMM()}`
        };
        return { ok: true };
      }

      if (method === 'POST' && cleanUrl === '/api/flashcards/custom') {
        const card = {
          id: makeId('cf'),
          studentId: body.studentId,
          topic: String(body.topic || "Shaxsiy lug'at").trim() || "Shaxsiy lug'at",
          front: String(body.front || '').trim(),
          back: String(body.back || '').trim(),
          explanation: String(body.explanation || '').trim()
        };
        if (!card.front || !card.back) throw new Error("Old va orqa tomon matnini to'ldiring");
        db.customFlashcards.unshift(card);
        return { card };
      }

      return extraAction(db, actor, method, cleanUrl, pathId, body);
    }


  return {
    createSeedDatabase, normalizeDb, emptyDb, mutate, scopeState, allowedGroupIds, verifyDocument,
    accountingMonth, todayISO, futureDateISO, nowHHMM, makeId, getFinance, payrollFor, monthlyTotals,
    parseBulkCsvRows, csvCell, fail, required, safeLink, phoneKey, safeUser, timeOverlap,
    registrationDetails, loginAccount, addAuthRequest, resolveAuthRequest
  };
});
