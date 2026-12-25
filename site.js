/* Whirlpick: cookie consent, third-party loader and contact form. Nothing external loads until consent allows it. */
(function () {
  'use strict';
  var CFG = window.SITE_CONFIG || {}, KEY = 'twp_consent', YEAR = 365 * 24 * 3600 * 1000;
  var COOKIES = /*COOKIES*/{"necessary": [["twp_consent (browser storage)", "12 months", "Remembers your cookie choice so the banner is not shown on every visit.", ""], ["whirlpick:v1\u2026 (browser storage)", "Until you clear it", "Keeps your wheels, results and settings on this device so they are still there on your next visit. Never sent to us.", ""]], "functional": [], "analytics": [["_ga", "2 years", "Google Analytics: tells visitors apart to count visits.", "ga4"], ["_ga_<ID>", "2 years", "Google Analytics: keeps the state of the current session.", "ga4"], ["_clck", "1 year", "Microsoft Clarity: remembers the Clarity user ID and preferences.", "clarity"], ["_clsk", "1 day", "Microsoft Clarity: joins page views into one session recording.", "clarity"]], "performance": [], "advertisement": [["__gads", "13 months", "Google AdSense: measures ad interactions and helps prevent the same ad being shown too often.", "adsense"], ["__gpi", "13 months", "Google AdSense: same purpose as __gads.", "adsense"]]}/*END*/;
  // [title, text, customise, reject, accept, save, policy, modalTitle, modalIntro, always, more, none, settings, [5 names], [5 descriptions]]
  var L = {
    en: ['We value your privacy', 'We use cookies to keep the site working and, with your permission, to measure visits and show ads. You can accept all, reject all, or choose.', 'Customise', 'Reject All', 'Accept All', 'Save My Preferences', 'Cookie Policy', 'Customise consent preferences', 'Choose which kinds of cookies you allow. Necessary cookies are always on because the site cannot work without them.', 'Always Active', 'Show more', 'No cookies to display.', 'Cookie settings',
      ['Necessary', 'Functional', 'Analytics', 'Performance', 'Advertisement'],
      ['Needed for the site to work, such as remembering your cookie choice. These cannot be switched off.', 'Help with extra features such as sharing a page or sending the contact form.', 'Help us understand how visitors use the site, for example which tools are used most.', 'Help measure and improve loading speed and stability.', 'Used to show ads and measure how they perform.']],
    es: ['Valoramos tu privacidad', 'Usamos cookies para que el sitio funcione y, con tu permiso, para medir las visitas y mostrar anuncios. Puedes aceptar todas, rechazar todas o elegir.', 'Personalizar', 'Rechazar todas', 'Aceptar todas', 'Guardar mis preferencias', 'Política de cookies', 'Personalizar las preferencias de consentimiento', 'Elige qué tipos de cookies permites. Las cookies necesarias están siempre activas porque el sitio no puede funcionar sin ellas.', 'Siempre activas', 'Mostrar más', 'No hay cookies que mostrar.', 'Configuración de cookies',
      ['Necesarias', 'Funcionales', 'Analíticas', 'Rendimiento', 'Publicidad'],
      ['Necesarias para que el sitio funcione, por ejemplo para recordar tu elección de cookies. No se pueden desactivar.', 'Ayudan con funciones adicionales, como compartir una página o enviar el formulario de contacto.', 'Nos ayudan a entender cómo se usa el sitio, por ejemplo qué herramientas se usan más.', 'Ayudan a medir y mejorar la velocidad de carga y la estabilidad.', 'Se usan para mostrar anuncios y medir su rendimiento.']],
    fr: ['Nous respectons votre vie privée', 'Nous utilisons des cookies pour faire fonctionner le site et, avec votre accord, pour mesurer les visites et afficher des publicités. Vous pouvez tout accepter, tout refuser ou choisir.', 'Personnaliser', 'Tout refuser', 'Tout accepter', 'Enregistrer mes préférences', 'Politique de cookies', 'Personnaliser les préférences de consentement', 'Choisissez les types de cookies que vous autorisez. Les cookies nécessaires sont toujours actifs, car le site ne peut pas fonctionner sans eux.', 'Toujours actifs', 'Afficher plus', 'Aucun cookie à afficher.', 'Paramètres des cookies',
      ['Nécessaires', 'Fonctionnels', 'Analytiques', 'Performance', 'Publicité'],
      ['Indispensables au fonctionnement du site, par exemple pour mémoriser votre choix de cookies. Ils ne peuvent pas être désactivés.', 'Facilitent des fonctions supplémentaires, comme le partage d’une page ou l’envoi du formulaire de contact.', 'Nous aident à comprendre comment le site est utilisé, par exemple quels outils sont les plus utilisés.', 'Aident à mesurer et à améliorer la vitesse de chargement et la stabilité.', 'Servent à afficher des publicités et à mesurer leur efficacité.']],
    de: ['Wir respektieren Ihre Privatsphäre', 'Wir verwenden Cookies, damit die Website funktioniert und – mit Ihrer Zustimmung – um Besuche zu messen und Werbung anzuzeigen. Sie können alle akzeptieren, alle ablehnen oder auswählen.', 'Anpassen', 'Alle ablehnen', 'Alle akzeptieren', 'Meine Auswahl speichern', 'Cookie-Richtlinie', 'Einwilligungseinstellungen anpassen', 'Wählen Sie, welche Arten von Cookies Sie zulassen. Notwendige Cookies sind immer aktiv, weil die Website ohne sie nicht funktioniert.', 'Immer aktiv', 'Mehr anzeigen', 'Keine Cookies vorhanden.', 'Cookie-Einstellungen',
      ['Notwendig', 'Funktional', 'Analyse', 'Leistung', 'Werbung'],
      ['Erforderlich, damit die Website funktioniert, zum Beispiel um Ihre Cookie-Auswahl zu speichern. Sie können nicht deaktiviert werden.', 'Unterstützen Zusatzfunktionen wie das Teilen einer Seite oder das Senden des Kontaktformulars.', 'Helfen uns zu verstehen, wie die Website genutzt wird, zum Beispiel welche Tools am häufigsten verwendet werden.', 'Helfen, Ladegeschwindigkeit und Stabilität zu messen und zu verbessern.', 'Werden verwendet, um Werbung anzuzeigen und ihre Leistung zu messen.']],
    pt: ['Valorizamos a sua privacidade', 'Usamos cookies para manter o site funcionando e, com a sua permissão, para medir visitas e mostrar anúncios. Você pode aceitar todos, rejeitar todos ou escolher.', 'Personalizar', 'Rejeitar todos', 'Aceitar todos', 'Salvar minhas preferências', 'Política de cookies', 'Personalizar preferências de consentimento', 'Escolha quais tipos de cookies você permite. Os cookies necessários ficam sempre ativos porque o site não funciona sem eles.', 'Sempre ativos', 'Mostrar mais', 'Nenhum cookie para exibir.', 'Configurações de cookies',
      ['Necessários', 'Funcionais', 'Analíticos', 'Desempenho', 'Publicidade'],
      ['Necessários para o site funcionar, como lembrar a sua escolha de cookies. Não podem ser desativados.', 'Ajudam em recursos extras, como compartilhar uma página ou enviar o formulário de contato.', 'Ajudam a entender como o site é usado, por exemplo quais ferramentas são mais usadas.', 'Ajudam a medir e melhorar a velocidade de carregamento e a estabilidade.', 'Usados para mostrar anúncios e medir o desempenho deles.']],
    id: ['Kami menghargai privasi Anda', 'Kami menggunakan cookie agar situs berfungsi dan, dengan izin Anda, untuk mengukur kunjungan dan menampilkan iklan. Anda dapat menerima semua, menolak semua, atau memilih.', 'Sesuaikan', 'Tolak Semua', 'Terima Semua', 'Simpan Pilihan Saya', 'Kebijakan Cookie', 'Sesuaikan preferensi persetujuan', 'Pilih jenis cookie yang Anda izinkan. Cookie yang diperlukan selalu aktif karena situs tidak dapat berfungsi tanpanya.', 'Selalu Aktif', 'Tampilkan lebih banyak', 'Tidak ada cookie untuk ditampilkan.', 'Pengaturan cookie',
      ['Diperlukan', 'Fungsional', 'Analitik', 'Performa', 'Iklan'],
      ['Diperlukan agar situs berfungsi, misalnya untuk mengingat pilihan cookie Anda. Tidak dapat dinonaktifkan.', 'Membantu fitur tambahan seperti membagikan halaman atau mengirim formulir kontak.', 'Membantu kami memahami cara situs digunakan, misalnya alat mana yang paling sering dipakai.', 'Membantu mengukur dan meningkatkan kecepatan muat serta stabilitas.', 'Digunakan untuk menampilkan iklan dan mengukur kinerjanya.']],
    tr: ['Gizliliğinize önem veriyoruz', 'Sitenin çalışması ve izninizle ziyaretleri ölçmek ve reklam göstermek için çerezler kullanıyoruz. Tümünü kabul edebilir, tümünü reddedebilir veya seçim yapabilirsiniz.', 'Özelleştir', 'Tümünü Reddet', 'Tümünü Kabul Et', 'Tercihlerimi Kaydet', 'Çerez Politikası', 'Onay tercihlerini özelleştir', 'Hangi çerez türlerine izin verdiğinizi seçin. Gerekli çerezler her zaman açıktır, çünkü site onlar olmadan çalışamaz.', 'Her Zaman Etkin', 'Daha fazla göster', 'Gösterilecek çerez yok.', 'Çerez ayarları',
      ['Gerekli', 'İşlevsel', 'Analitik', 'Performans', 'Reklam'],
      ['Sitenin çalışması için gereklidir; örneğin çerez tercihinizi hatırlar. Kapatılamaz.', 'Sayfa paylaşma veya iletişim formu gönderme gibi ek özelliklere yardımcı olur.', 'Sitenin nasıl kullanıldığını, örneğin en çok hangi araçların kullanıldığını anlamamıza yardımcı olur.', 'Yükleme hızını ve kararlılığı ölçmeye ve iyileştirmeye yardımcı olur.', 'Reklam göstermek ve performansını ölçmek için kullanılır.']],
    ru: ['Мы ценим вашу конфиденциальность', 'Мы используем файлы cookie для работы сайта и, с вашего разрешения, для подсчёта посещений и показа рекламы. Вы можете принять все, отклонить все или выбрать.', 'Настроить', 'Отклонить все', 'Принять все', 'Сохранить мой выбор', 'Политика cookie', 'Настройка согласия', 'Выберите, какие типы файлов cookie вы разрешаете. Необходимые файлы cookie всегда включены, потому что без них сайт не работает.', 'Всегда активны', 'Показать больше', 'Нет файлов cookie для отображения.', 'Настройки cookie',
      ['Необходимые', 'Функциональные', 'Аналитические', 'Производительность', 'Рекламные'],
      ['Нужны для работы сайта, например чтобы запомнить ваш выбор cookie. Их нельзя отключить.', 'Помогают дополнительным функциям, например отправке ссылки или формы обратной связи.', 'Помогают понять, как используется сайт, например какие инструменты популярнее.', 'Помогают измерять и улучшать скорость загрузки и стабильность.', 'Используются для показа рекламы и оценки её эффективности.']],
    nl: ['Wij respecteren je privacy', 'We gebruiken cookies om de site te laten werken en, met jouw toestemming, om bezoeken te meten en advertenties te tonen. Je kunt alles accepteren, alles weigeren of zelf kiezen.', 'Aanpassen', 'Alles weigeren', 'Alles accepteren', 'Mijn voorkeuren opslaan', 'Cookiebeleid', 'Toestemmingsvoorkeuren aanpassen', 'Kies welke soorten cookies je toestaat. Noodzakelijke cookies staan altijd aan, omdat de site zonder deze cookies niet werkt.', 'Altijd actief', 'Meer tonen', 'Geen cookies om te tonen.', 'Cookie-instellingen',
      ['Noodzakelijk', 'Functioneel', 'Analytisch', 'Prestaties', 'Advertenties'],
      ['Nodig om de site te laten werken, bijvoorbeeld om je cookiekeuze te onthouden. Deze kunnen niet worden uitgezet.', 'Helpen bij extra functies, zoals een pagina delen of het contactformulier versturen.', 'Helpen ons begrijpen hoe de site wordt gebruikt, bijvoorbeeld welke tools het meest gebruikt worden.', 'Helpen de laadsnelheid en stabiliteit te meten en te verbeteren.', 'Worden gebruikt om advertenties te tonen en hun prestaties te meten.']],
    vi: ['Chúng tôi tôn trọng quyền riêng tư của bạn', 'Chúng tôi dùng cookie để trang web hoạt động và, khi bạn cho phép, để đo lượt truy cập và hiển thị quảng cáo. Bạn có thể chấp nhận tất cả, từ chối tất cả hoặc tự chọn.', 'Tùy chỉnh', 'Từ chối tất cả', 'Chấp nhận tất cả', 'Lưu lựa chọn của tôi', 'Chính sách cookie', 'Tùy chỉnh lựa chọn đồng ý', 'Hãy chọn những loại cookie bạn cho phép. Cookie cần thiết luôn được bật vì trang web không thể hoạt động nếu thiếu chúng.', 'Luôn bật', 'Xem thêm', 'Không có cookie nào để hiển thị.', 'Cài đặt cookie',
      ['Cần thiết', 'Chức năng', 'Phân tích', 'Hiệu suất', 'Quảng cáo'],
      ['Cần để trang web hoạt động, ví dụ ghi nhớ lựa chọn cookie của bạn. Không thể tắt.', 'Hỗ trợ các tính năng bổ sung như chia sẻ trang hoặc gửi biểu mẫu liên hệ.', 'Giúp chúng tôi hiểu cách trang web được sử dụng, ví dụ công cụ nào được dùng nhiều nhất.', 'Giúp đo lường và cải thiện tốc độ tải cũng như độ ổn định.', 'Được dùng để hiển thị quảng cáo và đo hiệu quả của chúng.']],
    ar: ['نحن نقدّر خصوصيتك', 'نستخدم ملفات تعريف الارتباط لتشغيل الموقع، وبإذنك لقياس الزيارات وعرض الإعلانات. يمكنك قبول الكل أو رفض الكل أو الاختيار.', 'تخصيص', 'رفض الكل', 'قبول الكل', 'حفظ تفضيلاتي', 'سياسة ملفات تعريف الارتباط', 'تخصيص تفضيلات الموافقة', 'اختر أنواع ملفات تعريف الارتباط التي تسمح بها. الملفات الضرورية مفعّلة دائمًا لأن الموقع لا يعمل بدونها.', 'مفعّلة دائمًا', 'عرض المزيد', 'لا توجد ملفات تعريف ارتباط لعرضها.', 'إعدادات ملفات تعريف الارتباط',
      ['ضرورية', 'وظيفية', 'تحليلية', 'الأداء', 'إعلانية'],
      ['لازمة لعمل الموقع، مثل تذكّر اختيارك لملفات تعريف الارتباط. لا يمكن إيقافها.', 'تساعد في ميزات إضافية مثل مشاركة صفحة أو إرسال نموذج الاتصال.', 'تساعدنا على فهم طريقة استخدام الموقع، مثل الأدوات الأكثر استخدامًا.', 'تساعد على قياس سرعة التحميل والاستقرار وتحسينهما.', 'تُستخدم لعرض الإعلانات وقياس أدائها.']],
    ur: ['ہم آپ کی رازداری کی قدر کرتے ہیں', 'ہم سائٹ کو چلانے کے لیے اور آپ کی اجازت سے وزٹس کی پیمائش اور اشتہارات دکھانے کے لیے کوکیز استعمال کرتے ہیں۔ آپ سب قبول کر سکتے ہیں، سب مسترد کر سکتے ہیں یا انتخاب کر سکتے ہیں۔', 'حسبِ منشا بنائیں', 'سب مسترد کریں', 'سب قبول کریں', 'میری ترجیحات محفوظ کریں', 'کوکی پالیسی', 'رضامندی کی ترجیحات', 'منتخب کریں کہ آپ کن اقسام کی کوکیز کی اجازت دیتے ہیں۔ ضروری کوکیز ہمیشہ فعال رہتی ہیں کیونکہ ان کے بغیر سائٹ کام نہیں کر سکتی۔', 'ہمیشہ فعال', 'مزید دکھائیں', 'دکھانے کے لیے کوئی کوکیز نہیں۔', 'کوکی کی ترتیبات',
      ['ضروری', 'فنکشنل', 'تجزیاتی', 'کارکردگی', 'اشتہارات'],
      ['سائٹ کے کام کرنے کے لیے ضروری ہیں، جیسے آپ کا کوکی انتخاب یاد رکھنا۔ انہیں بند نہیں کیا جا سکتا۔', 'اضافی خصوصیات میں مدد کرتی ہیں، جیسے صفحہ شیئر کرنا یا رابطہ فارم بھیجنا۔', 'ہمیں یہ سمجھنے میں مدد دیتی ہیں کہ سائٹ کیسے استعمال ہوتی ہے، مثلاً کون سے ٹولز زیادہ استعمال ہوتے ہیں۔', 'لوڈنگ کی رفتار اور استحکام کی پیمائش اور بہتری میں مدد کرتی ہیں۔', 'اشتہارات دکھانے اور ان کی کارکردگی ناپنے کے لیے استعمال ہوتی ہیں۔']],
    hi: ['हम आपकी निजता का सम्मान करते हैं', 'हम साइट को चलाने के लिए और आपकी अनुमति से विज़िट मापने तथा विज्ञापन दिखाने के लिए कुकीज़ का उपयोग करते हैं। आप सभी स्वीकार कर सकते हैं, सभी अस्वीकार कर सकते हैं या चुन सकते हैं।', 'अनुकूलित करें', 'सभी अस्वीकार करें', 'सभी स्वीकार करें', 'मेरी पसंद सहेजें', 'कुकी नीति', 'सहमति की प्राथमिकताएँ', 'चुनें कि आप किस प्रकार की कुकीज़ की अनुमति देते हैं। आवश्यक कुकीज़ हमेशा चालू रहती हैं क्योंकि उनके बिना साइट काम नहीं कर सकती।', 'हमेशा सक्रिय', 'और दिखाएँ', 'दिखाने के लिए कोई कुकी नहीं।', 'कुकी सेटिंग्स',
      ['आवश्यक', 'कार्यात्मक', 'विश्लेषण', 'प्रदर्शन', 'विज्ञापन'],
      ['साइट के काम करने के लिए ज़रूरी हैं, जैसे आपकी कुकी पसंद याद रखना। इन्हें बंद नहीं किया जा सकता।', 'अतिरिक्त सुविधाओं में मदद करती हैं, जैसे पेज साझा करना या संपर्क फ़ॉर्म भेजना।', 'हमें यह समझने में मदद करती हैं कि साइट का उपयोग कैसे होता है, जैसे कौन-से टूल सबसे अधिक उपयोग होते हैं।', 'लोडिंग गति और स्थिरता को मापने और बेहतर करने में मदद करती हैं।', 'विज्ञापन दिखाने और उनके प्रदर्शन को मापने के लिए उपयोग होती हैं।']]
  };
  var lang = (document.documentElement.lang || 'en').slice(0, 2), S = L[lang] || L.en, O = CFG.consentText || {};
  var T = { title: O.title || S[0], text: O.text || S[1], customise: O.customise || S[2], reject: O.reject || S[3], accept: O.accept || S[4], save: O.save || S[5] };
  var IDS = ['necessary', 'functional', 'analytics', 'performance', 'advertisement'];
  var CATS = IDS.map(function (id, i) { return [id, S[13][i], S[14][i]]; });
  var root = document.documentElement.getAttribute('data-root') || './';
  var gpc = navigator.globalPrivacyControl === true, loaded = {}, lastFocus = null;
  window.dataLayer = window.dataLayer || []; function gtag() { window.dataLayer.push(arguments); } window.gtag = gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied', security_storage: 'granted' });

  function read() { try { var r = JSON.parse(localStorage.getItem(KEY)); if (r && r.v === (CFG.consentVersion || 1) && Date.now() - r.ts < YEAR) return r; } catch (e) {} return null; }
  function write(c) { if (gpc) c.advertisement = false; c.necessary = true; var r = { v: CFG.consentVersion || 1, ts: Date.now(), cats: c }; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} apply(c); }
  function script(id, src, attrs) { if (loaded[id]) return; loaded[id] = 1; var s = document.createElement('script'); s.async = true; s.src = src; for (var k in attrs || {}) s.setAttribute(k, attrs[k]); document.head.appendChild(s); }
  function apply(c) {
    gtag('consent', 'update', { ad_storage: c.advertisement ? 'granted' : 'denied', ad_user_data: c.advertisement ? 'granted' : 'denied', ad_personalization: c.advertisement ? 'granted' : 'denied',
      analytics_storage: c.analytics ? 'granted' : 'denied', functionality_storage: c.functional ? 'granted' : 'denied', personalization_storage: c.functional ? 'granted' : 'denied' });
    if (c.analytics) {
      if (CFG.ga4) { script('ga4', 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4)); if (!loaded.ga4cfg) { loaded.ga4cfg = 1; gtag('js', new Date()); gtag('config', CFG.ga4); } }
      if (CFG.gtm) { if (!loaded.gtmStart) { loaded.gtmStart = 1; window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); } script('gtm', 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(CFG.gtm)); }
      if (CFG.clarity) { window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); }; script('clarity', 'https://www.clarity.ms/tag/' + encodeURIComponent(CFG.clarity)); }
    }
    if (c.advertisement && CFG.adsense) {
      script('adsense', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CFG.adsense), { crossorigin: 'anonymous' });
      if (!loaded.adslots) { loaded.adslots = 1; [].forEach.call(document.querySelectorAll('.ad-slot'), function (d) {
        var i = document.createElement('ins'); i.className = 'adsbygoogle'; i.style.display = 'block'; i.setAttribute('data-ad-client', CFG.adsense); i.setAttribute('data-ad-format', 'auto'); i.setAttribute('data-full-width-responsive', 'true');
        d.appendChild(i); (window.adsbygoogle = window.adsbygoogle || []).push({}); }); }
    }
    if (!loaded.custom) { loaded.custom = 1; (CFG.customHead || []).concat(CFG.customBody || []).forEach(function (h) { document.body.appendChild(document.createRange().createContextualFragment(h)); }); }
  }
  function h(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function banner() {
    if (document.getElementById('cc-banner')) return;
    var b = h('div', { id: 'cc-banner', role: 'region', 'aria-label': S[12] },
      '<p class="cc-title">' + T.title + '</p><p>' + T.text + ' <a href="' + root + 'cookie-policy/">' + S[6] + '</a></p>' +
      '<div class="cc-btns"><button type="button" class="cc-link" id="cc-custom">' + T.customise + '</button><button type="button" class="cc-out" id="cc-reject">' + T.reject + '</button><button type="button" class="cc-fill" id="cc-accept">' + T.accept + '</button></div>');
    document.body.appendChild(b);
    document.getElementById('cc-custom').onclick = function () { modal(); };
    document.getElementById('cc-reject').onclick = function () { choose(false); };
    document.getElementById('cc-accept').onclick = function () { choose(true); };
  }
  function choose(all) { var c = {}; IDS.forEach(function (x) { c[x] = all; }); write(c); close(); }
  function close() { ['cc-banner', 'cc-overlay'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); }); document.removeEventListener('keydown', onKey, true); revisit(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function revisit() {
    if (document.getElementById('cc-revisit') || !read()) return;
    var r = h('button', { id: 'cc-revisit', type: 'button', 'aria-label': S[12], title: S[12] },
      '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-4-4 4 4 0 0 1-4-4 2 2 0 0 1-2-2zm-4 8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm3 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5-3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-4-5a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg>');
    r.onclick = function () { modal(); }; document.body.appendChild(r);
  }
  function dismiss() { var o = document.getElementById('cc-overlay'); if (o) o.remove(); document.removeEventListener('keydown', onKey, true); if (!read()) banner(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function onKey(e) {
    var m = document.getElementById('cc-modal'); if (!m) return;
    if (e.key === 'Escape') { e.stopPropagation(); dismiss(); return; }
    if (e.key !== 'Tab') return;
    var f = m.querySelectorAll('button,input:not([disabled]),a[href],summary'), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function modal(adsOff) {
    lastFocus = document.activeElement; var old = document.getElementById('cc-overlay'); if (old) old.remove();
    var cur = (read() || {}).cats || {}, rows = CATS.map(function (x) {
      var id = x[0], list = (COOKIES[id] || []).filter(function (c) { return !c[3] || CFG[c[3]]; }), on = id === 'necessary' || (!!cur[id] && !(id === 'advertisement' && (gpc || adsOff)));
      var table = list.length ? '<table><tbody>' + list.map(function (c) { return '<tr><th scope="row">' + c[0] + '</th><td>' + c[1] + '</td><td>' + c[2] + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="cc-none">' + S[11] + '</p>';
      return '<div class="cc-row"><div class="cc-row-head"><strong id="cc-l-' + id + '">' + x[1] + '</strong>' +
        (id === 'necessary' ? '<span class="cc-always">' + S[9] + '</span>' : '<label class="cc-switch"><input type="checkbox" role="switch" id="cc-t-' + id + '" aria-labelledby="cc-l-' + id + '"' + (on ? ' checked' : '') + (id === 'advertisement' && gpc ? ' disabled' : '') + '><span aria-hidden="true"></span></label>') +
        '</div><p>' + x[2] + (id === 'advertisement' && gpc ? ' (Global Privacy Control)' : '') + '</p><details><summary>' + S[10] + '</summary>' + table + '</details></div>';
    }).join('');
    var o = h('div', { id: 'cc-overlay' }, '<div id="cc-modal" role="dialog" aria-modal="true" aria-labelledby="cc-m-title"><button type="button" id="cc-x" aria-label="×">×</button><h2 id="cc-m-title">' + S[7] + '</h2>' +
      '<p>' + S[8] + '</p>' + rows +
      '<div class="cc-btns"><button type="button" class="cc-out" id="cc-m-reject">' + T.reject + '</button><button type="button" class="cc-out" id="cc-m-save">' + T.save + '</button><button type="button" class="cc-fill" id="cc-m-accept">' + T.accept + '</button></div></div>');
    document.body.appendChild(o); var bn = document.getElementById('cc-banner'); if (bn) bn.remove();
    document.getElementById('cc-x').onclick = dismiss;
    document.getElementById('cc-m-reject').onclick = function () { choose(false); };
    document.getElementById('cc-m-accept').onclick = function () { choose(true); };
    document.getElementById('cc-m-save').onclick = function () { var c = {}; IDS.forEach(function (x) { var t = document.getElementById('cc-t-' + x); c[x] = x === 'necessary' || !!(t && t.checked); }); write(c); close(); };
    document.addEventListener('keydown', onKey, true); document.getElementById('cc-x').focus();
  }
  function contact() {
    var f = document.getElementById('contact-form'), mail = CFG.contactEmail || '';
    [].forEach.call(document.querySelectorAll('[data-contact-email]'), function (a) { a.textContent = mail; a.href = 'mailto:' + mail; });
    if (!f) return;
    var st = document.getElementById('contact-status');
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var d = new FormData(f);
      if (d.get('website')) return; // honeypot
      if (!CFG.formEndpoint && !CFG.contactFormKey) { location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent('Message from ' + d.get('name')) + '&body=' + encodeURIComponent(d.get('message') + '\n\nReply to: ' + d.get('email')); st.textContent = 'Your email app should now open with the message ready to send.'; return; }
      var url = CFG.formEndpoint || 'https://api.web3forms.com/submit'; if (!CFG.formEndpoint) d.append('access_key', CFG.contactFormKey);
      st.textContent = 'Sending…';
      fetch(url, { method: 'POST', body: d, headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw 0; st.textContent = 'Thank you. Your message has been sent.'; f.reset(); })
        .catch(function () { st.innerHTML = 'Sorry, the message could not be sent. Please email <a href="mailto:' + mail + '">' + mail + '</a> instead.'; });
    });
  }
  function start() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-cookie-settings],[data-do-not-sell]'); if (!a) return; e.preventDefault(); modal(a.hasAttribute('data-do-not-sell'));
    });
    if (CFG.showDoNotSell) [].forEach.call(document.querySelectorAll('.dns-link'), function (x) { x.hidden = false; });
    contact();
    if (/[?&](stream|embed)=1/.test(location.search)) return;   // OBS overlay / embedded iframe: no banner
    // Load the AdSense script on every page so Google can see it; ads stay non-personalised until the visitor accepts advertising cookies (Consent Mode default above).
    if (CFG.adsense) script('adsense', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CFG.adsense), { crossorigin: 'anonymous' });
    if (CFG.consentRequired === false) { var all = {}; IDS.forEach(function (x) { all[x] = true; }); if (gpc) all.advertisement = false; apply(all); return; }
    var r = read(); if (r) { if (gpc) r.cats.advertisement = false; apply(r.cats); revisit(); } else banner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
