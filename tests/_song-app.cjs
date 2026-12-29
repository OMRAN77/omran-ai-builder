// tests/_song-app.cjs — نافذة مصغّرة تشغّل بطاقة الأغنية (app-45) وفيديو الأغنية (app-46) لاختباريهما: chat-song و song-video
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const SRC = read('js/app-45-song.js'), VSRC = read('js/app-46-song-video.js');
const row = (tag) => new Function('return {' + read('js/app-03-i18n-data.js').split('\n').filter((l) => l.includes('/* ' + tag + ': '))[0] + '}')();
const AR = Object.assign(row('v-song'), row('v-song-video'), row('v-music-upload'), row('v-song-cloud'));

class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.on = {}; this.className = ''; this._t = ''; this.value = ''; this.disabled = false; const s = this; this.classList = { add: (c) => { if (!s.className.split(' ').includes(c)) s.className += ' ' + c; }, remove: (c) => { s.className = s.className.split(' ').filter((x) => x !== c).join(' '); } }; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  get isConnected() { return true; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k]; }
  addEventListener(k, f) { (this.on[k] = this.on[k] || []).push(f); }
  fire(k, e) { (this.on[k] || []).forEach((f) => f(Object.assign({ stopPropagation() {}, preventDefault() {} }, e))); }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  all(fn, out) { out = out || []; if (fn(this)) out.push(this); this.children.forEach((c) => c.all(fn, out)); return out; }
  btn(part) { return this.all((e) => e.tagName === 'BUTTON' && e.textContent.includes(part))[0]; }
  scrollIntoView() {} dispatchEvent() {} focus() {}
}
function app(o) {
  o = Object.assign({ token: 'T' }, o);
  const calls = [], idb = {}, ls = {}, prompt = new El('textarea'), head = new El('head'), body = new El('body');
  const state = { projects: o.projects || [], currentId: o.projects ? o.projects[0].id : null };
  const log = { login: 0, renders: 0, saves: 0, share: [], saved: [] };
  const win = { __omranCosts: { song: 20, minimax_video: 55 }, requireLogin: () => { log.login++; }, omranLoadCosts: async () => ({ song: 20 }), refreshPointsWallet() {}, omranShareSheet: (x) => log.share.push(x), omranShareMedia: (x) => log.share.push(x), crypto: globalThis.crypto };
  const ctx = {
    window: win, lang: 'ar', state, pendingAttachments: o.atts || [], calls, console, URL: Object.assign(function (u) { return new URL(u); }, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }), Blob, btoa, atob, TextDecoder, Uint8Array, AbortSignal,
    location: { href: 'https://x/' }, history: { state: null, replaceState() {} }, setTimeout: (f, ms) => { const t = setTimeout(f, ms > 59999 ? ms : ms > 50 ? 1 : ms); if (ms > 59999) t.unref(); return t; }, TextEncoder, setInterval: (f, ms) => { const t = setInterval(f, ms); t.unref(); return t; }, clearInterval, clearTimeout, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    document: { createElement: (t) => new El(t), createTextNode: (s) => { const n = new El('#text'); n._t = s; return n; }, getElementById: () => null, head, body, activeElement: null },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; }, removeItem: (k) => { delete ls[k]; } },
    t: (k) => AR[k] || k, authGet: () => o.token, omranOwnerUi: () => !!o.owner, $: () => prompt,
    getCurrent: () => state.projects.find((p) => p.id === state.currentId) || null, renderAttachStrip() {}, renderAll: () => { log.renders++; }, saveState: () => { log.saves++; }, setChatEditNotice() {},
    idbSet: async (k, v) => { if (o.idbDown) throw new Error('idb'); idb[k] = v; }, idbGet: async (k) => idb[k], msgSaveExport: (b, n) => log.saved.push(n), stopAllSpeaking() {}, __projJsonCache: new Map(),
    __swallow: () => {}, Audio: o.Audio || class { constructor() { this.paused = true; this.currentTime = 0; this.duration = 60; } addEventListener() {} async play() { this.paused = false; } pause() { this.paused = true; } },
    fetch: async (url, init) => { const op = (/op=(\w+)/.exec(url) || /action=([\w-]+)/.exec(url) || [0, url])[1]; const c = { op, url, body: init && typeof init.body === 'string' ? JSON.parse(init.body) : (init && init.body) }; calls.push(c); const r = await (o.server || (() => null))(c, calls); if (r instanceof Error) throw r; return r || new Response('{}', { status: 500 }); },
  };
  vm.createContext(ctx); vm.runInContext(SRC, ctx); if (o.video) vm.runInContext(VSRC, ctx);
  if (o.clip) { vm.runInContext(read('js/app-32-video-watch.js'), ctx); vm.runInContext(read('js/app-47-song-own.js'), ctx); }
  if (o.cover) vm.runInContext(read('js/app-49-song-cover.js'), ctx); // بعد الفيديو
  if (o.cloud) vm.runInContext(read('js/app-48-song-cloud.js'), ctx);
  if (!o.plain) vm.runInContext(read('js/app-50-song-mind.js'), ctx); // v-song-world: كما في الحزمة
  const song = (st) => { const all = []; state.projects.forEach((p) => p.messages.forEach((m) => { if (m.cards && m.cards.kind === 'song') all.push(m.cards.song); })); return all.filter((s) => !st || s.state === st).pop(); };
  return { win, ctx, state, calls, idb, ls, prompt, log, song, ask: win.omranSongAsk, card: (s) => win.omranSongCard(s) };
}
const J = (o, status) => new Response(JSON.stringify(o), { status: status || 200 });
const framed = (meta) => new Response(Buffer.concat([Buffer.from(JSON.stringify(meta) + '\n'), Buffer.alloc(4000, 9)]), { status: 200, headers: { 'X-Song': '1' } });
const until = async (f, m) => { for (let i = 0; i < 400; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 3)); } assert.fail('لم يحدث: ' + m); };
module.exports = { app, El, J, framed, until, AR, SRC, VSRC, read, root };
