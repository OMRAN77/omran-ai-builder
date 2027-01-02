// cc-bridge/server.mjs — v-cc-bridge: Claude Code الخام لمالك التطبيق، على خادمه هو.
//
// أمر عمران ١٣ سبتمبر: «أريد كلاود كود خام وليس تركيبًا من عندك، تزيد عليه النشر
// والدمج بأمري فقط». هذا الملفّ لا يبني حلقة وكيل: يستدعي query() من حزمة الوكيل
// الرسميّة (Claude Code نفسه: أدواته، سياقه، جلساته على القرص)، ويحوّل رسائله إلى
// بثّ SSE يقرأه التطبيق، ويحفظ معرّف الجلسة ليُستأنف بين الرسائل.
//
// ما يزيده الجسر فقط: سياج الأدوات (policy.mjs)، وأمرا «انشر» و«ادمج» (git.mjs)
// اللذان لا ينفّذهما إلّا طلب صريح من المالك عبر التطبيق، وسجلّ أحداث يُستعاد إن
// انقطع الاتّصال. كلّ طلب يحمل السرّ المشترك CC_BRIDGE_SECRET في الترويسة.
'use strict';

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { timingSafeEqual, randomBytes } from 'node:crypto';
import { ALLOWED_TOOLS, DENIED_TOOLS, RULES_APPEND, RunLog, briefTool, detailTool, DETAIL_MAX, redact, agentEnv, bridgeDecision } from './policy.mjs';
import { makeGit } from './git.mjs';
import { makeWatcher, wakeMessage } from './watch.mjs';
import { createRenderer } from './render.mjs'; // v-app-director: تصوير شاشات التطبيق ودمج فيديو «مخرج التطبيق»
import { createPub } from './pub.mjs'; // v-socpub-bridge: تخزين مؤقّت لفيديو «انشر في حساباتي»
import { createBudget, sessionCap, capText, MIN_LEFT } from './budget.mjs'; // v-mini: سقف الجلسة كلّها
import { createApprovals, createBrowser, createVoice, shareFile, miniServer, MINI_RULES } from './mini.mjs'; // v-mini: متصفّح وصوت وملفّات

const env = process.env;
const PORT = Number(env.PORT) || 8787;
const REPO_DIR = env.CC_REPO_DIR || '/work/repo';
const STATE_DIR = env.CC_STATE_DIR || '/work/state';
const SECRET = String(env.CC_BRIDGE_SECRET || '');
/* v-cc-cheap (طلب المالك «خلّه الأرخص، والاثنين»): نموذجان — أساسيّ Sonnet 5 (قويّ للكود
   ورخيص $2/$10) واحتياطيّ Haiku 4.5 (الأرخص $1/$5) إن لم يتوفّر الأساسيّ. سابقًا كان
   Fable 5.1 + Opus 5 وهي الأغلى (Fable ليس الأرخص كما فُهم — بل الأغلى $10/$50). */
const MODEL = String(env.CC_MODEL || 'claude-sonnet-5');
const FALLBACK_MODEL = String(env.CC_FALLBACK_MODEL || (MODEL === 'claude-haiku-4-5' ? '' : 'claude-haiku-4-5'));
const EFFORT = ['low', 'medium', 'high', 'xhigh', 'max'].includes(String(env.CC_EFFORT || '')) ? String(env.CC_EFFORT) : 'medium'; // v-mini: كان max افتراضيًّا، وهو من أسباب الـ١٥٠ دولارًا
const MAX_TURNS = Math.max(5, Number(env.CC_MAX_TURNS) || 1000); // v-cc-raw-full: بلا سقف عمليّ كجلسة الويب
const MAX_BUDGET = sessionCap(env.CC_MAX_BUDGET_USD); // v-mini: للجلسة كلّها، ولا قيمة تلغيه
/* v-mini: لا يشتغل بروحه — فحص أحمر أو تعليق يصل إشعارًا فقط، إلّا بـCC_AUTO_WAKE=on صريحة */
const AUTO_WAKE = String(env.CC_AUTO_WAKE || '').trim().toLowerCase() === 'on';
const RUN_TTL_MS = 6 * 3600 * 1000;
/* v-cc-off (المالك ١٤ أكتوبر: «الرصيد ١٥٠ دولار راحو يوم واحد — وقف كودي من اي شي»): موقوف افتراضيًّا — لا تشغيل من المحادثة، ولا إيقاظ
   ذاتيّ من مراقبة الطلبات (فحص أحمر أو تعليق كان يشغّل جلسة كاملة بأقصى جهد بلا رسالة من المالك)، ولا نشر ولا دمج ولا دمج تلقائيّ.
   الإيقاف والحالة والإشعارات و«مخرج التطبيق» (/render، بلا Claude) تبقى. يعود فقط بـCC_ENABLED=on في متغيّرات Railway. */
const ENABLED = String(env.CC_ENABLED || '').trim().toLowerCase() === 'on';
const CC_OFF = 'كودي (Claude Code) موقوف بأمر المالك — يعود فقط بـCC_ENABLED=on في متغيّرات Railway.';

if (!SECRET || SECRET.length < 24) { console.error('CC_BRIDGE_SECRET مفقود أو قصير (٢٤ حرفًا فأكثر).'); process.exit(1); }
if (!env.ANTHROPIC_API_KEY && !env.CLAUDE_CODE_OAUTH_TOKEN) { console.error('لا ANTHROPIC_API_KEY ولا CLAUDE_CODE_OAUTH_TOKEN في البيئة.'); process.exit(1); }

const gitOps = makeGit({ cwd: REPO_DIR });
/* v-bridge-render-tmp (بعد v-bridge-disk: الصحّة قالت «free 0 MB + 172 MB to clear of 433 MB» — قرص Railway المركّب كلّه ٤٣٣ م.ب):
   مهمّات المخرج لا تحتاج البقاء بين النشرات (سجلّها في الذاكرة، وملفّاتها تيتم عند كلّ إعادة تشغيل)، فمكانها قرص الحاوية المؤقّت لا
   القرص المركّب الذي تبقى فيه نسخة المستودع والجلسات والحالة. DIRECTOR_WORK_DIR يغيّره صراحةً. وما تركته المهمّات القديمة على
   القرص المركّب يُمسح عند الإقلاع فيعود له مكانه. */
const RENDER_DIR = env.DIRECTOR_WORK_DIR || join(tmpdir(), 'omran-render');
const OLD_RENDER_DIR = join(STATE_DIR, 'render');
if (RENDER_DIR !== OLD_RENDER_DIR) rm(OLD_RENDER_DIR, { recursive: true, force: true }).catch((e) => console.warn('[cc] old render dir cleanup failed', e && e.message));
/* v-app-director: مسار /render برمز مهمّة (HMAC بالسرّ نفسه يصدره Vercel للمالك) لا بالسرّ الخام — المتصفّح يناديه مباشرة.
   DIRECTOR_APP_URL: التطبيق الذي تُصوَّر شاشاته (الإنتاج افتراضيًّا). FFMPEG_BIN/FFPROBE_BIN اختياريّان. */
const renderer = createRenderer({
  secret: SECRET,
  appUrl: String(env.DIRECTOR_APP_URL || 'https://omran-ai-builder.vercel.app').replace(/\/+$/, ''),
  workDir: RENDER_DIR,
  repoDir: REPO_DIR,
  ffmpeg: env.FFMPEG_BIN || 'ffmpeg',
  ffprobe: env.FFPROBE_BIN || 'ffprobe',
  concurrency: Math.max(0, Number(env.DIRECTOR_CONCURRENCY) || 0), /* ٠ = تلقائيّ: أنوية الجهاز ناقص واحد وما تحتمله ذاكرة الحاوية (v-app-director-watchdog)، بسقف ٤ */
});

/* v-socpub-bridge: /pub/<اسم> — الرفع بتذكرة يصدرها Vercel للمالك (HMAC بالسرّ نفسه)، والقراءة عامّة للمنصّات حتّى ينتهي عمر الملفّ */
const pub = createPub({ secret: SECRET, dir: env.PUB_DIR || join(tmpdir(), 'omran-pub'), corsAllowed: renderer.corsAllowed });

/** بيئة Claude Code: بيئة الجسر بلا سرّه المشترك ولا مفتاح الكتابة على GitHub (v-audit-bridge: كان يمرّ باسم GH_TOKEN فيدمج
    ويدفع إلى main بأيّ صيغة تفوت السياج النصّيّ). gh يأخذ CC_AGENT_GH_TOKEN (قراءة + فتح طلبات) إن ضبطه المالك. */
function childEnv() {
  return agentEnv(env);
}
/* v-mini: متصفّح وصوت وملفّات لـClaude Code — المفاتيح والمتصفّح في عمليّة الجسر، والملفّات في مجلّد مؤقّت */
const MINI_DIR = env.CC_MINI_DIR || join(tmpdir(), 'omran-mini');
const approvals = createApprovals();
const browser = createBrowser({ outDir: MINI_DIR, repoDir: REPO_DIR, approvals, env });
const voice = createVoice({ key: String(env.ELEVENLABS_API_KEY || '').trim(), model: String(env.CC_TTS_MODEL || '').trim(), sessionChars: env.CC_TTS_MAX_CHARS, outDir: MINI_DIR });
let publicBase = ''; // عنوان الجسر العامّ كما ناداه التطبيق (ترويسة Host في /chat المصدَّق)

const runs = new Map();       // runId -> RunLog
let current = null;           // التشغيل الجاري (واحد فقط)
let state = { sessionId: '', updatedAt: 0 };

/* v-audit-bridge (sat-bridges-5): قفل واحد لعمليّات git التي يجريها الجسر (انشر · ادمج · تراجع · الدمج التلقائيّ): لا تتزامن
   فيما بينها (نقرتان = عمليّتا git معًا)، ولا تبدأ والوكيل يعمل، و/chat يردّ 409 أثناءها — الدمج كان يسحب الفرع من تحت تشغيل
   بدأ خلال awaits الشبكة. الفحص والحجز متزامنان بلا await بينهما. */
let gitBusy = '';
const GIT_BUSY = { error: 'عمليّة git جارية في الجسر (انشر/ادمج/تراجع) — انتظر انتهاءها.', code: 'git_busy' };
const RUN_BUSY = { error: 'تشغيل جارٍ — انتظر انتهاءه أو أوقفه.', code: 'run_busy' };
async function withGit(kind, fn) {
  if (gitBusy || (current && !current.done)) return { busy: gitBusy ? 'git' : 'run' };
  gitBusy = kind;
  try { return await fn(); } finally { gitBusy = ''; }
}
const busyBody = (r) => (r.busy === 'git' ? GIT_BUSY : RUN_BUSY);
async function autoMerge(n) {
  const r = await withGit('merge', () => gitOps.merge({ prNumber: n }));
  return r.busy ? { deferred: true } : r;
}

/* v-audit-bridge (sat-bridges-1): Claude Code بلا مفتاح كتابة — «git push» الذي يجيزه السياج يجريه الجسر نفسه بمفتاحه
   (gitOps.pushBranch: وجهة refs/heads/<فرع> صريحة، لا main ولا قسر، إلى عنوان origin المتوقّع) — bridgeDecision في policy.mjs. */
const bridgeTool = (name, input) => bridgeDecision(name, input, gitOps.pushBranch);

async function loadState() { try { state = JSON.parse(await readFile(join(STATE_DIR, 'state.json'), 'utf8')); } catch (e) { state = { sessionId: '', updatedAt: 0 }; } }
const budget = createBudget({ cap: MAX_BUDGET, state: () => state, save: () => { saveState(); } });
/* v-mini: المصروف يُحفظ أثناء التشغيل — حفظ واحد في كلّ مرّة وعبر ملفّ مؤقّت، فلا يتداخل حفظان ولا يترك انهيارٌ نصف ملفّ يصفّر السقف */
let saving = Promise.resolve();
function saveState() {
  saving = saving.then(async () => {
    try { await mkdir(STATE_DIR, { recursive: true }); const f = join(STATE_DIR, 'state.json'); await writeFile(f + '.tmp', JSON.stringify(state)); await rename(f + '.tmp', f); } catch (e) { console.warn('[cc] state save failed', e && e.message); }
  });
  return saving;
}

/* v-cc-notify: إشعارات طلبات السحب — تُحفظ وتُفتح من المحادثة، والأحمر وتعليق المالك يوقظان الوكيل. */
const wakeQueue = [];
const watcher = makeWatcher({
  gh: (p) => gitOps.gh(p),
  repo: gitOps.repo,
  onNote: (n) => { if (n.wake) wakeQueue.push(n); },
  onMergeReady: async (n) => (current && !current.done) ? { deferred: true } : autoMerge(n),
});
async function loadWatch() { try { watcher.load(JSON.parse(await readFile(join(STATE_DIR, 'watch.json'), 'utf8'))); } catch (e) { /* أوّل تشغيل */ } }
async function saveWatch() { try { await mkdir(STATE_DIR, { recursive: true }); await writeFile(join(STATE_DIR, 'watch.json'), JSON.stringify(watcher.dump())); } catch (e) { console.warn('[cc] watch save failed', e && e.message); } }
const PR_URL_RE = new RegExp('github\\.com/' + gitOps.repo.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '/pull/(\\d+)', 'g');
function watchFromText(text) { for (const m of String(text || '').matchAll(PR_URL_RE)) watcher.watch(m[1]); }

/** يوقظ الوكيل بما تجمّع من إشعارات إن كان الجسر فارغًا، ويحفظ ردّه على الإشعار نفسه. */
function wakeIfIdle() {
  if (!ENABLED) { wakeQueue.length = 0; return; } // v-cc-off: لا إيقاظ ذاتيّ
  if (!AUTO_WAKE) { wakeQueue.length = 0; return; } // v-mini: الإشعار يبقى مقروءًا، والجلسة لا تبدأ إلّا برسالة المالك
  if (!wakeQueue.length || (current && !current.done) || gitBusy) return;
  const batch = wakeQueue.splice(0);
  const log = new RunLog('w' + Date.now().toString(36) + randomBytes(3).toString('hex'));
  runs.set(log.id, log); current = log;
  log.push({ run: log.id });
  log.push({ wake: batch.map((n) => n.id) });
  for (const n of batch) n.runId = log.id;
  runMessage(log, wakeMessage(batch), { sessionId: state.sessionId || '' })
    .catch((e) => { log.push({ error: redact(String(e && e.message || e)) }); log.end(); })
    .then(async () => {
      const reply = log.events.map((e) => e.delta || '').join('').trim() || String((log.events.find((e) => e.result) || {}).result?.text || '');
      for (const n of batch) n.reply = redact(reply.slice(0, 6000));
      await saveWatch();
    });
}
async function watchLoop() {
  if (!ENABLED) return; // v-cc-off: لا مراقبة تشغّل جلسة أو تدمج تلقائيًّا
  try { if (watcher.watching().length) { await watcher.tick(); await saveWatch(); } wakeIfIdle(); }
  catch (e) { console.warn('[cc] watch tick failed', e && e.message); }
}

function authed(req) {
  const h = String(req.headers.authorization || '');
  const got = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  const a = Buffer.from(got), b = Buffer.from(SECRET);
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }
async function body(req) { let s = ''; for await (const c of req) { s += c; if (s.length > 16e6) throw new Error('body too large'); } try { return s ? JSON.parse(s) : {}; } catch (e) { return {}; } }

/* v-cc-images: الصور المرفقة كتل صور في رسالة المستخدم نفسها (كما تصل لجلسة الويب) — البثّ الداخل
   للحزمة يقبل رسالة واحدة ثمّ ينتهي. png/jpeg/webp/gif، حتّى ٤ صور. */
function imageBlocks(images) {
  const out = [];
  for (const i of (Array.isArray(images) ? images : [])) {
    if (out.length >= 4 || !i || typeof i !== 'object') break;
    const mt = String(i.mediaType || ''), data = String(i.data || '');
    if (!/^image\/(png|jpeg|webp|gif)$/.test(mt) || !/^[A-Za-z0-9+/=]+$/.test(data)) continue;
    out.push({ type: 'image', source: { type: 'base64', media_type: mt, data } });
  }
  return out;
}
function promptFor(message, images) {
  const blocks = imageBlocks(images);
  if (!blocks.length) return message;
  const content = [{ type: 'text', text: message }].concat(blocks);
  return (async function* () { yield { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null }; })();
}
function sseHead(res) { res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' }); }
function sseWrite(res, ev) { try { res.write('data: ' + JSON.stringify(ev) + '\n\n'); } catch (e) { /* المستمع رحل */ } }

/** تشغيل رسالة واحدة عبر Claude Code (query) وتسجيل أحداثها في السجلّ. */
async function runMessage(log, message, opts) {
  const sdk = await import('@anthropic-ai/claude-agent-sdk');
  const { query } = sdk;
  const { z } = await import('zod');
  const abort = new AbortController();
  log.abort = abort;
  const spend = budget.run(opts.sessionId || opts._from); // v-mini: مصروف الجلسة
  const live = new Map(); // رسالة جارية لكلّ خيط (الرئيسيّ والمهامّ الفرعيّة) ← تقدير كلفتها وهي تُبثّ
  let sawText = false, capped = false;
  const options = {
    cwd: REPO_DIR,
    model: opts.model || MODEL,
    effort: EFFORT,
    thinking: { type: 'adaptive' },
    maxTurns: MAX_TURNS,
    permissionMode: 'acceptEdits',
    allowedTools: ALLOWED_TOOLS,
    disallowedTools: DENIED_TOOLS,
    canUseTool: async (name, input) => bridgeTool(name, input),
    includePartialMessages: true,
    /* v-mini: كان { type: 'append', text } — صيغة لا تعرفها الحزمة فتتجاهلها بصمت، ولم تصل القواعد إلى Claude Code قطّ */
    systemPrompt: { type: 'preset', preset: 'claude_code', append: RULES_APPEND + '\n' + MINI_RULES.replace('OUT_DIR', MINI_DIR) },
    mcpServers: { mini: miniServer({ sdk, z, browser, voice, run: spend, share: (a) => shareFile(a, { outDir: MINI_DIR, pub, base: publicBase }), onFile: (url) => log.push({ file: url }),
      onApproval: (p) => { sawText = true; log.push({ delta: '\n\n🔐 **يحتاج موافقتك:** ' + redact(p.text) + '\nللموافقة اكتب: موافق ' + p.code + '\n\n' }); } }) },
    /* كجلسة المالك على الويب: CLAUDE.md وإعدادات المشروع من المستودع، وإعدادات المستخدم
       وذاكرته من CLAUDE_CONFIG_DIR على القرص الدائم (بلا هذا السطر لا تحمّل الحزمة شيئًا من القرص). */
    settingSources: ['user', 'project', 'local'],
    abortController: abort,
    env: childEnv(),
  };
  options.maxBudgetUsd = budget.left(opts.sessionId || opts._from); // ما بقي من سقف الجلسة لا السقف كاملًا
  if (FALLBACK_MODEL && FALLBACK_MODEL !== options.model) options.fallbackModel = FALLBACK_MODEL;
  if (opts.sessionId) options.resume = opts.sessionId;
  let sessionId = opts.sessionId || '';
  try {
    for await (const msg of query({ prompt: promptFor(message, opts.images), options })) {
      if (msg.type === 'system' && msg.subtype === 'init') {
        sessionId = msg.session_id || sessionId;
        spend.session(sessionId);
        log.push({ init: { sessionId, model: msg.model || options.model } });
      } else if (msg.type === 'stream_event') {
        const ev = msg.event || {}, th = msg.parent_tool_use_id || '';
        if (ev.type === 'message_start' && ev.message) live.set(th, { id: ev.message.id, model: ev.message.model, usage: Object.assign({}, ev.message.usage) });
        const cur = live.get(th);
        if (cur && ev.type === 'message_delta' && ev.usage) for (const k in ev.usage) if (ev.usage[k] != null) cur.usage[k] = ev.usage[k];
        if (cur && (ev.type === 'message_start' || ev.type === 'message_delta')) spend.message(cur.id, cur.model, cur.usage);
        if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta' && ev.delta.text) { sawText = true; log.push({ delta: ev.delta.text }); }
      } else if (msg.type === 'assistant' && msg.message && Array.isArray(msg.message.content)) {
        for (const b of msg.message.content) if (b && b.type === 'tool_use') log.push({ tool: { id: b.id, name: b.name, brief: redact(briefTool(b.name, b.input)), detail: redact(detailTool(b.name, b.input)) } });
      } else if (msg.type === 'user' && msg.message && Array.isArray(msg.message.content)) {
        for (const b of msg.message.content) if (b && b.type === 'tool_result') {
          const t = typeof b.content === 'string' ? b.content : (Array.isArray(b.content) ? b.content.map((c) => c.text || '').join('\n') : '');
          if (!b.is_error) watchFromText(t);
          log.push({ toolResult: { id: b.tool_use_id, error: !!b.is_error, text: redact(t.length > DETAIL_MAX ? t.slice(0, DETAIL_MAX) + '\n… (مقصوص)' : t) } });
          if (b.is_error) log.push({ toolError: redact(String(t).slice(0, 300)) });
        }
      } else if (msg.type === 'result') {
        if (msg.is_error && opts.sessionId && !opts._retried && !sawText && /No conversation found|session/i.test(String(msg.result || ''))) throw new Error('No conversation found: ' + String(msg.result || '').slice(0, 120));
        sessionId = msg.session_id || sessionId;
        spend.session(sessionId); spend.result(msg.total_cost_usd);
        log.push({ result: { sessionId, spent: spend.spent(), cap: MAX_BUDGET, subtype: msg.subtype, cost: msg.total_cost_usd, turns: msg.num_turns, stopReason: msg.stop_reason || null, models: Object.keys(msg.modelUsage || {}), effort: EFFORT, text: (!sawText && msg.result) ? String(msg.result) : '' } });
        if (msg.subtype === 'error_max_budget_usd') { capped = true; log.push({ error: capText(MAX_BUDGET) }); }
      }
    }
  } catch (e) {
    const msg = String((e && e.message) || e);
    // جلسة محفوظة لم تعد على القرص (إعادة نشر بلا قرص دائم مثلًا): نبدأ جلسة جديدة بالرسالة نفسها بدل خطأ صامت.
    if (opts.sessionId && !opts._retried && /No conversation found|session/i.test(msg)) {
      log.push({ toolError: 'الجلسة السابقة غير موجودة على الخادم — بدأت جلسة جديدة.' });
      return runMessage(log, message, Object.assign({}, opts, { sessionId: '', _retried: true, _from: opts.sessionId }));
    }
    if (!capped) log.push({ error: redact(msg.slice(0, 400)) }); // v-mini: الحزمة ترمي خطأ بعد نتيجة السقف — رسالتنا قيلت
  }
  if (sessionId) { state.sessionId = sessionId; state.updatedAt = Date.now(); await saveState(); }
  log.push({ done: true, sessionId });
  log.end();
}

/** بثّ سجلّ تشغيل من نقطة معيّنة حتى نهايته. */
async function streamLog(res, log, since) {
  sseHead(res);
  let i = Math.max(0, Number(since) || 0);
  let closed = false;
  res.on('close', () => { closed = true; });
  while (!closed) {
    const evs = log.since(i);
    for (const ev of evs) sseWrite(res, ev);
    i += evs.length;
    if (log.done) break;
    await log.wait(15000);
    if (!closed && !log.since(i).length && !log.done) sseWrite(res, { ping: Date.now() });
  }
  try { res.end(); } catch (e) { /* مغلق */ }
}

function gc() { const now = Date.now(); for (const [id, l] of runs) if (l.done && now - l.startedAt > RUN_TTL_MS) runs.delete(id); }

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  /* v-bridge-disk: القرص في الصحّة — رمز المهمّة في Vercel يرفض قبل أيّ إنفاق إن لم يكفِ لفيديو جديد حتّى بعد المسح */
  if (url.pathname === '/health') return json(res, 200, { ok: true, busy: !!(current && !current.done), renderJobs: renderer.jobs.size, disk: await renderer.disk().catch(() => null) });
  /* v-app-director: /render يتحقّق من رمز المهمّة بنفسه (لا السرّ الخام) ويردّ على CORS لأصل التطبيق */
  if (url.pathname === '/render' || url.pathname.startsWith('/render/')) {
    try { if (await renderer.handle(req, res, url)) return; } catch (e) { return json(res, 500, { error: redact(String((e && e.message) || e).slice(0, 300)) }); }
  }
  if (url.pathname.startsWith('/pub/')) {
    try { if (await pub.handle(req, res, url)) return; } catch (e) { return json(res, 500, { error: redact(String((e && e.message) || e).slice(0, 300)) }); }
  }
  if (!authed(req)) return json(res, 401, { error: 'unauthorized' });
  if (!ENABLED && req.method === 'POST' && ['/chat', '/publish', '/merge', '/reset', '/watch'].includes(url.pathname)) return json(res, 403, { error: CC_OFF, off: true }); // v-cc-off
  try {
    if (req.method === 'POST' && url.pathname === '/chat') {
      const b = await body(req);
      const message = String(b.message || '').trim();
      if (!message) return json(res, 400, { error: 'رسالة فارغة' });
      if (current && !current.done) return json(res, 409, { error: 'تشغيل جارٍ — انتظر انتهاءه أو أوقفه.', runId: current.id });
      if (gitBusy) return json(res, 409, GIT_BUSY); // v-audit-bridge: لا تشغيل يبدأ والجسر يدمج أو يدفع أو يتراجع
      gc();
      const sid = b.newSession ? '' : String(b.sessionId || state.sessionId || '');
      if (budget.left(sid) < MIN_LEFT) return json(res, 402, { error: capText(MAX_BUDGET), budget: true }); // v-mini
      if (b.newSession) { approvals.clear(); browser.close(); } /* بلا await: لا فجوة بين فحص «تشغيل جارٍ» وحجزه */
      approvals.grant(message); // v-mini: «موافق ١٢٣٤» من المالك وحده — هنا لا في أداة
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      if (/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(host)) publicBase = 'https://' + host;
      const log = new RunLog('r' + Date.now().toString(36) + randomBytes(3).toString('hex'));
      runs.set(log.id, log); current = log;
      log.push({ run: log.id });
      if (Array.isArray(b.images) && b.images.length) log.push({ tool: { name: 'images', brief: '🖼️ ' + imageBlocks(b.images).length + ' صورة مرفقة' } });
      runMessage(log, message, { sessionId: sid, model: b.model, images: b.images }).catch((e) => { log.push({ error: redact(String(e && e.message || e)) }); log.end(); });
      return streamLog(res, log, 0);
    }
    if (req.method === 'GET' && url.pathname.startsWith('/runs/')) {
      const log = runs.get(url.pathname.slice(6));
      if (!log) return json(res, 404, { error: 'لا تشغيل بهذا المعرّف' });
      return streamLog(res, log, url.searchParams.get('since'));
    }
    if (req.method === 'POST' && url.pathname === '/stop') {
      if (current && !current.done && current.abort) { current.abort.abort(); return json(res, 200, { ok: true }); }
      return json(res, 200, { ok: true, idle: true });
    }
    if (req.method === 'GET' && url.pathname === '/status') {
      const st = await gitOps.status();
      return json(res, 200, Object.assign({ ok: true, sessionId: state.sessionId, busy: !!(current && !current.done), runId: current ? current.id : '', model: MODEL, effort: EFFORT, spent: budget.spent(state.sessionId), cap: MAX_BUDGET }, st));
    }
    if (req.method === 'POST' && url.pathname === '/publish') {
      if (current && !current.done) return json(res, 409, { error: 'تشغيل جارٍ — انتظر انتهاءه قبل النشر.' });
      const pb = await body(req);
      const r = await withGit('publish', () => gitOps.publish(pb));
      if (r.busy) return json(res, 409, busyBody(r));
      if (r.ok && r.prNumber) { watcher.watch(r.prNumber); await saveWatch(); r.watching = true; r.wake = AUTO_WAKE; }
      return json(res, r.error ? 400 : 200, r);
    }
    if (req.method === 'POST' && url.pathname === '/merge') {
      if (current && !current.done) return json(res, 409, { error: 'تشغيل جارٍ — انتظر انتهاءه قبل الدمج.' });
      const b = await body(req);
      /* v-cc-notify: فحوص جارية = لا دمج أعمى ولا رفض — يُدمج تلقائيًّا حين تخضرّ، ويُلغى إن احمرّت. */
      const n = parseInt(b.prNumber, 10) || 0;
      if (n && !b.force) {
        const st = await gitOps.prState(n);
        if (!st.error && st.state === 'open' && !st.merged && !st.failing.length && st.pending.length) {
          watcher.watch(n, { mergeWhenGreen: true }); await saveWatch();
          return json(res, 200, { ok: true, queued: true, pending: st.pending, url: st.url });
        }
      }
      const r = await withGit('merge', () => gitOps.merge(b));
      if (r.busy) return json(res, 409, busyBody(r));
      return json(res, r.error ? 400 : 200, r);
    }
    if (req.method === 'GET' && url.pathname === '/notes') {
      return json(res, 200, { ok: true, notes: watcher.notes(30), unread: watcher.unread(), watching: watcher.watching() });
    }
    if (req.method === 'POST' && url.pathname === '/notes/read') {
      const b = await body(req);
      watcher.markRead(Array.isArray(b.ids) ? b.ids.map(Number) : undefined); await saveWatch();
      return json(res, 200, { ok: true, unread: watcher.unread() });
    }
    if (req.method === 'POST' && url.pathname === '/watch') {
      const b = await body(req);
      const w = watcher.watch(b.prNumber); await saveWatch();
      return json(res, w ? 200 : 400, w ? { ok: true, watching: watcher.watching() } : { error: 'حدّد رقم طلب السحب.' });
    }
    if (req.method === 'GET' && url.pathname.startsWith('/pr/')) {
      return json(res, 200, await gitOps.prState(parseInt(url.pathname.slice(4), 10)));
    }
    if (req.method === 'POST' && url.pathname === '/reset') {
      if (current && !current.done) return json(res, 409, { error: 'تشغيل جارٍ — أوقفه أوّلًا.' });
      const b = await body(req);
      const st = await withGit('reset', () => gitOps.resetToBase());
      if (st.busy) return json(res, 409, busyBody(st));
      if (b.newSession) { state.sessionId = ''; await saveState(); }
      return json(res, 200, Object.assign({ ok: true, sessionId: state.sessionId }, st));
    }
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    return json(res, 500, { error: redact(String((e && e.message) || e).slice(0, 300)) });
  }
});

/* v-news-hourly (المالك ٢ أكتوبر «الأخبار تعمل على طول… كلّ ساعة»): إرسال الأخبار العاجلة (check-reminders) لا يتحرّك
   إلّا بنبض تطبيق مفتوح (خطة Vercel المجانيّة بلا كرون دقيقيّ) — فإن أُغلق التطبيق عند الجميع لا يصل خبر. الجسر يعمل
   ٢٤ ساعة، فينبض مرّة كلّ ساعة. CC_PULSE_URL=off يوقفه. قفل الخادم (٥٥ث) يمنع التكرار مع نبض التطبيقات. */
const PULSE_URL = String(env.CC_PULSE_URL || 'https://omran-ai-builder.vercel.app/api/check-reminders?tick=1');
const PULSE_MS = 3600 * 1000;
async function pulse() {
  if (PULSE_URL === 'off') return;
  try { await fetch(PULSE_URL, { signal: AbortSignal.timeout(30000) }); } catch (e) { console.warn('[cc] news pulse failed', e && e.message); }
}

await loadState();
await loadWatch();
setInterval(watchLoop, 60000).unref();
setTimeout(pulse, 60000).unref();
setInterval(pulse, PULSE_MS).unref();
server.listen(PORT, () => console.log('[cc-bridge] listening on ' + PORT + ' · repo ' + REPO_DIR + ' · model ' + MODEL + (ENABLED ? '' : ' · موقوف (CC_ENABLED≠on)')));
