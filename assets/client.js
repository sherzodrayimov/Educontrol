'use strict';

const {
  createSeedDatabase, normalizeDb, mutate, scopeState, allowedGroupIds, verifyDocument,
  accountingMonth, todayISO, futureDateISO, nowHHMM, makeId, getFinance, payrollFor, monthlyTotals,
  parseBulkCsvRows, csvCell, phoneKey, safeUser
} = window.EduCore;
const DEMO = window.EDUCONTROL_MODE !== 'server';
const DEMO_DB_KEY = 'educontrol_demo_v4';
const DEMO_SESSION_KEY = 'educontrol_demo_session_v4';
const demoRoles = { admin: 'Administrator', teacher: 'O‘qituvchi', student: 'O‘quvchi', parent: 'Ota-ona', cashier: 'Kassir' };

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

Object.defineProperty(Element.prototype, 'eduHTML', {
  configurable: true,
  set(markup) {
    this.innerHTML = EduVendor.DOMPurify.sanitize(markup, {
      USE_PROFILES: { html: true, svg: true },
      FORBID_TAGS: ['style', 'meta', 'link', 'iframe', 'object', 'embed'],
      FORBID_ATTR: ['action', 'formaction', 'srcset'],
      SANITIZE_DOM: true
    });
    prepareControls(this);
  }
});

function prepareControls(root) {
  for (const [index, control] of Array.from(root.querySelectorAll('input:not([type=hidden]), select, textarea')).entries()) {
    if (control.labels?.length || control.hasAttribute('aria-label') || control.hasAttribute('aria-labelledby')) continue;
    const sibling = control.previousElementSibling;
    if (sibling?.tagName === 'LABEL' && !sibling.htmlFor) {
      control.id ||= makeId('field');
      sibling.htmlFor = control.id;
      continue;
    }
    const text = control.getAttribute('placeholder') || control.name || control.id.replace(/^.*?-/, '').replaceAll('-', ' ');
    if (text) control.setAttribute('aria-label', text);
    else if (control.tagName === 'SELECT') control.setAttribute('aria-label', control.options[0]?.text || 'Variantni tanlang');
    else control.setAttribute('aria-label', `Maydon ${index + 1}`);
  }
  for (const button of root.querySelectorAll('button[title]:not([aria-label])')) button.setAttribute('aria-label', button.title);
  for (const link of root.querySelectorAll('a[target="_blank"]')) link.rel = 'noopener noreferrer';
  for (const wrapper of root.querySelectorAll('.overflow-x-auto:has(table)')) {
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', 'Yon tomonga suriladigan jadval');
  }
  for (const table of root.querySelectorAll('.responsive-table')) {
    const labels = [...table.querySelectorAll('thead th')].map((header) => header.textContent.trim());
    for (const row of table.querySelectorAll('tbody tr')) {
      for (let index = 0; index < row.cells.length; index++) {
        if (row.cells[index].colSpan === 1 && labels[index]) row.cells[index].dataset.label = labels[index];
      }
    }
  }
  for (const dialog of root.querySelectorAll('.modal-panel')) {
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    const heading = dialog.querySelector('h2,h3,legend');
    if (heading) {
      heading.id ||= makeId('heading');
      dialog.setAttribute('aria-labelledby', heading.id);
    } else dialog.setAttribute('aria-label', 'Tafsilotlar');
    dialog.tabIndex = -1;
  }
}

let previousModalFocus;
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const dialog = document.querySelector('#modal-root .modal-panel');
  if (!dialog) return;
  const controls = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')]
    .filter((item) => item.getClientRects().length > 0);
  if (!controls.length) return;
  const first = controls[0];
  const last = controls.at(-1);
  if (event.shiftKey && (document.activeElement === first || !controls.includes(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !controls.includes(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
});

const modalContainer = document.getElementById('modal-root');
new MutationObserver(() => {
  const dialog = modalContainer.querySelector('.modal-panel');
  if (dialog && !dialog.contains(document.activeElement)) {
    if (!previousModalFocus) previousModalFocus = document.activeElement;
    (dialog.querySelector('[data-dialog-focus]') || dialog).focus({ preventScroll: true });
  } else if (!dialog && previousModalFocus) {
    previousModalFocus.focus({ preventScroll: true });
    previousModalFocus = null;
  }
}).observe(modalContainer, { childList: true });

function readLocalDb() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_DB_KEY) || 'null');
    if (saved && Array.isArray(saved.users)) return normalizeDb(saved);
  } catch {
    // A fresh demo can still run after malformed browser storage.
  }
  const db = normalizeDb(createSeedDatabase());
  db.users.push({ id: 'demo-cashier', role: 'cashier', name: 'Demo kassir' });
  writeLocalDb(db);
  return db;
}

function writeLocalDb(db) {
  if (!DEMO) throw new Error('Server ma’lumotlari API orqali saqlanadi');
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
}

function demoSession(db) {
  const id = sessionStorage.getItem(DEMO_SESSION_KEY);
  return db.users.find((user) => user.id === id && !user.archived);
}

function safeDemoAccount(db, role) {
  const account = db.users.find((user) => user.role === role && !user.archived);
  if (!account || !Object.hasOwn(demoRoles, role)) throw new Error('Demo roli topilmadi');
  sessionStorage.setItem(DEMO_SESSION_KEY, account.id);
  return { user: safeUser(account) };
}

function demoRequest(url, method, body) {
  const db = readLocalDb();
  if (url === '/api/logout' && method === 'POST') {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return { ok: true };
  }
  if (url === '/api/auth/demo' && method === 'POST') return safeDemoAccount(db, body.role);
  if (url.startsWith('/api/verify/') && method === 'GET') return { document: verifyDocument(db, decodeURIComponent(url.slice(12))) };
  if (url === '/api/public' && method === 'GET') return { branding: db.branding };
  const actor = demoSession(db);
  if (!actor) EduCore.fail('Avval tizimga kiring', 401);
  if (url === '/api/state') return scopeState(db, actor);
  if (url === '/api/reset' && method === 'POST' && actor.role === 'admin') {
    localStorage.removeItem(DEMO_DB_KEY);
    safeDemoAccount(readLocalDb(), 'admin');
    return { ok: true };
  }
  const review = /^\/api\/tests\/([^/]+)\/review$/.exec(url);
  if (method === 'GET' && review) {
    const test = db.tests.find((item) => item.id === review[1] && allowedGroupIds(db, actor).has(item.groupId));
    if (!test || actor.role !== 'student' || !test.results.some((item) => item.studentId === actor.id)) EduCore.fail('Natija topilmadi', 404);
    return { test: { ...test, results: test.results.filter((item) => item.studentId === actor.id) } };
  }
  const result = mutate(db, method, url, body, actor);
  db.auditLogs.unshift({ id: makeId('aud'), actor: actor.name, action: method + ' ' + url, time: todayISO() + ' ' + nowHHMM() });
  writeLocalDb(db);
  return result;
}

async function api(url, options = {}) {
  const method = options.method || 'GET';
  const body = options.body ? JSON.parse(options.body) : {};
  if (DEMO) return demoRequest(url, method, body);
  const response = await fetch(url, {
    method, body: options.body, credentials: 'same-origin',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' }
  });
  const value = await response.json();
  if (!response.ok) EduCore.fail(value.error || 'Serverda xatolik yuz berdi', response.status);
  return value;
}

function generateQrSvg(url, size = 124) {
  const { modules } = EduVendor.QRCode.create(url, { errorCorrectionLevel: 'M' });
  const cells = [];
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (modules.get(row, column)) cells.push(`M${column + 4} ${row + 4}h1v1h-1z`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tekshirish uchun QR kod" viewBox="0 0 ${modules.size + 8} ${modules.size + 8}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#111827" d="${cells.join('')}"/></svg>`;
}

function verificationURL(code) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('verify', code);
  return url.href;
}

function menuFor(user) {
  return user.role === 'cashier' ? [{ id: 'kassa_freeze', label: 'Kassa va muzlatish', icon: 'receipt' }] : ROLE_MENUS[user.role] || [];
}

let publicBranding = {};
let authView = 'login';

function renderLogin() {
  const root = document.getElementById('app');
  const brand = getCenterBranding();
  const roleDetails = {
    admin: ['overview', 'Markaz, guruhlar va moliya'],
    teacher: ['book', 'Darslar, davomat va vazifalar'],
    student: ['student', 'Mock-Lab va dars jadvali'],
    parent: ['people', 'Farzandingizning davomati va to‘lovlari'],
    cashier: ['receipt', 'To‘lovlar va kvitansiyalar']
  };
  root.className = 'auth-shell';
  root.eduHTML = `
    <main class="auth-layout">
      <div class="auth-story">
        <div class="auth-brand">${brandMark(brand)}<span>${escapeHTML(brand.centerName)}</span></div>
        <div><h1>O‘quv markazingiz <em>bir joyda.</em></h1><p>${escapeHTML(brand.tagline)}</p></div>
        <div class="auth-features" aria-label="Asosiy bo‘limlar">
          <span>${icon('attendance')}Davomat</span><span>${icon('wallet')}Kassa</span><span>${icon('exam')}Mock-Lab</span>
        </div>
      </div>
      <div class="auth-side">
        <section class="auth-card">
        ${DEMO ? `
          <h2>Demoni sinab ko‘ring</h2><p>Rolni tanlang. Demo sun’iy ma’lumotlar bilan ishlaydi.</p>
          <div class="demo-roles">${Object.entries(demoRoles).map(([role, label]) => {
            const [glyph, detail] = roleDetails[role];
            return `<button type="button" data-demo-role="${role}" class="demo-role">
              <span class="icon-tile">${icon(glyph)}</span><span><strong>${label}</strong><small>${detail}</small></span>${icon('forward')}
            </button>`;
          }).join('')}</div>
        ` : `
          <h2>${authView === 'invite' ? 'Taklifni faollashtirish' : authView === 'lead' ? 'Kursga qiziqish bildiring' : 'Hisobingizga kiring'}</h2>
          <div class="auth-tabs" aria-label="Kirish usuli">
            <button type="button" data-auth-view="login" aria-pressed="${authView === 'login'}">Kirish</button>
            <button type="button" data-auth-view="invite" aria-pressed="${authView === 'invite'}">Taklif kodi</button>
            <button type="button" data-auth-view="lead" aria-pressed="${authView === 'lead'}">Murojaat</button>
          </div>
          <form id="auth-form" class="auth-form stack-form">
            ${authView === 'login' ? `
              <label>Telefon yoki login<input name="login" autocomplete="username" required maxlength="160" class="edu-field"></label>
            ` : authView === 'invite' ? `
              <label>Bir martalik taklif kodi<input name="code" autocomplete="one-time-code" required maxlength="100" class="edu-field"></label>
            ` : `
              <label>Ism va familiya<input name="fullName" autocomplete="name" required maxlength="160" class="edu-field"></label>
              <label>Telefon<input name="phone" type="tel" autocomplete="tel" required maxlength="24" class="edu-field"></label>
              <label>Qiziqtirgan kurs<input name="course" required maxlength="160" class="edu-field"></label>
            `}
            ${authView !== 'lead' ? `<div><label for="login-secret" class="block text-sm font-semibold">${authView === 'invite' ? 'Yangi parol' : 'Parol'}</label>
              <div class="password-field"><input id="login-secret" name="password" type="password" autocomplete="${authView === 'invite' ? 'new-password' : 'current-password'}"
                ${authView === 'invite' ? 'minlength="12"' : ''} required maxlength="128" class="edu-field">
                <button type="button" id="toggle-login-secret" class="icon-button" aria-label="Parolni ko‘rsatish" aria-controls="login-secret" aria-pressed="false">${icon('eye')}</button></div>
              ${authView === 'login' ? '<small>Parol esdan chiqdimi? Markaz administratoridan yangi taklif kodi oling.</small>' : '<small>Kamida 12 ta belgi kiriting.</small>'}
            </div>` : ''}
            <button type="submit" class="button-primary">${authView === 'login' ? 'Tizimga kirish' : authView === 'invite' ? 'Parolni saqlash va kirish' : 'Murojaat yuborish'} ${icon('arrow')}</button>
          </form>
        `}
        <p id="auth-status" role="status" class="auth-status"></p>
        ${brand.phone ? `<a class="auth-contact" href="tel:${escapeHTML(brand.phone.replace(/[^+\d]/g, ''))}">Markaz bilan bog‘lanish · ${escapeHTML(brand.phone)}</a>` : ''}
        </section>
      </div>
    </main>`;

  const status = root.querySelector('#auth-status');
  const setStatus = (message, isError) => {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };
  for (const button of root.querySelectorAll('[data-demo-role]')) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await signIn('/api/auth/demo', { role: button.dataset.demoRole }); }
      catch (error) { setStatus(error.message, true); }
      finally { button.disabled = false; }
    });
  }
  for (const button of root.querySelectorAll('[data-auth-view]')) button.addEventListener('click', () => {
    authView = button.dataset.authView;
    renderLogin();
    root.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  });
  root.querySelector('#toggle-login-secret')?.addEventListener('click', (event) => {
    const field = root.querySelector('#login-secret');
    const visible = field.type === 'password';
    field.type = visible ? 'text' : 'password';
    event.currentTarget.setAttribute('aria-pressed', String(visible));
    event.currentTarget.setAttribute('aria-label', visible ? 'Parolni yashirish' : 'Parolni ko‘rsatish');
  });
  root.querySelector('#auth-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const body = Object.fromEntries(new FormData(form));
      if (authView === 'lead') {
        await api('/api/public/leads', { method: 'POST', body: JSON.stringify({ ...body, name: body.fullName }) });
        form.reset();
        setStatus('Murojaatingiz qabul qilindi.', false);
      } else {
        await signIn(authView === 'invite' ? '/api/auth/invite' : '/api/auth/login', body);
      }
    } catch (error) {
      setStatus(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

async function signIn(url, body) {
  const { user } = await api(url, { method: 'POST', body: JSON.stringify(body) });
  state.user = user;
  state.activeTab = '';
  state.mobileMenuOpen = false;
  await loadState();
  document.getElementById('main-content')?.focus({ preventScroll: true });
}

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
    state.user = null;
    state.data = null;
    state.activeTab = '';
    state.mobileMenuOpen = false;
    closeModal();
    render();
  } catch (error) { showToast(error.message, true); }
}

async function showVerification(code) {
  const root = document.getElementById('app');
  root.className = 'auth-shell verify-shell';
  let documentRecord;
  let message = '';
  try {
    ({ document: documentRecord } = await api('/api/verify/' + encodeURIComponent(code.toUpperCase())));
    if (!documentRecord) message = 'Bu raqamga mos hujjat topilmadi.';
  } catch { message = 'Hujjatni hozir tekshirib bo‘lmadi. Qayta urinib ko‘ring.'; }
  root.eduHTML = `<main class="auth-card">
    <h1 class="text-2xl font-extrabold">Hujjatni tekshirish</h1>
    ${documentRecord ? `<p class="mt-4 text-emerald-800 font-semibold">${DEMO ? 'Sinov hujjati' : 'Server bazasida tasdiqlandi'}</p>
      <p class="verification-code">${escapeHTML(documentRecord.kind)} · ${escapeHTML(documentRecord.code)}</p><p>${escapeHTML(documentRecord.date)}</p>
      ${documentRecord.title ? `<p>${escapeHTML(documentRecord.title)} · ${Number(documentRecord.score)}%</p>` : `<p>${formatSom(documentRecord.amount)}</p>`}`
      : `<p class="mt-4 text-slate-800">${escapeHTML(message)}</p>`}
    <form class="mt-5 space-y-2"><label class="block text-sm font-semibold">Hujjat raqami<input name="code" class="edu-field" required maxlength="65" value="${escapeHTML(code)}"></label>
    <button class="button-primary">Tekshirish</button></form>
    <a class="inline-block mt-4 text-indigo-700" href="./">Kirish sahifasi</a>
    </main>`;
  root.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    location.assign(verificationURL(new FormData(event.currentTarget).get('code').trim()));
  });
}

function exportDbJson() {
  if (!DEMO) return;
  const db = readLocalDb();
  db.users = db.users.map(safeUser);
  const url = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'educontrol-demo.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function resetDemoDb() {
  if (!DEMO || !window.confirm('Shu brauzerdagi sinov o‘zgarishlari o‘chiriladi. Davom etasizmi?')) return;
  await api('/api/reset', { method: 'POST' });
  await loadState();
}

function renderSystem(container) {
  const users = state.data.users.filter((user) => !user.archived && user.role !== 'admin');
  const students = users.filter((user) => user.role === 'student');
  const options = (list) => list.map((user) => `<option value="${escapeHTML(user.id)}">${escapeHTML(user.name)} · ${demoRoles[user.role]}</option>`).join('');
  container.eduHTML = `<h2 class="text-2xl font-bold mb-5">Hisoblar va zaxira</h2>
    <div class="grid gap-4 lg:grid-cols-2">
      <section class="bg-white border border-slate-200 rounded-2xl p-5">
        <h3 class="font-bold mb-3">Ota-ona yoki kassir qo‘shish</h3>
        <form id="add-account" class="space-y-3">
          <label class="block text-sm">Ism<input name="fullName" class="edu-field" required></label>
          <label class="block text-sm">Telefon<input name="phone" class="edu-field" type="tel" required></label>
          <label class="block text-sm">Rol<select name="accountRole" class="edu-field"><option value="parent">Ota-ona</option><option value="cashier">Kassir</option></select></label>
          <label id="parent-child-label" class="block text-sm">Farzandi<select name="childId" class="edu-field"><option value="">O‘quvchini tanlang</option>${options(students)}</select></label>
          <button class="rounded-xl bg-indigo-700 text-white py-2 px-4">Saqlash</button>
        </form>
      </section>
      <section class="bg-white border border-slate-200 rounded-2xl p-5">
        <h3 class="font-bold mb-3">${DEMO ? 'Demo bazasi' : 'Taklif kodi va zaxira'}</h3>
        ${DEMO ? '<div class="flex flex-wrap gap-2"><button id="system-export" class="button-secondary">JSON eksport</button><button id="system-reset" class="button-secondary">Demoni tiklash</button></div>' :
        `<p class="text-sm mb-3">Shaxsini tasdiqlagan foydalanuvchiga bir martalik kodni xavfsiz kanal orqali bering.</p>
          <form id="account-invite" class="space-y-3"><label class="block text-sm">Hisob<select name="userId" class="edu-field" required><option value="">Hisobni tanlang</option>${options(users)}</select></label>
          <button class="rounded-xl bg-indigo-700 text-white py-2 px-4">Kod yaratish</button></form>
          <output id="invite-result" class="block mt-3 font-mono break-all" role="status"></output>
          <p class="text-sm mt-4">Zaxira nusxasi server terminalidan olinadi.</p>`}
      </section>
    </div>
    <section class="mt-5 bg-white border border-slate-200 rounded-2xl p-5"><h3 class="font-bold mb-3">So‘nggi amallar</h3>
      <ul class="space-y-2 text-sm">${state.data.auditLogs.slice(0, 20).map((entry) => `<li>${escapeHTML(entry.time)} · ${escapeHTML(entry.actor)} · ${escapeHTML(entry.action)}</li>`).join('') || '<li>Amallar hali yozilmagan.</li>'}</ul>
    </section>`;
  const add = container.querySelector('#add-account');
  const rolePicker = add.querySelector('select[name="accountRole"]');
  rolePicker.addEventListener('change', () => { container.querySelector('#parent-child-label').classList.toggle('hidden', rolePicker.value !== 'parent'); });
  add.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const fields = Object.fromEntries(new FormData(add));
      await api('/api/accounts', { method: 'POST', body: JSON.stringify({ ...fields, name: fields.fullName, role: fields.accountRole }) });
      showToast('Hisob qo‘shildi');
      await loadState();
    } catch (error) { showToast(error.message, true); }
  });
  container.querySelector('#system-export')?.addEventListener('click', exportDbJson);
  container.querySelector('#system-reset')?.addEventListener('click', resetDemoDb);
  const invite = container.querySelector('#account-invite');
  invite?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const result = await api('/api/accounts/invite', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(invite))) });
      container.querySelector('#invite-result').textContent = result.code;
    } catch (error) { showToast(error.message, true); }
  });
}

function renderNotifications(container) {
  container.eduHTML = `<h2 class="text-2xl font-bold mb-4">Telegram xabarlari</h2>
    <div class="bg-white border rounded-xl p-5">
      ${DEMO ? '<p>Ochiq demoda xabarlar yuborilmaydi.</p>' : `<p class="mb-4">Faqat tasdiqlangan qabul qiluvchiga xabar yuboring. Bot tokeni serverda sozlanadi.</p>
      <form id="send-notification" class="space-y-3 max-w-lg">
        <label class="block">Chat ID<input name="chatId" class="edu-field" required placeholder="Chat ID"></label>
        <label class="block">Xabar<textarea name="text" class="edu-field" required maxlength="1500"></textarea></label>
        <button class="rounded-xl bg-indigo-700 text-white py-2 px-4">Yuborish</button>
      </form>`}
      <ul class="mt-5 space-y-2 text-sm">${state.data.telegramLogs.slice(0,20).map((entry) => `<li>${escapeHTML(entry.time)} · ${escapeHTML(entry.status)}</li>`).join('')}</ul>
    </div>`;
  const form = container.querySelector('#send-notification');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      await api('/api/notifications/telegram', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      await loadState();
    } catch (error) { showToast(error.message, true); }
    finally { button.disabled = false; }
  });
}

async function bootstrap() {
  const verify = new URLSearchParams(location.search).get('verify');
  if (verify) return showVerification(verify.slice(0, 65));
  try {
    ({ branding: publicBranding } = await api('/api/public'));
    const data = await api('/api/state');
    state.user = data.viewer;
    state.data = data;
    state.activeTab = menuFor(state.user)[0].id;
  } catch (error) {
    if (error.status !== 401) showToast(error.message, true);
  }
  render();
}

function bindPayment(form, readValues) {
  let requestId = makeId('txn');
  let previous = '';
  const button = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    try {
      const body = readValues();
      const current = JSON.stringify(body);
      if (previous && previous !== current) requestId = makeId('txn');
      previous = current;
      const { payment } = await api('/api/payments', {
        method: 'POST', body: JSON.stringify({ ...body, requestId })
      });
      showToast('To‘lov qabul qilindi');
      await loadState();
      openReceiptModal(payment);
    } catch (error) { showToast(error.message, true); }
    finally { button.disabled = false; }
  });
}

async function loadStudentReview(testId, result) {
  try {
    const { test } = await api(`/api/tests/${testId}/review`);
    openAnswerReviewModal(test, result);
  } catch (error) { showToast(error.message, true); }
}

function downloadCsvText(filename, content) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
