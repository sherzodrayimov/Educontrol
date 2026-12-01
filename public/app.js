const state = {
  user: JSON.parse(localStorage.getItem('educontrol_user') || 'null'),
  activeTab: '',
  data: null,
  activeSessionId: null,
  qrPollTimer: null,
  qrTickTimer: null,
  qrData: null,
  scannerInstance: null,
  scannerRunning: false,
  selectedReceipt: null,
  activeTestModal: null
};

const ROLE_MENUS = {
  admin: [
    { id: 'dashboard', label: 'Boshqaruv Paneli', icon: '📊' },
    { id: 'leads', label: 'Lidlar (CRM Voronka)', icon: '🎯' },
    { id: 'students', label: 'O\'quvchilar va Cheklar', icon: '🎓' },
    { id: 'attendance', label: 'QR Davomat Nazorati', icon: '📱' },
    { id: 'payroll', label: 'O\'qituvchilar Oyligi (KPI)', icon: '💼' },
    { id: 'finance', label: 'Xarajatlar va Sof Foyda', icon: '💰' },
    { id: 'timetable', label: 'Guruhlar Jadvali', icon: '🗓️' },
    { id: 'tests', label: 'Testlar Bazasi', icon: '📝' },
    { id: 'telegram', label: 'Telegram Bot', icon: '✈️' }
  ],
  teacher: [
    { id: 'teacher_home', label: 'Mening Guruhlarim', icon: '📚' },
    { id: 'attendance', label: 'Jonli QR Davomat', icon: '📲' },
    { id: 'tests', label: 'Test Tuzish va Natijalar', icon: '📝' },
    { id: 'payroll', label: 'Mening Oyligim (KPI)', icon: '💳' },
    { id: 'timetable', label: 'Dars Jadvalim', icon: '🗓️' }
  ],
  student: [
    { id: 'student_home', label: 'Mening Profilim & QR', icon: '🪪' },
    { id: 'student_scan', label: 'QR Davomat Skaneri', icon: '📷' },
    { id: 'student_tests', label: 'Online Testlar', icon: '✍️' },
    { id: 'timetable', label: 'Dars Jadvalim', icon: '🗓️' }
  ],
  parent: [
    { id: 'parent_home', label: 'Farzandim Nazorati', icon: '👨‍👩‍👧' },
    { id: 'parent_payments', label: 'To\'lovlar va Cheklar', icon: '🧾' },
    { id: 'timetable', label: 'Dars Jadvali', icon: '🗓️' }
  ]
};

const ROLE_LABELS = {
  admin: 'Administrator',
  teacher: 'O\'qituvchi',
  student: 'O\'quvchi',
  parent: 'Ota-ona'
};

function formatSom(num) {
  return Number(num || 0).toLocaleString('uz-UZ') + ' so\'m';
}

function showToast(msg, isError = false) {
  const existing = document.getElementById('edu-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.id = 'edu-toast';
  el.className = `fixed bottom-5 right-5 z-[10000] px-5 py-3.5 rounded-xl shadow-xl text-sm font-medium text-white transition-all ${
    isError ? 'bg-rose-600' : 'bg-indigo-600'
  }`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Server xatoligi');
  }
  return json;
}

async function loadState() {
  if (!state.user) {
    render();
    return;
  }
  try {
    state.data = await api('/api/state');
    if (!state.activeTab) {
      state.activeTab = ROLE_MENUS[state.user.role][0].id;
    }
    if (!state.activeSessionId && state.data.activeSessions.length > 0) {
      const own = state.data.activeSessions.find((s) => s.teacherId === state.user.id) || state.data.activeSessions[0];
      state.activeSessionId = own.sessionId;
    }
    render();
  } catch (err) {
    showToast(err.message, true);
  }
}

function stopQrTimers() {
  if (state.qrPollTimer) clearInterval(state.qrPollTimer);
  if (state.qrTickTimer) clearInterval(state.qrTickTimer);
  state.qrPollTimer = null;
  state.qrTickTimer = null;
}

async function stopScanner() {
  if (state.scannerInstance && state.scannerRunning) {
    try {
      await state.scannerInstance.stop();
      state.scannerInstance.clear();
    } catch (e) {}
  }
  state.scannerInstance = null;
  state.scannerRunning = false;
}

function logout() {
  stopQrTimers();
  stopScanner();
  localStorage.removeItem('educontrol_user');
  state.user = null;
  state.data = null;
  state.activeTab = '';
  state.activeSessionId = null;
  render();
}

async function handleLogin(role, username, password) {
  try {
    const { user } = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ role, username, password })
    });
    state.user = user;
    state.activeTab = ROLE_MENUS[user.role][0].id;
    localStorage.setItem('educontrol_user', JSON.stringify(user));
    await loadState();
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderLogin() {
  const root = document.getElementById('app');
  root.className = 'min-h-screen login-geometric-bg flex items-center justify-center p-4';
  root.innerHTML = `
    <div class="w-full max-w-md bg-white/95 backdrop-blur rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
      <div class="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-7 text-white text-center">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-2xl mb-3">◈</div>
        <h1 class="text-2xl font-extrabold tracking-wider">EDUCONTROL</h1>
        <p class="text-indigo-200 text-xs mt-1">O'quv markazi CRM, ERP va Jonli QR Davomat tizimi</p>
      </div>
      <form id="login-form" class="p-7 space-y-4">
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Tizimdagi rolingiz</label>
          <select id="login-role" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-600">
            <option value="admin">Administrator</option>
            <option value="teacher">O'qituvchi</option>
            <option value="student">O'quvchi</option>
            <option value="parent">Ota-ona</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Login</label>
          <input id="login-username" type="text" value="admin" required class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600" />
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Parol</label>
          <input id="login-password" type="password" value="123" required class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600" />
        </div>
        <button type="submit" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl shadow-md transition">
          Tizimga kirish
        </button>
        <div class="pt-3 border-t border-slate-100">
          <p class="text-[11px] text-slate-400 text-center mb-2">Tezkor demo kirish (parol: 123):</p>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" data-demo="admin:admin" class="demo-btn text-xs py-2 px-3 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 font-medium border border-slate-200">👑 Admin</button>
            <button type="button" data-demo="teacher:teacher" class="demo-btn text-xs py-2 px-3 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 font-medium border border-slate-200">👨‍🏫 O'qituvchi</button>
            <button type="button" data-demo="student:student" class="demo-btn text-xs py-2 px-3 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 font-medium border border-slate-200">🎓 O'quvchi</button>
            <button type="button" data-demo="parent:parent" class="demo-btn text-xs py-2 px-3 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 font-medium border border-slate-200">👨‍👩‍👧 Ota-ona</button>
          </div>
        </div>
      </form>
    </div>
  `;

  const roleSelect = document.getElementById('login-role');
  const userInput = document.getElementById('login-username');
  roleSelect.addEventListener('change', () => {
    userInput.value = roleSelect.value;
  });

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    handleLogin(roleSelect.value, userInput.value, document.getElementById('login-password').value);
  });

  document.querySelectorAll('.demo-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [r, u] = btn.dataset.demo.split(':');
      handleLogin(r, u, '123');
    });
  });
}

function render() {
  if (!state.user || !state.data) {
    renderLogin();
    return;
  }

  if (state.activeTab !== 'attendance') {
    stopQrTimers();
  }
  if (state.activeTab !== 'student_scan') {
    stopScanner();
  }

  const root = document.getElementById('app');
  root.className = 'min-h-screen geometric-bg flex flex-col md:flex-row';
  const menu = ROLE_MENUS[state.user.role] || [];

  root.innerHTML = `
    <aside class="w-full md:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0 shadow-xl">
      <div class="p-5 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-lg">◈</div>
          <div>
            <div class="font-extrabold tracking-wider text-base text-white">EDUCONTROL</div>
            <div class="text-[11px] text-indigo-300">${ROLE_LABELS[state.user.role]}</div>
          </div>
        </div>
      </div>
      <nav class="p-3 flex-1 space-y-1 overflow-y-auto">
        ${menu
          .map(
            (item) => `
          <button data-tab="${item.id}" class="nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
              state.activeTab === item.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }">
            <span>${item.icon}</span>
            <span>${item.label}</span>
          </button>`
          )
          .join('')}
      </nav>
      <div class="p-4 border-t border-slate-800 bg-slate-950/40">
        <div class="text-xs font-semibold text-white truncate">${state.user.name}</div>
        <div class="text-[11px] text-slate-400 mb-3">${ROLE_LABELS[state.user.role]}</div>
        <button id="logout-btn" class="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-rose-600 text-xs font-semibold text-slate-200 hover:text-white transition">
          Chiqish
        </button>
      </div>
    </aside>
    <main class="flex-1 p-4 md:p-8 overflow-y-auto">
      <div class="max-w-7xl mx-auto" id="main-content"></div>
    </main>
  `;

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      render();
    });
  });

  document.getElementById('logout-btn').addEventListener('click', logout);

  const main = document.getElementById('main-content');
  switch (state.activeTab) {
    case 'dashboard':
      renderAdminDashboard(main);
      break;
    case 'leads':
      renderLeads(main);
      break;
    case 'students':
      renderStudentsAndReceipts(main);
      break;
    case 'attendance':
      renderLiveQrAttendance(main);
      break;
    case 'payroll':
      renderPayroll(main);
      break;
    case 'finance':
      renderFinancePnL(main);
      break;
    case 'timetable':
      renderTimetable(main);
      break;
    case 'tests':
      renderTestsManager(main);
      break;
    case 'telegram':
      renderTelegramBot(main);
      break;
    case 'teacher_home':
      renderTeacherHome(main);
      break;
    case 'student_home':
      renderStudentHome(main);
      break;
    case 'student_scan':
      renderStudentScanner(main);
      break;
    case 'student_tests':
      renderStudentTests(main);
      break;
    case 'parent_home':
      renderParentHome(main);
      break;
    case 'parent_payments':
      renderParentPayments(main);
      break;
    default:
      renderAdminDashboard(main);
  }
}

function renderAdminDashboard(container) {
  const { users, leads, payments, expenses, attendanceRecords } = state.data;
  const students = users.filter((u) => u.role === 'student');
  const totalRevenue = payments.reduce((s, p) => s + p.amount, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Boshqaruv Paneli</h2>
      <p class="text-sm text-slate-500">EDUCONTROL markazining real vaqtdagi asosiy ko'rsatkichlari</p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Faol O'quvchilar</div>
        <div class="text-2xl font-extrabold text-slate-900 mt-1">${students.length} nafar</div>
        <div class="text-xs text-emerald-600 mt-1">To'lov qilganlar: ${students.filter((s) => s.paid).length}</div>
      </div>
      <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Faol Lidlar</div>
        <div class="text-2xl font-extrabold text-indigo-600 mt-1">${leads.length} ta</div>
        <div class="text-xs text-slate-500 mt-1">Guruhga qo'shilgan: ${leads.filter((l) => l.stage === 'enrolled').length}</div>
      </div>
      <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Umumiy Tushum</div>
        <div class="text-2xl font-extrabold text-emerald-600 mt-1">${formatSom(totalRevenue)}</div>
        <div class="text-xs text-slate-500 mt-1">Xarajatlar: ${formatSom(totalExpenses)}</div>
      </div>
      <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Sof Foyda (P&L)</div>
        <div class="text-2xl font-extrabold ${netProfit >= 0 ? 'text-slate-900' : 'text-rose-600'} mt-1">${formatSom(netProfit)}</div>
        <div class="text-xs text-indigo-600 mt-1">QR Davomatlar: ${attendanceRecords.length} ta</div>
      </div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h3 class="font-bold text-slate-900 mb-4">So'nggi QR Davomat Qaydlari</h3>
        <div class="space-y-2.5">
          ${attendanceRecords
            .slice(0, 6)
            .map(
              (a) => `
            <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <div class="font-semibold text-sm text-slate-800">${a.studentName}</div>
                <div class="text-xs text-slate-500">${a.groupName} • ${a.date} ${a.time}${a.reason ? ` • Izoh: ${a.reason}` : ''}</div>
              </div>
              <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${
                a.status === 'Keldi'
                  ? 'bg-emerald-100 text-emerald-700'
                  : a.status === 'Kechikdi'
                  ? 'bg-amber-100 text-amber-700'
                  : a.status === 'Sababli'
                  ? 'bg-sky-100 text-sky-700'
                  : 'bg-rose-100 text-rose-700'
              }">${a.status}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h3 class="font-bold text-slate-900 mb-4">So'nggi To'lovlar</h3>
        <div class="space-y-2.5">
          ${payments
            .slice(0, 6)
            .map(
              (p) => `
            <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <div class="font-semibold text-sm text-slate-800">${p.studentName}</div>
                <div class="text-xs text-slate-500">${p.receiptNo} • ${p.method} • ${p.date}</div>
              </div>
              <span class="font-bold text-sm text-indigo-600">${formatSom(p.amount)}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderLeads(container) {
  const stages = [
    { key: 'new', title: 'Yangi murojaat', color: 'border-sky-500' },
    { key: 'trial_booked', title: 'Sinov darsiga yozildi', color: 'border-amber-500' },
    { key: 'attended', title: 'Keldi', color: 'border-indigo-500' },
    { key: 'enrolled', title: 'Guruhga qo\'shildi', color: 'border-emerald-500' }
  ];

  container.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Lidlar (CRM Voronka)</h2>
        <p class="text-sm text-slate-500">Yangi murojaatdan guruhga qo'shilishgacha bosqichma-bosqich nazorat</p>
      </div>
      <form id="add-lead-form" class="flex flex-wrap gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
        <input id="lead-name" placeholder="Ism familiya" required class="px-3 py-1.5 text-sm border border-slate-200 rounded-lg" />
        <input id="lead-phone" placeholder="+998 90 ..." required class="px-3 py-1.5 text-sm border border-slate-200 rounded-lg" />
        <input id="lead-course" placeholder="Kurs nomi" required class="px-3 py-1.5 text-sm border border-slate-200 rounded-lg" />
        <button type="submit" class="px-4 py-1.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">+ Lid qo'shish</button>
      </form>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      ${stages
        .map((st) => {
          const items = state.data.leads.filter((l) => l.stage === st.key);
          return `
          <div class="bg-white/90 rounded-2xl border-t-4 ${st.color} border-x border-b border-slate-200 p-4 shadow-sm">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-bold text-sm text-slate-800">${st.title}</h3>
              <span class="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-100 text-slate-700">${items.length}</span>
            </div>
            <div class="space-y-3">
              ${items
                .map(
                  (lead) => `
                <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div class="font-bold text-sm text-slate-900">${lead.name}</div>
                  <div class="text-xs text-slate-500">${lead.phone} • <span class="text-indigo-600 font-medium">${lead.course}</span></div>
                  <div class="flex items-center gap-1.5 pt-1">
                    <select data-lead-id="${lead.id}" class="lead-stage-select flex-1 text-xs border border-slate-300 rounded-lg px-2 py-1 bg-white">
                      ${stages.map((opt) => `<option value="${opt.key}" ${opt.key === lead.stage ? 'selected' : ''}>${opt.title}</option>`).join('')}
                    </select>
                    ${
                      lead.stage !== 'enrolled'
                        ? `<button data-convert-id="${lead.id}" class="convert-lead-btn px-2.5 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700">Guruhga</button>`
                        : ''
                    }
                  </div>
                </div>`
                )
                .join('')}
            </div>
          </div>`;
        })
        .join('')}
    </div>
  `;

  document.getElementById('add-lead-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('lead-name').value,
          phone: document.getElementById('lead-phone').value,
          course: document.getElementById('lead-course').value
        })
      });
      showToast('Yangi lid qo\'shildi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.querySelectorAll('.lead-stage-select').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await api(`/api/leads/${sel.dataset.leadId}/stage`, {
          method: 'PATCH',
          body: JSON.stringify({ stage: sel.value })
        });
        showToast('Bosqich yangilandi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('.convert-lead-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/leads/${btn.dataset.convertId}/convert`, {
          method: 'POST',
          body: JSON.stringify({ groupId: state.data.groups[0]?.id })
        });
        showToast('Lid o\'quvchilar ro\'yxatiga o\'tkazildi!');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

function renderStudentsAndReceipts(container) {
  const students = state.data.users.filter((u) => u.role === 'student');
  const groups = state.data.groups;

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">O'quvchilar, To'lovlar va QR Ruxsatnomalar</h2>
      <p class="text-sm text-slate-500">To'lov qabul qilish va chop etishga tayyor PDF/Chek generatsiyasi</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      <form id="add-student-form" class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-slate-900">Yangi O'quvchi Qo'shish</h3>
        <input id="st-name" placeholder="F.I.Sh" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <input id="st-phone" placeholder="Telefon (+998...)" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <select id="st-group" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
          ${groups.map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}
        </select>
        <button type="submit" class="w-full py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700">Saqlash</button>
      </form>
      <form id="add-payment-form" class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 lg:col-span-2">
        <h3 class="font-bold text-slate-900">To'lov Qabul Qilish va Chek Chiqarish</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select id="pay-student" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
            ${students.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
          <input id="pay-amount" type="number" value="650000" required class="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
          <select id="pay-method" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
            <option value="Payme">Payme</option>
            <option value="Click">Click</option>
            <option value="Naqd">Naqd</option>
            <option value="Karta">Uzcard / Humo</option>
          </select>
        </div>
        <button type="submit" class="px-5 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700">To'lovni tasdiqlash va Chek ochish</button>
      </form>
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Chek №</th>
            <th class="p-4">O'quvchi</th>
            <th class="p-4">Guruh</th>
            <th class="p-4">Summa</th>
            <th class="p-4">Usul</th>
            <th class="p-4">Amal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.data.payments
            .map(
              (p) => `
            <tr>
              <td class="p-4 font-mono text-xs font-bold text-indigo-600">${p.receiptNo}</td>
              <td class="p-4 font-semibold">${p.studentName}</td>
              <td class="p-4 text-slate-500">${p.groupName}</td>
              <td class="p-4 font-bold text-emerald-600">${formatSom(p.amount)}</td>
              <td class="p-4">${p.method}</td>
              <td class="p-4">
                <button data-receipt-id="${p.id}" class="open-receipt-btn px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600">
                  Chek / QR Ruxsatnoma
                </button>
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('add-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/students', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('st-name').value,
          phone: document.getElementById('st-phone').value,
          groupId: document.getElementById('st-group').value
        })
      });
      showToast('O\'quvchi qo\'shildi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('add-payment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const { payment } = await api('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          studentId: document.getElementById('pay-student').value,
          amount: document.getElementById('pay-amount').value,
          method: document.getElementById('pay-method').value
        })
      });
      showToast('To\'lov qabul qilindi');
      await loadState();
      openReceiptModal(payment);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.querySelectorAll('.open-receipt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const payment = state.data.payments.find((p) => p.id === btn.dataset.receiptId);
      if (payment) openReceiptModal(payment);
    });
  });
}

function openReceiptModal(payment) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div id="printable-receipt" class="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center space-y-4">
          <div class="text-xl font-extrabold tracking-widest text-indigo-900">EDUCONTROL</div>
          <div class="text-xs text-slate-500">Rasmiy To'lov Kvitansiyasi va Ruxsatnoma</div>
          <div class="border-y border-slate-200 py-3 text-left text-sm space-y-1.5">
            <div class="flex justify-between"><span class="text-slate-500">Chek raqami:</span><span class="font-mono font-bold">${payment.receiptNo}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">O'quvchi:</span><span class="font-bold">${payment.studentName}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">Guruh:</span><span>${payment.groupName}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">To'lov usuli:</span><span>${payment.method}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">Sana:</span><span>${payment.date}</span></div>
            <div class="flex justify-between text-base pt-2 border-t border-slate-100"><span class="font-semibold">Summa:</span><span class="font-extrabold text-emerald-600">${formatSom(payment.amount)}</span></div>
          </div>
          <div class="flex justify-center py-2">
            <div id="receipt-qr-box"></div>
          </div>
          <div class="text-[11px] text-slate-400">Ushbu QR ruxsatnoma EDUCONTROL tizimida tasdiqlangan</div>
        </div>
        <div class="flex gap-3 mt-5">
          <button id="print-receipt-btn" class="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700">Chop etish / PDF</button>
          <button id="close-receipt-btn" class="px-4 py-2.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Yopish</button>
        </div>
      </div>
    </div>
  `;
  new QRCode(document.getElementById('receipt-qr-box'), {
    text: JSON.stringify({ receipt: payment.receiptNo, student: payment.studentName, amount: payment.amount }),
    width: 128,
    height: 128
  });
  document.getElementById('print-receipt-btn').addEventListener('click', () => window.print());
  document.getElementById('close-receipt-btn').addEventListener('click', () => (modalRoot.innerHTML = ''));
}

function renderLiveQrAttendance(container) {
  const groups =
    state.user.role === 'teacher'
      ? state.data.groups.filter((g) => g.teacherId === state.user.id)
      : state.data.groups;

  const selectedGroupId = state.selectedAttendanceGroupId && groups.some((g) => g.id === state.selectedAttendanceGroupId)
    ? state.selectedAttendanceGroupId
    : groups[0]?.id || '';
  state.selectedAttendanceGroupId = selectedGroupId;

  const todayStr = new Date().toISOString().slice(0, 10);
  const groupStudents = state.data.users.filter((u) => u.role === 'student' && u.groupId === selectedGroupId);

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Jonli QR va Qo'lda Davomat</h2>
      <p class="text-sm text-slate-500">Dinamik QR kod orqali yoki o'qituvchi tomonidan qo'lda (Keldi, Kelmadi, Kechikdi, Sababli) davomat belgilash</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
        <div class="flex flex-wrap items-end gap-3">
          <div class="flex-1 min-w-[200px]">
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Dars guruhini tanlang</label>
            <select id="qr-group-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium">
              ${groups.map((g) => `<option value="${g.id}" ${g.id === selectedGroupId ? 'selected' : ''}>${g.name} (${g.time})</option>`).join('')}
            </select>
          </div>
          <button id="start-qr-session-btn" class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
            ▶ QR Davomatni yoqish
          </button>
          ${
            state.activeSessionId
              ? `<button id="stop-qr-session-btn" class="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl">■ To'xtatish</button>`
              : ''
          }
        </div>
        <div id="live-qr-stage" class="border-2 border-dashed border-indigo-200 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[320px] bg-indigo-50/30">
          ${
            state.activeSessionId
              ? `<div class="text-sm font-semibold text-indigo-700 mb-3" id="qr-session-title">QR yuklanmoqda...</div>
                 <div id="dynamic-qr-canvas" class="p-4 bg-white rounded-2xl shadow-md border border-slate-200"></div>
                 <div class="w-full max-w-xs mt-4">
                   <div class="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                     <span>Keyingi yangilanish:</span>
                     <span id="qr-countdown-text" class="text-indigo-600">10s</span>
                   </div>
                   <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                     <div id="qr-countdown-bar" class="h-full bg-indigo-600 transition-all duration-200" style="width: 100%"></div>
                   </div>
                 </div>
                 <div class="mt-3 text-center">
                   <div class="text-[11px] text-slate-400">Dinamik token kodi:</div>
                   <div id="qr-display-code" class="font-mono text-xs font-bold text-slate-700 select-all"></div>
                 </div>`
              : `<div class="text-center text-slate-400 space-y-2">
                   <div class="text-4xl">📲</div>
                   <div class="text-sm font-medium text-slate-600">QR davomat hali yoqilmagan</div>
                   <div class="text-xs">Guruhni tanlang va "QR Davomatni yoqish" tugmasini bosing yoki quyida qo'lda belgilang</div>
                 </div>`
          }
        </div>
      </div>
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-slate-900">Real Vaqtda Skaner Qilgan O'quvchilar</h3>
          <span id="live-attendee-count" class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">0 nafar</span>
        </div>
        <div id="live-attendees-list" class="flex-1 space-y-2.5 overflow-y-auto max-h-[360px]">
          <div class="text-sm text-slate-400 text-center py-10">Skaner qilgan o'quvchilar shu yerda avtomatik ko'rinadi...</div>
        </div>
      </div>
    </div>

    <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 class="text-lg font-bold text-slate-900">Qo'lda Davomat Belgilash (${todayStr})</h3>
          <p class="text-xs text-slate-500">Har bir o'quvchi uchun holatni tanlang. "Sababli" tanlanganda izoh kiritish so'raladi.</p>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">${groupStudents.length} nafar o'quvchi</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="p-3.5">O'quvchi</th>
              <th class="p-3.5">Telefon</th>
              <th class="p-3.5">Bugungi Holat</th>
              <th class="p-3.5">Izoh</th>
              <th class="p-3.5 text-right">Tezkor Belgilash</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${
              groupStudents.length > 0
                ? groupStudents
                    .map((st) => {
                      const todayRec = state.data.attendanceRecords.find(
                        (r) => r.date === todayStr && r.groupId === selectedGroupId && r.studentId === st.id
                      );
                      const statusBadge = todayRec
                        ? todayRec.status === 'Keldi'
                          ? 'bg-emerald-100 text-emerald-700'
                          : todayRec.status === 'Kechikdi'
                          ? 'bg-amber-100 text-amber-700'
                          : todayRec.status === 'Sababli'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-500';
                      return `
                      <tr>
                        <td class="p-3.5 font-semibold text-slate-900">${st.name}</td>
                        <td class="p-3.5 text-xs text-slate-500">${st.phone || '-'}</td>
                        <td class="p-3.5">
                          <span class="px-2.5 py-1 rounded-full text-xs font-bold ${statusBadge}">
                            ${todayRec ? `${todayRec.status} (${todayRec.time})` : 'Belgilanmagan'}
                          </span>
                        </td>
                        <td class="p-3.5 text-xs text-slate-600 max-w-[220px]">${todayRec?.reason ? todayRec.reason : '-'}</td>
                        <td class="p-3.5">
                          <div class="flex flex-wrap justify-end gap-1.5">
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Keldi" class="manual-att-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition">Keldi</button>
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Kechikdi" class="manual-att-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition">Kechikdi</button>
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Kelmadi" class="manual-att-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition">Kelmadi</button>
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Sababli" class="manual-att-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition">Sababli</button>
                          </div>
                        </td>
                      </tr>`;
                    })
                    .join('')
                : `<tr><td colspan="5" class="p-6 text-center text-xs text-slate-400">Ushbu guruhda o'quvchilar mavjud emas</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `;

  const groupSelectEl = document.getElementById('qr-group-select');
  groupSelectEl.addEventListener('change', () => {
    state.selectedAttendanceGroupId = groupSelectEl.value;
    render();
  });

  document.getElementById('start-qr-session-btn').addEventListener('click', async () => {
    const groupId = groupSelectEl.value;
    try {
      const res = await api('/api/attendance/session/start', {
        method: 'POST',
        body: JSON.stringify({ groupId, teacherId: state.user.id })
      });
      state.activeSessionId = res.sessionId;
      showToast('Jonli QR davomat ishga tushdi!');
      render();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  const stopBtn = document.getElementById('stop-qr-session-btn');
  if (stopBtn) {
    stopBtn.addEventListener('click', async () => {
      await api('/api/attendance/session/stop', {
        method: 'POST',
        body: JSON.stringify({ sessionId: state.activeSessionId })
      });
      stopQrTimers();
      state.activeSessionId = null;
      showToast('Davomat sessiyasi yakunlandi');
      await loadState();
    });
  }

  document.querySelectorAll('.manual-att-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const studentId = btn.dataset.stId;
      const studentName = btn.dataset.stName;
      const status = btn.dataset.status;

      if (status === 'Sababli') {
        openSababliReasonModal(selectedGroupId, studentId, studentName);
        return;
      }

      try {
        await api('/api/attendance/manual', {
          method: 'POST',
          body: JSON.stringify({
            groupId: selectedGroupId,
            studentId,
            status,
            reason: ''
          })
        });
        showToast(`${studentName}: "${status}" deb belgilandi`);
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  if (state.activeSessionId) {
    startQrPolling(state.activeSessionId);
  }
}

function openSababliReasonModal(groupId, studentId, studentName) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <h3 class="text-lg font-bold text-slate-900">Sababli Izoh Kiritish</h3>
          <button id="close-sababli-modal" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-600">✕</button>
        </div>
        <form id="sababli-form" class="space-y-4">
          <div class="text-sm text-slate-600">
            O'quvchi: <span class="font-bold text-slate-900">${studentName}</span>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Darsga kelmaslik sababi *</label>
            <textarea id="sababli-reason-input" rows="3" required placeholder="Masalan: Shifokor ko'rigida, oilaviy tadbir yoki ota-onasi ogohlantirdi..." class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-600"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancel-sababli-btn" class="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl shadow">Sababli deb saqlash</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('close-sababli-modal').addEventListener('click', () => (modalRoot.innerHTML = ''));
  document.getElementById('cancel-sababli-btn').addEventListener('click', () => (modalRoot.innerHTML = ''));
  document.getElementById('sababli-reason-input').focus();

  document.getElementById('sababli-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const reason = document.getElementById('sababli-reason-input').value.trim();
    if (!reason) {
      showToast('Sababli izoh kiritish majburiy!', true);
      return;
    }
    try {
      await api('/api/attendance/manual', {
        method: 'POST',
        body: JSON.stringify({
          groupId,
          studentId,
          status: 'Sababli',
          reason
        })
      });
      modalRoot.innerHTML = '';
      showToast(`${studentName}: "Sababli" deb saqlandi`);
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function startQrPolling(sessionId) {
  stopQrTimers();
  let lastWindow = null;
  let expiresAt = Date.now() + 10000;

  async function fetchQr() {
    try {
      const data = await api(`/api/attendance/session/${sessionId}/qr`);
      state.qrData = data;
      expiresAt = Date.now() + data.expiresInMs;

      const titleEl = document.getElementById('qr-session-title');
      const codeEl = document.getElementById('qr-display-code');
      const countEl = document.getElementById('live-attendee-count');
      const listEl = document.getElementById('live-attendees-list');

      if (!titleEl) return;
      titleEl.textContent = `${data.groupName} — Jonli QR Kod`;
      codeEl.textContent = data.displayCode;
      countEl.textContent = `${data.attendees.length} nafar`;

      if (data.attendees.length > 0) {
        listEl.innerHTML = data.attendees
          .map(
            (a) => `
          <div class="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div>
              <div class="font-bold text-sm text-slate-900">${a.studentName}</div>
              <div class="text-xs text-slate-500">Skaner vaqti: ${a.time}</div>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white">✓ ${a.status}</span>
          </div>`
          )
          .join('');
      }

      if (lastWindow !== data.windowIndex) {
        lastWindow = data.windowIndex;
        const canvasBox = document.getElementById('dynamic-qr-canvas');
        if (canvasBox) {
          canvasBox.innerHTML = '';
          new QRCode(canvasBox, {
            text: data.payload,
            width: 220,
            height: 220,
            colorDark: '#0f172a',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
          });
        }
      }
    } catch (err) {
      stopQrTimers();
      state.activeSessionId = null;
    }
  }

  fetchQr();
  state.qrPollTimer = setInterval(fetchQr, 2000);
  state.qrTickTimer = setInterval(() => {
    const rem = Math.max(0, expiresAt - Date.now());
    const sec = Math.ceil(rem / 1000);
    const pct = Math.min(100, Math.round((rem / 10000) * 100));
    const textEl = document.getElementById('qr-countdown-text');
    const barEl = document.getElementById('qr-countdown-bar');
    if (textEl) textEl.textContent = `${sec} soniya`;
    if (barEl) barEl.style.width = `${pct}%`;
  }, 200);
}

function renderStudentScanner(container) {
  const activeSessions = state.data.activeSessions || [];

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">QR Davomat Skaneri</h2>
      <p class="text-sm text-slate-500">O'qituvchi ekranidagi real vaqtda o'zgaruvchi QR kodni kamera orqali skanerlang</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-slate-900">Kamera Orqali Skanerlash</h3>
          <button id="toggle-camera-btn" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl">
            📷 Kamerani yoqish
          </button>
        </div>
        <div id="qr-reader" class="w-full min-h-[260px] rounded-xl bg-slate-900/5 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
          <span class="text-xs text-slate-400">Kamerani yoqish tugmasini bosing</span>
        </div>
      </div>
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 class="font-bold text-slate-900">Faol Dars Sessiyalari va Tezkor Tekshiruv</h3>
        <p class="text-xs text-slate-500">Agar kompyuterda kamerasiz sinovdan o'tkazayotgan bo'lsangiz, faol sessiyani to'g'ridan-to'g'ri skaner qilishingiz mumkin:</p>
        ${
          activeSessions.length > 0
            ? `<div class="space-y-2.5">
                ${activeSessions
                  .map(
                    (s) => `
                  <div class="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between gap-3">
                    <div>
                      <div class="font-bold text-sm text-indigo-950">${s.groupName}</div>
                      <div class="text-xs text-indigo-700">O'qituvchi: ${s.teacherName}</div>
                    </div>
                    <button data-session-id="${s.sessionId}" class="instant-scan-btn px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow">
                      ✓ Jonli QR ni Skanerlash
                    </button>
                  </div>`
                  )
                  .join('')}
              </div>`
            : `<div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Hozirda birorta ham o'qituvchi jonli QR davomatni yoqmagan. O'qituvchi profilidan "Davomatni yoqish" tugmasini bosing.
              </div>`
        }
        <div class="pt-3 border-t border-slate-100">
          <label class="block text-xs font-semibold text-slate-500 mb-1">Yoki QR kod ma'lumotini kiriting:</label>
          <div class="flex gap-2">
            <input id="manual-qr-payload" placeholder='{"app":"EDUCONTROL",...}' class="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl" />
            <button id="manual-qr-submit" class="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl">Tasdiqlash</button>
          </div>
        </div>
      </div>
    </div>
  `;

  async function submitScannedPayload(payloadText) {
    try {
      const res = await api('/api/attendance/scan', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.user.id,
          qrPayload: payloadText
        })
      });
      showToast(res.message);
      await stopScanner();
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  document.getElementById('toggle-camera-btn').addEventListener('click', async () => {
    if (state.scannerRunning) {
      await stopScanner();
      render();
      return;
    }
    const readerEl = document.getElementById('qr-reader');
    readerEl.innerHTML = '';
    try {
      const html5Qr = new Html5Qrcode('qr-reader');
      state.scannerInstance = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          submitScannedPayload(decodedText);
        }
      );
      state.scannerRunning = true;
      document.getElementById('toggle-camera-btn').textContent = '■ Kamerani o\'chirish';
    } catch (err) {
      showToast('Kameraga ruxsat berilmadi yoki kamera topilmadi', true);
    }
  });

  document.querySelectorAll('.instant-scan-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const liveQr = await api(`/api/attendance/session/${btn.dataset.sessionId}/qr`);
        await submitScannedPayload(liveQr.payload);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.getElementById('manual-qr-submit').addEventListener('click', () => {
    const val = document.getElementById('manual-qr-payload').value.trim();
    if (val) submitScannedPayload(val);
  });
}

function renderPayroll(container) {
  const teachers =
    state.user.role === 'teacher'
      ? state.data.users.filter((u) => u.id === state.user.id)
      : state.data.users.filter((u) => u.role === 'teacher');

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">O'qituvchilar Oyligi (KPI va Foiz Hisob-Kitobi)</h2>
      <p class="text-sm text-slate-500">Guruh tushumidan foiz ulushi, o'tilgan darslar soni va bonuslar bo'yicha avtomatik maosh</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      ${teachers
        .map((t) => {
          const teacherGroups = state.data.groups.filter((g) => g.teacherId === t.id);
          const groupIds = teacherGroups.map((g) => g.id);
          const groupStudents = state.data.users.filter((u) => u.role === 'student' && groupIds.includes(u.groupId));
          const collectedRevenue = groupStudents.reduce((sum, st) => sum + (st.balance || 0), 0);
          const shareAmount = Math.round((collectedRevenue * (t.sharePercent || 40)) / 100);
          const lessonPay = (t.lessonsCount || 0) * 35000;
          const totalSalary = shareAmount + lessonPay + (t.bonus || 0);

          return `
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-lg font-bold text-slate-900">${t.name}</h3>
                <div class="text-xs text-indigo-600 font-semibold">${t.subject || 'Fan o\'qituvchisi'} • Guruhlar: ${teacherGroups.length} ta</div>
              </div>
              <div class="text-right">
                <div class="text-xs text-slate-400">Jami Oylik Maosh</div>
                <div class="text-xl font-extrabold text-emerald-600">${formatSom(totalSalary)}</div>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-3.5 rounded-xl">
              <div>
                <div class="text-slate-400">Guruh tushumi</div>
                <div class="font-bold text-slate-800 mt-0.5">${formatSom(collectedRevenue)}</div>
              </div>
              <div>
                <div class="text-slate-400">Foiz ulushi (${t.sharePercent || 40}%)</div>
                <div class="font-bold text-indigo-600 mt-0.5">${formatSom(shareAmount)}</div>
              </div>
              <div>
                <div class="text-slate-400">Darslar + Bonus</div>
                <div class="font-bold text-slate-800 mt-0.5">${formatSom(lessonPay + (t.bonus || 0))}</div>
              </div>
            </div>
            ${
              state.user.role === 'admin'
                ? `<form data-teacher-id="${t.id}" class="kpi-form grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    <div>
                      <label class="block text-[11px] text-slate-500">Foiz (%)</label>
                      <input name="sharePercent" type="number" value="${t.sharePercent || 40}" class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label class="block text-[11px] text-slate-500">Darslar soni</label>
                      <input name="lessonsCount" type="number" value="${t.lessonsCount || 20}" class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label class="block text-[11px] text-slate-500">Bonus (so'm)</label>
                      <input name="bonus" type="number" value="${t.bonus || 0}" class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <button type="submit" class="col-span-3 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl transition">KPI parametrlarini yangilash</button>
                  </form>`
                : ''
            }
          </div>`;
        })
        .join('')}
    </div>
  `;

  document.querySelectorAll('.kpi-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      try {
        await api(`/api/teachers/${form.dataset.teacherId}/kpi`, {
          method: 'PATCH',
          body: JSON.stringify({
            sharePercent: fd.get('sharePercent'),
            lessonsCount: fd.get('lessonsCount'),
            bonus: fd.get('bonus')
          })
        });
        showToast('KPI hisob-kitobi yangilandi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

function renderFinancePnL(container) {
  const totalRevenue = state.data.payments.reduce((s, p) => s + p.amount, 0);
  const totalExpenses = state.data.expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Markaz Xarajatlari va Sof Foyda (P&L)</h2>
      <p class="text-sm text-slate-500">Tushumdan ijara, soliq, reklama va kommunal xarajatlarni ayirgan holda sof foyda tahlili</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
        <h3 class="font-bold text-slate-900 mb-4">Moliyaviy Ko'rsatkichlar Grafigi</h3>
        <canvas id="pnl-chart" height="130"></canvas>
      </div>
      <form id="add-expense-form" class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-slate-900">Xarajat Qo'shish</h3>
        <select id="exp-category" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
          <option value="Ijara">Ijara</option>
          <option value="Reklama">Reklama</option>
          <option value="Soliq">Soliq</option>
          <option value="Kommunal">Kommunal</option>
          <option value="Boshqa">Boshqa</option>
        </select>
        <input id="exp-title" placeholder="Izoh (masalan: Ofis ijarasi)" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <input id="exp-amount" type="number" placeholder="Summa (so'm)" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <button type="submit" class="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl">Xarajatni kiritish</button>
        <div class="pt-2 border-t border-slate-100 text-xs flex justify-between">
          <span class="text-slate-500">Sof foyda:</span>
          <span class="font-extrabold ${netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatSom(netProfit)}</span>
        </div>
      </form>
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Kategoriya</th>
            <th class="p-4">Xarajat nomi</th>
            <th class="p-4">Sana</th>
            <th class="p-4">Summa</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.data.expenses
            .map(
              (e) => `
            <tr>
              <td class="p-4"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold">${e.category}</span></td>
              <td class="p-4 font-medium">${e.title}</td>
              <td class="p-4 text-slate-500">${e.date}</td>
              <td class="p-4 font-bold text-rose-600">-${formatSom(e.amount)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  const ctx = document.getElementById('pnl-chart').getContext('2d');
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Umumiy Tushum', 'Jami Xarajatlar', 'Sof Foyda'],
      datasets: [
        {
          label: 'So\'m',
          data: [totalRevenue, totalExpenses, netProfit],
          backgroundColor: ['#10b981', '#f43f5e', '#4f46e5'],
          borderRadius: 10
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } }
    }
  });

  document.getElementById('add-expense-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/expenses', {
        method: 'POST',
        body: JSON.stringify({
          category: document.getElementById('exp-category').value,
          title: document.getElementById('exp-title').value,
          amount: document.getElementById('exp-amount').value
        })
      });
      showToast('Xarajat saqlandi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function renderTimetable(container) {
  const days = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  const rooms = ['1-xona', '2-xona', '3-xona', '4-xona'];

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Guruhlar Jadvali va Xonalar Bandligi</h2>
      <p class="text-sm text-slate-500">Xonalar va dars soatlari kesishib qolmasligini nazorat qiluvchi vizual jadval</p>
    </div>
    ${
      state.user.role === 'admin'
        ? `<form id="add-timetable-form" class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 grid grid-cols-1 sm:grid-cols-5 gap-3">
            <select id="tt-day" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
              ${days.map((d) => `<option value="${d}">${d}</option>`).join('')}
            </select>
            <select id="tt-time" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
              <option value="09:00 - 11:00">09:00 - 11:00</option>
              <option value="14:00 - 16:00">14:00 - 16:00</option>
              <option value="16:00 - 18:00">16:00 - 18:00</option>
              <option value="18:00 - 20:00">18:00 - 20:00</option>
            </select>
            <select id="tt-room" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
              ${rooms.map((r) => `<option value="${r}">${r}</option>`).join('')}
            </select>
            <select id="tt-group" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
              ${state.data.groups.map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}
            </select>
            <button type="submit" class="py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl">+ Jadvalga qo'shish</button>
          </form>`
        : ''
    }
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${days
        .map((day) => {
          const slots = state.data.timetable.filter((t) => t.day === day);
          return `
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div class="font-bold text-slate-900 pb-2.5 mb-3 border-b border-slate-100 flex justify-between">
              <span>${day}</span>
              <span class="text-xs text-indigo-600">${slots.length} ta dars</span>
            </div>
            <div class="space-y-2.5">
              ${
                slots.length > 0
                  ? slots
                      .map(
                        (s) => `
                    <div class="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100">
                      <div class="flex justify-between text-xs font-bold text-indigo-700">
                        <span>${s.time}</span>
                        <span class="px-2 py-0.5 rounded bg-white text-slate-800 border border-slate-200">${s.room}</span>
                      </div>
                      <div class="font-bold text-sm text-slate-900 mt-1">${s.groupName}</div>
                      <div class="text-xs text-slate-500">${s.teacherName}</div>
                    </div>`
                      )
                      .join('')
                  : '<div class="text-xs text-slate-400 py-4 text-center">Darslar belgilanmagan</div>'
              }
            </div>
          </div>`;
        })
        .join('')}
    </div>
  `;

  const form = document.getElementById('add-timetable-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/timetable', {
          method: 'POST',
          body: JSON.stringify({
            day: document.getElementById('tt-day').value,
            time: document.getElementById('tt-time').value,
            room: document.getElementById('tt-room').value,
            groupId: document.getElementById('tt-group').value
          })
        });
        showToast('Dars jadvalga qo\'shildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
}

function renderTestsManager(container) {
  const tests = state.data.tests;

  container.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Testlar Bazasi va Yangi Test Tuzish</h2>
        <p class="text-sm text-slate-500">Guruhlar uchun avtomatik tekshiriluvchi testlar yarating</p>
      </div>
      <button id="open-create-test-btn" class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
        + Yangi test tuzish
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${tests
        .map((t) => {
          const group = state.data.groups.find((g) => g.id === t.groupId) || { name: 'Umumiy' };
          return `
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div class="flex justify-between items-start">
              <div>
                <h3 class="font-bold text-lg text-slate-900">${t.title}</h3>
                <div class="text-xs text-indigo-600 font-semibold mt-0.5">${group.name} • ${t.questions.length} ta savol • ${t.durationMinutes} daqiqa</div>
              </div>
            </div>
            <div class="border-t border-slate-100 pt-3">
              <div class="text-xs font-semibold text-slate-500 mb-2">Topshirgan o'quvchilar (${t.results.length}):</div>
              ${
                t.results.length > 0
                  ? t.results
                      .map(
                        (r) => `
                    <div class="flex justify-between text-xs py-1.5 px-2.5 rounded-lg bg-slate-50 mb-1">
                      <span class="font-medium">${r.studentName}</span>
                      <span class="font-bold text-emerald-600">${r.score} / ${r.total} ball</span>
                    </div>`
                      )
                      .join('')
                  : '<div class="text-xs text-slate-400">Hali hech kim ishlamagan</div>'
              }
            </div>
          </div>`;
        })
        .join('')}
    </div>
  `;

  document.getElementById('open-create-test-btn').addEventListener('click', openCreateTestModal);
}

function openCreateTestModal() {
  const modalRoot = document.getElementById('modal-root');
  let draftQuestions = [
    { text: '', options: ['', '', '', ''], correctIndex: 0 }
  ];

  function renderModal() {
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel p-6 md:p-8">
          <div class="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
            <h3 class="text-xl font-bold text-slate-900">Yangi Test Tuzish</h3>
            <button id="close-test-modal" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-600">✕</button>
          </div>
          <form id="create-test-form" class="space-y-5">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-500 mb-1">Test sarlavhasi</label>
                <input id="test-title-input" required placeholder="Masalan: Intermediate Unit 4 Test" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-500 mb-1">Guruh</label>
                <select id="test-group-input" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl">
                  ${state.data.groups.map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="space-y-4">
              ${draftQuestions
                .map(
                  (q, qIdx) => `
                <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div class="flex justify-between items-center">
                    <span class="text-xs font-bold text-indigo-600 uppercase">${qIdx + 1}-savol</span>
                    ${
                      draftQuestions.length > 1
                        ? `<button type="button" data-remove-q="${qIdx}" class="remove-q-btn text-xs text-rose-600 font-semibold">O'chirish</button>`
                        : ''
                    }
                  </div>
                  <input data-q-text="${qIdx}" value="${q.text}" required placeholder="Savol matnini kiriting..." class="q-text-input w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white" />
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${q.options
                      .map(
                        (opt, oIdx) => `
                      <div class="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                        <input type="radio" name="correct-${qIdx}" value="${oIdx}" ${q.correctIndex === oIdx ? 'checked' : ''} class="q-correct-radio" data-q="${qIdx}" />
                        <input data-q="${qIdx}" data-opt="${oIdx}" value="${opt}" required placeholder="${String.fromCharCode(65 + oIdx)} varianti" class="q-opt-input flex-1 text-xs focus:outline-none" />
                      </div>`
                      )
                      .join('')}
                  </div>
                </div>`
                )
                .join('')}
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button type="button" id="add-question-btn" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl">
                + Savol qo'shish
              </button>
              <div class="flex gap-2">
                <button type="button" id="cancel-test-btn" class="px-4 py-2.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
                <button type="submit" class="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">Testni saqlash</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;

    document.getElementById('close-test-modal').addEventListener('click', () => (modalRoot.innerHTML = ''));
    document.getElementById('cancel-test-btn').addEventListener('click', () => (modalRoot.innerHTML = ''));

    document.querySelectorAll('.q-text-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        draftQuestions[Number(inp.dataset.qText)].text = inp.value;
      });
    });

    document.querySelectorAll('.q-opt-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        draftQuestions[Number(inp.dataset.q)].options[Number(inp.dataset.opt)] = inp.value;
      });
    });

    document.querySelectorAll('.q-correct-radio').forEach((rad) => {
      rad.addEventListener('change', () => {
        draftQuestions[Number(rad.dataset.q)].correctIndex = Number(rad.value);
      });
    });

    document.querySelectorAll('.remove-q-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftQuestions.splice(Number(btn.dataset.removeQ), 1);
        renderModal();
      });
    });

    document.getElementById('add-question-btn').addEventListener('click', () => {
      draftQuestions.push({ text: '', options: ['', '', '', ''], correctIndex: 0 });
      renderModal();
    });

    document.getElementById('create-test-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/tests', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('test-title-input').value,
            groupId: document.getElementById('test-group-input').value,
            teacherId: state.user.id,
            durationMinutes: 20,
            questions: draftQuestions
          })
        });
        modalRoot.innerHTML = '';
        showToast('Yangi test muvaffaqiyatli saqlandi!');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  renderModal();
}

function renderStudentTests(container) {
  const student = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const availableTests = state.data.tests.filter((t) => t.groupId === student.groupId || state.data.tests.length > 0);

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Online Testlar</h2>
      <p class="text-sm text-slate-500">Guruhingizga biriktirilgan testlarni ishlang va natijani darhol biling</p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${availableTests
        .map((t) => {
          const prev = t.results.find((r) => r.studentId === student.id);
          return `
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 class="font-bold text-lg text-slate-900">${t.title}</h3>
            <div class="text-xs text-slate-500">${t.questions.length} ta savol • ${t.durationMinutes} daqiqa</div>
            ${
              prev
                ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
                    Sizning natijangiz: ${prev.score} / ${prev.total} ball (${prev.date})
                  </div>`
                : ''
            }
            <button data-take-test="${t.id}" class="take-test-btn w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl">
              ${prev ? 'Qayta topshirish' : 'Testni boshlash'}
            </button>
          </div>`;
        })
        .join('')}
    </div>
  `;

  document.querySelectorAll('.take-test-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = state.data.tests.find((t) => t.id === btn.dataset.takeTest);
      if (test) openTakeTestModal(test);
    });
  });
}

function openTakeTestModal(test) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel p-6 md:p-8">
        <div class="flex justify-between items-center pb-4 mb-5 border-b border-slate-200">
          <h3 class="text-xl font-bold text-slate-900">${test.title}</h3>
          <button id="close-take-test" class="w-8 h-8 rounded-lg bg-slate-100 font-bold">✕</button>
        </div>
        <form id="submit-test-form" class="space-y-5">
          ${test.questions
            .map(
              (q, qIdx) => `
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div class="font-bold text-sm text-slate-900">${qIdx + 1}. ${q.text}</div>
              <div class="space-y-1.5">
                ${q.options
                  .map(
                    (opt, oIdx) => `
                  <label class="flex items-center gap-2.5 p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-indigo-400 text-sm">
                    <input type="radio" name="ans-${qIdx}" value="${oIdx}" required />
                    <span>${opt}</span>
                  </label>`
                  )
                  .join('')}
              </div>
            </div>`
            )
            .join('')}
          <button type="submit" class="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow">
            Testni yakunlash va natijani ko'rish
          </button>
        </form>
      </div>
    </div>
  `;

  document.getElementById('close-take-test').addEventListener('click', () => (modalRoot.innerHTML = ''));
  document.getElementById('submit-test-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const answers = test.questions.map((_, idx) => {
      const checked = document.querySelector(`input[name="ans-${idx}"]:checked`);
      return checked ? Number(checked.value) : -1;
    });
    try {
      const { result } = await api(`/api/tests/${test.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ studentId: state.user.id, answers })
      });
      modalRoot.innerHTML = '';
      showToast(`Natija: ${result.score} / ${result.total} ball!`);
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function renderTelegramBot(container) {
  const students = state.data.users.filter((u) => u.role === 'student');

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Telegram Bot Integratsiyasi</h2>
      <p class="text-sm text-slate-500">O'quvchi darsga kelmasa, kechiksa yoki to'lov muddati yaqinlashsa ota-onaga avtomatik xabar yuborish</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form id="tg-send-form" class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 class="font-bold text-slate-900">Xabarnoma Yuborish</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Bot Token (ixtiyoriy)</label>
            <input id="tg-token" value="${state.data.telegramConfig?.botToken || ''}" placeholder="123456:ABC-DEF..." class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Ota-ona Chat ID</label>
            <input id="tg-chat-id" value="${state.data.telegramConfig?.defaultChatId || ''}" placeholder="104928172" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">O'quvchi</label>
            <select id="tg-student" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl">
              ${students.map((s) => `<option value="${s.name}">${s.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Shablon turi</label>
            <select id="tg-type" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl">
              <option value="Darsga kelmadi">Darsga kelmadi</option>
              <option value="Darsga kechikdi">Darsga kechikdi</option>
              <option value="To'lov eslatmasi">To'lov eslatmasi</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1">Xabar matni</label>
          <textarea id="tg-message" rows="3" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl">Hurmatli ota-ona! Farzandingiz bugungi darsga kelmadi. Iltimos, sababini ma'lum qiling.</textarea>
        </div>
        <button type="submit" class="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl shadow">
          ✈️ Telegram orqali yuborish
        </button>
      </form>
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="font-bold text-slate-900 mb-4">Yuborilgan Xabarlar Tarixi</h3>
        <div class="space-y-3 max-h-[380px] overflow-y-auto">
          ${state.data.telegramLogs
            .map(
              (log) => `
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-bold text-slate-800">${log.recipient}</span>
                <span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-semibold">${log.status}</span>
              </div>
              <div class="text-xs text-slate-600">${log.message}</div>
              <div class="text-[11px] text-slate-400">${log.type} • ${log.time}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  const studentSel = document.getElementById('tg-student');
  const typeSel = document.getElementById('tg-type');
  const msgArea = document.getElementById('tg-message');

  function updateTemplate() {
    const st = studentSel.value;
    const tp = typeSel.value;
    if (tp === 'Darsga kelmadi') {
      msgArea.value = `Hurmatli ota-ona! Farzandingiz ${st} bugungi darsga kelmadi.`;
    } else if (tp === 'Darsga kechikdi') {
      msgArea.value = `Hurmatli ota-ona! Farzandingiz ${st} bugungi darsga kechikib keldi.`;
    } else {
      msgArea.value = `Hurmatli ota-ona! Farzandingiz ${st} uchun oylik kurs to'lovi muddati yaqinlashmoqda.`;
    }
  }

  studentSel.addEventListener('change', updateTemplate);
  typeSel.addEventListener('change', updateTemplate);

  document.getElementById('tg-send-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/telegram/send', {
        method: 'POST',
        body: JSON.stringify({
          botToken: document.getElementById('tg-token').value,
          chatId: document.getElementById('tg-chat-id').value,
          recipient: `${studentSel.value} ota-onasi`,
          type: typeSel.value,
          message: msgArea.value
        })
      });
      showToast('Telegram xabarnoma qayta ishlandi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function renderTeacherHome(container) {
  const myGroups = state.data.groups.filter((g) => g.teacherId === state.user.id);
  container.innerHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Xush kelibsiz, ${state.user.name}!</h2>
        <p class="text-sm text-slate-500">Guruhlaringiz, jonli QR davomat va test boshqaruvi</p>
      </div>
      <button id="teacher-start-qr-shortcut" class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
        📲 Jonli QR Davomatni Ochish
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${myGroups
        .map((g) => {
          const count = state.data.users.filter((u) => u.role === 'student' && u.groupId === g.id).length;
          return `
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div class="flex justify-between items-center">
              <h3 class="font-bold text-lg text-slate-900">${g.name}</h3>
              <span class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">${g.room}</span>
            </div>
            <div class="text-sm text-slate-500">${g.days} • ${g.time}</div>
            <div class="text-xs font-semibold text-slate-700 pt-2">O'quvchilar soni: ${count} nafar</div>
          </div>`;
        })
        .join('')}
    </div>
  `;
  document.getElementById('teacher-start-qr-shortcut').addEventListener('click', () => {
    state.activeTab = 'attendance';
    render();
  });
}

function renderStudentHome(container) {
  const student = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const group = state.data.groups.find((g) => g.id === student.groupId) || { name: 'Guruh biriktirilmagan', time: '-' };
  const myAttendance = state.data.attendanceRecords.filter((a) => a.studentId === student.id);

  container.innerHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Salom, ${student.name}!</h2>
        <p class="text-sm text-slate-500">Shaxsiy kabinet, dars davomati va tezkor QR skaner</p>
      </div>
      <button id="go-scan-btn" class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
        📷 Dars QR Kodini Skanerlash
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
        <div class="text-xs font-bold uppercase text-indigo-600 mb-3">O'quvchi ID Ruxsatnomasi</div>
        <div id="student-id-qr" class="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3"></div>
        <div class="font-bold text-slate-900">${student.name}</div>
        <div class="text-xs text-slate-500">${group.name}</div>
      </div>
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm md:col-span-2 space-y-4">
        <h3 class="font-bold text-slate-900">Mening Ma'lumotlarim</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div class="p-3.5 rounded-xl bg-slate-50">
            <div class="text-xs text-slate-400">Guruh va Vaqt</div>
            <div class="font-bold text-slate-800 mt-0.5">${group.name} (${group.time})</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50">
            <div class="text-xs text-slate-400">To'lov Holati</div>
            <div class="font-bold ${student.paid ? 'text-emerald-600' : 'text-rose-600'} mt-0.5">
              ${student.paid ? 'To\'langan' : 'To\'lov kutilmoqda'}
            </div>
          </div>
        </div>
        <div>
          <h4 class="font-semibold text-sm text-slate-800 mb-2">Mening Davomat Tarixim (${myAttendance.length} ta dars)</h4>
          <div class="space-y-2 max-h-48 overflow-y-auto">
            ${myAttendance
              .map(
                (a) => `
              <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <span>${a.date} • ${a.time} — <b>${a.groupName}</b>${a.reason ? ` <em class="text-sky-700">(${a.reason})</em>` : ''}</span>
                <span class="px-2 py-0.5 rounded-full ${
                  a.status === 'Keldi'
                    ? 'bg-emerald-100 text-emerald-700'
                    : a.status === 'Kechikdi'
                    ? 'bg-amber-100 text-amber-700'
                    : a.status === 'Sababli'
                    ? 'bg-sky-100 text-sky-700'
                    : 'bg-rose-100 text-rose-700'
                } font-bold">${a.status}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  new QRCode(document.getElementById('student-id-qr'), {
    text: JSON.stringify({ studentId: student.id, name: student.name, group: group.name }),
    width: 130,
    height: 130
  });

  document.getElementById('go-scan-btn').addEventListener('click', () => {
    state.activeTab = 'student_scan';
    render();
  });
}

function renderParentHome(container) {
  const parent = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const children = state.data.users.filter((u) => u.role === 'student' && (parent.childIds || ['u4', 'u5']).includes(u.id));

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Ota-ona Kabineti — ${parent.name}</h2>
      <p class="text-sm text-slate-500">Farzandlaringizning darsga qatnashishi, test natijalari va to'lov holati</p>
    </div>
    <div class="space-y-6">
      ${children
        .map((child) => {
          const group = state.data.groups.find((g) => g.id === child.groupId) || { name: '-' };
          const att = state.data.attendanceRecords.filter((a) => a.studentId === child.id);
          return `
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div class="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 class="text-lg font-bold text-slate-900">${child.name}</h3>
                <div class="text-xs text-indigo-600 font-semibold">${group.name}</div>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold ${child.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
                ${child.paid ? 'To\'lov qilingan' : 'To\'lov qarzdorligi mavjud'}
              </span>
            </div>
            <div>
              <div class="text-xs font-semibold text-slate-500 mb-2">So'nggi davomatlar:</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${att
                  .slice(0, 4)
                  .map(
                    (a) => `
                  <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex justify-between text-xs">
                    <span>${a.date} (${a.time})${a.reason ? ` • ${a.reason}` : ''}</span>
                    <span class="font-bold ${
                      a.status === 'Keldi'
                        ? 'text-emerald-600'
                        : a.status === 'Kechikdi'
                        ? 'text-amber-600'
                        : a.status === 'Sababli'
                        ? 'text-sky-600'
                        : 'text-rose-600'
                    }">${a.status}</span>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>
          </div>`;
        })
        .join('')}
    </div>
  `;
}

function renderParentPayments(container) {
  const parent = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const childIds = parent.childIds || ['u4', 'u5'];
  const childPayments = state.data.payments.filter((p) => childIds.includes(p.studentId));

  container.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">To'lovlar va Kvitansiyalar</h2>
      <p class="text-sm text-slate-500">Farzandlaringiz uchun amalga oshirilgan to'lovlar cheklari</p>
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Chek №</th>
            <th class="p-4">O'quvchi</th>
            <th class="p-4">Summa</th>
            <th class="p-4">Sana</th>
            <th class="p-4">Chek</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${childPayments
            .map(
              (p) => `
            <tr>
              <td class="p-4 font-mono text-xs font-bold text-indigo-600">${p.receiptNo}</td>
              <td class="p-4 font-semibold">${p.studentName}</td>
              <td class="p-4 font-bold text-emerald-600">${formatSom(p.amount)}</td>
              <td class="p-4 text-slate-500">${p.date}</td>
              <td class="p-4">
                <button data-receipt-id="${p.id}" class="parent-receipt-btn px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">Ko'rish / Chop etish</button>
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  document.querySelectorAll('.parent-receipt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const payment = state.data.payments.find((p) => p.id === btn.dataset.receiptId);
      if (payment) openReceiptModal(payment);
    });
  });
}

loadState();