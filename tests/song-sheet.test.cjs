// tests/song-sheet.test.cjs — v-song-sheet: ما كشفه قياس ثلاث أغانٍ حقيقيّة (تراب ودريل ودي جي) في بنّاء الوصف.
// لا مفتاح محرّك هنا: كلّ ما يُفحص هو النصّ المرسَل وحساب الخريطة. الكلمات أدناه مصنوعة للاختبار بشكل ما خرج من الكاتب.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../api/_lib/song-styles.js'), S = require('../api/_lib/song.js');

const V = (n, w) => Array.from({ length: n }, (_, i) => Array.from({ length: w }, (_, j) => 'كلمة' + (i + 1) + 'ـ' + (j + 1)).join(' '));
const HOOK = ['عيال الفريج فوق القمة (فوق)', 'بنينا المجد بيدينا', 'والدار تشهد علينا', 'عيال الفريج فوق القمة'];
const RAP = () => [{ tag: 'Verse', lines: ['(ياه اسمع)'].concat(V(8, 9)) }, { tag: 'Chorus', lines: HOOK }, { tag: 'Verse', lines: V(6, 9) }, { tag: 'Chorus', lines: HOOK },
  { tag: 'Verse', lines: V(4, 4) }, { tag: 'Chorus', lines: HOOK }, { tag: 'Verse', lines: V(2, 3) }];
const DJH = ['قوموا يالمعازيم (عاشوا)', 'واليولة تدور (عاشوا)', 'قوموا يالمعازيم (عاشوا)', 'والفرحة الليلة تزيد'];
const DJ = [{ tag: 'Verse', lines: V(4, 3).concat(['هزوا القاعة هز', 'فوق الروس', 'دوس']) }, { tag: 'Chorus', lines: DJH }, { tag: 'Verse', lines: V(4, 3).concat(['ولعوا جو العرس', 'صفقوا زود', 'هيه']) }, { tag: 'Chorus', lines: DJH }, { tag: 'Chorus', lines: DJH }];
const ROW = /^\[(\d+):(\d\d) - (\d+):(\d\d)\] ([^:]+): (.+)\.$/;
const rows = (p) => p.split('\nLyrics:\n')[0].split('\n').map((l) => ROW.exec(l)).filter(Boolean).map((m) => ({ at: +m[1] * 60 + +m[2], end: +m[3] * 60 + +m[4], name: m[5], text: m[6] }));
const sheet = (p) => p.split('\nLyrics:\n')[1].split('\n\n').map((b) => b.split('\n')).map((l) => ({ tag: l[0], lines: l.slice(1) }));
const make = (o) => S.buildPrompt(Object.assign({ voice: 'male', mood: 'strong', dial: 'ae' }, o));

test('١ صيحة الاستهلال التي ضُمّت إلى المقطع الأوّل ترجع مقدّمة بسطرها، والكلمات بحروفها وترتيبها', () => {
  const src = RAP(), out = S.arrange(src, 'drill');
  assert.deepEqual(out.map((s) => s.tag + s.lines.length), ['Intro1', 'Verse8', 'Chorus4', 'Verse6', 'Chorus4', 'Bridge4', 'Chorus4', 'Outro2']);
  assert.deepEqual(out.reduce((a, s) => a.concat(s.lines), []), src.reduce((a, s) => a.concat(s.lines), []), 'لا كلمة تغيّرت ولا سطر تحرّك');
  assert.deepEqual(src[0].lines.length, 9, 'المدخل لا يُمسّ');
  const p = make({ sections: out, type: 'drill' }), r = rows(p);
  assert.match(r[0].text, /^ad-libs over the motif/, 'المقدّمة تُقال للمحرّك مغنّاة'); assert.equal(sheet(p)[0].tag, '[Intro]'); assert.deepEqual(sheet(p)[0].lines, ['(ياه اسمع)']);
  /* لا يُقسم ما ليس صيحة، ولا قصيدة صاحبها بلا لازمة مكرّرة، ولا لازمة تبدأ بصيحة */
  const plain = RAP(); plain[0].lines[0] = 'كلمة بلا قوسين هنا'; assert.equal(S.arrange(plain, 'rap')[0].tag, 'Verse'); assert.equal(S.arrange(plain, 'rap')[0].lines.length, 9);
  const poem = [{ tag: 'Verse', lines: ['(يا هلا)'].concat(V(4, 5)) }, { tag: 'Chorus', lines: V(4, 5) }, { tag: 'Verse', lines: V(4, 6) }, { tag: 'Chorus', lines: V(4, 4) }, { tag: 'Verse', lines: V(6, 5) }];
  assert.deepEqual(S.arrange(poem, 'rap').map((s) => s.tag + s.lines.length), ['Verse5', 'Chorus4', 'Verse4', 'Chorus4', 'Verse6'], 'بلا لازمة مكرّرة بحروفها لا يُعاد وسم شيء');
  const hookFirst = [{ tag: 'Chorus', lines: ['(هيه)'].concat(HOOK.slice(1)) }, { tag: 'Verse', lines: V(8, 9) }, { tag: 'Chorus', lines: ['(هيه)'].concat(HOOK.slice(1)) }, { tag: 'Verse', lines: V(6, 9) }];
  assert.equal(S.arrange(hookFirst, 'rap')[0].tag, 'Chorus');
  /* الدي جي لا يمرّ بـframe */
  assert.equal(S.arrange([{ tag: 'Verse', lines: ['(هيه)'].concat(V(6, 3)) }].concat(DJ.slice(1)), 'dj')[0].lines.length, 7);
});

test('٢ اللازمة التي تقول الخريطة إنّها تُؤدّى مرّتين تُكتب في ورقة الكلمات مرّتين، وما سقط تكراره يُكتب مرّة', () => {
  for (const type of ['rap', 'trap', 'drill']) {
    const sections = S.arrange(RAP(), type), p = make({ sections, type }), sh = sheet(p), ch = rows(p).filter((x) => x.name === 'Chorus');
    assert.equal(ch.length, 3, type); ch.forEach((x) => assert.match(x.text, /; both passes of the hook are written out below$/, type));
    sh.forEach((b, i) => assert.deepEqual(b.lines, sections[i].tag === 'Chorus' ? HOOK.concat(HOOK) : sections[i].lines, type + ' ' + b.tag));
    const pl = B.plan({ sections, type, gulf: true }, 155); assert.deepEqual(pl.twice, [2, 4, 6], type + ' أرقام المقاطع في sections');
    /* الخريطة تشير إلى ما كُتب ولا تأمر بتكرار ثانٍ فوقه (وإلّا قُرئت أربع مرّات)؛ والعزف بلا غناء لا ورقة له فيبقى أمره */
    assert.doesNotMatch(p, /performed twice/, type);
    const mute = B.mapText(pl, { voice: 'none' }).split('\n').filter((l) => /\] Chorus: /.test(l));
    assert.equal(mute.length, 3, type); mute.forEach((l) => { assert.match(l, /; performed twice through, back to back\.$/, type); assert.doesNotMatch(l, /written out below/, type); });
  }
  /* كلمات كثيرة: الخريطة تُسقط التكرار إلّا آخر لازمة أو كلّه — والورقة تتبعها حرفيًّا */
  const long = [{ tag: 'Verse', lines: V(14, 9) }, { tag: 'Chorus', lines: HOOK }, { tag: 'Verse', lines: V(14, 9) }, { tag: 'Chorus', lines: HOOK }, { tag: 'Verse', lines: V(4, 5) }, { tag: 'Chorus', lines: HOOK }];
  let seen = 0;
  for (const n of [14, 18, 22, 26]) for (const type of ['rap', 'trap', 'drill']) {
    const sec = long.map((s, i) => (i === 0 ? { tag: 'Verse', lines: V(n, 9) } : s)), p = make({ sections: S.arrange(sec, type), type }), said = rows(p).filter((x) => /performed twice|both passes/.test(x.text)).length;
    assert.equal(p.split(HOOK[1]).length - 1, 3 + said, type + ' ' + n); if (said < 3) seen++;
  }
  assert.ok(seen > 0, 'حالة سقط فيها التكرار مجرّبة فعلًا');
  /* مقطع فارغ في الوسط لا يزحزح الأرقام */
  const gap = S.arrange(RAP(), 'trap'); gap.splice(1, 0, { tag: 'Verse', lines: [] });
  assert.deepEqual(B.plan({ sections: gap, type: 'trap', gulf: true }, 155).twice, [3, 5, 7]);
  /* العزف بلا غناء لا ورقة فيه، والعود وحده واللازمة غير المكرّرة والدي جي لا تُضاعف */
  assert.doesNotMatch(make({ sections: S.arrange(RAP(), 'trap'), type: 'trap', voice: 'none' }), /Lyrics:/);
  assert.equal(make({ sections: S.arrange(RAP(), 'trap'), type: 'trap', oud: 2 }).split(HOOK[1]).length - 1, 3);
  assert.equal(make({ sections: DJ, type: 'dj', style: 'club' }).split(DJH[1]).length - 1, 3);
  assert.deepEqual(B.plan({ sections: DJ, type: 'dj', style: 'club', gulf: true }, 155).twice, []);
});

test('٣ سطر لازمة الدي جي مازورتان (نداء وجوابه): اللازمة لا تأكل التصعيد، والانطلاقة الأخيرة تبقى كبيرة تحت السقف', () => {
  const bars = (o) => { const p = B.plan(Object.assign({ sections: DJ, type: 'dj', style: 'club', gulf: true }, o), 155), bar = 240 / p.bpm; return { p, of: (name) => p.parts.filter((x) => x.name === name).map((x) => Math.round((x.end - x.at) / bar)) }; };
  for (const o of [{}, { drop: 1 }, { tempo: 1 }, { drop: 1, tempo: 1 }, { tempo: -1 }]) {
    const m = bars(o), k = JSON.stringify(o);
    assert.deepEqual(m.of('Chorus'), [8, 8, 8], k + ' أربعة أسطر × مازورتان');
    assert.ok(m.p.secs <= 155 && m.p.secs >= 100, k + ' ' + m.p.secs); assert.equal(m.p.tight, false, k + ' بلا ضغط للأوقات');
    assert.ok(m.of('Build').every((b) => b >= 3), k + ' تصعيد ثلاث موازير فأكثر');
  }
  /* الحالة المقيسة (أسرع + انطلاقة كبيرة، ١٣٩ نبضة): درجة وسطى في السلّم تُبقي تصعيدًا من خمس وانطلاقة أخيرة من اثنتي عشرة بدل السقوط إلى الصغرى */
  const real = bars({ drop: 1, tempo: 1 }); assert.equal(real.p.bpm, 139); assert.deepEqual(real.of('Build'), [5, 5]); assert.deepEqual(real.of('Drop'), [8, 12]);
  /* مقاطع الدي جي وسائر الأنواع كما كانت: الحدّ الأدنى للازمة الدي جي وحدها */
  const v = bars({}).p.parts.find((x) => x.name === 'Verse 1'), bar = 240 / 124; assert.equal(Math.round((v.end - v.at) / bar), 7, 'سبعة أسطر قصيرة = سبع موازير');
  const trap = B.plan({ sections: S.arrange(RAP(), 'trap'), type: 'trap', gulf: true }, 155), c = trap.parts.find((x) => x.name === 'Chorus');
  assert.equal(Math.round((c.end - c.at) / (240 / trap.bpm)), 8, 'لازمة الراب: أربعة أسطر × مازورة × مرّتين');
});

test('٤ الباس الأثقل: «يطغى على المكس» لا تُقال مرّتين، وقراءة الطلب لا تأخذ المزاج والمناسبة أمرًا', () => {
  for (const type of Object.keys(B.STYLES)) for (const style of Object.keys(B.STYLES[type])) {
    const st = B.STYLES[type][style];
    for (const voice of ['male', 'none']) {
      const p = make({ sections: type === 'dj' ? DJ : S.arrange(RAP(), type), type, style, bass: 1, voice }), head = p.split('\nLyrics:\n')[0], k = type + '/' + style + '/' + voice;
      assert.equal(head.split('dominates').length - 1, 1, k);
      assert.equal(/that shakes a car\. /.test(head), /dominates/.test(st.mix), k);
    }
  }
  for (const type of ['rap', 'trap', 'drill', 'dj']) {
    const a = B.ASK(type);
    assert.match(a, /These three stay 0 unless the request has words that literally ask for that very thing/, type);
    assert.match(a, /a mood or a strength \(strong, hard, powerful, قوي, حماسي\), an occasion or a genre \(a wedding, a party, a DJ track\) never sets them/, type);
    assert.match(a, /people, dances and occasions \(guests, yowla, a wedding\) are not instruments/, type);
    assert.match(a, /"bass" is 1 only if they ask for heavier bass, 808 or something that shakes the car/, type + ' القاعدة الأصليّة باقية');
  }
  /* ما يرجع من القراءة لا يتغيّر شكله */
  assert.deepEqual(B.brief({ style: 'club', tempo: 1, bass: 1, drop: 1, with: ['drums', 'claps'] }, 'dj'), { style: 'club', tempo: 1, bass: 1, drop: 1, with: ['drums', 'claps'] });
});

test('٥ الكاتب يُسأل أن يقرأ اللازمة بمعناها الحرفيّ ولا يخترع كلمة للقافية، وأوامر الدي جي للجمع', async () => {
  const real = global.fetch, realT = AbortSignal.timeout, saw = [], env = {};
  for (const k of ['OPENAI_API_KEY', 'GEMINI_API_KEY', 'SONG_WRITER_MODELS']) env[k] = process.env[k];
  process.env.GEMINI_API_KEY = 'test-key'; process.env.SONG_WRITER_MODELS = 'off'; delete process.env.OPENAI_API_KEY;
  AbortSignal.timeout = () => new AbortController().signal;
  global.fetch = async (url, init) => { saw.push(String((init && init.body) || '')); return { ok: false, status: 500, text: async () => '{}', json: async () => ({}) }; };
  try {
    await S.writeLyrics({ topic: 'دريل عن الهيبة', type: 'drill', mood: 'strong', voice: 'male', dial: 'ae' }).catch(() => null);
    await S.writeLyrics({ topic: 'دي جي لعرس', type: 'dj', mood: 'happy', voice: 'male', dial: 'ae' }).catch(() => null);
    await S.writeLyrics({ topic: 'أغنية عن البحر', type: 'gulf', mood: 'happy', voice: 'male', dial: 'ae' }).catch(() => null);
    await S.review(DJH.join('\n'), { type: 'dj', dial: 'ae', wish: 'دي جي قوي لعرس' }).catch(() => null);
    await S.review(DJH.join('\n'), { type: 'dj', dial: 'ae', wish: '' }).catch(() => null);
  } finally {
    global.fetch = real; AbortSignal.timeout = realT;
    for (const k of Object.keys(env)) { if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  }
  const text = (re) => saw.filter((b) => re.test(b)).map((b) => { try { return JSON.parse(b).contents[0].parts[0].text; } catch (e) { return b; /* شكل طلب آخر: النصّ الخام يكفي للفحص */ } });
  const drill = text(/Kind: drill /)[0], dj = text(/Kind: dj /)[0];
  assert.ok(drill && dj, 'وصل الطلبان إلى الكاتب');
  assert.match(drill, /any word invented for the rhyme/); assert.match(drill, /read the title and every chorus line as a stranger would, word for word: it must say what the song means and never its opposite/);
  assert.match(dj, /the three lines of a build rhyme with each other\. Every command to the crowd is in the plural\./); assert.match(dj, /never its opposite/);
  /* قراءة الطلب المشدّدة تصل فعلًا إلى من يقرأه: كاتب الراب والدي جي، والفاحص حين يكون للمستخدم طلب — لا حين لا طلب */
  const ASKED = /These three stay 0 unless the request has words that literally ask for that very thing[\s\S]*are not instruments/;
  assert.match(drill, ASKED); assert.match(dj, ASKED);
  const rv = text(/دي جي قوي لعرس/).filter((t) => !/Kind: /.test(t)), bare = text(/./).filter((t) => !/Kind: /.test(t) && !/دي جي قوي لعرس/.test(t));
  assert.ok(rv.length && bare.length, 'وصل طلبا الفاحص'); rv.forEach((t) => assert.match(t, ASKED)); bare.forEach((t) => assert.doesNotMatch(t, /These three stay 0/));
  /* مراجعة المعنى والكلمة المخترعة قاعدة كتابة لكلّ الأنواع (EDIT واحدة)، لا للراب وحده؛ وجملة الدي جي للدي جي وحده */
  const gulf = text(/Kind: gulf /)[0]; assert.ok(gulf, 'وصل طلب الأغنية الخليجيّة');
  for (const t of [gulf, drill, dj]) { assert.match(t, /any word invented for the rhyme/); assert.match(t, /never its opposite \(a boast that the summit is ours must not read as "we cannot reach it"\), and every verb has a clear subject\./); }
  assert.doesNotMatch(gulf, /Every command to the crowd/); assert.doesNotMatch(drill, /Every command to the crowd/); assert.doesNotMatch(gulf, /These three stay 0/);
});
