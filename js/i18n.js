// Arabic (default) + English strings for Sahra TV. Same keys as the phone app where they exist.
(function () {
  var ar = {
    appName: 'سهرة', tabHome: 'الرئيسية', tabSearch: 'البحث', tabList: 'قائمتي', tabAddons: 'الإضافات', settings: 'الإعدادات',
    play: 'تشغيل', resume: 'استئناف', myList: 'قائمتي', added: 'في قائمتي', info: 'المعلومات', more: 'المزيد',
    continueWatching: 'تابع المشاهدة', popularMovies: 'الأفلام الرائجة', popularSeries: 'المسلسلات الرائجة', featuredMovies: 'أفلام مختارة',
    featuredSeries: 'مسلسلات مختارة', openMovies: 'أفلام مفتوحة المصدر', loading: 'جارٍ التحميل…', retry: 'إعادة المحاولة',
    error: 'تعذّر تحميل المحتوى.', noResults: 'لا توجد نتائج.', searchPh: 'ابحث عن فيلم أو مسلسل',
    searchHint: 'اكتب اسم عمل للبحث في الإضافات المثبّتة. اضغط OK على الحقل لفتح لوحة المفاتيح.',
    season: 'الموسم {n}', specials: 'حلقات خاصة', episodes: 'الحلقات', episode: 'الحلقة {n}', cast: 'البطولة',
    genres: 'التصنيفات', sources: 'مصادر التشغيل', noSources: 'لا تتوفر مصادر تشغيل مباشرة لهذا العمل من الإضافات المثبّتة.',
    fetchingSources: 'جارٍ جلب المصادر…', vidapiSource: 'VidAPI (مشغّل مدمج)', embedHint: 'مشغّل ويب مدمج', embedNoCtl: 'مشغّل {p} لا يتيح التقديم من الريموت. استخدم مؤشر Magic Remote داخل المشغّل.', embedNoPause: 'مشغّل {p} لا يتيح الإيقاف من الريموت. استخدم مؤشر Magic Remote داخل المشغّل.', embedSubsHint: 'الترجمة من داخل المشغّل: وجّه مؤشر Magic Remote إلى زر الترجمة واضغط.', lastUsed: '· آخر اختيار', embedFail: 'لم يجد {p} أي خادم لهذا العنوان. جرّب مصدرًا آخر.', vidapiOpt: 'إظهار مصدر VidAPI', vidapiHint: 'مشغّل ويب خارجي بترجمة عربية',
    listEmpty: 'قائمتك فارغة. أضف الأعمال التي تودّ مشاهدتها لاحقًا.',
    addonsTitle: 'الإضافات', install: 'تثبيت', installUrlPh: 'رابط ملف manifest.json للإضافة', installing: 'جارٍ التثبيت…',
    installedOk: 'تم تثبيت الإضافة.', installFail: 'تعذّر تثبيت الإضافة. تحقّق من الرابط.', remove: 'إزالة', core: 'أساسية',
    enabled: 'مفعّلة', disabled: 'معطّلة', httpWarn: 'اتصال غير مشفّر',
    addonDisclaimer: 'أنت مسؤول عن الإضافات التي تثبّتها وعن المحتوى الذي تصل إليه عبرها. التطبيق لا يستضيف أي محتوى. مصادر التورنت غير مدعومة على التلفاز وتُخفى تلقائيًا.',
    whoWatching: 'من يشاهد الآن؟', enterPin: 'أدخل رمز PIN', wrongPin: 'الرمز غير صحيح.', kidsBadge: 'أطفال', switchProfile: 'تبديل الملف',
    secAccount: 'الحساب والمزامنة', secPlayback: 'التشغيل', secLanguage: 'اللغة', secAbout: 'حول التطبيق',
    appLang: 'لغة التطبيق', subLang: 'لغة الترجمة', subFallback: 'لغة الترجمة البديلة', autoSubs: 'تشغيل الترجمة تلقائيًا',
    playMode: 'طريقة التشغيل', mode_addons: 'مصادر الإضافات', mode_vidapi: 'VidAPI', mode_ask: 'اسألني كل مرة',
    autoNext: 'تشغيل الحلقة التالية تلقائيًا', resumeOpt: 'المتابعة من حيث توقفت', on: 'تشغيل', off: 'إيقاف',
    signIn: 'تسجيل الدخول', signOut: 'تسجيل الخروج', email: 'البريد الإلكتروني', password: 'كلمة المرور',
    signedInAs: 'مسجّل باسم {e}', notSignedIn: 'غير مسجّل. سجّل بنفس حساب الهاتف لمزامنة الملفات و«تابع المشاهدة».',
    syncOk: 'تمت المزامنة', syncing: 'جارٍ المزامنة…', syncErr: 'تعذّرت المزامنة', syncNow: 'مزامنة الآن',
    errCreds: 'البريد أو كلمة المرور غير صحيحة.', errNetwork: 'تعذّر الاتصال بالشبكة.', errTooMany: 'محاولات كثيرة، حاول لاحقًا.', errGeneric: 'حدث خطأ، حاول مرة أخرى.',
    subtitles: 'الترجمة', subsOff: 'بدون ترجمة', back: 'رجوع', next: 'التالي', nextEp: 'الحلقة التالية',
    playFail: 'تعذّر تشغيل هذا المصدر. جرّب مصدرًا آخر.', tryNext: 'جارٍ تجربة رابط بديل…', version: 'الإصدار',
    aboutText: 'سهرة للتلفاز — نسخة LG webOS. تطوير za7ef.', exitQ: 'هل تريد الخروج من سهرة؟', exit: 'خروج', cancel: 'إلغاء',
    min: 'د', rating: 'التقييم', directLink: 'تشغيل رابط مباشر', open: 'فتح', ok: 'حسنًا'
  };
  var en = {
    appName: 'Sahra', tabHome: 'Home', tabSearch: 'Search', tabList: 'My List', tabAddons: 'Add-ons', settings: 'Settings',
    play: 'Play', resume: 'Resume', myList: 'My List', added: 'In My List', info: 'Info', more: 'More',
    continueWatching: 'Continue Watching', popularMovies: 'Trending Movies', popularSeries: 'Trending Series', featuredMovies: 'Featured Movies',
    featuredSeries: 'Featured Series', openMovies: 'Open Movies', loading: 'Loading…', retry: 'Retry', error: 'Could not load content.',
    noResults: 'No results.', searchPh: 'Search movies or series', searchHint: 'Type a title to search your installed add-ons. Press OK on the field to open the keyboard.',
    season: 'Season {n}', specials: 'Specials', episodes: 'Episodes', episode: 'Episode {n}', cast: 'Cast', genres: 'Genres',
    sources: 'Sources', noSources: 'No direct sources from your installed add-ons.', fetchingSources: 'Fetching sources…',
    vidapiSource: 'VidAPI (embedded player)', embedHint: 'Embedded web player', embedNoCtl: '{p} does not allow seeking from the remote. Use the Magic Remote pointer inside the player.', embedNoPause: '{p} does not allow pausing from the remote. Use the Magic Remote pointer inside the player.', embedSubsHint: 'Subtitles are inside the player: point the Magic Remote at its CC button and click.', lastUsed: '· last used', embedFail: '{p} found no server for this title. Try another source.', vidapiOpt: 'Show VidAPI source', vidapiHint: 'External web player with Arabic subtitles', listEmpty: 'Your list is empty.',
    addonsTitle: 'Add-ons', install: 'Install', installUrlPh: 'Add-on manifest.json URL', installing: 'Installing…', installedOk: 'Add-on installed.',
    installFail: 'Could not install the add-on.', remove: 'Remove', core: 'Core', enabled: 'Enabled', disabled: 'Disabled', httpWarn: 'Unencrypted',
    addonDisclaimer: 'You are responsible for the add-ons you install. The app hosts no content. Torrent sources are not supported on TV and are hidden.',
    whoWatching: "Who's watching?", enterPin: 'Enter PIN', wrongPin: 'Wrong PIN.', kidsBadge: 'Kids', switchProfile: 'Switch profile',
    secAccount: 'Account & sync', secPlayback: 'Playback', secLanguage: 'Language', secAbout: 'About',
    appLang: 'App language', subLang: 'Subtitle language', subFallback: 'Fallback subtitle language', autoSubs: 'Subtitles on automatically',
    playMode: 'Playback mode', mode_addons: 'Add-on sources', mode_vidapi: 'VidAPI', mode_ask: 'Ask every time',
    autoNext: 'Auto-play next episode', resumeOpt: 'Resume where I left off', on: 'On', off: 'Off',
    signIn: 'Sign in', signOut: 'Sign out', email: 'Email', password: 'Password', signedInAs: 'Signed in as {e}',
    notSignedIn: 'Not signed in. Use your phone account to sync profiles and Continue Watching.',
    syncOk: 'Synced', syncing: 'Syncing…', syncErr: 'Sync failed', syncNow: 'Sync now',
    errCreds: 'Wrong email or password.', errNetwork: 'Network error.', errTooMany: 'Too many attempts, try later.', errGeneric: 'Something went wrong.',
    subtitles: 'Subtitles', subsOff: 'Off', back: 'Back', next: 'Next', nextEp: 'Next episode', playFail: 'This source failed. Try another.',
    tryNext: 'Trying a fallback link…', version: 'Version', aboutText: 'Sahra TV for LG webOS. By za7ef.', exitQ: 'Exit Sahra?', exit: 'Exit', cancel: 'Cancel',
    min: 'min', rating: 'Rating', directLink: 'Play a direct link', open: 'Open', ok: 'OK'
  };
  var STR = { ar: ar, en: en };
  var cur = 'ar';
  window.I18N = {
    set: function (l) { cur = STR[l] ? l : 'ar'; document.documentElement.lang = cur; document.documentElement.dir = cur === 'ar' ? 'rtl' : 'ltr'; },
    get: function () { return cur; },
    rtl: function () { return cur === 'ar'; }
  };
  window.t = function (k, vars) {
    var s = (STR[cur] && STR[cur][k]) || en[k] || k;
    if (vars) for (var v in vars) s = s.split('{' + v + '}').join(String(vars[v]));
    return s;
  };
  window.CONTENT_LANGS = [['ar', 'العربية', 'ara'], ['en', 'English', 'eng'], ['fr', 'Français', 'fre'], ['es', 'Español', 'spa'],
    ['tr', 'Türkçe', 'tur'], ['ur', 'اردو', 'urd'], ['id', 'Bahasa Indonesia', 'ind'], ['hi', 'हिन्दी', 'hin'], ['de', 'Deutsch', 'ger'],
    ['ja', '日本語', 'jpn'], ['ko', '한국어', 'kor'], ['pt', 'Português', 'por']];
})();
