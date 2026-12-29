// tests/user-msg-notify.test.cjs — v-user-msg-notify (المالك ٢٩ نوفمبر: «اريد كلام المستخدمين يوصلني لحظيًّا على الايميل، مثل ما
// نتكلم الآن، لا ثاني يوم» ← «كل رسالة، والايميل مخصّص للتطبيق»): كلّ رسالة مستخدم (غير المالك) تصل المالك إيميلًا فوريًّا في الخلفيّة،
// بنصّها كاملًا؛ البلاغات (owner-inbox) والإيميل اليوميّ المجمّع يبقيان. بلا عنوان أو مفتاح = لا إرسال؛ الرسالة الفارغة لا تُرسَل؛
// سقف يوميّ عامّ يحمي حصّة Resend نفسها (رموز الدخول) ويُنبّه المالك مرّة فوقه. العنوان هنا وهميّ — الحقيقيّ في Vercel وحده.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const mock = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };

const store = new Map();
const kvImpl = {
  kvGetJSON: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null),
  kvPutJSON: async (k, v) => { store.set(k, JSON.stringify(v)); },
  kvGetRaw: async (k) => (store.has(k) ? String(store.get(k)) : null),
  kvSetRaw: async (k, v) => { store.set(k, String(v)); },
  kvSetIfAbsent: async (k, v) => { if (store.has(k)) return false; store.set(k, String(v)); return true; },
  kvIncr: async (k) => { const v = Number(store.get(k) || 0) + 1; store.set(k, String(v)); return v; },
  kvExpire: async () => {},
  kvDel: async (k) => { store.delete(k); },
};
mock('api/_lib/kv.js', new Proxy(kvImpl, { get: (t, p) => t[p] || (async () => null) }));
const logged = [];
mock('api/_lib/log-error.js', { logError: (scope) => { logged.push(scope); }, logErrorAndFlush: (scope) => { logged.push(scope); } });

let mails = [];
let sendOk = true;
const escapeHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
mock('api/_lib/auth.js', { sendMail: async (to, subject, html) => { mails.push({ to, subject, html }); return sendOk; }, escapeHtml });
const pushes = [];
mock('api/_lib/_owner-alert.js', { pushToOwners: async (p) => { pushes.push(p); } });

process.env.OWNER_NOTIFY_EMAIL = 'owner@example.test';
process.env.RESEND_API_KEY = 're_test_key';

const lib = require('../api/_lib/user-msg-notify.js');
const reset = () => { store.clear(); mails = []; logged.length = 0; pushes.length = 0; sendOk = true; delete process.env.USER_MSG_MAIL_DAY_CAP; };

test('١) رسالة مستخدم غير المالك ترسل إيميلًا فوريًّا بنصّها كاملًا', async () => {
  reset();
  const r = await lib.send({ to: 'owner@example.test', user: 'سالم', prov: 'claude', via: 'chat', text: 'التطبيق حلو بس ودي ميزة جديدة' });
  assert.equal(r, 'sent');
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to, 'owner@example.test');
  assert.match(mails[0].subject, /سالم/);
  assert.match(mails[0].html, /ودي ميزة جديدة/); // النصّ كاملًا في الجسم، لا مقطع ≤٢٠٠ مثل البلاغ
  assert.match(mails[0].html, /المحادثة/);        // تسمية «عبر»
});

test('٢) النصّ يُهرَّب (لا HTML من المستخدم في إيميل المالك)', async () => {
  reset();
  await lib.send({ to: 'owner@example.test', user: 'u', prov: 'claude', via: 'chat', text: '<img src=x onerror=alert(1)>' });
  assert.equal(mails.length, 1);
  assert.doesNotMatch(mails[0].html, /<img src=x/);
  assert.match(mails[0].html, /&lt;img src=x/);
});

test('٣) بلا عنوان مالك أو مفتاح = لا إرسال، والرسالة الفارغة تُتخطّى', async () => {
  reset();
  delete process.env.RESEND_API_KEY;
  assert.equal(await lib.notifyUserMessage({ user: 'u', text: 'مرحبا' }), 'off');
  process.env.RESEND_API_KEY = 're_test_key';
  assert.equal(await lib.notifyUserMessage({ user: 'u', text: '   ' }), 'skip');
  assert.equal(await lib.notifyUserMessage({ user: '', text: 'مرحبا' }), 'skip');
  assert.equal(mails.length, 0);
});

test('٤) السقف اليوميّ: فوقه لا إيميل، وتنبيه واحد للمالك', async () => {
  reset();
  process.env.USER_MSG_MAIL_DAY_CAP = '2';
  assert.equal(await lib.send({ to: 'owner@example.test', user: 'a', prov: 'p', via: 'chat', text: 'واحد' }), 'sent');
  assert.equal(await lib.send({ to: 'owner@example.test', user: 'a', prov: 'p', via: 'chat', text: 'اثنان' }), 'sent');
  assert.equal(await lib.send({ to: 'owner@example.test', user: 'a', prov: 'p', via: 'chat', text: 'ثلاثة' }), 'capped');
  assert.equal(mails.length, 2);         // الثالثة لم تُرسَل
  assert.equal(pushes.length, 1);        // تنبيه واحد فقط
  assert.match(pushes[0].title, /سقف/);
  await lib.send({ to: 'owner@example.test', user: 'a', prov: 'p', via: 'chat', text: 'أربعة' });
  assert.equal(pushes.length, 1);        // لا يتكرّر التنبيه في اليوم نفسه
});
