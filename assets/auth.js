'use strict';

const authPages = {
  login: { heading: 'Hisobingizga kiring', submit: 'Tizimga kirish' },
  register: { heading: 'Ro‘yxatdan o‘tish', submit: 'Ro‘yxatdan o‘tish' },
  recovery: { heading: 'Hisobni tiklash', submit: 'Tiklash so‘rovini yuborish' },
  recoverCode: { heading: 'Yangi parol yarating', submit: 'Parolni yangilash' },
  activate: { heading: 'Hisobni faollashtirish', submit: 'Parolni saqlash va kirish' },
  lead: { heading: 'Kurs bo‘yicha murojaat', submit: 'Murojaat yuborish' }
};

const demoRoleDetails = {
  admin: ['overview', 'Markaz, guruhlar va moliya'],
  teacher: ['book', 'Darslar, davomat va vazifalar'],
  student: ['student', 'Mock-Lab va dars jadvali'],
  parent: ['people', 'Farzandingizning davomati va to‘lovlari'],
  cashier: ['receipt', 'To‘lovlar va kvitansiyalar']
};

let authView = 'login';
let authNotice = '';
let shownDemoCode = '';

function resetAuthView() {
  authView = 'login';
  authNotice = '';
  shownDemoCode = '';
}

function chooseAuthView(view, notice = '', demoCode = '') {
  if (!Object.hasOwn(authPages, view)) return;
  authView = view;
  authNotice = notice;
  shownDemoCode = demoCode;
  renderLogin();
  const heading = document.getElementById('auth-heading');
  heading?.focus({ preventScroll: true });
}

function authPhone() {
  return `<label for="auth-phone">Telefon raqami
    <input id="auth-phone" name="phone" type="tel" autocomplete="tel" maxlength="24" class="edu-field" placeholder="${DEMO ? '+998 00 000 01 01' : '+998 XX XXX XX XX'}" required>
  </label>`;
}

function authName() {
  return '<label for="auth-name">Ism va familiya<input id="auth-name" name="fullName" autocomplete="name" maxlength="160" class="edu-field" required></label>';
}

function authPassword(create = false) {
  return `<div>
    <label for="login-secret" class="block text-sm font-semibold">${create ? 'Yangi parol' : 'Parol'}</label>
    <div class="password-field"><input id="login-secret" name="password" type="password" autocomplete="${create ? 'new-password' : 'current-password'}"
      ${create ? 'minlength="12" aria-describedby="password-rule"' : ''} maxlength="128" class="edu-field" required>
      <button type="button" id="toggle-login-secret" class="icon-button" aria-label="Parolni ko‘rsatish" aria-controls="login-secret" aria-pressed="false">${icon('eye')}</button>
    </div>
    ${create ? '<small id="password-rule">Kamida 12 ta belgi ishlating.</small>' : ''}
  </div>${create ? '<label for="confirm-secret">Parolni tasdiqlang<input id="confirm-secret" name="confirmPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" class="edu-field" required></label>' : ''}`;
}

function authFields(view) {
  switch (view) {
    case 'login':
      return `<label for="auth-login">Telefon yoki login<input id="auth-login" name="login" autocomplete="username" maxlength="160" class="edu-field" required></label>
        ${authPassword()}<button type="button" class="auth-text-link" data-auth-view="recovery">Login yoki parolni unutdingizmi?</button>`;
    case 'register':
      return `${authName()}${authPhone()}<label for="auth-role">Hisob turi
        <select id="auth-role" name="accountRole" class="edu-field"><option value="student">O‘quvchi</option><option value="parent">Ota-ona</option></select>
      </label>${DEMO ? authPassword(true) : '<small>Markaz hisobingizni tasdiqlagach, bir martalik kod beradi. Parolni kod bilan yaratasiz.</small>'}`;
    case 'recovery':
      return `<p class="auth-description">${DEMO
        ? 'Shu brauzerda ro‘yxatdan o‘tgan sinov hisobining telefon raqamini kiriting.'
        : 'Hisobingizdagi telefon raqamini kiriting. Markaz egasini tasdiqlagach, tiklash kodini beradi.'}</p>${authPhone()}`;
    case 'activate':
    case 'recoverCode':
      return `<label for="auth-code">${view === 'recoverCode' ? 'Tiklash kodi' : 'Bir martalik kod'}
        <input id="auth-code" name="code" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" maxlength="100" class="edu-field" required>
      </label>${authPassword(true)}`;
    default:
      return `${authName()}${authPhone()}<label for="auth-course">Qiziqtirgan kurs<input id="auth-course" name="course" maxlength="160" class="edu-field" required></label>`;
  }
}

function renderLogin() {
  const root = document.getElementById('app');
  const brand = getCenterBranding();
  const page = authPages[authView];
  const isEntry = authView === 'login' || authView === 'register';

  root.className = 'auth-shell';
  document.title = `${brand.centerName} — ${page.heading}`;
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
        <section class="auth-card" aria-labelledby="auth-heading">
          ${isEntry ? `<div class="auth-tabs auth-tabs-entry" aria-label="Hisobga kirish">
            <button type="button" data-auth-view="login" aria-pressed="${authView === 'login'}">Kirish</button>
            <button type="button" data-auth-view="register" aria-pressed="${authView === 'register'}">Ro‘yxatdan o‘tish</button>
          </div>` : '<button type="button" class="auth-text-link auth-back" data-auth-view="login">← Kirish sahifasiga qaytish</button>'}
          <h2 id="auth-heading" tabindex="-1">${page.heading}</h2>
          ${authNotice ? `<p class="auth-notice" role="status">${escapeHTML(authNotice)}</p>` : ''}
          ${shownDemoCode ? `<p class="auth-notice">Sinov kodi <output id="demo-recovery-code">${escapeHTML(shownDemoCode)}</output></p>` : ''}
          ${DEMO && isEntry ? '<p class="auth-description">Sinov hisobi uchun uydirma telefon raqami va paroldan foydalaning.</p>' : ''}
          <form id="auth-form" class="auth-form stack-form">
            ${authFields(authView)}
            <p id="auth-status" role="status" class="auth-status"></p>
            <button type="submit" class="button-primary">${page.submit} ${icon('arrow')}</button>
          </form>
          ${authView === 'recovery' ? '<button type="button" class="auth-text-link auth-option" data-auth-view="recoverCode">Tiklash kodim bor</button>' : ''}
          ${!DEMO && isEntry ? `<div class="auth-options">
            <button type="button" class="auth-text-link" data-auth-view="activate">Bir martalik kodim bor</button>
            <button type="button" class="auth-text-link" data-auth-view="lead">Kurs bo‘yicha murojaat</button>
          </div>` : ''}
          ${DEMO && authView === 'login' ? `<details class="demo-access">
            <summary>Sinov rollari bilan tezkor kirish</summary>
            <div class="demo-roles">${Object.entries(demoRoles).map(([role, label]) => {
              const [glyph, detail] = demoRoleDetails[role];
              return `<button type="button" data-demo-role="${role}" class="demo-role"><span class="icon-tile">${icon(glyph)}</span>
                <span><strong>${label}</strong><small>${detail}</small></span>${icon('forward')}</button>`;
            }).join('')}</div>
          </details>` : ''}
          ${brand.phone ? `<a class="auth-contact" href="tel:${escapeHTML(brand.phone.replace(/[^+\d]/g, ''))}">Markaz bilan bog‘lanish · ${escapeHTML(brand.phone)}</a>` : ''}
        </section>
      </div>
    </main>`;

  const status = root.querySelector('#auth-status');
  const setStatus = (message, isError) => {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };
  for (const button of root.querySelectorAll('[data-auth-view]')) {
    button.addEventListener('click', () => chooseAuthView(button.dataset.authView));
  }
  for (const button of root.querySelectorAll('[data-demo-role]')) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await signIn('/api/auth/demo', { role: button.dataset.demoRole }); }
      catch (error) { setStatus(error.message, true); }
      finally { button.disabled = false; }
    });
  }
  root.querySelector('#toggle-login-secret')?.addEventListener('click', (event) => {
    const field = root.querySelector('#login-secret');
    const visible = field.type === 'password';
    field.type = visible ? 'text' : 'password';
    event.currentTarget.setAttribute('aria-pressed', String(visible));
    event.currentTarget.setAttribute('aria-label', visible ? 'Parolni yashirish' : 'Parolni ko‘rsatish');
  });
  root.querySelector('#auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const view = authView;
    button.disabled = true;
    setStatus('', false);
    try {
      const body = Object.fromEntries(new FormData(form));
      if (body.confirmPassword !== undefined && body.confirmPassword !== body.password) {
        form.querySelector('#confirm-secret')?.focus();
        throw new Error('Ikkala parol bir xil bo‘lishi kerak');
      }
      delete body.confirmPassword;
      if (view === 'login') {
        await signIn('/api/auth/login', body);
      } else if (view === 'register') {
        const registration = { fullName: body.fullName, phone: body.phone, role: body.accountRole };
        if (DEMO) {
          await signIn('/api/auth/register', { ...registration, password: body.password });
          showToast('Sinov hisobi yaratildi');
        } else {
          await api('/api/auth/register', { method: 'POST', body: JSON.stringify(registration) });
          if (form.isConnected) chooseAuthView('activate', 'So‘rov yuborildi. Markaz tasdiqlagach, bergan kodini shu yerga kiriting.');
        }
      } else if (view === 'activate' || view === 'recoverCode') {
        const user = await signIn('/api/auth/invite', body);
        const login = user.username || user.phone;
        if (view === 'recoverCode') showToast(login ? `Parol yangilandi. Login: ${login}` : 'Parol yangilandi');
        else showToast('Hisob faollashtirildi');
      } else if (view === 'recovery') {
        const response = await api('/api/auth/recovery/request', { method: 'POST', body: JSON.stringify(body) });
        if (form.isConnected) chooseAuthView('recoverCode', DEMO
          ? 'Sinov kodini kiriting va yangi parol tanlang.'
          : 'So‘rov qabul qilindi. Agar raqam hisobga bog‘langan bo‘lsa, markaz tasdiqdan so‘ng kod beradi.', response.code);
      } else {
        await api('/api/public/leads', { method: 'POST', body: JSON.stringify({ name: body.fullName, phone: body.phone, course: body.course }) });
        if (form.isConnected) {
          form.reset();
          setStatus('Murojaatingiz qabul qilindi.', false);
        }
      }
    } catch (error) {
      if (form.isConnected) setStatus(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

function authRequestsPanel(students, groups) {
  const entries = state.data.authRequests || [];
  return `<section class="surface mt-5">
    <div class="section-head"><div><h2>Hisob so‘rovlari</h2>
      <p>Telefon egasini tekshirgach, bir martalik kodni egasiga bering.</p></div>
    </div>
    <p id="auth-request-feedback" role="status" class="auth-notice" hidden></p>
    <div class="auth-requests">
      ${entries.map((entry) => {
        const entryType = entry.kind === 'recovery' ? 'Hisobni tiklash' : 'Ro‘yxatdan o‘tish';
        const linkChild = entry.kind === 'registration' && entry.role === 'parent';
        const assignGroup = entry.kind === 'registration' && entry.role === 'student';
        return `<details class="auth-request">
          <summary><strong>${escapeHTML(entry.name)}</strong><span>${entryType} · ${escapeHTML(entry.phone)} · ${displayDate(entry.requestedDate || entry.requestedAt)}</span></summary>
          <form data-auth-request="${escapeHTML(entry.id)}" class="stack-form">
            ${linkChild ? `<label>Farzandi<select name="childId" class="edu-field" required>
            <option value="">O‘quvchini tanlang</option>${students.map((student) => `<option value="${escapeHTML(student.id)}">${escapeHTML(student.name)}</option>`).join('')}
            </select></label>` : ''}
            ${assignGroup ? `<label>Guruh<select name="groupId" class="edu-field">
            <option value="">Keyin biriktirish</option>${groups.map((group) => `<option value="${escapeHTML(group.id)}">${escapeHTML(group.name)}</option>`).join('')}
            </select></label>` : ''}
            <div class="dialog-actions">
              <button type="submit" value="dismiss" formnovalidate class="button-secondary">So‘rovni yopish</button>
              <button type="submit" value="approve" class="button-primary">Tasdiqlash va kod yaratish</button>
            </div>
          </form>
        </details>`;
      }).join('') || '<p class="empty-message">Kutilayotgan so‘rovlar yo‘q.</p>'}
    </div>
  </section>`;
}

function bindAuthRequests(container) {
  for (const form of container.querySelectorAll('[data-auth-request]')) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const action = event.submitter?.value || 'approve';
      const buttons = [...form.querySelectorAll('button')];
      buttons.forEach((button) => { button.disabled = true; });
      try {
        const result = await api('/api/accounts/requests/resolve', {
          method: 'POST',
          body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), requestId: form.dataset.authRequest, action })
        });
        await loadState();
        const feedback = document.getElementById('auth-request-feedback');
        if (feedback) {
          feedback.textContent = result.code
            ? `Bir martalik kod: ${result.code} · Login: ${result.login} · Amal qilish muddati: ${result.minutes === 30 ? '30 daqiqa' : '24 soat'}.`
            : 'So‘rov yopildi.';
          feedback.hidden = false;
        }
      } catch (error) {
        showToast(error.message, true);
      } finally {
        buttons.forEach((button) => { button.disabled = false; });
      }
    });
  }
}
