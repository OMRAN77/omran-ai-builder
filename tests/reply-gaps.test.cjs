// v-reply-gaps (المالك ٣٠ ديسمبر، من إيميل المحادثات: «شوف شو المشاكل الردود»): ثلاثة ردود خاطئة، وجذر كلّ واحد:
// (١) أمر فيديو إنجليزيّ طويل ردّ عليه «I can't create or provide that video»: كلمة «appears» فيها «app» فعدّه العميل طلب كود
//     وأسقطه للمحادثة النصّيّة. (٢) المسار المجّانيّ لا يعرف أنّ في التطبيق صانع فيديو فقال «لا أستطيع» ودلّ على برامج خارجيّة.
// (٣) «ابغي تعطيني كلمات اغنية باسم علياء» رُفض مرّتين كأنّه طلب كلمات أغنية موجودة لها حقوق.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const h = require('./_route-src.cjs').load();
const R = h.R;

const EN = 'Create a 30-second ultra-realistic cinematic science fiction video, vertical 9:16, divided into 4 continuous scenes. Scene 1 (0-7 seconds): A futuristic city at night, dark clouds, heavy rain, giant screens suddenly turn blue. Thousands of robots activate simultaneously. Scene 2 (7-15 seconds): Giant humanoid robots march through the streets. Cars are abandoned, people run in panic. Cinematic action camera. Scene 3 (15-23 seconds): A massive intelligent robot appears above the city, glowing blue eyes, powerful mechanical movements, dramatic atmosphere. Scene 4 (23-30 seconds): A human warrior stands facing the giant robot. The robot slowly looks down at him. Epic cinematic ending. Ultra-realistic 3D, Hollywood science fiction style, dramatic music, realistic sound effects, detailed environments, smooth transitions. Vertical 9:16. No watermark.';

test('١. كلمات الكود الإنجليزيّة كلماتٍ كاملة: «appears/happy/description/pageant» ليست كودًا، و«app/script/page/game» باقية كودًا', () => {
  for (const s of ['A massive intelligent robot appears above the city', 'a happy family video', 'make a video, description: sunset over Dubai', 'video of a girl approaching the camera',
    'a beauty pageant clip', 'decode the feeling in a short film', 'video of a snapper fish', EN]) assert.equal(R.codeWord.test(s), false, s);
  for (const s of ['build me an app', 'make apps for my shop', 'write a script', 'a landing page', 'make a game', 'fix this code', 'add a button', 'javascript scripts', 'my website', 'webpage for my cafe',
    'سوي زر تسجيل', 'اعمل لي كود', 'ابي تطبيق']) assert.equal(R.codeWord.test(s), true, s);
});

test('٢. أمر الفيديو الإنجليزيّ الطويل بنصّه حرفيًّا يسلك مسار الفيديو (كان يسقط للمحادثة النصّيّة)', () => {
  assert.equal(h.wantsVideo(EN, false, 'video'), true, 'المصنّف قال فيديو');
  assert.equal(h.wantsVideo(EN, false, null), true, 'ولو تعذّر المصنّف');
  assert.equal(h.wantsVideo(EN, false, 'none'), false, 'وحكم المصنّف «كلام» يبقى نافذًا');
  assert.equal(h.wantsVideo('make me a video app', false, null), false, 'طلب تطبيق يبقى كودًا');
});

test('٣. المسار المجّانيّ يعرف صانع الفيديو: لا «لا أستطيع» ولا برامج خارجيّة قبل ما في التطبيق — وبلا اسم مزوّد', () => {
  const { FREE_NOTE } = require(path.join(root, 'api/_lib/free-chain.js'));
  assert.match(FREE_NOTE, /صانع الفيديو/);
  assert.match(FREE_NOTE, /لا تقل إنك لا تستطيع صنع الفيديو/);
  assert.match(FREE_NOTE, /قبل أيّ برنامج خارجي/);
  assert.doesNotMatch(FREE_NOTE, /gemini|openai|gpt|claude|veo|runway|sora|kling|جيمناي|كلود/i);
  // ما ثبّتته الاختبارات الأخرى باقٍ
  for (const k of ['قُرئ فعلًا', 'واستشهد بما فيه', 'لا تقل إنك لا تستطيع فتح الروابط', '[قرأ التطبيق هذا المحتوى الآن من …]', 'النسخة الاحترافية']) assert.ok(FREE_NOTE.includes(k), k);
});

test('٤. «كلمات أغنية باسم علياء» كلمات جديدة يؤلّفها المساعد — لا يرفضها كأنّها كلمات أغنية موجودة', () => {
  const N = require(path.join(root, 'api/_lib/song-note.js'));
  const ask = 'ابغي تعطيني كلمات اغنية باسم علياء وانا بسويها اغنيه';
  const note = N.turnNote(ask, [{ role: 'user', content: ask }]);
  assert.ok(note, 'الملاحظة تصل دور الطلب');
  assert.match(note, /كلمات جديدة تؤلّفها أنت/);
  assert.match(note, /لا ترفض[^.]*ولا تعتذر بحقوق/);
  // المتابعة «لا ابغي انت تعطيني كلمات» بعد ردّ رافض: الملاحظة تصلها أيضًا فلا يكرّر الرفض
  const hist = [{ role: 'user', content: ask }, { role: 'assistant', content: 'عذرًا، لا يمكنني تزويدك بكلمات الأغنية المطلوبة.' }, { role: 'user', content: 'لا ابغي انت تعطيني كلمات وانا بسويها اغنيع' }];
  assert.ok(N.turnNote('لا ابغي انت تعطيني كلمات وانا بسويها اغنيع', hist), 'متابعة قصيرة عن الكلمات');
  // كلام لا علاقة له بالأغاني يبقى بلا ملاحظة
  assert.equal(N.turnNote('ابغي كلمات انجليزية للمبتدئين', [{ role: 'user', content: 'ابغي كلمات انجليزية للمبتدئين' }]), '');
});
