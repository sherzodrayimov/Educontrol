'use strict';

const ICONS = {
  overview: '<rect x="3" y="3" width="7" height="9" rx="1.2"/><rect x="14" y="3" width="7" height="5" rx="1.2"/><rect x="14" y="12" width="7" height="9" rx="1.2"/><rect x="3" y="16" width="7" height="5" rx="1.2"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-14a3 3 0 0 1 0 6m5 8v-2a4 4 0 0 0-3-3.9"/>',
  lead: '<path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 8v-2a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2m4-9v6m-3-3h6"/>',
  student: '<path d="m2 10 10-5 10 5-10 5L2 10Zm4 2v5a10 10 0 0 0 12 0v-5m4-1v6"/>',
  attendance: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-6 8 2 2 4-4"/>',
  book: '<path d="M12 6a5 5 0 0 0-4-2H3v15h5a5 5 0 0 1 4 2m0-15a5 5 0 0 1 4-2h5v15h-5a5 5 0 0 0-4 2m0-15v15"/>',
  wallet: '<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2m0 0a2 2 0 0 0 2 2h15a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6m18 6h-5a2 2 0 0 0 0 4h5"/>',
  finance: '<path d="M3 3v18h18M7 15l4-4 4 2 5-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4m-5 3h18m-12 5h1m4 0h1m-6 3h1"/>',
  exam: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 15h8m-8 3h4"/>',
  trophy: '<path d="M8 21h8m-4-4v4M7 4h10v6a5 5 0 1 1-10 0V4Zm0 3H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/>',
  building: '<path d="M3 21h18M5 21V7l7-4 7 4v14m-9 0v-4h4v4M9 9h.01M15 9h.01M9 13h.01M15 13h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 2-.7 2.5-2 .9-2.4-.9-2.4 2.4.9 2.4-.9 2L0 12l2.5.7.9 2-.9 2.4 2.4 2.4 2.4-.9 2 .9.7 2.5h4l.7-2.5 2-.9 2.4.9 2.4-2.4-.9-2.4.9-2L24 12l-2.5-.7-.9-2 .9-2.4-2.4-2.4-2.4.9-2-.9L14 2Z" transform="translate(2 2) scale(.83)"/>',
  cards: '<rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2m4-3h6m-6 3h3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  logout: '<path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m3-12 4 4-4 4m4-4H9"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  forward: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/>',
  receipt: '<path d="M5 4v16l3-2 4 2 4-2 3 2V4l-3 2-4-2-4 2-3-2Zm4 6h6m-6 4h6"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 5-2 6-2 7s1 1 2 1h12c1 0 2 0 2-1s-2-2-2-7m-8 12h4"/>',
  eye: '<path d="M2 12s3-5 10-5 10 5 10 5-3 5-10 5S2 12 2 12Z"/><circle cx="12" cy="12" r="2"/>'
};

function icon(name) {
  return `<svg aria-hidden="true" class="ui-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.overview}</svg>`;
}

function brandMark(brand) {
  return `<span class="brand-mark">${brand.logoDataUrl
    ? `<img src="${escapeHTML(brand.logoDataUrl)}" alt="">`
    : '<span aria-hidden="true">E<span></span></span>'}</span>`;
}

const uzMonths = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const uzMonthsShort = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const weekdayInTashkent = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Tashkent' });
const weekdays = { Mon: 'Dushanba', Tue: 'Seshanba', Wed: 'Chorshanba', Thu: 'Payshanba', Fri: 'Juma', Sat: 'Shanba', Sun: 'Yakshanba' };

function displayDate(value) {
  const date = new Date(String(value || '').slice(0, 10) + 'T12:00:00Z');
  return Number.isFinite(+date) ? `${date.getUTCDate()}-${uzMonths[date.getUTCMonth()]}` : '—';
}

function initials(name) {
  return String(name || 'E').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

const sidebarGroups = [
  ['Ish maydoni', ['dashboard', 'leads', 'students']],
  ['Ta’lim jarayoni', ['groups_teachers', 'timetable', 'attendance', 'homeworks', 'tests', 'leaderboard']],
  ['Moliya', ['kassa_freeze', 'finance', 'payroll']],
  ['Sozlamalar', ['telegram', 'branding', 'system_sync']]
];

function sidebarNav(menu, role) {
  const byId = new Map(menu.map((item) => [item.id, item]));
  const groups = role === 'admin' ? sidebarGroups : [['Kabinet', menu.map((item) => item.id)]];
  return groups.map(([label, ids]) => `<section class="nav-group" aria-label="${label}">
    <p>${label}</p>${ids.map((id) => {
      const item = byId.get(id);
      return item ? `<button type="button" data-tab="${id}" class="nav-btn" ${state.activeTab === id ? 'aria-current="page"' : ''}>
        ${icon(item.icon)}<span>${item.label}</span>
      </button>` : '';
    }).join('')}</section>`).join('');
}

function workspaceFrame(menu) {
  const brand = getCenterBranding();
  const active = menu.find((item) => item.id === state.activeTab) || menu[0];
  return `
    <a href="#main-content" class="skip-link">Asosiy tarkibga o‘tish</a>
    <button type="button" class="nav-shade" data-drawer-close aria-label="Menyuni yopish" hidden></button>
    <aside id="workspace-sidebar" class="workspace-sidebar">
      <div class="sidebar-brand">${brandMark(brand)}<div><strong>${escapeHTML(brand.centerName)}</strong><span>Markaz boshqaruvi</span></div>
        <button type="button" class="icon-button sidebar-close" data-drawer-close aria-label="Menyuni yopish">${icon('close')}</button>
      </div>
      <nav id="primary-navigation" aria-label="Asosiy menyu">${sidebarNav(menu, state.user.role)}</nav>
      <div class="sidebar-account">
        <span class="person-avatar" aria-hidden="true">${escapeHTML(initials(state.user.name))}</span>
        <div><strong>${escapeHTML(state.user.name)}</strong><span>${ROLE_LABELS[state.user.role]}</span></div>
        <button type="button" id="logout-btn" class="icon-button" aria-label="Hisobdan chiqish" title="Hisobdan chiqish">${icon('logout')}</button>
      </div>
    </aside>
    <div class="workspace-body">
      <header class="workspace-header">
        <div class="workspace-trail">
          <button type="button" id="mobile-nav-toggle" class="icon-button" aria-label="Menyuni ochish" aria-expanded="false" aria-controls="workspace-sidebar">${icon('menu')}</button>
          <span class="trail-root">Ish maydoni</span><span class="trail-separator">${icon('forward')}</span>
          <span class="trail-current">${escapeHTML(active.label)}</span>
        </div>
        <div class="workspace-tools">
          <button type="button" id="open-command" class="search-trigger" aria-haspopup="dialog" aria-label="Bo‘lim yoki o‘quvchini qidirish">
            ${icon('search')}<span>Qidirish</span><kbd aria-hidden="true">${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          ${DEMO ? '<span class="mode-pill">Sinov rejimi</span>' : ''}
        </div>
      </header>
      <main id="workspace-main" class="workspace-main">
        <div id="main-content" class="workspace-content" tabindex="-1"></div>
      </main>
    </div>`;
}

function openWorkspaceTab(tabId, focusId) {
  if (!state.user || !menuFor(state.user).some((item) => item.id === tabId)) return;
  if (document.querySelector('#modal-root .modal-panel')) closeModal();
  state.activeTab = tabId;
  state.mobileMenuOpen = false;
  render();
  const target = document.getElementById(focusId || 'main-content') || document.getElementById('main-content');
  target?.focus({ preventScroll: !focusId });
}

function setMobileNavigation(open, restoreFocus = true) {
  const root = document.getElementById('app');
  const sidebar = root.querySelector('.workspace-sidebar');
  if (!sidebar) return;
  const wasOpen = state.mobileMenuOpen;
  const mobile = matchMedia('(max-width: 959px)').matches;
  state.mobileMenuOpen = open;
  root.classList.toggle('drawer-open', open);
  root.classList.toggle('drawer-closing', mobile && wasOpen && !open);
  sidebar.inert = mobile && !open;
  root.querySelector('.nav-shade').hidden = !open;
  root.querySelector('.workspace-body').inert = open;
  const toggle = root.querySelector('#mobile-nav-toggle');
  toggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('mobile-menu-open', open && mobile);
  if (open) {
    requestAnimationFrame(() => {
      if (state.mobileMenuOpen && sidebar.isConnected) (sidebar.querySelector('[aria-current="page"]') || sidebar.querySelector('.nav-btn'))?.focus();
    });
  } else if (restoreFocus) toggle.focus();
}

function bindWorkspace(root) {
  root.querySelector('#mobile-nav-toggle').addEventListener('click', () => setMobileNavigation(true));
  for (const button of root.querySelectorAll('[data-drawer-close]')) button.addEventListener('click', () => setMobileNavigation(false));
  for (const button of root.querySelectorAll('.nav-btn')) button.addEventListener('click', () => openWorkspaceTab(button.dataset.tab));
  root.querySelector('#logout-btn').addEventListener('click', logout);
  root.querySelector('#open-command').addEventListener('click', openWorkspaceSearch);
  const sidebar = root.querySelector('#workspace-sidebar');
  sidebar.addEventListener('animationend', (event) => {
    if (event.animationName === 'drawer-out') root.classList.remove('drawer-closing');
  });
  sidebar.addEventListener('keydown', (event) => {
    if (!state.mobileMenuOpen || event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll('button')].filter((button) => button.getClientRects().length);
    if (event.shiftKey && document.activeElement === controls[0]) {
      event.preventDefault();
      controls.at(-1)?.focus();
    } else if (!event.shiftKey && document.activeElement === controls.at(-1)) {
      event.preventDefault();
      controls[0]?.focus();
    }
  });
}

function searchKey(value) {
  return String(value || '').toLocaleLowerCase('uz-UZ').replace(/[‘’ʻʼ`']/g, '').trim();
}

function openWorkspaceSearch() {
  if (!state.user || state.mobileMenuOpen || document.querySelector('#modal-root .modal-panel')) return;
  const root = document.getElementById('modal-root');
  root.eduHTML = `<div class="modal-backdrop search-backdrop"><section class="modal-panel command-panel">
    <div class="dialog-head"><h2>Qidiruv</h2><button type="button" id="close-command" class="icon-button" aria-label="Qidiruvni yopish">${icon('close')}</button></div>
    <label class="search-input">${icon('search')}<input id="command-query" data-dialog-focus type="search" aria-label="Qidiruv so‘rovi" autocomplete="off"
      placeholder="${state.user.role === 'admin' ? 'Bo‘lim, ism yoki telefon' : 'Bo‘lim nomini yozing'}"></label>
    <div id="command-results" class="command-results"></div><p id="command-status" class="visually-hidden" role="status"></p>
  </section></div>`;
  const input = root.querySelector('#command-query');
  const results = root.querySelector('#command-results');
  const sections = menuFor(state.user).map((item) => ({ label: item.label, icon: item.icon, tab: item.id }));
  const people = state.user.role === 'admin'
    ? state.data.users.filter((person) => person.role === 'student' && !person.archived)
      .map((person) => ({ label: person.name, meta: person.phone, icon: 'student', student: person.id })) : [];
  let hits = sections.slice(0, 7);
  function paint() {
    const query = searchKey(input.value);
    const digits = query.replace(/\D/g, '');
    hits = query
      ? [...sections, ...people].filter((row) => searchKey(row.label).includes(query) ||
          digits.length >= 3 && String(row.meta || '').replace(/\D/g, '').includes(digits)).slice(0, 10)
      : sections.slice(0, 7);
    results.eduHTML = hits.length ? hits.map((row, index) => `<button type="button" data-hit="${index}" class="command-result">
        <span class="icon-tile">${icon(row.icon)}</span><span><strong>${escapeHTML(row.label)}</strong>${row.meta ? `<small>${escapeHTML(row.meta)}</small>` : ''}</span>${icon('forward')}
      </button>`).join('') : '<p class="empty-message">Mos natija topilmadi.</p>';
    root.querySelector('#command-status').textContent = `${hits.length} ta natija`;
  }
  function choose(index) {
    const hit = hits[index];
    if (!hit) return;
    if (hit.tab) openWorkspaceTab(hit.tab);
    else openStudentOverview(hit.student);
  }
  input.addEventListener('input', paint);
  root.querySelector('#close-command').addEventListener('click', closeModal);
  results.addEventListener('click', (event) => {
    const result = event.target.closest('[data-hit]');
    if (result) choose(Number(result.dataset.hit));
  });
  root.querySelector('.command-panel').addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    const buttons = [...results.querySelectorAll('button')];
    if (event.key === 'Enter' && event.target === input) { event.preventDefault(); choose(0); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const index = buttons.indexOf(document.activeElement);
      const target = event.key === 'ArrowDown' ? Math.min(index + 1, buttons.length - 1) : index - 1;
      (buttons[target] || input).focus();
    }
  });
  paint();
}

function openStudentOverview(studentId) {
  if (state.user?.role !== 'admin') return;
  const student = state.data.users.find((user) => user.id === studentId && user.role === 'student' && !user.archived);
  if (!student) return;
  const finance = getStudentFinance(student);
  const payments = state.data.payments.filter((payment) => payment.studentId === student.id).slice(0, 5);
  const root = document.getElementById('modal-root');
  root.eduHTML = `<div class="modal-backdrop"><section class="modal-panel profile-panel">
    <div class="dialog-head"><h2>O‘quvchi kartochkasi</h2><button type="button" id="close-profile" class="icon-button" aria-label="Kartochkani yopish">${icon('close')}</button></div>
    <div class="profile-summary"><span class="person-avatar" aria-hidden="true">${escapeHTML(initials(student.name))}</span>
      <div><h3>${escapeHTML(student.name)}</h3><p>${escapeHTML(finance.groupName)}${student.phone ? ` · ${escapeHTML(student.phone)}` : ''}</p></div>
    </div>
    <dl class="profile-finance"><div><dt>Hisob davri</dt><dd>${escapeHTML(state.month)}</dd></div>
      <div><dt>To‘langan</dt><dd>${formatSom(finance.paid)}</dd></div>
      <div><dt>Qolgan qarz</dt><dd class="${finance.debt ? 'is-warning' : ''}">${formatSom(finance.debt)}</dd></div></dl>
    <h3 class="profile-activity-title">So‘nggi to‘lovlar</h3>
    <div class="activity-list">${payments.map((payment) => `<button type="button" data-profile-receipt="${escapeHTML(payment.id)}" class="activity-row">
      <span class="icon-tile">${icon('receipt')}</span><span><strong>${escapeHTML(payment.method)}</strong><small>${displayDate(payment.date)}</small></span>
      <strong class="activity-amount">${formatSom(payment.amount)}</strong>${icon('forward')}
    </button>`).join('') || '<p class="empty-message">Bu o‘quvchi uchun to‘lov yozuvi yo‘q.</p>'}</div>
    <div class="dialog-actions"><button type="button" id="edit-profile" class="button-secondary">Tahrirlash</button>
      <button type="button" id="pay-profile" class="button-primary">To‘lov kiritish</button></div>
  </section></div>`;
  root.querySelector('#close-profile').addEventListener('click', closeModal);
  root.querySelector('#edit-profile').addEventListener('click', () => openEditStudentModal(student));
  root.querySelector('#pay-profile').addEventListener('click', () => {
    activeKassaSubTab = 'kassa';
    openWorkspaceTab('kassa_freeze', 'kp-amount');
    const picker = document.getElementById('kp-student');
    if (picker) {
      picker.value = student.id;
      picker.dispatchEvent(new Event('change'));
      document.getElementById('kp-amount').value = finance.debt || '';
    }
  });
  for (const button of root.querySelectorAll('[data-profile-receipt]')) button.addEventListener('click', () => {
    const payment = payments.find((item) => item.id === button.dataset.profileReceipt);
    if (payment) openReceiptModal(payment);
  });
}

function dashboardTotals(data, month) {
  const current = new Date(month + '-01T12:00:00Z');
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(current);
    date.setUTCMonth(date.getUTCMonth() + index - 5);
    const value = date.toISOString().slice(0, 7);
    return { month: value, label: uzMonthsShort[date.getUTCMonth()], ...monthlyTotals(data, value) };
  });
}

function dashboardChart(data) {
  const totals = dashboardTotals(data, state.month);
  const max = Math.max(1, ...totals.flatMap((item) => [item.revenue, item.expenses + item.payroll]));
  const hasActivity = totals.some((item) => item.revenue || item.expenses || item.payroll);
  return `<section class="surface cash-activity rise">
    <div class="section-head"><div><h2>Pul oqimi</h2><p>Tanlangan davrgacha bo‘lgan oxirgi 6 oy</p></div>
      <button type="button" class="text-button" data-dashboard-tab="finance">Moliya hisoboti ${icon('arrow')}</button></div>
    ${hasActivity ? `<div class="chart-legend"><span><i></i>Tushum</span><span><i></i>Xarajat va oylik</span></div>
      <div class="cash-chart" role="group" aria-label="Olti oy bo‘yicha tushum va xarajat">
        ${totals.map((item, index) => {
          const cost = item.expenses + item.payroll;
          const label = `${item.month}. Tushum: ${formatSom(item.revenue)}. Xarajat va oylik: ${formatSom(cost)}.`;
          return `<div class="chart-column">
            <button type="button" class="chart-pair ${item.month === state.month ? 'is-selected' : ''}" data-chart-month="${item.month}"
              aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}" aria-pressed="${item.month === state.month}" style="--order:${index}">
              <span class="chart-bar is-income" style="--value:${item.revenue / max * 100}%"></span>
              <span class="chart-bar is-cost" style="--value:${cost / max * 100}%"></span>
            </button><span>${escapeHTML(item.label)}</span>
          </div>`;
        }).join('')}
      </div>` : `<div class="chart-empty"><span class="icon-tile">${icon('finance')}</span>
        <p>Bu davrda moliyaviy yozuvlar yo‘q.</p><button class="text-button" type="button" data-dashboard-tab="kassa_freeze">Kassani ochish ${icon('arrow')}</button></div>`}
  </section>`;
}

function renderAdminDashboard(container) {
  const data = state.data;
  const students = data.users.filter((user) => user.role === 'student' && !user.archived);
  const openLeads = data.leads.filter((lead) => lead.stage !== 'enrolled');
  const paid = students.filter((user) => getStudentFinance(user).isPaid).length;
  const debtors = students.filter((user) => getStudentFinance(user).debt > 0).length;
  const finance = monthlyTotals(data, state.month);
  const today = todayISO();
  const scheduled = data.timetable.filter((slot) => slot.day === weekdays[weekdayInTashkent.format(new Date())])
    .sort((a, b) => a.time.localeCompare(b.time));
  const groupIds = [...new Set(scheduled.map((slot) => slot.groupId))];
  const pending = groupIds.filter((groupId) => students.some((student) => student.groupId === groupId
    && !data.attendanceRecords.some((record) => record.date === today && record.groupId === groupId && record.studentId === student.id)));
  const followUps = openLeads.filter((lead) => lead.followUpDate && lead.followUpDate <= today).sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  const recentPayments = data.payments.filter((payment) => payment.month === state.month).slice(0, 4);
  const newLeads = openLeads.filter((lead) => lead.stage === 'new').length;
  const metrics = [
    ['student', 'mint', 'Faol o‘quvchilar', students.length, `${paid} ta to‘langan · ${debtors} ta qarzdor`, 'students'],
    ['lead', 'blue', 'Faol murojaatlar', openLeads.length, `${newLeads} ta yangi murojaat`, 'leads'],
    ['wallet', 'sand', 'Oylik tushum', formatSom(finance.revenue), 'Tanlangan hisob davri', 'finance'],
    ['finance', 'lilac', 'Sof foyda', formatSom(finance.profit), `Xarajat va oylik: ${formatSom(finance.expenses + finance.payroll)}`, 'finance']
  ];
  container.eduHTML = `
    <div class="dashboard-flow">
      <div class="overview-intro">
        <div><h1>Boshqaruv paneli</h1><p>Markazingizning kundalik ishlari va oylik natijalari.</p></div>
        ${monthPicker()}
      </div>
      <section class="today-banner rise">
        <div class="banner-copy">
          <span class="banner-date">${icon('calendar')}${displayDate(today)}</span>
          <h2>Bugungi ishlar</h2>
          <div class="banner-actions">
            <button type="button" class="button-banner" data-dashboard-tab="attendance" data-focus="att-group-select">${icon('attendance')}Davomatni belgilash</button>
            <button type="button" class="button-banner is-outline" data-dashboard-tab="kassa_freeze" data-focus="kp-student">${icon('plus')}To‘lov kiritish</button>
          </div>
        </div>
        <div class="banner-summary">
          <button type="button" data-dashboard-tab="timetable"><span>${icon('calendar')} Darslar</span><strong>${scheduled.length}</strong></button>
          <button type="button" data-dashboard-tab="attendance"><span>${icon('attendance')} Davomati to‘liq emas</span><strong>${pending.length}</strong></button>
          <button type="button" data-dashboard-tab="leads" data-only-due="true"><span>${icon('bell')} Bog‘lanish kerak</span><strong>${followUps.length}</strong></button>
        </div>
      </section>
      <div class="metrics-grid">
        ${metrics.map(([glyph, tone, label, amount, info, tab], index) => `
          <button type="button" data-dashboard-tab="${tab}" class="metric surface rise" style="--order:${index}">
            <span class="metric-top"><span class="icon-tile ${tone}">${icon(glyph)}</span>${icon('forward')}</span>
            <span class="metric-label">${label}</span><strong class="metric-value">${amount}</strong><small>${info}</small>
          </button>`).join('')}
      </div>
      <div class="dashboard-grid">
        ${dashboardChart(data)}
        <section class="surface next-lessons rise">
          <div class="section-head"><div><h2>Bugungi darslar</h2><p>${scheduled.length ? `${scheduled.length} ta mashg‘ulot` : 'Haftalik jadval'}</p></div>
            <button type="button" class="icon-button" data-dashboard-tab="timetable" aria-label="Dars jadvaliga o‘tish" title="Dars jadvali">${icon('arrow')}</button></div>
          <div class="activity-list">${scheduled.slice(0, 5).map((slot) => `
            <button type="button" class="activity-row" data-lesson-group="${escapeHTML(slot.groupId)}">
              <span class="icon-tile mint">${icon('calendar')}</span><span><strong>${escapeHTML(slot.groupName)}</strong><small>${escapeHTML(slot.time)} · ${escapeHTML(slot.room)}</small></span>${icon('forward')}
            </button>`).join('') || '<p class="empty-message">Bugun jadvalga dars qo‘yilmagan.</p>'}</div>
        </section>
        <section class="surface rise">
          <div class="section-head"><div><h2>So‘nggi to‘lovlar</h2><p>Tanlangan hisob davri</p></div>
            <button type="button" class="text-button" data-dashboard-tab="kassa_freeze">Kassa ${icon('arrow')}</button></div>
          <div class="activity-list">${recentPayments.map((payment) => `
            <button type="button" class="activity-row" data-dashboard-receipt="${escapeHTML(payment.id)}">
              <span class="icon-tile mint">${icon('receipt')}</span><span><strong>${escapeHTML(payment.studentName)}</strong><small>${displayDate(payment.date)} · ${escapeHTML(payment.method)}</small></span>
              <strong class="activity-amount">${formatSom(payment.amount)}</strong>
            </button>`).join('') || '<p class="empty-message">Bu davrda to‘lovlar qayd etilmagan.</p>'}</div>
        </section>
        <section class="surface rise">
          <div class="section-head"><div><h2>Qayta bog‘lanish</h2><p>Bugungi va muddati o‘tgan eslatmalar</p></div>
            <button type="button" class="icon-button" data-dashboard-tab="leads" aria-label="Murojaatlarni ochish" title="Murojaatlar">${icon('arrow')}</button></div>
          <div class="activity-list">${followUps.slice(0, 4).map((lead) => `
            <button type="button" class="activity-row" data-follow-up="${escapeHTML(lead.id)}">
              <span class="icon-tile sand">${icon('bell')}</span><span><strong>${escapeHTML(lead.name)}</strong><small>${displayDate(lead.followUpDate)} · ${escapeHTML(lead.course)}</small></span>${icon('forward')}
            </button>`).join('') || '<p class="empty-message">Bugun qayta bog‘lanish uchun eslatma yo‘q.</p>'}</div>
        </section>
      </div>
    </div>`;

  container.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target || !container.contains(target)) return;
    const { dashboardTab, focus, lessonGroup, chartMonth, dashboardReceipt, followUp } = target.dataset;
    if (dashboardTab) {
      if (dashboardTab === 'attendance') {
        state.selectedAttendanceDate = today;
        if (pending.length) state.selectedAttendanceGroupId = pending[0];
      }
      if (dashboardTab === 'kassa_freeze') activeKassaSubTab = 'kassa';
      if (dashboardTab === 'leads') state.leadFollowUpFilter = target.dataset.onlyDue === 'true';
      openWorkspaceTab(dashboardTab, focus);
    } else if (lessonGroup) {
      state.selectedAttendanceGroupId = lessonGroup;
      state.selectedAttendanceDate = today;
      openWorkspaceTab('attendance');
    } else if (chartMonth) {
      state.month = chartMonth;
      render();
      document.querySelector(`[data-chart-month="${chartMonth}"]`)?.focus({ preventScroll: true });
    } else if (dashboardReceipt) {
      const payment = recentPayments.find((item) => item.id === dashboardReceipt);
      if (payment) openReceiptModal(payment);
    } else if (followUp) {
      const lead = openLeads.find((item) => item.id === followUp);
      if (lead) openFollowUp(lead);
    }
  });
}

function openFollowUp(lead) {
  const root = document.getElementById('modal-root');
  root.eduHTML = `<div class="modal-backdrop"><section class="modal-panel profile-panel">
    <div class="dialog-head"><h2>Qayta bog‘lanish</h2><button id="close-follow-up" type="button" class="icon-button" aria-label="Yopish">${icon('close')}</button></div>
    <p class="lead-reminder-person">${escapeHTML(lead.name)} · ${escapeHTML(lead.course)}</p>
    <form id="follow-up-form" class="stack-form">
      <label>Sana<input id="follow-up-date" type="date" class="edu-field" value="${escapeHTML(lead.followUpDate || todayISO())}" required></label>
      <label>Izoh<textarea id="follow-up-note" class="edu-field" rows="3" maxlength="300" placeholder="Nima haqida gaplashish kerak?">${escapeHTML(lead.followUpNote || '')}</textarea></label>
      <p id="follow-up-status" class="form-status" role="status"></p>
      <div class="dialog-actions">${lead.followUpDate ? '<button type="button" id="clear-follow-up" class="button-secondary">Bajarildi</button>' : ''}
        <button type="submit" class="button-primary">Eslatmani saqlash</button></div>
    </form>
  </section></div>`;
  root.querySelector('#close-follow-up').addEventListener('click', closeModal);
  const save = async (date, note) => {
    const buttons = [...root.querySelectorAll('#follow-up-form button')];
    buttons.forEach((button) => { button.disabled = true; });
    try {
      await api(`/api/leads/${lead.id}/follow-up`, { method: 'PATCH', body: JSON.stringify({ date, note }) });
      closeModal();
      await loadState();
      showToast(date ? 'Eslatma saqlandi' : 'Eslatma bajarildi');
    } catch (error) {
      root.querySelector('#follow-up-status').textContent = error.message;
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  };
  root.querySelector('#follow-up-form').addEventListener('submit', (event) => {
    event.preventDefault();
    save(root.querySelector('#follow-up-date').value, root.querySelector('#follow-up-note').value);
  });
  root.querySelector('#clear-follow-up')?.addEventListener('click', () => save('', ''));
}

function studentAttemptHistory(attempts) {
  return `<section class="surface attempt-history">
    <div class="section-head"><div><h2>Urinishlar tarixi</h2><p>Har bir topshirilgan Mock-Lab natijasi</p></div></div>
    <div class="activity-list">${attempts.map(({ test, result }, index) => `
      <div class="activity-row attempt-row"><span class="icon-tile ${result.certNo ? 'mint' : 'blue'}">${icon('exam')}</span>
        <span><strong>${escapeHTML(test.title)}</strong><small>${displayDate(result.date)} · ${formatDuration(result.timeSpentSeconds)}</small></span>
        <strong class="activity-amount">${result.score}/${result.total} · ${result.percentage ?? Math.round(result.score / Math.max(result.total, 1) * 100)}%</strong>
        <button type="button" data-history-review="${index}" class="text-button">Tahlil</button>
        ${result.certNo ? `<button type="button" data-history-certificate="${index}" class="text-button">Sertifikat</button>` : ''}
      </div>`).join('') || '<p class="empty-message">Birinchi testingizni topshirgach, natija shu yerda chiqadi.</p>'}</div>
  </section>`;
}
