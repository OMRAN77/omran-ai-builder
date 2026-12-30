// tests/song-strong.test.cjs — v-song-strong: وصف الراب والتراب والدريل والدي جي لمحرّك الموسيقى (api/_lib/song-styles.js، وbeatPrompt في api/_lib/song.js)
// المالك بعد التجربة: «والدي جي والأدوات الموسيقيه غير مطابقه … وصلني على مستوى عالي». لا مفتاح محرّك هنا: كلّ ما يُفحص هو النصّ المرسَل وحساب الخريطة.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../api/_lib/song-styles.js'), S = require('../api/_lib/song.js');

/* كلمات خليجيّة واقعيّة (٧–٩ كلمات للسطر) وإنجليزيّة، بشكل ما يكتبه التطبيق: مقطع ولازمة ومقطع ولازمة وجسر ولازمة */
const GV1 = ['من صغري والهمّة فوق والراس مرفوع ما ينحني', 'ربعي وراي والدرب قدامي والليل ما يوقفني', 'تعبت وسهرت وكل حلم كتبته اليوم صار حقيقة', 'واللي شكك فيني أمس اليوم يصفق لي من بعيد', 'ولد الفريج والبحر علمني كيف أصبر وأنتظر', 'خطوتي ثابتة وعيني على القمة ما تنزل', 'كل طيحة علمتني أقوم أقوى من أول', 'واسمي اليوم ينقال في كل مجلس وديرة'];
const GV2 = ['يدي بيد ربعي واللي باعنا خسر كل شي', 'ما ننسى من وقف ويانا يوم الدنيا ضاقت', 'نبني ونعلّي والحساد عيونهم علينا تراقب', 'ما نرد عليهم شغلنا هو اللي يتكلم عنا', 'دار زايد علمتنا الطيب والعز والكرامة', 'نمشي على الوعد والكلمة عندنا عهد ودين', 'الليل طويل لكن فجرنا قريب وجاي أكيد', 'واللي يبانا يلقانا واقفين مثل الجبال دوم'];
const GH = ['فوق فوق والراس عالي ما يطيح (فوق)', 'ربعي وياي والدرب قدامنا فسيح', 'نمشي ونعلّي والكل يشهد ويصيح', 'فوق فوق والراس عالي ما يطيح (هيه)'], GB = ['وقفة قصيرة أتذكر فيها تعب السنين', 'أمي دعت لي والدعوة وصلت رب العالمين'];
const EV1 = ['came up from the corner with a dream and a plan', 'every night I was working while the city just ran', 'they were laughing at the vision now they call me the man', 'put my people on my shoulders doing all that I can', 'never folded under pressure I was built for the weight', 'every closed door taught me how to open the gate', 'now the same ones doubting want a seat and a plate', 'I just smile and keep moving cause I never come late'];
const EV2 = ['eyes on the summit and my feet on the ground', 'heard them talking in the dark but they fade when I am around', 'loyalty is everything my circle stays sound', 'we were lost for a minute now look what we found', 'mama prayed for these mornings so I never complain', 'every scar is a lesson every loss was a gain', 'if they ask how we made it tell them hunger and pain', 'and the love of my people running deep in my veins'];
const EH = ['we up now we never coming down', 'whole team with me when I move through the town', 'heard the doubt now they love how it sounds', 'we up now we never coming down'], EB = ['one quiet minute for the days we were low', 'every prayer that she whispered is the reason I glow'];
const song = (v1, h, v2, b) => [{ tag: 'Verse', lines: v1 }, { tag: 'Chorus', lines: h }, { tag: 'Verse', lines: v2 }, { tag: 'Chorus', lines: h }, { tag: 'Bridge', lines: b }, { tag: 'Chorus', lines: h }];
const GULF = song(GV1, GH, GV2, GB), ENG = song(EV1, EH, EV2, EB);
const CAP = 155; // سقف الأغنية في song.js (MAX_SECS): رابط الإهداء يسع نحو ٢:٥٠
const ALL = []; for (const type of Object.keys(B.STYLES)) for (const style of Object.keys(B.STYLES[type])) ALL.push([type, style]);
const make = (o) => S.buildPrompt(Object.assign({ sections: GULF, voice: 'male', mood: 'strong' }, o));
const head = (p) => p.split('\nLyrics:\n')[0], line1 = (p) => p.split('\n')[0];
const AR = /[\u0600-\u06FF]/, SAY = /^(?:الأداء|الغناء) باللهجة ال/;
/* سطور الخريطة: [m:ss - m:ss] الاسم: ما يحدث. */
const ROW = /^\[(\d+):(\d\d) - (\d+):(\d\d)\] ([^:]+): (.+)\.$/;
const rows = (p) => head(p).split('\n').map((l) => ROW.exec(l)).filter(Boolean).map((m) => ({ at: +m[1] * 60 + +m[2], end: +m[3] * 60 + +m[4], name: m[5], text: m[6] }));
const secsOf = (p) => +/^Create a (\d+)-second/.exec(p)[1], bpmOf = (p) => +/ at (\d+) BPM/.exec(p)[1];
/* الهويّة الخليجيّة وآلاتها: لا تظهر في ستايل غير خليجيّ */
const GULFY = /Khaleeji|Gulf|Arabi|Middle East|oriental|\boud\b|qanun|mirwas|\btabl\b|\btar\b|handclap/i;
/* تشابه مجموعتي الكلمات (جاكار) كما قاسه التدقيق: كلمات أطول من حرفين، بلا التوقيتات */
const bag = (s) => new Set(s.replace(/\d+:\d+/g, ' ').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').split(' ').filter((w) => w.length > 2));
const jac = (a, b) => { const A = bag(a), C = bag(b); let n = 0; A.forEach((w) => { if (C.has(w)) n++; }); return n / (A.size + C.size - n); };

test('١ كلّ ستايل × (صوت رجل، بلا غناء) × (كلمات خليجيّة، إنجليزيّة): صيغة واحدة إنجليزيّة، خريطة متّصلة، ووسوم موثّقة وحدها', () => {
  let n = 0;
  for (const [type, style] of ALL) for (const voice of ['male', 'none']) for (const [lang, sections] of [['gulf', GULF], ['en', ENG]]) for (const mood of Object.keys(S.MOODS)) {
    const k = [type, style, voice, lang, mood].join(), st = B.STYLES[type][type === 'dj' && style === 'club' && lang === 'en' ? 'house' : style], mute = voice === 'none', /* «كلوب» لكلام غير خليجيّ = أخوه العالميّ */ p = make({ type, style, voice, sections, mood }), h = head(p); n++;
    assert.match(p, /^Create a \d+-second .+ at \d+ BPM/, k);
    assert.ok(line1(p).indexOf((mute && st.mtag) || st.tag) !== -1, k + ' اسم اللون يفتتح الوصف');
    assert.doesNotMatch(h, /undefined|NaN|null|\[object/, k); assert.doesNotMatch(h, /Middle Eastern|oriental|clean, wide and powerful/i, k);
    /* لا حرف عربيّ خارج جملة النطق وكتلة الكلمات */
    const arabic = h.split('\n').filter((l) => AR.test(l)); assert.equal(arabic.length, !mute && lang === 'gulf' ? 1 : 0, k); arabic.forEach((l) => assert.match(l, SAY, k));
    /* الخريطة متّصلة من ٠:٠٠ إلى طول الأغنية نفسه */
    const r = rows(p), secs = secsOf(p); assert.ok(r.length >= 3, k); assert.equal(r[0].at, 0, k); assert.equal(r[r.length - 1].end, secs, k);
    r.forEach((x, i) => { assert.ok(x.end > x.at, k + ' ' + x.name); if (i) assert.equal(x.at, r[i - 1].end, k + ' ' + x.name); });
    assert.equal(h.split('\n').filter((l) => /^\[\d/.test(l)).length, r.length, k + ' كلّ سطر توقيت بالصيغة نفسها');
    assert.ok(secs >= 40 && secs <= CAP, k + ' ' + secs);
    /* الهويّة الخليجيّة في الستايلات الخليجيّة وحدها (سطر الأداء يسمّي لغة الكلمات، وليس وصف عزف) */
    const music = h.split('\n').filter((l) => !/^Vocals: /.test(l) && !AR.test(l)).join('\n');
    if (st.gulf) assert.match(music, /mirwas|tabl|frame drum|handclaps/, k); else assert.doesNotMatch(music, GULFY, k);
    assert.match(h, /\nMood: [a-z]/, k); assert.match(h, /\nMix: [a-z]/, k); assert.ok(h.indexOf('Mix: ' + (voice === 'none' ? st.mix.replace(/ under the voice/g, '') : st.mix) + '.') !== -1, k); if (voice === 'none') assert.doesNotMatch(h, /ad-lib|under the voice/, k + ' عزف بلا صوت: لا هتاف ولا «تحت الصوت»');
    if (type !== 'dj' || st.fam === 'dark') assert.doesNotMatch(/\nMood: (.+)/.exec(h)[1], /joyful|cheerful|happy/, k + ' جوّ الستايل لا يناقضه المختار');
    if (mute) {
      assert.match(p, /\nInstrumental only, no vocals\. /, k); assert.doesNotMatch(p, /Vocals:|Lyrics:|a (?:male|female) (?:rapper|vocalist)|the lyrics/, k); assert.match(line1(p), / instrumental at /, k);
      assert.ok(secs >= 120 && secs <= 150, k + ' عزف كامل ' + secs);
    } else {
      assert.match(h, /\nVocals: a male (?:rapper|vocalist)/, k); assert.match(line1(p), / song at /, k);
      assert.equal(/rapped, not sung/.test(h), type !== 'dj' && !st.sing, k);
      assert.match(h, lang === 'gulf' ? /; in Gulf Arabic, Emirati dialect\.\n(?:الأداء|الغناء) باللهجة الإماراتية/ : /; in the exact language the lyrics are written in/, k);
      assert.match(h, type === 'dj' ? /\nSing the lyrics below exactly as written: every word, in this order\./ : /\nRap the lyrics below exactly as written: every word, in this order\./, k);
      /* كتلة الكلمات: وسوم موثّقة وحدها، بأسماء الخريطة نفسها وترتيبها، وكلماته بحروفها */
      const body = p.split('\nLyrics:\n')[1], tags = body.split('\n').filter((l) => /^\[/.test(l));
      tags.forEach((t) => assert.match(t, /^\[(?:Intro|Verse \d+|Chorus|Bridge|Outro)\]$/, k));
      assert.deepEqual(tags, ['[Verse 1]', '[Chorus]', '[Verse 2]', '[Chorus]', '[Bridge]', '[Chorus]'], k);
      assert.deepEqual(r.map((x) => x.name).filter((x) => !/^(?:Intro|Outro|Build|Silence|Drop|Break)$/.test(x)), tags.map((t) => t.slice(1, -1)), k);
      /* v-song-sheet: ما تقول الخريطة إنّه يُؤدّى مرّتين يُكتب في الورقة مرّتين، ولا شيء غيره يتكرّر */
      const tw = r.filter((x) => !/^(?:Intro|Outro|Build|Silence|Drop|Break)$/.test(x.name)).map((x) => /performed twice|both passes/.test(x.text));
      assert.equal(body, sections.map((s, i) => tags[i] + '\n' + (tw[i] ? s.lines.concat(s.lines) : s.lines).join('\n')).join('\n\n'), k);
    }
  }
  assert.equal(n, ALL.length * 2 * 2 * Object.keys(S.MOODS).length); assert.ok(ALL.length >= 31);
});

test('٢ سجلّ كلّ ستايل: إنجليزيّ محسوس كامل الحقول، مكساجه جملته هو، والكلمات الناعمة في الستايلات الناعمة وحدها', () => {
  const mixes = new Set();
  for (const [type, style] of ALL) {
    const st = B.STYLES[type][style], k = type + '/' + style;
    for (const f of ['tag', 'drums', 'bass', 'lead', 'vox', 'mix', 'mood']) { assert.ok(typeof st[f] === 'string' && st[f].length >= (f === 'tag' ? 5 : 12), k + ' ' + f); assert.doesNotMatch(st[f], AR, k + ' ' + f); assert.doesNotMatch(st[f], /[.]$/, k + ' ' + f); }
    assert.ok(st.bpm >= 70 && st.bpm <= 180 && B.KEYS[st.key], k); assert.notEqual(st.mix, 'clean, wide and powerful', k); mixes.add(st.mix);
    const text = [st.tag, st.drums, st.bass, st.lead, st.vox, st.mix, st.mood].join(' ');
    if (!st.gulf) assert.doesNotMatch(text, GULFY, k);
    if (st.fam !== 'smooth') assert.doesNotMatch(text, /\b(?:warm|soft|gentle|smooth|mellow|dreamy|tender)\b/i, k + ' كلمة ناعمة في ستايل قويّ');
  }
  assert.equal(mixes.size, ALL.length, 'لكلّ ستايل مكساجه');
  for (const id of ['khaleeji', 'trap']) assert.ok(B.STYLES.trap[id]); for (const id of ['drill', 'khaleeji', 'hard']) assert.ok(B.STYLES.drill[id]);
  assert.match(B.STYLES.trap.khaleeji.tag, /^Khaleeji trap \(Gulf Arabian trap\)/); assert.match(B.STYLES.drill.hard.tag, /^hardcore Khaleeji drill/); assert.equal(B.STYLES.drill.drill.tag, 'UK drill'); assert.equal(B.STYLES.dj.house.tag, 'tech house');
});

test('٣ الافتراضيّ حين لا يُختار ستايل: كلمات خليجيّة ← تراب ودريل خليجيّان (والقويّ هاردكور)، وغيرها يبقى على الأصل', () => {
  const t = (o) => line1(make(Object.assign({ style: '' }, o)));
  assert.match(t({ type: 'trap' }), /Khaleeji trap/); assert.match(t({ type: 'trap', mood: 'happy' }), /Khaleeji trap/);
  assert.match(t({ type: 'drill', mood: 'strong' }), /hardcore Khaleeji drill/); assert.match(t({ type: 'drill', mood: 'happy' }), /-second Khaleeji drill/); assert.match(t({ type: 'drill', mood: 'sad' }), /-second Khaleeji drill/);
  assert.match(t({ type: 'trap', sections: ENG }), /dark Atlanta trap/); assert.match(t({ type: 'drill', sections: ENG }), /UK drill/); assert.doesNotMatch(t({ type: 'trap', sections: ENG }) + t({ type: 'drill', sections: ENG }), /Khaleeji/);
  assert.match(t({ type: 'rap', mood: 'happy' }), /Khaleeji \(Gulf Arabian\) hip-hop/); assert.match(t({ type: 'rap', mood: 'strong' }), /hard-hitting anthemic hip-hop/); assert.match(t({ type: 'rap', mood: 'happy', sections: ENG }), /hard-hitting anthemic hip-hop/);
  assert.match(t({ type: 'dj', mood: 'strong' }), /Khaleeji house/); assert.match(t({ type: 'dj', mood: 'strong', sections: ENG }), /big room festival EDM/); assert.match(t({ type: 'dj', mood: 'happy', sections: ENG }), /tech house/);
  /* اختياره يغلب الافتراضيّ، وقصيدة مصريّة واضحة لا تُلبَس لونًا خليجيًّا ولا نطقًا خليجيًّا */
  assert.match(t({ type: 'drill', style: 'drill' }), /UK drill/); assert.match(t({ type: 'trap', style: 'trap' }), /dark Atlanta trap/);
  const eg = make({ type: 'trap', style: '', sections: [{ tag: 'Verse', lines: ['انا عايز اقولك كلمة دلوقتي يا صاحبي', 'ازاي الدنيا بتلف كده علينا كل يوم'] }] });
  assert.match(line1(eg), /dark Atlanta trap/); assert.doesNotMatch(head(eg), AR); assert.match(eg, /; in Arabic, in the dialect the lyrics are written in\./);
  /* الذكاء يُخيَّر من القوائم نفسها، والستايلات الجديدة فيها */
  for (const type of Object.keys(B.STYLES)) { const ask = B.ASK(type); for (const id of Object.keys(B.STYLES[type])) assert.match(B.HINTS[type], new RegExp('(?:^|; )' + id + '(?: =|;|$)'), type + '/' + id); assert.ok(ask.indexOf(B.HINTS[type]) !== -1, type); }
  assert.deepEqual(B.brief({ style: 'hard' }, 'drill'), { style: 'hard' }); assert.deepEqual(B.brief({ style: 'khaleeji' }, 'trap'), { style: 'khaleeji' }); assert.deepEqual(B.brief({ style: 'hard' }, 'trap'), {}, 'ستايل من قائمة نوع آخر لا يمرّ');
  for (const type of Object.keys(B.STYLES)) for (const g of [true, false]) for (const m of Object.keys(S.MOODS).concat('')) assert.ok(B.STYLES[type][B.auto(type, m, g)], [type, g, m].join());
});

test('٤ آلات المستخدم تحلّ محلّ لحن الستايل وتُسمّى في السطر الأوّل؛ والإيقاعيّة تُضاف ولا تمحو اللحن', () => {
  for (const [type, style] of ALL) {
    const st = B.STYLES[type][style], k = type + '/' + style, p = make({ type, style, with: ['piano'] });
    assert.match(line1(p), /, featuring a piano\.$/, k); assert.ok(p.indexOf(st.lead) === -1, k + ' لحن الستايل باقٍ'); assert.match(p, /The lead melody is played by a piano: /, k);
    assert.ok(p.indexOf(st.drums) !== -1 && p.indexOf(st.bass) !== -1, k + ' الطبول والباس كما هما');
    assert.ok(make({ type, style }).indexOf(st.lead) !== -1, k);
    const two = make({ type, style, with: ['piano', 'violin'], oud: 1 }); assert.match(line1(two), /, featuring a piano, a violin and a plucked oud\.$/, k); assert.match(two, /The lead melody is played by a piano, a violin and a plucked oud: /, k);
    const perc = make({ type, style, with: ['claps'] }); assert.ok(perc.indexOf(st.lead) !== -1, k); assert.match(line1(perc), /, featuring Khaleeji group handclaps\.$/, k);
  }
  /* عود فقط: الدي جي يبقى دي جي وعوده لحنه؛ وكورال لا يدخل عزفًا بلا غناء */
  assert.match(line1(make({ type: 'dj', style: 'techno', oud: 2 })), /melodic techno song .*featuring a plucked oud\.$/);
  assert.doesNotMatch(make({ type: 'rap', style: 'hard', voice: 'none', with: ['choir', 'piano'] }), /choir/i);
});

test('٥ «باس أثقل» جملة مكان جملة، و«أسرع/أبطأ» تحرّك السرعة ١٠٪ فأكثر وتُقال', () => {
  for (const [type, style] of ALL) {
    const st = B.STYLES[type][style], k = type + '/' + style, a = make({ type, style }), b = make({ type, style, bass: 1 });
    assert.ok(a.indexOf(st.bass + '.') !== -1, k); assert.ok(b.indexOf(st.bass + '.') === -1, k + ' جملة الباس الأصليّة باقية');
    assert.match(b, /The bass is far heavier than usual for this style: .+ that shakes a car(?:, and the sub-bass dominates the whole mix)?\./, k); assert.doesNotMatch(a, /far heavier/, k);
    assert.equal(head(b).split('dominates').length - 1, 1, k + ' «يطغى الباس» مرّة واحدة: في جملة الباس أو في المكس، لا فيهما'); // v-song-sheet
    const fast = make({ type, style, tempo: 1 }), slow = make({ type, style, tempo: -1 });
    assert.ok(bpmOf(fast) >= st.bpm * 1.1 && bpmOf(fast) <= st.bpm * 1.15, k + ' ' + bpmOf(fast)); assert.ok(bpmOf(slow) <= st.bpm * 0.9 && bpmOf(slow) >= st.bpm * 0.85, k + ' ' + bpmOf(slow)); assert.equal(bpmOf(a), st.bpm, k);
    assert.match(line1(fast), / BPM, faster than usual for this style/, k); assert.match(line1(slow), / BPM, slower than usual for this style/, k); assert.doesNotMatch(line1(a), /than usual/, k);
    assert.equal(/half-time feel/.test(line1(a)), st.half, k);
  }
});

test('٦ الانطلاقة: بناء ← مازورة شبه صمت ← انطلاقة بتوقيتاتها؛ وفي الدي جي لا لازمة مغنّاة بين البناء والانطلاقة', () => {
  const DJ = [{ tag: 'Verse', lines: ['الليلة ليلتنا والكل حاضر', 'نور وطبول', 'والساحة تهز', 'يلا يا ربع'] }, { tag: 'Chorus', lines: ['هزّ الساحة هزّها', 'هزّ الساحة هزّها', 'الليل لنا والفرحة معنا', 'هزّ الساحة يا وطن'] }, { tag: 'Verse', lines: ['من دبي للعين الصوت واصل', 'صفقة وهيه', 'والأرض ترج', 'ارفعوا ارفعوا'] }, { tag: 'Chorus', lines: ['هزّ الساحة هزّها', 'هزّ الساحة هزّها', 'الليل لنا والفرحة معنا', 'هزّ الساحة يا وطن'] }, { tag: 'Chorus', lines: ['هزّ الساحة هزّها', 'هزّ الساحة هزّها', 'الليل لنا والفرحة معنا', 'هزّ الساحة يا وطن'] }];
  for (const style of Object.keys(B.STYLES.dj)) for (const drop of [0, 1]) for (const voice of ['male', 'none']) {
    const k = ['dj', style, drop, voice].join(), r = rows(make({ type: 'dj', style, drop, voice, sections: DJ })), names = r.map((x) => x.name), drops = names.filter((x) => x === 'Drop').length;
    assert.equal(drops, 2, k);
    names.forEach((x, i) => { if (x === 'Drop') assert.deepEqual([names[i - 2], names[i - 1]], ['Build', 'Silence'], k); if (x === 'Build') assert.deepEqual([names[i + 1], names[i + 2]], ['Silence', 'Drop'], k); });
    r.forEach((x) => { if (x.name === 'Silence') { assert.match(x.text, /near silence/, k); assert.ok(x.end - x.at <= 4, k); } if (x.name === 'Drop') { assert.match(x.text, /loudest moment/, k); if (voice !== 'none') assert.match(x.text, style === 'voices' ? /wordless shouts only/ : /no vocals/, k); } });
    assert.match(r.filter((x) => x.name === 'Drop')[1].text, /^the final drop, bigger than the first/, k);
  }
  /* الطلب الصريح يطيل البناء ويكبّر الانطلاقة الأخيرة */
  const plain = B.plan({ type: 'dj', style: 'club', sections: DJ }, 155), big = B.plan({ type: 'dj', style: 'club', sections: DJ, drop: 1 }, 155), len = (p, n) => p.parts.filter((x) => x.name === n).map((x) => x.bars);
  assert.ok(len(big, 'Build')[0] > len(plain, 'Build')[0]); assert.ok(len(big, 'Drop')[1] > len(plain, 'Drop')[1]); assert.match(make({ type: 'dj', style: 'club', sections: DJ, drop: 1 }), /enormous and explosive/);
  /* الراب: بلا طلب لا بناء ولا صمت؛ وبطلبه بناء وصمت ثمّ اللازمة هي الانطلاقة */
  for (const type of ['rap', 'trap', 'drill']) for (const style of Object.keys(B.STYLES[type])) {
    const k = type + '/' + style, off = rows(make({ type, style })).map((x) => x.name), on = rows(make({ type, style, drop: 1 }));
    assert.ok(off.indexOf('Build') === -1 && off.indexOf('Silence') === -1 && off.indexOf('Drop') === -1, k);
    const i = on.findIndex((x) => x.name === 'Build'); assert.ok(i > 0, k); assert.equal(on[i + 1].name, 'Silence', k); assert.equal(on[i + 2].name, 'Chorus', k);
    if (style !== 'soft') assert.match(on[i + 2].text, /^THE DROP: /, k);
  }
});

test('٧ هارد تكنو بلا تصفيق ولا كلمة خليجيّة؛ والتراب والدريل وصفان مختلفان (أقلّ من ٦٠٪ كلمات مشتركة)', () => {
  for (const o of [{ sections: ENG }, { sections: ENG, voice: 'none' }, { sections: GULF }, { sections: GULF, bass: 1, drop: 1 }]) {
    const h = head(make(Object.assign({ type: 'dj', style: 'hard' }, o))).split('\n').filter((l) => !/^Vocals: /.test(l) && !AR.test(l)).join('\n');
    assert.match(h, /^Create a \d+-second hard techno /); assert.doesNotMatch(h, /clap/i); assert.doesNotMatch(h, GULFY);
  }
  for (const sections of [GULF, ENG]) for (const [a, b] of [[['trap', ''], ['drill', '']], [['trap', 'trap'], ['drill', 'drill']], [['trap', 'khaleeji'], ['drill', 'khaleeji']], [['trap', 'khaleeji'], ['drill', 'hard']]]) {
    const j = jac(head(make({ type: a[0], style: a[1], sections })), head(make({ type: b[0], style: b[1], sections })));
    assert.ok(j < 0.6, a.join('/') + ' ~ ' + b.join('/') + ' = ' + j.toFixed(2));
  }
  /* ولا ستايلان من نوعين مختلفين نسخة واحدة */
  const H = ALL.map(([type, style]) => [type, style, head(make({ type, style }))]);
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) if (H[i][0] !== H[j][0]) { const v = jac(H[i][2], H[j][2]); assert.ok(v < 0.75, H[i].slice(0, 2).join('/') + ' ~ ' + H[j].slice(0, 2).join('/') + ' = ' + v.toFixed(2)); }
});

test('٨ الخريطة من الكلمات: مقطع ١٦ سطرًا × ٨ كلمات يملأ ٧٠٪ فأكثر من وقته، والغناء يبدأ قبل ٠:١٠، وما لا غناء فيه قصير', () => {
  const line = 'كلمة كلمة كلمة كلمة كلمة كلمة كلمة كلمة', v16 = { tag: 'Verse', lines: Array.from({ length: 16 }, () => line) };
  for (const [type, style] of [['trap', 'trap'], ['trap', 'khaleeji'], ['drill', 'drill'], ['drill', 'khaleeji'], ['drill', 'hard']]) {
    const p = B.plan({ type, style, sections: [v16] }, 155), v = p.parts.find((x) => x.name === 'Verse 1'), fill = 16 * 8 * B.RATE.rap / (v.end - v.at);
    assert.ok(fill >= 0.7 && fill <= 1.05, type + '/' + style + ' ' + fill.toFixed(2));
  }
  for (const [type, style] of ALL.filter((x) => x[0] !== 'dj')) {
    const k = type + '/' + style, p = B.plan({ type, style, sections: GULF, gulf: true }, 155), first = p.parts.find((x) => x.sung && x.name !== 'Intro');
    assert.ok(first.at <= 10, k + ' يبدأ الغناء عند ' + first.at); assert.ok(p.secs >= 90 && p.secs <= 155, k + ' ' + p.secs);
    const idle = p.parts.filter((x) => !x.sung || x.name === 'Intro' || x.name === 'Outro').reduce((n, x) => n + x.end - x.at, 0); assert.ok(idle <= 0.16 * p.secs, k + ' بلا غناء ' + idle + ' من ' + p.secs);
  }
  /* لا هاوية عند سرعة: السرعة تعزف الموازير نفسها أسرع، فلا يتبدّل عدد موازير المقطع ولا تطول الأغنية حين تُطلب أسرع */
  const seen = { all: 0, cap: 0 };
  for (const [type, style] of ALL) {
    const k = type + '/' + style, at = (tempo, max) => B.plan({ type, style, tempo, sections: [{ tag: 'Verse', lines: GV1 }, { tag: 'Chorus', lines: GH }, { tag: 'Verse', lines: GV2 }, { tag: 'Chorus', lines: GH }] }, max || 1e6), bars = (p) => p.parts.find((x) => x.name === 'Verse 1').bars;
    const slow = at(-1), mid = at(0), fast = at(1), sum = (p) => p.parts.reduce((n, x) => n + x.bars, 0); assert.equal(bars(slow), bars(mid), k); assert.equal(bars(fast), bars(mid), k);
    /* بلا سقف: الترتيب واحد بالموازير، والأسرع أقصر. وبالسقف: لا يتجاوزه أحد، وأغلبها لا يحتاج ضغطًا */
    assert.equal(sum(slow), sum(mid), k); assert.equal(sum(fast), sum(mid), k); assert.ok(fast.secs < mid.secs && mid.secs < slow.secs, k + ' ' + [fast.secs, mid.secs, slow.secs]);
    for (const t of [-1, 0, 1]) { const c = at(t, CAP); assert.ok(c.secs <= CAP, k); seen.all++; if (c.tight) seen.cap++; }
  }
  assert.ok(seen.cap <= seen.all / 10, 'المضغوط قليل: ' + seen.cap + ' من ' + seen.all);
  /* عدد الموازير لا ينقص بزيادة الكلمات عند أيّ سرعة، ولا يُحشر سطر فوق ما يسعه إلّا هامشًا صغيرًا */
  for (const [type, style] of ALL.filter((x) => x[0] !== 'dj')) {
    const bpm = B.STYLES[type][style].bpm; let prev = 0;
    for (let w = 1; w <= 16; w++) {
      const v = B.plan({ type, style, sections: [{ tag: 'Verse', lines: Array.from({ length: 12 }, () => Array.from({ length: w }, () => 'كلمة').join(' ')) }] }, 1e6).parts.find((x) => x.name === 'Verse 1'), per = v.bars / 12;
      assert.ok(per >= prev, style + ' ' + w); prev = per; assert.ok(per * 240 / bpm >= w * B.RATE.rap * 0.8, style + ' كلمات ' + w + ' موازير ' + per);
    }
  }
});

test('٩ لازمة الراب القصيرة تؤدّى مرّتين: تُقال في الخريطة ويتضاعف وقتها وتُكتب في الورقة مرّتين (v-song-sheet)؛ والطويل يُضغط تحت السقف', () => {
  const p = make({ type: 'trap' }), r = rows(p), ch = r.filter((x) => x.name === 'Chorus'); assert.equal(ch.length, 3);
  ch.forEach((x) => assert.match(x.text, /; both passes of the hook are written out below$/));
  const pl = B.plan({ type: 'trap', sections: GULF, gulf: true }, 155), once = B.plan({ type: 'trap', sections: GULF.map((s) => (s.tag === 'Chorus' ? { tag: 'Chorus', lines: s.lines.concat(s.lines.slice(0, 1)) } : s)), gulf: true }, 155);
  const one = once.parts.find((x) => x.name === 'Chorus').bars - 2; // السطر الخامس المضاف (٧ كلمات) مازورتان
  assert.ok(pl.parts.filter((x) => x.name === 'Chorus').every((x) => x.twice && x.bars === 2 * one), 'وقت اللازمة مضاعف'); assert.ok(once.parts.filter((x) => x.name === 'Chorus').every((x) => !x.twice), 'خمسة أسطر لا تُضاعف');
  assert.equal(p.split(GH[0]).length - 1, 6, 'كلمات اللازمة مرّتان لكلّ لازمة تُؤدّى مرّتين');
  assert.doesNotMatch(make({ type: 'dj', style: 'club' }), /performed twice|both passes/);
  /* كلمات كثيرة (شكل الأغنيات المرجعيّة): يسقط التكرار ثمّ تُضغط الأوقات، ولا يتجاوز السقف، وتبقى الخريطة متّصلة */
  const big = [{ tag: 'Verse', lines: GV1.concat(GV2) }, { tag: 'Chorus', lines: GH }, { tag: 'Verse', lines: GV2.concat(GV1) }, { tag: 'Chorus', lines: GH }, { tag: 'Bridge', lines: GV1.slice(0, 4) }, { tag: 'Chorus', lines: GH }];
  for (const [type, style] of ALL) {
    const k = type + '/' + style, q = make({ type, style, sections: big }), rr = rows(q); assert.ok(secsOf(q) <= CAP, k); assert.equal(rr[rr.length - 1].end, secsOf(q), k); rr.forEach((x, i) => { if (i) assert.equal(x.at, rr[i - 1].end, k); });
    assert.equal(/The lyrics are dense: keep the flow continuous/.test(q), B.plan({ type, style, sections: big, gulf: true }, CAP).tight, k);
    assert.equal(q.split(GH[0]).length - 1, 3 + rr.filter((x) => /performed twice|both passes/.test(x.text)).length, k + ' الورقة تتبع الخريطة: تكرار سقط من الخريطة لا يبقى في الورقة');
  }
  /* كلمات قليلة: لا تقصر عن ٤٠ث ولا تُحشى عزفًا */
  for (const [type, style] of ALL) for (const tempo of [-1, 0, 1]) { const q = B.plan({ type, style, tempo, sections: [{ tag: 'Verse', lines: GH }] }, 155); assert.ok(q.secs >= 40 && q.secs <= 75, [type, style, tempo, q.secs].join()); }
});

test('١٠ كلّ وسم يُفهم بأيّ حالة حروف، ولا شيء يطبع undefined؛ وما بين القوسين ترديد خلفيّ يُقال حين يوجد', () => {
  const odd = ['VERSE', 'hook', 'Pre-Chorus', 'DROP', '', 'verse 2', 'Refrain', 'breakdown', 'OUTRO'].map((tag, i) => ({ tag, lines: ['line number ' + i + ' of the song here'] }));
  assert.deepEqual(B.names(odd), ['Verse 1', 'Chorus', 'Verse 2', 'Chorus', 'Verse 3', 'Verse 4', 'Chorus', 'Bridge', 'Outro']);
  assert.deepEqual(B.names([{ tag: 'intro' }, { tag: 'Outro' }, { tag: 'INTRO' }, { tag: 'outro' }]), ['Intro', 'Verse 1', 'Verse 2', 'Outro'], 'افتتاح في الوسط أو ختام قبل الآخر = مقطع');
  for (const [type, style] of ALL) for (const voice of ['male', 'female', 'group', 'none', undefined, 'x']) {
    const p = make({ type, style, voice, sections: odd }), k = [type, style, voice].join(); assert.doesNotMatch(p, /undefined|NaN|\[object|the full arrangement/, k);
    if (voice !== 'none') p.split('\nLyrics:\n')[1].split('\n').filter((l) => /^\[/.test(l)).forEach((t) => assert.match(t, /^\[(?:Intro|Verse \d+|Chorus|Bridge|Outro)\]$/, k));
  }
  assert.match(make({ type: 'trap' }), /Text in parentheses is backing ad-libs\. /); assert.doesNotMatch(make({ type: 'trap', sections: ENG }), /parentheses/);
  assert.match(make({ type: 'rap' }), /Short wordless ad-lib shouts between lines are welcome, but no new lyric lines\./); assert.match(make({ type: 'rap', style: 'soft' }), /Short wordless ad-libs between lines are welcome/, 'الهادئ بلا صياح'); assert.doesNotMatch(make({ type: 'dj' }), /ad-lib shouts/); assert.match(make({ type: 'dj' }), /No new lyric lines\./);
  /* جملة النطق: تبقى بلهجته، و«بسيط» يُسقط تفاصيل الحروف وحدها، والعُمانيّة بلا جيم معطّشة */
  const say = (o) => head(make(Object.assign({ type: 'drill' }, o))).split('\n').find((l) => SAY.test(l));
  assert.match(say({ dial: 'sa' }), /^الأداء باللهجة السعودية كما يتكلمها أهل السعودية في بيوتهم، والجيم معطشة خليجية، والقاف في الكلام الدارج مثل حرف گ، والثاء والذال والظاء من طرف اللسان\.$/);
  assert.match(say({ dial: 'kw', plain: true }), /^الأداء باللهجة الكويتية كما يتكلمها أهل الكويت في بيوتهم\.$/); assert.doesNotMatch(say({ dial: 'om' }), /الجيم/); assert.match(say({ type: 'dj' }), /^الغناء باللهجة الإماراتية/);
  assert.match(make({ type: 'drill', dial: 'sa' }), /; in Gulf Arabic, Saudi dialect\./);
});

test('١١ عزف بلا غناء: ترتيب كامل ١٢٠–١٥٠ث بلا كلمة من قصيدته، والأصوات البشريّة لا تدخله', () => {
  for (const [type, style] of ALL) for (const sections of [[], [{ tag: 'Verse', lines: GH }], GULF]) for (const o of [{}, { drop: 1 }, { tempo: 1 }, { tempo: -1 }, { bass: 1, with: ['piano'] }]) {
    const k = [type, style, sections.length, JSON.stringify(o)].join(), p = make(Object.assign({ type, style, voice: 'none', sections }, o)), secs = secsOf(p), r = rows(p);
    assert.ok(secs >= 120 && secs <= 150, k + ' ' + secs); assert.equal(r[r.length - 1].end, secs, k); assert.doesNotMatch(p, AR, k);
    assert.doesNotMatch(p, /choir|chant|humming|human voices|ululation|vocal (?:line|ahs)|rapped|sung\b|sparse vocals/i, k);
    assert.match(p, type === 'dj' ? /full-energy dance track\.$/ : /beat for a rapper to record over\.$/, k);
  }
  /* عزف الدي جي: بناء ← صمت ← انطلاقة مرّتين */
  assert.deepEqual(rows(make({ type: 'dj', style: 'festival', voice: 'none', sections: [] })).map((x) => x.name), ['Intro', 'Verse 1', 'Build', 'Silence', 'Drop', 'Bridge', 'Build', 'Silence', 'Drop', 'Outro']);
});
