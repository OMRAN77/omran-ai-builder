'use strict';
/* v-song-world (المالك ٢٩ ديسمبر ٢٠٢٦: «الدي جي والراب يكون على المستوى العالمي… يفهم الطلب لا يستوي غبي للناس ويرفض»):
   مخرج الراب والدي جي. وصف واحد لكلّ نوع كان يُخرج الأغاني متشابهة، وبلا سرعة للراب ولا سلّم ولا خريطة ولا انطلاقة موسيقيّة للدي جي.
     STYLES  ستايلات كلّ نوع: سرعة وسلّم ووصف بالعربيّة (للخليجيّ: نطق المحرّك يتبع لغة الوصف) وبالإنجليزيّة لغيره.
     brief   ما فُهم من طلب المستخدم (ستايل، سرعة، باس، انطلاقة، آلات) من قوائم ثابتة: لا نصّ حرّ ولا اسم فنّان يصل المحرّك.
     plan    خريطة الأغنية بالثواني من كلماتها هي: مازورة = ٢٤٠ ÷ السرعة. منها الطول، ومتى يدخل الصوت، وأين الانطلاقة.
   السرعات والأوزان من بحث ٢٩ ديسمبر (DECISIONS)؛ لم تُسمع بعد. لا يُسمّى في الوصف ما لا نريده: التسمية تستدعيه. */
const KEYS = { d: ['D minor', 'ري الصغير'], f: ['F minor', 'فا الصغير'], g: ['G minor', 'صول الصغير'], a: ['A minor', 'لا الصغير'], c: ['C minor', 'دو الصغير'], e: ['E minor', 'مي الصغير'], h: ['D Hijaz', 'الحجاز على ري'], k: ['D Phrygian', 'الكرد على ري'], F: ['F major', 'فا الكبير'] };
/* [السرعة، السلّم، نصف السرعة؟، وصف إنجليزيّ، وصف عربيّ] — ما بعد «|» أداء الصوت: يسقط من «بدون غناء» */
const S = (bpm, key, half, en, ar, mute) => ({ bpm, key, half: !!half, en, ar, mute }); // mute: وصف العزف حين يُطلب «بدون غناء» وفي en أصوات بشريّة
const HARD = S(96, 'c', 0, 'hard-hitting modern hip-hop with a heavyweight low end: punchy kick and cracking snare, deep tuned 808 bass, short brass stabs over one dark piano and string motif, a male choir swelling under the hook.|Fierce, proud, close-up rap with internal rhymes and a pause before every punchline, and a stadium chant hook',
  'هيب هوب خليجي حديث ثقيل وقوي: كيك ضارب وسنير حاد وباس 808 عميق مضبوط على اللحن، وضربات نحاسية قصيرة فوق جملة واحدة غامضة من البيانو والوتريات، وكورال رجالي يرتفع تحت اللازمة.|راب قريب وواثق فيه فخر وقوافٍ داخلية وسكتة قبل كل ضربة كلام، ولازمة تهتف بها المدرجات', 'hard-hitting modern hip-hop with a heavyweight low end: punchy kick and cracking snare, deep tuned 808 bass and short brass stabs over one dark piano and string motif');
const PHONK = S(130, 'k', 0, 'dark drift phonk: a pitched metallic cowbell melody up front, heavily distorted 808 bass, pounding kick, sharp clap and gritty tape texture, a night-driving atmosphere.|Low, cold vocals in short rhythmic phrases and a hypnotic hook doubled an octave down',
  'فونك درفت خليجي مظلم: لحن جرس معدني بارز في المقدمة، وباس 808 مشبع بقوة، وكيك يضرب بثبات، وتصفيقة حادة، وملمس شريط قديم وأجواء سواقة ليلية.|أداء منخفض وبارد بجمل قصيرة، ولازمة تعلق في الرأس تحتها طبقة أعمق');
const STYLES = {
  rap: {
    hard: HARD,
    khaleeji: S(102, 'h', 0, 'swaggering modern Khaleeji hip-hop: interlocking Gulf hand claps, frame drums, mirwas and tabl driving a swaying two-beat groove, fused with a deep 808 bass, a clean hip-hop snare and one bold oud and surnai riff.|Proud, playful rap riding the percussion and a crowd chant hook with the whole group joining in',
      'هيب هوب خليجي حديث فيه هيبة وفرح: تصفيق خليجي متشابك ودفوف ومرواس وطبل على إيقاع خليجي متمايل، مدموجة مع باس 808 عميق وسنير هيب هوب نظيف وجملة واحدة قوية من العود والصرناي.|راب فخور ومرح يركب على الإيقاع، ولازمة جماعية تدخل فيها المجموعة'),
    boombap: S(92, 'd', 0, 'classic nineties-style boom-bap with loose swing: dusty punchy kick, cracking snare on beats two and four, lazy hi-hats, warm round bass and an original chopped loop of soulful piano and vintage strings with light vinyl crackle.|Dense storytelling rap right on the beat and a simple hook answered by turntable scratches',
      'هيب هوب خليجي كلاسيكي بروح التسعينات وتأرجح مريح: كيك دافئ وقوي وسنير واضح على النبضتين الثانية والرابعة وهاي هات كسول وباس مستدير، ولوب أصلي مقطع من بيانو سول وعود قديم مع خشخشة أسطوانة خفيفة.|راب حكواتي كثيف القوافي على الإيقاع، ولازمة بسيطة ترد عليها خدشات الأسطوانات'),
    melodic: S(146, 'a', 1, 'emotional melodic rap: fingerpicked guitar and a soft piano loop, airy pads, rounded 808 bass, a light snare on the third beat and gentle rolling hi-hats.|Half-sung, half-rapped vulnerable delivery with smooth modern pitch correction and a soaring sung hook with stacked harmonies',
      'راب غنائي خليجي مؤثر: لوب جيتار ناعم مع بيانو هادئ وطبقات هوائية وباس 808 دافئ وسنير خفيف على النبضة الثالثة وهاي هات رقيق.|أداء صادق بين الغناء والراب مع أوتوتيون ناعم، ولازمة مغناة عالية بطبقات أصوات'),
    westcoast: S(94, 'e', 0, 'smooth west coast G-funk style hip-hop with a laid-back swing: fat rubbery synth bass, a high whistling gliding lead, warm electric piano chords, crisp clap and snare on two and four and funky guitar scratches.|Relaxed, confident rap slightly behind the beat and a sung group hook, a sunny night-cruise mood',
      'هيب هوب خليجي رايق بروح الويست كوست والجي فانك وتأرجح مسترخٍ: باس سنث سمين ومطاط، ولحن سنث عالٍ يصفر وينزلق، وبيانو كهربائي دافئ، وتصفيقة وسنير على النبضتين الثانية والرابعة، وجيتار فانك خفيف.|راب واثق ومسترخٍ خلف الإيقاع بقليل، ولازمة جماعية مغناة، وأجواء تمشية ليلية بالسيارة'),
    afro: S(104, 'a', 0, 'warm afro-dancehall rap: syncopated soft kick, rim clicks in a three-three-two bounce, shakers and hand drums, springy log-drum bass, muted guitar plucks and bright marimba-like synths.|Melodic, relaxed rap that glides into singing and a simple sung hook',
      'راب أفرو خليجي دافئ: كيك ناعم متقطع ونقرات حافة بتقسيم ثلاثة ثلاثة اثنين وشيكر وطبول يد، وباس نطاط، ونقر جيتار مكتوم وسنثات لامعة.|راب لحني مرتاح ينساب إلى الغناء، ولازمة بسيطة سهلة الترديد'),
    jersey: S(138, 'f', 0, 'high-energy jersey club rap: a bouncing five-kick club pattern, crisp claps, chopped synth stabs, sliding 808 bass and a bright catchy synth loop.|Playful, quick rap locked to the kicks, a short repeated dance hook and stop-and-go breaks',
      'راب خليجي راقص عالي الطاقة: خمس ضربات كيك نطاطة في كل مازورة وتصفيق حاد وتقطيعات قصيرة وباس 808 منزلق ولوب لامع من السنث والقانون.|راب سريع ومرح راكب على الكيك، ولازمة راقصة قصيرة، ووقفات ثم رجعات مفاجئة'),
    phonk: PHONK,
    rage: S(156, 'f', 1, 'explosive rage rap with a half-time bounce: a bright detuned supersaw riff looping like a siren, clipped distorted 808 bass, a hard clap on the third beat and fast straight hi-hats.|Short shouted, energetic phrases and a one-line stadium chant hook',
      'راب خليجي متفجر: جملة سنث لامعة وعريضة تدور مثل الصفارة، وباس 808 مشبع، وتصفيقة قوية على النبضة الثالثة، وهاي هات سريع مستقيم.|جمل راب قصيرة عالية كلها حماس، ولازمة من سطر واحد يرددها الجمهور'),
    soft: S(82, 'd', 0, 'intimate cinematic rap carried by its loop alone: an original repeating phrase of soul strings and piano, upright bass and faint vinyl texture.|Close, calm, commanding spoken-style rap with dense internal rhymes and deliberate pauses, a half-whispered refrain and strings swelling in the final verse',
      'راب خليجي سينمائي هادئ نبضه من اللوب وحده: جملة أصلية متكررة من الوتريات والبيانو وباس خشبي وردود عود دافئة وملمس أسطوانة خافت.|راب قريب وهادئ وواثق كأنه كلام مباشر، بقوافٍ داخلية كثيفة وسكتات محسوبة، ولازمة شبه مهموسة، وترتفع الوتريات في المقطع الأخير'),
  },
  trap: { trap: S(140, 'k', 1, 'hard, dark trap with a half-time feel: deep tuned 808 sub bass, a hard snare on the third beat, crisp hi-hats breaking into short triplet rolls and one dark bell and plucked-string motif.|Confident close-up rap with triplet bursts and a chanted hook with doubled vocals',
    'تراب خليجي قوي ومظلم بإحساس نصف السرعة: باس 808 عميق مضبوط على اللحن، وسنير قوي على النبضة الثالثة، وهاي هات حاد بتقسيمات ثلاثية قصيرة، وجملة واحدة غامضة من الأجراس ونقر العود.|راب واثق وقريب بإلقاء ثلاثي، ولازمة حماسية مضاعفة الصوت') },
  drill: { drill: S(142, 'h', 1, 'menacing, tense drill with a half-time feel: gliding 808 bass that slides between notes, skipping three-three-two hi-hats, a snare on beat three that lands late in every second bar, ghostly strings and a short reed-flute phrase.|Sharp, clipped rap just behind the beat, a shouted gang hook and sudden one-beat silences',
    'دريل خليجي حاد ومتوتر بإحساس نصف السرعة: باس 808 ينزلق بين النغمات، وهاي هات متقطع بتقسيم ثلاثة ثلاثة اثنين، وسنير على النبضة الثالثة يتأخر في كل مازورة ثانية، ووتريات خافتة وجملة ناي قصيرة.|راب حاد ومتقطع خلف الإيقاع بقليل، ولازمة تهتف بها المجموعة، وسكتات مفاجئة') },
  dj: {
    club: S(124, 'f', 0, 'a big club track: solid four-on-the-floor kick under a swaying three-three-two hand-drum groove with crisp interlocking hand claps, round syncopated sub bass and one short plucked riff doubled by a bright synth.|Filtered verses and a short chanted vocal hook',
      'دي جي خليجي للسهرات: كيك إلكتروني ثابت على كل نبضة، وفوقه إيقاع خليجي متمايل من المرواس والطبل وتصفيق متشابك حاد. باس عميق متقطع، وجملة عود قصيرة معها سنث لامع.|مقاطع مكتومة ولازمة قصيرة تُهتف'),
    wedding: S(138, 'F', 1, 'a joyful Gulf wedding dance track in a Khaleeji rumba groove that sways at half speed: deep tabl, bright mirwas, dense layered hand claps and festive ululations, a solid modern kick and warm sub bass, singing violins and a lively keyboard melody answering every vocal line.|Lead voice and cheerful crowd in call and response',
      'أغنية دي جي زواج خليجي على إيقاع رومبا خليجي يتمايل بنصف السرعة: طبل عميق ومرواس حاد وتصفيق كثيف متراكب وزغاريد فرح، وكيك حديث ثابت وباس دافئ، وكمنجات وأورج مرح يردان على كل جملة غناء.|الصوت الرئيسي يرد عليه الحضور بحماس', 'a joyful Gulf wedding dance groove in a Khaleeji rumba feel that sways at half speed: deep tabl, bright mirwas, dense layered hand claps, a solid modern kick and warm sub bass, singing violins and a lively keyboard melody'),
    shaabi: S(160, 'd', 1, 'a fast Emirati shaabi party track: rolling tabl drums, rapid sharp hand claps and tambourine, Gulf bagpipe and a gritty electric keyboard trading short repeating folk riffs over a tight kick and bouncing bass.|The lead voice throws short lines and the group shouts them back',
      'أغنية شعبيات إماراتية سريعة: طبول متدحرجة وتصفيق سريع حاد ودف بجلاجل، وهبان وأورج شعبي يتبادلان جملًا قصيرة متكررة فوق كيك مشدود وباس نطاط.|الصوت الرئيسي يرمي جملة قصيرة والمجموعة ترد عليه بصوت واحد'),
    sheila: S(100, 'd', 0, 'a heavy sheila remix: a proud chanted Gulf poem kept at its natural pace over thunderous frame drums, a hard modern kick and long deep 808 bass.|A layered male choir hums and answers each line and a dark rebab lead plays between verses, the chant crystal clear on top',
      'شيلة ريمكس ثقيلة: إنشاد القصيدة بفخر على مهلها الطبيعي، فوق دفوف ضخمة وكيك قوي وباس 808 عميق طويل.|مجموعة رجال تهمهم وتردد آخر كلمة من كل بيت، ولحن ربابة غامض بين المقاطع. صوت سينمائي ضخم والإنشاد واضح في الأعلى', 'a heavy sheila remix groove: thunderous frame drums, a hard modern kick, long deep 808 bass and a dark rebab lead melody'),
    malaya: S(118, 'd', 0, "a traditional northern Omani and Emirati wedding dance groove, m'alayah style, remixed: hypnotic looping hand drums with a strong swaying accent, tambourine and tight group claps, punchy kick, round bouncing bass and a reedy folk keyboard repeating one short addictive riff.|Lead voice and group trade short lines",
      'أغنية معلاية من فنون أعراس شمال عُمان والإمارات بتوزيع دي جي: طبول يد دائرية متكررة بضربة متمايلة قوية، ودف بجلاجل وتصفيق جماعي مشدود، وكيك قوي وباس مدوّر نطاط، وأورج شعبي بصوت المزمار يعيد جملة قصيرة تعلق في البال.|الصوت الرئيسي والمجموعة يتبادلون الجمل'),
    liwa: S(116, 'd', 0, 'a Gulf coastal liwa celebration remixed for the dance floor: a short lone surnai call, then huge low hand-beaten drums, smaller rolling drums and a clanking metal timekeeper over a deep modern kick and warm sub, an African-Gulf polyrhythm.|Lead singer calls, a big circle of men answers and claps, and the energy keeps climbing',
      'ليوا بحرية خليجية بتوزيع دي جي: نداء صرناي قصير منفرد، ثم طبول يد ضخمة وطبول أصغر متدحرجة وصفيحة معدنية تضبط الوحدة، وكيك حديث عميق وباس دافئ يسندان الإيقاع الإفريقي الخليجي المتداخل.|الصوت الرئيسي ينادي وحلقة رجال كبيرة ترد وتصفق، والحماس يتصاعد'),
    khobaiti: S(170, 'd', 1, 'a Hejazi khobaiti remix that sways like 85: frame drums of different sizes weaving interlocking patterns, a deep drum on the heavy beat, fast ringing claps, a tight electronic kick and thick gliding bass, a bright plucked simsimiyya riff answering the singer.|Relaxed tuneful voice over the busy rhythm',
      'خبيتي حجازي ريمكس يتمايل بنصف السرعة: دفوف بأحجام مختلفة تتشابك ضرباتها، وطبل الزير عميق على الضربة الثقيلة، وتصفيق سريع رنان، وكيك إلكتروني مشدود وباس سميك منزلق مع الدفوف، وجملة سمسمية لامعة ترد على الغناء.|الغناء مرتاح ومطرب فوق إيقاع مزدحم'),
    afro: S(122, 'a', 0, 'hypnotic afro house: soft deep four-on-the-floor kick, rolling shakers, congas and hand drums in interlocking polyrhythm, warm plucked bass between the kicks, a minor-key plucked lead, airy flute phrases and wide evolving pads, deep, organic and elegant.|A short soulful vocal hook with group chants answering',
      'أفرو هاوس خليجي ساحر: كيك عميق ناعم على كل نبضة، وشيكر متدفق وكونغا ودربوكة وطبول خليجية متشابكة، وباس دافئ بين ضربات الكيك، وعود بلحن شجي وناي هوائي وخلفيات عريضة تتطور، عميق وأنيق.|لازمة قصيرة مؤثرة تتكرر وترد عليها أصوات جماعية'),
    techno: S(126, 'a', 0, 'cinematic melodic techno: tight round kick, crisp offbeat hats and a rolling bass pumping around the kick, a hypnotic slowly opening arpeggio, glowing pads and a haunting lead melody.|Intimate, reverberant vocals over an emotional breakdown before the lead opens wide',
      'تكنو خليجي لحني سينمائي: كيك مدوّر مشدود وهاي هات بين النبضات وباس متدحرج ينبض حول الكيك، ونغمات سنث متتابعة ساحرة تنفتح ببطء، وخلفيات دافئة متوهجة ولحن شرقي مؤثر.|غناء قريب بصدى واسع فوق هدوء عاطفي قبل أن ينفتح اللحن عريضًا'),
    house: S(128, 'g', 0, 'gritty bass-heavy tech house: punchy dry kick, tight offbeat hats, swinging shakers and a snappy clap with hand-drum fills. A short, growling, syncopated bassline is the star, with a dry, loud club feel.|Minimal, rhythmic verses and a tiny repeated hook that the bass answers',
      'هاوس خليجي ثقيل: كيك جاف قوي وهاي هات مشدود بين النبضات وشيكر متأرجح وتصفيق حاد مع لمسات دربوكة. البطل خط باس قصير مزمجر متقطع بصوت نوادٍ جاف وعالٍ.|مقاطع بسيطة موزونة ولازمة صغيرة متكررة يرد عليها الباس'),
    festival: S(128, 'f', 0, 'a massive festival EDM anthem: big emotional chords and wide supersaw synths, soft piano under the verses, a thunderous kick and one simple, huge lead riff, bright, wide and explosive.|Verses open almost alone with the piano, then a singalong chorus that a whole stadium can shout',
      'نشيد مهرجانات إلكتروني ضخم: كوردات عاطفية كبيرة وسنثات عريضة وبيانو ناعم تحت المقاطع، وكيك هادر مع جملة شرقية واحدة بسيطة وضخمة.|المقاطع تبدأ مع البيانو وحده تقريبًا، ثم لازمة يهتف بها ملعب كامل'),
    hard: S(150, 'k', 0, 'relentless hard techno: a pounding saturated kick with a rumbling sub tail, sharp metallic hats, industrial claps and frame-drum hits driving nonstop, a screaming synth stabbing one short riff.|A commanding vocal hook, clipped and repeated, over a dark breakdown with drone and tense strings',
      'تكنو خليجي ثقيل لا يهدأ: كيك مشبع ضارب بذيل باس هادر وهاي هات معدني حاد وتصفيق صناعي وضربات دفوف متواصلة، وسنث صارخ يعزف جملة شرقية قصيرة.|لازمة آمرة قصيرة تتكرر، فوق هدوء مظلم ووتريات متوترة'),
    amapiano: S(112, 'a', 0, 'warm amapiano: soft kick, a log-drum bass that leads the track, constant shakers, airy jazzy piano chords and light percussion.|Sparse, relaxed vocals and a short soulful call-and-response hook',
      'أمابيانو دافئ: كيك ناعم وباس لوغ درم يقود الأغنية وشيكر متواصل وكوردات بيانو جاز هوائية وإيقاعات خفيفة.|غناء قليل ومرتاح ولازمة قصيرة يتجاوب فيها الصوت والمجموعة'),
    reggaeton: S(95, 'a', 0, 'polished reggaeton: a firm dembow kick-and-snare pattern in a three-three-two bounce, deep sub bass, muted nylon guitar and glossy synth plucks.|Smooth rhythmic vocals and a sensual, catchy hook made for dancing',
      'ريغيتون مصقول: كيك وسنير بتقسيم ثلاثة ثلاثة اثنين وباس عميق وجيتار ناعم مكتوم ونقرات سنث لامعة.|غناء موزون سلس ولازمة راقصة تعلق في البال'),
    phonk: PHONK,
    voices: S(110, 'd', 0, 'a Gulf party chant built only from human voices and hand percussion: large frame drums, tabl and tight layered hand claps in a driving dance rhythm. Deep male humming takes the place of the bass and processed vocal ahs rise before each refrain.|Loud, joyful group answers',
      'أغنية أفراح خليجية من أصوات بشرية وإيقاع يد وحدها: دفوف كبيرة وطبل وتصفيق متراكب مشدود على إيقاع راقص. همهمة رجال عميقة تقوم مقام الباس، وآهات بشرية بمؤثرات تتصاعد قبل كل لازمة.|مجموعة ترد بصوت عالٍ وفرح', 'a Gulf party groove of hand percussion alone: large frame drums, tabl and tight layered hand claps in a driving dance rhythm'),
  },
};
/* ما يقرؤه الذكاء ليختار: كلمات الناس لا مصطلحات المهندسين */
const HINTS = {
  rap: 'hard = strong, proud, challenge, diss, team, gym; khaleeji = Gulf party, drums and claps, wedding, national day; boombap = old school, nineties, storytelling; melodic = sad, love, longing, sung rap, autotune; westcoast = relaxed, cruising, cool; afro = summer, sea, light dancing; jersey = fast dancing, TikTok trend; phonk = cars, drifting, dark night; rage = crazy energy, screaming, gaming; soft = calm, wisdom, deep words, piano only, no drums',
  dj: 'club = general DJ night, remix, party; wedding = wedding, engagement, bride, groom, zaffa; shaabi = fast Emirati folk party, bandari, habban; sheila = sheila remix, tribe, poem with heavy bass; malaya = m\'alayah; liwa = liwa rhythm; khobaiti = khobaiti, Hejazi; afro = afro house, sunset, beach, rooftop, relaxed house; techno = melodic techno, sad or emotional electronic; house = house, tech house, heavy bass that shakes the car; festival = EDM, big drop, stadium, national day; hard = hardstyle, hard techno, gym, fastest; amapiano; reggaeton = reggaeton, Latin; phonk = phonk, cars, drifting; voices = no musical instruments, voices and percussion only, Islamic party',
};
const FIRST = { rap: { sad: 'melodic', love: 'melodic', calm: 'westcoast', happy: 'khaleeji' }, dj: { sad: 'techno', love: 'afro', calm: 'afro', strong: 'festival' } }, BASE = { rap: 'hard', trap: 'trap', drill: 'drill', dj: 'club' };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isBeat = (t) => has(STYLES, String(t || ''));
/** الستايل من قائمة نوعه، وإلّا '' (تلقائيّ) */
const styleOf = (type, id) => (isBeat(type) && has(STYLES[type], String(id || '')) ? String(id) : '');
const auto = (type, mood) => ((FIRST[type] || {})[mood]) || BASE[type];

/* آلات يسمّيها المستخدم («راب بالبيانو والكمان»): اسمها يصل المحرّك من هنا لا من نصّه */
const WITH = { qanun: ['a qanun', 'قانون'], violin: ['a violin', 'كمان'], strings: ['a string section', 'وتريات'], piano: ['a piano', 'بيانو'], guitar: ['a guitar', 'جيتار'], flute: ['a ney flute', 'ناي'], rebab: ['a rebab', 'ربابة'], habban: ['a Gulf bagpipe', 'هبان'], brass: ['brass', 'نحاسيات'], sax: ['a saxophone', 'سكسفون'], choir: ['a choir', 'كورال'], claps: ['Khaleeji hand claps', 'تصفيق خليجي'], drums: ['Gulf frame drums and tabl', 'دفوف وطبول خليجية'], bells: ['bells', 'أجراس'] };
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
  + '"tempo" is 1 only if they want it faster, -1 only if slower, else 0. "bass" is 1 only if they ask for heavier bass, 808 or something that shakes the car. "drop" is 1 only if they ask for a big drop or an explosion of energy. "with" lists only instruments they name, from: ' + Object.keys(WITH).join(', ') + '. If they name a singer, a group or a song as an example, use only its genre and energy.';
const SHAPE = '"brief":{"style":"","tempo":0,"bass":0,"drop":0,"with":[]}';

/* ───── الخريطة ───── */
const mm = (s) => (s = Math.round(s), Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
const wordsIn = (l) => l.split(/\s+/).filter(Boolean).length;
/** { id, bpm, key, secs, parts: [[ثانية، اسم]]، tight } — كلّ سطر مازورة (أو اثنتان فوق ١١٥ نبضة) وما يزيد إن طال كلامه. الطويل لا يُقصّ: تُختصر الانطلاقات ثمّ تسقط الأوقات */
function plan(o, max) {
  const type = o.type, id = styleOf(type, o.style) || auto(type, o.mood), st = STYLES[type][id], bpm = Math.round(st.bpm * (o.tempo === 1 ? 1.08 : o.tempo === -1 ? 0.92 : 1));
  const bar = 240 / bpm, dj = type === 'dj', rate = dj ? 0.6 : 0.4, per = bpm > 115 ? 2 : 1, even = (n) => Math.ceil(n / 2) * 2, intro = 4 * bar <= 8.2 ? 4 : 2;
  const secs = (o.sections || []).length ? o.sections : [{ tag: 'Verse', lines: Array(8).fill('') }, { tag: 'Chorus', lines: Array(4).fill('') }, { tag: 'Verse', lines: Array(8).fill('') }, { tag: 'Chorus', lines: Array(4).fill('') }];
  const sung = secs.map((s) => ({ tag: s.tag, bars: even(s.lines.reduce((n, l) => n + Math.max(per, Math.ceil(wordsIn(l) * rate / bar)), 0)) }));
  const hooks = sung.map((s, i) => (s.tag === 'Chorus' && (sung[i + 1] || {}).tag !== 'Chorus' ? i : -1)).filter((i) => i >= 0), at = hooks.length ? hooks : [sung.length - 1];
  const lay = (first, last, solo) => {
    const parts = [[0, 'intro', intro]]; let n = intro, k = 0;
    const add = (name, bars) => { if (!bars) return; parts.push([n * bar, name, bars]); n += bars; };
    sung.forEach((s, i) => { if (solo && i === sung.length - 1 && i) add('solo', solo); add(s.tag, s.bars); if (dj && at.indexOf(i) !== -1) { k++; add('drop', i === at[at.length - 1] ? last : k === 1 ? first : 0); } });
    if (solo && sung.length < 2) add('solo', solo);
    add('outro', intro === 4 ? 4 : 2);
    return { parts, total: n * bar };
  };
  let m = lay(8, 8);
  for (const d of [[4, 8], [0, 8], [0, 4]]) if (dj && m.total > max) m = lay(d[0], d[1]);
  if (m.total < 44) m = lay(8, 8, even((46 - m.total) / bar)); // كلمات قليلة: عزف قبل الختام، لا كلمات يخترعها المحرّك ليملأ الوقت
  return { id, st, bpm, key: KEYS[st.key], secs: Math.max(45, Math.min(max, Math.round(m.total / 5) * 5)), tight: m.total > max + 2, parts: m.parts };
}
const NAMES = { en: { intro: 'intro', Verse: 'verse', Chorus: 'hook', Bridge: 'breakdown', drop: 'instrumental drop, no vocals', solo: 'instrumental break, no vocals', outro: 'short outro' }, ar: { intro: 'مقدمة إيقاع', Verse: 'مقطع', Chorus: 'اللازمة', Bridge: 'مقطع هادئ', drop: 'انطلاقة موسيقية بلا غناء', solo: 'فاصل موسيقي بلا غناء', outro: 'خاتمة قصيرة' } };
function mapText(p, ar) {
  if (p.tight) return ar ? 'الكلام كثير: يدخل الصوت بسرعة، والمقاطع متلاحقة بلا فواصل موسيقية طويلة' : 'The lyrics are long: vocals enter quickly and the sections follow each other without long instrumental gaps';
  return p.parts.map((x) => mm(x[0]) + ' ' + NAMES[ar ? 'ar' : 'en'][x[1]]).join(ar ? '، ' : ', ');
}
/** حركة التوزيع: ما يفرّق المحترف عن الهاوي — شيء يدخل أو يخرج، وسكتة قبل الضربة، والأخيرة أكبر */
function moves(type, p, o, ar) {
  if (p.id === 'voices') return ar ? 'قبل كل لازمة تخف الدفوف وتتصاعد الأصوات ثم سكتة نبضة واحدة، ثم ترجع الدفوف والتصفيق كاملة' + (o.drop ? ' بقوة هائلة' : '') + '، واللازمة الأخيرة أكبر' : 'Before each refrain the drums thin out, then one beat of silence; frame drums and claps return in full' + (o.drop ? ', enormous' : '') + ', and the last refrain is the biggest';
  if (type === 'dj') return ar ? 'قبل كل لازمة تصاعد: يختفي الكيك والباس ويتسارع السنير ثم سكتة نبضة واحدة. وبعدها تنطلق الموسيقى كاملة' + (o.drop ? ' بقوة هائلة' : '') + '، والانطلاقة الأخيرة أكبر وفيها طبقة جديدة'
    : 'Before each hook a build strips out the kick and bass, a snare roll speeds up, then one beat of silence. The ' + (o.drop ? 'enormous, explosive ' : '') + 'drop lands with full kick, bass and lead; the last drop is bigger and adds a new layer';
  if (p.id === 'soft') return ar ? 'يبقى التوزيع خفيفًا والصوت في المقدمة، وتزيد طبقة واحدة في كل مقطع' : 'The arrangement stays sparse with the voice in front, adding one layer in each section';
  return ar ? 'كل ثماني موازير يدخل شيء أو يخرج. يسكت الإيقاع والباس نبضة قبل كل لازمة ثم يرجعان ' + (o.drop ? 'بانفجار' : 'أقوى') + '، والمقطع الثاني يبدأ خفيفًا، واللازمة الأخيرة تزيد طبقة جديدة'
    : 'Every eight bars something enters or leaves. Drums and bass cut out for one beat before each hook and slam back ' + (o.drop ? 'explosively' : 'harder') + '; the second verse opens stripped down; the last hook adds a new layer';
}
const extra = (o, ar) => [o.bass ? (ar ? 'الباس أثقل وأعمق من المعتاد ويهز السيارة' : 'The bass is extra deep and heavy, made to shake a car') : '', (o.with || []).length ? (ar ? 'ويبرز في اللحن ' + o.with.map((k) => WITH[k][1]).join(' و') : 'Featuring ' + o.with.map((k) => WITH[k][0]).join(' and ') + ' in the main melody') : '', +o.oud > 0 ? (ar ? 'والعود بارز فيها' : 'A plucked oud is prominent in the melody') : ''].filter(Boolean).map((x) => x + '. ').join('');

module.exports = { STYLES, KEYS, WITH, HINTS, isBeat, styleOf, auto, brief, ASK, SHAPE, plan, mapText, moves, extra, mm };
