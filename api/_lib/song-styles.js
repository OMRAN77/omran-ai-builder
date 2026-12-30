'use strict';
/* v-song-strong (المالك بعد التجربة: «والدي جي والأدوات الموسيقيه غير مطابقه … وصلني على مستوى عالي»؛ ومرجعه ثلاث أغنيات تراب ودريل خليجيّ):
   وصف الراب والتراب والدريل والدي جي لمحرّك الموسيقى. يلغي ما في v-song-world من وصف عربيّ للعزف: «تراب» تُقرأ ترابًا، واسم اللون المعتمد
   (UK drill، tech house) لم يكن يصل، و٢١ ستايلًا من ٢٨ كان يُحشى عودًا وقانونًا.
     STYLES  سجلّ إنجليزيّ لكلّ ستايل: اسم اللون المعتمد يفتتح الوصف، ثمّ طبوله وباسه ولحنه وأداؤه ومكساجه — من مخطّطات البحث (DECISIONS).
     brief   ما فُهم من طلب المستخدم (ستايل، سرعة، باس، انطلاقة، آلات) من قوائم ثابتة: لا نصّ حرّ ولا اسم فنّان يصل المحرّك.
     plan    خريطة الأغنية بالثواني من كلماتها: السطر يأخذ من الموازير ما يسع كلامه بلا زيادة، والمازورة = ٢٤٠ ÷ السرعة.
   الهويّة الخليجيّة في الستايلات الخليجيّة وحدها، بأسماء إيقاعاتها (مرواس، طبل، طار، تصفيق جماعيّ). لم يُسمع شيء من هذا بعد: لا مفتاح محرّك هنا. */
const KEYS = { d: 'D minor', f: 'F minor', g: 'G minor', a: 'A minor', c: 'C minor', e: 'E minor', h: 'D Phrygian dominant (Arabic Hijaz scale)', k: 'D Phrygian', F: 'F major' };
/* سرعة، سلّم، نصف السرعة؟، اسم اللون، الطبول، الباس، اللحن (تحلّ محلّه آلات المستخدم)، الأداء (يسقط من «بدون غناء»)، المكساج، الجوّ.
   x: fam عائلة الجوّ (dark · party · smooth) · arr عائلة الترتيب · gulf لون خليجيّ · low الباس حين يُطلب أثقل · sing نصفه غناء فلا يُقال «راب لا غناء»
      mtag/mlead بديلا الاسم واللحن في العزف بلا غناء حين يذكران أصواتًا بشريّة */
const S = (bpm, key, half, tag, drums, bass, lead, vox, mix, mood, x) => Object.assign({ bpm, key, half: !!half, tag, drums, bass, lead, vox, mix, mood, fam: 'dark' }, x);
const STYLES = {
  rap: {
    hard: S(96, 'c', 0, 'hard-hitting anthemic hip-hop',
      'The drums are huge: a heavy kick, a layered cracking snare on beats two and four, sparse hi-hats and tom fills into every hook',
      'The bass is a long, saturated 808 on the root notes, layered with the kick',
      'The melody is a triumphant brass fanfare over dark string stabs',
      'commanding on-beat bars with doubled end rhymes and a gang-shouted hook',
      'massive, punchy, larger-than-life drums and a saturated 808, loud modern master', 'fierce, proud and triumphant'),
    khaleeji: S(102, 'h', 0, 'Khaleeji (Gulf Arabian) hip-hop',
      'The groove is a swaying Khaleeji bounce: interlocking group handclaps, mirwas and tabl hand drums and tar frame drums on top of a punchy hip-hop kick and snare',
      'The bass is a deep tuned 808 with short glides that follows the riff',
      'The melody is one bold oud riff answered by a unison Arabic string section',
      'boastful, playful delivery riding the percussion, with the whole group shouting the hook back',
      'percussion upfront and punchy, deep 808, a wide melody, polished modern master', 'proud, festive and swaggering', { fam: 'party', gulf: 1 }),
    boombap: S(92, 'd', 0, '90s boom bap hip-hop',
      'The drums are swung, dusty and crunchy: a punchy kick, a cracking snare on beats two and four and loose offbeat hi-hats',
      'The bass is a round upright-style bassline that follows the sample',
      'The melody is a chopped soul piano and horn sample loop with vinyl crackle and DJ scratches in the gaps',
      'dense on-beat storytelling flow with multisyllabic rhymes and a simple hook',
      'dusty and gritty with tape saturation and crunchy drums', 'nostalgic, streetwise and head-nodding', { fam: 'smooth' }),
    melodic: S(146, 'a', 1, 'melodic emo rap',
      'The drums are understated: a snare on beat three, a two-step hi-hat and few rolls',
      'The bass is a long gliding 808 that follows the chord roots',
      'The melody is a clean fingerpicked guitar loop in a minor key over airy pads',
      'emotional sing-rap delivery with smooth pitch correction and stacked harmonies on the hook, the voice upfront, not a pop ballad',
      'wide, reverb-washed and glossy, with a round 808', 'vulnerable, moody and heartfelt', { arr: 'trap', fam: 'smooth', sing: 1 }),
    westcoast: S(94, 'e', 0, '90s West Coast G-funk',
      'The drums are a laid-back funk groove: a simple kick, a crisp clap and snare on beats two and four, open hi-hats and a loose tambourine',
      'The bass is a deep, squelching Moog-style synth bass playing a funk line',
      'The melody is a high whining portamento synth lead over electric piano chords and wah guitar',
      'relaxed, confident drawl slightly behind the beat with a smooth sung group hook',
      'smooth and bass-heavy with a wide analog feel', 'sunny, laid-back and confident', { fam: 'smooth' }),
    afro: S(104, 'a', 0, 'afrobeats rap',
      'The drums are syncopated and swung: a sixteenth-note shaker, rimshots on a three-two clave, congas and a punchy kick',
      'The bass is a bouncing log drum that hits in the gaps the kick leaves',
      'The melody is a bright highlife-style guitar lick with marimba plucks',
      'melodic sing-rap sitting just behind the beat with a call-and-response hook',
      'bouncy, deep low end, crisp percussion, wide', 'sunny, bouncy and danceable', { fam: 'party', sing: 1 }),
    jersey: S(138, 'f', 0, 'Jersey club rap',
      'The drums are a bouncing five-kick Jersey club pattern, not four-on-the-floor, with crisp claps and a bed-squeak sample',
      'The bass is a heavy 808-style sub that hits with every kick',
      'The melody is chopped sample stabs and short bright synth stabs',
      'short punchy phrases locked to the kick bounce, staccato ad-libs and a quick repeated hook',
      'punchy kick, tight, bouncy, club-ready and loud', 'playful, hyper and bouncy', { fam: 'party' }),
    phonk: S(130, 'k', 0, 'drift phonk',
      'The drums are relentless: a driving kick, a hard clap on the backbeat and fast hi-hats',
      'The bass is a long 808 driven into heavy distortion and clipping',
      'The lead melody is a pitched, distorted 808 cowbell playing one menacing riff',
      'low, dark, monotone delivery with a lo-fi texture and a repeated hook doubled an octave down',
      'saturated, clipped, distorted, lo-fi and loud', 'dark, aggressive and night-driving', { low: 'a huge 808 clipped and distorted to the limit' }),
    rage: S(156, 'f', 1, 'rage trap',
      'The drums are a hard clap on beat three, fast straight hi-hats and open-hat pushes',
      'The bass is a pounding distorted 808 with heavy glides, treated like a lead',
      'The melody is a bright detuned supersaw riff looping like a siren',
      'high-energy shouted delivery in very short lines with an ad-lib after almost every line and a one-line shouted hook',
      'loud, aggressive and saturated with a clipped master and wide leads', 'explosive, hyper and wild', { arr: 'trap' }),
    soft: S(82, 'd', 0, 'drumless cinematic hip-hop',
      'There is no drum kit: the pulse comes from the loop alone',
      'The bass is a soft upright bass following the loop',
      'The melody is one repeating soul sample loop of lush strings and piano with vinyl crackle',
      'calm, close-miked conversational delivery with dense internal rhymes, deliberate pauses and a half-whispered refrain, the voice upfront',
      'dusty, warm, intimate and dry', 'intimate, reflective and commanding', { fam: 'smooth', arr: 'soft', low: 'a deep, heavy sub under the upright bass' }),
  },
  trap: {
    trap: S(140, 'k', 1, 'dark Atlanta trap',
      'The drums are a hard clap on beat three, a syncopated punchy kick and crisp hi-hats that break into fast triplet rolls',
      'The bass is a deep, long 808 tuned to the key, sliding at the end of phrases',
      'The melody is one dark bell and piano loop',
      'confident close-up delivery in triplet bursts with doubled end words and a shouted hook',
      'hard-hitting 808, crisp hats, punchy drums, loud modern master', 'dark, cold and menacing', { arr: 'trap' }),
    khaleeji: S(140, 'h', 1, 'Khaleeji trap (Gulf Arabian trap)',
      'The drums are a trap grid, a hard clap on beat three and rolling hi-hats with triplet rolls, layered with Khaleeji group handclaps and mirwas and tabl hand-drum fills between the snares',
      'The bass is a deep, long 808 sub tuned to the key with short glides',
      'The melody is one oud riff doubled by a unison Arabic string section',
      'boastful, dense on-beat delivery with triplet bursts, doubled end words and a hook the whole group shouts',
      'the 808 sub-bass is the loudest element under the voice, punchy drums, percussion upfront, loud modern master', 'dark, proud and swaggering', { arr: 'trap', gulf: 1 }),
  },
  drill: {
    drill: S(142, 'c', 1, 'UK drill',
      'The drums lurch: skipping hi-hats in a three-three-two grouping with triplet rolls, a snare on beat three and a second snare displaced to beat four of the next bar, and syncopated kicks',
      'The bass is a sliding 808 that glides between notes and carries the melody',
      'The melody is a minimal piano figure under an ominous minor string motif',
      'cold, staccato, skippy delivery just behind the beat with sparse menacing ad-libs',
      'dark and cold with a heavy sub, crisp hats and a wide, distant melody', 'menacing, cold and tense', { arr: 'drill', low: 'a huge sliding 808' }),
    khaleeji: S(142, 'k', 1, 'Khaleeji drill (Gulf Arabian drill)',
      'The drums lurch: skipping three-three-two hi-hats with triplet rolls, a snare on beat three and a displaced snare on beat four of the next bar, with tar frame-drum hits and group handclaps on the accents',
      'The bass is a sliding 808 that glides between notes',
      'The melody is a dark Arabic string motif answered by a low oud phrase',
      'cold, clipped, confident delivery just behind the beat, with a hook the group shouts back',
      'dark and heavy: the sliding 808 sub-bass dominates under the voice, with crisp hats', 'menacing, cold and proud', { arr: 'drill', gulf: 1, low: 'a huge sliding 808' }),
    hard: S(144, 'k', 1, 'hardcore Khaleeji drill (Gulf Arabian drill)',
      'The drums hit hard and lurch: skipping three-three-two hi-hats, a cracking snare on beat three and a displaced snare on beat four of the next bar, with pounding tar frame drums and mirwas rolls',
      'The bass is a distorted, sliding 808 that growls between notes',
      'The melody is one tense, low Arabic string stab riff with an oud tremolo',
      'aggressive, shouted delivery with gang ad-libs shouted after the lines and a gang-shouted hook',
      'raw, saturated and loud: the distorted 808 sub-bass dominates and the drums punch through', 'aggressive, relentless and fearless', { arr: 'drill', gulf: 1, low: 'a huge distorted, sliding 808' }),
  },
  dj: {
    club: S(124, 'f', 0, 'Khaleeji house (Gulf Arabian club remix)',
      'A punchy four-on-the-floor kick drives it, with low tabl and big tar frame drums in a swaying three-three-two Gulf pattern, fast mirwas fills and group handclaps on beats two and four',
      'The bass is a tight sub that follows the low drum strokes and pumps against the kick',
      'The lead is an oud riff doubled by a bright synth and answered by unison string stabs',
      'sparse: one shouted group hook and one-shot crowd shouts used like percussion',
      'heavy sub bass, punchy tight kick, sidechain pumping, wide crisp claps, loud club-ready master', 'festive, proud and hypnotic', { fam: 'party', gulf: 1 }),
    wedding: S(112, 'F', 0, 'Khaleeji (Gulf Arabian) wedding dance',
      'Big tar frame drums and shoulder-hung tabl play a swaying three-three-two Khaleeji dance rhythm with mirwas fills and dense group handclaps, over a solid modern kick',
      'A deep sub bass doubles the low drum strokes on simple root notes',
      'The lead is singing violins and a lively Arabic keyboard melody that answer each other',
      'the lead is answered by a cheerful wedding crowd in call and response, with festive ululations as accents',
      'booming wide drums, a bright melody on top, a big festive hall sound, loud master', 'joyful, festive and celebratory', { fam: 'party', arr: 'folk', gulf: 1 }),
    shaabi: S(136, 'd', 0, 'Emirati shaabi party (Gulf Arabian bandari style)',
      'It is in 6/8 time with a galloping triplet groove: a low drum on the two main beats, sharp high slaps filling the triplets, group handclaps and a non-stop tambourine, relentless from the first bar',
      'A bouncing synth bass doubles the low drum with pickup notes into each beat',
      'The lead is a gritty Arabic arranger keyboard with fast trills and pitch bends, trading riffs with a Gulf bagpipe (habban)',
      'the lead throws short lines and the group shouts them back',
      'a loud bright lead, cracking high drum, booming low drum, live wedding-hall energy', 'wild, festive and non-stop', { fam: 'party', arr: 'folk', gulf: 1 }),
    sheila: S(100, 'd', 0, 'Khaleeji (Gulf Arabian) sheila remix',
      'Thunderous tar frame drums and layered group handclaps march in a heavy Gulf rhythm, with a hard 808 kick doubling the low strokes and a hard clap on the high strokes',
      'The bass is long 808 sub notes and slides that follow the low drum',
      'There are almost no melody instruments: only a low drone and a dark rebab phrase between the lines',
      'the poem is chanted proudly at its natural pace, doubled in unison and loud upfront, and a group answers the last words of each line',
      'massive 808 sub, hard punchy kick, loud dry claps, car-system loud', 'proud, heavy and marching', { arr: 'folk', gulf: 1 }),
    malaya: S(130, 'd', 0, "Khaleeji (Gulf Arabian) m'alayah dance remix",
      'A heavy low hand drum on the main beats, a small high drum cracking syncopated answers and dense group handclaps interlock with an East African lilt, over a punchy electronic kick',
      'A round, repeating sub-bass ostinato doubles the low drum',
      'The lead is a reedy Arabic keyboard repeating one addictive riff',
      'each lead line is answered by the group in short repeated phrases, with shouts',
      'booming low drum, sharp high drum, loud claps, raw live energy with a heavy modern low end', 'hypnotic, festive and rising', { fam: 'party', arr: 'folk', gulf: 1 }),
    liwa: S(116, 'd', 0, 'Khaleeji (Gulf Arabian) liwa remix',
      'Interlocking 6/8 hand drums drive it: a huge standing low drum, rolling mid drums, a small high drum and a struck tin-can timekeeper, with a circle of handclaps over a deep modern kick',
      'A deep sub doubles the low drum',
      'The only lead is a piercing double-reed surnai (mizmar) riding over the drums',
      'the lead calls and a big circle answers and claps',
      'thunderous hand drums, a piercing lead on top, a wide circle of claps, deep sub', 'ecstatic, communal and steadily climbing', { fam: 'party', arr: 'folk', gulf: 1 }),
    khobaiti: S(120, 'd', 0, 'Hejazi khobaiti dance remix (Arabian Peninsula folk rhythm)',
      'Frame drums of different sizes and group handclaps interlock in a bouncing three-against-two polyrhythm, big frames on the low strokes, with only a light electronic kick underneath',
      'A thick 808 sub doubles the low frame drum',
      'The lead is a bright plucked simsimiyya lyre riff',
      'relaxed and tuneful, with a group refrain in short repeated lines',
      'a wide frame-drum ensemble, tight claps, heavy low end under the low strokes', 'bouncing, bright and celebratory', { fam: 'party', arr: 'folk', gulf: 1 }),
    afro: S(122, 'a', 0, 'afro house',
      'A deep four-on-the-floor kick with congas, shakers and a talking drum in interlocking syncopated layers and an offbeat open hi-hat',
      'The bass is a deep, round plucked bass that answers each kick',
      'The melody is one repeating kalimba and flute motif over atmospheric minor pads',
      'sparse: one soulful hook phrase repeated, with group answers',
      'deep sub, punchy round kick, wide organic percussion, spacious reverb', 'deep, hypnotic and elegant', { fam: 'smooth' }),
    techno: S(126, 'a', 0, 'melodic techno',
      'A solid four-on-the-floor kick, an offbeat open hi-hat, sixteenth-note closed hats and a clap on two and four with a long reverb tail',
      'The bass is a rolling sixteenth-note line sidechained hard to the kick',
      'The melody is one hypnotic minor arpeggio soaked in delay and a big detuned analog lead that opens slowly with a filter',
      'sparse, intimate and reverberant, almost a texture',
      'deep driving low end, pumping sidechain, huge wide reverb space, powerful kick', 'dark, cinematic and hypnotic'),
    house: S(128, 'g', 0, 'tech house',
      'A tight, dry four-on-the-floor kick, a snappy clap on two and four, shuffled sixteenth hi-hats and rimshots that swing',
      'The hook is the bass: a growling two-note rolling bassline whose rhythm leads the track',
      'There is very little melody: one synth stab and filter sweeps, no chords',
      'rhythmic phrases used like percussion and one tiny repeated hook that the bass answers',
      'punchy tight kick, fat rolling low end, crisp dry hats, loud', 'gritty, groovy and relentless', { low: 'a massive growling sub bassline' }),
    festival: S(128, 'f', 0, 'big room festival EDM',
      'An enormous kick on every beat, claps on two and four and a long snare roll in every build',
      "In the drop the kick's long tuned tail is the bass",
      'The breakdown has a huge anthemic supersaw chord melody; the drop is minimal, only the giant kick and one reverb-heavy lead stab riff',
      'an anthemic singalong hook a whole stadium can shout, the verses almost alone over the chords',
      'massive kick, huge reverb, wide leads, festival-loud master', 'euphoric, anthemic and explosive', { fam: 'party', low: 'a massive kick with a huge tuned sub tail' }),
    hard: S(150, 'k', 0, 'hard techno',
      'A distorted, pounding kick on every beat with a rumbling low tail, an offbeat open hi-hat, a sharp snare on two and four and a ride cymbal in the peaks',
      'The distorted kick and its rumble are the bass',
      'The lead is a screeching rave stab riff with an acid squelch',
      'one distorted, commanding shouted phrase, clipped and repeated',
      'distorted, saturated and overdriven, mono sub rumble, harsh bright hats, brutally loud', 'relentless, industrial and aggressive', { low: 'a huge distorted kick rumble' }),
    amapiano: S(112, 'a', 0, 'amapiano',
      'A constant sixteenth-note shaker with shifting accents, an offbeat open hi-hat, a soft kick and syncopated rimshots',
      'The log drum is the bassline and the star: tuned, percussive hits in the gaps against the kick, with a sub under it',
      'The melody is jazzy electric piano chords with an airy flute motif',
      'sparse, relaxed call-and-response phrases and crowd calls',
      'deep booming log drum, crisp shakers, warm chords, roomy and unhurried', 'laid-back, bouncy and warm', { fam: 'smooth', low: 'a huge booming log drum with a deep sub under it' }),
    reggaeton: S(95, 'a', 0, 'reggaeton',
      'A dembow drum pattern: the kick on every beat and a hard dry snare filling the three-three-two around it, with shakers and timbale fills',
      'The bass is a deep, sustained, saturated 808 sub on the root notes',
      'The melody is a dark minor motif on a plucked synth and a muted nylon guitar',
      'melodic, rhythmic delivery and a catchy hook made for dancing',
      'hard dry snare, thumping kick, deep 808 sub, loud and bass-heavy for cars', 'heavy, swaying and sensual', { fam: 'party' }),
    phonk: S(130, 'k', 0, 'phonk house',
      'A heavy four-on-the-floor house kick with a hard clap and fast hi-hats',
      'The bass is a distorted, clipped 808 sliding between notes, loud in the mix',
      'The lead melody is a blown-out 808 cowbell playing one menacing riff',
      'low, cold phrases and pitched-down shouts used as stabs',
      'clipped and saturated, gritty and lo-fi with a huge distorted low end, very loud', 'dark, menacing and driving', { low: 'a huge 808 clipped and distorted to the limit' }),
    voices: S(110, 'd', 0, 'voices-and-hand-percussion-only Khaleeji (Gulf Arabian) party chant',
      'Large tar frame drums play the low strokes of a swaying three-three-two Gulf rhythm, with a small high drum for fills, tight layered group handclaps and foot stomps on the main beats',
      'There is no bass instrument: the low frame drums and stomps carry the low end, recorded big and close',
      'There are no melodic instruments at all: the only sounds are voices, handclaps, foot stomps and hand drums',
      'the leader calls a short line and a large group answers in unison, with deep humming underneath and joyful shouts',
      'big, dry and close-miked, a wide crowd of claps, a deep thudding low drum, loud', 'joyful, communal and stomping',
      { fam: 'party', arr: 'voices', gulf: 1, low: 'huge, booming low frame drums and foot stomps', mtag: 'Khaleeji (Gulf Arabian) hand-percussion party groove', mlead: 'There are no melodic instruments at all: the only sounds are handclaps, foot stomps and hand drums' }),
  },
};
/* الجوّ يوافق الستايل: المختار الذي يعاكسه يصير لمسة فوق جوّ الستايل أو يسقط («فرح» على دريل = نبرة انتصار، لا joyful) */
const NUANCE = {
  dark: { happy: 'with a celebratory, victorious edge', calm: 'delivered cold and controlled', sad: 'with pain and bitterness underneath', love: 'with fierce loyalty underneath' },
  party: { strong: 'at full, loud energy', calm: 'easy and swaying, never frantic', sad: 'with a bittersweet, nostalgic undertone', love: 'with warm affection' },
  smooth: { happy: 'with a bright, smiling lift', strong: 'with confident drive', sad: 'with a melancholic ache', love: 'with tender warmth' },
};
const mood = (st, m) => st.mood + ((NUANCE[st.fam] || {})[m] ? ', ' + NUANCE[st.fam][m] : '');
/* ما يقرؤه الذكاء ليختار: كلمات الناس لا مصطلحات المهندسين */
const HINTS = {
  rap: 'hard = strong, proud, challenge, diss, team, gym; khaleeji = Gulf party, drums and claps, wedding, national day; boombap = old school, nineties, storytelling, calm; melodic = sad, love, longing, sung rap, autotune; westcoast = relaxed, cruising, cool; afro = summer, sea, light dancing; jersey = fast dancing, TikTok trend; phonk = cars, drifting, dark night; rage = crazy energy, screaming, gaming; soft = wisdom, deep words, piano only, no drums',
  trap: 'khaleeji = Khaleeji trap with Gulf claps and hand drums, the choice whenever the words are Gulf Arabic; trap = dark American trap, for other languages or when they ask for American or Atlanta trap',
  drill: 'khaleeji = Khaleeji drill, the choice for Gulf Arabic words; hard = hardcore Khaleeji drill: the hardest, aggressive, shouting, war, diss, challenge; drill = UK or New York drill, for other languages or when they ask for UK drill',
  dj: 'club = Gulf DJ night, Khaleeji remix, party with Gulf drums; wedding = wedding, engagement, bride, groom, zaffa; shaabi = fast Emirati folk party, bandari, habban; sheila = sheila remix, tribe, poem with heavy bass; malaya = m\'alayah; liwa = liwa rhythm; khobaiti = khobaiti, Hejazi; afro = afro house, sunset, beach, rooftop, relaxed house; techno = melodic techno, sad or emotional electronic; house = house, tech house, club music in any other language, heavy bass that shakes the car; festival = EDM, big drop, stadium, festival; hard = hardstyle, hard techno, gym, fastest; amapiano; reggaeton = reggaeton, Latin; phonk = phonk, cars, drifting; voices = no musical instruments, voices and percussion only, Islamic party',
};
/* الافتراضيّ حين لا يُختار ستايل: ما يتوقّعه مستمع إماراتيّ من كلمات خليجيّة، والأصل العالميّ لغيرها.
   راب «فرح» خليجيّ = دفوف وتصفيق (أفراح وعيد وطنيّ)، ولغير الخليجيّ النشيد القويّ بلا دفوف. «هادئ» = بوم باب: الجي فانك لون يُطلب باسمه.
   دي جي خليجيّ = كلوب بإيقاع خليجيّ حتّى «القويّ» (كان يذهب لمهرجان EDM بلا أيّ إيقاع خليجيّ)، ولغيره هاوس، والمهرجان لقويّه. */
const FIRST = {
  gulf: { rap: { happy: 'khaleeji', sad: 'melodic', love: 'melodic', calm: 'boombap', '': 'hard' }, trap: { '': 'khaleeji' }, drill: { strong: 'hard', '': 'khaleeji' }, dj: { sad: 'techno', love: 'afro', calm: 'afro', '': 'club' } },
  other: { rap: { sad: 'melodic', love: 'melodic', calm: 'boombap', '': 'hard' }, trap: { '': 'trap' }, drill: { '': 'drill' }, dj: { strong: 'festival', sad: 'techno', love: 'afro', calm: 'afro', '': 'house' } },
};
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isBeat = (t) => has(STYLES, String(t || ''));
/** الستايل من قائمة نوعه، وإلّا '' (تلقائيّ) */
const styleOf = (type, id) => (isBeat(type) && has(STYLES[type], String(id || '')) ? String(id) : '');
/** gulf: كلماته خليجيّة */
const auto = (type, m, gulf) => { const f = FIRST[gulf ? 'gulf' : 'other'][type] || {}; return (has(f, String(m || '')) && f[m]) || f['']; };

/* آلات يسمّيها المستخدم («راب بالبيانو والكمان»): اسمها يصل المحرّك من هنا لا من نصّه. m لحنيّة تحلّ محلّ لحن الستايل، p إيقاعيّة، v أصوات */
const WITH = { qanun: ['a qanun', 'm'], violin: ['a violin', 'm'], strings: ['a string section', 'm'], piano: ['a piano', 'm'], guitar: ['a guitar', 'm'], flute: ['a ney flute', 'm'], rebab: ['a rebab', 'm'], habban: ['a Gulf bagpipe (habban)', 'm'], brass: ['a brass section', 'm'], sax: ['a saxophone', 'm'], choir: ['a choir', 'v'], claps: ['Khaleeji group handclaps', 'p'], drums: ['Gulf tar frame drums and tabl', 'p'], bells: ['bells', 'm'] };
/** ما فُهم من الطلب ← قيم معروفة وحدها، وإلّا لا شيء */
function brief(x, type) {
  x = x && typeof x === 'object' ? x : {};
  const n = Number(x.tempo);
  if (!isBeat(type)) return n === 1 || n === -1 ? { tempo: n } : {}; // أغنية خليجيّة: السرعة وحدها
  const o = {}, st = styleOf(type, x.style), w = (Array.isArray(x.with) ? x.with : []).map(String).filter((k, i, a) => has(WITH, k) && a.indexOf(k) === i).slice(0, 3);
  if (st) o.style = st;
  if (n === 1 || n === -1) o.tempo = n;
  if (Number(x.bass) === 1) o.bass = 1;
  if (Number(x.drop) === 1) o.drop = 1;
  if (w.length) o.with = w;
  return o;
}
/** سطر الاختيار في طلب الذكاء، وشكله في الجواب */
const ASK = (type) => 'Producer: read what the person wants and also return "brief". ' + (HINTS[type] ? '"style" is one id from this list, the closest to their words, occasion and feeling: ' + HINTS[type] + '. ' : '"style" is "". ')
  + '"tempo" is 1 only if they want it faster, -1 only if slower, else 0. "bass" is 1 only if they ask for heavier bass, 808 or something that shakes the car. "drop" is 1 only if they ask for a big drop or an explosion of energy. These three stay 0 unless the request has words that literally ask for that very thing: a mood or a strength (strong, hard, powerful, قوي, حماسي), an occasion or a genre (a wedding, a party, a DJ track) never sets them. "with" lists only instruments they name, from: ' + Object.keys(WITH).join(', ') + '; people, dances and occasions (guests, yowla, a wedding) are not instruments. If they name a singer, a group or a song as an example, use only its genre and energy.';
const SHAPE = '"brief":{"style":"","tempo":0,"bass":0,"drop":0,"with":[]}';

/* ───── الآلات ───── */
const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''));
/** ما طلبه من آلات (والعود): all لسطر الافتتاح، lead جملة اللحن التي تحلّ محلّ لحن الستايل، side الإيقاعيّة والكورال. لا كورال في عزف بلا غناء */
function extra(o, mute) {
  const w = (Array.isArray(o.with) ? o.with : []).filter((k) => has(WITH, k) && !(mute && WITH[k][1] === 'v')), of = (c) => w.filter((k) => WITH[k][1] === c).map((k) => WITH[k][0]);
  const lead = of('m').concat(+o.oud > 0 ? ['a plucked oud'] : []), side = of('p'), back = of('v');
  return { all: lead.concat(side, back), lead: lead.length ? 'The lead melody is played by ' + list(lead) + ': one memorable riff that carries the whole track' : '',
    side: [side.length ? list(side) + ' are loud and upfront in the groove' : '', back.length ? 'A choir backs the hook' : ''].filter(Boolean).join('. ') };
}
/** فقرة العزف: طبول الستايل، ثمّ باسه (أو أثقل بكثير إن طلبه: جملة مكان جملة لا كلمة تُلحق)، ثمّ لحنه أو آلات المستخدم مكانه */
function band(p, o) {
  const st = p.st, mute = o.voice === 'none', own = extra(o, mute);
  const bass = o.bass ? 'The bass is far heavier than usual for this style: ' + (st.low || (p.type === 'dj' ? 'a massive sub-bass locked to the kick' : 'a huge, long, saturated 808')) + ' that shakes a car' + (/dominates/.test(st.mix) ? '' : ', and the sub-bass dominates the whole mix') : st.bass;
  return [st.drums, bass, own.lead || (mute && st.mlead) || st.lead, own.side].filter(Boolean).join('. ') + '.';
}

/* ───── الخريطة ───── */
const mm = (s) => (s = Math.round(s), Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
const wordsIn = (l) => String(l || '').split(/\s+/).filter(Boolean).length;
/* ثانية لكلّ كلمة: سطر راب من ٧–١٠ كلمات = ٢٫٢–٣٫٢ث (المرجع ١٫٦–٣٫٢ث للسطر)، وهتاف الدي جي أبطأ */
const RATE = { rap: 0.32, dj: 0.45 }, SQUEEZE = 0.15; // سطر يزيد على مازورته حتّى ١٥٪ يُؤدّى أسرع قليلًا ولا يأخذ مازورة شبه فارغة (أسرع المرجع ٠٫٢٣ث للكلمة)
/* «أسرع/أبطأ» يسمعها الأذن: ١٢٪. تراب ١٤٠ ← ١٥٧ أو ١٢٣ يبقى ترابًا؛ والهاوس ١٢٨ ← ١٤٣ يخرج من مداه المدرسيّ وقُبل لأنّه طلبه */
const pace = (bpm, t) => Math.round(bpm * (t === 1 ? 1.12 : t === -1 ? 0.88 : 1));
/* وسوم المحرّك الموثّقة وحدها: Intro · Verse N · Chorus · Bridge · Outro. أيّ وسم آخر، بأيّ حالة حروف، يصير أقربها (وما لا يُعرف مقطع) */
const TAGS = { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', hook: 'Chorus', refrain: 'Chorus', drop: 'Chorus', bridge: 'Bridge', break: 'Bridge', breakdown: 'Bridge', outro: 'Outro' };
/** أسماء الأقسام بترتيبها، مرقّمة المقاطع: هي نفسها في الخريطة وفي وسوم الكلمات */
function names(sections) {
  const a = sections || []; let v = 0;
  return a.map((s, i) => { let t = TAGS[String((s && s.tag) || '').toLowerCase().replace(/[^a-z]/g, '')] || 'Verse'; if ((t === 'Intro' && i) || (t === 'Outro' && i < a.length - 1)) t = 'Verse'; return t === 'Verse' ? 'Verse ' + ++v : t; });
}
/** عزف بلا كلمات تقدّر طوله: ترتيب كامل نحو T مازورة (١٢٠–١٥٠ث) */
function beatOnly(dj, T, big) {
  const parts = [], add = (name, bars, x) => { if (bars > 0) parts.push(Object.assign({ name, bars }, x)); };
  if (dj) {
    const u = Math.max(2, Math.floor(T / 18)), rem = Math.max(0, T - 18 * u);
    add('Intro', 2 * u); add('Verse 1', 2 * u + Math.ceil(rem / 2)); add('Build', u - 1); add('Silence', 1); add('Drop', 4 * u, { big }); add('Bridge', 2 * u + Math.floor(rem / 2)); add('Build', u - 1); add('Silence', 1); add('Drop', 4 * u, { last: true, big }); add('Outro', 2 * u);
  } else {
    const u = Math.max(2, Math.floor(T / 17)), r = Math.floor(Math.max(0, T - 17 * u - (big ? 3 : 0)) / 2);
    add('Intro', u); add('Verse 1', 4 * u + r); add('Chorus', 2 * u); add('Verse 2', 4 * u + r); add('Chorus', 2 * u); add('Bridge', u); if (big) { add('Build', 2); add('Silence', 1); } add('Chorus', 2 * u, { last: true, drop: big }); add('Outro', u);
  }
  return { parts, bars: parts.reduce((n, x) => n + x.bars, 0) };
}
/** { id, type, st, bpm, key, secs, tight, parts: [{ name, at, end, bars, … }] } — الأقسام متّصلة من ٠ إلى secs.
    السطر = أقلّ عدد موازير يسع كلامه بمعدّل RATE (لا حدّ أدنى يتبدّل عند سرعة معيّنة)، محسوبًا بسرعة الستايل الأصليّة: «أسرع» تعزف الموازير نفسها
    أسرع فتقصر الأغنية ولا تطول. لازمة الراب القصيرة (٤ أسطر فأقلّ) تؤدّى مرّتين.
    ما لا غناء فيه قصير؛ وإن زاد المجموع على السقف: تُقصَّر الأجزاء بلا غناء أوّلًا، ثمّ يسقط تكرار اللازمة، ثمّ تُضغط الأوقات كلّها (tight). */
function plan(o, max) {
  const type = o.type, dj = type === 'dj', mute = o.voice === 'none', big = Number(o.drop) === 1;
  const words = (o.sections || []).some((s) => s && Array.isArray(s.lines) && s.lines.length);
  /* «كلوب» زرّ عامّ في ١٤ لغة وصار وصفه خليجيًّا: لكلام غير خليجيّ يأخذ أخاه العالميّ (house). بلا كلام أو بكلام خليجيّ يبقى كما اختير */
  const asked = styleOf(type, o.style), id = (dj && asked === 'club' && words && !o.gulf ? 'house' : asked) || auto(type, o.mood, !!o.gulf), st = STYLES[type][id];
  const bpm = pace(st.bpm, Number(o.tempo)), bar = 240 / bpm, rate = dj ? RATE.dj : RATE.rap;
  const src = o.sections || [], full = (s) => s && Array.isArray(s.lines) && s.lines.length, all = src.filter(full), label = names(all);
  const where = src.map((s, i) => (full(s) ? i : -1)).filter((i) => i >= 0); // موضع كلّ مقطع في o.sections: ورقة الكلمات تعرف منه أيّ لازمة تُكتب مرّتين
  const text = all.map((s) => s.lines.join(' ').replace(/\s+/g, ' ').trim());
  /* v-song-sheet: سطر لازمة الدي جي نداء وجوابه — قيس في أغنية عرس حقيقيّة أنّ المحرّك يؤدّيه في مازورتين دائمًا، فكانت اللازمة تأكل التصعيد الذي بعدها */
  const min = (i) => (dj && label[i] === 'Chorus' ? 2 : 1);
  const sung = all.map((s, i) => ({ name: label[i], sec: where[i], tag: label[i].replace(/ \d+$/, ''), n: s.lines.length, real: text.filter((x) => x === text[i]).length > 1, bars: s.lines.reduce((k, l) => k + Math.max(min(i), Math.ceil(wordsIn(l) * rate * st.bpm / 240 - SQUEEZE)), 0) }));
  const head = sung.length > 1 && sung[0].tag === 'Intro' ? sung.shift() : null, tail = sung.length > 1 && sung[sung.length - 1].tag === 'Outro' ? sung.pop() : null;
  const isC = (i) => (sung[i] || {}).tag === 'Chorus', ends = sung.map((s, i) => (isC(i) && !isC(i + 1) ? i : -1)).filter((i) => i >= 0), lastHook = ends[ends.length - 1];
  /* الانطلاقة بعد أوّل لازمة وآخرها (دي جي)، وقبلهما في الراب إن طلبها */
  const at = ends.length > 1 ? [ends[0], lastHook] : ends.length ? ends : sung.length ? [sung.length - 1] : [];
  const start = (i) => { while (isC(i) && isC(i - 1)) i--; return i; }, pre = !dj && big ? at.map(start).filter((i) => i > 0) : [];
  /* تُؤدّى مرّتين لازمةٌ حقيقيّة وحدها: مقطع كتبه صاحبه أكثر من مرّة بحروفه. «لازمة» التقسيم الاحتياطيّ (كلّ مقطع ثانٍ) أبيات صاحبها كتبها مرّة فتُغنّى مرّة */
  sung.forEach((s, i) => { s.twice = !dj && isC(i) && s.n <= 4 && !isC(i - 1) && !isC(i + 1) && s.real; }); // لازمتان متتاليتان مكرّرتان أصلًا
  const lay = (v) => {
    const parts = []; let n = 0;
    const add = (name, bars, x) => { if (bars > 0) { parts.push(Object.assign({ name, bars }, x)); n += bars; } };
    add('Intro', Math.max(v.intro, head ? head.bars : 0), { sung: !!head });
    sung.forEach((s, i) => {
      const hit = at.indexOf(i) !== -1, fin = hit && i === at[at.length - 1], two = s.twice && (v.twice > 1 || (v.twice === 1 && i === lastHook));
      if (v.gap && sung.length > 1 && i === sung.length - 1) add('Break', v.gap);
      if (pre.indexOf(i) !== -1) { add('Build', v.build); add('Silence', 1); }
      add(s.name, Math.ceil(s.bars * (two ? 2 : 1) * (1 + (v.slow || 0))), { sung: true, sec: s.sec, twice: two, drop: pre.indexOf(i) !== -1, lead: dj && hit, last: isC(i) && i === lastHook && ends.length > 1 });
      if (dj && hit) { add('Build', v.build); add('Silence', 1); add('Drop', fin ? v.drop2 : v.drop1, { last: fin && at.length > 1, big }); }
    });
    if (v.gap && sung.length < 2) add('Break', v.gap);
    add('Outro', Math.max(v.outro, tail ? tail.bars : 0), { sung: !!tail });
    return { parts, bars: n };
  };
  const bar0 = 240 / st.bpm, i0 = dj ? (8 * bar0 <= 16 ? 8 : 4) : 4 * bar0 <= 8.5 ? 4 : 2; // بسرعة الستايل الأصليّة: «أسرع» لا تبدّل طول المقدّمة بالموازير
  const tries = dj
    ? [{ intro: i0, outro: 4, build: big ? 7 : 3, drop1: 8, drop2: big ? 16 : 8 }, { intro: i0, outro: 4, build: big ? 5 : 3, drop1: 8, drop2: big ? 12 : 8 }, { intro: i0, outro: 4, build: 3, drop1: 8, drop2: 8 }, { intro: 4, outro: 2, build: 3, drop1: 4, drop2: 8 }, { intro: 2, outro: 2, build: 1, drop1: 4, drop2: 4 }]
    : [{ intro: i0, outro: i0, build: 2, twice: 2 }, { intro: 2, outro: 2, build: 1, twice: 2 }, { intro: 2, outro: 2, build: 1, twice: 1 }, { intro: 2, outro: 2, build: 1, twice: 0 }];
  let m = null;
  if (sung.length) {
    for (const v of tries) { m = lay(v); if (m.bars * bar <= max) break; }
    /* كلمات قليلة جدًّا (أقلّ من ٤٠ث): يتمهّل الإلقاء بقدر النقص وحده (حتّى الضعف)، فالغناء الممدود خير من نصف أغنية عزف؛ ثمّ فاصل قصير إن بقي نقص.
       بقدر النقص لا ضعفًا ثابتًا: حتّى لا تقفز المدّة عند سرعة بعينها */
    if (!mute && m.bars * bar < 40) {
      const v0 = tries[0], voc = m.parts.reduce((k, x) => k + (x.sung ? x.bars : 0), 0), slow = Math.min(1, (40 / bar - m.bars) / Math.max(1, voc));
      m = lay(Object.assign({}, v0, { slow }));
      if (m.bars * bar < 40) m = lay(Object.assign({}, v0, { slow, gap: Math.ceil(40 / bar - m.bars) }));
    }
  }
  if (!m || (mute && (m.bars * bar < 120 || m.bars * bar > 150))) m = beatOnly(dj, Math.round(135 / bar), big); // عزف يُغنّى عليه: ترتيب كامل ١٢٠–١٥٠ث
  const total = m.bars * bar, f = total > max ? max / total : 1, parts = []; let t = 0;
  for (const x of m.parts) { const a = Math.round(t * bar * f); t += x.bars; const b = Math.round(t * bar * f); if (b > a) parts.push(Object.assign({}, x, { at: a, end: b })); }
  return { id, type, st, bpm, key: KEYS[st.key], secs: Math.round(total * f), tight: f < 1, parts, twice: parts.filter((x) => x.twice).map((x) => x.sec) };
}
/* ما يحدث في كلّ قسم، بألفاظ عائلته (الشعبيّ والأصوات بلا «كيك» ولا «سنث»، والهادئ بلا طبول). x.v(نصّ) = يُقال حين يوجد غناء */
const QUIET = 'one bar of near silence, only a reverb tail';
const drop = (x, what) => (x.last ? 'the final drop, bigger than the first: ' : '') + what + (x.big ? ', enormous and explosive' : '') + ', the loudest moment ' + (x.last ? 'of the track' : 'so far');
const ARR = {
  rap: {
    Intro: (x) => (x.sung ? 'ad-libs over the lead riff' : 'the lead riff alone') + ', then a drum fill',
    Verse: (x) => (x.n < 2 ? 'the full beat slams in on the first bar' : 'the full beat with one new layer') + x.v('; rapped verse'),
    Chorus: (x) => (x.drop ? 'THE DROP: the full beat and bass slam back in at maximum energy with the hook' : x.last ? 'the final hook, the peak of the track, with an extra layer' : 'the hook, the biggest section so far, every layer in'),
    Bridge: (x) => 'the drums thin out for contrast while the bass holds' + x.v('; quieter delivery'),
    Break: () => 'the lead riff over the full beat',
    Build: () => 'the bass cuts out and a snare roll doubles in speed under a riser',
    Drop: (x) => drop(x, 'the full beat and bass slam back in'),
    Outro: (x) => (x.sung ? 'last ad-libs as the beat rides out' : 'the beat rides out') + ', hard stop',
  },
  /* التراب والدريل لكلّ منهما حركته (من مخطّطي البحث): التراب يبدّل شيئًا كلّ ثماني موازير ويسكت قبل اللازمة، والدريل يقطع الـ808 عند ضربة الكلام */
  trap: {
    Intro: (x) => (x.sung ? 'ad-libs over the filtered melody' : 'the melody alone, filtered') + ', then a hi-hat roll',
    Verse: (x) => (x.n < 2 ? 'the 808 and drums hit on the first bar and stay lean' : 'same drive, with the kick or hi-hats dropping out for a bar every eight bars') + x.v('; rapped verse'),
    Chorus: (x) => (x.drop ? 'THE DROP: the 808 and drums slam back in at maximum energy with the hook' : x.last ? 'the final hook, fullest of all, with a counter-melody on top' : 'the hook after one beat of silence, carrying every layer: melody, 808 slides and fast hat rolls'),
    Bridge: (x) => 'only the melody and the 808, no drums' + x.v('; quieter delivery'),
    Break: () => 'the melody over the full beat',
    Build: () => 'the 808 cuts out and a hi-hat roll speeds up under a riser',
    Drop: (x) => drop(x, 'the 808 and drums slam back in'),
    Outro: (x) => (x.sung ? 'last ad-libs over the melody alone' : 'the melody alone again') + ', hard stop',
  },
  drill: {
    Intro: (x) => (x.sung ? 'ad-libs over the motif' : 'the motif alone') + ', filtered and distant',
    Verse: (x) => (x.n < 2 ? 'the sliding 808 and skipping hats drop in together, the 808 cutting out on the punchlines' : 'the groove returns colder with a counter-line under it') + x.v('; rapped verse'),
    Chorus: (x) => (x.drop ? 'THE DROP: the sliding 808 and drums crash back in at maximum energy with the hook' : x.last ? 'the final hook, the heaviest moment, the motif and 808 at full weight' : 'the hook after a one-bar drum dropout, the motif wide open'),
    Bridge: (x) => 'drums out: only the motif and one held 808 note' + x.v('; colder, slower delivery'),
    Break: () => 'the motif and the sliding 808 alone',
    Build: () => 'the drums drop out and a riser climbs',
    Drop: (x) => drop(x, 'the sliding 808 and drums crash back in'),
    Outro: (x) => (x.sung ? 'last ad-libs as the 808 slides down' : 'the 808 slides down') + ' and stops dead',
  },
  soft: {
    Intro: () => 'the sample loop alone',
    Verse: (x) => (x.n < 2 ? 'the loop carries on with no drums' : 'a second layer joins the loop') + x.v('; calm rapped verse'),
    Chorus: (x) => (x.drop ? 'the loop returns at full width' : 'the refrain: the loop swells wider'),
    Bridge: () => 'the loop drops to a single instrument',
    Break: () => 'the loop plays alone',
    Build: () => 'the loop filters down until it is thin and distant',
    Drop: (x) => drop(x, 'the loop returns at full width'),
    Outro: () => 'the loop plays out and stops cleanly',
  },
  edm: {
    Intro: () => 'kick and percussion only, no bass yet',
    Verse: (x) => (x.n < 2 ? 'the bass and the groove enter' : 'the groove returns stripped back and rebuilds') + x.v('; sparse vocals'),
    Chorus: (x) => (x.lead ? 'the hook over a thinned, filtered beat as tension rises' : 'the hook over the full groove at peak energy'),
    Bridge: () => 'breakdown: the drums drop out and the melody plays alone',
    Break: () => 'the groove rides with the lead riff',
    Build: () => 'the kick and bass drop out, a snare roll doubles in speed and a riser climbs',
    Drop: (x) => drop(x, 'the full kick, bass and lead riff slam in at full power') + x.v(', no vocals'),
    Outro: () => 'drums and percussion only, hard stop',
  },
  folk: {
    Intro: () => 'a short drum pickup, then hand drums and handclaps set the groove',
    Verse: (x) => (x.n < 2 ? 'the full drum ensemble and the bass enter' : 'the full ensemble again with louder claps') + x.v('; the lead voice and the group trade lines'),
    Chorus: (x) => (x.mute ? 'the full ensemble at its loudest' : x.lead ? 'the refrain with the whole group as the drums start to thin' : 'the refrain with the whole group at full energy'),
    Bridge: () => 'a handclaps-only break',
    Break: () => 'the drums and handclaps ride alone',
    Build: () => 'the drums thin to handclaps alone and the claps double in speed',
    Drop: (x) => drop(x, 'the full drum ensemble and bass crash back in at full force') + x.v(', no vocals'),
    Outro: () => 'the drums drive to a hard stop',
  },
  voices: {
    Intro: () => 'handclaps alone set the pulse',
    Verse: (x) => (x.n < 2 ? 'frame drums and foot stomps join' : 'the full hand percussion again') + x.v('; the leader calls and the group answers'),
    Chorus: (x) => (x.mute ? 'the full hand percussion at its loudest' : 'the refrain: the whole group at full voice'),
    Bridge: () => 'a handclaps-only break',
    Break: () => 'frame drums and handclaps alone',
    Build: () => 'the hand drums drop out and the handclaps double in speed',
    Drop: (x) => drop(x, 'frame drums, stomps and handclaps crash back in at full force') + x.v(', wordless shouts only'),
    Outro: () => 'the full ensemble drives to a hard stop',
  },
};
/** الخريطة بصيغة المحرّك الموثّقة: سطر لكلّ قسم «[m:ss - m:ss] الاسم: ما يحدث». اسم لا تعرفه العائلة يأخذ وصفًا عامًّا، لا undefined.
   اللازمة المكرّرة مكتوبة مرّتين في ورقة الكلمات (v-song-sheet)، فالخريطة تشير إلى الورقة ولا تأمر بتكرار ثانٍ فوقها؛ والعزف بلا غناء لا ورقة له فيبقى أمره. */
function mapText(p, o) {
  const mute = (o || {}).voice === 'none', A = ARR[p.st.arr || (p.type === 'dj' ? 'edm' : 'rap')];
  return p.parts.map((x) => {
    const tag = x.name.replace(/ \d+$/, ''), f = A[tag], y = Object.assign({}, x, { mute, sung: !!x.sung && !mute, n: Number((/\d+$/.exec(x.name) || [0])[0]), v: (s) => (mute ? '' : s) });
    return '[' + mm(x.at) + ' - ' + mm(x.end) + '] ' + x.name + ': ' + (tag === 'Silence' ? QUIET : f ? f(y) : 'the full arrangement') + (x.twice ? (mute ? '; performed twice through, back to back' : '; both passes of the hook are written out below') : '') + '.';
  }).join('\n');
}

module.exports = { STYLES, KEYS, WITH, HINTS, isBeat, styleOf, auto, brief, ASK, SHAPE, plan, mapText, names, band, extra, mood, mm, RATE };
