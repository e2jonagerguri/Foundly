/**
 * Every text in the emails, in Albanian (sq) and English (en).
 * The brand follows the language: GjejSendin in Albanian, Foundly in English.
 */
export type Lang = 'sq' | 'en';

export const brand = (lang: Lang) => (lang === 'en' ? 'Foundly' : 'GjejSendin');

export const common = {
  sq: {
    tagline: 'Sendet e humbura dhe të gjetura në Kosovë',
    fallback: 'Nëse butoni nuk punon, kopjoje këtë lidhje në shfletues:',
    why: 'Ky email u dërgua sepse kjo adresë u përdor në GjejSendin. Mos iu përgjigj këtij emaili.',
    help: 'Ndihma',
    privacy: 'Privatësia',
    logo: 'GjejSendin',
  },
  en: {
    tagline: 'Lost and found items in Kosovo',
    fallback: "If the button doesn't work, copy this link into your browser:",
    why: 'You got this email because this address was used on Foundly. Please don’t reply to it.',
    help: 'Help',
    privacy: 'Privacy',
    logo: 'Foundly',
  },
} as const;

export const copy = {
  confirmation: {
    sq: {
      subject: 'Konfirmo email-in tënd',
      preview: 'Edhe një hap dhe llogaria jote është gati.',
      heading: 'Mirë se erdhe në GjejSendin',
      body: 'Shtyp butonin më poshtë për ta konfirmuar email-in. Pastaj mund të postosh sende të humbura ose të gjetura dhe t’u shkruash njerëzve që i kërkojnë.',
      button: 'Konfirmo email-in',
      note: 'Nëse nuk je regjistruar ti, injoroje këtë email. Pa konfirmim llogaria nuk hapet.',
    },
    en: {
      subject: 'Confirm your email',
      preview: 'One more step and your account is ready.',
      heading: 'Welcome to Foundly',
      body: 'Press the button below to confirm your email. Then you can post lost or found items and message the people looking for them.',
      button: 'Confirm email',
      note: "If you didn't sign up, ignore this email. The account won't open without confirmation.",
    },
  },
  recovery: {
    sq: {
      subject: 'Ndrysho fjalëkalimin',
      preview: 'Lidhja për të vendosur një fjalëkalim të ri.',
      heading: 'Vendos një fjalëkalim të ri',
      body: 'Morëm një kërkesë për ta ndryshuar fjalëkalimin e llogarisë tënde. Shtyp butonin dhe zgjidh një fjalëkalim të ri.',
      button: 'Ndrysho fjalëkalimin',
      expires: 'Lidhja vlen 1 orë dhe mund të përdoret vetëm një herë.',
      note: 'Nëse nuk e ke kërkuar ti, injoroje këtë email. Fjalëkalimi yt mbetet i njëjtë.',
    },
    en: {
      subject: 'Reset your password',
      preview: 'The link to set a new password.',
      heading: 'Set a new password',
      body: 'We got a request to reset the password for your account. Press the button and choose a new one.',
      button: 'Reset password',
      expires: 'The link works for 1 hour and only once.',
      note: "If you didn't ask for this, ignore this email. Your password stays the same.",
    },
  },
  email_change: {
    sq: {
      subject: 'Konfirmo email-in e ri',
      preview: 'Konfirmo ndryshimin e email-it të llogarisë.',
      heading: 'Konfirmo email-in e ri',
      from: 'Email-i i llogarisë do të ndryshojë',
      fromLabel: 'Nga',
      toLabel: 'Në',
      body: 'Shtyp butonin për ta konfirmuar ndryshimin.',
      button: 'Konfirmo ndryshimin',
      note: 'Nëse nuk e ke kërkuar ti, mos e shtyp butonin dhe ndrysho fjalëkalimin menjëherë.',
    },
    en: {
      subject: 'Confirm your new email',
      preview: 'Confirm the change of your account email.',
      heading: 'Confirm your new email',
      from: 'Your account email is changing',
      fromLabel: 'From',
      toLabel: 'To',
      body: 'Press the button to confirm the change.',
      button: 'Confirm change',
      note: "If you didn't ask for this, don't press the button and change your password right away.",
    },
  },
  magic_link: {
    sq: {
      subject: 'Lidhja për të hyrë',
      preview: 'Hyr në llogari pa fjalëkalim.',
      heading: 'Hyr në llogari',
      body: 'Shtyp butonin për të hyrë. Nuk të duhet fjalëkalimi.',
      button: 'Hyr në llogari',
      code: 'Ose shkruaj këtë kod në aplikacion:',
      note: 'Nëse nuk ke kërkuar të hysh, injoroje këtë email.',
    },
    en: {
      subject: 'Your sign-in link',
      preview: 'Sign in without a password.',
      heading: 'Sign in',
      body: 'Press the button to sign in. No password needed.',
      button: 'Sign in',
      code: 'Or type this code in the app:',
      note: "If you didn't try to sign in, ignore this email.",
    },
  },
  invite: {
    sq: {
      subject: 'Je ftuar në GjejSendin',
      preview: 'Prano ftesën dhe vendos fjalëkalimin.',
      heading: 'Je ftuar në GjejSendin',
      body: 'Një administrator të hapi një llogari në GjejSendin, vendin ku njerëzit në Kosovë i gjejnë sendet e humbura. Shtyp butonin për ta pranuar ftesën dhe për të vendosur fjalëkalimin.',
      button: 'Prano ftesën',
      note: 'Nëse nuk e prisje këtë ftesë, injoroje këtë email.',
    },
    en: {
      subject: "You're invited to Foundly",
      preview: 'Accept the invite and set your password.',
      heading: "You're invited to Foundly",
      body: 'An administrator opened an account for you on Foundly, where people in Kosovo find their lost items. Press the button to accept the invite and set your password.',
      button: 'Accept invite',
      note: "If you weren't expecting this invite, ignore this email.",
    },
  },
  reauthentication: {
    sq: {
      subject: 'Kodi yt i verifikimit',
      preview: 'Kodi për të konfirmuar ndryshimin e fjalëkalimit.',
      heading: 'Kodi i verifikimit',
      body: 'Për ta ndryshuar fjalëkalimin, shkruaje këtë kod në aplikacion:',
      expires: 'Kodi vlen vetëm pak minuta.',
      note: 'Mos ia jep këtë kod askujt, as dikujt që thotë se është nga GjejSendin.',
    },
    en: {
      subject: 'Your verification code',
      preview: 'The code to confirm your password change.',
      heading: 'Verification code',
      body: 'To change your password, type this code in the app:',
      expires: 'The code only works for a few minutes.',
      note: 'Never share this code, not even with someone who says they are from Foundly.',
    },
  },
  password_changed: {
    sq: {
      subject: 'Fjalëkalimi u ndryshua',
      preview: 'Fjalëkalimi i llogarisë tënde sapo u ndryshua.',
      heading: 'Fjalëkalimi u ndryshua',
      body: 'Fjalëkalimi i llogarisë sapo u ndryshua për:',
      ok: 'Nëse e ndryshove ti, s’ke nevojë të bësh asgjë.',
      button: 'Nuk e ndryshova unë',
      note: 'Nëse nuk e ndryshove ti, shtyp butonin, zgjidh “Kam harruar fjalëkalimin” dhe na shkruaj te Ndihma.',
    },
    en: {
      subject: 'Your password was changed',
      preview: 'The password for your account was just changed.',
      heading: 'Your password was changed',
      body: 'The account password was just changed for:',
      ok: 'If you changed it, there is nothing else to do.',
      button: "I didn't change it",
      note: "If you didn't change it, press the button, choose “Forgot password” and write to us in Help.",
    },
  },
  email_changed: {
    sq: {
      subject: 'Email-i i llogarisë u ndryshua',
      preview: 'Email-i i llogarisë tënde sapo u ndryshua.',
      heading: 'Email-i u ndryshua',
      body: 'Email-i i llogarisë sapo u ndryshua',
      fromLabel: 'Nga',
      toLabel: 'Në',
      ok: 'Nëse e ndryshove ti, s’ke nevojë të bësh asgjë.',
      button: 'Nuk e ndryshova unë',
      note: 'Nëse nuk e ndryshove ti, na shkruaj menjëherë te Ndihma.',
    },
    en: {
      subject: 'Your account email was changed',
      preview: 'The email for your account was just changed.',
      heading: 'Your email was changed',
      body: 'Your account email was just changed',
      fromLabel: 'From',
      toLabel: 'To',
      ok: 'If you changed it, there is nothing else to do.',
      button: "I didn't change it",
      note: "If you didn't change it, write to us in Help right away.",
    },
  },
} as const;
