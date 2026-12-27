/* المرحلة ٣ · الشريحة ٧ب — بنية المودالات، منقولة حرفيًّا من index.html.
   تُدرَج عند نفس نقطة التحليل، فترتيب DOM مطابق بايت-ببايت.
   sha256(المحتوى) = f9958a3957e3b1a29d24822d6639ade8 */
(function(){
  var S = document.currentScript;
  var H = String.raw`<dialog id="settingsDialog">
  <!-- v-settings-grab (طلب عمران): مقبض السحب المعياري أعلى الورقة —
       يبين أنها تُسحب للإغلاق، والنقر عليه يغلقها أيضًا. -->
  <!-- v-settings-drawer: صار درجًا جانبيًا (نفس ChatGPT) — المقبض السفلي ألغي -->
  <div id="settingsGrab" style="display:none;">
    <div style="width:44px; height:5px; border-radius:99px; background:var(--border,#3a3a3a);"></div>
  </div>
  <h3 id="settingsDlgTitle" data-i18n-title="settingsDlgMaxTitle" style="display:none; margin-top:0; cursor:zoom-in; user-select:none;" title="دبل كلك للتكبير/التصغير" data-i18n="settingsTitle">إعدادات الاتصال بالذكاء الاصطناعي</h3>

<div id="settingsHomeView">
  <!-- v-settings-groups: رأس الحساب وبطاقة الترقية، ثمّ مجموعات الصفوف (تُبنى في renderSettingsNavList) -->
  <div id="settingsProfile" class="setProfile">
    <button type="button" id="setHomeClose" class="setHomeClose" aria-label="إغلاق" data-i18n-title="closeTitle" title="إغلاق">✕</button>
    <button type="button" id="setProfileAvatar" class="setProfileAvatar" title="" data-i18n-title="setChangePhoto"><img id="setProfileImg" alt="" style="display:none;"><span id="setProfileInitials">?</span><span class="setProfileEdit"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span></button>
    <div id="setProfileName" class="setProfileName"></div>
    <div id="setProfileMsg" role="status" style="display:none; font-size:12px; text-align:center;"></div>
    <button type="button" id="setProfileLogin" class="setUpgradeBtn" style="display:none;" data-i18n="loginAction">دخول</button>
  </div>
  <div id="settingsUpgradeCard" class="setUpgrade" style="display:none;">
    <div class="setUpgradeText"><div class="setUpgradeTitle" data-i18n="setUpgradeTitle">أنجز المزيد مع Om ai</div><div class="setUpgradeSub" data-i18n="setUpgradeSub">حدود أعلى وإمكانيّة الوصول إلى الميزات المتقدّمة.</div></div>
    <button type="button" id="setUpgradeBtn" class="setUpgradeBtn" data-i18n="setUpgradeBtn">الترقية</button>
  </div>
  <div id="settingsNavList"></div>
</div>
<div id="settingsPageHeader" style="display:none; align-items:center; gap:10px; margin-top:26px; margin-bottom:14px;">
  <button type="button" id="settingsPageBackBtn" title="رجوع" data-i18n-title="back" style="background:none; border:none; cursor:pointer; color:var(--text); display:flex; align-items:center; justify-content:center; padding:4px; border-radius:50%;"><svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" id="settingsBackSvg"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg></button>
  <h3 id="settingsPageTitle" style="margin:0; font-size: var(--fs-2);"></h3>
  <!-- v-plans-close (الدفعة ٣): ✕ صفحة الباقات على الجوّال — app-05 يُظهره ويغلق به الإعدادات -->
  <button type="button" id="settingsPageCloseBtn" title="إغلاق" data-i18n-title="closeTitle" aria-label="إغلاق" data-i18n="[aria-label]closeTitle" style="display:none; margin-inline-start:auto; background:none; border:none; cursor:pointer; color:var(--text); align-items:center; justify-content:center; width:40px; height:40px; padding:0; border-radius:50%;"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
</div>



  <div id="langSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('langSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="langSectionTitle">🌐 اللغة</h3><span class="settingsSectionArrow" id="langSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="langSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
    <div id="langListWrap" style="display:flex; flex-direction:column; gap:2px;">
      <button type="button" class="langFlagBtn" id="btnLangEn" title="English" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>English</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangZh" title="中文" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>中文</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangHi" title="हिन्दी" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>हिन्दी</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangEs" title="Español" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>Español</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangFr" title="Français" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>Français</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangAr" title="العربية" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>العربية</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangBn" title="বাংলা" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>বাংলা</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangRu" title="Русский" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>Русский</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangUr" title="اردو" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>اردو</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangId" title="Bahasa Indonesia" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>Bahasa Indonesia</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangFil" title="Filipino" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>Filipino</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangTr" title="Türkçe" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>Türkçe</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangNe" title="नेपाली" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>नेपाली</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
      <button type="button" class="langFlagBtn" id="btnLangMl" title="മലയാളം" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:11px 12px; font-size:14px; background:none; border:none; cursor:pointer; color:var(--text); text-align:start; border-radius:var(--r-2);"><span>മലയാളം</span><svg class="langCheck" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:none; color:var(--accent);"><polyline points="20 6 9 17 4 12"></polyline></svg></button>
    </div>
  </div></div>

  <div id="accountSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('accountSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="acctSectionTitle">حسابي</h3><span class="settingsSectionArrow" id="accountSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="accountSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;"><div style="display:flex; flex-direction:column; width:100%;">
    <button type="button" id="acctLoginBtn" style="display:none; width:100%; padding:12px; margin-bottom:14px; border-radius:var(--r-2); border:1px solid var(--accent-surface,#d4af37); background:rgba(212,175,55,.10); color:var(--text); font-size: var(--fs-3); font-weight: var(--w-bold); cursor:pointer;" data-i18n="acctLoginBtnLabel">تسجيل الدخول / حساب جديد</button>
    <div style="display:flex; flex-direction:column; align-items:center; gap:8px; margin-bottom:14px;">
      <div style="position:relative;">
        <img id="acctAvatarPreview" src="" alt="" style="width:72px; height:72px; border-radius:50%; object-fit:cover; background:var(--bg); border:1px solid var(--border); display:none;">
        <div id="acctAvatarPlaceholder" style="width:72px; height:72px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:28px; font-weight:600; color:var(--muted,#9a958a); background:var(--bg); border:1px solid var(--border);"></div>
        <input type="file" id="acctAvatarInput" accept="image/*" style="display:none;">
      </div>
      <button type="button" id="acctAvatarBtn" style="background:none; border:none; cursor:pointer; color:var(--accent); font-size:13px; font-weight:500; padding:2px 8px;" data-i18n="acctAvatarBtn">تغيير الصورة</button>
      <div id="acctAvatarMsg" role="status" style="display:none; font-size:12px; text-align:center;"></div>
    </div>
    <div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowUser',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctUsernameLabel">اسم المستخدم</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s; color:var(--muted); flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
    <div id="acctRowUser" style="display:none; padding:8px 8px 12px;">
      <div style="display:flex; gap:8px;">
        <input type="text" id="acctUsername" style="flex:1;" autocomplete="username">
        <button type="button" class="btn" id="acctUsernameSaveBtn" style="width:auto; white-space:nowrap;" data-i18n="acctSaveBtn">حفظ</button>
      </div>
      <div id="acctUsernameMsg" style="font-size:12px; min-height:16px; margin-top:4px;"></div>
    </div></div>
    <div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowPass',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctPasswordRow">كلمة المرور</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s; color:var(--muted); flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
    <div id="acctRowPass" style="display:none; padding:8px 8px 12px;">
      <label data-i18n="acctCurrentPasswordLabel">كلمة المرور الحالية</label>
      <input type="password" id="acctCurrentPassword" autocomplete="current-password">
      <label data-i18n="acctNewPasswordLabel2">كلمة المرور الجديدة</label>
      <div style="display:flex; gap:8px;">
        <input type="password" id="acctNewPassword" style="flex:1;" autocomplete="new-password">
        <button type="button" class="btn" id="acctPasswordSaveBtn" style="width:auto; white-space:nowrap;" data-i18n="acctSaveBtn">حفظ</button>
      </div>
      <div id="acctPasswordMsg" style="font-size:12px; min-height:16px; margin-top:4px;"></div>
    </div></div>
    <div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowEmail',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctEmailLabel">الإيميل (لو نسيت اسمك أو كلمة المرور)</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s; color:var(--muted); flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
    <div id="acctRowEmail" style="display:none; padding:8px 8px 12px;">
      <div style="display:flex; gap:8px;">
        <input type="email" id="acctEmail" style="flex:1; direction:ltr;" autocomplete="email">
        <button type="button" class="btn" id="acctEmailSaveBtn" style="width:auto; white-space:nowrap;" data-i18n="acctSaveBtn">حفظ</button>
      </div>
      <div id="acctEmailMsg" style="font-size:12px; min-height:16px; margin-top:4px;"></div>
    </div></div>
    <!-- v-phone-link (أمر المالك ٤ أكتوبر): ربط الرقم مجّانًا — المستخدم يرسل الرمز من واتساب أو يشارك رقمه في بوت تيليجرام -->
    <div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowPhone',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctPhoneLabel">رقم الهاتف (للاسترجاع)</span><span id="acctPhoneVal" style="font-size:12px; color:var(--muted,#9a958a); direction:ltr; unicode-bidi:isolate;" data-i18n="phoneNotLinked">غير مربوط</span></button>
    <div id="acctRowPhone" style="display:none; padding:8px 8px 12px;">
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn" data-phone-link="whatsapp" style="flex:1; justify-content:center; text-align:center;" data-i18n="phoneViaWa">واتساب</button>
        <button type="button" class="btn" data-phone-link="telegram" style="flex:1; justify-content:center; text-align:center;" data-i18n="phoneViaTg">تيليجرام</button>
      </div>
      <div id="acctPhoneMsg" style="font-size:12px; min-height:16px; margin-top:4px;"></div>
    </div></div>
    <div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowRef',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctReferralLabel">رابط دعوة أصدقائك</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s; color:var(--muted); flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
    <div id="acctRowRef" style="display:none; padding:8px 8px 12px;">
      <div style="display:flex; gap:8px;">
        <input type="text" id="acctReferralLink" readonly style="flex:1;">
        <button type="button" class="btn" id="acctReferralCopyBtn" style="width:auto; white-space:nowrap;" data-i18n="acctCopyBtn">نسخ</button>
      </div>
      <div style="display:flex; gap:8px; margin-top:8px;">
        <button type="button" class="btn" id="acctShareBtn" onclick="acctShareApp()" style="flex:1; background:rgba(212,175,55,.12); border:1px solid rgba(212,175,55,.45); color:var(--text); font-size:13px; font-weight:700; padding:8px 10px;" data-i18n="acctShareBtn">إرسال ومشاركة</button>
        <button type="button" class="btn" id="acctQrBtn" onclick="acctToggleQr()" style="flex:1; background:none; border:1px solid rgba(255,255,255,.2); color:var(--text); font-size:13px; font-weight:700; padding:8px 10px;" data-i18n="acctQrOpen">فتح الباركود</button>
      </div>
      <div id="acctQrBox" style="display:none; margin-top:12px; padding:12px; background:rgba(0,0,0,.35); border-radius:var(--r-2); text-align:center; border:1px solid rgba(212,175,55,.25);">
        <canvas id="acctQrCanvas" aria-label="QR" style="width:180px; height:180px; border-radius:12px; background:#fff; padding:6px; box-shadow:0 4px 16px rgba(0,0,0,.4); display:inline-block;"></canvas>
        <div style="display:flex; gap:8px; margin-top:10px; justify-content:center;">
          <a id="acctQrDl" download="om-ai-qr.png" class="btn" style="width:auto; padding:6px 12px; font-size:12px; text-decoration:none; background:#d4af37; color:#111; font-weight:700;" data-i18n="acctQrDownload">تحميل الباركود</a>
        </div>
      </div>
      <div id="acctReferralMsg" style="font-size:12px; min-height:16px; margin-top:8px; color:var(--muted);" data-i18n="acctReferralHint">لكل صديق يسجّل برابطك، تحصلان أنت وهو على 10 رسائل مجانية إضافية</div>
      <div id="acctReferralBonus" style="font-size: var(--fs-3); font-weight: var(--w-bold); margin-top:6px;"></div>
    </div></div>
    <div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowCleanup',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctCleanupLabel">تنظيف التطبيق</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s; color:var(--muted); flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
    <div id="acctRowCleanup" style="display:none; padding:8px 8px 12px;">
      <div id="acctCleanupHintEl" style="font-size:12px; color:var(--muted); margin-bottom:8px;" data-i18n="acctCleanupHint">يحذف كل المحادثات والمشاريع نهائيًا من هذا الجهاز ومن السحابة. حسابك ولغتك يبقيان.</div>
      <button type="button" id="acctCleanupBtnEl" onclick="appFullCleanup()" style="width:100%; padding:10px; border-radius:var(--r-2); border:1px solid rgba(128,128,128,.3); background:rgba(128,128,128,.12); color:var(--text); font-size: var(--fs-3); font-weight: var(--w-bold); cursor:pointer;" data-i18n="acctCleanupBtn">حذف الكل الآن</button>
    </div></div>
    <!-- v-acct-delete (الدفعة ٢، أمر المالك): حذف الحساب من التطبيق — للمسجَّل غير المالك (setAuthToggleUI) -->
    <div id="acctDeleteWrap" style="display:none;"><div><button type="button" class="acctRowBtn" onclick="acctToggleRow('acctRowDelete',this)" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="acctDeleteLabel">حذف الحساب</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s; color:var(--muted); flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
    <div id="acctRowDelete" style="display:none; padding:8px 8px 12px;">
      <div style="font-size:12px; color:var(--muted); margin-bottom:10px; line-height:1.8;" data-i18n="acctDeleteHint">يحذف حسابك نهائيًّا: المحادثات والذاكرة والتذكيرات والصور المحفوظة في حسابك، ورصيد النقاط والاشتراكات بلا استرداد، ويوقف التجديد التلقائيّ. لا يمكن التراجع.</div>
      <input type="text" id="acctDeleteName" autocomplete="off" spellcheck="false" dir="auto" style="width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:8px; border-radius:var(--r-2); border:1px solid rgba(128,128,128,.45) !important; background:rgba(128,128,128,.10) !important; color:var(--text); font-size: var(--fs-3);" data-i18n-placeholder="acctDeleteNamePh" placeholder="اكتب اسم المستخدم للتأكيد">
      <input type="password" id="acctDeletePass" autocomplete="current-password" dir="auto" style="width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:8px; border-radius:var(--r-2); border:1px solid rgba(128,128,128,.45) !important; background:rgba(128,128,128,.10) !important; color:var(--text); font-size: var(--fs-3);" data-i18n-placeholder="acctDeletePassPh" placeholder="كلمة المرور (إن كان حسابك بكلمة مرور)">
      <button type="button" id="acctDeleteBtn" onclick="acctDeleteAccount()" style="width:100%; padding:10px; border-radius:var(--r-2); border:1px solid rgba(128,128,128,.3); background:rgba(128,128,128,.12); color:var(--text); font-size: var(--fs-3); font-weight: var(--w-bold); cursor:pointer;" data-i18n="acctDeleteBtn">احذف حسابي نهائيًّا</button>
      <div id="acctDeleteMsg" role="status" style="font-size:12px; min-height:16px; margin-top:8px; color:var(--muted);"></div>
    </div></div></div>
    </div>
  </div></div>

  <div id="statsSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('statsSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="statsSectionTitle">📊 مشاريعي والنسخ الاحتياطي</h3><span class="settingsSectionArrow" id="statsSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="statsSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
    <div><div style="display:flex; align-items:center; justify-content:space-between; padding:13px 8px; border-bottom:1px solid rgba(128,128,128,.15); font-size: var(--fs-3);"><span data-i18n="statsProjectsLabel">عدد المشاريع</span><b id="statProjectsCount" style="font-size: var(--fs-2);">0</b></div><div style="display:flex; align-items:center; justify-content:space-between; padding:13px 8px; border-bottom:1px solid rgba(128,128,128,.15); font-size: var(--fs-3);"><span data-i18n="statsMessagesLabel">إجمالي الرسائل المُرسلة</span><b id="statMessagesCount" style="font-size: var(--fs-2);">0</b></div><div style="display:flex; align-items:center; justify-content:space-between; padding:13px 8px; border-bottom:1px solid rgba(128,128,128,.15); font-size: var(--fs-3);"><span data-i18n="statsFavProviderLabel">أكثر مزوّد تستخدمه</span><b id="statFavProvider" style="font-size: var(--fs-2);">—</b></div><button type="button" id="btnExportProjects" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="statsExportBtn">تصدير المشاريع</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--muted); flex-shrink:0;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></button><button type="button" id="btnImportProjects" style="display:flex; align-items:center; justify-content:space-between; width:100%; padding:13px 8px; background:none; border:none; border-bottom:1px solid rgba(128,128,128,.15); cursor:pointer; color:var(--text); font-size: var(--fs-3); text-align:start;"><span data-i18n="statsImportBtn">استيراد مشاريع</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--muted); flex-shrink:0;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg></button></div>
      <input type="file" id="importProjectsFile" accept="application/json" style="display:none;">
      </div>
    </div>
  </div></div>

  <!-- v-settings-tidy (أمر عمران): قسم «الوكيل» حُذف — كان نصًّا بلا زرّ؛ التشغيل من قائمة «@» للمالك. -->
  <div id="apiKeysSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('apiKeysSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="apiKeysSectionTitle">🔑 مفاتيح API لمزوّدي الخدمة</h3><span class="settingsSectionArrow" id="apiKeysSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="apiKeysSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
  <label data-i18n="provider">مزوّد الخدمة الافتراضي</label>
  <select id="provider">
    <option value="claude">Anthropic Claude (console.anthropic.com)</option>
    <option value="gemini">Google Gemini (aistudio.google.com)</option>
    <option value="openai">OpenAI (platform.openai.com)</option>
    <option value="groq">Groq (console.groq.com)</option>
  </select>
  <!-- v-models-two (أمر عمران): منتقي «نموذج كلود» انتقل إلى قائمة «+» للمالك، فحُذف من هنا. -->
    <div style="margin-top:14px;">
  <div class="api-provider-card" style="border-inline-start:4px solid #10a37f; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="apiKeyLabel" style="font-weight:bold; color:#10a37f;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeOpenAI" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="apiKey" placeholder="sk-...">
    <label data-i18n="modelLabel">اسم النموذج</label>
    <input type="text" id="modelName" placeholder="gpt-4o-mini">
  </div>
  <div class="api-provider-card" style="display:none; border-inline-start:4px solid var(--accent); background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="openrouterApiKeyLabel" style="font-weight:bold; color:var(--accent);">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeOpenRouter" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="openrouterApiKey" placeholder="sk-or-...">
    <label data-i18n="openrouterModelLabel">اختر النموذج</label>
    <select id="openrouterModelSelect">
      <optgroup label="🆓 Free" data-i18n="[label]orFreeGroup">
        <!-- v-or-models: الأسماء متحقَّق منها حيًّا ضد openrouter.ai/api/v1/models
             (ورشة model-probe) — أربعة خيارات قديمة كانت ميتة فتفشل رسائل من اختارها. -->
        <option value="nvidia/nemotron-3-super-120b-a12b:free">Nemotron 3 Super 120B (free)</option>
        <option value="google/gemma-4-31b-it:free">Google Gemma 4 31B (free)</option>
        <option value="nvidia/nemotron-3-ultra-550b-a55b:free">Nemotron 3 Ultra 550B (free)</option>
      </optgroup>
      <optgroup label="💰 Paid" data-i18n="[label]orPaidGroup">
        <!-- v-models-family: رُفعت للجيل الحاليّ (معرّفات تطابق OR_MODELS في الخادم). -->
        <option value="openai/gpt-5.6-terra">OpenAI GPT-5.6 Terra</option>
        <option value="anthropic/claude-sonnet-5">Anthropic Claude Sonnet 5</option>
        <option value="anthropic/claude-opus-5.5">Anthropic Claude Opus 5.5</option>
        <option value="google/gemini-3.8-flash">Google Gemini 3.8 Flash</option>
        <option value="meta-llama/llama-4-maverick">Meta Llama 4 Maverick</option>
        <option value="deepseek/deepseek-v4-pro">DeepSeek V4 Pro</option>
      </optgroup>
      <option value="__custom__" data-i18n="orCustomOption">✏️ مخصص...</option>
    </select>
    <input type="text" id="openrouterModel" placeholder="openai/gpt-5.6-terra" style="display:none; margin-top:6px;">
  </div>
  <div class="api-provider-card" style="display:none; border-inline-start:4px solid #20b8cd; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="perplexityApiKeyLabel" style="font-weight:bold; color:#20b8cd;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludePerplexity" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="perplexityApiKey" placeholder="pplx-...">
    <label data-i18n="perplexityModelLabel">اسم النموذج</label>
    <input type="text" id="perplexityModel" placeholder="sonar">
  </div>
  <div class="api-provider-card" style="display:none; border-inline-start:4px solid #fa500f; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="mistralApiKeyLabel" style="font-weight:bold; color:#fa500f;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeMistral" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="mistralApiKey" placeholder="...">
    <label data-i18n="mistralModelLabel">اسم النموذج</label>
    <input type="text" id="mistralModel" placeholder="mistral-small-latest">
  </div>
  <div class="api-provider-card" style="display:none; border-inline-start:4px solid #4d6bfe; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="deepseekApiKeyLabel" style="font-weight:bold; color:#4d6bfe;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeDeepSeek" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="deepseekApiKey" placeholder="sk-...">
    <label data-i18n="deepseekModelLabel">اسم النموذج</label>
    <input type="text" id="deepseekModel" placeholder="deepseek-flash">
  </div>
  <div class="api-provider-card" style="display:none; border-inline-start:4px solid #d18ee2; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="cohereApiKeyLabel" style="font-weight:bold; color:#d18ee2;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeCohere" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="cohereApiKey" placeholder="...">
    <label data-i18n="cohereModelLabel">اسم النموذج</label>
    <input type="text" id="cohereModel" placeholder="command-a-03-2025">
  </div>
  <div class="api-provider-card" style="border-inline-start:4px solid #4285f4; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="geminiApiKeyLabel" style="font-weight:bold; color:#4285f4;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeGemini" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="geminiApiKey" placeholder="AIza...">
    <label data-i18n="geminiModelLabel">اسم النموذج</label>
    <input type="text" id="geminiModel" placeholder="gemini-flash-latest">
  </div>
  <div class="api-provider-card" style="border-inline-start:4px solid #f55036; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="groqApiKeyLabel" style="font-weight:bold; color:#f55036;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeGroq" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="groqApiKey" placeholder="gsk_...">
    <label data-i18n="groqModelLabel">اسم النموذج</label>
    <input type="text" id="groqModel" placeholder="openai/gpt-oss-120b">
  </div>
  <div class="api-provider-card" style="border-inline-start:4px solid #d97757; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; margin-bottom:12px;">
    <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <span data-i18n="claudeApiKeyLabel" style="font-weight:bold; color:#d97757;">مفتاح API</span>
      <span style="display:flex; align-items:center; gap:6px; font-weight:normal; font-size:0.85em;">
        <input type="checkbox" id="chkIncludeClaude" style="width:auto;"> <span data-i18n="includeInAskAll">ضِمن اسأل الكل</span>
      </span>
    </label>
    <input type="password" id="claudeApiKey" placeholder="sk-ant-...">
    <label data-i18n="claudeModelLabel">اسم نموذج Claude</label>
    <div style="display:flex; gap:6px;">
      <input type="text" id="claudeModel" placeholder="claude-sonnet-5" style="flex:1;">
      <button type="button" id="fetchClaudeModelsBtn" style="white-space:nowrap; padding:6px 10px;" data-i18n="fetchModelsBtn">جلب الموديلات المتاحة</button>
    </div>
    <select id="claudeModelList" style="display:none; margin-top:6px;"></select>
  </div>
    </div>
  <small class="hint" data-i18n="settingsHint" style="display:block; margin-top:10px;">
    🔒 يُحفظ مفتاحك محليًا في متصفحك فقط (localStorage) ولا يُرسل إلى أي خادم تابع لنا. كل طلب توليد يُرسَل مباشرة من متصفحك إلى مزوّد الذكاء الاصطناعي الذي اخترته باستخدام مفتاحك الخاص.<br><br>
    <b data-i18n="keyHowToTitle">📝 كيف تحصل على مفتاح لكل مزوّد:</b><br><br>
    🔹 <b>OpenAI</b>: احصل على مفتاح من platform.openai.com/api-keys<br>
    🔹 <b>Gemini</b>: احصل على مفتاح مجاني من aistudio.google.com/app/apikey<br>
    🔹 <b>Groq</b>: احصل على مفتاح مجاني من console.groq.com/keys<br>
    🔹 <b>Claude</b>: احصل على مفتاح من console.anthropic.com/settings/keys<br>
  </small>
  </div></div>


  <div id="themeSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('themeSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="themeSectionLabel">🎨 تخصيص الألوان والمظهر</h3><span class="settingsSectionArrow" id="themeSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="themeSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
  <div style="display:flex; flex-direction:column; gap:0; padding:10px 12px; margin-bottom:14px; background:var(--panel2); border-radius:var(--r-2);">
    <div onclick="toggleSubRow('bg3dSub')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><span data-i18n="bg3dSectionLabel" style="font-size:13px;">🌌 خلفية ثلاثية الأبعاد متحركة</span><span id="bg3dSubArrow" style="font-size:12px; transition:transform .2s; margin-inline-start:8px;">▶</span></div>
    <div id="bg3dSubContent" style="display:none; padding-top:10px;">
  <div id="bg3dGrid" class="bg3dGrid"></div>
  <label style="display:flex; align-items:center; gap:8px; margin-top:10px;">
    <input type="checkbox" id="chkBg3dAuto" style="width:auto;">
    <span data-i18n="bg3dAutoLabel">🔀 تبديل تلقائي بين الخلفيات كل دقيقة</span>
  </label>
    </div>
  </div>

  </div></div>

  <!-- v-bg-images-row (المالك: «خلّ خلفيّات الشاشة برّع في قسم المظهر… والصورة رسميّة من غير الإيموجي»):
       صفّ مستقلّ في قائمة الإعدادات (مجموعة المظهر) بأيقونة SVG كبقيّة الصفوف؛ الشبكة تُبنى عند فتح الصفحة
       (showSettingsPage في app-05) وعند نقر الرأس. -->
  <div id="bgImgSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('bgImgSection'); if(window.خلفيات) window.خلفيات.افتح();" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:var(--fs-3);" data-i18n="bgImgSectionLabel">خلفيّات الشاشة</h3><span class="settingsSectionArrow" id="bgImgSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="bgImgSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
      <!-- v-bg-custom-rotate: تبديل تلقائيّ بمدّة يختارها المالك (الأزرار تُربط في app-25 عند الفتح) -->
      <div class="bgImgRotate"><span class="bgImgRotateLabel" data-i18n="bgImgRotate">تبديل تلقائيّ</span><div id="bgImgRotateOpts" class="bgImgRotateOpts"><button type="button" class="bgImgRotOpt" data-min="0" data-i18n="bgImgRotateOff">إيقاف</button><button type="button" class="bgImgRotOpt" data-min="10" data-i18n="bgImgEvery10">١٠ دقائق</button><button type="button" class="bgImgRotOpt" data-min="30" data-i18n="bgImgEvery30">٣٠ دقيقة</button><button type="button" class="bgImgRotOpt" data-min="60" data-i18n="bgImgEvery60">ساعة</button></div></div>
      <div id="bgImgGrid" class="bgImgGrid"></div>
      <input type="file" id="bgImgFile" accept="image/*" hidden>
    </div></div>

  <div id="fontFamilySection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('fontFamilySection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:var(--fs-3);" data-i18n="fontFamilySectionLabel">نوع الخط</h3><span class="settingsSectionArrow" id="fontFamilySectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="fontFamilySectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
      <p class="fontFamilyHint" data-i18n="fontFamilyHint">يغيّر خط رسائل المحادثة على الكمبيوتر والجوال، ولا يغيّر خط الأكواد أو تخطيط الواجهة.</p>
      <div id="omranFontPicker" class="ofp-grid" aria-live="polite"></div>
    </div></div>

  <div id="fontSizeSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('fontSizeSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size: var(--fs-3);" data-i18n="fontSizeSectionLabel">حجم الخط</h3><span class="settingsSectionArrow" id="fontSizeSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="fontSizeSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
      <!-- v-font-tuner (المالك ٢ أكتوبر، لقطة إعدادات الهاتف «حجم الخط / سماكة الخط» بمعاينة محادثة: «مكان الخطوط حطّ لي نفس الفكرة») -->
      <style>
      #fontTuner .ftPreview{display:flex; flex-direction:column; gap:10px; padding:6px 2px 14px;}
      #fontTuner .ftBubble{max-width:85%; padding:10px 14px; border-radius:18px; line-height:1.6; font-family:var(--omran-chat-font); font-size:var(--omran-chat-fs,14px); font-weight:var(--omran-chat-fw,400);}
      #fontTuner .ftUser{align-self:flex-start; background:rgba(201,162,39,.16); border:1px solid rgba(201,162,39,.35);}
      #fontTuner .ftBot{align-self:flex-end; background:var(--panel2); border:1px solid var(--line,rgba(128,128,128,.18));}
      #fontTuner .ftLabel, #autoRenewRow .ftLabel{font-size:13px; color:var(--muted); margin:10px 2px 6px;}
      #fontTuner .ftCard, .ftCard{background:var(--panel2); border:1px solid var(--line,rgba(128,128,128,.18)); border-radius:16px; padding:12px 14px;}
      #fontTuner .ftName{text-align:center; font-size:13px; margin-bottom:8px;}
      #fontTuner .ftRow{display:flex; align-items:center; gap:12px;}
      #fontTuner .ftA{font-size:15px; color:var(--text); width:20px; text-align:center;}
      #fontTuner .ftA.big{font-size:24px;}
      #fontTuner input[type=range]{flex:1; accent-color:#c9a227; height:28px; cursor:pointer;}
      </style>
      <div id="fontTuner">
        <div class="ftPreview">
          <div class="ftBubble ftUser" data-i18n="fontPreviewQ">هل تعرف إنه صار ممكن تغيّر حجم الخط وسماكته؟</div>
          <div class="ftBubble ftBot" data-i18n="fontPreviewA">إي! اسحب الشريط تحت وجرّبها الحين.</div>
        </div>
        <div class="ftCard">
          <div class="ftName" id="ftSizeName"></div>
          <div class="ftRow" dir="ltr"><span class="ftA">A</span><input type="range" id="ftSize" min="0" max="6" step="1" value="2"><span class="ftA big">A</span></div>
        </div>
        <div class="ftLabel" data-i18n="fontWeightLabel">سماكة الخط</div>
        <div class="ftCard">
          <div class="ftName" id="ftWeightName"></div>
          <div class="ftRow" dir="ltr"><span class="ftA" style="font-weight:300;">A</span><input type="range" id="ftWeight" min="0" max="3" step="1" value="1"><span class="ftA big" style="font-weight:800;">A</span></div>
        </div>
      </div>
    </div></div>

  <div id="memorySection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('memorySection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size: var(--fs-3);" data-i18n="memorySectionLabel">ذاكرتي</h3><span class="settingsSectionArrow" id="memorySectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">&#9654;</span></div><div id="memorySectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
      <p style="margin:0 0 10px; opacity:.75; font-size:var(--fs-6); line-height:1.7;" data-i18n="memoryIntro">ما يتذكّره التطبيق عنك وعن مشاريعك وأسلوبك. محفوظ في حسابك ويتزامن بين أجهزتك، ويمكنك تعديله أو حذفه.</p>
      <textarea id="memoryBox" dir="auto" maxlength="6000" spellcheck="true" aria-label="الذاكرة المحفوظة" style="display:block; width:100%; box-sizing:border-box; white-space:pre-wrap; line-height:1.9; font:inherit; font-size:var(--fs-6); color:inherit; background:rgba(127,127,127,.08); border:1px solid rgba(127,127,127,.18); border-radius:12px; padding:12px; min-height:150px; max-height:360px; resize:vertical;"></textarea>
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px;">
        <button type="button" id="memorySaveBtn" style="padding:9px 16px; border-radius:10px; border:1px solid var(--accent); background:var(--accent); color:#fff; cursor:pointer; font-size:var(--fs-6);" data-i18n="memorySaveBtn">حفظ التعديلات</button>
        <button type="button" id="memoryClearBtn" style="padding:9px 16px; border-radius:10px; border:1px solid rgba(220,70,70,.45); background:transparent; color:#e05555; cursor:pointer; font-size:var(--fs-6);" data-i18n="memoryClearBtn">حذف ذاكرتي</button>
        <span id="memoryStatus" role="status" aria-live="polite" style="font-size:var(--fs-6); opacity:.75;"></span>
      </div>
      <!-- v-living-all: «ذاكرتي الحيّة» — حقائق منظَّمة يتعلّمها المساعد من محادثاتك: آخر ١٠، «امسح» لكلّ واحدة، و«امسح كل شي» -->
      <div id="livingMemWrap" style="margin-top:22px; padding-top:16px; border-top:1px solid var(--border); display:none;">
        <div style="font-size:var(--fs-3); font-weight:700; margin-bottom:6px;" data-i18n="livingMemTitle">ذاكرتي الحيّة</div>
        <p style="margin:0 0 10px; opacity:.75; font-size:var(--fs-6); line-height:1.7;" data-i18n="livingMemIntro">آخر ما تعلّمه المساعد عنك من محادثاتك. يستعمل منها في كلّ ردّ ما يخصّ سؤالك فقط، ويطبّق أسلوبك المفضّل. امسح أيّ حقيقة ليتناساها.</p>
        <div id="livingMemList" style="background:var(--panel2); border-radius:var(--r-2); padding:4px 10px;"></div>
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:10px;">
          <button type="button" id="livingMemClearAll" style="display:none; padding:9px 16px; border-radius:10px; border:1px solid rgba(220,70,70,.45); background:transparent; color:#e05555; cursor:pointer; font-size:var(--fs-6);" data-i18n="livingMemClearAll">امسح كل شي</button>
          <span id="livingMemStatus" role="status" aria-live="polite" style="font-size:var(--fs-6); opacity:.75;"></span>
        </div>
      </div>
    </div></div>

  <!-- v-news-off: قسم «🔔 التنبيهات» كان فيه مفتاح الأخبار العاجلة وحده — أُزيل مع الميزة (أمر المالك ٣ أكتوبر). -->

  <div id="voiceSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('voiceSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size: var(--fs-3);" data-i18n="voiceSectionLabel">الصوت</h3><span class="settingsSectionArrow" id="voiceSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="voiceSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
  <!-- v-voice-calligraphy (المالك ٢ أكتوبر، صورتان «عبدالله/Abdullah» و«مها/Maha» بالذهب: «عطِ كلّ اسم بالعربي عربي والإنجليزي
       بالإنجليزي والباقين بالإنجليزي… في الإعدادات فقط، والبراويز الموجودة خلّها باللون الذهبيّ») -->
  <style>
  #voiceSection .voiceGenderBtn, #voiceSection .voiceSpeedBtn, #voiceSection .voiceDialectBtn, #voiceSection #btnTestVoice{border:2px solid rgba(201,162,39,.38) !important;}
  #voiceSection .voiceGenderBtn.active, #voiceSection .voiceSpeedBtn.active, #voiceSection .voiceDialectBtn.active{border-color:#c9a227 !important; box-shadow:0 0 14px rgba(201,162,39,.28);}
  #voiceSection .voiceGenderBtn svg{color:#c9a227;}
  /* v-reply-dialect: أزرار اللهجة بشكل أزرار السرعة نفسه (.voiceSpeedBtn في tokens.css) */
  #voiceSection .voiceDialectBtn{flex:1 1 0; padding:10px 8px; background:var(--panel2); border-radius:var(--r-3); cursor:pointer; color:var(--muted); font-size:var(--fs-4); transition:border-color .15s, color .15s; white-space:nowrap;}
  #voiceSection .voiceDialectBtn.active{color:var(--text);}
  /* v-voice-calligraphy2 (المالك: «شيل الأيقونة الشخصيّة، خلّهم في الوسط»): الاسم وحده في منتصف البطاقة */
  #voiceGenderBtns .voiceGenderBtn:has(.vgName.on) svg{display:none;}
  #voiceGenderBtns .voiceGenderBtn:has(.vgName.on){justify-content:center; min-height:120px;}
  #voiceGenderBtns .vgName.on{height:56px;}
  #voiceGenderBtns .vgName{display:none; height:48px; max-width:100%; object-fit:contain;}
  #voiceGenderBtns .vgName.on{display:block;}
  #voiceGenderBtns .vgName.on + span{position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap;}
  </style>
  <label data-i18n="voiceGenderLabel">نوع الصوت المفضل</label>
  <div id="voiceGenderBtns" style="display:flex; gap:12px; margin-top:10px;">
    <button type="button" class="voiceGenderBtn" data-gender="male"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg><img class="vgName" data-persona="abdullah" alt="" aria-hidden="true"><span data-i18n="voiceGenderMale">صوت رجل</span></button>
    <button type="button" class="voiceGenderBtn" data-gender="female"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"></circle><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><path d="M8 3.5C9 2.5 10.4 2 12 2s3 .5 4 1.5"></path></svg><img class="vgName" data-persona="maha" alt="" aria-hidden="true"><span data-i18n="voiceGenderFemale">صوت امرأة</span></button>
  </div>
  <!-- v-maha-voice-speed (طلب المالك «صوت مها بطيء سريع سريع جدًا»): سرعة كلام مها —
       تُطبَّق على الوضعين (الفائق عبر تعليمة نبرة، والأساسيّ عبر معامل TTS حقيقيّ). -->
  <label style="display:block; margin-top:18px;" data-i18n="voiceSpeedLabel">سرعة الصوت</label>
  <div id="voiceSpeedBtns" style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
    <button type="button" class="voiceSpeedBtn" data-speed="slow"><span data-i18n="voiceSpeedSlow">بطيء</span></button>
    <button type="button" class="voiceSpeedBtn" data-speed="normal"><span data-i18n="voiceSpeedNormal">عادي</span></button>
    <button type="button" class="voiceSpeedBtn" data-speed="fast"><span data-i18n="voiceSpeedFast">سريع</span></button>
    <button type="button" class="voiceSpeedBtn" data-speed="xfast"><span data-i18n="voiceSpeedXFast">سريع جدًا</span></button>
  </div>
  <!-- v-reply-dialect (المالك ٢٩ أكتوبر «التطبيقات عندهم بلهجتهم العماني والإماراتي والسعودي»): لهجة الصوت العربيّ لـ«استمع»
       وتجربة الصوت — الضغط يحفظ ويُسمعك المختار فورًا. -->
  <label style="display:block; margin-top:18px;" data-i18n="voiceDialectLabel">لهجة الصوت العربي</label>
  <div id="voiceDialectBtns" style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
    <button type="button" class="voiceDialectBtn" data-dialect="ae"><span data-i18n="voiceDialectAE">إماراتي</span></button>
    <button type="button" class="voiceDialectBtn" data-dialect="om"><span data-i18n="voiceDialectOM">عماني</span></button>
    <button type="button" class="voiceDialectBtn" data-dialect="sa"><span data-i18n="voiceDialectSA">سعودي</span></button>
    <button type="button" class="voiceDialectBtn" data-dialect="kw"><span data-i18n="voiceDialectKW">كويتي</span></button>
    <button type="button" class="voiceDialectBtn" data-dialect="qa"><span data-i18n="voiceDialectQA">قطري</span></button>
    <button type="button" class="voiceDialectBtn" data-dialect="bh"><span data-i18n="voiceDialectBH">بحريني</span></button>
  </div>
  <button type="button" class="btn" id="btnTestVoice" style="margin-top:16px; display:inline-flex; align-items:center; gap:8px;"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg><span data-i18n="testVoiceBtn">تجربة الصوت</span></button>
  </div></div>

  <div id="toneSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('toneSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size: var(--fs-3);" data-i18n="ciLabel">التعليمات المخصّصة</h3><span class="settingsSectionArrow" id="toneSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="toneSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
      <!-- v-tone-buttons-removed: أزرار النبرة (على راحتك/ودود/مباشر/رسمي) حُذفت
           بأمر المالك — لم تكن تصل مسار المحادثة أصلًا (chat خارج قائمة PROVIDERS
           في api/ai.js) فكانت بلا أثر، وحقل التعليمات أدناه يغطّيها نصًّا حرًّا.
           مُعرّف القسم toneSection تاريخيّ: أُبقي كما هو فلا ينكسر ربط قائمة
           الإعدادات (SETTINGS_NAV_IDS + toneSectionContent/toneSectionArrow). -->
      <div>
        <p style="font-size:var(--fs-6); opacity:.7; margin:0 0 10px;" data-i18n="ciHint">اكتب كيف تحب أن يردّ عليك — يُطبَّق في كل محادثاتك.</p>
        <textarea id="customInstructionsInput" rows="5" maxlength="1500" data-i18n-placeholder="ciPlaceholder" placeholder="مثال: ردّ عليّ بالعامية وباختصار، وبلا مقدّمات." style="width:100%; box-sizing:border-box; padding:11px 12px; border:1px solid var(--line,rgba(128,128,128,.22)); border-radius:12px; background:var(--panel2); color:var(--text,#eee); font-family:inherit; font-size:var(--fs-4,14px); line-height:1.6; resize:vertical;"></textarea>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:6px;">
          <span id="customInstructionsSaved" style="font-size:var(--fs-6); color:var(--accent,#d4af37); opacity:0; transition:opacity .2s;" data-i18n="ciSaved">تم الحفظ ✅</span>
          <span id="customInstructionsCount" style="font-size:var(--fs-6); opacity:.55;">0/1500</span>
        </div>
      </div>
    </div></div>

  <div id="pricingSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('pricingSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="pricingSectionTitle">خطط الأسعار</h3><span class="settingsSectionArrow" id="pricingSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="pricingSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
  <div id="pricingWalletRow" style="display:none; align-items:center; gap:8px; padding:10px 4px; font-size: var(--fs-3);">
    <span data-i18n="pricingWalletLabel">رصيدك من النقاط</span>
    <b id="pricingWalletValue" style="margin-inline-start:auto; font-size: var(--fs-2);">—</b>
  </div>
  <style>
  .priceTabBtn{padding:9px 4px; border-radius:10px; border:1px solid var(--line2,rgba(128,128,128,.30)); background:transparent; color:var(--text); font-family:inherit; font-size:12.5px; cursor:pointer;}
  .priceTabBtn.on{border-color:#c9a227; background:rgba(201,162,39,.16); font-weight:700;}
  .planGrid{display:grid; grid-template-columns:repeat(auto-fit,minmax(178px,1fr)); gap:12px; align-items:stretch; margin-top:6px;}
  .pcard{position:relative; background:var(--panel2); border:1px solid var(--line,rgba(128,128,128,.18)); border-radius:16px; padding:20px 16px 16px; display:flex; flex-direction:column;}
  .pcard.feat{border-color:rgba(201,162,39,.45);}
  .pcard .ptag{position:absolute; top:-10px; inset-inline-start:16px; background:#c9a227; color:#0a0a0a; font-size:10px; font-weight:700; padding:3px 9px; border-radius:999px;}
  .pcard .pname{font-size:12px; font-weight:600; color:var(--muted); letter-spacing:.6px; text-transform:uppercase;}
  .pcard .pprice{display:flex; align-items:baseline; gap:5px; margin:12px 0 2px;}
  .pcard .pnum{font-size:32px; font-weight:300; line-height:1;}
  .pcard .pcur{font-size:15px; color:var(--muted);}
  /* v-cur-display (موافقة المالك ٢١ أكتوبر): بالإنجليزيّة الرمز قبل الرقم «$10» و«AED 10» (كان «10 $»)؛ العربيّة واللغات الأخرى كما هي */
  html[lang="en"] .pcard .pprice{gap:1px;}
  html[lang="en"] .pcard .pcur{order:-1;}
  html[lang="en"] .pcard .pcur.curCode{margin-inline-end:5px;}
  html[lang="en"] .pointsPackBtn span:has(> .cursym){display:inline-flex; align-items:baseline; gap:1px;}
  html[lang="en"] .pointsPackBtn .cursym{order:-1;}
  html[lang="en"] .pointsPackBtn .cursym.curCode{margin-inline-end:3px;}
  .pcard .pper{font-size:11.5px; color:var(--muted); min-height:15px;}
  .pcard .ppts{margin:14px 0 12px; padding:9px 11px; background:var(--panel,rgba(128,128,128,.10)); border-radius:10px; display:flex; align-items:baseline; justify-content:space-between; gap:6px;}
  .pcard .ppts b{font-size:18px;}
  .pcard.feat .ppts b{color:#c9a227;}
  .pcard .ppts span{font-size:11px; color:var(--muted); text-align:end;}
  .pcard ul{list-style:none; display:flex; flex-direction:column; gap:9px; flex:1; padding:0; margin:0;}
  .pcard li{font-size:13px; line-height:1.5; color:var(--text);}
  .pcard li::before{content:"✓"; color:var(--muted); margin-inline-end:7px; font-size:12px;}
  .pcard.feat li::before{color:#c9a227;}
  .pcard li.off{opacity:.5;}
  .pcard li.off::before{content:"×";}
  .pcard .pbtn{margin-top:18px; width:100%; padding:11px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer; border:1px solid var(--line2,rgba(128,128,128,.30)); background:transparent; color:var(--text); font-family:inherit;}
  .pcard .pbtn.primary{background:#c9a227; border-color:#c9a227; color:#0a0a0a;}
  .pcard .pbtn.ghost{opacity:.45; cursor:default;}
  </style>
  <div id="setCurBox" style="display:flex; align-items:center; gap:8px; margin:0 0 12px;"><span style="font-size:12.5px; color:var(--muted); flex:0 0 auto;" data-i18n="currencyLabel">العملة</span><select id="setCurSel" aria-label="اختر الدولة" style="flex:1 1 auto; min-width:0; padding:8px 10px; border-radius:10px; border:1px solid var(--line,rgba(128,128,128,.22)); background:var(--panel2); color:var(--text); font-family:inherit; font-size:13px;"></select></div>
  <!-- v-price-tabs: كلّ نوع اشتراك في قسمه — المحادثة · صور وفيديو (v-media-merge) · مها · النقاط -->
  <div id="priceTabs" role="tablist" style="display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin:0 0 12px;">
    <button type="button" role="tab" class="priceTabBtn on" data-tab="chat" onclick="showPriceTab('chat')" data-i18n="priceTabChat">المحادثة</button>
    <button type="button" role="tab" class="priceTabBtn" data-tab="media" onclick="showPriceTab('media')" data-i18n="priceTabMedia">صور وفيديو</button>
    <button type="button" role="tab" class="priceTabBtn" data-tab="maha" onclick="showPriceTab('maha')" data-i18n="priceTabMaha">مها</button>
    <button type="button" role="tab" class="priceTabBtn" data-tab="pts" onclick="showPriceTab('pts')" data-i18n="priceTabPts">النقاط</button>
  </div>
  <div class="priceTab" data-tab="chat"><div class="planGrid">
    <div class="pcard">
      <div class="pname" data-i18n="pricingFreeTitle">مجاني</div>
      <div class="pprice"><span class="pnum" data-usd="0">0</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planFreePer">للتجربة</div>
      <div class="ppts"><b>70</b><span data-i18n="planPtsFree">نقطة ترحيب — مرّة واحدة</span></div>
      <ul data-i18n="planFreeFeats"><li data-i18n="plFreeMsgs">20 رسالة يوميًّا</li><li data-i18n="plFreeVoice">حتّى 4 دقائق محادثة صوتية</li><li data-i18n="plFreeImgs">صور بالذكاء الاصطناعي</li><li class="off" data-i18n="plFreeNoVideo">بلا فيديو</li></ul>
      <button type="button" class="pbtn ghost" disabled data-i18n="planCurrentBtn">باقتك الحالية</button>
    </div>
    <div class="pcard">
      <div class="pname">Plus</div>
      <div class="pprice"><span class="pnum" data-usd="10">10</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <div class="ppts"><b>360</b><span data-i18n="planPtsMo">نقطة كل شهر</span></div>
      <ul data-i18n="planPlusFeats"><li data-i18n="plStMsgs">50 رسالة يوميًا</li><li data-i18n="plStVoice">حتّى 24 دقيقة محادثة صوتية</li><li data-i18n="plStImgs">صور بالذكاء الاصطناعي</li><li data-i18n="plStVideos">فيديو ضمن الباقة</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('basic')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    <div class="pcard feat"><span class="ptag" data-i18n="planTag">الأكثر اختيارًا</span>
      <div class="pname">Pro</div>
      <div class="pprice"><span class="pnum" data-usd="20">20</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <div class="ppts"><b>920</b><span data-i18n="planPtsMo">نقطة كل شهر</span></div>
      <ul data-i18n="planProFeats"><li data-i18n="plProMsgs">100 رسالة يوميًا</li><li data-i18n="plProVoice">حتّى 61 دقيقة محادثة صوتية</li><li data-i18n="plProMedia">صور وفيديو ضمن الباقة</li><li data-i18n="plProPriority">شارة ذهبية</li></ul>
      <button type="button" class="pbtn primary" onclick="openCheckout('pro')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    <div class="pcard">
      <div class="pname">Max</div>
      <div class="pprice"><span class="pnum" data-usd="100">100</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <div class="ppts"><b>3,200</b><span data-i18n="planPtsMo">نقطة كل شهر</span></div>
      <ul data-i18n="planMaxFeats"><li data-i18n="plMaxAllPro">كل مزايا Pro · 250 رسالة يوميًا</li><li data-i18n="plMaxVoice">حتّى 213 دقيقة محادثة صوتية</li><li data-i18n="plMaxMedia">صور وفيديو ضمن الباقة</li><li data-i18n="plMaxSupport">دعم مخصّص</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('max')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
  </div>
  <!-- v-autorenew-toggle (المالك ٢ أكتوبر «زرّ يفتح ويغلق: خصم شهريّ ولا عاديّ»)؛ v-autorenew-one (المالك ٨ أكتوبر «خلّه واحد فقط في المحادثة ويكون لهم كلّهم»):
       زرّ واحد في تبويب المحادثة وحده، يحكم كلّ الاشتراكات (المحادثة والوسائط ومها) — لا مربّع ثانٍ في نافذة الدفع -->
  <label id="autoRenewRow" class="ftCard" style="display:flex; align-items:center; gap:10px; margin-top:14px; cursor:pointer;">
    <span style="display:flex; flex-direction:column; gap:3px; flex:1;">
      <span data-i18n="autoRenewLabel" style="font-size:14px; font-weight:700;">الخصم الشهري التلقائي</span>
      <span id="autoRenewHint" style="font-size:12px; color:var(--muted);"></span>
    </span>
    <input type="checkbox" id="chkAutoRenew" role="switch" style="width:20px; height:20px; margin:0; accent-color:#c9a227; cursor:pointer;">
  </label>
  </div>
  <!-- v-media-merge (قرار المالك ٨ أكتوبر): الصور والفيديو باقة واحدة برصيد واحد — أمثلة تقريبيّة لا حصص. img_/vid_ توقّف بيعها؛
       المشترك القائم فيها يرى متبقّيه هنا (mediaPlanStatus) حتّى تنتهي نافذته -->
  <div class="priceTab" data-tab="media" id="mediaPlansBox" style="display:none;">
    <div style="font-size:12.5px; color:var(--muted); margin-top:4px; line-height:1.6;" data-i18n="mixPlansDesc">لمن يريد الصور والفيديو — بلا محادثة. رصيد واحد يُصرف على الاثنين، وإذا خلص تكمل من نقاطك.</div>
    <div id="mediaPlanStatus" style="display:none; font-size:12.5px; margin-top:8px; line-height:1.7;"></div>
    <div id="mediaQualityBox" style="display:none; margin-top:8px; padding:10px; border:1px solid var(--line2,rgba(128,128,128,.30)); border-radius:10px;">
      <div style="font-size:12.5px; font-weight:600; margin-bottom:6px;" data-i18n="mediaQLabel">جودة الصور</div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button type="button" class="pbtn mediaQBtn" data-q="normal" onclick="setMediaQuality('normal')" style="text-align:start; padding:10px; border-radius:10px; border:1px solid var(--line2,rgba(128,128,128,.30)); background:transparent; color:var(--text); cursor:pointer; font-family:inherit;"><b data-i18n="mediaQNormal">عاديّة</b><br><span style="font-size:11px; font-weight:400; color:var(--muted);" data-i18n="mediaQNormalDesc">سريعة ومناسبة للسوشال ميديا — صورة واحدة من رصيدك</span></button>
        <button type="button" class="pbtn mediaQBtn" data-q="high" onclick="setMediaQuality('high')" style="text-align:start; padding:10px; border-radius:10px; border:1px solid var(--line2,rgba(128,128,128,.30)); background:transparent; color:var(--text); cursor:pointer; font-family:inherit;"><b data-i18n="mediaQHigh">عالية</b><br><span style="font-size:11px; font-weight:400; color:var(--muted);" data-i18n="mediaQHighDesc">تفاصيل أدقّ ونصوص أوضح وتصلح للطباعة — صورتين من رصيدك</span></button>
      </div>
      <div style="font-size:11px; color:var(--muted); margin-top:6px;" data-i18n="mediaQHint">أو اكتب «جودة عالية» في طلبك لصورة واحدة</div>
    </div>
    <div class="planGrid" style="margin-top:10px;">
    <div class="pcard">
      <div class="pname" data-i18n="mixPlanName">صور وفيديو</div>
      <div class="pprice"><span class="pnum" data-usd="10.21">10.21</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <ul><li data-i18n="mixOneBalance">رصيد واحد للصور والفيديو</li><li data-i18n="mixApprox1">يكفي تقريبًا 50 صورة أو 12 فيديو أو خليطًا منهما</li><li data-i18n="mediaHighEq">الصورة العالية = صورتين</li><li class="off" data-i18n="mixNoChat">بلا محادثة</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('media_basic')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    <div class="pcard">
      <div class="pname" data-i18n="mixPlanName">صور وفيديو</div>
      <div class="pprice"><span class="pnum" data-usd="20.42">20.42</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <ul><li data-i18n="mixOneBalance">رصيد واحد للصور والفيديو</li><li data-i18n="mixApprox2">يكفي تقريبًا 100 صورة أو 24 فيديو أو خليطًا منهما</li><li data-i18n="mediaHighEq">الصورة العالية = صورتين</li><li class="off" data-i18n="mixNoChat">بلا محادثة</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('media_pro')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    <div class="pcard">
      <div class="pname" data-i18n="mixPlanName">صور وفيديو</div>
      <div class="pprice"><span class="pnum" data-usd="102.11">102.11</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <ul><li data-i18n="mixOneBalance">رصيد واحد للصور والفيديو</li><li data-i18n="mixApprox3">يكفي تقريبًا 500 صورة أو 121 فيديو أو خليطًا منهما</li><li data-i18n="mediaHighEq">الصورة العالية = صورتين</li><li class="off" data-i18n="mixNoChat">بلا محادثة</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('media_max')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    </div>
  </div>
  <!-- v-maha-plans: دقائق مها الصوتيّة وحدها — رصيد خاصّ، وإذا خلص تكمل من النقاط -->
  <div class="priceTab" data-tab="maha" style="display:none;">
    <div style="font-size:12.5px; color:var(--muted); margin-top:4px; line-height:1.6;" data-i18n="mahaPlansDesc">لمن يريد مكالمات مها الصوتيّة. دقائق الشهر خاصّة بمها، وإذا خلصت تكمل من نقاطك.</div>
    <div id="mahaPlanStatus" style="display:none; font-size:12.5px; margin-top:8px; line-height:1.7;"></div>
    <div class="planGrid" style="margin-top:10px;">
    <div class="pcard">
      <div class="pname" data-i18n="mahaPlanName">مها</div>
      <div class="pprice"><span class="pnum" data-usd="10.21">10.21</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <ul><li><b>46</b> <span data-i18n="mahaMinPlain">دقيقة مكالمة</span></li><li data-i18n="mahaCapNote">حتّى 10 دقائق للمكالمة الواحدة</li><li class="off" data-i18n="mahaNoChat">بلا محادثة ولا صور ولا فيديو</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('maha_basic')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    <div class="pcard feat"><span class="ptag" data-i18n="planTag">الأكثر اختيارًا</span>
      <div class="pname" data-i18n="mahaPlanName">مها</div>
      <div class="pprice"><span class="pnum" data-usd="20.42">20.42</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <ul><li><b>92</b> <span data-i18n="mahaMinPlain">دقيقة مكالمة</span></li><li data-i18n="mahaCapNote">حتّى 10 دقائق للمكالمة الواحدة</li><li class="off" data-i18n="mahaNoChat">بلا محادثة ولا صور ولا فيديو</li></ul>
      <button type="button" class="pbtn primary" onclick="openCheckout('maha_pro')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    <div class="pcard">
      <div class="pname" data-i18n="mahaPlanName">مها</div>
      <div class="pprice"><span class="pnum" data-usd="102.11">102.11</span><span class="pcur cursym">$</span></div>
      <div class="pper" data-i18n="planPer">شهريًا</div>
      <ul><li><b>478</b> <span data-i18n="mahaMinPlain">دقيقة مكالمة</span></li><li data-i18n="mahaCapNote">حتّى 10 دقائق للمكالمة الواحدة</li><li class="off" data-i18n="mahaNoChat">بلا محادثة ولا صور ولا فيديو</li></ul>
      <button type="button" class="pbtn" onclick="openCheckout('maha_max')" data-i18n="pricingSubscribeBtn">اشترك الآن</button>
    </div>
    </div>
  </div>
  <div class="priceTab" data-tab="pts" style="display:none;">
    <div style="font-weight: var(--w-bold); font-size: var(--fs-3);" data-i18n="pricingPointsTitle">باقات النقاط</div>
    <div style="font-size:12.5px; color:var(--muted); margin-top:4px; line-height:1.6;" data-i18n="pricingPointsDesc">النقاط عملة موحدة — تُصرف على مها الصوتية والفيديو والصور، بدون اشتراك. مها: 15 نقطة/دقيقة • صورة: 20 • صورة إبداعية: 35 • فيديو: 55 • فيديو بالصوت: 175 • فيديو سينمائي: 120 • أغنية: 20</div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
      <button type="button" class="btn pointsPackBtn" onclick="buyPointsPack(100)" style="padding:10px 8px; border-radius:var(--r-2); background:var(--panel2); border:none; cursor:pointer; text-align:center;"><b style="font-size: var(--fs-3);">100</b> <span data-i18n="pricingPointsUnit">نقطة</span><br><span style="font-size:12px; color:var(--muted);"><span class="pn" data-usd="4.99">4.99</span> <span class="cursym">$</span></span></button>
      <button type="button" class="btn pointsPackBtn" onclick="buyPointsPack(300)" style="padding:10px 8px; border-radius:var(--r-2); background:var(--panel2); border:none; cursor:pointer; text-align:center;"><b style="font-size: var(--fs-3);">300</b> <span data-i18n="pricingPointsUnit">نقطة</span><br><span style="font-size:12px; color:var(--muted);"><span class="pn" data-usd="12.99">12.99</span> <span class="cursym">$</span></span></button>
      <button type="button" class="btn pointsPackBtn" onclick="buyPointsPack(700)" style="padding:10px 8px; border-radius:var(--r-2); background:var(--panel2); border:none; cursor:pointer; text-align:center;"><b style="font-size: var(--fs-3);">700</b> <span data-i18n="pricingPointsUnit">نقطة</span><br><span style="font-size:12px; color:var(--muted);"><span class="pn" data-usd="24.99">24.99</span> <span class="cursym">$</span></span></button>
      <button type="button" class="btn pointsPackBtn" onclick="buyPointsPack(900)" style="padding:10px 8px; border-radius:var(--r-2); background:var(--panel2); border:none; cursor:pointer; text-align:center;"><b style="font-size: var(--fs-3);">1,050</b> <span data-i18n="pricingPointsUnit">نقطة</span><br><span style="font-size:12px; color:var(--muted);"><span class="pn" data-usd="34.99">34.99</span> <span class="cursym">$</span></span></button>
    </div>
  </div>
  
  <div style="margin-top:10px; display:flex; gap:14px; font-size:12px;">
    <a href="/terms.html" target="_blank" style="color:var(--accent,#3b82f6); text-decoration:none;" data-i18n="termsLink">الشروط والأحكام</a>
    <a href="/privacy.html" target="_blank" style="color:var(--accent,#3b82f6); text-decoration:none;" data-i18n="privacyLink">سياسة الخصوصية</a>
  </div>
  </div></div>

  <div id="aboutSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('aboutSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="aboutSectionTitle">ℹ️ عن البرنامج</h3><span class="settingsSectionArrow" id="aboutSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="aboutSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">
      <!-- v-about-lux: بطاقة الهوية -->
      <div style="position:relative; overflow:hidden; border:1px solid rgba(212,175,55,.4); border-radius:20px; padding:24px 16px 20px; text-align:center; background:radial-gradient(130% 100% at 50% 0%, rgba(212,175,55,.16), transparent 55%), var(--panel2,#161616); margin-bottom:14px;">
        <img src="/icons/omran-mark-64.png" alt="om ai" width="66" height="66" style="border-radius:17px; box-shadow:0 8px 28px rgba(212,175,55,.3);">
        <div style="font-size:12.5px; color:var(--muted); margin-top:10px;" data-i18n="aboutTagline">منصة عربية لبناء التطبيقات بالذكاء الاصطناعي</div>
        <div style="display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin-top:13px;">
          <span style="font-size:11px; padding:4px 11px; border-radius:999px; border:1px solid var(--border,#3a3a3a); color:var(--muted);" data-i18n="aboutChipPWA">تطبيق PWA</span>
          <span style="font-size:11px; padding:4px 11px; border-radius:999px; border:1px solid var(--border,#3a3a3a); color:var(--muted);" data-i18n="aboutChipLangs">١٤ لغة</span>
        </div>
      </div>

      <!-- v-about-lux: شبكة المزايا -->
      <div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:8px; margin-bottom:14px;">
        <div style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 10px; text-align:center; background:var(--panel2,rgba(255,255,255,.02));"><div style="font-size:22px;">💬</div><div style="font-size:11.5px; margin-top:6px; line-height:1.5;" data-i18n="aboutFeatChat">بناء تطبيقات كاملة بالمحادثة</div></div>
        <div style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 10px; text-align:center; background:var(--panel2,rgba(255,255,255,.02));"><div style="font-size:22px;">🧠</div><div style="font-size:11.5px; margin-top:6px; line-height:1.5;" data-i18n="aboutFeatProviders">٣ نماذج ذكاء: الكينج والسريع والعميق</div></div>
        <div style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 10px; text-align:center; background:var(--panel2,rgba(255,255,255,.02));"><div style="font-size:22px;">🎙️</div><div style="font-size:11.5px; margin-top:6px; line-height:1.5;" data-i18n="aboutFeatMaha">مها — مساعدتك الصوتية الحية</div></div>
        <div style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 10px; text-align:center; background:var(--panel2,rgba(255,255,255,.02));"><div style="font-size:22px;">🎨</div><div style="font-size:11.5px; margin-top:6px; line-height:1.5;" data-i18n="aboutFeatStudios">٧ استوديوهات إبداعية للصور</div></div>
        <div id="aboutStocksCard" style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 10px; text-align:center; background:var(--panel2,rgba(255,255,255,.02));"><div style="font-size:22px;">📈</div><div style="font-size:11.5px; margin-top:6px; line-height:1.5;" data-i18n="aboutFeatStocks">سوق الأسهم ومحفظة تعليمية</div></div>
        <div style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 10px; text-align:center; background:var(--panel2,rgba(255,255,255,.02));"><div style="font-size:22px;">🔒</div><div style="font-size:11.5px; margin-top:6px; line-height:1.5;" data-i18n="aboutFeatPrivacy">خصوصيتك أولوية</div></div>
      </div>

      <!-- v-about-lux: نبذة قابلة للطي -->
      <details style="border:1px solid var(--border,#333); border-radius:14px; padding:12px 14px; margin-bottom:16px; background:var(--panel2,rgba(255,255,255,.02));">
        <summary style="cursor:pointer; font-size:13px; font-weight:700; user-select:none;" data-i18n="aboutMoreSummary">📖 المزيد عن المنصة</summary>
        <div style="font-size: var(--fs-3); line-height:1.9; color:var(--text); margin-top:10px;" data-i18n="aboutText">
    <b>om ai</b> هو منصة عربية بالكامل لبناء التطبيقات بالذكاء الاصطناعي، طوّرها فريق om ai. يتيح لك التحدث مع الذكاء الاصطناعي بالعربية أو الإنجليزية للحصول فورًا على كود تطبيق كامل، مع محرر كود ومعاينة حيّة جنبًا إلى جنب.<br><br>
    يجمع التطبيق 3 نماذج ذكاء قوية في مكان واحد: 👑 الكينج للبناء والتعديل والتشخيص، ⚡ السريع للردود الفورية والدردشة، 🧠 العميق للتحليل والبحث والمستندات — مع البحث المباشر وتوليد الصور والمساعدة الصوتية والأقسام المتخصصة.<br><br>
    يعمل البرنامج كتطبيق PWA قابل للتثبيت على أندرويد وآيفون مثل أي تطبيق عادي، ويدعم المحادثة الصوتية (تحويل الكلام إلى نص والاستماع للردود)، مع نظام حسابات كامل (تسجيل دخول/تسجيل حساب/استرجاع كلمة المرور)، ووضع ضيف يتيح تجربة 20 رسالة مجانية دون تسجيل.<br><br>
    كل إعدادات المظهر والألوان قابلة للتخصيص بالكامل، وخصوصيتك دائمًا أولوية.
        </div>
      </details>

      <!-- AppGallery 6.4: معلومات خدمة العملاء ظاهرة داخل التطبيق (v-about-lux) -->
      <div id="supportContactBox" style="border:1px solid var(--border,#333); border-radius:16px; padding:14px; margin-top:16px; background:var(--panel2,rgba(255,255,255,.02));">
        <div style="display:flex; align-items:center; gap:8px; font-weight:800; font-size:13.5px; margin-bottom:8px;"><span style="width:4px; height:16px; border-radius:2px; background:#d4af37; display:inline-block;"></span><span data-i18n="aboutSupportTitle">📞 خدمة العملاء والدعم</span></div>
        <div style="font-size:12.5px; color:var(--muted); line-height:1.9;" data-i18n="aboutSupportDesc">نرد على استفساراتك خلال ٢٤-٤٨ ساعة.</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <a href="mailto:ommntr2712@gmail.com" style="text-decoration:none; font-size:12px; padding:8px 14px; border-radius:999px; border:1px solid rgba(212,175,55,.45); color:#d4af37; direction:ltr; unicode-bidi:isolate;">✉️ ommntr2712@gmail.com</a>
          <a href="/privacy.html" target="_blank" rel="noopener" style="text-decoration:none; font-size:12px; padding:8px 14px; border-radius:999px; border:1px solid var(--border,#3a3a3a); color:var(--text);">🔒 <span data-i18n="privacyLink">سياسة الخصوصية</span></a>
          <a href="/terms.html" target="_blank" rel="noopener" style="text-decoration:none; font-size:12px; padding:8px 14px; border-radius:999px; border:1px solid var(--border,#3a3a3a); color:var(--text);">📜 <span data-i18n="termsLink">الشروط والأحكام</span></a>
        </div>
      </div>

      <!-- v-about-lux: التواصل -->
      <div style="margin-top:16px; text-align:center;">
        <div style="font-weight:700; font-size:12.5px; margin-bottom:10px; color:var(--muted);" data-i18n="socialTitle">تابعنا على منصات التواصل</div>
        <!-- v-about-clean (١٨ أكتوبر): Instagram وX بروابط حساباتهما الحقيقيّة؛ WhatsApp مخفيّ (hidden) حتّى يصل المالك برقمه.
             v-social-all (طلب المالك ١٠ نوفمبر «ضيفلي الحسابات التواصل الاجتماعي كلها»): TikTok وYouTube وFacebook بروابط الحسابات الخمسة
             الموصولة بخدمة النشر — من روابط منشوراتها الحقيقيّة (حلقة الشيخ سلطان ٩ نوفمبر)، وقناة YouTube من oEmbed، وصفحة Facebook بعد تحويلها. -->
        <div style="display:flex; gap:14px; justify-content:center; flex-wrap:wrap;">
      <a href="https://www.instagram.com/omranaibuilder/" target="_blank" rel="noopener noreferrer" title="Instagram" aria-label="Instagram" style="text-decoration:none; display:flex; width:38px; height:38px; align-items:center; justify-content:center; border-radius:12px; background:linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888);">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 2 .25 2.6.5.7.28 1.2.6 1.7 1.1.5.5.9 1 1.1 1.7.25.6.44 1.4.5 2.6.06 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.06 1.2-.25 2-.5 2.6-.28.7-.6 1.2-1.1 1.7-.5.5-1 .9-1.7 1.1-.6.25-1.4.44-2.6.5-1.3.06-1.7.07-4.9.07s-3.6 0-4.9-.07c-1.2-.06-2-.25-2.6-.5-.7-.28-1.2-.6-1.7-1.1-.5-.5-.9-1-1.1-1.7-.25-.6-.44-1.4-.5-2.6C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.9c.06-1.2.25-2 .5-2.6.28-.7.6-1.2 1.1-1.7.5-.5 1-.9 1.7-1.1.6-.25 1.4-.44 2.6-.5C8.4 2.2 8.8 2.2 12 2.2zm0 1.8c-3.14 0-3.5 0-4.75.07-1 .05-1.6.2-1.98.35-.5.2-.85.42-1.22.8-.38.37-.6.72-.8 1.22-.15.38-.3.98-.35 1.98C2.8 8.5 2.8 8.86 2.8 12s0 3.5.07 4.75c.05 1 .2 1.6.35 1.98.2.5.42.85.8 1.22.37.38.72.6 1.22.8.38.15.98.3 1.98.35 1.25.07 1.61.07 4.75.07s3.5 0 4.75-.07c1-.05 1.6-.2 1.98-.35.5-.2.85-.42 1.22-.8.38-.37.6-.72.8-1.22.15-.38.3-.98.35-1.98.07-1.25.07-1.61.07-4.75s0-3.5-.07-4.75c-.05-1-.2-1.6-.35-1.98-.2-.5-.42-.85-.8-1.22-.37-.38-.72-.6-1.22-.8-.38-.15-.98-.3-1.98-.35C15.5 4 15.14 4 12 4zm0 3.4a4.6 4.6 0 110 9.2 4.6 4.6 0 010-9.2zm0 1.8a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zm4.8-2.2a1.08 1.08 0 110 2.16 1.08 1.08 0 010-2.16z"/></svg>
      </a>
      <a href="https://x.com/omranalsamxa3p" target="_blank" rel="noopener noreferrer" title="X / Twitter" aria-label="X" style="text-decoration:none; display:flex; width:38px; height:38px; align-items:center; justify-content:center; border-radius:12px; background:#000;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M18.9 2H22l-7.6 8.7L23.3 22h-6.9l-5.4-6.9L4.7 22H1.6l8.2-9.3L1 2h7.1l4.9 6.4L18.9 2zm-1.2 18h1.9L7.4 4H5.4l12.3 16z"/></svg>
      </a>
      <a href="https://www.tiktok.com/@omranaibuilderver" target="_blank" rel="noopener noreferrer" title="TikTok" aria-label="TikTok" style="text-decoration:none; display:flex; width:38px; height:38px; align-items:center; justify-content:center; border-radius:12px; background:#000;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M16.6 2h-3.3v13.5a3 3 0 11-2.1-2.9V9.2a6.1 6.1 0 104.4 5.9V8.5a7.8 7.8 0 004.6 1.5V6.8a4.6 4.6 0 01-3.6-4.8z"/></svg>
      </a>
      <a href="https://www.youtube.com/@omran-ai-builder" target="_blank" rel="noopener noreferrer" title="YouTube" aria-label="YouTube" style="text-decoration:none; display:flex; width:38px; height:38px; align-items:center; justify-content:center; border-radius:12px; background:#FF0000;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 00.5 6.2 31 31 0 000 12a31 31 0 00.5 5.8 3 3 0 002.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 002.1-2.1A31 31 0 0024 12a31 31 0 00-.5-5.8zM9.6 15.5v-7l6.3 3.5-6.3 3.5z"/></svg>
      </a>
      <a href="https://www.facebook.com/61595409062427" target="_blank" rel="noopener noreferrer" title="Facebook" aria-label="Facebook" style="text-decoration:none; display:flex; width:38px; height:38px; align-items:center; justify-content:center; border-radius:12px; background:#1877F2;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22h3.4z"/></svg>
      </a>
      <a href="#" hidden title="WhatsApp" style="text-decoration:none; display:none; width:38px; height:38px; align-items:center; justify-content:center; border-radius:12px; background:#25D366;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M17.5 14.4c-.3-.1-1.7-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6.1-.1.3-.3.4-.5.1-.1.2-.3.3-.5.1-.2 0-.4 0-.5C10 9 9.4 7.6 9.2 7c-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3 4.8 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.5-.3zM12 2a10 10 0 00-8.6 15L2 22l5.1-1.3A10 10 0 1012 2zm0 18.3c-1.6 0-3.2-.4-4.5-1.2l-.3-.2-3 .8.8-3-.2-.3A8.3 8.3 0 1120.3 12 8.3 8.3 0 0112 20.3z"/></svg>
      </a>
        </div>
        <div style="font-size:11px; color:var(--muted); opacity:.75; margin-top:16px;" data-i18n="aboutCopyright">© فريق om ai</div>
      </div>
      <div id="appVersionLabel" style="text-align:center; color:var(--muted); font-size:12px; opacity:.7; margin-top:18px; padding-bottom:6px; user-select:text;"></div>
  </div></div>


  <!-- v-owner-page (أمر عمران): صفحة المالك — الخزنة ولوحة التحكّم كانتا خارج نظام الصفحات
       فتظهران أسفل كلّ صفحة إعدادات. صارتا صفحة واحدة في القائمة، للمالك وحده. -->
  <div id="ownerSection" class="settingsPageSection" style="padding:14px; margin-bottom:18px;">
    <div class="settingsSectionHeader" onclick="toggleSettingsSection('ownerSection')" style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; user-select:none;"><h3 style="margin:0; font-size:14px;" data-i18n="ownerSectionTitle">👑 صفحة المالك</h3><span class="settingsSectionArrow" id="ownerSectionArrow" style="font-size:13px; transition:transform .2s; margin-inline-start:8px;">▶</span></div><div id="ownerSectionContent" class="settingsSectionContent" style="display:none; margin-top:12px;">

  <!-- v-secret-vault: خزنة الأسرار — للمالك وحده -->
  <div id="vaultSectionWrap" class="ownerCard" style="display:none;">
    <div class="ownerCardTitle" data-i18n="ownerVaultTitle">🔐 خزنة الأسرار</div>
    <div id="vaultSectionContent">
      <!-- v-vault-no-desc: شرح الخزنة وسطر الصلاحيّتين حُذفا بطلب المالك («شيل هذا الكلام كله») — حالة المفتاح تقول ما ينقص -->
      <div id="vaultGhStatus" style="margin-top:10px; font-size:12.5px; background:var(--panel2); border-radius:var(--r-2); padding:8px 12px;">…</div>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <input type="password" id="vaultGhInput" autocomplete="off" spellcheck="false" placeholder="ghp_… أو github_pat_…" data-i18n-placeholder="ownerVaultTokenPh" style="flex:1; min-width:0; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12.5px; direction:ltr;">
        <button type="button" onclick="vaultSave('github_token')" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="save">حفظ</button>
        <button type="button" onclick="vaultClear('github_token')" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="bgImgDelete">حذف</button>
      </div>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <input type="text" id="vaultRepoInput" value="OMRAN77/omran-ai-builder" spellcheck="false" style="flex:1; min-width:0; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12.5px; direction:ltr;">
        <button type="button" onclick="vaultTest()" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="ownerVaultTest">فحص المفتاح</button>
      </div>
      <div id="vaultTestBox" style="display:none; margin-top:8px; font-size:12.5px; line-height:1.8; background:var(--panel2); border-radius:var(--r-2); padding:8px 12px; white-space:pre-wrap;"></div>
    </div>
  </div>

  <div id="adminSectionWrap" class="ownerCard" style="display:none;">
    <div class="ownerCardTitle" data-i18n="adminPanelTitle">🛠️ لوحة التحكم (خاص بالمالك)</div>
    <div id="adminSectionContent">
      <button type="button" id="adminStatsRefreshBtn" onclick="loadAdminStats()" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:13px; cursor:pointer; margin-bottom:10px;" data-i18n="ownerStatsRefresh">🔄 تحديث الإحصائيات</button>
      <!-- v-claude-diag: فحص مفتاح كلود الفعلي في الخادم — يحسم «فيه رصيد» من عدمه -->
      <button type="button" id="adminClaudeDiagBtn" onclick="adminClaudeDiag()" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:13px; cursor:pointer; margin-bottom:10px; margin-inline-start:8px;" data-i18n="ownerClaudeDiag">👑 فحص مفتاح كلود</button>
      <div id="adminClaudeDiagBox" style="display:none; font-size:12.5px; line-height:1.8; background:var(--panel2); border-radius:var(--r-2); padding:10px 12px; white-space:pre-wrap; word-break:break-all; margin-bottom:10px;"></div>
      <div id="adminStatsBox" style="font-size: var(--fs-3); line-height:1.9; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; white-space:pre-wrap;"><span data-i18n="ownerStatsHint">اضغط "تحديث" لعرض الإحصائيات...</span></div>
      <div style="margin-top:14px; font-size:13px; font-weight:700; opacity:.8;" data-i18n="ownerUsersTitle">👤 إدارة المستخدمين (حظر / حذف / رسالة)</div>
      <!-- v-owner-reset-find: الجدول أحدث ٦٠ تسجيلًا فقط — رابط الاسترجاع لأيّ حساب بإيميله أو اسمه -->
      <div style="display:flex; gap:8px; margin-top:8px;">
        <input type="text" id="adminResetInput" autocomplete="off" spellcheck="false" placeholder="إيميل أو اسم مستخدم" data-i18n-placeholder="ownerVipPh" style="flex:1; min-width:0; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12.5px;">
        <button type="button" onclick="adminResetLinkFind()" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;">🔑 <span data-i18n="ownerResetTitle">رابط استرجاع الحساب</span></button>
      </div>
      <!-- v-owner-link-sub: اشتراك Stripe دُفع بلا دخول (قبل ٢٥ سبتمبر) يُربط بحساب صاحبه — الدفعات الفائتة تُضاف والتجديد بعدها يُشحن وحده -->
      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px;">
        <input type="text" id="adminLinkUserInput" dir="auto" autocomplete="off" spellcheck="false" placeholder="إيميل أو اسم مستخدم" data-i18n-placeholder="ownerVipPh" style="flex:1 1 160px; min-width:0; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12.5px;">
        <input type="text" id="adminLinkSubInput" dir="auto" autocomplete="off" spellcheck="false" placeholder="رقم الاشتراك (sub_…)" data-i18n-placeholder="ownerLinkSubPh" style="flex:1 1 160px; min-width:0; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12.5px;">
        <button type="button" onclick="adminLinkSubscription()" style="flex:none; padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;">🔗 <span data-i18n="ownerLinkSubBtn">ربط اشتراك Stripe</span></button>
      </div>
      <div id="adminUsersTable" style="margin-top:8px; background:var(--panel2); border-radius:var(--r-2); padding:6px 10px; max-height:320px; overflow-y:auto;"></div>

      <!-- v-sec-knowledge-approve: مراجعة حقائق «المعرفة الجماعيّة» قبل حقنها — يُملأ بالـJS بأزرار إيموجي بلا نصّ مترجَم جديد. -->
      <div id="knowledgeFactsBox" style="margin-top:14px;"></div>

      <div style="margin-top:18px; font-size:13px; font-weight:700; opacity:.8;" data-i18n="ownerVipTitle">⭐ صلاحيات VIP (بلا حدود)</div>
      <div style="display:flex; gap:8px; margin-top:8px;">
        <input type="text" id="vipInput" placeholder="إيميل أو اسم مستخدم" data-i18n-placeholder="ownerVipPh" style="flex:1; min-width:0; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--border); background:var(--panel2); color:var(--text); font-size:12.5px;">
        <button type="button" id="vipAddBtn" onclick="addVipUser()" style="padding:8px 14px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="ownerVipAdd">➕ إضافة</button>
      </div>
      <div id="vipListBox" style="margin-top:8px; background:var(--panel2); border-radius:var(--r-2); padding:6px 10px; max-height:240px; overflow-y:auto;"></div>


      <div style="margin-top:18px; font-size:13px; font-weight:700; opacity:.8;" data-i18n="ownerHealthTitle">🩺 فحص النظام</div>
      <div style="display:flex; gap:8px; margin-top:8px;">
        <button type="button" id="adminHealthBtn" onclick="runHealthCheck()" style="flex:1; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="ownerHealthRun">🩺 افحص الآن</button>
        <button type="button" id="adminRedisUsageBtn" onclick="redisUsageCheck()" style="flex:1; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="ownerRedisUsage">💾 ما يملأ القاعدة</button>
        <button type="button" id="adminHealthClearBtn" onclick="clearClientErrors()" style="flex:1; padding:8px 10px; border-radius:var(--r-2); border:1px solid #a33; background:var(--panel2); color:#e66; font-size:12px; cursor:pointer;" data-i18n="ownerClearErrors">🧹 مسح سجل الأخطاء</button>
      </div>
      <div style="display:flex; gap:8px; margin-top:8px;">
        <button type="button" id="adminCostsBtn" onclick="subscriberCostsCheck()" style="flex:1; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="ownerCosts">💵 تكلفة المشتركين هذا الشهر</button>
        <button type="button" id="adminMailCheckBtn" onclick="mailPushCheck()" style="flex:1; padding:8px 10px; border-radius:var(--r-2); border:1px solid var(--accent); background:var(--panel2); color:var(--text); font-size:12px; cursor:pointer;" data-i18n="ownerMailCheck">📧 جرّب البريد والإشعار</button>
      </div>
      <div id="adminHealthBox" style="margin-top:10px; font-size:12.5px; line-height:1.9; background:var(--panel2); border-radius:var(--r-2); padding:12px 14px; white-space:pre-wrap;"><span data-i18n="ownerHealthHint">اضغط "افحص الآن" لتشغيل الفحص...</span></div>
    </div>
  </div>

  </div></div>

  <button type="button" id="settingsLogoutBtn" style="display:none !important; width:100%; margin-top:18px; padding:12px; border-radius:var(--r-2); border:none; background:none; color:#fff; font-weight:700; font-size:14px; cursor:pointer;">🔑 <span id="settingsLogoutBtnLabel" data-i18n="loginAction">دخول</span></button>

  <div style="height:24px;"></div>

  <div id="checkoutModalOverlay" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,.6); z-index:9999; align-items:center; justify-content:center;">
    <div style="background:var(--panel); border-radius:var(--r-3); padding:20px; width:min(420px, 92vw); max-height:88vh; overflow-y:auto; position:relative;">
      <button type="button" onclick="closeCheckout(true)" style="position:absolute; inset-inline-end:12px; top:12px; background:none; border:none; font-size:20px; cursor:pointer; color:var(--text);">✕</button>
      <h3 style="margin:0 0 4px;" data-i18n="checkoutTitle">إتمام الاشتراك</h3>
      <div id="checkoutPlanLabel" style="font-size: var(--fs-3); color:var(--muted); margin-bottom:14px;"></div>


      <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
        

        <button type="button" onclick="clickGooglePay()" style="display:flex; align-items:center; justify-content:center; gap:8px; padding:12px 14px; border-radius:10px; border:1px solid #dadce0; background:#fff; color:#3c4043; cursor:pointer; font-size: var(--fs-3); font-weight:600;">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.66-.22-2.44H12v4.62h6.47c-.28 1.5-1.13 2.77-2.4 3.63v3.02h3.89c2.27-2.09 3.56-5.17 3.56-8.83z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.89-3.02c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.76-2.11-6.7-4.94H1.28v3.11C3.26 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.3 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.39-2.29V6.6H1.28A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4.02-3.11z"/>
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.28 6.6l4.02 3.11c.94-2.83 3.58-4.94 6.7-4.94z"/>
          </svg>
          <span data-i18n="checkoutGooglePay">Google Pay</span>
        </button>

        <button type="button" onclick="startStripeCheckout()" style="display:flex; align-items:center; gap:10px; padding:12px 14px; border-radius:10px; border:2px solid #c9a227; background:var(--panel2); cursor:pointer; font-size: var(--fs-3); color:var(--text); font-weight:600;">
          <span style="font-size:20px;">💳</span>
          <span data-i18n="checkoutCardOption">بطاقة</span>
        </button>

        <div id="paypalButtonContainer" style="min-height:45px;"></div>
        <button type="button" id="paypalFallbackBtn" onclick="startPaypalCheckout()" style="display:none; align-items:center; justify-content:center; gap:8px; padding:12px 14px; border-radius:10px; border:none; background:#0070ba; color:#fff; cursor:pointer; font-size: var(--fs-3); font-weight:600;">
          <span style="font-size:20px;">🅿️</span>
          <span>PayPal</span>
        </button>
      </div>
      <div id="checkoutStatusMsg" style="margin-top:12px; font-size: var(--fs-3); text-align:center;"></div>
    </div>
  </div>

  <!-- v-settings-sheet (طلب عمران): الزران مخفيان — الحفظ تلقائي عند الإغلاق
       والسحب لأسفل يغلق. العنصران باقيان لأن app-06 يربطهما بالمعرف. -->
  <div class="dlg-actions" style="display:none;">
    <button class="btn" id="btnCancelSettings" style="background:none; border:none; box-shadow:none;">✖️ <span data-i18n="cancel">إلغاء</span></button>
    <button class="btn primary" id="btnSaveSettings" style="background:none; border:none; box-shadow:none; color:var(--accent);">💾 <span data-i18n="save">حفظ</span></button>
  </div>
</dialog>

<dialog id="clockDialog" style="width:480px;">
  <h3 style="margin-top:0;" data-i18n="clockDialogTitle">🕌🕐 التقويم والوقت</h3>

  <div id="clockMainBox" style="border:1px solid var(--border); border-radius:var(--r-3); padding:16px; margin-bottom:16px; background:var(--panel2); text-align:center;">
    <div id="clockGregorianTime" style="font-size:32px; font-weight:700; letter-spacing:1px; direction:ltr;">--:--:--</div>
    <div id="clockGregorianDate" style="font-size: var(--fs-3); color:var(--muted); margin-top:6px;">--</div>
    <div style="height:1px; background:var(--border); margin:12px 0;"></div>
    <div id="clockHijriDate" style="font-size: var(--fs-2); font-weight: var(--w-bold);">--</div>
    <div style="font-size: var(--fs-5); color:var(--muted); margin-top:2px;" data-i18n="clockLocalTZ">توقيتك المحلي</div>
  </div>

  <label data-i18n="clockSelectCountry">اختر الدولة / المدينة</label>
  <select id="clockTZSelect"></select>

  <div id="clockSelectedBox" style="border:1px solid var(--border); border-radius:var(--r-3); padding:14px; margin:10px 0 16px; background:var(--panel2); text-align:center;">
    <div id="clockSelectedTime" style="font-size:26px; font-weight:700; direction:ltr;">--:--:--</div>
    <div id="clockSelectedMeta" style="font-size:12px; color:var(--muted); margin-top:4px;">--</div>
  </div>

  <label data-i18n="clockWorldLabel">🌍 الساعة العالمية</label>
  <div id="clockWorldStrip" style="display:flex; flex-direction:column; gap:8px; margin-top:6px;"></div>

  <div class="dlg-actions">
    <button class="btn" id="btnCloseClock">✖️ <span data-i18n="cancel">إلغاء</span></button>
    <button class="btn primary" id="btnSaveClock">💾 <span data-i18n="save">حفظ</span></button>
  </div>
</dialog>

<!-- Templates gallery modal -->
<dialog id="templatesModal" style="border:1px solid #262b36; border-radius:var(--r-4); background:#000000; color:#eef0f6; max-width:920px; width:92vw; max-height:85vh; padding:0;">
  <div style="display:flex; align-items:center; justify-content:space-between; padding:calc(18px + env(safe-area-inset-top, 0px)) 22px 18px; border-bottom:1px solid #262b36;">
    <h3 style="margin:0; font-size:18px;" data-i18n="templatesModalTitle">🧩 اختر قالبًا جاهزًا</h3>
    <button type="button" id="btnCloseTemplates" style="width:38px; height:38px; min-width:38px; border-radius:50%; background:#fff; color:#12141d; border:none; font-size:18px; font-weight:700; cursor:pointer; box-shadow:var(--sh-1); display:flex; align-items:center; justify-content:center; padding:0;">✕</button>
  </div>
  <div id="templatesGrid" style="display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:14px; padding:22px; overflow-y:auto; max-height:calc(85vh - 60px);"></div>
  <div id="templatePreviewWrap" style="display:none; position:relative; height:calc(85vh - 60px);">
    <button type="button" id="btnClosePreviewTpl" style="position:absolute; top:calc(12px + env(safe-area-inset-top, 0px)); inset-inline-start:12px; z-index:5; width:38px; height:38px; border-radius:50%; background:#fff; color:#12141d; border:none; font-size:18px; font-weight:700; cursor:pointer; box-shadow:var(--sh-1); display:flex; align-items:center; justify-content:center; padding:0;">✕</button>
    <iframe id="templatePreviewFrame" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-presentation allow-pointer-lock" allow="autoplay; fullscreen" allowfullscreen style="width:100%; height:100%; border:0; background:#fff;"></iframe>
    <div style="position:absolute; bottom:0; inset-inline:0; padding:14px 22px; background:linear-gradient(0deg,#12141d,transparent); display:flex; justify-content:flex-end;">
      <button type="button" class="btn primary" id="btnUseThisTemplate" data-i18n="useThisTemplate">✅ استخدام هذا القالب</button>
    </div>
  </div>
</dialog>`;
  // — توحيد العملة: يحمّل المحرّك المشترك ويركّبه على شاشة الباقات —
  function __mountCur() {
    function go() {
      var root = document.getElementById('settingsDialog');
      var sel = document.getElementById('setCurSel');
      if (root && sel && window.OmranCur) { try { window.OmranCur.mount(root, sel); } catch (e) { typeof __swallow === 'function' && __swallow(e, 'partials-settings:860');} } // guard-ok: تعثّر منتقي العملة يجب ألّا يُسقط شاشة الإعدادات كلّها
    }
    function loadCur() {
      if (window.OmranCur) { go(); return; }
      var sc = document.querySelector('script[data-omran-cur]');
      if (!sc) {
        sc = document.createElement('script');
        sc.src = '/js/currency.js?v=5'; /* v-cur-display · v-i18n-14: أسماء الدول بالنيباليّة */
        sc.charset = 'utf-8';
        sc.setAttribute('data-omran-cur', '1');
        sc.addEventListener('load', go);
        document.head.appendChild(sc);
      } else { sc.addEventListener('load', go); }
    }
    if (window.OmranGeo) { loadCur(); return; }
    var g = document.querySelector('script[data-omran-geo]');
    if (!g) {
      g = document.createElement('script');
      g.src = '/js/geo.js?v=589';
      g.charset = 'utf-8';
      g.setAttribute('data-omran-geo', '1');
      g.addEventListener('load', loadCur);
      g.addEventListener('error', loadCur);
      document.head.appendChild(g);
    } else { g.addEventListener('load', loadCur); }
  }
  // — دوال التفاعل في قسم «حسابي» والباركود والمشاركة —
  window.acctToggleRow = function(id, btn) {
    var p = document.getElementById(id);
    if (!p) return;
    var open = p.style.display === 'none' || !p.style.display;
    p.style.display = open ? 'block' : 'none';
    var s = btn ? (btn.querySelector('svg:last-of-type') || btn.querySelector('svg')) : null;
    if (s) s.style.transform = open ? 'rotate(90deg)' : '';
  };
  window.acctToggleQr = function() {
    var q = document.getElementById('acctQrBox');
    if (q) q.style.display = (q.style.display === 'none' || !q.style.display) ? 'block' : 'none';
    if (q && q.style.display === 'block' && window.acctPaintQr) window.acctPaintQr();
    // v-acct-referral-i18n: نصّ الزرّ ومفتاحه يتبعان الحالة (كان «فتح الباركود» بعد الفتح أيضًا)
    var b = document.getElementById('acctQrBtn');
    if (q && b) {
      var k = q.style.display === 'block' ? 'acctQrClose' : 'acctQrOpen';
      b.setAttribute('data-i18n', k);
      var v = (typeof window.t === 'function') ? window.t(k) : '';
      if (v && v !== k) b.textContent = v;
    }
  };
  // v-qr-one: باركود واحد لكلّ الأجهزة برابط دعوة صاحب الحساب — /app يرسل كلّ جهاز إلى تطبيقه (download.html).
  // يُرسم هنا بـjs/qr.js (بلا شبكة) ويُعاد فقط إن تغيّر الرابط؛ «تحميل الباركود» ينزّل الصورة المرسومة نفسها.
  // الضيف (بلا دعوة) ينزّل الصورة الثابتة: داخل تطبيق هواوي رابط data: يُرفع للخادم برمز الجلسة فيُرفض للضيف،
  // ورابط https ينزّله منزّل النظام؛ والثابتة (/download) تحوّل كـ/app تمامًا. «إرسال ومشاركة» يرسل الرابط نفسه.
  window.acctQrLink = function(refLink) {
    var m = /[?&]ref=([^&#]*)/.exec(refLink || '');
    var ref = m ? decodeURIComponent(m[1]) : '';
    return location.origin + '/app' + (/^[a-zA-Z0-9_-]{3,64}$/.test(ref) ? '?ref=' + ref : '');
  };
  window.acctPaintQr = function() {
    var cv = document.getElementById('acctQrCanvas');
    if (!cv) return;
    var u = document.getElementById('acctReferralLink');
    var link = window.acctQrLink(u && u.value);
    if (cv.getAttribute('data-link') === link) return;
    var paint = function() {
      cv.setAttribute('data-link', link);
      window.OmranQR.draw(cv, link, { px: 720, logo: '/icons/ai-hub-mark-256.png' }, function() {
        var a = document.getElementById('acctQrDl');
        try { if (a) a.href = /[?&]ref=/.test(link) ? cv.toDataURL('image/png') : '/icons/omran-qr-code.png'; } catch (e) { typeof __swallow === 'function' && __swallow(e, 'partials-settings:927'); /* guard-ok — لوحة ملوّثة لا تُصدَّر؛ الباركود ظاهر ويُمسح من الشاشة */ }
      });
    };
    if (window.OmranQR) return paint();
    var sc = document.createElement('script');
    sc.src = '/js/qr.js?v=1';
    sc.onload = paint;
    sc.onerror = function() { if (sc.parentNode) sc.parentNode.removeChild(sc); }; // الفتح التالي يعيد المحاولة بوسم واحد
    document.head.appendChild(sc);
  };
  // v-acct-referral-i18n: نصّ المشاركة وprompt بمفاتيح، والنسخ يومض على الزرّ نفسه بدل alert عربيّ في كلّ اللغات
  window.acctShareApp = async function() {
    var tt = function(k) { var v = (typeof window.t === 'function') ? window.t(k) : ''; return (v && v !== k) ? String(v) : ''; };
    var u = document.getElementById('acctReferralLink');
    var shareUrl = window.acctQrLink ? window.acctQrLink(u && u.value) : ((u && u.value) ? u.value : 'https://omran-ai-builder.vercel.app/app');
    if (typeof window.omranShareSheet === 'function') { window.omranShareSheet({ url: shareUrl, text: tt('acctShareText') }); return; } // v-share-sheet: نافذة المشاركة الموحّدة (app-45) — تُفتح داخل حوار الإعدادات
    if (navigator.share) {
      try { await navigator.share({ title: 'om ai', text: tt('acctShareText'), url: shareUrl }); } catch (e) { typeof __swallow === 'function' && __swallow(e, 'partials-settings:944'); /* guard-ok — إلغاء نافذة المشاركة من المستخدم طبيعي */ }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        var b = document.getElementById('acctShareBtn');
        var done = tt('acctReferralCopied');
        if (b && done) { b.textContent = done; setTimeout(function() { b.textContent = tt('acctShareBtn') || b.textContent; }, 1500); }
      } catch (e2) {
        prompt(tt('acctCopyPrompt'), shareUrl);
      }
    }
  };
  function __loadThemes() {
    if (window.applyAppTheme) return;
    var sc = document.createElement('script');
    sc.src = '/js/themes.js?v=441';
    sc.charset = 'utf-8';
    document.head.appendChild(sc);
  }
  if (document.readyState === 'loading') { document.write(H); __mountCur(); __loadThemes(); return; }
  var d = document.createElement('div'); d.innerHTML = H;
  var f = document.createDocumentFragment();
  while (d.firstChild) f.appendChild(d.firstChild);
  (S && S.parentNode ? S.parentNode : document.body).insertBefore(f, S || null);
  __mountCur();
  __loadThemes();
})();
