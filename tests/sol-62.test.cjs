'use strict';
/* v-sol-62: Sol انتقل إلى gpt-6.2-sol (خصم OpenAI ٥٠٪ لين ١٥ يناير ٢٠٢٧، وبعده سعر 6-sol نفسه).
   مفتاح لا يملك الجديد = إعادة واحدة على gpt-6-sol على المسار المباشر نفسه، لا هبوط لمسار أضعف. */
const test = require('node:test');
const assert = require('node:assert');
const tier = require('../api/_lib/tier.js');
const od = require('../api/_lib/oa-direct.js');
const think = require('../api/_lib/owner-think.js');

const route = { prov: 'openai', url: 'https://api.openai.com/v1/chat/completions', responsesUrl: 'https://api.openai.com/v1/responses', key: 'sk-test', label: 'OpenAI' };
const body = (model) => ({ model, max_tokens: 100, messages: [{ role: 'user', content: 'هلا' }] });
const missing = (m) => new Response(JSON.stringify({ error: { message: 'The model `' + m + '` does not exist or you do not have access to it.', code: 'model_not_found' } }), { status: 404 });
const sse = () => new Response('data: {"type":"response.completed","response":{"model":"x","output":[]}}\n\n', { status: 200, headers: { 'Content-Type': 'text/event-stream' } });

test('١. Max والافتراضيّ المباشر على gpt-6.2-sol، ومستويات تفكيره معروفة', () => {
  assert.equal(tier.LANES.sol.model, 'gpt-6.2-sol');
  assert.equal(od.directModel('openai', '', {}).def, 'gpt-6.2-sol');
  assert.equal(od.directModel('openai', '', { CHAT_OPENAI_MODEL: 'gpt-6-sol' }).def, 'gpt-6-sol', 'متغيّر Vercel يبقى يغلب');
  assert.deepEqual(think.gptEfforts('gpt-6.2-sol'), ['none', 'low', 'medium', 'high', 'xhigh', 'max']);
});

test('٢. المفتاح لا يملك 6.2 → نداء واحد على gpt-6-sol وينجح', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => { const b = JSON.parse(init.body); seen.push(b.model); return b.model === 'gpt-6.2-sol' ? missing(b.model) : sse(); };
  const r = await od.directFetch(route, body('gpt-6.2-sol'), { fetchImpl });
  assert.ok(r.ok, 'وصل الردّ');
  assert.deepEqual(seen, ['gpt-6.2-sol', 'gpt-6-sol']);
});

test('٣. لا إعادة لغير الموديل المفقود ولا لموديل آخر', async () => {
  let n = 0;
  const quota = async () => { n++; return new Response('{"error":{"code":"insufficient_quota"}}', { status: 429 }); };
  const r1 = await od.directFetch(route, body('gpt-6.2-sol'), { fetchImpl: quota });
  assert.equal(r1.status, 429); assert.equal(n, 1, 'الرصيد لا يُعاد على القديم');
  const seen = [];
  const r2 = await od.directFetch(route, body('gpt-6-luna-pro'), { fetchImpl: async (u, i) => { const m = JSON.parse(i.body).model; seen.push(m); return missing(m); } });
  assert.equal(r2.ok, false);
  assert.ok(seen.every((m) => m === 'gpt-6-luna-pro'), 'اختيار آخر مفقود يعود لـchat.js كما كان');
});
