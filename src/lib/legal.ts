/**
 * Kushtet e përdorimit dhe Politika e privatësisë, in Albanian and English.
 * Written to match what the app really does (RLS, verification, moderation, deletion).
 * Before launch: fill in who runs Foundly (OPERATOR) and a contact email.
 */

export type LegalBlock = { h: string; p?: string[]; list?: string[] };
export type LegalDoc = { title: string; intro: string; blocks: LegalBlock[] };

export const LEGAL_UPDATED = { sq: '15 dhjetor 2026', en: '15 December 2026' };
/** Saved with each account when the person accepts the terms at sign-up. Change it when the texts change. */
export const TERMS_VERSION = '2026-12-15';
/** Who is responsible for the service and the data (the "controller"). The name follows the language: GjejSendin in Albanian, Foundly in English. */
export const OPERATOR = 'Foundly';
/** Optional contact email; when null, the pages point to in-app support only. */
export const CONTACT_EMAIL: string | null = null;

const TERMS_SQ: LegalDoc = {
  title: 'Kushtet e përdorimit',
  intro: 'Këto kushte vlejnë për këdo që përdor GjejSendin. Duke krijuar llogari, pajtohesh me to. I kemi shkruar shkurt dhe qartë.',
  blocks: [
    {
      h: 'Çfarë është GjejSendin',
      p: [
        'GjejSendin është një vend falas ku njerëzit në Kosovë postojnë sende që kanë humbur ose gjetur dhe lidhen me njëri-tjetrin për t’i kthyer.',
        'Ne nuk i ruajmë, nuk i transportojmë dhe nuk i garantojmë sendet. Takimi dhe dorëzimi bëhen mes jush.',
      ],
    },
    {
      h: 'Llogaria jote',
      list: [
        'Duhet të jesh të paktën 16 vjeç.',
        'Përdor emrin tënd të vërtetë dhe një email që e lexon.',
        'Mbaje fjalëkalimin për vete. Je përgjegjës/e për atë që bëhet me llogarinë tënde.',
        'Një person, një llogari.',
      ],
    },
    {
      h: 'Çfarë mund të postosh',
      list: [
        'Vetëm sende që i ke humbur ose gjetur vërtet.',
        'Foto që i ke bërë vetë. Para se ta publikosh foton e një dokumenti (letërnjoftim, pasaportë, patentë), këshillohet t’i mbulosh emrin, fotografinë dhe numrat personalë me mjetin “Mbulo”.',
        'Mos e shkruaj në postim përgjigjen e pyetjes së verifikimit.',
        'GjejSendin nuk është për shitje, reklama ose kafshë për birësim.',
      ],
    },
    {
      h: 'Çfarë nuk lejohet',
      list: [
        'Postime ose përgjigje të rreme, ose përpjekje për të marrë një send që nuk është yti.',
        'Kërkesa për para, shpërblim ose “taksë” para se të kthehet sendi.',
        'Ngacmim, fyerje, kërcënime ose gjuhë urrejtjeje.',
        'Publikimi i të dhënave personale të dikujt tjetër.',
        'Spam, llogari të rreme ose përpjekje për të anashkaluar verifikimin dhe moderimin.',
      ],
    },
    {
      h: 'Verifikimi dhe takimi',
      p: [
        'Para se të hapet një bisedë, personi që e hap u përgjigjet 3 pyetjeve. Autori i postimit vendos nëse përputhen. Ka 3 prova.',
        'Takohuni në një vend publik, gjatë ditës, ose te stacioni i policisë. Mos paguaj asgjë paraprakisht. Dokumentet zyrtare dhe sendet me vlerë mund t’i dorëzosh edhe në polici.',
      ],
    },
    {
      h: 'Moderimi',
      p: [
        'Çdo postim i ri dhe çdo ndryshim në postim e kontrollon një admin para se të duket publikisht.',
        'Mund të refuzojmë ose heqim postime dhe mund të bllokojmë llogari që i shkelin këto kushte. Çdo përdorues mund të raportojë një postim.',
      ],
    },
    {
      h: 'Përmbajtja jote',
      p: [
        'Tekstet dhe fotot mbeten të tuat. Na jep leje t’i shfaqim në GjejSendin për qëllimin e postimit, derisa ta fshish postimin ose llogarinë.',
      ],
    },
    {
      h: 'Përgjegjësia',
      p: [
        'Bëjmë maksimumin që GjejSendin të jetë i sigurt dhe të punojë mirë, por shërbimi ofrohet ashtu siç është. Nuk jemi palë në marrëveshjet, takimet ose dorëzimet mes përdoruesve dhe nuk përgjigjemi për sendet.',
        'Asgjë në këto kushte nuk i kufizon të drejtat që të jep ligji.',
      ],
    },
    {
      h: 'Mbyllja e llogarisë',
      p: [
        'Mund ta fshish llogarinë kurdo te Cilësimet → Zona e rrezikut. Ne mund ta bllokojmë një llogari që shkel këto kushte.',
      ],
    },
    {
      h: 'Ndryshimet',
      p: ['Kur i ndryshojmë këto kushte, ndryshojmë datën lart. Për ndryshime të rëndësishme të njoftojmë në aplikacion.'],
    },
  ],
};

const TERMS_EN: LegalDoc = {
  title: 'Terms of use',
  intro: 'These terms apply to everyone who uses Foundly. By creating an account you agree to them. We kept them short and plain.',
  blocks: [
    {
      h: 'What Foundly is',
      p: [
        'Foundly is a free place where people in Kosovo post items they have lost or found and connect with each other to return them.',
        'We do not keep, transport or guarantee any item. Meeting up and handing items over happen between you.',
      ],
    },
    {
      h: 'Your account',
      list: [
        'You must be at least 16 years old.',
        'Use your real name and an email address you read.',
        'Keep your password to yourself. You are responsible for what happens with your account.',
        'One person, one account.',
      ],
    },
    {
      h: 'What you can post',
      list: [
        'Only items you have really lost or found.',
        'Photos you took yourself. Before posting a photo of a document (ID card, passport, licence), we recommend covering the name, the picture and the personal numbers with the “Cover” tool.',
        'Don’t write the answer to the verification question in the post.',
        'Foundly is not for selling, advertising or animals for adoption.',
      ],
    },
    {
      h: 'What is not allowed',
      list: [
        'Fake posts or answers, or trying to get an item that isn’t yours.',
        'Asking for money, a reward or a “fee” before an item is returned.',
        'Harassment, insults, threats or hate speech.',
        'Publishing someone else’s personal data.',
        'Spam, fake accounts, or trying to get around verification and moderation.',
      ],
    },
    {
      h: 'Verification and meeting',
      p: [
        'Before a chat opens, the person opening it answers 3 questions. The author of the post decides whether they match. There are 3 tries.',
        'Meet in a public place, during the day, or at a police station. Don’t pay anything up front. Official documents and valuable items can also be handed in to the police.',
      ],
    },
    {
      h: 'Moderation',
      p: [
        'An admin checks every new post and every change to a post before it is public.',
        'We may reject or remove posts and block accounts that break these terms. Anyone can report a post.',
      ],
    },
    {
      h: 'Your content',
      p: ['Your texts and photos stay yours. You allow us to show them on Foundly for the purpose of the post, until you delete the post or your account.'],
    },
    {
      h: 'Responsibility',
      p: [
        'We do our best to keep Foundly safe and working, but the service is provided as it is. We are not a party to agreements, meetings or handovers between users and are not responsible for the items.',
        'Nothing in these terms limits the rights the law gives you.',
      ],
    },
    {
      h: 'Closing your account',
      p: ['You can delete your account at any time in Settings → Danger zone. We may block an account that breaks these terms.'],
    },
    {
      h: 'Changes',
      p: ['When we change these terms, we update the date above. For important changes we let you know in the app.'],
    },
  ],
};

const PRIVACY_SQ: LegalDoc = {
  title: 'Politika e privatësisë',
  intro:
    'Kjo faqe tregon cilat të dhëna mbledh GjejSendin, pse, kush i sheh dhe si i fshin. Shkurt: mbledhim vetëm atë që duhet që shërbimi të punojë, nuk i shesim të dhënat dhe nuk kemi reklama.',
  blocks: [
    {
      h: 'Kush i përgjigjet',
      p: [
        `GjejSendin është përgjegjës për të dhënat në këtë shërbim. Të dhënat përpunohen sipas Ligjit Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale të Republikës së Kosovës.`,
      ],
    },
    {
      h: 'Çfarë mbledhim',
      list: [
        'Llogaria: emri, emaili, qyteti dhe fjalëkalimi. Fjalëkalimi ruhet i koduar dhe nuk e shohim.',
        'Postimet: titulli, përshkrimi, kategoria, qyteti, vendi në hartë, data dhe ora, fotot dhe pyetja e verifikimit.',
        'Bisedat: mesazhet, kur u dorëzuan dhe u lexuan, si dhe përgjigjet e verifikimit.',
        'Raportimet dhe kërkesat për ndihmë që dërgon.',
        'Kur i pranove këto kushte dhe këtë politikë, dhe cilin version.',
        'Të dhëna teknike: kur hyre për herë të fundit dhe adresa IP në regjistrat e ofruesve tanë.',
        'Në pajisjen tënde ruhen vetëm hyrja jote, pamja dhe gjuha që zgjodhe, dhe lista e takimit. Nuk përdorim cookies reklamash ose ndjekjeje.',
      ],
    },
    {
      h: 'Pse i përdorim',
      list: [
        'Që të funksionojë shërbimi: llogaria, postimet, bisedat dhe verifikimi.',
        'Për siguri: moderimi, raportimet, mbrojtja nga mashtrimet dhe dalja automatike pas mosaktivitetit.',
        'Për t’iu përgjigjur kërkesave që na dërgon.',
        'Për ta përmirësuar aplikacionin: kur zgjedh “Tjetër” (kategori, qytet ose arsye raportimi), ruajmë që e zgjodhe dhe tekstin e shkurtër që shkruan, që të shtojmë opsionet që mungojnë. Mesazhet e ndihmës nuk ruhen aty.',
      ],
      p: ['Baza është marrëveshja jote me ne (këto kushte) dhe interesi ynë i ligjshëm për ta mbajtur GjejSendin të sigurt.'],
    },
    {
      h: 'Kush i sheh',
      list: [
        'Të gjithë: postimet e miratuara (titulli, përshkrimi, fotot, qyteti, vendi, koha) dhe emri yt si autor.',
        'Personi që hap një bisedë sheh pyetjen e verifikimit. Përgjigjet i shohin vetëm dy palët e bisedës.',
        'Mesazhet i shohin vetëm dy palët. Adminët e lexojnë një bisedë vetëm kur një nga palët e ndan vetë me një raportim (“Ndaj bisedën time me ekipin”), dhe vetëm për ta shqyrtuar atë raportim.',
        'Emailin tënd e sheh vetëm ti dhe adminët.',
      ],
    },
    {
      h: 'Ofruesit që na ndihmojnë',
      list: [
        'Supabase: baza e të dhënave, hyrja dhe ruajtja e fotove.',
        'Vercel: hostimi i faqes.',
        'Ofruesi i emailit: emailat e llogarisë, si rivendosja e fjalëkalimit.',
        'OpenStreetMap: hartat. Kur hap një hartë, shfletuesi yt shkarkon pjesët e hartës nga serverët e tyre.',
      ],
      p: ['Nuk ia shesim të dhënat askujt. I japim autoriteteve vetëm kur e kërkon ligji.'],
    },
    {
      h: 'Sa kohë i mbajmë',
      list: [
        'Sa kohë që llogaria jote ekziston.',
        'Kur fshin një postim, fshihen edhe fotot dhe bisedat për të.',
        'Kur fshin llogarinë, fshihen menjëherë llogaria, postimet, fotot, bisedat dhe raportimet e tua. Kopjet rezervë të ofruesve mund të mbeten për pak kohë derisa të zëvendësohen.',
      ],
    },
    {
      h: 'Të drejtat e tua',
      list: [
        'Të shohësh çfarë të dhënash kemi për ty dhe të marrësh një kopje: Cilësimet → Siguria → “Shkarko të dhënat e mia”.',
        'T’i ndreqësh (Cilësimet → Llogaria).',
        'T’i fshish (Cilësimet → Zona e rrezikut).',
        'Të kundërshtosh ose të kërkosh kufizimin e përpunimit.',
        'Të ankohesh te Agjencia për Informim dhe Privatësi (AIP), aip.rks-gov.net.',
      ],
      p: ['Për çdo kërkesë, na shkruaj te “Siguria dhe ndihma” në aplikacion.'],
    },
    {
      h: 'Si i mbrojmë',
      list: [
        'Lidhje e koduar (HTTPS) kudo.',
        'Rregulla në bazën e të dhënave që secili sheh vetëm atë që i takon.',
        'Fotot ruhen pa të dhënat e vendndodhjes që telefoni fut në to.',
        'Dalje automatike pas 15 minutash pa aktivitet.',
      ],
    },
    {
      h: 'Fëmijët',
      p: ['GjejSendin nuk është për persona nën 16 vjeç.'],
    },
    {
      h: 'Ndryshimet',
      p: ['Kur e ndryshojmë këtë politikë, ndryshojmë datën lart. Për ndryshime të rëndësishme të njoftojmë në aplikacion.'],
    },
  ],
};

const PRIVACY_EN: LegalDoc = {
  title: 'Privacy policy',
  intro:
    'This page explains what data Foundly collects, why, who sees it and how to delete it. In short: we collect only what the service needs to work, we don’t sell data and we have no ads.',
  blocks: [
    {
      h: 'Who is responsible',
      p: [`${OPERATOR} is responsible for the data in this service. Data is processed under Law No. 06/L-082 on the Protection of Personal Data of the Republic of Kosovo.`],
    },
    {
      h: 'What we collect',
      list: [
        'Account: name, email, city and password. The password is stored encrypted and we can’t see it.',
        'Posts: title, description, category, city, place on the map, date and time, photos and the verification question.',
        'Chats: messages, when they were delivered and read, and verification answers.',
        'Reports and help requests you send.',
        'When you accepted these terms and this policy, and which version.',
        'Technical data: when you last signed in, and your IP address in our providers’ logs.',
        'On your device we only keep your sign-in, the look and language you chose, and the meeting checklist. We use no advertising or tracking cookies.',
      ],
    },
    {
      h: 'Why we use it',
      list: [
        'To make the service work: accounts, posts, chats and verification.',
        'For safety: moderation, reports, protection from scams and automatic sign-out after inactivity.',
        'To improve the app: when you choose “Other” (a category, a city or a report reason), we save that you chose it and the short text you write, so we can add the options that are missing. Help messages aren’t saved there.',
      ],
      p: ['The basis is your agreement with us (the terms) and our legitimate interest in keeping Foundly safe.'],
    },
    {
      h: 'Who sees it',
      list: [
        'Everyone: approved posts (title, description, photos, city, place, time) and your name as the author.',
        'The person who opens a chat sees the verification question. Only the two people in the chat see the answers.',
        'Only the two people in a chat see its messages. Admins read a chat only when one of the two shares it with a report (“Share my chat with the team”), and only to review that report.',
        'Only you and the admins see your email.',
      ],
    },
    {
      h: 'Providers who help us',
      list: [
        'Supabase: database, sign-in and photo storage.',
        'Vercel: website hosting.',
        'The email provider: account emails, such as password reset.',
        'OpenStreetMap: maps. When you open a map, your browser downloads the map pieces from their servers.',
      ],
      p: ['We don’t sell data to anyone. We give it to authorities only when the law requires it.'],
    },
    {
      h: 'How long we keep it',
      list: [
        'As long as your account exists.',
        'When you delete a post, its photos and chats are deleted too.',
        'When you delete your account, your account, posts, photos, chats and reports are deleted right away. Providers’ backups may keep them for a short time until they are replaced.',
      ],
    },
    {
      h: 'Your rights',
      list: [
        'To see what data we have about you and get a copy: Settings → Security → “Download my data”.',
        'To correct it (Settings → Account).',
        'To delete it (Settings → Danger zone).',
        'To object to or ask us to restrict processing.',
        'To complain to the Information and Privacy Agency (AIP), aip.rks-gov.net.',
      ],
      p: ['For any request, write to us in “Safety and help” in the app.'],
    },
    {
      h: 'How we protect it',
      list: [
        'Encrypted connection (HTTPS) everywhere.',
        'Database rules so everyone sees only what belongs to them.',
        'Photos are stored without the location data phones put in them.',
        'Automatic sign-out after 15 minutes without activity.',
      ],
    },
    {
      h: 'Children',
      p: ['Foundly is not for people under 16.'],
    },
    {
      h: 'Changes',
      p: ['When we change this policy, we update the date above. For important changes we let you know in the app.'],
    },
  ],
};

export const LEGAL = {
  terms: { sq: TERMS_SQ, en: TERMS_EN },
  privacy: { sq: PRIVACY_SQ, en: PRIVACY_EN },
};
