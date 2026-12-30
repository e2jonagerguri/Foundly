/*
 * Foundly landing: light/dark theme and Shqip/English, shared with the app.
 * Both read and write the same localStorage key ("foundly.prefs"), so a choice made here
 * is already applied when the person opens the app, and the other way round.
 * The theme is applied in <head> (no flash); the language is applied at the end of <body>,
 * before the page's own module scripts (word highlight, motion) split the text.
 */
(function () {
  var KEY = 'foundly.prefs';
  var ACCENT = {
    teal: ['#28706a', '#5fbfb2', '#edf5f3', '#1b2e2c', '#0d1f1d'],
    blue: ['#3b6390', '#8faad0', '#eef2f7', '#1c2430', '#0f1722'],
    violet: ['#6a5a8e', '#a99bc9', '#f2f0f6', '#221f2b', '#17131f'],
    olive: ['#5b6a2e', '#aab18e', '#f3f4ec', '#22241e', '#15170f'],
    rose: ['#9a5468', '#d39aab', '#f7eff2', '#2a2024', '#24121a'],
  };

  function read() {
    try {
      return Object.assign({ theme: 'light', accent: 'teal', lang: 'sq' }, JSON.parse(localStorage.getItem(KEY) || '{}'));
    } catch (e) {
      return { theme: 'light', accent: 'teal', lang: 'sq' };
    }
  }
  function write(patch) {
    var p = Object.assign(read(), patch);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch (e) {}
    return p;
  }
  function isDark(p) {
    return p.theme === 'dark' || (p.theme === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function applyTheme(p) {
    var root = document.documentElement;
    var dark = isDark(p);
    var a = ACCENT[p.accent] || ACCENT.teal;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.setProperty('--p-accent', dark ? a[1] : a[0]);
    root.style.setProperty('--p-action', dark ? a[1] : a[0]);
    root.style.setProperty('--p-accent-ink', dark ? a[4] : '#ffffff');
    root.style.setProperty('--p-action-ink', dark ? a[4] : '#ffffff');
    root.style.setProperty('--p-surface', dark ? a[3] : a[2]);
    root.style.setProperty('--fx-tint', dark ? a[3] : a[2]);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#131518' : '#f7f7f5');
  }

  // ---------- English ----------
  var EN = {
    'GjejSendin: sende të humbura dhe të gjetura në Kosovë': 'Foundly: lost and found items in Kosovo',
    'Kalo te përmbajtja': 'Skip to content',
    Kontrolli: 'Checking',
    Siguria: 'Safety',
    'Veçoritë': 'Features',
    Pyetjet: 'Questions',
    Hyr: 'Sign in',
    'Posto një send': 'Post an item',
    'Falas në 7 qytete': 'Free in 7 cities',
    'Shiko pyetjet': 'See the questions',
    'Humbur e gjetur, për gjithë Kosovën': 'Lost and found, for all of Kosovo',
    'Posto atë që ke humbur ose atë që ke gjetur, me qytetin dhe vendin. Çdo postim e kontrollon një admin para se të dalë publik.':
      'Post what you lost or what you found, with the city and the place. An admin checks every post before it goes public.',
    'Shiko postimet': 'See posts',
    '· Prishtinë': '· Prishtina',
    'Të gjitha · Të humbura · Të gjetura': 'All · Lost · Found',
    'Kërko: çelësa': 'Search: keys',
    GJ: 'F',
    H: 'L',
    'Çelësat e veturës (VW)': 'Car keys (VW)',
    '5 orë': '5 h',
    '2 orë': '2 h',
    'Lagjja Dardania, pranë parkut': 'Dardania, near the park',
    'Portofol i zi lëkure': 'Black leather wallet',
    'Rr. Nëna Terezë': 'Mother Teresa St.',
    'Qen i vogël kafe, “Luna”': 'Small brown dog, “Luna”',
    dje: 'yesterday',
    'Gjetur:': 'Found:',
    'çelësat e veturës me logo VW, në bankën e parkut.': 'car keys with a VW logo, on the park bench.',
    'Lagjja Dardania': 'Dardania',
    'Pyetja e verifikimit: çfarë ngjyre ka varësja?': 'Verification question: what colour is the keyring?',
    'Sendi është te personi që e gjeti. Emri dhe numri i telefonit nuk shfaqen në postim.': 'The finder has the item. Their name and phone number are not shown in the post.',
    'Detajet e fshehura': 'Hidden details',
    'Shpërndaj': 'Share',
    Raporto: 'Report',
    'Çdo postim kontrollohet para publikimit': 'Every post is checked before it is published',
    'Postimi i ri pret në radhë. Një admin e lexon, e miraton ose e refuzon, dhe shqyrton çdo raportim nga përdoruesit, si një kërkesë për para.':
      'A new post waits in the queue. An admin reads it, approves or rejects it, and reviews every report from users, such as a request for money.',
    'Kërko': 'Search',
    Pritje: 'Pending',
    Aktive: 'Live',
    Raportime: 'Reports',
    'Përdorues': 'Users',
    Kategori: 'Categories',
    Dokumente: 'Documents',
    'Kafshë': 'Pets',
    Postuesi: 'Poster',
    Sendi: 'Item',
    Statusi: 'Status',
    Koha: 'Time',
    'iPhone 13 blu · Qendra': 'Blue iPhone 13 · Centre',
    Raportuar: 'Reported',
    'Samsung A54 · Pejë': 'Samsung A54 · Peja',
    'Në pritje': 'Pending',
    'Letërnjoftim · Ferizaj': 'ID card · Ferizaj',
    'Qen kafe, “Luna” · Prizren': 'Brown dog, “Luna” · Prizren',
    'Çelësa VW · Dardania': 'VW keys · Dardania',
    Aprovuar: 'Approved',
    'Portofol i zi · Prishtinë': 'Black wallet · Prishtina',
    'Çantë shpine · Gjilan': 'Backpack · Gjilan',
    'Syze dielli · Gjakovë': 'Sunglasses · Gjakova',
    'Unazë ari · Mitrovicë': 'Gold ring · Mitrovica',
    'Postim i raportuar · Gjetur · Prishtinë, Qendra': 'Reported post · Found · Prishtina, Centre',
    'iPhone 13 i gjetur': 'Found iPhone 13',
    'E gjeta një iPhone 13 blu pranë sheshit, me mbështjellës transparent. Ekrani është i plotë dhe telefoni ndizet.':
      'I found a blue iPhone 13 near the square, in a clear case. The screen is intact and the phone turns on.',
    'Për ta marrë mbrapsht, pronari duhet të paguajë': 'To get it back, the owner has to pay',
    '50 € shpërblim paraprakisht': 'a €50 reward up front',
    'Mund ta marrësh': 'You can pick it up',
    'te kafeneja në qendër': 'at the café in the centre',
    ', çdo ditë pas orës 17.': ', every day after 5 pm.',
    'Shkruaj vetëm nëse e di ngjyrën dhe mbështjellësin e telefonit.': 'Only write if you know the colour and the case of the phone.',
    'Postuar nga gjetes_123, anëtar që nga nëntori, me 3 postime dhe asnjë send të kthyer.': 'Posted by gjetes_123, member since November, with 3 posts and no items returned.',
    Raportim: 'Report',
    'Kërkon para para kthimit. Nuk lejohet: fshi postimin.': 'Asks for money before returning it. Not allowed: delete the post.',
    '2 raportime nga përdoruesit': '2 reports from users',
    'Askush nuk paguan për ta marrë mbrapsht sendin e vet. Kush kërkon para raportohet dhe bllokohet, ndërsa pronari dëshmon me':
      'Nobody pays to get their own item back. Anyone who asks for money is reported and blocked, while the owner proves with the',
    'pyetjen e verifikimit': 'verification question',
    'që sendi është i tij.': 'that the item is theirs.',
    'Pa asnjë pagesë': 'No payment, ever',
    'Sendi kthehet falas. Askush nuk ka të drejtë të kërkojë shpërblim.': 'The item comes back for free. Nobody has the right to ask for a reward.',
    'Pyetja e verifikimit': 'The verification question',
    'Gjetësi bën një pyetje që e di vetëm pronari, para se ta japë sendin.': 'The finder asks a question only the owner can answer, before handing the item over.',
    'Raporto dhe blloko': 'Report and block',
    'Kush kërkon para raportohet me një klik dhe admini e bllokon llogarinë.': 'Anyone asking for money is reported in one click, and the admin blocks the account.',
    'Posto si pronar ose si gjetës.': 'Post as the owner or as the finder.',
    'Postimi mban vetëm atë që duhet.': 'A post holds only what it needs.',
    'Kërkon sipas qytetit dhe llojit': 'Search by city and type',
    'Shkruaj çfarë ke humbur dhe zgjidh qytetin, nga Prishtina deri në Mitrovicë.': 'Type what you lost and choose the city, from Prishtina to Mitrovica.',
    'çelësa prishtinë': 'keys prishtina',
    Postimet: 'Posts',
    'Çelësat': 'Keys',
    'e veturës (VW)': 'of a car (VW)',
    Gjetur: 'Found',
    'Çelësa': 'Keys',
    'me varëse të kuqe': 'with a red keyring',
    Humbur: 'Lost',
    'e banesës, Ulpiana': 'to a flat, Ulpiana',
    'lëviz': 'move',
    hap: 'open',
    'Fsheh detajet personale': 'Hides personal details',
    'Në një letërnjoftim të gjetur, emri dhe numri nuk dalin në postim.': 'On a found ID card, the name and number do not appear in the post.',
    'Postimi yt': 'Your post',
    '3 nga 4 aktive': '3 of 4 on',
    'Mbulo të dhënat': 'Cover details',
    'Emri dhe numri mbulohen në foto': 'The name and number are covered on the photo',
    'Emri dhe numri në dokument': 'Name and number on the document',
    'Pyetje verifikimi': 'Verification question',
    'Vetëm pronari e di përgjigjen': 'Only the owner knows the answer',
    'Sendi është te Policia': 'The item is at the police',
    'Ose me mua, ose te një biznes': 'Or with me, or at a business',
    'Shfaq numrin e telefonit': 'Show phone number',
    'Jo: kontakti mbetet në aplikacion': 'No: contact stays in the app',
    'Poston një send të gjetur': 'Post a found item',
    'Foto, vendi, ku ndodhet tani dhe një pyetje që e di vetëm pronari.': 'Photo, place, where it is now and a question only the owner knows.',
    'E kam gjetur': 'I found it',
    '2 nga 5': '2 of 5',
    'Çfarë ke gjetur': 'What you found',
    'Qyteti dhe vendi': 'City and place',
    'Ku ndodhet sendi tani': 'Where the item is now',
    'Dërgo për miratim': 'Send for approval',
    'Tregon statusin e postimeve': 'Shows the status of your posts',
    'Në profil sheh nëse postimi pret miratim, është aktiv apo sendi u kthye.': 'In your profile you see whether a post is waiting, live, or the item was returned.',
    'Postimi yt u aprovua': 'Your post was approved',
    tani: 'now',
    'Portofol i zi lëkure, Prishtinë': 'Black leather wallet, Prishtina',
    'Sendi u shënua si i kthyer': 'The item was marked as returned',
    'Çelësat e banesës, Ulpiana': 'Flat keys, Ulpiana',
    'Në pritje të miratimit': 'Waiting for approval',
    'Çantë shpine e zezë, Gjilan': 'Black backpack, Gjilan',
    'Pyetjet më të shpeshta': 'Frequently asked questions',
    'A kushton diçka?': 'Does it cost anything?',
    'Jo. Postimi, kërkimi dhe llogaria janë falas.': 'No. Posting, searching and the account are free.',
    'Pse postimi nuk shfaqet menjëherë?': "Why doesn't my post show right away?",
    'Një admin e lexon çdo postim. Deri atëherë e sheh vetëm ti, në profil, si “Në pritje”.': 'An admin reads every post. Until then only you see it, in your profile, as “Pending”.',
    'Gjeta një dokument. Çfarë bëj?': 'I found a document. What do I do?',
    'Postoje te “E kam gjetur”, kategoria Dokumente. Para se ta ngarkosh foton, mund t’i mbulosh emrin, fotografinë dhe numrat me “Mbulo”. Mund ta dorëzosh edhe në Polici dhe ta shënosh në postim.':
      'Post it under “I found it”, category Documents. Before uploading the photo, you can cover the name, picture and numbers with “Cover”. You can also hand it in to the police and say so in the post.',
    'Në cilat qytete funksionon?': 'Which cities does it work in?',
    'Në gjithë Kosovën, nga Prishtina dhe Prizreni deri në Pejë, Gjakovë, Ferizaj, Gjilan e Mitrovicë.': 'All of Kosovo, from Prishtina and Prizren to Peja, Gjakova, Ferizaj, Gjilan and Mitrovica.',
    'A ka aplikacion për telefon?': 'Is there a phone app?',
    'GjejSendin hapet në shfletuesin e çdo telefoni. Aplikacioni për Android dhe iPhone vjen më vonë.': 'Foundly opens in the browser of any phone. The Android and iPhone app comes later.',
    'Posto sendin që ke humbur ose gjetur': 'Post the item you lost or found',
    'Falas. Postimi del pasi ta kontrollojë një admin, zakonisht brenda pak orësh.': 'Free. Your post goes live once an admin has checked it, usually within a few hours.',
    'Ke llogari?': 'Have an account?',
    '· E re?': '· New?',
    Regjistrohu: 'Sign up',
    'E kam humbur': 'I lost it',
    'Trego çfarë, ku dhe kur e humbe': 'Say what, where and when you lost it',
    'Ndihmo pronarin ta gjejë sendin': 'Help the owner find the item',
    'Ndoshta dikush e ka postuar tashmë': 'Maybe someone has posted it already',
    'Sende të humbura dhe të gjetura në Kosovë, në një vend.': 'Lost and found items in Kosovo, in one place.',
    Aplikacioni: 'The app',
    Posto: 'Post',
    Llogaria: 'Account',
    Faqja: 'This page',
    GjejSendin: 'Foundly',
    Posto: 'Post',
    'një send': 'an item',
    'GjejSendin · Admin': 'Foundly · Admin',
    '© 2026 GjejSendin': '© 2026 Foundly',
    'Kushtet e përdorimit': 'Terms of use',
    'Privatësia': 'Privacy',
    'Rreth nesh': 'About',
    'Dokumente ligjore': 'Legal documents',
    'Ndihmë': 'Help',
    // attributes
    Kryesore: 'Main',
    Menyja: 'Menu',
    'GjejSendin: lista e postimeve në Prishtinë dhe një postim i hapur për çelësa të gjetur, me pyetjen e verifikimit':
      'Foundly: the list of posts in Prishtina and an open post for found keys, with the verification question',
    'Paneli i adminit të GjejSendin: postimet në pritje dhe një postim i raportuar që kërkon 50 euro para kthimit':
      "Foundly's admin panel: pending posts and a reported post asking for 50 euros before returning the item",
    'Posto falas një send që ke humbur ose që ke gjetur, në Prishtinë dhe në gjithë Kosovën. Çdo postim kontrollohet para se të dalë publik.':
      'Post an item you lost or found for free, in Prishtina and all of Kosovo. Every post is checked before it goes public.',
    'Posto falas një send që ke humbur ose që ke gjetur. Çdo postim kontrollohet para publikimit.': 'Post an item you lost or found for free. Every post is checked before it is published.',
    // switcher
    'Tema e errët': 'Dark theme',
    'Tema e çelët': 'Light theme',
    Gjuha: 'Language',
    'Pamja dhe gjuha': 'Appearance and language',
    Tema: 'Theme',
    'E çelët': 'Light',
    'E errët': 'Dark',
    'Ngjyra kryesore': 'Accent colour',
    'Gjelbër deti': 'Sea green',
    Blu: 'Blue',
    'Vjollcë': 'Violet',
    Ulli: 'Olive',
    'Rozë': 'Rose',
  };

  function translate(lang) {
    if (lang !== 'en') return;
    document.documentElement.lang = 'en';
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        return p === 'SCRIPT' || p === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var raw = n.nodeValue;
      var key = raw.replace(/\s+/g, ' ').trim();
      if (key && EN[key]) n.nodeValue = raw.replace(raw.trim(), EN[key]);
    });
    document.querySelectorAll('[aria-label],[alt],[title]').forEach(function (el) {
      ['aria-label', 'alt', 'title'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v && EN[v]) el.setAttribute(a, EN[v]);
      });
    });
    document.title = EN[document.title] || document.title;
    document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]').forEach(function (m) {
      var v = m.getAttribute('content');
      if (EN[v]) m.setAttribute('content', EN[v]);
    });
  }

  function wireSwitcher(p) {
    var btn = document.querySelector('.prefs__btn');
    var pop = document.getElementById('prefs-pop');
    if (!btn || !pop) return;
    function sync() {
      var dark = document.documentElement.dataset.theme === 'dark';
      pop.querySelectorAll('[data-theme-set]').forEach(function (b) {
        b.setAttribute('aria-checked', (b.dataset.themeSet === 'dark') === dark ? 'true' : 'false');
      });
      pop.querySelectorAll('[data-accent]').forEach(function (b) {
        b.setAttribute('aria-checked', b.dataset.accent === p.accent ? 'true' : 'false');
      });
      pop.querySelectorAll('[data-lang-set]').forEach(function (b) {
        b.setAttribute('aria-checked', b.dataset.langSet === p.lang ? 'true' : 'false');
      });
    }
    function open(v) {
      pop.hidden = !v;
      btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      open(pop.hidden);
    });
    pop.addEventListener('click', function (e) {
      e.stopPropagation();
    });
    document.addEventListener('click', function () {
      open(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !pop.hidden) {
        open(false);
        btn.focus();
      }
    });
    pop.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        p = write({ theme: b.dataset.themeSet });
        document.documentElement.classList.add('theme-anim');
        applyTheme(p);
        sync();
        setTimeout(function () {
          document.documentElement.classList.remove('theme-anim');
        }, 400);
      });
    });
    pop.querySelectorAll('[data-accent]').forEach(function (b) {
      b.addEventListener('click', function () {
        p = write({ accent: b.dataset.accent });
        applyTheme(p);
        sync();
      });
    });
    pop.querySelectorAll('[data-lang-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.langSet === p.lang) return;
        write({ lang: b.dataset.langSet });
        location.reload();
      });
    });
    sync();
  }

  var prefs = read();
  if (!ACCENT[prefs.accent]) prefs = write({ accent: 'teal' }); // a colour that was removed
  applyTheme(prefs);
  if (prefs.theme === 'system' && window.matchMedia) {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
      applyTheme(read());
    });
  }
  // Called by a small inline script at the end of <body>, which runs before the page's
  // module scripts (they are deferred), so the words are English before they are split up.
  window.FoundlyPrefs = {
    run: function () {
      translate(prefs.lang);
      wireSwitcher(prefs);
    },
  };
})();
