/**
 * Texts for the "Rreth nesh / About" page, in both languages.
 *
 * SHORT_DOMAIN: the short web address, once it is bought and pointed at the app
 * (for example 'jsendin.com'). While it is null, the page says nothing about it.
 * Set it here and the "where the names come from" part explains it automatically.
 */
export const SHORT_DOMAIN: string | null = null;

type Lang = 'sq' | 'en';

export type AboutText = {
  title: string;
  intro: string;
  missionH: string;
  mission: string[];
  howH: string;
  steps: { h: string; p: string }[];
  safeH: string;
  safe: string[];
  namesH: string;
  names: { word: string; p: string }[];
  domain: (d: string) => { word: string; p: string };
  freeH: string;
  free: string;
  cta: string;
};

export const ABOUT: Record<Lang, AboutText> = {
  sq: {
    title: 'Rreth GjejSendin',
    intro:
      'GjejSendin është vendi ku njerëzit në Kosovë postojnë sendet që i kanë humbur ose i kanë gjetur, që secili send të kthehet te pronari i vet.',
    missionH: 'Pse ekziston',
    mission: [
      'Kur dikush humb portofolin, çelësat ose letërnjoftimin, zakonisht shkruan në disa grupe në rrjete sociale dhe shpreson që dikush ta shohë. Postimet humbin shpejt mes të tjerave, dhe ai që e ka gjetur sendin shpesh nuk e di ku ta lajmërojë.',
      'GjejSendin i mbledh të gjitha në një vend: kërkon sipas qytetit dhe kategorisë, sheh menjëherë a është gjetur diçka e ngjashme, dhe flet me personin tjetër brenda aplikacionit, pa e dhënë numrin e telefonit.',
    ],
    howH: 'Si funksionon',
    steps: [
      { h: 'Posto', p: 'Shkruan çka ke humbur ose gjetur, ku dhe kur. Mund të shtosh foto dhe t’i mbulosh të dhënat personale në to.' },
      { h: 'Kontrollohet', p: 'Një admin e kontrollon çdo postim para se të dalë publik, që të mos ketë mashtrime ose spam.' },
      { h: 'Bisedo', p: 'Kur dikush mendon se sendi është i tij, ju shkruani njëri-tjetrit në bisedë private.' },
      { h: 'Vërteto dhe kthe', p: 'Ai që e ka gjetur sendin bën pyetje që vetëm pronari i di. Kur përgjigjet janë të sakta, takoheni dhe sendi kthehet.' },
    ],
    safeH: 'Siguria jote',
    safe: [
      'Numri yt i telefonit dhe email-i nuk shfaqen kurrë publikisht.',
      'Fotot e dokumenteve mund t’i mbulosh para se t’i postosh.',
      'Çdo postim dhe çdo person mund të raportohet, dhe adminët i shqyrtojnë raportet.',
      'Mos paguaj kurrë para për ta marrë një send. Takohu në vend publik, ose dorëzoje te Policia.',
    ],
    namesH: 'Nga vijnë emrat',
    names: [
      { word: 'GjejSendin', p: 'Emri në shqip është thjesht ajo që bën aplikacioni: “gjej sendin”. E thua ashtu siç e mendon kur të humb diçka.' },
      { word: 'Foundly', p: 'Emri në anglisht vjen nga “found” (gjetur). Kur e ndërron gjuhën në English, aplikacioni quhet Foundly, që të kuptohet edhe nga ata që nuk flasin shqip.' },
    ],
    domain: (d) => ({
      word: d,
      p: `Adresa e shkurtër ${d} lexohet në anglisht “jei-sendin”, që tingëllon gati si “gjej sendin”. Është më e lehtë për ta shkruar dhe për ta treguar me gojë, dhe të çon në të njëjtin vend.`,
    }),
    freeH: 'Falas, për të gjithë',
    free: 'GjejSendin është falas për këdo në Kosovë. Nuk ka reklama brenda postimeve dhe nuk i shesim të dhënat e askujt.',
    cta: 'Shiko postimet',
  },
  en: {
    title: 'About Foundly',
    intro:
      'Foundly is where people in Kosovo post the things they have lost or found, so every item can make its way back to its owner.',
    missionH: 'Why it exists',
    mission: [
      'When someone loses a wallet, keys or an ID card, they usually post in a few social media groups and hope someone sees it. Those posts get buried fast, and the person who found the item often has no idea where to report it.',
      'Foundly puts it all in one place: search by city and category, see straight away whether something similar was found, and talk to the other person inside the app without giving out your phone number.',
    ],
    howH: 'How it works',
    steps: [
      { h: 'Post', p: 'Write what you lost or found, where and when. You can add photos and cover personal details on them.' },
      { h: 'It gets checked', p: 'An admin checks every post before it goes public, to keep out scams and spam.' },
      { h: 'Chat', p: 'When someone thinks the item is theirs, you message each other in a private chat.' },
      { h: 'Verify and return', p: 'The finder asks questions only the owner would know. When the answers are right, you meet and the item goes home.' },
    ],
    safeH: 'Your safety',
    safe: [
      'Your phone number and email are never shown publicly.',
      'You can cover document photos before posting them.',
      'Any post or person can be reported, and admins review every report.',
      'Never pay money to get an item back. Meet in a public place, or hand it to the Police.',
    ],
    namesH: 'Where the names come from',
    names: [
      { word: 'GjejSendin', p: 'The Albanian name is simply what the app does: “gjej sendin” means “find the item”. It is what you think the moment you lose something.' },
      { word: 'Foundly', p: 'The English name comes from “found”. Switch the language to English and the app is called Foundly, so people who don’t speak Albanian understand it too.' },
    ],
    domain: (d) => ({
      word: d,
      p: `The short address ${d} is read in English as “jay-sendin”, which sounds almost like “gjej sendin”. It is easier to type and to say out loud, and it takes you to the same place.`,
    }),
    freeH: 'Free, for everyone',
    free: 'Foundly is free for anyone in Kosovo. There are no ads inside posts, and we never sell anyone’s data.',
    cta: 'See the posts',
  },
};
