/* 🎯 v594 — الأوضاع الصريحة داخل قائمة + : صورة · بحث · تفكير */
(function(){
  'use strict';
  if(window.__omModesReady) return; window.__omModesReady = true;
  var AR = (document.documentElement.getAttribute('lang') || 'ar').indexOf('ar') === 0;
  var MODES = [
    { id:'image', ar:'إنشاء صورة',      en:'Create image', ic:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"></circle><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"></circle><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"></circle><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"></circle><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"></path></svg>' },
    { id:'web',   ar:'البحث على الويب', en:'Web search',   ic:'🌐' },
    { id:'think', ar:'التفكير العميق',  en:'Think deeper', ic:'🧠' },
    /* v-image-modes (أمر عمران «نانو/GPT في +، ولي أنا وحدي»): خيارات محرّك الصورة للمالك
       وحده أوّلًا — بالوظيفة لا بالاسم للعامّة لاحقًا. كلّها توليد جديد (لا مرفق):
       نانو/GPT خام يفرضان المحرّك للمقارنة. v-img-write-modes (٢٥ سبتمبر، المالك «احذفهم من + وخلّهم مع الصور في الكتابة»):
       «صورة 4K» و«صورة بنصّ دقيق» خرجا من القائمة — يُفعَّلان بما يُكتب في الطلب (app-09: ‎4K/للطباعة، ونصّ دقيق/كتابة دقيقة). */
    /* v-mode-icons: أيقونات SVG خطّيّة (لا إيموجي — الإيموجي لا يصمد في omModeIc
       فتبقى الأيقونة فارغة وتختلّ المحاذاة). تُطابق أسلوب أيقونة «إنشاء صورة». */
    { id:'image_nano', ar:'محرّك نانو (خام)', en:'Nano engine (raw)', ic:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>', owner:true },
    { id:'image_gpt',  ar:'محرّك GPT (خام)',  en:'GPT engine (raw)',  ic:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line></svg>', owner:true },
    /* v-img-mix (المالك ٢٣ سبتمبر: «خاصيّة + دمج بين نانو وGPT — النتيجة ١» ثمّ «سوّ الخيار أ»): دمج متسلسل — برو يرسم المشهد
       والوجوه، ثمّ GPT يصلّح الكتابة وحدها على ناتجه، والحكم يختار صورة واحدة. توليدًا أو تعديلًا لصورة مرفقة، بالأمر المهندس
       لا الخام. للمالك وحده كبقيّة أوضاع المحرّك. */
    { id:'image_mix',  ar:'دمج نانو + GPT', en:'Nano + GPT merge', ic:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="12" r="6"></circle><circle cx="15" cy="12" r="6"></circle></svg>', owner:true },
    /* v-bottom-bar (أمر عمران ١٤ سبتمبر «حط الوكيل وكودي وياهم»): الوكيل وClaude Code
       نُقلا من قائمة «+» إلى الشريط أسفل الصندوق مع مؤشّر النموذج (bottom:true) —
       للمالك وحده. الوكيل تبديل موكَّل لمفتاح النقاط القديم (btnPremiumToggle) فتبقى
       أسلاك النقاط والدخول والخصم كما هي؛ وClaude Code وضعٌ يُختار كبقيّة الأوضاع. */
    { id:'agent', ar:'الوكيل', en:'Agent', ic:'👑', agent:true, owner:true, bottom:true },
    { id:'cc',    ar:'Claude Code', en:'Claude Code', ic:'🧑‍💻', owner:true, bottom:true }
    /* v-model-chip: اختيار النموذج مؤشّر في الشريط نفسه (Sonnet/Opus) — انظر buildBottomBar. */
  ];
  window.__omMode = null;
  /* aiapp_claude_model يستعمل المعرّف الكامل (claude-opus-5)، وaiapp_agent_model
     يستعمل المفتاح القصير (opus-5) — نضبط الاثنين معًا. */
  function curModel(){ try{ return /^claude-opus-5(?:-5)?$/.test(localStorage.getItem('aiapp_claude_model') || '') ? 'opus' : 'sonnet'; }catch(e){ return 'sonnet'; } }
  function setModel(which){
    try{
      if(which === 'opus'){ localStorage.setItem('aiapp_claude_model','claude-opus-5-5'); localStorage.setItem('aiapp_agent_model','opus-5-5'); } /* v-models-latest: Opus 5.5 */
      else { localStorage.setItem('aiapp_claude_model','claude-sonnet-5'); localStorage.setItem('aiapp_agent_model','sonnet-5'); }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:38'); /* guard-ok: التخزين المحلّيّ قد يكون مقفلًا */ }
    try{ if(window.claudeModelSync) window.claudeModelSync(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:39'); /* guard-ok */ }
    try{ if(window.omModelChipSync) window.omModelChipSync(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:40'); /* guard-ok */ }
  }
  function modelName(){ return curModel() === 'opus' ? 'Opus 5.5' : 'Sonnet 5'; }
  function isOwner(){ try{ return String((window.authGet && window.authGet('aiapp_username')) || '').trim().toLowerCase() === 'omran'; }catch(e){ return false; } }
  var stickyTried = false;
  function refreshOwnerItems(){
    try{
      var on = isOwner();
      var items = document.querySelectorAll('.omModeItem[data-owner="1"]');
      for(var i = 0; i < items.length; i++) items[i].style.display = on ? '' : 'none';
      /* v-img-cards: «دمج نانو + GPT» يبقى بعد إعادة فتح التطبيق للمالك حتّى يُزال بـ× */
      /* مراجعة: مرّة واحدة لكلّ تحميل (لا يغلق قائمة + ولا يعود بعد ×)، وخلال ٣ ساعات فقط — لا نصّ عاديّ يصير عمل صور مدفوعًا بعد أيّام */
      try{ if(on && !stickyTried){ stickyTried = true; var sv = String(localStorage.getItem('omStickyMode') || '').split('|'); if(!window.__omMode && sv[0] === 'image_mix' && Date.now() - (+sv[1] || 0) < 3 * 3600000) pick('image_mix', true); } } /* بلا تركيز: لا لوحة مفاتيح عند فتح التطبيق */catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:52'); /* guard-ok: تخزين محجوب = بلا تذكّر */ }
      var bar = document.getElementById('omBottomBar');
      if(bar) bar.style.display = on ? 'flex' : 'none';
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:55'); /* guard-ok: optional owner items */ }
  }
  /* v-bottom-bar: شريط أسفل الصندوق يجمع الوكيل + Claude Code + مؤشّر النموذج (نفس فكرة
     قائمة نماذج Claude Code التي أشار إليها المالك) — للمالك وحده، ظاهر دائمًا. */
  var CHIP_CSS = 'display:inline-flex; align-items:center; gap:5px; background:none; border:none; color:var(--muted,#9a958a); font-size:12px; font-weight:600; cursor:pointer; padding:3px 8px; border-radius:8px; line-height:1;';
  function buildBottomBar(){
    try{
      // المضيف = #inputbar (عمود مرن ظاهر دائمًا: ترحيب ومحادثة، حاسوب وجوّال) كي
      // لا يختفي الشريط أثناء المحادثة كما يحدث في #omranBelowComposer (ترحيب فقط).
      var host = document.getElementById('inputbar');
      if(!host || document.getElementById('omBottomBar')) return;
      // v-one-arrow (أمر عمران «الكل في سهم واحد»): زرّ واحد بسهم يفتح قائمة واحدة فيها
      // الوكيل + Claude Code + النموذج (Opus/Sonnet) — بلا شرائح متفرّقة ولا إيموجي.
      var bar = document.createElement('div');
      bar.id = 'omBottomBar';
      bar.style.cssText = 'align-self:flex-end; margin-top:-2px; display:' + (isOwner() ? 'inline-flex' : 'none') + '; align-items:center; justify-content:flex-end;';

      var wrap = document.createElement('div');
      wrap.id = 'omModelWrap';
      wrap.style.cssText = 'position:relative; display:inline-flex; align-items:center;';
      var chip = document.createElement('button');
      chip.id = 'omModelChip'; chip.type = 'button';
      chip.title = AR ? 'المزوّد والنموذج' : 'Provider & model';
      chip.style.cssText = CHIP_CSS;
      chip.innerHTML = '<span class="omModelName"></span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
      var pop = document.createElement('div');
      pop.id = 'omModelPopup';
      pop.style.cssText = 'display:none; position:absolute; bottom:calc(100% + 6px); inset-inline-end:0; z-index:2200; max-height:70vh; overflow-y:auto; background:var(--panel,#161513); border:1px solid var(--border,rgba(255,255,255,.12)); border-radius:12px; box-shadow:0 12px 34px rgba(0,0,0,.5); padding:5px; min-width:210px;';
      function agentLabel(){ try{ if(typeof t === 'function'){ var v = t('premiumToggleLabel'); if(v && v !== 'premiumToggleLabel') return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:83'); /* i18n لم يجهز — الاحتياط */ } return AR ? 'الوكيل' : 'Agent'; }

      /* v-provider-arrow (أمر عمران «كل المزودين ٩، كل شركة تفتح موديلاتها»): قائمة
         متداخلة للمالك وحده — كلّ مزوّد يفتح موديلاته، والاختيار يضبط aiapp_provider +
         مفتاح موديل المزوّد (عبر omranPickProviderModel). المعرّفات من إعدادات التطبيق نفسها. */
      /* v-prov-order (أمر المالك ٣ أكتوبر «رتب المزودين وتنظمهم صح»): ثلاث مجموعات بخطّ رفيع بينها — الأساسيّة، ثمّ
         المفتوحة والسريعة، ثمّ البحث والوسيط — وكلّ اسم بصيغة واحدة «الاسم · الشركة» (كانت «كلود» و«جوجل جيميني» بين
         أسماء لاتينيّة). Kimi جديد (v-kimi): مسار Moonshot المباشر بمفتاح المالك، ومعرّفاته بلا بادئة كـGroq. */
      var PROVS = [
        /* v-grok-first (المالك ١٣ أكتوبر «نفسك انته لي كل المزودين واهم واحد كروك»): كروك أوّل المجموعة الأساسيّة. */
        { grp:1, key:'openrouter', name:'OpenRouter',               or:true, store:'aiapp_openrouter_model', def:'x-ai/grok-4.6',            models:[['x-ai/grok-4.6','Grok 4.6'],['x-ai/grok-4.20','Grok 4.20'],['qwen/qwen3.6-27b','Qwen 3.6 27B']] },
        /* v-owner-claude-all (أمر عمران ١٠ أكتوبر، لقطة منتقي تطبيق Claude): كلّ نماذج Claude — الأربعة الرئيسيّة ثمّ «نماذج أخرى»
           (العنصر الثالث 1)، وصفّ «الجهد» بينهما (effort). الافتراضيّ للمالك Opus 5.5 (الخادم يطبّقه حين لا اختيار). */
        { grp:1, key:'claude',     name:'Claude · Anthropic',      store:'aiapp_claude_model',     def:'claude-opus-5-5',     effort:true, models:[['claude-opus-5-6','Opus 5.6'],['claude-sonnet-5-6','Sonnet 5.6'],['claude-opus-5-5','Opus 5.5'],['claude-fable-5-1','Fable 5.1'],['claude-sonnet-5-5','Sonnet 5.5'],['claude-haiku-5-5','Haiku 5.5'],['claude-haiku-4-5','Haiku 4.5',1],['claude-sonnet-5','Sonnet 5',1],['claude-opus-5','Opus 5',1],['claude-fable-5','Fable 5',1],['claude-opus-4-8','Opus 4.8',1],['claude-opus-4-7','Opus 4.7',1],['claude-opus-4-6','Opus 4.6',1],['claude-sonnet-4-6','Sonnet 4.6',1]] },
        /* v-provider-models/v-openai-pick: المعرّفات هنا هي نفسها التي يرسلها الخادم؛
           والمالك وحده يأخذ القائمة الحيّة التي يملكها مفتاحه من /api/ai?action=models. */
        /* v-owner-gpt-all (أمر عمران «بعد الانثروبك GPT — نفس الموضوع»): موديلات OpenAI النشطة من صفحاتها الرسميّة (١١ أكتوبر) —
           الرئيسيّة مجموعة OpenAI «Flagship» (Astra · 6.1 Sol · 6 Luna) ثمّ «نماذج أخرى»، وصفّ الجهد. القائمة الحيّة لا تستبدلها (effort). */
        { grp:1, key:'openai',     name:'GPT · OpenAI',             or:true, store:'aiapp_model',            def:'openai/gpt-6-sol',            odef:'openai/gpt-6-astra', effort:true, models:[['openai/gpt-6-astra','GPT-6 Astra'],['openai/gpt-6.1-sol','GPT-6.1 Sol'],['openai/gpt-6-luna','GPT-6 Luna'],['openai/gpt-6-sol','GPT-6 Sol',1],['openai/gpt-5.6-sol','GPT-5.6 Sol',1],['openai/gpt-5.6-terra','GPT-5.6 Terra',1],['openai/gpt-5.6-luna','GPT-5.6 Luna',1],['openai/gpt-5.5','GPT-5.5',1],['openai/gpt-5.4','GPT-5.4',1],['openai/gpt-5.4-mini','GPT-5.4 Mini',1],['openai/gpt-5.2','GPT-5.2',1]] },
        { grp:1, key:'gemini',     name:'Gemini · Google', or:true, store:'aiapp_gemini_model', def:'google/gemini-3.8-flash', models:[['google/gemini-3.8-flash','Gemini 3.8 Flash']] },
        { grp:2, key:'kimi',       name:'Kimi · Moonshot',          or:true, direct:true, store:'aiapp_kimi_model',       def:'moonshotai/kimi-k3',        models:[['moonshotai/kimi-k3','Kimi K3'],['moonshotai/kimi-k2.6','Kimi K2.6']] }, // v-kimi-feed: معرّفات ببادئة الوسيط كي يصل اختيار المالك في مسار OpenRouter (OR_VENDOR: moonshotai)؛ المسار المباشر يقصّها (oa-direct)
        { grp:2, key:'deepseek',   name:'DeepSeek',                 or:true, store:'aiapp_deepseek_model',   def:'deepseek/deepseek-v4-pro',     models:[['deepseek/deepseek-v4-pro','DeepSeek V4 Pro']] },
        { grp:2, key:'mistral',    name:'Mistral',                  or:true, store:'aiapp_mistral_model',    def:'mistralai/mistral-medium-3-5', models:[['mistralai/mistral-medium-3-5','Mistral Medium 3.5']] },
        /* v-owner-solo: Groq أوقف Llama 4 Maverick (٩ مارس) والذي يجيب فعلًا عند Groq هو GPT-OSS 120B (GROQ_ALIAS في oa-direct) — القائمة تسمّيه */
        { grp:2, key:'groq',       name:'Groq',                     or:true, direct:true, store:'aiapp_groq_model',       def:'openai/gpt-oss-120b',         models:[['openai/gpt-oss-120b','GPT-OSS 120B']] },
        { grp:3, key:'perplexity', name:'Perplexity',               store:'aiapp_perplexity_model', def:'sonar',               models:[['sonar','Sonar'],['sonar-pro','Sonar Pro'],['sonar-reasoning-pro','Sonar Reasoning Pro']] },
        { grp:3, key:'cohere',     name:'Cohere',                   or:true, store:'aiapp_cohere_model',     def:'cohere/command-a',            models:[['cohere/command-a','Command A']] }
      ];
      /* v-owner-gpt-all (مراجعة): اختيار GPT محفوظ من القائمة الحيّة القديمة وليس في المنسّقة يُضاف لـ«نماذج أخرى» باسمه —
         كان يُرسل ولا يظهر في الشريحة ولا يُعلَّم ولا يُعاد اختياره. */
      try{ for(var pi=0;pi<PROVS.length;pi++){ var pp = PROVS[pi], psv = pp.or && pp.effort ? (localStorage.getItem(pp.store) || '') : '';
        if(psv && psv.indexOf('/') > 0 && !pp.models.some(function(m){ return m[0] === psv; })) pp.models.push([psv, psv.split('/')[1], 1]); } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:114'); /* guard-ok: تخزين محجوب */ }
      function curProv(){ try{ return localStorage.getItem('aiapp_provider') || (isOwner() ? 'openrouter' : 'openai'); }catch(e){ return isOwner() ? 'openrouter' : 'openai'; } } /* v-grok-first: المالك بلا اختيار = كروك */
      function provOf(k){ for(var i=0;i<PROVS.length;i++) if(PROVS[i].key===k) return PROVS[i]; return null; }
      /* v-owner-gpt-all (أمر المالك ١١ أكتوبر «Astra»): odef = افتراضيّ المالك وحده (GPT-6 Astra)؛ غير المالك على def كما كان (طلبه لا يتغيّر). */
      function ownDef(){ try{ return typeof omranOwnerUi === 'function' && !!omranOwnerUi(); }catch(e){ return false; } }
      function curModelId(pv){ try{ var v = localStorage.getItem(pv.store) || ''; if(pv.or && !pv.direct && v && v.indexOf('/') === -1) v = ''; if(pv.key === 'openrouter' && v && !pv.models.some(function(m){ return m[0] === v; })) v = ''; if(pv.key === 'groq' && /^meta-llama\/llama-4-/.test(v)) v = ''; /* v-owner-solo: موديل Groq المتقاعد المحفوظ = الافتراضيّ الحيّ */ /* v-prov-or-unique: اختيار قديم مكرّر (Claude/GPT عبر الوسيط) لا يبقى خفيًّا */ /* v-provider-models: معرّف قديم بلا بادئة = الافتراضيّ؛ v-owner-direct: Groq معرّفاته من Groq نفسه وبعضها بلا بادئة */ return v || ((pv.odef && ownDef()) ? pv.odef : pv.def); }catch(e){ return pv.def; } }
      /* v-provider-models: العميل يرسل الموديل المختار لكلّ مزوّد على وسيط OpenRouter (كلود له claudeModelGet). */
      window.omranModelFor = function(k){ try{ var pv = provOf(k); return (pv && pv.or) ? curModelId(pv) : ''; }catch(e){ return ''; } };
      /* v-oa-models (لقطة «فحص النظام» ٢٣ سبتمبر: gpt-6-luna-pro ×4): الخادم رفض الموديل المختار (غير موجود أو لا يملكه
         المفتاح) ورجع للافتراضيّ — يُمسح من الاختيار المحفوظ لهذا المزوّد إن كان هو نفسه، فلا يُرسل مع كلّ رسالة بعدها.
         اختيار آخر صالح لا يُمسّ. */
      window.omranForgetModel = function(k, id){
        try{ var pv = provOf(k); if(!pv || !id) return false;
          /* افتراضيّ المالك (odef) رفضه المفتاح ولا اختيار محفوظ = يُثبَّت الافتراضيّ العامّ فلا يُجرَّب الميّت في كلّ رسالة */
          if(!localStorage.getItem(pv.store) && pv.odef && String(id) === pv.odef){ localStorage.setItem(pv.store, pv.def); try{ refresh(); }catch(e3){ typeof __swallow === 'function' && __swallow(e3, 'modes:128'); /* guard-ok */ } return true; }
          if((localStorage.getItem(pv.store) || '') !== String(id)) return false;
          localStorage.removeItem(pv.store); try{ refresh(); }catch(e2){ typeof __swallow === 'function' && __swallow(e2, 'modes:130'); /* guard-ok: الشريط لم يُبنَ بعد */ } return true; }
        catch(e){ return false; /* guard-ok: بلا تخزين يبقى الرجوع للافتراضيّ على الخادم */ }
      };
      /* v-chip-func-name (أمر المالك ٢٣ سبتمبر «أبدله باسم وظيفي»): الشريحة تحت صندوق الكتابة كانت تعرض اسم النموذج
         («Sonnet 5»، «GPT-5.6 Terra») — صارت اللقب الوظيفيّ للمزوّد المختار (الكينج/السريع/العميق، مفاتيح provNick* بـ١٤ لغة،
         نفس خريطة PROVIDER_NICK_KEYS في app-05). القائمة المنسدلة تبقى بأسماء النماذج (أمر المالك «كلّ واحد وموديله بالضبط»). */
      var NICK = { claude:'provNickKing', gemini:'provNickFast', groq:'provNickFast', mistral:'provNickFast', openai:'provNickDeep', deepseek:'provNickDeep', perplexity:'provNickDeep', cohere:'provNickDeep', openrouter:'provNickDeep', kimi:'provNickDeep' /* v-kimi */ };
      var NICK_FB = { provNickKing:(AR?'الكينج':'The King'), provNickFast:(AR?'السريع':'The Fast'), provNickDeep:(AR?'العميق':'The Deep') };
      function curProvFuncLabel(){ var k = NICK[curProv()] || 'provNickDeep'; try{ if(typeof t === 'function'){ var v = t(k); if(v && v !== k) return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:138'); /* guard-ok: i18n لم يجهز — الاحتياط */ } return NICK_FB[k]; }
      /* v-chip-own-name (أمر المالك ٤ أكتوبر «المزوّدين اللي تحت… أريد كلّ واحد واسمه»): الشريط للمالك وحده، واللقب الوظيفيّ
         كان يجمع ستّة مزوّدين تحت «العميق» وثلاثة تحت «السريع» — فأيّ اختيار يظهر بالكلمة نفسها. صارت الشريحة باسم المزوّد
         المختار نفسه (الجزء الأوّل من اسمه في القائمة: Claude، GPT، Kimi، DeepSeek…)، وصفّ الوسيط باسم موديله (Grok/Qwen). */
      var OR_NAMES = { 'x-ai/':'Grok', 'qwen/':'Qwen' };
      function curProvName(){
        var pv = provOf(curProv()); if(!pv) return curProvFuncLabel();
        if(pv.key === 'openrouter'){ var mid = curModelId(pv); for(var pre in OR_NAMES){ if(mid.indexOf(pre) === 0) return OR_NAMES[pre]; } }
        /* v-chip-model (المالك ٤ أكتوبر «كلاود ١ و٢ و٣… شو عرفني أيّ كلاود اختار وكلهم بالمثل»): اسم المزوّد وحده لا يفرّق
           بين موديلاته — الشريحة تحمل الموديل المختار نفسه: «Claude Opus 5.5»، «GPT-6 Sol»، «Groq Llama 4 Maverick». */
        var nm = pv.name.split(' · ')[0], cm = curModelId(pv), ml = '';
        for(var i=0;i<pv.models.length;i++){ if(pv.models[i][0] === cm){ ml = pv.models[i][1]; break; } }
        if(!ml) return nm;
        return ml.toLowerCase().indexOf(nm.toLowerCase()) === 0 ? ml : nm + ' ' + ml;
      }

      var ROW = 'display:block; width:100%; background:none; border:none; color:var(--text,#eee); font-size:13px; font-weight:600; text-align:start; padding:9px 12px; border-radius:8px; cursor:pointer;';
      function optRow(act, label, key){ var a = key ? ' data-i18n="' + key + '"' : ''; return '<button type="button" class="omModelOpt" data-act="' + act + '" style="' + ROW + '"><span' + a + '>' + label + '</span></button>'; }
      var divider = '<div style="height:1px; margin:5px 6px; background:var(--border,rgba(255,255,255,.12));"></div>';
      /* v-owner-claude-all: نصوص المنتقي الجديدة بمفاتيح ترجمة (١٤ لغة) واحتياط عربيّ/إنجليزيّ إن لم يجهز i18n. */
      function tr(key, ar, en){ try{ if(typeof t === 'function'){ var v = t(key); if(v && v !== key) return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:158'); /* guard-ok: i18n لم يجهز — الاحتياط */ } return AR ? ar : en; }
      var EFFORT_OPTS = [['', 'effortAuto', 'تلقائي', 'Auto'], ['low', 'effortLow', 'منخفض', 'Low'], ['medium', 'effortMedium', 'متوسّط', 'Medium'], ['high', 'effortHigh', 'عالٍ', 'High'], ['xhigh', 'effortExtra', 'إضافيّ', 'Extra'], ['max', 'effortMax', 'أقصى', 'Max']];
      function effortLabel(v){ for(var i=0;i<EFFORT_OPTS.length;i++){ if(EFFORT_OPTS[i][0] === v) return tr(EFFORT_OPTS[i][1], EFFORT_OPTS[i][2], EFFORT_OPTS[i][3]); } return tr('effortAuto', 'تلقائي', 'Auto'); }
      var SUB = ROW + ' display:flex; align-items:center; justify-content:space-between; gap:8px; font-weight:500; opacity:.9;';
      function modelBtn(p, m){ return '<button type="button" class="omProvModel" data-prov="' + p.key + '" data-store="' + p.store + '" data-model="' + m[0] + '" style="' + ROW + ' font-weight:500; opacity:.9;">' + m[1] + '</button>'; }
      function provsHTML(){
        var out = '';
        for(var i=0;i<PROVS.length;i++){ var p = PROVS[i];
          if(i && p.grp !== PROVS[i-1].grp) out += divider; // v-prov-order: خطّ رفيع بين المجموعات
          out += '<button type="button" class="omProvHead" data-prov="' + p.key + '" style="' + ROW + ' display:flex; align-items:center; justify-content:space-between; gap:8px;"><span>' + p.name + '</span><span class="omProvChev" style="color:var(--muted,#9a958a); font-size:11px;">▸</span></button>';
          out += '<div class="omProvModels" data-for="' + p.key + '" hidden style="padding-inline-start:10px;">';
          var more = '';
          for(var j=0;j<p.models.length;j++){ if(p.models[j][2] === 1) more += modelBtn(p, p.models[j]); else out += modelBtn(p, p.models[j]); }
          /* v-owner-claude-all: «الجهد» تحت الرئيسيّة كمنتقي Claude، ثمّ «نماذج أخرى» مطويّة — صناديق فرعيّة بأصناف خاصّة كي لا يطويها رأس المزوّد. */
          if(p.effort){
            out += '<button type="button" class="omEffortHead" data-for="' + p.key + '" style="' + SUB + '"><span data-i18n="effortLabel">' + tr('effortLabel', 'الجهد', 'Effort') + '</span><span style="display:flex; align-items:center; gap:8px;"><span class="omEffortVal" style="color:var(--muted,#9a958a); font-size:12px;"></span><span class="omEffortChev" style="color:var(--muted,#9a958a); font-size:11px;">▸</span></span></button>';
            out += '<div class="omEffortBox" data-for="' + p.key + '" hidden style="padding-inline-start:10px;">';
            for(var k=0;k<EFFORT_OPTS.length;k++){ out += '<button type="button" class="omEffortOpt" data-effort="' + EFFORT_OPTS[k][0] + '" style="' + ROW + ' font-weight:500; opacity:.9;"><span data-i18n="' + EFFORT_OPTS[k][1] + '">' + tr(EFFORT_OPTS[k][1], EFFORT_OPTS[k][2], EFFORT_OPTS[k][3]) + '</span></button>'; }
            out += '</div>';
          }
          if(more){
            out += '<button type="button" class="omMoreHead" data-for="' + p.key + '" style="' + SUB + '"><span data-i18n="otherModelsLabel">' + tr('otherModelsLabel', 'نماذج أخرى', 'Other models') + '</span><span class="omMoreChev" style="color:var(--muted,#9a958a); font-size:11px;">▸</span></button>';
            out += '<div class="omProvMore" data-for="' + p.key + '" hidden style="padding-inline-start:10px;">' + more + '</div>';
          }
          out += '</div>';
        }
        return out;
      }
      /* v-cc-remove (طلب المالك «شيله عشان ما يلخبط»): أُزيل زرّ «Claude Code» المربوط
         بجسر Railway المكسور — الوكيل يملك صلاحيات Claude Code الكاملة عبر GitHub Actions. */
      /* v-mini-entry: رجع البند بعد أن صار الجسر «كلاود المصغّر» (متصفّح وصوت) — بلا البند لا باب إليه من التطبيق. */
      function renderPop(){ pop.innerHTML = optRow('cc', 'Claude Code') + divider + optRow('agent', agentLabel(), 'premiumToggleLabel') + divider + provsHTML(); }
      // v-perf-idle-timers: الميزة كلّها «للمالك وحده» (bar.style.display أعلاه none لغير المالك، وpop
      // داخله فلا يُرى أبدًا) لكنّ renderPop() كانت تُستدعى فورًا للجميع — بناء DOM كامل لتسعة مزوّدين
      // وعشرات الأزرار غير مستخدَم أصلًا. الآن تُبنى فقط للمالك؛ لا فرق مرئيّ لغير المالك (كان مخفيًّا دومًا).
      /* v-owner-gpt-all: مرّة واحدة على جهاز المالك — اختيار GPT المحفوظ قبل اليوم يُمسح فيسري Astra (أمره ١١ أكتوبر)، وما يختاره بعدها يبقى */
      if(isOwner()){ try{ if(!localStorage.getItem('aiapp_owner_astra_v1')){ localStorage.removeItem('aiapp_model'); localStorage.setItem('aiapp_owner_astra_v1', '1'); } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:193'); /* guard-ok: تخزين محجوب */ } }
      if(isOwner()) renderPop(); /* v-claude-back (المالك ١٧ أكتوبر «خلهم مكانهم… رجعهم نفس ماكانو»): صفوف Claude رجعت للمنتقي؛ الإيقاف في الخادم وحده (OWNER_CLAUDE_CHAT) */
      /* v-provider-models: القائمة الحيّة من الخادم تُلحق بالافتراضيّ الثابت؛ OpenAI يرتّب الثلاثة العامّة أولًا. */
      if(isOwner()){
        try{
          fetch('/api/ai?action=models', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ token: (window.authGet && window.authGet('aiapp_auth_token')) || '' }) })
            .then(function(r){ return r.ok ? r.json() : null; })
            .then(function(d){
              if(!d || !d.models) return;
              var changed = false;
              for(var i=0;i<PROVS.length;i++){ var p = PROVS[i]; var L = d.models[p.key];
                if(!p.or || p.effort || !L || !L.length) continue; /* v-owner-gpt-all: القائمة المنسّقة (بمجموعتيها وجهدها) لا تُستبدل بالحيّة */
                var has = false; for(var j=0;j<L.length;j++){ if(L[j][0] === p.def) has = true; }
                var defLabel = p.def; for(j=0;j<p.models.length;j++){ if(p.models[j][0] === p.def){ defLabel = p.models[j][1]; break; } }
                p.models = (has ? [] : [[p.def, defLabel]]).concat(L); changed = true;
              }
              if(changed){ renderPop(); refresh(); }
            }).catch(function(){ /* guard-ok: القائمة الحيّة تحسينيّة — الافتراضيّ الثابت يبقى */ });
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:211'); /* guard-ok */ }
      }
      wrap.appendChild(pop); wrap.appendChild(chip);
      bar.appendChild(wrap);
      // v-model-under-send (طلب المالك): الشريط تحت صندوق الكتابة مباشرة (جهة زرّ الإرسال)
      // لا أسفل كلّ شيء — نضعه بعد صفّ الملحّن مباشرةً كي يتبع الصندوق.
      var __row = document.getElementById('composerRow');
      if(__row && __row.parentNode === host && __row.nextSibling){ host.insertBefore(bar, __row.nextSibling); }
      else { host.appendChild(bar); }

      var INK = 'var(--text,#eee)';
      /* v-chip-selected (تدقيق ١٨–١٩ أكتوبر): المختار كان بلون var(--accent) وحده — #6b7280 في الأسود، أبهت من النصّ فبدا معطّلًا.
         صار بلون النصّ نفسه وخطّ عريض وخلفيّة رماديّة خفيفة (تُرى في الأسود والعاجيّ) وaria-current وعلامة ✓. */
      function mark(el, on, w0){
        el.style.color = INK; el.style.fontWeight = on ? '700' : w0; el.style.background = on ? 'rgba(127,127,127,.18)' : 'none';
        if(on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
        var host = el.classList.contains('omProvHead') ? (el.firstElementChild || el) : el; /* الرأس: بجانب الاسم لا بعد السهم */
        var ck = el.querySelector('.omSelCk');
        if(on && !ck){ ck = document.createElement('span'); ck.className = 'omSelCk'; ck.setAttribute('aria-hidden', 'true'); ck.style.cssText = 'margin-inline-start:8px; font-weight:700;'; ck.textContent = '✓'; host.appendChild(ck); }
        else if(!on && ck) ck.remove();
      }
      function refresh(){
        var nm = wrap.querySelector('.omModelName');
        if(nm) nm.textContent = (window.__omMode === 'cc') ? 'Claude Code' : (window.__agentModeOn === true && curProv() === 'claude') /* v-prov-self: الوكيل يعمل مع Claude وحده؛ غيره يردّ بنفسه فاسمه هو */ ? agentLabel() : curProvName();
        try{
          var ccOn = window.__omMode === 'cc', ccRow = pop.querySelector('.omModelOpt[data-act="cc"]'); if(ccRow) mark(ccRow, ccOn, '600');
          var pk = curProv(); var pv = provOf(pk); var mid = pv ? curModelId(pv) : '';
          var heads = pop.querySelectorAll('.omProvHead'); for(var i=0;i<heads.length;i++){ mark(heads[i], !ccOn && heads[i].getAttribute('data-prov') === pk, '600'); }
          var ms = pop.querySelectorAll('.omProvModel'); for(i=0;i<ms.length;i++){ mark(ms[i], !ccOn && ms[i].getAttribute('data-prov') === pk && ms[i].getAttribute('data-model') === mid, '500'); }
          /* v-prov-self (١): «الوكيل مع Claude وحده» — صفّه يظهر معه وحده ويُعلَّم حين يعمل؛ مع غيره كان نقره يُطلق «الوكيل شغّال» بلا وكيل */
          var ag = pop.querySelector('.omModelOpt[data-act="agent"]');
          if(ag){ var agOk = pk === 'claude'; ag.style.display = agOk ? 'block' : 'none'; mark(ag, agOk && window.__agentModeOn === true, '600');
            var agDiv = ag.nextElementSibling; if(agDiv && !agDiv.className) agDiv.style.display = agOk ? '' : 'none'; }
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:243'); /* guard-ok */ }
        /* v-owner-claude-all + v-owner-gpt-all: صفّ الجهد لكلّ مزوّد يتبع موديله المحفوظ — موديل بلا جهد يُخفي الصفّ، ومستوى ينزل عند
           الموديل (Extra على Opus/Sonnet 4.6، Max على GPT-5.5/5.4/5.2) يُخفى؛ والقيمة المعروضة هي المرسَلة فعلًا. */
        try{
          var ehs = pop.querySelectorAll('.omEffortHead');
          for(var h=0;h<ehs.length;h++){
            var eh = ehs[h], ek = eh.getAttribute('data-for'), eb = pop.querySelector('.omEffortBox[data-for="' + ek + '"]');
            var epv = provOf(ek), cm = epv ? curModelId(epv) : '';
            var isG = ek === 'openai', forFn = isG ? window.gptEffortFor : window.claudeEffortFor;
            var sv = isG ? (window.gptEffortSaved ? window.gptEffortSaved() : '') : (window.claudeEffortSaved ? window.claudeEffortSaved() : '');
            var ok = !!(forFn && forFn(cm, 'low'));
            eh.style.display = ok ? 'flex' : 'none'; if(!ok && eb){ eb.hidden = true; var ec3 = eh.querySelector('.omEffortChev'); if(ec3) ec3.textContent = '▸'; }
            var ev = forFn ? forFn(cm, sv) : '';
            var vl = eh.querySelector('.omEffortVal'); if(vl) vl.textContent = effortLabel(ev);
            var eo = eb ? eb.querySelectorAll('.omEffortOpt') : []; for(var q=0;q<eo.length;q++){ var v = eo[q].getAttribute('data-effort'); mark(eo[q], v === ev, '500'); eo[q].style.display = (v && forFn && forFn(cm, v) !== v) ? 'none' : 'block'; }
          }
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:259'); /* guard-ok: صفّ الجهد تحسينيّ */ }
      }
      function setAgent(on){ if((window.__agentModeOn === true) !== on){ var tg = document.getElementById('btnPremiumToggle'); if(tg) tg.click(); } }
      function collapseAll(){ var g = pop.querySelectorAll('.omProvModels, .omProvMore, .omEffortBox'); for(var i=0;i<g.length;i++) g[i].hidden = true; var c = pop.querySelectorAll('.omProvChev, .omMoreChev, .omEffortChev'); for(i=0;i<c.length;i++) c[i].textContent = '▸'; }

      chip.addEventListener('click', function(e){ e.stopPropagation(); var showing = pop.style.display !== 'none'; if(!showing && !pop.firstChild && isOwner()) renderPop(); /* v-pop-after-login: الدخول بعد التحميل كان يترك القائمة فارغة حتّى التحديث */ pop.style.display = showing ? 'none' : 'block'; if(!showing){ collapseAll(); refresh(); } });
      pop.addEventListener('click', function(e){
        var mo = e.target.closest('.omModelOpt');
        if(mo){ e.stopPropagation(); var act = mo.getAttribute('data-act');
          if(act === 'agent'){ if(curProv() !== 'claude'){ pop.style.display = 'none'; return; } /* v-prov-self: لا وكيل مع غير Claude */
            var willOn = !(window.__agentModeOn === true); if(willOn && window.__omMode === 'cc') pick(null); setAgent(willOn); }
          else if(act === 'cc'){ if(window.__omMode === 'cc') pick(null); else { setAgent(false); pick('cc'); } }
          refresh(); pop.style.display = 'none'; return;
        }
        /* v-owner-claude-all: «نماذج أخرى» و«الجهد» صناديق فرعيّة داخل صندوق المزوّد — تُفتح وتُطوى بلا طيّ صندوقه. */
        var mh = e.target.closest('.omMoreHead');
        if(mh){ e.stopPropagation(); var mb = pop.querySelector('.omProvMore[data-for="' + mh.getAttribute('data-for') + '"]'); if(mb){ mb.hidden = !mb.hidden; var mc = mh.querySelector('.omMoreChev'); if(mc) mc.textContent = mb.hidden ? '▸' : '▾'; } return; }
        var ehd = e.target.closest('.omEffortHead');
        if(ehd){ e.stopPropagation(); var ebx = pop.querySelector('.omEffortBox[data-for="' + ehd.getAttribute('data-for') + '"]'); if(ebx){ ebx.hidden = !ebx.hidden; var ec = ehd.querySelector('.omEffortChev'); if(ec) ec.textContent = ebx.hidden ? '▸' : '▾'; } return; }
        var eopt = e.target.closest('.omEffortOpt');
        if(eopt){ e.stopPropagation(); var ebx2 = eopt.closest('.omEffortBox'), efor = ebx2 ? ebx2.getAttribute('data-for') : 'claude';
          try{ var setFn = (efor === 'openai') ? window.gptEffortSet : window.claudeEffortSet; if(setFn) setFn(eopt.getAttribute('data-effort') || ''); }catch(e4){ typeof __swallow === 'function' && __swallow(e4, 'modes:280'); /* guard-ok */ }
          if(ebx2) ebx2.hidden = true; var ehd2 = pop.querySelector('.omEffortHead[data-for="' + efor + '"]'), ec2 = ehd2 && ehd2.querySelector('.omEffortChev'); if(ec2) ec2.textContent = '▸'; refresh(); return; }
        var head = e.target.closest('.omProvHead');
        if(head){ e.stopPropagation(); var key = head.getAttribute('data-prov'); var box = pop.querySelector('.omProvModels[data-for="' + key + '"]'); var open = box && !box.hidden; collapseAll(); if(box){ box.hidden = open; head.querySelector('.omProvChev').textContent = open ? '▸' : '▾'; } return; }
        var pm = e.target.closest('.omProvModel');
        if(pm){ e.stopPropagation();
          var prov = pm.getAttribute('data-prov'), store = pm.getAttribute('data-store'), model = pm.getAttribute('data-model');
          setAgent(false); if(window.__omMode === 'cc') pick(null);
          // موديل الوكيل يُزامَن مع Opus/Sonnet فقط (الوكيل يدعمهما)؛ Haiku/Fable موديلا محادثة.
          if(prov === 'claude'){ if(model === 'claude-opus-5-5') setModel('opus'); else if(model === 'claude-sonnet-5') setModel('sonnet'); }
          try{ if(window.omranPickProviderModel) window.omranPickProviderModel(prov, store, model); }catch(e2){ typeof __swallow === 'function' && __swallow(e2, 'modes:290'); /* guard-ok */ }
          try{ if(prov === 'claude' && window.claudeModelSync) window.claudeModelSync(); }catch(e3){ typeof __swallow === 'function' && __swallow(e3, 'modes:291'); /* guard-ok */ }
          refresh(); pop.style.display = 'none'; return;
        }
      });
      document.addEventListener('click', function(){ try{ pop.style.display = 'none'; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:295'); /* guard-ok */ } });
      window.omModelChipSync = refresh;
      window.omBottomSync = refresh;
      refresh();
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:299'); /* guard-ok: الشريط السفليّ تحسينيّ */ }
  }
  var chipWrap, popup, ta;
  /* v-modes-i18n (شكوى المالك ٢٩ أغسطس): البنود كانت تُبنى مرة واحدة بلغة
     لحظة التحميل (عربي غالبًا) ولا تتبدل مع اللغة — الآن مفاتيح ترجمة
     تُقرأ حيًّا وتُوسم data-i18n فيعيد مبدّل اللغة ترجمتها. */
  var MODE_KEYS = { image:'modeCreateImage', web:'modeWebSearch', think:'modeThinkDeeper' };
  function lbl(m){
    try{
      if(MODE_KEYS[m.id] && typeof t === 'function'){ var v = t(MODE_KEYS[m.id]); if(v && v !== MODE_KEYS[m.id]) return v; }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:309'); /* i18n لم يجهز بعد — الاحتياط أدناه */ }
    return AR ? m.ar : m.en;
  }
  function build(){
    var box = document.getElementById('composerBox');
    ta      = document.getElementById('prompt');
    popup   = document.getElementById('plusToolsPopup');
    if(!box || !ta || !popup || document.getElementById('omModeChip')) return;
    chipWrap = document.createElement('div');
    chipWrap.id = 'omModeChip';
    chipWrap.style.display = 'none';
    box.insertBefore(chipWrap, ta);
    var anchor = popup.firstChild;
    MODES.forEach(function(m){
      if(m.bottom) return; // الوكيل وClaude Code في الشريط السفليّ لا في قائمة «+»
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn omModeItem'; b.setAttribute('data-mode', m.id);
      b.title = lbl(m);
      if(MODE_KEYS[m.id]) b.setAttribute('data-i18n-title', MODE_KEYS[m.id]);
      b.innerHTML = '<span class="omModeIc">' + m.ic + '</span><span class="btnLabel"' + (MODE_KEYS[m.id] ? ' data-i18n="' + MODE_KEYS[m.id] + '"' : '') + '>' + lbl(m) + '</span>';
      if(m.owner){ b.setAttribute('data-owner', '1'); b.style.display = isOwner() ? '' : 'none'; }
      b.addEventListener('click', function(e){ e.stopPropagation(); pick(m.id); });
      popup.insertBefore(b, anchor);
    });
    /* الدخول قد يتمّ بعد التحميل — نعيد فحص المالك والشريط عند كلّ فتح للقائمة. */
    try{ if(window.MutationObserver) new MutationObserver(function(){ refreshOwnerItems(); try{ if(window.omBottomSync) window.omBottomSync(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:334'); /* guard-ok */ } }).observe(popup, { attributes: true, attributeFilter: ['class'] }); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:334'); /* guard-ok */ }
    var sep = document.createElement('div');
    sep.className = 'omModeSep';
    popup.insertBefore(sep, anchor);
    var old = document.getElementById('omModeBtn');
    if(old) old.style.display = 'none';
    ta.addEventListener('input', function(){
      var v = ta.value;
      if(v === '@' || v === '@ '){ ta.value = ''; popup.classList.add('show'); }
    });
    ta.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && window.__omMode){ pick(null); }
      /* v-img-cards (المالك: «مافي دمج» — آخر طلب ذهب بلا دمج): مسح حرف في صندوق فارغ كان يُطفئ «دمج نانو + GPT» بصمت؛
         وضع الصورة يبقى حتّى يُزال بـ× أو Esc */
      if(e.key === 'Backspace' && !ta.value && window.__omMode && window.__omMode !== 'image_mix'){ pick(null); }
    });
    buildBottomBar();
    /* الدخول قد يتمّ بعد بناء الصندوق — نعيد فحص المالك مرّاتٍ قصيرة وعند عودة التركيز
       كي يظهر الشريط والبنود الخاصّة بلا انتظار فتح قائمة «+». */
    [500, 1500, 3500, 7000].forEach(function(ms){ setTimeout(refreshOwnerItems, ms); });
    try{ window.addEventListener('focus', refreshOwnerItems); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:354'); /* guard-ok */ }
  }
  function pick(id, quiet){
    try{ popup.classList.remove('show'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:357'); /* guard-ok: an absent optional popup needs no cleanup. */ }
    window.__omMode = id;
    try{ if(id === 'image_mix') localStorage.setItem('omStickyMode', 'image_mix|' + Date.now()); else localStorage.removeItem('omStickyMode'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:359'); /* guard-ok: تخزين محجوب = بلا تذكّر */ }
    var m = null; for(var i=0;i<MODES.length;i++){ if(MODES[i].id === id) m = MODES[i]; }
    /* v-cc-nopill (أمر عمران «مااريد كودي يطلع هذا المكان، الصفحة نظيفة»): وضع
       Claude Code يشتغل من قائمة السهم فقط — بلا فقاعة داخل صندوق الكتابة؛
       القائمة تُبيّن أنّه مفعّل (تلوين البند)، والتبديل منها. */
    if(!m || m.id === 'cc'){
      chipWrap.style.display = 'none'; chipWrap.innerHTML = '';
    } else {
      chipWrap.style.display = 'flex';
      chipWrap.innerHTML = '<span class="omModePill"><span class="omModeIc">' + m.ic + '</span>' +
        '<span>' + lbl(m) + '</span><button type="button" class="omModeX" aria-label="x">&times;</button></span>';
      var x = chipWrap.querySelector('.omModeX');
      if(x) x.addEventListener('click', function(){ pick(null); });
    }
    try{
      var w = document.getElementById('omranBtnWeb');
      if(w){
        var on = w.classList.contains('active') || w.getAttribute('aria-pressed') === 'true';
        if(id === 'web' && !on) w.click();
        else if(id !== 'web' && on) w.click();
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:380'); /* guard-ok: optional web-mode mirroring must not block mode selection. */ }
    try{ if(ta && !quiet){ ta.focus(); } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:381'); /* guard-ok: focus restoration is best-effort. */ }
    try{ if(window.omBottomSync) window.omBottomSync(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'modes:382'); /* guard-ok: تحديث تجميليّ للشريط */ }
  }
  window.__omSetMode = pick;
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
