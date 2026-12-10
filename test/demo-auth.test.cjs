const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
}

test('local demo registration, login and one-time recovery work without a server', async () => {
  const env = createContext({
    EduCore: require('../assets/core.js'),
    EDUCONTROL_MODE: 'demo',
    localStorage: storage(),
    sessionStorage: storage(),
    Element: class {},
    MutationObserver: class { observe() {} },
    document: { getElementById: () => ({}), addEventListener() {} },
    TextEncoder, crypto: globalThis.crypto
  });
  env.window = env;
  runInContext(readFileSync(join(__dirname, '../assets/client.js'), 'utf8'), env);
  const request = runInContext('(path, body) => api(path, {method:"POST", body: JSON.stringify(body)})', env);
  const signup = { fullName: 'Demo test foydalanuvchi', phone: '000000176', role: 'student', password: 'Demo-password-1234' };

  const first = await request('/api/auth/register', signup);
  assert.equal(first.user.phone, '+998000000176');
  assert.equal('passwordHash' in first.user, false);
  await assert.rejects(request('/api/auth/register', signup), { status: 409 });
  await request('/api/logout', {});
  await assert.rejects(request('/api/auth/login', { login: signup.phone, password: 'Incorrect-value' }), { status: 401 });
  const loggedIn = await request('/api/auth/login', { login: signup.phone, password: signup.password });
  assert.equal(loggedIn.user.id, first.user.id);
  await request('/api/logout', {});

  const { code } = await request('/api/auth/recovery/request', { phone: signup.phone });
  const password = 'Demo-updated-password';
  const recovered = await request('/api/auth/invite', { code, password });
  assert.equal(recovered.user.id, first.user.id);
  await assert.rejects(request('/api/auth/invite', { code, password }), { status: 401 });
  await request('/api/logout', {});
  await assert.rejects(request('/api/auth/login', { login: signup.phone, password: signup.password }), { status: 401 });
  assert.equal((await request('/api/auth/login', { login: signup.phone, password })).user.id, first.user.id);
});
