let activeExamTimer = null;
let activeKassaSubTab = "kassa";

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatDuration(totalSeconds) {
  const sec = Math.max(0, Number(totalSeconds || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function getDifficultyBadgeClass(level) {
  if (level === 'Beginner') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  if (level === 'Pro') return 'bg-rose-100 text-rose-700 border-rose-200';
  return 'bg-amber-100 text-amber-700 border-amber-200';
}

// ==================== APPLICATION STATE ====================
const state = {
  user: null,
  month: accountingMonth(),
  data: null,
  activeTab: '',
  mobileMenuOpen: false,
  selectedAttendanceGroupId: 'g1',
  selectedAttendanceDate: todayISO(),
  studentSearch: '',
  studentPayFilter: 'all',
  mockDifficultyFilter: 'all',
  mockSearch: '',
  leaderboardTestFilter: 'all',
  loginSelectedRole: 'admin',
  flashcardFilter: 'all',
  flashcardIndex: 0,
  flashcardFlipped: false,
  hwFilter: 'all',
  selectedHwId: ''
};

const ROLE_MENUS = {
  admin: [
    { id: 'dashboard', label: 'Boshqaruv Paneli', icon: '📊' },
    { id: 'groups_teachers', label: "Guruhlar va O'qituvchilar", icon: '🏫' },
    { id: 'leads', label: 'Murojaatlar', icon: '🎯' },
    { id: 'students', label: "O‘quvchilar va kvitansiyalar", icon: '🎓' },
    { id: 'attendance', label: 'Davomat Nazorati', icon: '📋' },
    { id: 'homeworks', label: 'Uy Vazifalari', icon: '📚' },
    { id: 'payroll', label: "O'qituvchilar Oyligi (KPI)", icon: '💼' },
    { id: 'finance', label: 'Xarajatlar va Sof Foyda', icon: '💰' },
    { id: 'timetable', label: 'Guruhlar Jadvali', icon: '🗓️' },
    { id: 'tests', label: 'Mock Testlar Bazasi', icon: '📝' },
    { id: 'leaderboard', label: 'Reyting', icon: '🏆' },
    { id: 'telegram', label: 'Telegram Bot', icon: '✈️' },
    { id: 'kassa_freeze', label: 'Kassa va import', icon: '💳' },
    { id: 'branding', label: 'Markaz rekvizitlari', icon: '🎨' },
    { id: 'system_sync', label: 'Hisoblar va zaxira', icon: '☁️' }
  ],
  teacher: [
    { id: 'teacher_home', label: 'Mening Guruhlarim', icon: '🏫' },
    { id: 'attendance', label: 'Davomat Nazorati', icon: '📋' },
    { id: 'homeworks', label: 'Uy Vazifalari', icon: '📚' },
    { id: 'tests', label: 'Mock Testlar Bazasi', icon: '📝' },
    { id: 'leaderboard', label: 'Reyting', icon: '🏆' },
    { id: 'payroll', label: 'Mening Oyligim (KPI)', icon: '💳' },
    { id: 'timetable', label: 'Dars Jadvalim', icon: '🗓️' }
  ],
  student: [
    { id: 'student_home', label: 'Mening Profilim & ID', icon: '🪪' },
    { id: 'student_tests', label: 'Mock-Lab Testlar', icon: '✍️' },
    { id: 'student_flashcards', label: 'Takrorlash kartochkalari', icon: '🧠' },
    { id: 'homeworks', label: 'Uy Vazifalari', icon: '📚' },
    { id: 'leaderboard', label: 'Reyting', icon: '🏆' },
    { id: 'timetable', label: 'Dars Jadvalim', icon: '🗓️' }
  ],
  parent: [
    { id: 'parent_home', label: 'Farzandim Nazorati', icon: '👨‍👩‍👧' },
    { id: 'homeworks', label: 'Uy Vazifalari', icon: '📚' },
    { id: 'leaderboard', label: 'Reyting', icon: '🏆' },
    { id: 'parent_payments', label: "To'lovlar va Cheklar", icon: '🧾' },
    { id: 'timetable', label: 'Dars Jadvali', icon: '🗓️' }
  ]
};

const ROLE_LABELS = {
  admin: 'Administrator',
  teacher: 'O\'qituvchi',
  student: 'O\'quvchi',
  parent: 'Ota-ona',
  cashier: 'Kassir'
};

function formatSom(num) {
  return Number(num || 0).toLocaleString('uz-UZ') + ' so\'m';
}

function showToast(msg, isError = false) {
  const existing = document.getElementById('edu-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.id = 'edu-toast';
  el.setAttribute('role', isError ? 'alert' : 'status');
  el.className = `toast-enter fixed bottom-5 right-5 z-[10000] max-w-sm overflow-hidden rounded-2xl shadow-2xl text-sm font-semibold text-white border ${
    isError ? 'bg-rose-600 border-rose-500' : 'bg-slate-900 border-indigo-500/40'
  }`;
  el.eduHTML = `
    <div class="px-4 py-3.5 flex items-center gap-2.5">
      <span class="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold ${
        isError ? 'bg-white/20 text-white' : 'bg-indigo-600 text-white'
      }">${isError ? '!' : '✓'}</span>
      <span class="leading-snug">${escapeHTML(msg)}</span>
    </div>
    <div class="h-1 w-full bg-white/15">
      <div class="toast-progress-bar h-full ${isError ? 'bg-rose-200' : 'bg-indigo-400'}"></div>
    </div>
  `;
  document.body.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 3600);
}

function closeModal() {
  clearExamTimer();
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.eduHTML = '';
}

// Esc tugmasi va Space bilan Flashcard aylantirish
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.activeTab === 'student_flashcards' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    const cardEl = document.getElementById('active-flashcard');
    if (cardEl) {
      e.preventDefault();
      state.flashcardFlipped = !state.flashcardFlipped;
      cardEl.classList.toggle('is-flipped', state.flashcardFlipped);
    }
  }
  if (e.key === 'Escape') {
    const modalRoot = document.getElementById('modal-root');
    if (modalRoot && modalRoot.innerHTML.trim() !== '') {
      closeModal();
    }
  }
});

document.getElementById('modal-root').addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop')) {
    closeModal();
  }
});

function getStudentFinance(student) {
  return getFinance(state.data, student, state.month);
}

function clearExamTimer() {
  if (activeExamTimer) clearInterval(activeExamTimer);
  activeExamTimer = null;
}

function monthPicker() {
  return `<label class="block mb-4 text-sm font-semibold">Hisob davri
    <input id="filter-report-month" type="month" required value="${state.month}" class="ml-2 rounded-lg border border-slate-300 px-3 py-2">
  </label>`;
}

function enableMonthPicker(container) {
  container.querySelector('#filter-report-month')?.addEventListener('change', (event) => {
    try { state.month = accountingMonth(event.target.value); render(); }
    catch (error) { showToast(error.message, true); }
  });
}

async function loadState() {
  if (!state.user) {
    render();
    return;
  }
  try {
    const data = await api('/api/state');
    state.user = data.viewer;
    state.data = data;
    const menu = menuFor(state.user);
    if (!state.activeTab || !menu.some((m) => m.id === state.activeTab)) {
      state.activeTab = menu[0].id;
    }
    render();
  } catch (err) {
    if (err.status === 401) { state.user = null; state.data = null; render(); }
    showToast(err.message, true);
  }
}

function render() {
  if (!state.user || !state.data) {
    renderLogin();
    return;
  }

  const menu = menuFor(state.user);
  const root = document.getElementById('app');
  root.onmousemove = null;
  root.className = 'min-h-screen app-grid-bg flex flex-col md:flex-row';

  root.eduHTML = `
    <aside class="w-full md:w-64 bg-[#0f172a] text-slate-100 flex flex-col shrink-0 shadow-xl">
      <div class="p-5 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-lg bg-[#4f46e5] flex items-center justify-center font-bold text-lg text-white shadow-md shadow-indigo-600/30">◈</div>
          <div>
            <div class="font-extrabold tracking-wider text-base text-white">EDUCONTROL</div>
            <div class="text-[11px] text-indigo-300">${ROLE_LABELS[state.user.role]}</div>
          </div>
        </div>
        <button aria-controls="primary-navigation" aria-expanded="${state.mobileMenuOpen}" id="mobile-nav-toggle" class="edu-btn md:hidden px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-white">
          ${state.mobileMenuOpen ? '✕ Yopish' : '☰ Menyu'}
        </button>
      </div>
      <nav id="primary-navigation" aria-label="Asosiy menyu" class="p-3 flex-1 space-y-1 overflow-y-auto ${state.mobileMenuOpen ? 'block' : 'hidden'} md:block">
        ${menu
          .map(
            (item) => `
          <button ${state.activeTab === item.id ? 'aria-current="page"' : ''} data-tab="${item.id}" class="nav-btn edu-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              state.activeTab === item.id
                ? 'bg-[#4f46e5] text-white shadow-md translate-x-0.5'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white hover:translate-x-0.5'
            }">
            <span>${item.icon}</span>
            <span class="truncate">${item.label}</span>
          </button>`
          )
          .join('')}
      </nav>
      <div class="p-4 border-t border-slate-800 bg-slate-950/40 ${state.mobileMenuOpen ? 'block' : 'hidden'} md:block">
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">
            ${DEMO ? 'Sinov rejimi' : 'Markaz serveri'}
          </span>
        </div>
        <div class="text-xs font-semibold text-white truncate">${state.user.name}</div>
        <div class="text-[11px] text-slate-400 mb-3">${ROLE_LABELS[state.user.role]}</div>
        <button id="logout-btn" class="edu-btn w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-rose-600 text-xs font-semibold text-slate-200 hover:text-white transition">
          Chiqish
        </button>
      </div>
    </aside>
    <main class="min-w-0 flex-1 p-4 md:p-8 overflow-y-auto">
      <div class="max-w-7xl mx-auto animate-page-enter" id="main-content"></div>
    </main>
  `;

  const toggleBtn = document.getElementById('mobile-nav-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      render();
    });
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearExamTimer();
      state.activeTab = btn.dataset.tab;
      state.mobileMenuOpen = false;
      render();
    });
  });

  document.getElementById('logout-btn').addEventListener('click', logout);

  const main = document.getElementById('main-content');
  switch (state.activeTab) {
    case 'dashboard':
      renderAdminDashboard(main);
      break;
    case 'groups_teachers':
      renderGroupsAndTeachers(main);
      break;
    case 'leads':
      renderLeads(main);
      break;
    case 'students':
      renderStudentsAndReceipts(main);
      break;
    case 'attendance':
      renderAttendance(main);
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
    case 'leaderboard':
      renderLeaderboard(main);
      break;
    case 'telegram':
      renderNotifications(main);
      break;
    case 'teacher_home':
      renderTeacherHome(main);
      break;
    case 'student_home':
      renderStudentHome(main);
      break;
    case 'student_tests':
      renderStudentTests(main);
      break;
    case 'parent_home':
      renderParentHome(main);
      break;
    case 'student_flashcards':
      renderSmartFlashcards(main);
      break;
    case 'homeworks':
      renderHomeworksModule(main);
      break;
    case 'kassa_freeze':
      renderKassaFreezeImportPage(main);
      break;
    case 'branding':
      renderWhiteLabelBrandingPage(main);
      break;
    case 'system_sync':
      renderSystem(main);
      break;
    case 'parent_payments':
      renderParentPayments(main);
      break;
    default:
      renderAdminDashboard(main);
  }

  enableMonthPicker(main);
}

// ==================== 2. ADMIN DASHBOARD ====================
function renderAdminDashboard(container) {
  const students = state.data.users.filter((u) => u.role === 'student' && !u.archived);
  const activeLeads = state.data.leads.filter((lead) => lead.stage !== 'enrolled');
  const paidCount = students.filter((s) => getStudentFinance(s).isPaid).length;
  const debtorCount = students.filter((s) => getStudentFinance(s).debt > 0).length;
  const { revenue: totalRevenue, expenses, payroll, profit: netProfit } = monthlyTotals(state.data, state.month);
  const totalExpenses = expenses + payroll;

  container.eduHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Boshqaruv Paneli</h2>
        <p class="text-sm text-slate-500">Markazning tanlangan oy bo‘yicha ko‘rsatkichlari</p>
      </div>
      ${DEMO ? `<div class="flex flex-wrap items-center gap-2.5">
        <button id="export-db-btn" class="edu-btn px-4 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold shadow-sm transition">
          ⬇ db.json eksport
        </button>
        <button id="reset-db-btn" class="edu-btn px-4 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold shadow-sm transition">
          ↻ Demo bazani tiklash
        </button>
      </div>` : ''}
    </div>
    ${monthPicker()}

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="edu-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Faol O'quvchilar</div>
        <div data-countup="${students.length}" data-suffix=" nafar" class="text-2xl font-extrabold text-slate-900 mt-1">${students.length} nafar</div>
        <div class="text-xs mt-1.5 flex items-center gap-2">
          <span class="text-emerald-600 font-semibold">To'lagan: ${paidCount}</span>
          <span class="text-slate-300">•</span>
          <span class="text-rose-600 font-semibold">Qarzdor: ${debtorCount}</span>
        </div>
      </div>
      <div class="edu-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Faol murojaatlar</div>
        <div data-countup="${activeLeads.length}" data-suffix=" ta" class="text-2xl font-extrabold text-indigo-600 mt-1">${activeLeads.length} ta</div>
        <div class="text-xs text-slate-500 mt-1.5">Guruhga qo'shilgan: ${state.data.leads.filter((l) => l.stage === 'enrolled').length} ta</div>
      </div>
      <div class="edu-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Umumiy Tushum</div>
        <div data-countup="${totalRevenue}" data-format="som" class="text-2xl font-extrabold text-emerald-600 mt-1">${formatSom(totalRevenue)}</div>
        <div class="text-xs text-slate-500 mt-1.5">Xarajatlar: ${formatSom(totalExpenses)}</div>
      </div>
      <div class="edu-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div class="text-xs font-semibold text-slate-400 uppercase">Sof Foyda (P&L)</div>
        <div data-countup="${netProfit}" data-format="som" class="text-2xl font-extrabold ${netProfit >= 0 ? 'text-slate-900' : 'text-rose-600'} mt-1">${formatSom(netProfit)}</div>
        <div class="text-xs text-indigo-600 mt-1.5">Mock testlar: ${state.data.tests.length} ta</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h3 class="font-bold text-slate-900 mb-4">So'nggi Davomat Qaydlari</h3>
        <div class="space-y-2.5">
          ${
            state.data.attendanceRecords.length > 0
              ? state.data.attendanceRecords
                  .slice(0, 6)
                  .map(
                    (a) => `
                  <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-indigo-50/40 border border-slate-100 transition">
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
                  .join('')
              : '<div class="text-xs text-slate-400 text-center py-6">Davomat qaydlari mavjud emas</div>'
          }
        </div>
      </div>
      <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h3 class="font-bold text-slate-900 mb-4">So'nggi To'lovlar</h3>
        <div class="space-y-2.5">
          ${
            state.data.payments.length > 0
              ? state.data.payments
                  .slice(0, 6)
                  .map(
                    (p) => `
                  <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/40 border border-slate-100 transition">
                    <div>
                      <div class="font-semibold text-sm text-slate-800">${p.studentName}</div>
                      <div class="text-xs text-slate-500">${p.receiptNo} • ${p.method} • ${p.date}</div>
                    </div>
                    <span class="font-bold text-sm text-indigo-600">${formatSom(p.amount)}</span>
                  </div>`
                  )
                  .join('')
              : '<div class="text-xs text-slate-400 text-center py-6">To\'lovlar mavjud emas</div>'
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('export-db-btn')?.addEventListener('click', exportDbJson);
  document.getElementById('reset-db-btn')?.addEventListener('click', resetDemoDb);
}

// ==================== 3. GURUHLAR VA O'QITUVCHILAR ====================
function renderGroupsAndTeachers(container) {
  const teachers = state.data.users.filter((u) => u.role === 'teacher' && !u.archived);
  const groups = state.data.groups.filter((group) => !group.archived);

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Guruhlar va O'qituvchilar</h2>
      <p class="text-sm text-slate-500">O'qituvchilar tarkibi va o'quv guruhlarini yaratish, tahrirlash va boshqarish</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <form id="add-teacher-form" class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
        <h3 class="font-bold text-slate-900">👨‍🏫 Yangi O'qituvchi Qo'shish</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input id="tch-name" placeholder="F.I.Sh *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:outline-none" />
          <input id="tch-subject" placeholder="Fan nomi (masalan: IELTS) *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:outline-none" />
          <input id="tch-username" placeholder="Login *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:outline-none" />
          <input id="tch-password" value="123" placeholder="Parol *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:outline-none" />
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-slate-500 mb-1">KPI foiz ulushi (%)</label>
            <input id="tch-share" type="number" min="5" max="95" value="40" required class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:outline-none" />
          </div>
        </div>
        <button type="submit" class="edu-btn w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow transition">
          + O'qituvchini qo'shish
        </button>
      </form>

      <form id="add-group-form" class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
        <h3 class="font-bold text-slate-900">🏫 Yangi Guruh Yaratish</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input id="grp-name" placeholder="Guruh nomi (masalan: IELTS Pro) *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none" />
          <select id="grp-teacher" class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl">
            ${teachers.map((t) => `<option value="${t.id}">${t.name} (${t.subject || ''})</option>`).join('')}
          </select>
          <input id="grp-fee" type="number" min="50000" step="10000" value="650000" placeholder="Oylik narx (so'm) *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl" />
          <input id="grp-days" value="Du-Chor-Jum" placeholder="Kunlar (Du-Chor-Jum) *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl" />
          <input id="grp-time" value="14:00 - 16:00" placeholder="Vaqt (14:00 - 16:00) *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl" />
          <input id="grp-room" value="1-xona" placeholder="Xona (1-xona) *" required class="px-3.5 py-2 text-sm border border-slate-200 rounded-xl" />
        </div>
        <button type="submit" class="edu-btn w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow transition">
          + Guruhni yaratish
        </button>
      </form>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto mb-6">
      <div class="p-4 border-b border-slate-200 bg-slate-50/70">
        <h3 class="font-bold text-slate-900">Faol Guruhlar (${groups.length})</h3>
      </div>
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Guruh nomi</th>
            <th class="p-4">O'qituvchi</th>
            <th class="p-4">Oylik narx</th>
            <th class="p-4">Kunlar va Vaqt</th>
            <th class="p-4">Xona</th>
            <th class="p-4 text-right">Amallar</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${groups
            .map((g) => {
              const t = teachers.find((x) => x.id === g.teacherId);
              return `
              <tr class="hover:bg-slate-50/80 transition">
                <td class="p-4 font-bold text-slate-900">${g.name}</td>
                <td class="p-4 text-slate-700">${t ? t.name : 'Belgilanmagan'}</td>
                <td class="p-4 font-bold text-emerald-600">${formatSom(g.monthlyFee)}</td>
                <td class="p-4 text-xs text-slate-600">${g.days} • <b>${g.time}</b></td>
                <td class="p-4"><span class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">${g.room}</span></td>
                <td class="p-4 text-right space-x-1">
                  <button data-edit-grp="${g.id}" class="edit-grp-btn edu-btn px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 text-xs font-semibold">Tahrirlash</button>
                  <button data-del-grp="${g.id}" class="del-grp-btn edu-btn px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-semibold">O'chirish</button>
                </td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="p-4 border-b border-slate-200 bg-slate-50/70">
        <h3 class="font-bold text-slate-900">O'qituvchilar Ro'yxati (${teachers.length})</h3>
      </div>
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">O'qituvchi</th>
            <th class="p-4">Fan</th>
            <th class="p-4">Login</th>
            <th class="p-4">KPI Ulushi</th>
            <th class="p-4 text-right">Amal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${teachers
            .map(
              (t) => `
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-4 font-bold text-slate-900">${t.name}</td>
              <td class="p-4 text-indigo-600 font-medium">${t.subject || '-'}</td>
              <td class="p-4 font-mono text-xs">${t.username}</td>
              <td class="p-4 font-bold">${monthly.rate}%</td>
              <td class="p-4 text-right">
                <button data-del-tch="${t.id}" class="del-tch-btn edu-btn px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-semibold">O'chirish</button>
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('add-teacher-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/teachers', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('tch-name').value,
          subject: document.getElementById('tch-subject').value,
          username: document.getElementById('tch-username').value,
          password: document.getElementById('tch-password').value,
          sharePercent: document.getElementById('tch-share').value
        })
      });
      showToast('O\'qituvchi qo\'shildi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('add-group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/groups', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('grp-name').value,
          teacherId: document.getElementById('grp-teacher').value,
          monthlyFee: document.getElementById('grp-fee').value,
          days: document.getElementById('grp-days').value,
          time: document.getElementById('grp-time').value,
          room: document.getElementById('grp-room').value
        })
      });
      showToast('Yangi guruh yaratildi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.querySelectorAll('.edit-grp-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const grp = state.data.groups.find((g) => g.id === btn.dataset.editGrp);
      if (grp) openEditGroupModal(grp);
    });
  });

  document.querySelectorAll('.del-grp-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/groups/${btn.dataset.delGrp}`, { method: 'DELETE' });
        showToast('Guruh o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('.del-tch-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/teachers/${btn.dataset.delTch}`, { method: 'DELETE' });
        showToast('O\'qituvchi o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

function openEditGroupModal(group) {
  const teachers = state.data.users.filter((u) => u.role === 'teacher' && !u.archived);
  const modalRoot = document.getElementById('modal-root');
  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <h3 class="text-lg font-bold text-slate-900">Guruhni Tahrirlash</h3>
          <button id="close-eg-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 font-bold text-slate-600">✕</button>
        </div>
        <form id="edit-group-form" class="space-y-3">
          <input id="eg-name" value="${group.name}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <select id="eg-teacher" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl">
            ${teachers.map((t) => `<option value="${t.id}" ${t.id === group.teacherId ? 'selected' : ''}>${t.name}</option>`).join('')}
          </select>
          <input id="eg-fee" type="number" value="${group.monthlyFee}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <input id="eg-days" value="${group.days}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <input id="eg-time" value="${group.time}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <input id="eg-room" value="${group.room}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancel-eg-btn" class="edu-btn px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="edu-btn px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl">Saqlash</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.getElementById('close-eg-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-eg-btn').addEventListener('click', closeModal);
  document.getElementById('edit-group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/groups/${group.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: document.getElementById('eg-name').value,
          teacherId: document.getElementById('eg-teacher').value,
          monthlyFee: document.getElementById('eg-fee').value,
          days: document.getElementById('eg-days').value,
          time: document.getElementById('eg-time').value,
          room: document.getElementById('eg-room').value
        })
      });
      closeModal();
      showToast('Guruh yangilandi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ==================== 4. LIDLAR (CRM VORONKA) ====================
function renderLeads(container) {
  const stages = [
    { key: 'new', title: 'Yangi murojaat', color: 'border-sky-500' },
    { key: 'trial_booked', title: 'Sinov darsiga yozildi', color: 'border-amber-500' },
    { key: 'attended', title: 'Keldi', color: 'border-indigo-500' },
    { key: 'enrolled', title: 'Guruhga qo\'shildi', color: 'border-emerald-500' }
  ];

  container.eduHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Murojaatlar</h2>
        <p class="text-sm text-slate-500">Yangi murojaatdan guruhga qo'shilishgacha bosqichma-bosqich nazorat</p>
      </div>
      <form id="add-lead-form" class="flex flex-wrap gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
        <input id="lead-name" placeholder="Ism familiya" required class="px-3 py-1.5 text-sm border border-slate-200 rounded-lg" />
        <input id="lead-phone" placeholder="+998 90 ..." required class="px-3 py-1.5 text-sm border border-slate-200 rounded-lg" />
        <input id="lead-course" placeholder="Kurs nomi" required class="px-3 py-1.5 text-sm border border-slate-200 rounded-lg" />
        <button type="submit" class="edu-btn px-4 py-1.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">+ Lid qo'shish</button>
      </form>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      ${stages
        .map((st) => {
          const items = state.data.leads.filter((l) => l.stage === st.key);
          return `
          <div class="bg-white/95 rounded-2xl border-t-4 ${st.color} border-x border-b border-slate-200 p-4 shadow-sm">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-bold text-sm text-slate-800">${st.title}</h3>
              <span class="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-100 text-slate-700">${items.length}</span>
            </div>
            <div class="space-y-3">
              ${items
                .map(
                  (lead) => `
                <div class="edu-card p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <div class="font-bold text-sm text-slate-900">${lead.name}</div>
                      <div class="text-xs text-slate-500">${lead.phone} • <span class="text-indigo-600 font-medium">${lead.course}</span></div>
                    </div>
                    <button data-del-lead="${lead.id}" title="O'chirish" class="del-lead-btn px-1.5 py-0.5 rounded text-xs text-rose-600 hover:bg-rose-100 font-bold">✕</button>
                  </div>
                  <div class="flex items-center gap-1.5 pt-1">
                    <select data-lead-id="${lead.id}" class="lead-stage-select flex-1 text-xs border border-slate-300 rounded-lg px-2 py-1 bg-white">
                      ${stages.map((opt) => `<option value="${opt.key}" ${opt.key === lead.stage ? 'selected' : ''}>${opt.title}</option>`).join('')}
                    </select>
                    ${
                      lead.stage !== 'enrolled'
                        ? `<button data-convert-id="${lead.id}" class="convert-lead-btn edu-btn px-2.5 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700">Guruhga o'tkazish</button>`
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

  document.querySelectorAll('.del-lead-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/leads/${btn.dataset.delLead}`, { method: 'DELETE' });
        showToast('Lid o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('.convert-lead-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lead = state.data.leads.find((l) => l.id === btn.dataset.convertId);
      if (lead) openConvertLeadModal(lead);
    });
  });
}

function openConvertLeadModal(lead) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <h3 class="text-lg font-bold text-slate-900">Guruhga o'tkazish</h3>
          <button id="close-conv-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 font-bold text-slate-600">✕</button>
        </div>
        <form id="convert-lead-form" class="space-y-4">
          <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-sm">
            <div class="font-bold text-slate-900">${lead.name}</div>
            <div class="text-xs text-slate-500">${lead.phone} • ${lead.course}</div>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Guruhni tanlang</label>
            <select id="conv-group" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl">
              ${state.data.groups.filter((group) => !group.archived).map((g) => `<option value="${g.id}">${g.name} (${formatSom(g.monthlyFee)})</option>`).join('')}
            </select>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" id="cancel-conv-btn" class="edu-btn px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="edu-btn px-5 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-xl">O'quvchiga aylantirish</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.getElementById('close-conv-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-conv-btn').addEventListener('click', closeModal);
  document.getElementById('convert-lead-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/leads/${lead.id}/convert`, {
        method: 'POST',
        body: JSON.stringify({ groupId: document.getElementById('conv-group').value })
      });
      closeModal();
      showToast('Lid o\'quvchilar ro\'yxatiga o\'tkazildi!');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ==================== 5. O'QUVCHILAR VA CHEKLAR ====================
function renderStudentsAndReceipts(container) {
  const students = state.data.users.filter((u) => u.role === 'student' && !u.archived);
  const groups = state.data.groups.filter((group) => !group.archived);
  const q = state.studentSearch.trim().toLowerCase();

  const filteredStudents = students.filter((st) => {
    const fin = getStudentFinance(st);
    const matchText = !q || st.name.toLowerCase().includes(q) || (st.phone || '').toLowerCase().includes(q);
    const matchPay =
      state.studentPayFilter === 'all' ||
      (state.studentPayFilter === 'paid' && fin.isPaid) ||
      (state.studentPayFilter === 'debt' && fin.debt > 0);
    return matchText && matchPay;
  });

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">O‘quvchilar va kvitansiyalar</h2>
      <p class="text-sm text-slate-500">O'quvchilar balansi, qarzdorlik nazorati va rasmiy to'lov kvitansiyalari</p>
    </div>

    ${monthPicker()}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      <form id="add-student-form" class="edu-card bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-slate-900">Yangi O'quvchi Qo'shish</h3>
        <input id="st-name" placeholder="F.I.Sh *" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <input id="st-phone" placeholder="Telefon (+998...) *" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <select id="st-group" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
          ${groups.map((g) => `<option value="${g.id}">${g.name} (${formatSom(g.monthlyFee)})</option>`).join('')}
        </select>
        <button type="submit" class="edu-btn w-full py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700">Saqlash</button>
      </form>

      <form id="add-payment-form" class="edu-card bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 lg:col-span-2">
        <h3 class="font-bold text-slate-900">To'lov Qabul Qilish va Chek Chiqarish</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select id="pay-student" aria-label="To‘lovchi o‘quvchi" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
            ${students.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
          <input id="pay-amount" aria-label="To‘lov summasi" type="number" min="1" step="1" required class="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
          <select id="pay-method" aria-label="To‘lov usuli" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
            <option value="Payme">Payme</option>
            <option value="Click">Click</option>
            <option value="Naqd">Naqd</option>
            <option value="Karta">Uzcard / Humo</option>
          </select>
        </div>
        <button type="submit" class="edu-btn px-5 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700">To'lovni tasdiqlash va Chek ochish</button>
      </form>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <input id="student-search-input" type="text" value="${state.studentSearch}" placeholder="🔍 Ism yoki telefon bo'yicha qidirish..." class="w-full sm:w-72 px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600" />
        <div class="flex gap-1.5">
          <button data-filter="all" class="pay-filter-btn edu-btn px-3 py-1.5 rounded-xl text-xs font-semibold ${state.studentPayFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Hammasi (${students.length})</button>
          <button data-filter="paid" class="pay-filter-btn edu-btn px-3 py-1.5 rounded-xl text-xs font-semibold ${state.studentPayFilter === 'paid' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}">To'langan</button>
          <button data-filter="debt" class="pay-filter-btn edu-btn px-3 py-1.5 rounded-xl text-xs font-semibold ${state.studentPayFilter === 'debt' ? 'bg-rose-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Qarzdor</button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="responsive-table w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="p-4">O'quvchi</th>
              <th class="p-4">Guruh</th>
              <th class="p-4">Oylik narx</th>
              <th class="p-4">To'langan</th>
              <th class="p-4">Qarzdorlik</th>
              <th class="p-4">Holat</th>
              <th class="p-4 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${
              filteredStudents.length > 0
                ? filteredStudents
                    .map((st) => {
                      const fin = getStudentFinance(st);
                      return `
                      <tr class="hover:bg-slate-50/80 transition">
                        <td class="p-4">
                          <div class="font-bold text-slate-900">${st.name}</div>
                          <div class="text-xs text-slate-500">${st.phone || '-'}</div>
                        </td>
                        <td class="p-4 text-xs font-semibold text-indigo-600">${fin.groupName}</td>
                        <td class="p-4 text-xs font-medium">${formatSom(fin.monthlyFee)}</td>
                        <td class="p-4 text-xs font-bold text-emerald-600">${formatSom(fin.paid)}</td>
                        <td class="p-4 text-xs font-bold ${fin.debt > 0 ? 'text-rose-600' : 'text-slate-400'}">${formatSom(fin.debt)}</td>
                        <td class="p-4">
                          ${
                            fin.isPaid
                              ? '<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">To\'langan</span>'
                              : '<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700">Qarzdor</span>'
                          }
                        </td>
                        <td class="p-4 text-right space-x-1">
                          <button data-edit-st="${st.id}" class="edit-st-btn edu-btn px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 text-xs font-semibold">Tahrirlash</button>
                          <button data-del-st="${st.id}" class="del-st-btn edu-btn px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-semibold">O'chirish</button>
                        </td>
                      </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="7" class="p-6 text-center text-xs text-slate-400">O\'quvchilar topilmadi</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <div class="p-4 border-b border-slate-200 bg-slate-50/70">
        <h3 class="font-bold text-slate-900">To'lov Kvitansiyalari</h3>
      </div>
      <table class="responsive-table w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Chek №</th>
            <th class="p-4">O'quvchi</th>
            <th class="p-4">Guruh</th>
            <th class="p-4">Summa</th>
            <th class="p-4">Usul</th>
            <th class="p-4 text-right">Amal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.data.payments
            .map(
              (p) => `
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-4 font-mono text-xs font-bold text-indigo-600">${p.receiptNo}</td>
              <td class="p-4 font-semibold">${p.studentName}</td>
              <td class="p-4 text-slate-500">${p.groupName}</td>
              <td class="p-4 font-bold text-emerald-600">${formatSom(p.amount)}</td>
              <td class="p-4">${p.method}</td>
              <td class="p-4 text-right">
                <button data-receipt-id="${p.id}" class="open-receipt-btn edu-btn px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600">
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

  const searchEl = document.getElementById('student-search-input');
  searchEl.addEventListener('input', () => {
    state.studentSearch = searchEl.value;
    render();
    const restored = document.getElementById('student-search-input');
    if (restored) {
      restored.focus();
      restored.setSelectionRange(restored.value.length, restored.value.length);
    }
  });

  document.querySelectorAll('.pay-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studentPayFilter = btn.dataset.filter;
      render();
    });
  });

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

  const paySelector = document.getElementById('pay-student');
  const payAmount = document.getElementById('pay-amount');
  const syncPayment = () => {
    const student = students.find((item) => item.id === paySelector.value);
    payAmount.value = student ? getStudentFinance(student).debt || '' : '';
  };
  paySelector.addEventListener('change', syncPayment);
  syncPayment();
  bindPayment(document.getElementById('add-payment-form'), () => ({
    studentId: paySelector.value,
    amount: Number(payAmount.value),
    month: state.month,
    method: document.getElementById('pay-method').value
  }));

  document.querySelectorAll('.edit-st-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = state.data.users.find((u) => u.id === btn.dataset.editSt);
      if (st) openEditStudentModal(st);
    });
  });

  document.querySelectorAll('.del-st-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/students/${btn.dataset.delSt}`, { method: 'DELETE' });
        showToast('O\'quvchi o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('.open-receipt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const payment = state.data.payments.find((p) => p.id === btn.dataset.receiptId);
      if (payment) openReceiptModal(payment);
    });
  });
}

function openEditStudentModal(student) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <h3 class="text-lg font-bold text-slate-900">O'quvchini Tahrirlash</h3>
          <button id="close-es-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 font-bold text-slate-600">✕</button>
        </div>
        <form id="edit-student-form" class="space-y-3">
          <input id="es-name" value="${student.name}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <input id="es-phone" value="${student.phone || ''}" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          <select id="es-group" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl">
            ${state.data.groups.filter((group) => !group.archived).map((g) => `<option value="${g.id}" ${g.id === student.groupId ? 'selected' : ''}>${g.name}</option>`).join('')}
          </select>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancel-es-btn" class="edu-btn px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="edu-btn px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl">Saqlash</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.getElementById('close-es-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-es-btn').addEventListener('click', closeModal);
  document.getElementById('edit-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/students/${student.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: document.getElementById('es-name').value,
          phone: document.getElementById('es-phone').value,
          groupId: document.getElementById('es-group').value
        })
      });
      closeModal();
      showToast('O\'quvchi ma\'lumotlari yangilandi');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function openReceiptModal(payment) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div id="printable-receipt" class="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center space-y-4">
          <div class="text-xl font-extrabold tracking-widest text-indigo-900">EDUCONTROL</div>
          <div class="text-xs text-slate-500">To‘lov kvitansiyasi</div>
          <div class="border-y border-slate-200 py-3 text-left text-sm space-y-1.5">
            <div class="flex justify-between"><span class="text-slate-500">Chek raqami:</span><span class="font-mono font-bold">${payment.receiptNo}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">O'quvchi:</span><span class="font-bold">${payment.studentName}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">Guruh:</span><span>${payment.groupName}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">To'lov usuli:</span><span>${payment.method}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">Sana:</span><span>${payment.date}</span></div>
            <div class="flex justify-between text-base pt-2 border-t border-slate-100"><span class="font-semibold">Summa:</span><span class="font-extrabold text-emerald-600">${formatSom(payment.amount)}</span></div>
          </div>
          <div class="flex justify-center py-2">
            ${generateQrSvg(verificationURL(payment.receiptNo), 124)}
          </div>
          <div class="text-[11px] text-slate-400">QR kod orqali kvitansiya yozuvini tekshiring</div>
        </div>
        <div class="flex gap-3 mt-5">
          <button id="print-receipt-btn" class="edu-btn flex-1 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700">Chop etish / PDF</button>
          <button id="close-receipt-btn" class="edu-btn px-4 py-2.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Yopish</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('print-receipt-btn').addEventListener('click', () => window.print());
  document.getElementById('close-receipt-btn').addEventListener('click', closeModal);
}

// ==================== 6. DAVOMAT NAZORATI ====================
function renderAttendance(container) {
  const groups =
    state.user.role === 'teacher'
      ? state.data.groups.filter((g) => g.teacherId === state.user.id)
      : state.data.groups;

  const selectedGroupId =
    state.selectedAttendanceGroupId && groups.some((g) => g.id === state.selectedAttendanceGroupId)
      ? state.selectedAttendanceGroupId
      : groups[0]?.id || '';
  state.selectedAttendanceGroupId = selectedGroupId;

  const selectedDate = state.selectedAttendanceDate || todayISO();
  const groupStudents = state.data.users.filter((u) => u.role === 'student' && u.groupId === selectedGroupId);

  container.eduHTML = `
    <div class="mb-4">
      <h2 class="text-2xl font-bold text-slate-900">Davomat Nazorati</h2>
      <p class="text-sm text-slate-500">Guruh o'quvchilari uchun tezkor davomat belgilash va ota-onalarni avtomatik xabardor qilish</p>
    </div>

    <div class="mb-6 p-3.5 rounded-xl bg-indigo-50/90 border border-indigo-200 flex items-center gap-3 text-xs text-indigo-900">
      <span class="text-base">ℹ️</span>
      <span>
        Dars guruhi va sanani tanlab, har bir o‘quvchining davomatini belgilang.
      </span>
    </div>

    <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Dars guruhini tanlang</label>
          <select id="att-group-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium">
            ${groups.map((g) => `<option value="${g.id}" ${g.id === selectedGroupId ? 'selected' : ''}>${g.name} (${g.time})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Sana</label>
          <input id="att-date-input" type="date" value="${selectedDate}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium" />
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="p-3.5">O'quvchi</th>
              <th class="p-3.5">Telefon</th>
              <th class="p-3.5">Holat (${selectedDate})</th>
              <th class="p-3.5">Izoh</th>
              <th class="p-3.5 text-right">Tezkor Belgilash</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${
              groupStudents.length > 0
                ? groupStudents
                    .map((st) => {
                      const rec = state.data.attendanceRecords.find(
                        (r) => r.date === selectedDate && r.groupId === selectedGroupId && r.studentId === st.id
                      );
                      const badge = rec
                        ? rec.status === 'Keldi'
                          ? 'bg-emerald-100 text-emerald-700'
                          : rec.status === 'Kechikdi'
                          ? 'bg-amber-100 text-amber-700'
                          : rec.status === 'Sababli'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-500';
                      return `
                      <tr class="hover:bg-slate-50/80 transition">
                        <td class="p-3.5 font-semibold text-slate-900">${st.name}</td>
                        <td class="p-3.5 text-xs text-slate-500">${st.phone || '-'}</td>
                        <td class="p-3.5">
                          <span class="px-2.5 py-1 rounded-full text-xs font-bold ${badge}">
                            ${rec ? `${rec.status} (${rec.time})` : 'Belgilanmagan'}
                          </span>
                        </td>
                        <td class="p-3.5 text-xs text-slate-600 max-w-[200px]">${rec?.reason ? rec.reason : '-'}</td>
                        <td class="p-3.5">
                          <div class="flex flex-wrap justify-end gap-1.5">
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Keldi" class="manual-att-btn edu-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition">Keldi</button>
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Kechikdi" class="manual-att-btn edu-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition">Kechikdi</button>
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Kelmadi" class="manual-att-btn edu-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition">Kelmadi</button>
                            <button data-st-id="${st.id}" data-st-name="${st.name}" data-status="Sababli" class="manual-att-btn edu-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition">Sababli</button>
                          </div>
                        </td>
                      </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="5" class="p-6 text-center text-xs text-slate-400">Ushbu guruhda o\'quvchilar mavjud emas</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('att-group-select').addEventListener('change', (e) => {
    state.selectedAttendanceGroupId = e.target.value;
    render();
  });

  document.getElementById('att-date-input').addEventListener('change', (e) => {
    state.selectedAttendanceDate = e.target.value || todayISO();
    render();
  });

  document.querySelectorAll('.manual-att-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const studentId = btn.dataset.stId;
      const studentName = btn.dataset.stName;
      const status = btn.dataset.status;

      if (status === 'Sababli') {
        openSababliReasonModal(selectedGroupId, studentId, studentName, selectedDate);
        return;
      }

      try {
        const res = await api('/api/attendance/manual', {
          method: 'POST',
          body: JSON.stringify({
            groupId: selectedGroupId,
            studentId,
            status,
            reason: '',
            date: selectedDate
          })
        });
        showToast(
          res.autoNotified
            ? `${studentName}: "${status}" saqlandi va Telegram jurnaliga ota-ona xabarnomasi yozildi!`
            : `${studentName}: "${status}" deb belgilandi`
        );
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

function openSababliReasonModal(groupId, studentId, studentName, date) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <h3 class="text-lg font-bold text-slate-900">Sababli izoh kiritish</h3>
          <button id="close-sababli-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-600">✕</button>
        </div>
        <form id="sababli-form" class="space-y-4">
          <div class="text-sm text-slate-600">
            O'quvchi: <span class="font-bold text-slate-900">${studentName}</span> (${date})
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Darsga kelmaslik sababi *</label>
            <textarea id="sababli-reason-input" rows="3" required placeholder="Masalan: Shifokor ko'rigida, oilaviy tadbir yoki ota-onasi ogohlantirdi..." class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-600"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancel-sababli-btn" class="edu-btn px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="edu-btn px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl shadow">Sababli deb saqlash</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('close-sababli-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-sababli-btn').addEventListener('click', closeModal);
  document.getElementById('sababli-reason-input').focus();

  document.getElementById('sababli-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const reason = document.getElementById('sababli-reason-input').value.trim();
    try {
      await api('/api/attendance/manual', {
        method: 'POST',
        body: JSON.stringify({
          groupId,
          studentId,
          status: 'Sababli',
          reason,
          date
        })
      });
      closeModal();
      showToast(`${studentName}: "Sababli" deb saqlandi`);
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ==================== 7. O'QITUVCHILAR OYLIGI (KPI) ====================
function renderPayroll(container) {
  const teachers =
    state.user.role === 'teacher'
      ? state.data.users.filter((u) => u.id === state.user.id)
      : state.data.users.filter((u) => u.role === 'teacher' && !u.archived);

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">O'qituvchilar Oyligi (KPI)</h2>
      <p class="text-sm text-slate-500">Guruh tushumidan foiz ulushi + o‘tilgan darslar + bonus</p>
    </div>
    ${monthPicker()}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      ${teachers
        .map((t) => {
          const teacherGroups = state.data.groups.filter((g) => g.teacherId === t.id);
          const monthly = state.user.role === 'teacher'
            ? state.data.payrollByMonth?.[state.month] || payrollFor(state.data, t, state.month)
            : payrollFor(state.data, t, state.month);
          const { revenue: collectedRevenue, share: shareAmount, total: totalSalary } = monthly;

          return `
          <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-lg font-bold text-slate-900">${t.name}</h3>
                <div class="text-xs text-indigo-600 font-semibold">${t.subject || 'O\'qituvchi'} • Guruhlar: ${teacherGroups.length} ta</div>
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
                <div class="text-slate-400">Foiz ulushi (${monthly.rate}%)</div>
                <div class="font-bold text-indigo-600 mt-0.5">${formatSom(shareAmount)}</div>
              </div>
              <div>
                <div class="text-slate-400">Darslar + Bonus</div>
                <div class="font-bold text-slate-800 mt-0.5">${formatSom(monthly.lessonsPay + monthly.bonus)}</div>
              </div>
            </div>
            ${
              state.user.role === 'admin'
                ? `<form data-teacher-id="${t.id}" class="kpi-form grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    <div>
                      <label class="block text-[11px] text-slate-500">Foiz (%)</label>
                      <input name="sharePercent" type="number" value="${monthly.rate}" class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label class="block text-[11px] text-slate-500">Darslar soni</label>
                      <input name="lessonsCount" type="number" value="${monthly.lessonsCount}" class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label class="block text-[11px] text-slate-500">Bonus (so'm)</label>
                      <input name="bonus" type="number" value="${monthly.bonus}" class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <button type="submit" class="edu-btn col-span-3 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl transition">KPI parametrlarini yangilash</button>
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
            month: state.month, sharePercent: fd.get('sharePercent'),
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

// ==================== 8. XARAJATLAR VA SOF FOYDA ====================
function renderFinancePnL(container) {
  const { revenue: totalRevenue, expenses, payroll, profit: netProfit } = monthlyTotals(state.data, state.month);
  const totalExpenses = expenses + payroll;
  const maxVal = Math.max(totalRevenue, totalExpenses, Math.abs(netProfit), 1);

  const revPct = Math.round((totalRevenue / maxVal) * 100);
  const expPct = Math.round((totalExpenses / maxVal) * 100);
  const profitPct = Math.round((Math.max(0, netProfit) / maxVal) * 100);

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Moliya hisoboti</h2>
      <p class="text-sm text-slate-600">Tanlangan oy uchun o‘qituvchi oyligi: ${formatSom(payroll)}</p>
      <p class="text-sm text-slate-500">Tushum va xarajatlarni taqqoslash hamda sof foyda dinamikasi</p>
    </div>
    ${monthPicker()}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 flex flex-col justify-between">
        <h3 class="font-bold text-slate-900 mb-5">Moliyaviy Ko'rsatkichlar Taqqoslamasi</h3>
        <div class="space-y-5">
          <div>
            <div class="flex justify-between text-xs font-bold mb-1.5">
              <span class="text-slate-700">Umumiy Tushum</span>
              <span class="text-emerald-600">${formatSom(totalRevenue)}</span>
            </div>
            <div class="w-full h-4 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full bg-emerald-500 rounded-full transition-all duration-700" style="width: ${revPct}%"></div>
            </div>
          </div>
          <div>
            <div class="flex justify-between text-xs font-bold mb-1.5">
              <span class="text-slate-700">Jami Xarajatlar</span>
              <span class="text-rose-600">${formatSom(totalExpenses)}</span>
            </div>
            <div class="w-full h-4 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full bg-rose-500 rounded-full transition-all duration-700" style="width: ${expPct}%"></div>
            </div>
          </div>
          <div>
            <div class="flex justify-between text-xs font-bold mb-1.5">
              <span class="text-slate-700">Sof Foyda (P&L)</span>
              <span class="${netProfit >= 0 ? 'text-indigo-600' : 'text-rose-600'}">${formatSom(netProfit)}</span>
            </div>
            <div class="w-full h-4 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full bg-indigo-600 rounded-full transition-all duration-700" style="width: ${profitPct}%"></div>
            </div>
          </div>
        </div>
      </div>

      <form id="add-expense-form" class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-slate-900">Xarajat Qo'shish</h3>
        <select id="exp-category" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
          <option value="Ijara">Ijara</option>
          <option value="Reklama">Reklama</option>
          <option value="Soliq">Soliq</option>
          <option value="Kommunal">Kommunal</option>
          <option value="Boshqa">Boshqa</option>
        </select>
        <input id="exp-title" placeholder="Izoh (masalan: Ofis ijarasi)" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <input id="exp-amount" type="number" min="1000" placeholder="Summa (so'm)" required class="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
        <button type="submit" class="edu-btn w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl">Xarajatni kiritish</button>
      </form>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Kategoriya</th>
            <th class="p-4">Xarajat nomi</th>
            <th class="p-4">Sana</th>
            <th class="p-4">Summa</th>
            <th class="p-4 text-right">Amal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${state.data.expenses.filter((expense) => expense.date?.startsWith(state.month))
            .map(
              (e) => `
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-4"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold">${e.category}</span></td>
              <td class="p-4 font-medium">${e.title}</td>
              <td class="p-4 text-slate-500">${e.date}</td>
              <td class="p-4 font-bold text-rose-600">-${formatSom(e.amount)}</td>
              <td class="p-4 text-right">
                <button data-del-exp="${e.id}" class="del-exp-btn edu-btn px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-semibold">O'chirish</button>
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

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

  document.querySelectorAll('.del-exp-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/expenses/${btn.dataset.delExp}`, { method: 'DELETE' });
        showToast('Xarajat o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// ==================== 9. GURUHLAR JADVALI ====================
function renderTimetable(container) {
  const days = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">${state.user.role === 'admin' ? 'Guruhlar jadvali' : 'Shaxsiy dars jadvali'}</h2>
      <p class="text-sm text-slate-500">Xona va o'qituvchi bandligi kesishib qolishini avtomatik tekshiruvchi haftalik jadval</p>
    </div>
    ${
      state.user.role === 'admin'
        ? `<form id="add-timetable-form" class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 grid grid-cols-1 sm:grid-cols-5 gap-3">
            <select id="tt-day" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
              ${days.map((d) => `<option value="${d}">${d}</option>`).join('')}
            </select>
            <label class="text-sm">Vaqt<input id="tt-time" required placeholder="14:00 - 16:00" class="edu-field"></label>
            <label class="text-sm">Xona<input id="tt-room" required placeholder="1-xona" class="edu-field"></label>
            <select id="tt-group" class="px-3 py-2 text-sm border border-slate-200 rounded-xl">
              ${state.data.groups.filter((group) => !group.archived).map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}
            </select>
            <button type="submit" class="edu-btn py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl">+ Jadvalga qo'shish</button>
          </form>`
        : ''
    }
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${days
        .map((day) => {
          const slots = state.data.timetable.filter((slot) => slot.day === day && allowedGroupIds(state.data, state.user).has(slot.groupId));
          return `
          <div class="edu-card bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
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
                    <div class="p-3 rounded-xl bg-indigo-50/60 hover:bg-indigo-50 border border-indigo-100 transition">
                      <div class="flex justify-between items-center text-xs font-bold text-indigo-700">
                        <span>${s.time}</span>
                        <div class="flex items-center gap-1.5">
                          <span class="px-2 py-0.5 rounded bg-white text-slate-800 border border-slate-200">${s.room}</span>
                          ${
                            state.user.role === 'admin'
                              ? `<button data-del-tt="${s.id}" class="del-tt-btn px-1.5 py-0.5 rounded bg-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white transition">✕</button>`
                              : ''
                          }
                        </div>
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

  document.querySelectorAll('.del-tt-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/timetable/${btn.dataset.delTt}`, { method: 'DELETE' });
        showToast('Dars o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// ==================== 10. MOCK TESTLAR BAZASI (ADMIN & TEACHER) ====================
function renderTestsManager(container) {
  const tests = state.data.tests;

  container.eduHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Mock Testlar Bazasi</h2>
        <p class="text-sm text-slate-500">Darajali mock imtihonlar, javob izohlari va QR sertifikat mezonlarini boshqarish</p>
      </div>
      <button id="open-create-test-btn" class="edu-btn px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
        + Yangi Mock Test tuzish
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${tests
        .map((t) => {
          const group = state.data.groups.find((g) => g.id === t.groupId) || { name: 'Umumiy' };
          const level = t.difficulty || 'Intermediate';
          const avgPct =
            t.results.length > 0
              ? Math.round(
                  t.results.reduce((acc, r) => acc + Number(r.percentage ?? Math.round((r.score / r.total) * 100)), 0) /
                    t.results.length
                )
              : 0;
          return `
          <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div class="flex justify-between items-start gap-2">
              <div>
                <div class="flex items-center gap-2 mb-1.5">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getDifficultyBadgeClass(level)}">${level}</span>
                  <span class="text-xs text-slate-400">O'tish bali: ${t.passingScorePercent || 80}%</span>
                </div>
                <h3 class="font-bold text-lg text-slate-900">${t.title}</h3>
                <div class="text-xs text-indigo-600 font-semibold mt-0.5">${group.name} • ${t.questions.length} ta savol • ${t.durationMinutes} daqiqa</div>
              </div>
              <button data-del-test="${t.id}" class="del-test-btn edu-btn px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-semibold">O'chirish</button>
            </div>

            <div class="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div>
                <span class="text-slate-400">Urinishlar soni:</span>
                <span class="font-bold text-slate-800 ml-1">${t.results.length} ta</span>
              </div>
              <div>
                <span class="text-slate-400">O'rtacha natija:</span>
                <span class="font-bold text-indigo-600 ml-1">${avgPct}%</span>
              </div>
            </div>

            <div class="border-t border-slate-100 pt-3">
              <div class="text-xs font-semibold text-slate-500 mb-2">Topshirgan o'quvchilar (${t.results.length}):</div>
              ${
                t.results.length > 0
                  ? t.results
                      .map((r) => {
                        const pct = r.percentage ?? Math.round((r.score / r.total) * 100);
                        return `
                        <div class="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50 border border-slate-100 mb-1.5">
                          <div>
                            <span class="font-bold text-slate-800">${r.studentName}</span>
                            <span class="text-slate-400 ml-1.5">⏱ ${formatDuration(r.timeSpentSeconds)}</span>
                            ${r.violations > 0 ? `<span class="ml-1.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">⚠️ ${r.violations}/3</span>` : ''}
                          </div>
                          <div class="flex items-center gap-2">
                            <span class="font-bold text-emerald-600">${r.score}/${r.total} (${pct}%)</span>
                            ${
                              Array.isArray(r.answers)
                                ? `<button data-review-test="${t.id}" data-review-student="${r.studentId}" class="mgr-review-btn edu-btn px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-semibold hover:bg-indigo-200">Tahlil</button>`
                                : ''
                            }
                          </div>
                        </div>`;
                      })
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

  document.querySelectorAll('.del-test-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/tests/${btn.dataset.delTest}`, { method: 'DELETE' });
        showToast('Test o\'chirildi');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('.mgr-review-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = state.data.tests.find((t) => t.id === btn.dataset.reviewTest);
      const result = test?.results.find((r) => r.studentId === btn.dataset.reviewStudent);
      if (test && result) openAnswerReviewModal(test, result);
    });
  });
}

function parseBulkQuestions(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  // 1-usul: CSV / Excel (Tab, | yoki ;) jadval formatini tekshirish
  const isTableFormat = lines.some(
    (l) => !/^[A-Da-d][\)\.]\s/.test(l) && (l.includes('\t') || l.includes('|') || (l.match(/;/g) || []).length >= 5)
  );

  if (isTableFormat) {
    const parsedTable = [];
    lines.forEach((line, idx) => {
      const delim = line.includes('\t') ? '\t' : line.includes('|') ? '|' : ';';
      const cols = line.split(delim).map((c) => c.trim().replace(/^["']|["']$/g, ''));
      if (cols.length < 6) return;
      if (idx === 0 && /^(mavzu|topic|savol|question)$/i.test(cols[0])) return;

      let topic = 'Umumiy';
      let text = '';
      let opts = [];
      let ansRaw = '';
      let explanation = '';

      if (cols.length >= 7) {
        [topic, text, opts[0], opts[1], opts[2], opts[3], ansRaw, explanation] = cols;
      } else {
        [text, opts[0], opts[1], opts[2], opts[3], ansRaw] = cols;
      }

      if (!text || !opts[0] || !opts[1]) return;
      const cleanAns = String(ansRaw || 'A').trim().toUpperCase();
      const ansMap = { A: 0, '1': 0, B: 1, '2': 1, C: 2, '3': 2, D: 3, '4': 3 };
      const correctIndex = ansMap[cleanAns] !== undefined ? ansMap[cleanAns] : 0;

      parsedTable.push({
        topic: topic || 'Umumiy',
        text,
        options: [opts[0] || '', opts[1] || '', opts[2] || '—', opts[3] || '—'],
        correctIndex,
        explanation: explanation || ''
      });
    });
    if (parsedTable.length > 0) return parsedTable;
  }

  // 2-usul: Oddiy matn (Word / Telegram) formatini tahlil qilish
  const questions = [];
  let current = null;
  let pendingTopic = '';

  const letterToIdx = { A: 0, B: 1, C: 2, D: 3 };
  const numToIdx = { '1': 0, '2': 1, '3': 2, '4': 3 };

  for (const line of lines) {
    const topicMatch = line.match(/^(?:mavzu|topic|bo['‘’]?lim|section)\s*[:=\-]\s*(.+)$/i);
    if (topicMatch) {
      if (current && !current.options.some(Boolean)) {
        current.topic = topicMatch[1].trim();
      } else {
        pendingTopic = topicMatch[1].trim();
      }
      continue;
    }

    const ansMatch = line.match(/^(?:javob|to['‘’]?g['‘’]?ri(?:\s+javob)?|answer|ans|key)\s*[:=\-]\s*([A-Da-d1-4])/i);
    if (ansMatch && current) {
      const token = ansMatch[1].toUpperCase();
      current.correctIndex = letterToIdx[token] !== undefined ? letterToIdx[token] : numToIdx[token] ?? 0;
      continue;
    }

    const expMatch = line.match(/^(?:izoh|tushuntirish|explanation|note)\s*[:=\-]\s*(.+)$/i);
    if (expMatch && current) {
      current.explanation = expMatch[1].trim();
      continue;
    }

    const optMatch = line.match(/^(\*)?([A-Da-d])[\)\.\:\-]\s*(.+)$/);
    if (optMatch && current) {
      const hasLeadingStar = Boolean(optMatch[1]);
      const oIdx = letterToIdx[optMatch[2].toUpperCase()];
      let optText = optMatch[3].trim();
      const hasTrailingStar = /\*$/.test(optText) || /\((?:to['‘’]?g['‘’]?ri|correct)\)$/i.test(optText);

      if (hasLeadingStar || hasTrailingStar) {
        current.correctIndex = oIdx;
        optText = optText.replace(/\*$/, '').replace(/\((?:to['‘’]?g['‘’]?ri|correct)\)$/i, '').trim();
      }
      current.options[oIdx] = optText;
      continue;
    }

    // Yangi savol qatori
    if (current && current.text && current.options.filter(Boolean).length >= 2) {
      questions.push(current);
    }

    let cleanQ = line.replace(/^\d+[\.\)]\s*/, '').trim();
    let inlineTopic = pendingTopic || 'Umumiy';
    pendingTopic = '';

    const bracketTopic = cleanQ.match(/^\[([^\]]+)\]\s*(.+)$/);
    if (bracketTopic) {
      inlineTopic = bracketTopic[1].trim();
      cleanQ = bracketTopic[2].replace(/^\d+[\.\)]\s*/, '').trim();
    }

    current = {
      topic: inlineTopic,
      text: cleanQ,
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: ''
    };
  }

  if (current && current.text && current.options.filter(Boolean).length >= 2) {
    questions.push(current);
  }

  return questions.map((q) => ({
    ...q,
    options: [q.options[0] || '', q.options[1] || '', q.options[2] || '—', q.options[3] || '—']
  }));
}

function openCreateTestModal() {
  const modalRoot = document.getElementById('modal-root');
  let draftQuestions = [{ topic: 'Grammar', text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' }];
  let draftTitle = '';
  let draftGroupId = state.data.groups[0]?.id || '';
  let draftDifficulty = 'Intermediate';
  let draftDuration = 15;
  let draftPassPct = 80;
  let bulkPanelOpen = false;
  let bulkRawText = '';

  const SAMPLE_BULK_TEXT = `[Grammar] 1. She ___ to the university every morning by metro.
A) go
B) *goes
C) going
D) gone
Izoh: Present Simple 3-shaxs birlikda fe'lga -es qo'shiladi.

[Vocabulary] 2. Which word means "found everywhere"?
A) Rare
B) Temporary
C) Ubiquitous
D) Hidden
Javob: C
Izoh: "Ubiquitous" hamma joyda uchraydigan degan ma'noni bildiradi.`;

  function renderModal() {
    modalRoot.eduHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel modal-panel-wide p-6 md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200">
            <div>
              <h3 class="text-xl font-bold text-slate-900">Yangi Mock Test Tuzish</h3>
              <p class="text-xs text-slate-500 mt-0.5">Savollarni qo'lda kiriting yoki 30–50 ta savolni matn/CSV orqali bir bosishda import qiling</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="toggle-bulk-import-btn" class="edu-btn px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                bulkPanelOpen
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
              }">
                📥 Ommaviy import (Matn / CSV)
              </button>
              <button id="close-test-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-600">✕</button>
            </div>
          </div>

          ${
            bulkPanelOpen
              ? `<div class="mb-6 p-4 md:p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3 animate-page-enter">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 class="font-bold text-sm text-indigo-950">📥 Ommaviy Savollar Parseri (Word, Telegram, CSV/Excel)</h4>
                      <p class="text-[11px] text-indigo-800/80">
                        Matn formatida <code>[Mavzu] Savol</code>, <code>A) ... B) *To'g'ri</code> yoki jadvalda <code>Mavzu | Savol | A | B | C | D | Javob | Izoh</code> ko'rinishida joylang.
                      </p>
                    </div>
                    <button type="button" id="fill-bulk-sample-btn" class="edu-btn px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold">
                      ✨ Namunani qo'yish
                    </button>
                  </div>

                  <textarea id="bulk-import-textarea" rows="6" placeholder="Savollar matnini shu yerga nusxalab tashlang (Ctrl+V / Cmd+V)..." class="w-full p-3.5 text-xs font-mono bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600">${bulkRawText}</textarea>

                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-[11px] text-slate-500">To'g'ri javobni variant oldiga <b>*</b> qo'yib yoki <b>Javob: B</b> deb belgilang.</span>
                    <div class="flex flex-wrap gap-2">
                      <button type="button" id="bulk-append-btn" class="edu-btn px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold">
                        + Mavjudlariga qo'shish
                      </button>
                      <button type="button" id="bulk-replace-btn" class="edu-btn px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow">
                        ⚡ Tahlil qilish va yuklash
                      </button>
                    </div>
                  </div>
                </div>`
              : ''
          }

          <form id="create-test-form" class="space-y-5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-500 mb-1">Mock test sarlavhasi *</label>
                <input id="test-title-input" value="${draftTitle}" required placeholder="Masalan: IELTS Reading & Grammar Mock #3" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-500 mb-1">Guruh</label>
                <select id="test-group-input" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl">
                  ${state.data.groups.filter((group) => !group.archived).map((g) => `<option value="${g.id}" ${g.id === draftGroupId ? 'selected' : ''}>${g.name}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-500 mb-1">Qiyinlik darajasi</label>
                <select id="test-diff-input" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl">
                  <option value="Beginner" ${draftDifficulty === 'Beginner' ? 'selected' : ''}>Beginner (Boshlang'ich)</option>
                  <option value="Intermediate" ${draftDifficulty === 'Intermediate' ? 'selected' : ''}>Intermediate (O'rta)</option>
                  <option value="Pro" ${draftDifficulty === 'Pro' ? 'selected' : ''}>Pro (Murakkab)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-500 mb-1">Vaqt limiti (daqiqa)</label>
                <input id="test-dur-input" type="number" min="1" max="180" value="${draftDuration}" required class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-500 mb-1">QR Sertifikat o'tish bali (%)</label>
                <input id="test-pass-input" type="number" min="50" max="100" value="${draftPassPct}" required class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
              </div>
            </div>

            <div class="flex items-center justify-between pt-2">
              <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Savollar ro'yxati (${draftQuestions.length} ta)</span>
            </div>

            <div class="space-y-4">
              ${draftQuestions
                .map(
                  (q, qIdx) => `
                <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div class="flex flex-wrap justify-between items-center gap-2">
                    <div class="flex items-center gap-2">
                      <span class="text-xs font-bold text-indigo-600 uppercase">${qIdx + 1}-savol</span>
                      <input data-q-topic="${qIdx}" value="${q.topic || 'Umumiy'}" placeholder="Mavzu (Grammar...)" class="q-topic-input px-2.5 py-1 text-xs font-semibold border border-indigo-200 rounded-lg bg-white text-indigo-700 w-40" />
                    </div>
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
                  <input data-q-exp="${qIdx}" value="${q.explanation}" placeholder="💡 To'g'ri javob izohi (testdan keyingi tahlilda ko'rinadi, ixtiyoriy)..." class="q-exp-input w-full px-3 py-2 text-xs border border-indigo-200 rounded-xl bg-indigo-50/40" />
                </div>`
                )
                .join('')}
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button type="button" id="add-question-btn" class="edu-btn px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl">
                + Savol qo'shish
              </button>
              <div class="flex gap-2">
                <button type="button" id="cancel-test-btn" class="edu-btn px-4 py-2.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
                <button type="submit" class="edu-btn px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">Testni saqlash (${draftQuestions.length})</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;

    document.getElementById('close-test-modal').addEventListener('click', closeModal);
    document.getElementById('cancel-test-btn').addEventListener('click', closeModal);

    document.getElementById('toggle-bulk-import-btn').addEventListener('click', () => {
      bulkPanelOpen = !bulkPanelOpen;
      renderModal();
    });

    if (bulkPanelOpen) {
      const bulkArea = document.getElementById('bulk-import-textarea');
      bulkArea.addEventListener('input', (e) => {
        bulkRawText = e.target.value;
      });

      document.getElementById('fill-bulk-sample-btn').addEventListener('click', () => {
        bulkRawText = SAMPLE_BULK_TEXT;
        renderModal();
      });

      const runImport = (appendMode) => {
        const imported = parseBulkQuestions(bulkRawText);
        if (imported.length === 0) {
          showToast('Savollar topilmadi! Formatni tekshiring yoki namunadan foydalaning.', true);
          return;
        }
        if (appendMode) {
          const nonEmptyExisting = draftQuestions.filter((q) => q.text.trim() !== '');
          draftQuestions = [...nonEmptyExisting, ...imported];
        } else {
          draftQuestions = imported;
        }
        bulkPanelOpen = false;
        showToast(`${imported.length} ta savol muvaffaqiyatli import qilindi!`);
        renderModal();
      };

      document.getElementById('bulk-append-btn').addEventListener('click', () => runImport(true));
      document.getElementById('bulk-replace-btn').addEventListener('click', () => runImport(false));
    }

    document.getElementById('test-title-input').addEventListener('input', (e) => (draftTitle = e.target.value));
    document.getElementById('test-group-input').addEventListener('change', (e) => (draftGroupId = e.target.value));
    document.getElementById('test-diff-input').addEventListener('change', (e) => (draftDifficulty = e.target.value));
    document.getElementById('test-dur-input').addEventListener('input', (e) => (draftDuration = Number(e.target.value)));
    document.getElementById('test-pass-input').addEventListener('input', (e) => (draftPassPct = Number(e.target.value)));

    document.querySelectorAll('.q-topic-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        draftQuestions[Number(inp.dataset.qTopic)].topic = inp.value;
      });
    });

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

    document.querySelectorAll('.q-exp-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        draftQuestions[Number(inp.dataset.qExp)].explanation = inp.value;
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
      const lastTopic = draftQuestions[draftQuestions.length - 1]?.topic || 'Umumiy';
      draftQuestions.push({ topic: lastTopic, text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' });
      renderModal();
    });

    document.getElementById('create-test-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/tests', {
          method: 'POST',
          body: JSON.stringify({
            title: draftTitle,
            groupId: draftGroupId,
            teacherId: state.user.id,
            difficulty: draftDifficulty,
            durationMinutes: draftDuration,
            passingScorePercent: draftPassPct,
            questions: draftQuestions
          })
        });
        closeModal();
        showToast(`Yangi Mock Test (${draftQuestions.length} ta savol) saqlandi!`);
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  renderModal();
}

// ==================== 11. LEADERBOARD (TOP REYTING) ====================
function renderLeaderboard(container) {
  const tests = state.data.tests;
  const selectedTestId = state.leaderboardTestFilter;

  let entries = [];
  tests.forEach((t) => {
    if (selectedTestId !== 'all' && t.id !== selectedTestId) return;
    const group = state.data.groups.find((g) => g.id === t.groupId);
    (t.results || []).forEach((r) => {
      const pct = r.percentage ?? Math.round((r.score / (r.total || 1)) * 100);
      entries.push({
        ...r,
        percentage: pct,
        timeSpentSeconds: Number(r.timeSpentSeconds || 60),
        testTitle: t.title,
        difficulty: t.difficulty || 'Intermediate',
        groupName: group ? group.name : 'Umumiy'
      });
    });
  });

  entries.sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (b.score !== a.score) return b.score - a.score;
    return a.timeSpentSeconds - b.timeSpentSeconds;
  });

  const bestByStudent = new Map();
  for (const entry of entries) if (!bestByStudent.has(entry.studentId)) bestByStudent.set(entry.studentId, entry);
  const topEntries = [...bestByStudent.values()].slice(0, 15);

  container.eduHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">🏆 Mock-Lab Reyting (Leaderboard)</h2>
        <p class="text-sm text-slate-500">Eng yuqori ball va eng tezkor vaqt ko'rsatkichiga ega o'quvchilar jadvali</p>
      </div>
      <select id="lb-test-filter" class="px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 shadow-sm">
        <option value="all" ${selectedTestId === 'all' ? 'selected' : ''}>Barcha Mock testlar bo'yicha</option>
        ${tests.map((t) => `<option value="${t.id}" ${selectedTestId === t.id ? 'selected' : ''}>${t.title}</option>`).join('')}
      </select>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">O'rin</th>
            <th class="p-4">O'quvchi</th>
            <th class="p-4">Mock Test va Daraja</th>
            <th class="p-4">Natija</th>
            <th class="p-4">Sarflangan Vaqt</th>
            <th class="p-4">Sertifikat</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${
            topEntries.length > 0
              ? topEntries
                  .map((item, idx) => {
                    const medal =
                      idx === 0
                        ? '<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-extrabold">🥇</span>'
                        : idx === 1
                        ? '<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-extrabold">🥈</span>'
                        : idx === 2
                        ? '<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 text-orange-700 font-extrabold">🥉</span>'
                        : `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">${idx + 1}</span>`;
                    const isMe = state.user && item.studentId === state.user.id;
                    const lbGami = typeof computeStudentGamification === 'function' ? computeStudentGamification(item.studentId) : null;
                    const unlockedIcons = lbGami ? lbGami.badges.filter((b) => b.unlocked).map((b) => b.icon).join(' ') : '';
                    return `
                    <tr class="${isMe ? 'bg-indigo-50/60' : 'hover:bg-slate-50/80'} transition">
                      <td class="p-4">${medal}</td>
                      <td class="p-4">
                        <div class="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>${item.studentName}</span>
                          ${unlockedIcons ? `<span class="text-xs" title="Qo'lga kiritilgan nishonlar">${unlockedIcons}</span>` : ''}
                          ${isMe ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-600 text-white">Siz</span>' : ''}
                        </div>
                        <div class="text-xs text-slate-500">${item.groupName}</div>
                      </td>
                      <td class="p-4">
                        <div class="font-semibold text-slate-800">${item.testTitle}</div>
                        <span class="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getDifficultyBadgeClass(item.difficulty)}">${item.difficulty}</span>
                      </td>
                      <td class="p-4">
                        <span class="font-extrabold text-emerald-600">${item.score}/${item.total}</span>
                        <span class="ml-1.5 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">${item.percentage}%</span>
                      </td>
                      <td class="p-4 font-mono text-xs font-bold text-slate-700">⏱ ${formatDuration(item.timeSpentSeconds)}</td>
                      <td class="p-4">
                        ${
                          item.certNo
                            ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">🎓 ${item.certNo}</span>`
                            : '<span class="text-xs text-slate-400">—</span>'
                        }
                      </td>
                    </tr>`;
                  })
                  .join('')
              : '<tr><td colspan="6" class="p-8 text-center text-xs text-slate-400">Hali reyting natijalari mavjud emas</td></tr>'
          }
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('lb-test-filter').addEventListener('change', (e) => {
    state.leaderboardTestFilter = e.target.value;
    render();
  });
}

// ==================== 12. TELEGRAM BOT ====================
function renderTeacherHome(container) {
  const myGroups = state.data.groups.filter((g) => g.teacherId === state.user.id);
  container.eduHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Xush kelibsiz, ${state.user.name}!</h2>
        <p class="text-sm text-slate-500">Guruhlaringiz, davomat belgilash va mock test boshqaruvi</p>
      </div>
      <button id="teacher-att-shortcut" class="edu-btn px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
        📋 Davomat Nazoratini Ochish
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${myGroups
        .map((g) => {
          const count = state.data.users.filter((u) => u.role === 'student' && u.groupId === g.id).length;
          return `
          <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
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
  document.getElementById('teacher-att-shortcut').addEventListener('click', () => {
    state.activeTab = 'attendance';
    render();
  });
}

function computeStudentGamification(studentId) {
  const student = state.data.users.find((u) => u.id === studentId);
  const fin = student ? getStudentFinance(student) : { isPaid: false };

  // 1. Davomat Streak hisoblash (xronologik tartibda)
  const records = state.data.attendanceRecords
    .filter((a) => a.studentId === studentId)
    .slice()
    .sort((a, b) => (a.date + ' ' + (a.time || '')).localeCompare(b.date + ' ' + (b.time || '')));

  let currentStreak = 0;
  let bestStreak = 0;
  let presentLessons = 0;

  records.forEach((r) => {
    if (r.status === 'Keldi' || r.status === 'Kechikdi') {
      presentLessons++;
      currentStreak++;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
    } else if (r.status === 'Sababli') {
      // Sababli dars streakni uzmaydi, lekin oshirmaydi ham
    } else {
      currentStreak = 0;
    }
  });

  const attendanceRate = records.length > 0 ? Math.round((presentLessons / records.length) * 100) : 100;
  const recentHistory = records.slice(-7);

  // 2. Mock-Lab natijalari tahlili
  const mockResults = [];
  state.data.tests.forEach((t) => {
    const res = (t.results || []).find((r) => r.studentId === studentId);
    if (res) {
      const pct = res.percentage ?? Math.round((res.score / (res.total || 1)) * 100);
      const maxSeconds = Math.max(60, Number(t.durationMinutes || 15) * 60);
      mockResults.push({
        test: t,
        result: res,
        pct,
        isSpeedrun: pct >= 85 && Number(res.timeSpentSeconds || maxSeconds) <= maxSeconds * 0.5,
        isClean: Number(res.violations || 0) === 0
      });
    }
  });

  const highScoreMocks = mockResults.filter((m) => m.pct >= 85).length;
  const perfectMocks = mockResults.filter((m) => m.pct === 100).length;
  const speedrunMocks = mockResults.filter((m) => m.isSpeedrun).length;
  const cleanMocks = mockResults.filter((m) => m.isClean).length;

  // 3. 6 ta Yutuq Nishonlari (Badges)
  const badges = [
    {
      id: 'streak_3',
      icon: '🔥',
      title: 'Intizomli O\'quvchi',
      desc: 'Ketma-ket 3 ta darsni qoldirmasdan qatnashish',
      unlocked: bestStreak >= 3 || currentStreak >= 3,
      progressText: `${Math.min(Math.max(currentStreak, bestStreak), 3)}/3 dars`,
      progressPct: Math.min(100, Math.round((Math.max(currentStreak, bestStreak) / 3) * 100)),
      color: 'from-amber-500 to-orange-600'
    },
    {
      id: 'speedrunner',
      icon: '⚡',
      title: 'Speedrunner',
      desc: 'Mock testni ajratilgan vaqtning yarmidan tez va 85%+ ball bilan tugatish',
      unlocked: speedrunMocks >= 1,
      progressText: speedrunMocks >= 1 ? 'Bajarildi' : '0/1 tezkor mock',
      progressPct: speedrunMocks >= 1 ? 100 : 0,
      color: 'from-sky-500 to-indigo-600'
    },
    {
      id: 'sniper_100',
      icon: '🎯',
      title: '100% Snayper',
      desc: 'Istalgan Mock-Lab imtihonida barcha savollarga to\'g\'ri javob berish',
      unlocked: perfectMocks >= 1,
      progressText: perfectMocks >= 1 ? `${perfectMocks} marta 100%` : '0/1 mukammal natija',
      progressPct: perfectMocks >= 1 ? 100 : 0,
      color: 'from-emerald-500 to-teal-600'
    },
    {
      id: 'mock_champ',
      icon: '🏆',
      title: 'Mock Chempioni',
      desc: '3 ta mock testda 85% va undan yuqori natija ko\'rsatish',
      unlocked: highScoreMocks >= 3,
      progressText: `${Math.min(highScoreMocks, 3)}/3 ta mock (85%+)`,
      progressPct: Math.min(100, Math.round((highScoreMocks / 3) * 100)),
      color: 'from-violet-500 to-purple-600'
    },
    {
      id: 'fair_play',
      icon: '🛡️',
      title: 'Halol Ishtirokchi',
      desc: 'Anti-cheat qoidabuzarligisiz (0/3) mock imtihon topshirish',
      unlocked: cleanMocks >= 1,
      progressText: cleanMocks >= 1 ? `${cleanMocks} ta toza imtihon` : '0/1 imtihon',
      progressPct: cleanMocks >= 1 ? 100 : 0,
      color: 'from-indigo-500 to-blue-600'
    },
    {
      id: 'vip_payer',
      icon: '💎',
      title: 'Mas\'uliyatli Talaba',
      desc: 'Joriy oy uchun kurs to\'lovini to\'liq amalga oshirish',
      unlocked: Boolean(fin.isPaid),
      progressText: fin.isPaid ? 'To\'langan' : 'To\'lov kutilmoqda',
      progressPct: fin.isPaid ? 100 : 30,
      color: 'from-pink-500 to-rose-600'
    }
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const xp = presentLessons * 20 + mockResults.length * 50 + highScoreMocks * 40 + perfectMocks * 30 + unlockedCount * 50;
  const level = Math.floor(xp / 200) + 1;
  const xpInLevel = xp % 200;
  const xpProgressPct = Math.round((xpInLevel / 200) * 100);

  return {
    currentStreak,
    bestStreak,
    presentLessons,
    totalLessons: records.length,
    attendanceRate,
    recentHistory,
    badges,
    unlockedCount,
    xp,
    level,
    xpInLevel,
    xpProgressPct
  };
}

function renderStudentHome(container) {
  const student = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const fin = getStudentFinance(student);
  const group = state.data.groups.find((g) => g.id === student.groupId) || { name: 'Guruh biriktirilmagan', time: '-' };
  const myAttendance = state.data.attendanceRecords.filter((a) => a.studentId === student.id);
  const gami = computeStudentGamification(student.id);

  const myCerts = [];
  state.data.tests.forEach((t) => {
    const res = (t.results || []).find((r) => r.studentId === student.id && r.certNo);
    if (res) myCerts.push({ test: t, result: res });
  });

  container.eduHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-2.5">
          <h2 class="text-2xl font-bold text-slate-900">Salom, ${student.name}!</h2>
          <span class="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-extrabold shadow-sm">
            ⭐ Level ${gami.level} • ${gami.xp} XP
          </span>
        </div>
        <p class="text-sm text-slate-500 mt-0.5">Shaxsiy kabinet, davomat streak, yutuq nishonlari va QR sertifikatlar</p>
      </div>
      <button id="go-tests-btn" class="edu-btn px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
        ✍️ Mock-Lab Testlarga O'tish
      </button>
    </div>

    <!-- Davomat Streak + XP Progress Banner -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
      <div class="lg:col-span-7 edu-card bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-indigo-500/30 shadow-lg flex flex-col justify-between space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3.5">
            <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-3xl shadow-lg shadow-orange-600/30">
              🔥
            </div>
            <div>
              <div class="text-xs uppercase tracking-wider text-indigo-300 font-bold">Davomat Streak Hisoblagichi</div>
              <div class="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                ${gami.currentStreak} dars ketma-ket
              </div>
            </div>
          </div>
          <div class="flex gap-3 text-right">
            <div class="px-3 py-2 rounded-xl bg-white/10 border border-white/10">
              <div class="text-[10px] text-indigo-200 uppercase">Eng yaxshi rekord</div>
              <div class="text-sm font-extrabold text-amber-300">🏅 ${gami.bestStreak} dars</div>
            </div>
            <div class="px-3 py-2 rounded-xl bg-white/10 border border-white/10">
              <div class="text-[10px] text-indigo-200 uppercase">Davomat foizi</div>
              <div class="text-sm font-extrabold text-emerald-300">${gami.attendanceRate}%</div>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div class="text-xs text-slate-300">
            So'nggi darslar dinamikasi:
          </div>
          <div class="flex items-center gap-1.5">
            ${
              gami.recentHistory.length > 0
                ? gami.recentHistory
                    .map((h) => {
                      const isOk = h.status === 'Keldi' || h.status === 'Kechikdi';
                      const isExcused = h.status === 'Sababli';
                      return `<span title="${h.date}: ${h.status}" class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold ${
                        isOk
                          ? 'bg-emerald-500 text-white'
                          : isExcused
                          ? 'bg-sky-500 text-white'
                          : 'bg-rose-500 text-white'
                      }">${isOk ? '✓' : isExcused ? 'S' : '✕'}</span>`;
                    })
                    .join('')
                : '<span class="text-xs text-slate-400">Hali dars qaydlari yo\'q</span>'
            }
          </div>
        </div>
      </div>

      <div class="lg:col-span-5 edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-xs font-bold uppercase text-slate-400">Akademik Daraja</div>
            <div class="text-xl font-extrabold text-slate-900 mt-0.5">Level ${gami.level}</div>
          </div>
          <div class="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold">
            🎖️ ${gami.unlockedCount} / ${gami.badges.length} nishon
          </div>
        </div>

        <div>
          <div class="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
            <span>Keyingi darajagacha (Level ${gami.level + 1})</span>
            <span class="text-indigo-600 font-bold">${gami.xpInLevel} / 200 XP</span>
          </div>
          <div class="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r from-indigo-600 to-sky-500 rounded-full transition-all duration-700" style="width: ${gami.xpProgressPct}%"></div>
          </div>
        </div>

        <div class="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
          💡 Har bir darsga kelish <b>+20 XP</b>, Mock test topshirish <b>+50 XP</b>, yangi nishon ochish <b>+50 XP</b> beradi.
        </div>
      </div>
    </div>

    <!-- Yutuq Nishonlari (Badges) Vitrinasi -->
    <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-6">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 class="font-bold text-slate-900">🎖️ Yutuq Nishonlari (Badges)</h3>
          <p class="text-xs text-slate-500">Dars intizomi va Mock-Lab natijalari orqali ochiladigan maxsus unvonlar</p>
        </div>
        <span class="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
          Ochilgan: ${gami.unlockedCount} ta
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        ${gami.badges
          .map(
            (b) => `
          <div class="edu-card p-4 rounded-2xl border transition ${
            b.unlocked
              ? 'bg-gradient-to-br from-white to-indigo-50/40 border-indigo-200 shadow-sm'
              : 'bg-slate-50/70 border-slate-200/80 opacity-75'
          }">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
                b.unlocked ? `bg-gradient-to-br ${b.color} text-white shadow` : 'bg-slate-200 text-slate-500 grayscale'
              }">
                ${b.icon}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1">
                  <div class="font-bold text-sm text-slate-900 truncate">${b.title}</div>
                  ${
                    b.unlocked
                      ? '<span class="shrink-0 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">✓ Ochilgan</span>'
                      : '<span class="shrink-0 px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">🔒 Qulf</span>'
                  }
                </div>
                <p class="text-[11px] text-slate-500 leading-snug mt-1">${b.desc}</p>
                <div class="mt-2.5">
                  <div class="flex justify-between text-[10px] font-bold mb-1 ${b.unlocked ? 'text-indigo-600' : 'text-slate-500'}">
                    <span>Holat</span>
                    <span>${b.progressText}</span>
                  </div>
                  <div class="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                    <div class="h-full ${b.unlocked ? 'bg-emerald-500' : 'bg-indigo-400'} rounded-full transition-all duration-500" style="width: ${b.progressPct}%"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
      <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
        <div class="text-xs font-bold uppercase text-indigo-600 mb-3">O'quvchi ID Ruxsatnomasi</div>
        <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3">
          <div class="font-mono text-indigo-900">${escapeHTML(student.id)}</div>
        </div>
        <div class="font-bold text-slate-900">${student.name}</div>
        <div class="text-xs text-slate-500">${group.name}</div>
      </div>
      <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm md:col-span-2 space-y-4">
        <h3 class="font-bold text-slate-900">Mening Ma'lumotlarim</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div class="p-3.5 rounded-xl bg-slate-50">
            <div class="text-xs text-slate-400">Guruh va Vaqt</div>
            <div class="font-bold text-slate-800 mt-0.5">${group.name} (${group.time})</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50">
            <div class="text-xs text-slate-400">To'lov Holati</div>
            <div class="font-bold ${fin.isPaid ? 'text-emerald-600' : 'text-rose-600'} mt-0.5">
              ${fin.isPaid ? 'To\'langan' : `Qarzdorlik: ${formatSom(fin.debt)}`}
            </div>
          </div>
          <div class="p-3.5 rounded-xl bg-indigo-50/70">
            <div class="text-xs text-indigo-500">QR Sertifikatlar</div>
            <div class="font-bold text-indigo-700 mt-0.5">${myCerts.length} ta sertifikat</div>
          </div>
        </div>

        ${
          myCerts.length > 0
            ? `<div>
                <h4 class="font-semibold text-sm text-slate-800 mb-2">🎓 Qo'lga kiritilgan Sertifikatlar</h4>
                <div class="flex flex-wrap gap-2">
                  ${myCerts
                    .map(
                      (item) => `
                    <button data-open-cert-test="${item.test.id}" class="profile-cert-btn edu-btn px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 transition">
                      🎓 ${item.test.title} (${item.result.percentage}%) — Ochish
                    </button>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div>
          <h4 class="font-semibold text-sm text-slate-800 mb-2">Mening Davomat Tarixim (${myAttendance.length} ta dars)</h4>
          <div class="space-y-2 max-h-48 overflow-y-auto">
            ${
              myAttendance.length > 0
                ? myAttendance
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
                    .join('')
                : '<div class="text-xs text-slate-400">Hali davomat qaydlari mavjud emas</div>'
            }
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('go-tests-btn').addEventListener('click', () => {
    state.activeTab = 'student_tests';
    render();
  });

  document.querySelectorAll('.profile-cert-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = state.data.tests.find((t) => t.id === btn.dataset.openCertTest);
      const result = test?.results.find((r) => r.studentId === student.id);
      if (test && result) openCertificateModal(test, result);
    });
  });
}

// ==================== 14. MOCK-LAB STUDENT CATALOG & EXAM ====================
function renderStudentTests(container) {
  const student = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const q = state.mockSearch.trim().toLowerCase();

  const filteredTests = state.data.tests.filter((t) => {
    const level = t.difficulty || 'Intermediate';
    const matchDiff = state.mockDifficultyFilter === 'all' || level === state.mockDifficultyFilter;
    const matchSearch = !q || t.title.toLowerCase().includes(q);
    return matchDiff && matchSearch;
  });

  container.eduHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Mock-Lab Imtihon Katalogi</h2>
        <p class="text-sm text-slate-500">Jonli taymer, savollar xaritasi, xatolar tahlili va QR sertifikatli mock testlar</p>
      </div>
      <button id="go-lb-btn" class="edu-btn px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition">
        🏆 Top Reytingni Ko'rish
      </button>
    </div>

    <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-3">
      <input id="mock-search-input" type="text" value="${state.mockSearch}" placeholder="🔍 Mock test nomi bo'yicha qidirish..." class="w-full sm:w-72 px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600" />
      <div class="flex flex-wrap gap-1.5">
        ${['all', 'Beginner', 'Intermediate', 'Pro']
          .map(
            (lvl) => `
          <button data-diff="${lvl}" class="mock-diff-btn edu-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              state.mockDifficultyFilter === lvl
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }">
            ${lvl === 'all' ? 'Barcha darajalar' : lvl}
          </button>`
          )
          .join('')}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${
        filteredTests.length > 0
          ? filteredTests
              .map((t) => {
                const prev = t.results.find((r) => r.studentId === student.id);
                const level = t.difficulty || 'Intermediate';
                const passPct = t.passingScorePercent || 80;
                const prevPct = prev ? (prev.percentage ?? Math.round((prev.score / prev.total) * 100)) : 0;
                const group = state.data.groups.find((g) => g.id === t.groupId);

                return `
                <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                  <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-bold border ${getDifficultyBadgeClass(level)}">${level}</span>
                      <span class="text-xs font-semibold text-slate-400">${group ? group.name : 'Umumiy'}</span>
                    </div>
                    <h3 class="font-bold text-lg text-slate-900">${t.title}</h3>
                    <div class="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>❓ <b>${t.questions.length}</b> savol</span>
                      <span>⏱ <b>${t.durationMinutes}</b> daqiqa</span>
                      <span>🎓 Sertifikat: <b>${passPct}%+</b></span>
                    </div>

                    ${
                      prev
                        ? `<div class="p-3.5 rounded-xl ${
                            prevPct >= passPct ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'
                          } border text-xs space-y-1">
                            <div class="flex justify-between font-bold">
                              <span>Oxirgi natija: ${prev.score} / ${prev.total} ball (${prevPct}%)</span>
                              <span>⏱ ${formatDuration(prev.timeSpentSeconds)}</span>
                            </div>
                            <div class="text-[11px] opacity-80">Sana: ${prev.date}</div>
                          </div>`
                        : ''
                    }
                  </div>

                  <div class="pt-2 space-y-2">
                    <button data-take-test="${t.id}" class="take-test-btn edu-btn w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition">
                      ${prev ? '↻ Qayta mock topshirish' : '▶ Mock testni boshlash'}
                    </button>
                    ${
                      prev
                        ? `<div class="grid grid-cols-${prev.certNo ? '2' : '1'} gap-2">
                            <button data-review-test="${t.id}" class="open-review-btn edu-btn py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition">
                              📊 Xatolar tahlili
                            </button>
                            ${
                              prev.certNo
                                ? `<button data-cert-test="${t.id}" class="open-cert-btn edu-btn py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition">
                                    🎓 QR Sertifikat
                                  </button>`
                                : ''
                            }
                          </div>`
                        : ''
                    }
                  </div>
                </div>`;
              })
              .join('')
          : '<div class="col-span-2 bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-400">Tanlangan filtr bo\'yicha mock testlar topilmadi</div>'
      }
    </div>
  `;

  document.getElementById('go-lb-btn').addEventListener('click', () => {
    state.activeTab = 'leaderboard';
    render();
  });

  const searchInp = document.getElementById('mock-search-input');
  searchInp.addEventListener('input', () => {
    state.mockSearch = searchInp.value;
    render();
    const restored = document.getElementById('mock-search-input');
    if (restored) {
      restored.focus();
      restored.setSelectionRange(restored.value.length, restored.value.length);
    }
  });

  document.querySelectorAll('.mock-diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mockDifficultyFilter = btn.dataset.diff;
      render();
    });
  });

  document.querySelectorAll('.take-test-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = state.data.tests.find((t) => t.id === btn.dataset.takeTest);
      if (test) openTakeTestModal(test);
    });
  });

  document.querySelectorAll('.open-review-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = state.data.tests.find((t) => t.id === btn.dataset.reviewTest);
      const result = test?.results.find((r) => r.studentId === student.id);
      if (test && result) loadStudentReview(test.id, result);
    });
  });

  document.querySelectorAll('.open-cert-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = state.data.tests.find((t) => t.id === btn.dataset.certTest);
      const result = test?.results.find((r) => r.studentId === student.id);
      if (test && result) openCertificateModal(test, result);
    });
  });
}

// ==================== JONLI TAYMER, SHUFFLE VA ANTI-CHEAT (MOCK EXAM UI) ====================
async function openTakeTestModal(test) {
  clearExamTimer();
  const totalSeconds = Math.max(60, Number(test.durationMinutes || 15) * 60);
  let attempt;
  try {
    attempt = DEMO ? { token: makeId('attempt'), deadline: Date.now() + totalSeconds * 1000 }
      : await api(`/api/tests/${test.id}/start`, { method: 'POST', body: '{}' });
  } catch (error) { showToast(error.message, true); return; }
  const modalRoot = document.getElementById('modal-root');
  const draftKey = `edu_mock_draft_${test.id}_${state.user.id}`;

  const defaultQuestionOrder = shuffleArray(test.questions.map((_, i) => i));
  const defaultOptionOrders = defaultQuestionOrder.map((origQIdx) =>
    shuffleArray(test.questions[origQIdx].options.map((_, i) => i))
  );

  let examState = {
    currentIdx: 0,
    questionOrder: defaultQuestionOrder,
    optionOrders: defaultOptionOrders,
    answers: Array(test.questions.length).fill(null),
    flagged: Array(test.questions.length).fill(false),
    token: attempt.token,
    deadline: attempt.deadline,
    remainingSeconds: Math.ceil((attempt.deadline - Date.now()) / 1000),
    violations: 0
  };

  try {
    const saved = sessionStorage.getItem(draftKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (
        Array.isArray(parsed.answers) &&
        parsed.answers.length === test.questions.length &&
        Array.isArray(parsed.questionOrder) &&
        parsed.questionOrder.length === test.questions.length &&
        Array.isArray(parsed.optionOrders) &&
        parsed.optionOrders.length === test.questions.length &&
        (DEMO || parsed.token === attempt.token) && parsed.deadline > Date.now()
      ) {
        examState = parsed;
      }
    }
  } catch (e) {}

  function persistDraft() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(examState));
    } catch (e) {}
  }

  let isSubmitting = false;

  async function finalizeExam(isAutoTimeout = false) {
    if (isSubmitting) return;
    isSubmitting = true;
    clearExamTimer();

    const timeSpentSeconds = Math.max(1, totalSeconds - examState.remainingSeconds);
    const normalizedAnswers = test.questions.map((_, origIdx) => {
      const dispIdx = examState.questionOrder.indexOf(origIdx);
      const val = dispIdx >= 0 ? examState.answers[dispIdx] : null;
      return val === null || val === undefined ? -1 : Number(val);
    });

    try {
      const { result, test: updatedTest } = await api(`/api/tests/${test.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.user.id,
          answers: normalizedAnswers,
          submissionId: examState.token,
          timeSpentSeconds,
          violations: examState.violations || 0
        })
      });
      sessionStorage.removeItem(draftKey);
      closeModal();
      showToast(`${isAutoTimeout ? 'Vaqt tugadi.' : 'Mock yakunlandi.'} Natija: ${result.score}/${result.total} (${result.percentage}%)`);
      await loadState();
      openAnswerReviewModal(updatedTest || test, result);
    } catch (err) {
      isSubmitting = false;
      showToast(err.message, true);
    }
  }

  function renderExamUI() {
    const origQIdx = examState.questionOrder[examState.currentIdx];
    const q = test.questions[origQIdx];
    const optOrder = examState.optionOrders[examState.currentIdx];
    const answeredCount = examState.answers.filter((a) => a !== null).length;
    const progressPct = Math.round((answeredCount / (test.questions.length || 1)) * 100);
    const timerUrgent = examState.remainingSeconds <= 30;
    const timerWarn = examState.remainingSeconds <= 90 && !timerUrgent;

    modalRoot.eduHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel modal-panel-wide p-5 md:p-7">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-3 border-b border-slate-200">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getDifficultyBadgeClass(test.difficulty || 'Intermediate')}">${test.difficulty || 'Intermediate'}</span>
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">🔀 Savollar aralashtirilgan</span>
                <span class="text-xs text-slate-400">Savol ${examState.currentIdx + 1} / ${test.questions.length}</span>
              </div>
              <h3 class="text-lg md:text-xl font-bold text-slate-900 mt-1">${test.title}</h3>
            </div>

            <div class="flex items-center gap-3">
              <div id="exam-timer-box" class="px-4 py-2 rounded-xl font-mono text-base font-extrabold border transition-colors ${
                timerUrgent
                  ? 'bg-rose-600 text-white border-rose-700 animate-pulse'
                  : timerWarn
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-slate-900 text-white border-slate-800'
              }">
                ⏱ <span id="exam-timer-text">${formatDuration(examState.remainingSeconds)}</span>
              </div>
              <button id="close-take-test" title="Chiqish" class="edu-btn w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-600">✕</button>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-5">
            <div class="h-full bg-indigo-600 transition-all duration-300" style="width: ${progressPct}%"></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 flex flex-col justify-between space-y-5">
              <div class="animate-q-switch p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="font-bold text-base text-slate-900 leading-relaxed">
                    <span class="text-indigo-600 mr-1">${examState.currentIdx + 1}.</span> ${q.text}
                  </div>
                  <button type="button" id="flag-q-btn" class="edu-btn shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    examState.flagged[examState.currentIdx]
                      ? 'bg-amber-400 text-slate-900 border-amber-500'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-amber-50'
                  }">
                    ${examState.flagged[examState.currentIdx] ? '🚩 Belgilangan' : '🏳 Keyinroq ko\'rish'}
                  </button>
                </div>

                <div class="space-y-2.5">
                  ${optOrder
                    .map((origOptIdx, dispOptIdx) => {
                      const opt = q.options[origOptIdx];
                      const isSelected = examState.answers[examState.currentIdx] === origOptIdx;
                      return `
                      <button type="button" data-orig-opt="${origOptIdx}" class="exam-opt-btn edu-btn w-full text-left flex items-center gap-3 p-3.5 rounded-xl border text-sm font-medium transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md scale-[1.01]'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40'
                      }">
                        <span class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                        }">
                          ${String.fromCharCode(65 + dispOptIdx)}
                        </span>
                        <span class="flex-1">${opt}</span>
                      </button>`;
                    })
                    .join('')}
                </div>
              </div>

              <div class="flex items-center justify-between gap-3">
                <button type="button" id="prev-q-btn" ${examState.currentIdx === 0 ? 'disabled' : ''} class="edu-btn px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 ${
                  examState.currentIdx === 0 ? 'opacity-40 cursor-not-allowed bg-slate-50' : 'bg-white hover:bg-slate-100 text-slate-800'
                }">
                  ← Oldingi savol
                </button>

                ${
                  examState.currentIdx < test.questions.length - 1
                    ? `<button type="button" id="next-q-btn" class="edu-btn px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm">
                        Keyingi savol →
                      </button>`
                    : `<button type="button" id="finish-exam-primary-btn" class="edu-btn px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow">
                        ✓ Testni yakunlash
                      </button>`
                }
              </div>
            </div>

            <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Savollar xaritasi</span>
                  <span class="text-xs font-bold text-indigo-600">${answeredCount} / ${test.questions.length}</span>
                </div>

                <div class="grid grid-cols-5 gap-2">
                  ${test.questions
                    .map((_, idx) => {
                      const isCur = idx === examState.currentIdx;
                      const isFlag = examState.flagged[idx];
                      const isAns = examState.answers[idx] !== null;
                      let cls = 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400';
                      if (isFlag) cls = 'bg-amber-400 text-slate-900 border-amber-500';
                      else if (isAns) cls = 'bg-emerald-500 text-white border-emerald-600';
                      if (isCur) cls += ' ring-2 ring-indigo-600 ring-offset-1 scale-105';
                      return `
                      <button type="button" data-jump-idx="${idx}" class="jump-q-btn edu-btn h-10 rounded-xl border text-xs font-extrabold transition ${cls}">
                        ${idx + 1}
                      </button>`;
                    })
                    .join('')}
                </div>

                <div class="mt-4 pt-3 border-t border-slate-200 space-y-1.5 text-[11px] text-slate-600">
                  <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-emerald-500 inline-block"></span> Javob belgilangan</div>
                  <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-amber-400 inline-block"></span> Keyinroq ko'rish (belgilangan)</div>
                  <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-white border border-slate-300 inline-block"></span> Javob berilmagan</div>
                </div>
              </div>

              <button type="button" id="submit-exam-sidebar-btn" class="edu-btn w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow transition">
                Testni yakunlash (${answeredCount}/${test.questions.length})
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('close-take-test').addEventListener('click', closeModal);

    document.getElementById('flag-q-btn').addEventListener('click', () => {
      examState.flagged[examState.currentIdx] = !examState.flagged[examState.currentIdx];
      persistDraft();
      renderExamUI();
    });

    document.querySelectorAll('.exam-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        examState.answers[examState.currentIdx] = Number(btn.dataset.origOpt);
        persistDraft();
        renderExamUI();
      });
    });

    document.querySelectorAll('.jump-q-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        examState.currentIdx = Number(btn.dataset.jumpIdx);
        persistDraft();
        renderExamUI();
      });
    });

    const prevBtn = document.getElementById('prev-q-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (examState.currentIdx > 0) {
          examState.currentIdx--;
          persistDraft();
          renderExamUI();
        }
      });
    }

    const nextBtn = document.getElementById('next-q-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (examState.currentIdx < test.questions.length - 1) {
          examState.currentIdx++;
          persistDraft();
          renderExamUI();
        }
      });
    }

    const finishPrimary = document.getElementById('finish-exam-primary-btn');
    if (finishPrimary) finishPrimary.addEventListener('click', () => finalizeExam(false));

    document.getElementById('submit-exam-sidebar-btn').addEventListener('click', () => finalizeExam(false));
  }

  renderExamUI();

  activeExamTimer = setInterval(() => {
    examState.remainingSeconds = Math.max(0, Math.ceil((examState.deadline - Date.now()) / 1000));
    persistDraft();
    const timerText = document.getElementById('exam-timer-text');
    const timerBox = document.getElementById('exam-timer-box');
    if (timerText) {
      timerText.textContent = formatDuration(examState.remainingSeconds);
    }
    if (timerBox && examState.remainingSeconds <= 30) {
      timerBox.className = 'px-4 py-2 rounded-xl font-mono text-base font-extrabold border bg-rose-600 text-white border-rose-700 animate-pulse';
    }
    if (examState.remainingSeconds <= 0) {
      finalizeExam(true);
    }
  }, 1000);
}

// ==================== XATOLAR TAHLILI VA MAVZULAR GRAFIGI (POST-TEST ANSWER REVIEW) ====================
function openAnswerReviewModal(test, result) {
  const modalRoot = document.getElementById('modal-root');
  let reviewFilter = 'all';
  let selectedTopicFilter = 'all';
  const pct = result.percentage ?? Math.round((result.score / (result.total || 1)) * 100);
  const passPct = test.passingScorePercent || 80;
  const userAnswers = Array.isArray(result.answers) ? result.answers : [];

  // Mavzular kesimida statistika hisoblash
  const topicMap = {};
  test.questions.forEach((q, idx) => {
    const tName = String(q.topic || 'Umumiy').trim() || 'Umumiy';
    if (!topicMap[tName]) {
      topicMap[tName] = { topic: tName, total: 0, correct: 0 };
    }
    topicMap[tName].total++;
    const chosen = userAnswers[idx] !== undefined ? Number(userAnswers[idx]) : -1;
    if (chosen === Number(q.correctIndex)) {
      topicMap[tName].correct++;
    }
  });

  const topicStats = Object.values(topicMap)
    .map((item) => ({
      ...item,
      pct: Math.round((item.correct / (item.total || 1)) * 100)
    }))
    .sort((a, b) => a.pct - b.pct);

  const weakestTopics = topicStats.filter((t) => t.pct < 80);

  function renderReview() {
    const items = test.questions
      .map((q, idx) => {
        const chosen = userAnswers[idx] !== undefined ? Number(userAnswers[idx]) : -1;
        const isCorrect = chosen === Number(q.correctIndex);
        const topicName = String(q.topic || 'Umumiy').trim() || 'Umumiy';
        return { q, idx, chosen, isCorrect, topicName };
      })
      .filter((item) => {
        const matchStatus =
          reviewFilter === 'all' ||
          (reviewFilter === 'wrong' && !item.isCorrect) ||
          (reviewFilter === 'correct' && item.isCorrect);
        const matchTopic = selectedTopicFilter === 'all' || item.topicName === selectedTopicFilter;
        return matchStatus && matchTopic;
      });

    modalRoot.eduHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel modal-panel-wide p-6 md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
            <div>
              <h3 class="text-xl font-bold text-slate-900">📊 Xatolar Tahlili — ${test.title}</h3>
              <p class="text-xs text-slate-500 mt-0.5">
                O'quvchi: <b>${result.studentName}</b> • Sana: ${result.date} • Vaqt: <b>${formatDuration(result.timeSpentSeconds)}</b>
                ${result.violations > 0 ? ` • <span class="text-rose-600 font-bold">⚠️ Anti-cheat: ${result.violations}/3</span>` : ''}
              </p>
            </div>
            <button id="close-review-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-600">✕</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-xs text-slate-400">Umumiy Ball</div>
              <div class="text-2xl font-extrabold text-slate-900 mt-0.5">${result.score} / ${result.total} <span class="text-sm text-indigo-600">(${pct}%)</span></div>
            </div>
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-xs text-slate-400">Sarflangan Vaqt</div>
              <div class="text-2xl font-extrabold text-slate-900 mt-0.5">⏱ ${formatDuration(result.timeSpentSeconds)}</div>
            </div>
            <div class="p-4 rounded-2xl ${pct >= passPct ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'} border flex flex-col justify-center">
              <div class="text-xs ${pct >= passPct ? 'text-emerald-700' : 'text-amber-700'} font-bold">
                ${pct >= passPct ? '🎓 QR Sertifikat ochildi!' : `O'tish bali: ${passPct}%`}
              </div>
              ${
                result.certNo
                  ? `<button id="review-open-cert-btn" class="edu-btn mt-2 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl">
                      Sertifikatni ko'rish
                    </button>`
                  : `<div class="text-[11px] text-slate-500 mt-1">Sertifikat uchun kamida ${passPct}% to'plang</div>`
              }
            </div>
          </div>

          <!-- Mavzular kesimidagi kuchli va zaif nuqtalar grafigi -->
          <div class="mb-6 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 class="font-bold text-sm text-slate-900">📈 Mavzular kesimidagi natijalar (Zaif va kuchli nuqtalar)</h4>
                <p class="text-[11px] text-slate-500">Mavzu ustiga bosib shu mavzudagi savollarni filtrlang</p>
              </div>
              ${
                selectedTopicFilter !== 'all'
                  ? `<button type="button" id="reset-topic-filter-btn" class="edu-btn px-3 py-1 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold">
                      ✕ Filterni tozalash (${selectedTopicFilter})
                    </button>`
                  : ''
              }
            </div>

            <div class="space-y-3">
              ${topicStats
                .map((st) => {
                  const isWeak = st.pct < 60;
                  const isMid = st.pct >= 60 && st.pct < 80;
                  const barColor = isWeak ? 'bg-rose-500' : isMid ? 'bg-amber-500' : 'bg-emerald-500';
                  const badgeCls = isWeak
                    ? 'bg-rose-100 text-rose-700'
                    : isMid
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-700';
                  const statusLabel = isWeak
                    ? '⚠️ Zaif mavzu'
                    : isMid
                    ? '⚡ Mustahkamlash kerak'
                    : '✅ A\'lo daraja';
                  const isSelected = selectedTopicFilter === st.topic;

                  return `
                  <button type="button" data-topic-select="${st.topic}" class="topic-bar-btn w-full text-left p-3 rounded-xl border transition ${
                    isSelected
                      ? 'bg-indigo-50/80 border-indigo-400 ring-1 ring-indigo-400'
                      : 'bg-white border-slate-200/80 hover:border-indigo-300'
                  }">
                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                      <div class="flex items-center gap-2">
                        <span class="font-bold text-slate-900">${st.topic}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">${statusLabel}</span>
                      </div>
                      <span class="font-extrabold ${isWeak ? 'text-rose-600' : isMid ? 'text-amber-700' : 'text-emerald-600'}">
                        ${st.correct}/${st.total} (${st.pct}%)
                      </span>
                    </div>
                    <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div class="h-full ${barColor} rounded-full transition-all duration-700" style="width: ${st.pct}%"></div>
                    </div>
                  </button>`;
                })
                .join('')}
            </div>

            ${
              weakestTopics.length > 0
                ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    <strong>🎯 Shaxsiy tavsiya:</strong> Eng ko'p xato <b>${weakestTopics.map((w) => `${w.topic} (${w.pct}%)`).join(', ')}</b> mavzularida kuzatildi. Avvalo shu mavzudagi izohlarni ko'rib chiqing.
                  </div>`
                : `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <strong>🏆 Barakalla!</strong> Barcha mavzular bo'yicha 80% dan yuqori natija qayd etildi.
                  </div>`
            }
          </div>

          <div class="flex flex-wrap gap-2 mb-4">
            <button data-rf="all" class="rf-btn edu-btn px-3.5 py-1.5 rounded-xl text-xs font-bold ${reviewFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}">
              Barcha savollar (${test.questions.length})
            </button>
            <button data-rf="wrong" class="rf-btn edu-btn px-3.5 py-1.5 rounded-xl text-xs font-bold ${reviewFilter === 'wrong' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'}">
              Faqat xatolar (${test.questions.length - result.score})
            </button>
            <button data-rf="correct" class="rf-btn edu-btn px-3.5 py-1.5 rounded-xl text-xs font-bold ${reviewFilter === 'correct' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
              To'g'ri javoblar (${result.score})
            </button>
            ${
              state.user && state.user.role === 'student' && test.questions.length - result.score > 0
                ? `<button type="button" id="review-go-flashcards-btn" class="edu-btn ml-auto px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm">
                    🧠 Xatolardan Flashcards mashqi →
                  </button>`
                : ''
            }
          </div>

          <div class="space-y-4">
            ${
              items.length > 0
                ? items
                    .map(
                      ({ q, idx, chosen, isCorrect, topicName }) => `
                    <div class="p-4 rounded-2xl border ${isCorrect ? 'bg-emerald-50/30 border-emerald-200' : 'bg-rose-50/30 border-rose-200'} space-y-3">
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          <span class="inline-block mb-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold">
                            📚 ${topicName}
                          </span>
                          <div class="font-bold text-sm text-slate-900">${idx + 1}. ${q.text}</div>
                        </div>
                        <span class="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }">
                          ${isCorrect ? '✓ To\'g\'ri' : chosen === -1 ? '— Belgilanmagan' : '✕ Xato'}
                        </span>
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        ${q.options
                          .map((opt, oIdx) => {
                            const isRightOpt = oIdx === Number(q.correctIndex);
                            const isUserWrongOpt = oIdx === chosen && !isCorrect;
                            let cls = 'bg-white border-slate-200 text-slate-700';
                            let tag = '';
                            if (isRightOpt) {
                              cls = 'bg-emerald-100/80 border-emerald-400 text-emerald-900 font-bold';
                              tag = '<span class="text-[10px] uppercase font-extrabold text-emerald-700">✓ To\'g\'ri</span>';
                            } else if (isUserWrongOpt) {
                              cls = 'bg-rose-100/80 border-rose-400 text-rose-900 font-bold';
                              tag = '<span class="text-[10px] uppercase font-extrabold text-rose-700">✕ Sizning javob</span>';
                            }
                            return `
                            <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${cls}">
                              <span><b>${String.fromCharCode(65 + oIdx)}.</b> ${opt}</span>
                              ${tag}
                            </div>`;
                          })
                          .join('')}
                      </div>
                      ${
                        q.explanation
                          ? `<div class="p-3 rounded-xl bg-indigo-50/80 border border-indigo-100 text-xs text-indigo-950">
                              <strong>💡 Izoh:</strong> ${q.explanation}
                            </div>`
                          : ''
                      }
                    </div>`
                    )
                    .join('')
                : '<div class="p-6 text-center text-xs text-slate-400">Ushbu filtr bo\'yicha savollar yo\'q</div>'
            }
          </div>
        </div>
      </div>
    `;

    document.getElementById('close-review-modal').addEventListener('click', closeModal);
    document.querySelectorAll('.rf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        reviewFilter = btn.dataset.rf;
        renderReview();
      });
    });

    document.querySelectorAll('.topic-bar-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const clicked = btn.dataset.topicSelect;
        selectedTopicFilter = selectedTopicFilter === clicked ? 'all' : clicked;
        renderReview();
      });
    });

    const resetTopicBtn = document.getElementById('reset-topic-filter-btn');
    if (resetTopicBtn) {
      resetTopicBtn.addEventListener('click', () => {
        selectedTopicFilter = 'all';
        renderReview();
      });
    }

    const certBtn = document.getElementById('review-open-cert-btn');
    if (certBtn) {
      certBtn.addEventListener('click', () => openCertificateModal(test, result));
    }

    const goFcBtn = document.getElementById('review-go-flashcards-btn');
    if (goFcBtn) {
      goFcBtn.addEventListener('click', () => {
        closeModal();
        state.activeTab = 'student_flashcards';
        state.flashcardFilter = 'mistakes';
        state.flashcardIndex = 0;
        state.flashcardFlipped = false;
        render();
      });
    }
  }

  renderReview();
}

// ==================== QR-TASDIQLANGAN NATIJA SERTIFIKATI ====================
function openCertificateModal(test, result) {
  const modalRoot = document.getElementById('modal-root');
  const pct = result.percentage ?? Math.round((result.score / (result.total || 1)) * 100);
  if (!result.certNo) return showToast('Bu urinishga sertifikat berilmagan', true);
  const certId = result.certNo;
  const teacher = state.data.users.find((u) => u.id === test.teacherId);

  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-2xl p-6">
        <div id="printable-certificate" class="border-4 double border-indigo-900 rounded-2xl p-7 md:p-9 bg-gradient-to-br from-white via-indigo-50/30 to-slate-50 text-center space-y-5 relative">
          <div class="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>ID: ${certId}</span>
            <span>EDUCONTROL MOCK-LAB</span>
          </div>

          <div class="space-y-1">
            <div class="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-indigo-900 text-white text-xl font-bold mb-1">◈</div>
            <h2 class="text-2xl md:text-3xl font-extrabold tracking-widest text-indigo-950 uppercase">SERTIFIKAT</h2>
            <p class="text-xs uppercase tracking-widest text-indigo-600 font-bold">Muvaffaqiyatli Mock Imtihon Natijasi Tasdiqnomasi</p>
          </div>

          <div class="py-2">
            <p class="text-xs text-slate-500">Ushbu sertifikat egasi:</p>
            <div class="text-2xl md:text-3xl font-extrabold text-slate-900 border-b-2 border-indigo-200 inline-block px-6 pb-1 mt-1">
              ${result.studentName}
            </div>
          </div>

          <p class="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            <strong>"${test.title}"</strong> (${test.difficulty || 'Intermediate'} daraja) mock imtihonini
            <strong class="text-emerald-700">${result.score} / ${result.total} ball (${pct}%)</strong> natija bilan
            <strong>${formatDuration(result.timeSpentSeconds)}</strong> vaqt ichida muvaffaqiyatli yakunladi.
          </p>

          <div class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 text-left">
            <div class="space-y-1 text-xs text-slate-500">
              <div>Sana: <b class="text-slate-800">${result.date}</b></div>
              <div>Mas'ul o'qituvchi: <b class="text-slate-800">${teacher ? teacher.name : 'EDUCONTROL Akademiya'}</b></div>
              <div class="text-[11px] text-indigo-600 font-semibold">Sertifikat raqamini QR kod orqali tekshiring</div>
            </div>
            <div class="p-2 bg-white rounded-xl border border-slate-200 shadow-sm">
              ${generateQrSvg(verificationURL(certId), 96)}
            </div>
          </div>
        </div>

        <div class="flex gap-3 mt-5">
          <button id="print-cert-btn" class="edu-btn flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow">
            🖨️ Chop etish / PDF saqlash
          </button>
          <button id="close-cert-btn" class="edu-btn px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl">
            Yopish
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('print-cert-btn').addEventListener('click', () => window.print());
  document.getElementById('close-cert-btn').addEventListener('click', closeModal);
}

function renderParentHome(container) {
  const parent = state.data.users.find((u) => u.id === state.user.id) || state.user;
  const children = state.data.users.filter((u) => u.role === 'student' && (parent.childIds || []).includes(u.id));

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">Ota-ona Kabineti — ${parent.name}</h2>
      <p class="text-sm text-slate-500">Farzandlaringizning darsga qatnashishi, mock test natijalari va to'lov holati</p>
    </div>
    <div class="space-y-6">
      ${children
        .map((child) => {
          const fin = getStudentFinance(child);
          const att = state.data.attendanceRecords.filter((a) => a.studentId === child.id);
          const childMocks = [];
          state.data.tests.forEach((t) => {
            const res = (t.results || []).find((r) => r.studentId === child.id);
            if (res) childMocks.push({ test: t, result: res });
          });

          return `
          <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div class="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 class="text-lg font-bold text-slate-900">${child.name}</h3>
                <div class="text-xs text-indigo-600 font-semibold">${fin.groupName}</div>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold ${fin.isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
                ${fin.isPaid ? 'To\'lov qilingan' : `Qarzdorlik: ${formatSom(fin.debt)}`}
              </span>
            </div>

            ${
              childMocks.length > 0
                ? `<div>
                    <div class="text-xs font-semibold text-slate-500 mb-2">Mock-Lab Imtihon Natijalari:</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      ${childMocks
                        .map((m) => {
                          const pct = m.result.percentage ?? Math.round((m.result.score / m.result.total) * 100);
                          return `
                          <div class="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between text-xs">
                            <div>
                              <div class="font-bold text-slate-900">${m.test.title}</div>
                              <div class="text-slate-500">⏱ ${formatDuration(m.result.timeSpentSeconds)} • ${m.result.date}</div>
                            </div>
                            <span class="font-extrabold text-indigo-700">${m.result.score}/${m.result.total} (${pct}%)</span>
                          </div>`;
                        })
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            <div>
              <div class="text-xs font-semibold text-slate-500 mb-2">So'nggi davomatlar:</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${
                  att.length > 0
                    ? att
                        .slice(0, 6)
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
                        .join('')
                    : '<div class="text-xs text-slate-400">Davomat qaydlari mavjud emas</div>'
                }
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
  const childIds = parent.childIds || [];
  const childPayments = state.data.payments.filter((p) => childIds.includes(p.studentId));

  container.eduHTML = `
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
            <th class="p-4 text-right">Chek</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${childPayments
            .map(
              (p) => `
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-4 font-mono text-xs font-bold text-indigo-600">${p.receiptNo}</td>
              <td class="p-4 font-semibold">${p.studentName}</td>
              <td class="p-4 font-bold text-emerald-600">${formatSom(p.amount)}</td>
              <td class="p-4 text-slate-500">${p.date}</td>
              <td class="p-4 text-right">
                <button data-receipt-id="${p.id}" class="parent-receipt-btn edu-btn px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">Ko'rish / Chop etish</button>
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

// ==================== 15. SMART FLASHCARDS (XATOLARDAN AVTO-KARTOCHKA) ====================
function buildStudentFlashcards(studentId) {
  const progressMap = (state.data.flashcardProgress && state.data.flashcardProgress[studentId]) || {};
  const cards = [];

  state.data.tests.forEach((t) => {
    const res = (t.results || []).find((r) => r.studentId === studentId);
    if (!res || !Array.isArray(res.answers)) return;
    (res.reviewedQuestions || t.questions).forEach((q, idx) => {
      if (q.correctIndex === undefined) return;
      const chosen = Number(res.answers[idx]);
      if (chosen !== Number(q.correctIndex)) {
        const key = `mistake_${t.id}_${idx}`;
        const wrongOptText =
          chosen >= 0 && q.options[chosen]
            ? `${String.fromCharCode(65 + chosen)}) ${q.options[chosen]}`
            : 'Javob belgilanmagan';
        cards.push({
          cardKey: key,
          source: 'mistakes',
          sourceLabel: `Mock xato: ${t.title}`,
          topic: q.topic || 'Umumiy',
          front: q.text,
          wrongHint: `Sizning javobingiz: ${wrongOptText}`,
          back: `${String.fromCharCode(65 + Number(q.correctIndex))}) ${q.options[q.correctIndex]}`,
          explanation: q.explanation || "Ushbu savolning to'g'ri javobini eslab qoling.",
          status: progressMap[key]?.status || 'new'
        });
      }
    });
  });

  (state.data.customFlashcards || [])
    .filter((c) => c.studentId === studentId)
    .forEach((c) => {
      const key = `custom_${c.id}`;
      cards.push({
        cardKey: key,
        source: 'vocab',
        sourceLabel: "Akademik lug'at & qoida",
        topic: c.topic || 'Vocabulary',
        front: c.front,
        wrongHint: '',
        back: c.back,
        explanation: c.explanation || '',
        status: progressMap[key]?.status || 'new'
      });
    });

  return cards;
}

function renderSmartFlashcards(container) {
  const studentId = state.user.id;
  const allCards = buildStudentFlashcards(studentId);
  const knownCount = allCards.filter((c) => c.status === 'known').length;
  const reviewCount = allCards.filter((c) => c.status === 'review').length;
  const mistakeCount = allCards.filter((c) => c.source === 'mistakes').length;
  const masteryPct = allCards.length > 0 ? Math.round((knownCount / allCards.length) * 100) : 0;

  const filtered = allCards.filter((c) => {
    if (state.flashcardFilter === 'mistakes') return c.source === 'mistakes';
    if (state.flashcardFilter === 'review') return c.status === 'review';
    if (state.flashcardFilter === 'known') return c.status === 'known';
    if (state.flashcardFilter === 'vocab') return c.source === 'vocab';
    return true;
  });

  if (state.flashcardIndex >= filtered.length) {
    state.flashcardIndex = 0;
  }
  const currentCard = filtered[state.flashcardIndex] || null;

  container.eduHTML = `
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">🧠 Smart Flashcards</h2>
        <p class="text-sm text-slate-500">Mock-Lab xatolaringizdan avtomatik yaratilgan interaktiv aylanadigan kartochkalar</p>
      </div>
      <button id="open-add-fc-btn" class="edu-btn px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow">
        + Yangi kartochka qo'shish
      </button>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
      <div class="edu-card bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div class="text-[11px] font-bold uppercase text-slate-400">Jami Kartochkalar</div>
        <div class="text-2xl font-extrabold text-slate-900 mt-0.5">${allCards.length} ta</div>
      </div>
      <div class="edu-card bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div class="text-[11px] font-bold uppercase text-rose-500">Mock Xatolardan</div>
        <div class="text-2xl font-extrabold text-rose-600 mt-0.5">${mistakeCount} ta</div>
      </div>
      <div class="edu-card bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div class="text-[11px] font-bold uppercase text-amber-500">Qayta Takrorlash</div>
        <div class="text-2xl font-extrabold text-amber-600 mt-0.5">${reviewCount} ta</div>
      </div>
      <div class="edu-card bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div class="text-[11px] font-bold uppercase text-emerald-600">Yod Olingan (Bildim)</div>
        <div class="text-2xl font-extrabold text-emerald-600 mt-0.5">${knownCount} ta (${masteryPct}%)</div>
      </div>
    </div>

    <div class="flex flex-wrap gap-2 mb-6">
      ${[
        { key: 'all', label: `Barchasi (${allCards.length})` },
        { key: 'mistakes', label: `⚠️ Xatolardan (${mistakeCount})` },
        { key: 'review', label: `🔄 Qayta takrorlash (${reviewCount})` },
        { key: 'known', label: `✅ Bildim (${knownCount})` },
        { key: 'vocab', label: "📖 Lug'at & Qoidalar" }
      ]
        .map(
          (f) => `
        <button data-fc-filter="${f.key}" class="fc-filter-btn edu-btn px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            state.flashcardFilter === f.key
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }">${f.label}</button>`
        )
        .join('')}
    </div>

    ${
      currentCard
        ? `<div class="max-w-2xl mx-auto space-y-5">
            <div class="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Kartochka ${state.flashcardIndex + 1} / ${filtered.length}</span>
              <span>Klaviatura: <kbd class="px-1.5 py-0.5 bg-white border border-slate-300 rounded">Space</kbd> aylantirish</span>
            </div>

            <div class="flashcard-scene">
              <div id="active-flashcard" class="flashcard-inner ${state.flashcardFlipped ? 'is-flipped' : ''}">
                <div class="flashcard-face bg-white p-6 sm:p-8 border-2 border-slate-200 shadow-lg">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="px-2.5 py-1 rounded-full text-xs font-bold ${
                      currentCard.source === 'mistakes'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-indigo-100 text-indigo-700'
                    }">
                      ${currentCard.topic} • ${currentCard.sourceLabel}
                    </span>
                    <span class="px-2.5 py-1 rounded-full text-xs font-bold ${
                      currentCard.status === 'known'
                        ? 'bg-emerald-100 text-emerald-700'
                        : currentCard.status === 'review'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }">
                      ${
                        currentCard.status === 'known'
                          ? '✅ Bildim'
                          : currentCard.status === 'review'
                          ? '🔄 Takrorlanmoqda'
                          : '🆕 Yangi'
                      }
                    </span>
                  </div>

                  <div class="my-6 text-center space-y-3">
                    <div class="text-xs uppercase tracking-widest text-slate-400 font-bold">Savol / Atama</div>
                    <div class="text-lg sm:text-xl font-extrabold text-slate-900 leading-relaxed">
                      ${currentCard.front}
                    </div>
                    ${
                      currentCard.wrongHint
                        ? `<div class="inline-block px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                            ${currentCard.wrongHint}
                          </div>`
                        : ''
                    }
                  </div>

                  <div class="text-center text-xs font-bold text-indigo-600">
                    🔄 Javobni ko'rish uchun kartochkani bosing
                  </div>
                </div>

                <div class="flashcard-face flashcard-back bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white p-6 sm:p-8 border-2 border-indigo-500/40 shadow-xl">
                  <div class="flex items-center justify-between text-xs">
                    <span class="px-2.5 py-1 rounded-full bg-white/10 text-indigo-200 font-bold">✅ To'g'ri javob va izoh</span>
                    <span class="text-indigo-300 font-mono">${currentCard.topic}</span>
                  </div>

                  <div class="my-5 text-center space-y-3">
                    <div class="text-lg sm:text-2xl font-extrabold text-emerald-300 leading-snug">
                      ${currentCard.back}
                    </div>
                    ${
                      currentCard.explanation
                        ? `<div class="p-3.5 rounded-2xl bg-white/10 border border-white/10 text-xs sm:text-sm text-slate-200 leading-relaxed">
                            💡 ${currentCard.explanation}
                          </div>`
                        : ''
                    }
                  </div>

                  <div class="text-center text-xs text-indigo-300">
                    Pastdagi tugmalar orqali o'zlashtirish holatini belgilang
                  </div>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" id="fc-prev-btn" class="edu-btn py-3 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold">
                ← Oldingi kartochka
              </button>
              <button type="button" id="fc-review-btn" class="edu-btn py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold shadow">
                🔄 Qayta takrorlash
              </button>
              <button type="button" id="fc-known-btn" class="edu-btn py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow">
                ✅ Bildim
              </button>
            </div>
          </div>`
        : `<div class="bg-white p-10 rounded-2xl border border-slate-200 text-center space-y-2">
            <div class="text-3xl">🎉</div>
            <div class="font-bold text-slate-900">Ushbu bo'limda kartochkalar topilmadi</div>
            <p class="text-xs text-slate-500">Boshqa filtrni tanlang yoki yangi kartochka qo'shing.</p>
          </div>`
    }
  `;

  document.getElementById('open-add-fc-btn').addEventListener('click', openAddFlashcardModal);

  document.querySelectorAll('.fc-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.flashcardFilter = btn.dataset.fcFilter;
      state.flashcardIndex = 0;
      state.flashcardFlipped = false;
      render();
    });
  });

  const cardEl = document.getElementById('active-flashcard');
  if (cardEl && currentCard) {
    cardEl.addEventListener('click', () => {
      state.flashcardFlipped = !state.flashcardFlipped;
      cardEl.classList.toggle('is-flipped', state.flashcardFlipped);
    });

    document.getElementById('fc-prev-btn').addEventListener('click', () => {
      state.flashcardIndex = (state.flashcardIndex - 1 + filtered.length) % filtered.length;
      state.flashcardFlipped = false;
      render();
    });

    const markCard = async (status) => {
      try {
        await api('/api/flashcards/status', {
          method: 'POST',
          body: JSON.stringify({
            studentId,
            cardKey: currentCard.cardKey,
            status
          })
        });
        showToast(
          status === 'known'
            ? "✅ Kartochka 'Bildim' ro'yxatiga qo'shildi!"
            : '🔄 Kartochka qayta takrorlashga belgilandi'
        );
        state.flashcardFlipped = false;
        if (filtered.length > 1) {
          state.flashcardIndex = (state.flashcardIndex + 1) % filtered.length;
        }
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    };

    document.getElementById('fc-review-btn').addEventListener('click', () => markCard('review'));
    document.getElementById('fc-known-btn').addEventListener('click', () => markCard('known'));
  }
}

function openAddFlashcardModal() {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-md p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <h3 class="text-lg font-bold text-slate-900">+ Yangi Smart Flashcard</h3>
          <button id="close-fc-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 font-bold text-slate-600">✕</button>
        </div>
        <form id="add-fc-form" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Mavzu / Kategoriya</label>
            <input id="fc-topic" value="IELTS Vocabulary" required class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Old tomoni (So'z yoki savol) *</label>
            <input id="fc-front" required placeholder="Masalan: Mitigate (verb)" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Orqa tomoni (Tarjima yoki javob) *</label>
            <input id="fc-back" required placeholder="Masalan: Yumshatmoq, kamaytirmoq (make less severe)" class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Qo'shimcha misol / izoh</label>
            <textarea id="fc-exp" rows="2" placeholder="Gap ichida ishlatilishi..." class="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancel-fc-btn" class="edu-btn px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="edu-btn px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl">Saqlash</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.getElementById('close-fc-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-fc-btn').addEventListener('click', closeModal);
  document.getElementById('add-fc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/flashcards/custom', {
        method: 'POST',
        body: JSON.stringify({
          studentId: state.user.id,
          topic: document.getElementById('fc-topic').value,
          front: document.getElementById('fc-front').value,
          back: document.getElementById('fc-back').value,
          explanation: document.getElementById('fc-exp').value
        })
      });
      closeModal();
      showToast("Yangi kartochka qo'shildi!");
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ==================== 16. UY VAZIFALARI (HOMEWORK TRACKER) ====================
function renderHomeworksModule(container) {
  const role = state.user.role;
  const allHomeworks = state.data.homeworks || [];
  const today = todayISO();

  if (role === 'student') {
    const student = state.data.users.find((u) => u.id === state.user.id) || state.user;
    const myHomeworks = allHomeworks.filter((h) => h.groupId === student.groupId);

    const filteredHw = myHomeworks.filter((hw) => {
      const sub = (hw.submissions || []).find((s) => s.studentId === student.id);
      if (state.hwFilter === 'pending') return !sub;
      if (state.hwFilter === 'graded') return sub && sub.score !== null && sub.score !== undefined;
      return true;
    });

    container.eduHTML = `
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-slate-900">📚 Mening Uy Vazifalarim</h2>
          <p class="text-sm text-slate-500">Topshiriqlarni matn yoki havola ko'rinishida yuboring va 100 ballik baholarni kuzating</p>
        </div>
        <div class="flex gap-1.5">
          ${[
            { k: 'all', l: `Barchasi (${myHomeworks.length})` },
            { k: 'pending', l: 'Topshirilmagan' },
            { k: 'graded', l: 'Baholangan' }
          ]
            .map(
              (f) => `
            <button data-hw-f="${f.k}" class="hw-filter-btn edu-btn px-3 py-1.5 rounded-xl text-xs font-bold ${
                state.hwFilter === f.k ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
              }">${f.l}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${
          filteredHw.length > 0
            ? filteredHw
                .map((hw) => {
                  const sub = (hw.submissions || []).find((s) => s.studentId === student.id);
                  const teacher = state.data.users.find((u) => u.id === hw.teacherId);
                  const isOverdue = !sub && hw.deadline < today;
                  const isGraded = sub && sub.score !== null && sub.score !== undefined;

                  return `
                  <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                    <div class="space-y-2.5">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="px-2.5 py-1 rounded-full text-xs font-bold ${
                          isGraded
                            ? 'bg-emerald-100 text-emerald-700'
                            : sub
                            ? 'bg-sky-100 text-sky-700'
                            : isOverdue
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }">
                          ${
                            isGraded
                              ? `✅ Baholangan: ${sub.score} / ${hw.maxScore} ball`
                              : sub
                              ? '⏳ Tekshirilmoqda'
                              : isOverdue
                              ? "⚠️ Muddati o'tgan"
                              : '📌 Topshirilmagan'
                          }
                        </span>
                        <span class="text-xs font-bold ${isOverdue ? 'text-rose-600' : 'text-slate-500'}">
                          📅 Muddat: ${hw.deadline}
                        </span>
                      </div>

                      <h3 class="font-bold text-lg text-slate-900">${hw.title}</h3>
                      <p class="text-xs text-slate-600 leading-relaxed">${hw.description}</p>
                      <div class="text-[11px] text-slate-400">O'qituvchi: <b>${teacher ? teacher.name : "O'qituvchi"}</b></div>

                      ${
                        sub
                          ? `<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                              <div class="flex justify-between text-slate-500">
                                <span>Sizning javobingiz:</span>
                                <span>${sub.submittedAt}</span>
                              </div>
                              ${sub.answerText ? `<div class="text-slate-800 font-medium">${sub.answerText}</div>` : ''}
                              ${
                                sub.linkUrl
                                  ? `<a href="${sub.linkUrl}" target="_blank" rel="noopener" class="inline-block text-indigo-600 font-bold underline">🔗 Biriktirilgan havolani ochish</a>`
                                  : ''
                              }
                              ${
                                sub.feedback
                                  ? `<div class="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                                      <strong>💬 O'qituvchi izohi:</strong> ${sub.feedback}
                                    </div>`
                                  : ''
                              }
                            </div>`
                          : ''
                      }
                    </div>

                    <button data-submit-hw="${hw.id}" class="open-hw-submit-btn edu-btn w-full py-2.5 ${
                      sub ? 'bg-slate-900 hover:bg-indigo-600' : 'bg-indigo-600 hover:bg-indigo-700'
                    } text-white text-xs font-bold rounded-xl shadow-sm transition">
                      ${sub ? '✏️ Javobni tahrirlash / qayta yuborish' : '📤 Vazifani topshirish'}
                    </button>
                  </div>`;
                })
                .join('')
            : '<div class="col-span-2 bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-400">Uy vazifalari topilmadi</div>'
        }
      </div>
    `;

    document.querySelectorAll('.hw-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.hwFilter = btn.dataset.hwF;
        render();
      });
    });

    document.querySelectorAll('.open-hw-submit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hw = allHomeworks.find((h) => h.id === btn.dataset.submitHw);
        if (hw) openStudentHomeworkModal(hw, student);
      });
    });
    return;
  }

  if (role === 'parent') {
    const parent = state.data.users.find((u) => u.id === state.user.id) || state.user;
    const children = state.data.users.filter((u) => u.role === 'student' && (parent.childIds || []).includes(u.id));

    container.eduHTML = `
      <div class="mb-6">
        <h2 class="text-2xl font-bold text-slate-900">📚 Farzandlarim Uy Vazifalari</h2>
        <p class="text-sm text-slate-500">Topshirilgan uy vazifalari va o'qituvchilar qo'ygan 100 ballik baholar</p>
      </div>
      <div class="space-y-6">
        ${children
          .map((child) => {
            const childHws = allHomeworks.filter((h) => h.groupId === child.groupId);
            return `
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <h3 class="font-bold text-lg text-slate-900">${child.name}</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                ${
                  childHws.length > 0
                    ? childHws
                        .map((hw) => {
                          const sub = (hw.submissions || []).find((s) => s.studentId === child.id);
                          const isGraded = sub && sub.score !== null && sub.score !== undefined;
                          return `
                          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                            <div class="flex justify-between font-bold">
                              <span class="text-slate-900">${hw.title}</span>
                              <span class="${isGraded ? 'text-emerald-600' : sub ? 'text-sky-600' : 'text-rose-600'}">
                                ${isGraded ? `${sub.score}/${hw.maxScore} ball` : sub ? 'Topshirgan' : 'Topshirmagan'}
                              </span>
                            </div>
                            <div class="text-slate-500">Muddat: ${hw.deadline}</div>
                            ${sub?.feedback ? `<div class="text-emerald-800 bg-emerald-50 p-2 rounded-lg">💬 ${sub.feedback}</div>` : ''}
                          </div>`;
                        })
                        .join('')
                    : '<div class="text-xs text-slate-400">Vazifalar mavjud emas</div>'
                }
              </div>
            </div>`;
          })
          .join('')}
      </div>
    `;
    return;
  }

  const availableGroups =
    role === 'teacher'
      ? state.data.groups.filter((g) => g.teacherId === state.user.id)
      : state.data.groups;
  const visibleHomeworks =
    role === 'teacher'
      ? allHomeworks.filter((h) => availableGroups.some((g) => g.id === h.groupId))
      : allHomeworks;

  container.eduHTML = `
    <div class="mb-6">
      <h2 class="text-2xl font-bold text-slate-900">📚 Uy Vazifalari (Homework Tracker)</h2>
      <p class="text-sm text-slate-500">Guruhlarga topshiriq va muddat belgilang, o'quvchi javoblarini 100 ballik tizimda baholang</p>
    </div>

    <form id="create-hw-form" class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-6 space-y-4">
      <h3 class="font-bold text-slate-900">+ Yangi Uy Vazifasi Berish</h3>
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input id="hw-title" placeholder="Vazifa mavzusi *" required class="sm:col-span-2 px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
        <select id="hw-group" class="px-3.5 py-2 text-sm border border-slate-300 rounded-xl">
          ${availableGroups.map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}
        </select>
        <input id="hw-deadline" type="date" value="${futureDateISO(3)}" required class="px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
      </div>
      <div class="flex flex-col sm:flex-row gap-3">
        <input id="hw-desc" placeholder="Topshiriq sharti va talablari *" required class="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
        <button type="submit" class="edu-btn px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow shrink-0">
          Vazifani e'lon qilish
        </button>
      </div>
    </form>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${visibleHomeworks
        .map((hw) => {
          const grp = state.data.groups.find((g) => g.id === hw.groupId);
          const groupStudents = state.data.users.filter((u) => u.role === 'student' && u.groupId === hw.groupId);
          const subCount = (hw.submissions || []).length;
          const gradedCount = (hw.submissions || []).filter((s) => s.score !== null && s.score !== undefined).length;

          return `
          <div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">${grp ? grp.name : 'Guruh'}</span>
                <div class="flex items-center gap-2">
                  <span class="text-xs font-semibold text-slate-500">📅 Muddat: <b>${hw.deadline}</b></span>
                  <button data-del-hw="${hw.id}" class="del-hw-btn px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold">✕</button>
                </div>
              </div>
              <h3 class="font-bold text-lg text-slate-900">${hw.title}</h3>
              <p class="text-xs text-slate-600 leading-relaxed">${hw.description}</p>
            </div>

            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs text-slate-500">
                Topshirdi: <b class="text-slate-900">${subCount} / ${groupStudents.length}</b> • Baholandi: <b class="text-emerald-600">${gradedCount}</b>
              </div>
              <button data-grade-hw="${hw.id}" class="open-grade-hw-btn edu-btn px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition">
                ✍️ Javoblarni tekshirish va baholash
              </button>
            </div>
          </div>`;
        })
        .join('')}
    </div>
  `;

  document.getElementById('create-hw-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/homeworks', {
        method: 'POST',
        body: JSON.stringify({
          title: document.getElementById('hw-title').value,
          groupId: document.getElementById('hw-group').value,
          teacherId: state.user.id,
          deadline: document.getElementById('hw-deadline').value,
          description: document.getElementById('hw-desc').value,
          maxScore: 100
        })
      });
      showToast('Yangi uy vazifasi guruhga yuborildi!');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.querySelectorAll('.del-hw-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/homeworks/${btn.dataset.delHw}`, { method: 'DELETE' });
        showToast("Uy vazifasi o'chirildi");
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll('.open-grade-hw-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hw = allHomeworks.find((h) => h.id === btn.dataset.gradeHw);
      if (hw) openTeacherGradeHomeworkModal(hw);
    });
  });
}

function openStudentHomeworkModal(hw, student) {
  const existing = (hw.submissions || []).find((s) => s.studentId === student.id) || {};
  const modalRoot = document.getElementById('modal-root');

  modalRoot.eduHTML = `
    <div class="modal-backdrop">
      <div class="modal-panel max-w-lg p-6">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <div>
            <h3 class="text-lg font-bold text-slate-900">📤 Vazifani Topshirish</h3>
            <p class="text-xs text-slate-500">${hw.title} (Muddat: ${hw.deadline})</p>
          </div>
          <button id="close-hw-sub-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 font-bold text-slate-600">✕</button>
        </div>

        <form id="student-hw-submit-form" class="space-y-4">
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <b>Topshiriq sharti:</b> ${hw.description}
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Javob matni *</label>
            <textarea id="hw-ans-text" rows="5" placeholder="Vazifa javobini shu yerga yozing..." class="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:outline-none">${existing.answerText || ''}</textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Havola (Google Docs, GitHub, Drive — ixtiyoriy)</label>
            <input id="hw-ans-link" type="url" value="${existing.linkUrl || ''}" placeholder="https://..." class="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="cancel-hw-sub-btn" class="edu-btn px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-xl">Bekor qilish</button>
            <button type="submit" class="edu-btn px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow">Yuborish</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('close-hw-sub-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-hw-sub-btn').addEventListener('click', closeModal);
  document.getElementById('student-hw-submit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/homeworks/${hw.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          studentId: student.id,
          answerText: document.getElementById('hw-ans-text').value,
          linkUrl: document.getElementById('hw-ans-link').value
        })
      });
      closeModal();
      showToast('Uy vazifasi muvaffaqiyatli topshirildi!');
      await loadState();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function openTeacherGradeHomeworkModal(hw) {
  const modalRoot = document.getElementById('modal-root');
  const groupStudents = state.data.users.filter((u) => u.role === 'student' && u.groupId === hw.groupId);

  function renderGradeModal() {
    const freshHw = (state.data.homeworks || []).find((h) => h.id === hw.id) || hw;
    modalRoot.eduHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel modal-panel-wide p-6 md:p-8">
          <div class="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
            <div>
              <h3 class="text-xl font-bold text-slate-900">✍️ Javoblarni Baholash (100 ballik tizim)</h3>
              <p class="text-xs text-slate-500">${freshHw.title} • Muddat: ${freshHw.deadline}</p>
            </div>
            <button id="close-grade-hw-modal" class="edu-btn w-8 h-8 rounded-lg bg-slate-100 font-bold text-slate-600">✕</button>
          </div>

          <div class="space-y-4">
            ${groupStudents
              .map((st) => {
                const sub = (freshHw.submissions || []).find((s) => s.studentId === st.id);
                return `
                <div class="p-4 rounded-2xl border ${sub ? 'bg-slate-50 border-slate-200' : 'bg-slate-50/50 border-slate-200/70'} space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span class="font-bold text-sm text-slate-900">${st.name}</span>
                      <span class="text-xs text-slate-400 ml-2">${st.phone || ''}</span>
                    </div>
                    ${
                      sub
                        ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold ${
                            sub.score !== null && sub.score !== undefined
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-sky-100 text-sky-700'
                          }">
                            ${sub.score !== null && sub.score !== undefined ? `✅ Baho: ${sub.score}/${freshHw.maxScore}` : `📥 Topshirdi: ${sub.submittedAt}`}
                          </span>`
                        : '<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700">Topshirilmagan</span>'
                    }
                  </div>

                  ${
                    sub
                      ? `<div class="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2">
                          ${sub.answerText ? `<div class="text-slate-800 whitespace-pre-line">${sub.answerText}</div>` : ''}
                          ${
                            sub.linkUrl
                              ? `<a href="${sub.linkUrl}" target="_blank" rel="noopener" class="inline-block text-indigo-600 font-bold underline">🔗 O'quvchi havolasini ochish</a>`
                              : ''
                          }
                        </div>
                        <form data-grade-st="${st.id}" class="grade-sub-form grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
                          <div class="sm:col-span-3">
                            <input name="score" type="number" min="0" max="${freshHw.maxScore}" value="${sub.score ?? 90}" required placeholder="Ball (0-100)" class="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white" />
                          </div>
                          <div class="sm:col-span-6">
                            <input name="feedback" value="${sub.feedback || ''}" placeholder="O'qituvchi izohi (ixtiyoriy)..." class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white" />
                          </div>
                          <div class="sm:col-span-3">
                            <button type="submit" class="edu-btn w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl">
                              Saqlash
                            </button>
                          </div>
                        </form>`
                      : ''
                  }
                </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('close-grade-hw-modal').addEventListener('click', closeModal);

    document.querySelectorAll('.grade-sub-form').forEach((form) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        try {
          await api(`/api/homeworks/${freshHw.id}/grade`, {
            method: 'PATCH',
            body: JSON.stringify({
              studentId: form.dataset.gradeSt,
              score: fd.get('score'),
              feedback: fd.get('feedback')
            })
          });
          showToast('Baho va izoh saqlandi!');
          await loadState();
          renderGradeModal();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  renderGradeModal();
}

// ==================== BAZA ZAXIRASI (JSON BACKUP) VA SERVER SYNC ====================
function getDefaultBranding() {
  return {
    centerName: 'EDUCONTROL',
    tagline: "O'quv markazini boshqarish va Mock-Lab imtihon tizimi",
    logoDataUrl: '',
    phone: '',
    address: '',
    directorName: "O'quv markaz direktori",
    receiptFooter: "To'lovingiz uchun rahmat! Ushbu chek tizim orqali tasdiqlangan."
  };
}

function getCenterBranding() {
  return { ...getDefaultBranding(), ...publicBranding, ...state.data?.branding };
}

async function saveCenterBranding(branding) {
  await api('/api/branding', { method: 'POST', body: JSON.stringify(branding) });
  publicBranding = branding;
}

function renderBrandLogoBadge(branding, sizeClass) {
  var sz = sizeClass || 'w-14 h-14 text-2xl';
  var letter = (branding.centerName || 'E').trim().charAt(0).toUpperCase() || 'E';
  if (branding.logoDataUrl) {
    return '<div class="' + sz + ' rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">' +
      '<img src="' + branding.logoDataUrl + '" alt="' + branding.centerName + '" class="w-full h-full object-cover" />' +
    '</div>';
  }
  return '<div class="' + sz + ' rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-extrabold shadow-lg shadow-indigo-600/25 shrink-0">' +
    letter +
  '</div>';
}

function applyWhiteLabelBrandingEverywhere() {
  var b = getCenterBranding();
  document.title = b.centerName + " — O'quv Markazi Boshqaruv Tizimi";

  // Sidebar va yuqori paneldagi nom va logotipni yangilash
  var aside = document.querySelector('aside');
  if (aside) {
    var walker = document.createTreeWalker(aside, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim() === 'EDUCONTROL') {
        node.nodeValue = b.centerName;
      }
    }
    var firstBadge = aside.querySelector('div');
    if (firstBadge && b.logoDataUrl) {
      var logoCandidates = aside.querySelectorAll('div');
      for (var i = 0; i < Math.min(logoCandidates.length, 8); i++) {
        var el = logoCandidates[i];
        if (el.children.length === 0 && el.textContent.trim() === 'E' && el.className.indexOf('rounded') !== -1) {
          el.eduHTML = '<img src="' + b.logoDataUrl + '" alt="Logo" class="w-full h-full object-cover rounded-xl" />';
          el.classList.remove('bg-indigo-600');
          el.classList.add('overflow-hidden', 'bg-white');
          break;
        }
      }
    }
  }

  // Modal oynadagi To'lov cheki va QR sertifikatga rekvizitlarni avtomatik qo'shish
  var modalRoot = document.getElementById('modal-root');
  if (!modalRoot || !modalRoot.innerHTML.trim()) return;
  var panel = modalRoot.querySelector('.modal-panel') || modalRoot.firstElementChild;
  if (!panel) return;

  var fullText = panel.textContent || '';
  var isReceiptModal =
    (fullText.indexOf('Chek') !== -1 || fullText.indexOf('Kvitansiya') !== -1) &&
    (fullText.indexOf("so'm") !== -1 || fullText.indexOf("To'lov") !== -1) &&
    fullText.indexOf('SERTIFIKAT') === -1;

  if (isReceiptModal && !panel.querySelector('[data-whitelabel-receipt="1"]')) {
    var headerBanner = document.createElement('div');
    headerBanner.setAttribute('data-whitelabel-receipt', '1');
    headerBanner.className = 'mb-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3';
    headerBanner.eduHTML =
      '<div class="flex items-center gap-3">' +
        renderBrandLogoBadge(b, 'w-11 h-11 text-lg') +
        '<div>' +
          '<div class="font-extrabold text-sm text-slate-900">' + b.centerName + '</div>' +
          (b.address ? '<div class="text-[11px] text-slate-500">📍 ' + b.address + '</div>' : '') +
          (b.phone ? '<div class="text-[11px] text-slate-500">📞 ' + b.phone + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<span class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">RASMIY CHEK</span>';

    var firstChild = panel.firstElementChild;
    if (firstChild && firstChild.nextSibling) {
      panel.insertBefore(headerBanner, firstChild.nextSibling);
    } else {
      panel.prepend(headerBanner);
    }

    if (b.receiptFooter) {
      var footerBanner = document.createElement('div');
      footerBanner.className = 'mt-3 pt-2.5 border-t border-dashed border-slate-300 text-center text-[11px] text-slate-500';
      footerBanner.textContent = b.receiptFooter;
      panel.appendChild(footerBanner);
    }
  }

  var isCertModal = fullText.indexOf('SERTIFIKAT') !== -1 || fullText.indexOf('CERT-') !== -1;
  if (isCertModal && !panel.querySelector('[data-whitelabel-cert="1"]')) {
    var certWalker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT, null);
    var cNode;
    while ((cNode = certWalker.nextNode())) {
      if (cNode.nodeValue && cNode.nodeValue.indexOf('EDUCONTROL') !== -1) {
        cNode.nodeValue = cNode.nodeValue.replace(/EDUCONTROL/g, b.centerName);
      }
    }
    var certMeta = document.createElement('div');
    certMeta.setAttribute('data-whitelabel-cert', '1');
    certMeta.className = 'mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500';
    certMeta.eduHTML =
      '<span>🏛️ <b>' + b.centerName + '</b>' + (b.address ? ' • ' + b.address : '') + (b.phone ? ' • ' + b.phone : '') + '</span>' +
      (b.directorName ? '<span>✍️ Tasdiqladi: <b>' + b.directorName + '</b></span>' : '');
    panel.appendChild(certMeta);
  }
}

(function observeBrandingUpdates() {
  var observer = new MutationObserver(function () {
    applyWhiteLabelBrandingEverywhere();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();

function renderWhiteLabelBrandingPage(container) {
  var b = getCenterBranding();
  var logoPreview = renderBrandLogoBadge(b, 'w-14 h-14 text-2xl');

  container.eduHTML =
    '<div class="mb-6 flex flex-wrap items-center justify-between gap-4">' +
      '<div>' +
        '<h2 class="text-2xl font-bold text-slate-900">🎨 Markaz Brendingi va Rekvizitlar (White-Label)</h2>' +
        '<p class="text-sm text-slate-500">Kiritilgan nom, logotip va aloqa ma\'lumotlari kirish sahifasiga, to\'lov cheklariga va QR-sertifikatlarga avtomatik tushadi</p>' +
      '</div>' +
    '</div>' +

    '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">' +
      '<form id="whitelabel-branding-form" class="lg:col-span-7 edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">' +
        '<h3 class="font-bold text-slate-900 border-b border-slate-100 pb-3">🏛️ O\'quv Markaz Ma\'lumotlari</h3>' +

        '<div class="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">' +
          '<div id="wl-logo-preview-box">' + logoPreview + '</div>' +
          '<div class="space-y-2 flex-1 min-w-[200px]">' +
            '<div class="text-xs font-bold text-slate-700">Markaz Logotipi (PNG, JPG, SVG)</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<input type="file" id="wl-logo-file" accept="image/*" class="hidden" />' +
              '<button type="button" id="wl-upload-logo-btn" class="edu-btn px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">🖼️ Logotip yuklash</button>' +
              '<button type="button" id="wl-clear-logo-btn" class="edu-btn px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold">Olib tashlash</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">O\'quv markaz nomi *</label>' +
            '<input id="wl-center-name" required value="' + b.centerName.replace(/"/g, '&quot;') + '" placeholder="Masalan: SMART ACADEMY" class="w-full px-3.5 py-2.5 text-sm font-bold border border-slate-300 rounded-xl" />' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">Telefon raqami *</label>' +
            '<input id="wl-phone" value="' + b.phone.replace(/"/g, '&quot;') + '" placeholder="+998 90 123 45 67" class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />' +
          '</div>' +
          '<div class="sm:col-span-2">' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">Shior / Qisqa tavsif (Kirish sahifasida ko\'rinadi)</label>' +
            '<input id="wl-tagline" value="' + b.tagline.replace(/"/g, '&quot;') + '" placeholder="Sifatli ta\'lim va zamonaviy imtihon tizimi" class="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl" />' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">Manzil (Chek va Sertifikatda chiqadi)</label>' +
            '<input id="wl-address" value="' + b.address.replace(/"/g, '&quot;') + '" placeholder="Toshkent sh., Yunusobod tumani" class="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl" />' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">Direktor / Mas\'ul shaxs (Sertifikat imzosi)</label>' +
            '<input id="wl-director" value="' + b.directorName.replace(/"/g, '&quot;') + '" placeholder="A. Karimov — Markaz direktori" class="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl" />' +
          '</div>' +
          '<div class="sm:col-span-2">' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">To\'lov cheki pastki matni</label>' +
            '<input id="wl-receipt-footer" value="' + b.receiptFooter.replace(/"/g, '&quot;') + '" class="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl" />' +
          '</div>' +
        '</div>' +

        '<div class="flex justify-end pt-2">' +
          '<button type="submit" class="edu-btn px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded-xl shadow">' +
            '💾 Brending va Rekvizitlarni Saqlash' +
          '</button>' +
        '</div>' +
      '</form>' +

      '<div class="lg:col-span-5 space-y-4">' +
        '<div class="edu-card bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">' +
          '<div class="text-xs font-extrabold uppercase text-slate-400">1. Kirish Sahifasi Ko\'rinishi</div>' +
          '<div class="p-4 rounded-2xl bg-slate-900 text-white text-center space-y-2">' +
            '<div class="flex justify-center">' + renderBrandLogoBadge(b, 'w-12 h-12 text-xl') + '</div>' +
            '<div class="font-extrabold text-base">' + b.centerName + '</div>' +
            '<div class="text-[11px] text-slate-300">' + b.tagline + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="edu-card bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">' +
          '<div class="text-xs font-extrabold uppercase text-slate-400">2. To\'lov Cheki va QR Sertifikat Sarlavhasi</div>' +
          '<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">' +
            '<div class="flex items-center gap-3">' +
              renderBrandLogoBadge(b, 'w-10 h-10 text-base') +
              '<div>' +
                '<div class="font-extrabold text-slate-900">' + b.centerName + '</div>' +
                '<div class="text-[11px] text-slate-500">📍 ' + (b.address || 'Manzil') + ' • 📞 ' + (b.phone || 'Telefon') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="pt-2 border-t border-dashed border-slate-300 text-[11px] text-slate-500">' + b.receiptFooter + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  var currentLogoDataUrl = b.logoDataUrl || '';
  var fileInp = document.getElementById('wl-logo-file');
  document.getElementById('wl-upload-logo-btn').addEventListener('click', function () {
    fileInp.click();
  });

  fileInp.addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 5000000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { showToast('PNG, JPEG yoki WebP rasm tanlang (5 MB gacha).', true); return; }
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var canvas = document.createElement('canvas');
        var maxSide = 220;
        var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        currentLogoDataUrl = canvas.toDataURL('image/png');
        document.getElementById('wl-logo-preview-box').eduHTML = renderBrandLogoBadge(
          Object.assign({}, b, { logoDataUrl: currentLogoDataUrl }),
          'w-14 h-14 text-2xl'
        );
        showToast('Logotip yuklandi! Saqlash tugmasini bosing.');
      };
      img.src = String(ev.target.result || '');
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('wl-clear-logo-btn').addEventListener('click', function () {
    currentLogoDataUrl = '';
    document.getElementById('wl-logo-preview-box').eduHTML = renderBrandLogoBadge(
      Object.assign({}, b, { logoDataUrl: '' }),
      'w-14 h-14 text-2xl'
    );
  });

  document.getElementById('whitelabel-branding-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await saveCenterBranding({
      centerName: document.getElementById('wl-center-name').value,
      phone: document.getElementById('wl-phone').value,
      tagline: document.getElementById('wl-tagline').value,
      address: document.getElementById('wl-address').value,
      directorName: document.getElementById('wl-director').value,
      receiptFooter: document.getElementById('wl-receipt-footer').value,
      logoDataUrl: currentLogoDataUrl
    });
    showToast('Markaz rekvizitlari saqlandi.');
    await loadState();
    } catch (error) { showToast(error.message, true); }
  });
}

// ==================== YANGILANGAN LOGIN, RO'YXATDAN O'TISH VA PAROLNI TIKLASH ====================
function renderKassaFreezeImportPage(container) {
  const db = state.data;
  if (state.user.role === 'cashier' && activeKassaSubTab === 'import') activeKassaSubTab = 'kassa';
  var payments = db.payments || [];
  var freezes = db.freezes || [];
  var students = db.users.filter((user) => user.role === 'student' && !user.archived);
  var groups = db.groups || [];
  var today = todayISO();

  var cashTotal = 0;
  var cardTotal = 0;
  var onlineTotal = 0;
  var todayTotal = 0;

  payments.forEach(function (p) {
    var amt = Number(p.amount || 0);
    var m = String(p.method || 'Naqd');
    if (m.indexOf('Karta') !== -1 || m.indexOf('Terminal') !== -1) cardTotal += amt;
    else if (m.indexOf('Click') !== -1 || m.indexOf('Payme') !== -1 || m.indexOf('Onlayn') !== -1) onlineTotal += amt;
    else cashTotal += amt;

    if (p.date === today) todayTotal += amt;
  });

  var activeFreezes = freezes.filter(function (f) { return f.status === 'active'; });
  var totalFreezeCredit = activeFreezes.reduce(function (s, f) { return s + Number(f.creditAmount || 0); }, 0);

  var studentOptsHtml = students.map(function (s) {
    var g = groups.find(function (gr) { return gr.id === s.groupId; });
    return '<option value="' + s.id + '" data-fee="' + (g?.monthlyFee ?? 0) + '">' +
      s.name + ' (' + (g ? g.name : 'Guruhsiz') + ')' +
    '</option>';
  }).join('');

  var subTabsHtml =
    '<div class="flex flex-wrap gap-2 mb-6">' +
      '<button type="button" data-kfi-tab="kassa" class="kfi-tab-btn edu-btn px-4 py-2.5 rounded-xl text-xs font-extrabold ' +
        (activeKassaSubTab === 'kassa' ? 'bg-indigo-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-700') + '">💵 Kassa & To\'lov Turlari</button>' +
      '<button type="button" data-kfi-tab="freeze" class="kfi-tab-btn edu-btn px-4 py-2.5 rounded-xl text-xs font-extrabold ' +
        (activeKassaSubTab === 'freeze' ? 'bg-indigo-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-700') + '">❄️ Darsni Muzlatish (Freeze)</button>' +
      '<button type="button" data-kfi-tab="import" class="kfi-tab-btn edu-btn px-4 py-2.5 rounded-xl text-xs font-extrabold ' +
        (activeKassaSubTab === 'import' ? 'bg-indigo-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-700') + '">📊 Excel (CSV) Ommaviy Import</button>' +
    '</div>';

  var sectionHtml = '';

  if (activeKassaSubTab === 'kassa') {
    var payRowsHtml = payments.slice(0, 40).map(function (p) {
      var st = (db.users || []).find(function (u) { return u.id === p.studentId; });
      var m = String(p.method || 'Naqd');
      var badgeCls = m.indexOf('Karta') !== -1
        ? 'bg-sky-100 text-sky-800'
        : (m.indexOf('Click') !== -1 || m.indexOf('Payme') !== -1 ? 'bg-purple-100 text-purple-800' : 'bg-emerald-100 text-emerald-800');
      return '<tr class="hover:bg-slate-50">' +
        '<td class="py-2.5 px-3 font-mono text-[11px] text-slate-500">' + (p.receiptNo || p.id) + '</td>' +
        '<td class="py-2.5 px-3 font-bold text-slate-900">' + (st ? st.name : (p.studentName || "O'quvchi")) + '</td>' +
        '<td class="py-2.5 px-3 font-extrabold text-emerald-700">' + formatSom(p.amount || 0) + '</td>' +
        '<td class="py-2.5 px-3"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ' + badgeCls + '">' + m + '</span></td>' +
        '<td class="py-2.5 px-3 text-slate-500">' + (p.date || today) + '</td>' +
      '</tr>';
    }).join('');

    sectionHtml =
      '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">' +
        '<form id="kassa-quick-pay-form" class="lg:col-span-5 edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">' +
          '<h3 class="font-bold text-slate-900 border-b border-slate-100 pb-3">🧾 Yangi To\'lov Qabul Qilish</h3>' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">O\'quvchi *</label>' +
            '<select id="kp-student" required class="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-300 rounded-xl">' + studentOptsHtml + '</select>' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">To\'lov turi (Kassa kesimi) *</label>' +
            '<div class="grid grid-cols-3 gap-2 text-xs">' +
              '<label class="p-2.5 rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 font-bold cursor-pointer bg-emerald-50/50 text-emerald-900">' +
                '<input type="radio" name="kpMethod" value="Naqd" checked /> <span>💵 Naqd</span>' +
              '</label>' +
              '<label class="p-2.5 rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 font-bold cursor-pointer bg-sky-50/50 text-sky-900">' +
                '<input type="radio" name="kpMethod" value="Karta" /> <span>💳 Karta</span>' +
              '</label>' +
              '<label class="p-2.5 rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 font-bold cursor-pointer bg-purple-50/50 text-purple-900">' +
                '<input type="radio" name="kpMethod" value="Click / Payme" /> <span>📱 Click/Payme</span>' +
              '</label>' +
            '</div>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-3">' +
            '<div>' +
              '<label class="block text-xs font-bold text-slate-600 mb-1">Summa (so\'m) *</label>' +
              '<input id="kp-amount" type="number" min="1" step="1" required class="w-full px-3.5 py-2.5 text-sm font-extrabold border border-slate-300 rounded-xl" />' +
            '</div>' +
            '<div>' +
              '<label class="block text-xs font-bold text-slate-600 mb-1">To‘lov sanasi *</label>' +
              '<input id="kp-date" type="date" required value="' + today + '" class="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl" />' +
            '</div>' +
          '</div>' +
          '<label class="block text-sm">Hisob davri<input id="kp-month" type="month" required value="' + state.month + '" class="edu-field"></label>' +
          '<div>' +
            '<label class="block text-xs font-bold text-slate-600 mb-1">Izoh (ixtiyoriy)</label>' +
            '<input id="kp-note" placeholder="Masalan: Dekabr oyi uchun to\'lov" class="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl" />' +
          '</div>' +
          '<button type="submit" class="edu-btn w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow">' +
            '✅ To\'lovni Tasdiqlash va Chek Chiqarish' +
          '</button>' +
        '</form>' +

        '<div class="lg:col-span-7 edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<h3 class="font-bold text-slate-900">📜 Oxirgi Kassa Tushumlari (' + payments.length + ')</h3>' +
            '<button type="button" id="btn-export-kassa-csv" class="edu-btn px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold">' +
              '📥 Excel (CSV) Yuklab Olish' +
            '</button>' +
          '</div>' +
          '<div class="overflow-x-auto max-h-96">' +
            '<table class="w-full text-left border-collapse text-xs">' +
              '<thead><tr class="border-b border-slate-200 text-slate-400 uppercase text-[11px]"><th class="py-2 px-3">Chek</th><th class="py-2 px-3">O\'quvchi</th><th class="py-2 px-3">Summa</th><th class="py-2 px-3">To\'lov turi</th><th class="py-2 px-3">Sana</th></tr></thead>' +
              '<tbody class="divide-y divide-slate-100">' + (payRowsHtml || '<tr><td colspan="5" class="py-6 text-center text-slate-400">Hali to\'lovlar mavjud emas</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>';
  } else if (activeKassaSubTab === 'freeze') {
    var freezeRowsHtml = freezes.map(function (f) {
      var isAct = f.status === 'active';
      return '<tr class="hover:bg-slate-50">' +
        '<td class="py-2.5 px-3 font-bold text-slate-900">' + f.studentName + '<div class="text-[11px] text-slate-400">' + f.groupName + '</div></td>' +
        '<td class="py-2.5 px-3 text-slate-600">' + f.fromDate + ' → ' + f.toDate + ' (<b>' + f.days + ' kun</b>)</td>' +
        '<td class="py-2.5 px-3 font-extrabold text-sky-700">+' + formatSom(f.creditAmount) + '</td>' +
        '<td class="py-2.5 px-3 text-slate-500">' + f.reason + '</td>' +
        '<td class="py-2.5 px-3 text-right">' +
          (isAct
            ? '<button type="button" data-resume-frz="' + f.id + '" class="resume-freeze-btn edu-btn px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">▶️ Darsga qaytarish</button>'
            : '<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[11px] font-bold">Yakunlangan</span>') +
        '</td>' +
      '</tr>';
    }).join('');

    sectionHtml =
      '<div class="space-y-6">' +
        '<form id="freeze-create-form" class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">' +
            '<div>' +
              '<h3 class="font-bold text-slate-900">❄️ Darsni Muzlatish (Freeze) va Kunbay Qayta Hisob-Kitob</h3>' +
              '<p class="text-xs text-slate-500">Tanlangan kunlar uchun oylik to\'lovdan kunbay kredit avtomatik hisoblanadi</p>' +
            '</div>' +
            '<div id="freeze-live-calc" class="px-3.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-extrabold">7 kun ≈ 151 667 so\'m</div>' +
          '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-12 gap-3">' +
            '<div class="sm:col-span-4">' +
              '<label class="block text-xs font-bold text-slate-600 mb-1">O\'quvchi *</label>' +
              '<select id="frz-st-sel" required class="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl">' + studentOptsHtml + '</select>' +
            '</div>' +
            '<div class="sm:col-span-2">' +
              '<label class="block text-xs font-bold text-slate-600 mb-1">Boshlanish *</label>' +
              '<input id="frz-start" type="date" required value="' + today + '" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />' +
            '</div>' +
            '<div class="sm:col-span-2">' +
              '<label class="block text-xs font-bold text-slate-600 mb-1">Tugash *</label>' +
              '<input id="frz-end" type="date" required value="' + today + '" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />' +
            '</div>' +
            '<div class="sm:col-span-4">' +
              '<label class="block text-xs font-bold text-slate-600 mb-1">Sabab *</label>' +
              '<input id="frz-reason" required placeholder="Masalan: Betoblik / Oilaviy safar" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />' +
            '</div>' +
          '</div>' +
          '<div class="flex justify-end">' +
            '<button type="submit" class="edu-btn px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold rounded-xl shadow">❄️ Muzlatishni Saqlash</button>' +
          '</div>' +
        '</form>' +

        '<div class="edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">' +
          '<h3 class="font-bold text-slate-900">📋 Muzlatilgan O\'quvchilar Ro\'yxati (' + freezes.length + ')</h3>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse text-xs">' +
              '<thead><tr class="border-b border-slate-200 text-slate-400 uppercase text-[11px]"><th class="py-2 px-3">O\'quvchi</th><th class="py-2 px-3">Muddat</th><th class="py-2 px-3">Balans Krediti</th><th class="py-2 px-3">Sabab</th><th class="py-2 px-3 text-right">Holat</th></tr></thead>' +
              '<tbody class="divide-y divide-slate-100">' + (freezeRowsHtml || '<tr><td colspan="5" class="py-6 text-center text-slate-400">Hali muzlatish qaydlari yo\'q</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>';
  } else {
    sectionHtml =
      '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">' +
        '<div class="lg:col-span-7 edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">' +
            '<div>' +
              '<h3 class="font-bold text-slate-900">📊 Excel / CSV dan O\'quvchilarni Ommaviy Yuklash</h3>' +
              '<p class="text-xs text-slate-500">Har bir qator: <code>F.I.Sh, Telefon, Guruh nomi, Oylik narx, Ota-ona telefoni</code></p>' +
            '</div>' +
            '<button type="button" id="btn-dl-sample-csv" class="edu-btn px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold">📥 Namuna CSV</button>' +
          '</div>' +

          '<div class="flex flex-wrap items-center gap-2">' +
            '<input type="file" id="bulk-csv-file" accept=".csv,.txt" class="hidden" />' +
            '<button type="button" id="btn-pick-csv-file" class="edu-btn px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold">📂 .CSV Faylni Tanlash</button>' +
            '<span class="text-xs text-slate-400">yoki pastdagi oynaga Exceldan nusxalab tashlang:</span>' +
          '</div>' +

          '<textarea id="bulk-csv-textarea" rows="7" placeholder="Aliyev Jasur, +998901112233, IELTS Intensive A1, 650000, +998909998877&#10;Karimova Nilufar, +998912223344, General English B1, 550000, +998934445566" class="w-full p-3 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600"></textarea>' +

          '<div class="flex flex-wrap justify-between items-center gap-2">' +
            '<button type="button" id="btn-preview-bulk" class="edu-btn px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">👁️ Tekshirish (Preview)</button>' +
            '<button type="button" id="btn-run-bulk-import" class="edu-btn px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow">🚀 Bazaga Ommaviy Import Qilish</button>' +
          '</div>' +
        '</div>' +

        '<div class="lg:col-span-5 edu-card bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">' +
          '<h3 class="font-bold text-slate-900">🔍 Yuklanadigan Ro\'yxat Ko\'rinishi</h3>' +
          '<div id="bulk-preview-box" class="text-xs text-slate-500 space-y-2 max-h-80 overflow-y-auto">' +
            '<div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">' +
              '<div class="font-bold text-slate-800">Avtomatik bajariladigan amallar:</div>' +
              '<div>1. Agar jadvaldagi <b>Guruh nomi</b> bazada bo\'lmasa, tizim uni avtomatik yaratadi.</div>' +
              '<div>2. Har bir o\'quvchiga telefon raqami login sifatida va <code>student123</code> paroli biriktiriladi.</div>' +
              '<div>3. Ota-ona telefoni ko\'rsatilgan bo\'lsa, ota-ona akkaunti ham avtomatik yaratilib farzandiga ulanadi.</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  container.eduHTML =
    '<div class="mb-6 flex flex-wrap items-center justify-between gap-4">' +
      '<div>' +
        '<h2 class="text-2xl font-bold text-slate-900">💳 Kassa Kesimi, Muzlatish & Ommaviy Import</h2>' +
        '<p class="text-sm text-slate-500">Naqd, Karta va Click/Payme tushumlari nazorati, kunbay muzlatish va Excel import</p>' +
      '</div>' +
    '</div>' +

    '<div class="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-6">' +
      '<div class="edu-card bg-white p-4 rounded-2xl border border-emerald-200 shadow-sm">' +
        '<div class="text-[11px] font-bold uppercase text-emerald-600">💵 Naqd Kassa</div>' +
        '<div class="text-lg font-extrabold text-slate-900 mt-0.5">' + formatSom(cashTotal) + '</div>' +
      '</div>' +
      '<div class="edu-card bg-white p-4 rounded-2xl border border-sky-200 shadow-sm">' +
        '<div class="text-[11px] font-bold uppercase text-sky-600">💳 Karta (Terminal)</div>' +
        '<div class="text-lg font-extrabold text-slate-900 mt-0.5">' + formatSom(cardTotal) + '</div>' +
      '</div>' +
      '<div class="edu-card bg-white p-4 rounded-2xl border border-purple-200 shadow-sm">' +
        '<div class="text-[11px] font-bold uppercase text-purple-600">📱 Click / Payme</div>' +
        '<div class="text-lg font-extrabold text-slate-900 mt-0.5">' + formatSom(onlineTotal) + '</div>' +
      '</div>' +
      '<div class="edu-card bg-white p-4 rounded-2xl border border-indigo-200 shadow-sm">' +
        '<div class="text-[11px] font-bold uppercase text-indigo-600">📅 Bugungi Tushum</div>' +
        '<div class="text-lg font-extrabold text-indigo-700 mt-0.5">' + formatSom(todayTotal) + '</div>' +
      '</div>' +
      '<div class="edu-card bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">' +
        '<div class="text-[11px] font-bold uppercase text-slate-500">❄️ Muzlatilgan Kredit</div>' +
        '<div class="text-lg font-extrabold text-sky-700 mt-0.5">' + formatSom(totalFreezeCredit) + '</div>' +
      '</div>' +
    '</div>' +

    subTabsHtml +
    sectionHtml;

  document.querySelectorAll('.kfi-tab-btn').forEach(function (btn) {
    if (state.user.role === 'cashier' && btn.dataset.kfiTab === 'import') { btn.remove(); return; }
    btn.addEventListener('click', function () {
      activeKassaSubTab = btn.dataset.kfiTab;
      renderKassaFreezeImportPage(container);
    });
  });

  if (activeKassaSubTab === 'kassa') {
    var kpStSel = document.getElementById('kp-student');
    var kpAmtInp = document.getElementById('kp-amount');
    if (kpStSel && kpAmtInp) {
      var syncFee = function () {
        var opt = kpStSel.options[kpStSel.selectedIndex];
        if (opt && opt.dataset.fee) kpAmtInp.value = opt.dataset.fee;
      };
      syncFee();
      kpStSel.addEventListener('change', syncFee);
    }

    bindPayment(document.getElementById('kassa-quick-pay-form'), () => ({
      studentId: document.getElementById('kp-student').value,
      amount: Number(document.getElementById('kp-amount').value),
      date: document.getElementById('kp-date').value,
      month: document.getElementById('kp-month').value,
      method: document.querySelector('input[name="kpMethod"]:checked')?.value || 'Naqd',
      note: document.getElementById('kp-note').value
    }));

    document.getElementById('btn-export-kassa-csv').addEventListener('click', function () {
      var lines = ['Chek,Oquvchi,Summa,Tolov_turi,Sana'];
      payments.forEach(function (p) {
        var st = (db.users || []).find(function (u) { return u.id === p.studentId; });
        lines.push([p.receiptNo || p.id, st?.name || p.studentName, p.amount, p.method, p.date].map(csvCell).join(','));
      });
      downloadCsvText('kassa-hisobot-' + todayISO() + '.csv', lines.join('\n'));
      showToast('Kassa hisoboti (.csv) yuklab olindi!');
    });
  }

  if (activeKassaSubTab === 'freeze') {
    var fSel = document.getElementById('frz-st-sel');
    var fStart = document.getElementById('frz-start');
    var fEnd = document.getElementById('frz-end');
    var fCalcBadge = document.getElementById('freeze-live-calc');

    var updateFreezePreview = function () {
      var opt = fSel && fSel.options[fSel.selectedIndex];
      var fee = Number(opt?.dataset.fee ?? 0);
      var d1 = new Date(fStart.value || today);
      var d2 = new Date(fEnd.value || today);
      var days = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);
      var credit = Math.round((fee / 30) * days);
      fCalcBadge.textContent = days + ' kun = +' + formatSom(credit) + ' kredit';
    };
    updateFreezePreview();
    fSel.addEventListener('change', updateFreezePreview);
    fStart.addEventListener('change', updateFreezePreview);
    fEnd.addEventListener('change', updateFreezePreview);

    document.getElementById('freeze-create-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      try {
        await api('/api/freezes', {
          method: 'POST',
          body: JSON.stringify({
            studentId: fSel.value,
            fromDate: fStart.value,
            toDate: fEnd.value,
            reason: document.getElementById('frz-reason').value
          })
        });
        showToast('❄️ Dars muzlatildi va balans krediti hisoblandi!');
        await loadState();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.querySelectorAll('.resume-freeze-btn').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        try {
          await api('/api/freezes/' + btn.dataset.resumeFrz + '/resume', { method: 'PATCH' });
          showToast('▶️ O\'quvchi darslarga qaytarildi!');
          await loadState();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  if (activeKassaSubTab === 'import') {
    var txtArea = document.getElementById('bulk-csv-textarea');
    var prevBox = document.getElementById('bulk-preview-box');
    var csvFileInp = document.getElementById('bulk-csv-file');

    document.getElementById('btn-dl-sample-csv').addEventListener('click', function () {
      var sample = [
        'F.I.Sh,Telefon,Guruh nomi,Oylik tolov,Ota-ona telefoni',
        'Aliyev Jasur,+998901112233,IELTS Intensive A1,650000,+998909998877',
        'Karimova Nilufar,+998912223344,General English B1,550000,+998934445566'
      ].join('\n');
      downloadCsvText('namuna-oquvchilar.csv', sample);
    });

    document.getElementById('btn-pick-csv-file').addEventListener('click', function () {
      csvFileInp.click();
    });

    csvFileInp.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        txtArea.value = String(ev.target.result || '');
        document.getElementById('btn-preview-bulk').click();
      };
      reader.readAsText(f);
    });

    document.getElementById('btn-preview-bulk').addEventListener('click', function () {
      let rows;
      try { rows = parseBulkCsvRows(txtArea.value); }
      catch (error) { showToast(error.message, true); return; }
      if (rows.length === 0) {
        prevBox.eduHTML = '<div class="p-3 rounded-xl bg-rose-50 text-rose-700 font-bold">Jadval qatorlari topilmadi. Format: Ism, Telefon, Guruh, Narx</div>';
        return;
      }
      prevBox.eduHTML =
        '<div class="font-bold mb-2">' + rows.length + ' ta qator tekshirildi</div>' +
        rows.map(function (r, idx) {
          return '<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">' +
            '<div><b>' + (idx + 1) + '. ' + escapeHTML(r.name) + '</b> <span class="text-slate-700">(' + escapeHTML(r.error || r.phone) + ')</span></div>' +
            '<span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">' + escapeHTML(r.groupName) + '</span>' +
          '</div>';
        }).join('');
    });

    document.getElementById('btn-run-bulk-import').addEventListener('click', async function () {
      let rows;
      try { rows = parseBulkCsvRows(txtArea.value); }
      catch (error) { showToast(error.message, true); return; }
      if (rows.length === 0) {
        showToast("Avval o'quvchilar ro'yxatini kiriting!", true);
        return;
      }
      if (rows.some((row) => row.error)) { showToast('Avval xato qatorlarni tuzating.', true); return; }
      try {
        const result = await api('/api/import/students', { method: 'POST', body: JSON.stringify({ rows }) });
        showToast(`${result.addedStudents} ta o‘quvchi va ${result.addedGroups} ta guruh import qilindi.`);
        await loadState();
      } catch (error) {
        showToast(error.message, true);
      }
    });
  }
}

bootstrap();
