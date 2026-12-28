import { Body, Button, Column, Container, Head, Heading, Hr, Html, Img, Link, Preview, Row, Section, Tailwind, Text, pixelBasedPreset } from 'react-email';
import type { ReactNode } from 'react';

import { brand, common, type Lang } from './copy';

/** Colours from the app (teal accent, light theme). */
export const tw = {
  presets: [pixelBasedPreset],
  theme: {
    extend: {
      colors: {
        page: '#F4F4F1',
        card: '#FFFFFF',
        line: '#E4E5E1',
        ink: '#1F2328',
        soft: '#4E575D',
        muted: '#6B7378',
        brand: '#28706A',
        'brand-light': '#EDF5F3',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
    },
  },
};

/**
 * Dark mode for the mail apps that support it (Apple Mail, Outlook apps, some Gmail apps).
 * The fx-* class names are kept on the elements just for these rules.
 */
const darkCss = `
:root { color-scheme: light dark; supported-color-schemes: light dark; }
@media (prefers-color-scheme: dark) {
  .fx-page, .fx-page > table > tbody > tr > td { background-color: #121518 !important; }
  .fx-card { background-color: #1B2024 !important; border-color: #2B3237 !important; }
  .fx-ink { color: #ECEFF1 !important; }
  .fx-soft { color: #BAC3C8 !important; }
  .fx-muted { color: #8E989E !important; }
  .fx-box { background-color: #1E3330 !important; border-color: #2B4A45 !important; }
  .fx-brand { color: #6FC7BB !important; }
  .fx-btn { background-color: #5FBFB2 !important; color: #0D1F1D !important; }
  .fx-hr { border-color: #2B3237 !important; }
}`;

/**
 * The frame every email shares: logo and name, a white card, and the footer.
 * `site` is where the logo and the footer links point (Supabase fills it in).
 */
export function Layout({ lang, preview, site, children }: { lang: Lang; preview: string; site: string; children: ReactNode }) {
  const c = common[lang];
  return (
    <Html lang={lang} dir="ltr">
      <Tailwind config={tw}>
        <Head>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <meta name="supported-color-schemes" content="light dark" />
          <style>{darkCss}</style>
        </Head>
        <Body lang={lang} className="fx-page bg-page font-sans m-0 py-8 px-3">
          <Preview>{preview}</Preview>
          <Container className="max-w-[560px] mx-auto">
            <Section className="px-2 pb-5">
              <Row>
                <Column className="w-[44px]">
                  <Img src={`${site}/assets/email-logo.png`} width="36" height="36" alt={c.logo} className="block rounded-[10px]" />
                </Column>
                <Column>
                  <Text className="fx-ink m-0 text-[20px] leading-[24px] font-semibold text-ink">{brand(lang)}</Text>
                </Column>
              </Row>
            </Section>

            <Section className="fx-card bg-card rounded-[20px] border border-solid border-line px-8 py-8">{children}</Section>

            <Section className="px-2 pt-6">
              <Text className="fx-muted m-0 text-[13px] leading-[20px] text-muted">
                {brand(lang)} · {c.tagline}
              </Text>
              <Text className="fx-muted m-0 mt-2 text-[13px] leading-[20px] text-muted">{c.why}</Text>
              <Text className="m-0 mt-3 text-[13px] leading-[20px]">
                <Link href={`${site}/help`} className="fx-brand text-brand underline">
                  {c.help}
                </Link>
                <span className="fx-muted text-muted">{'  ·  '}</span>
                <Link href={`${site}/privacy`} className="fx-brand text-brand underline">
                  {c.privacy}
                </Link>
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Heading as="h1" className="fx-ink m-0 mb-4 text-[24px] leading-[30px] font-semibold text-ink">
      {children}
    </Heading>
  );
}

export function P({ children, small }: { children: ReactNode; small?: boolean }) {
  return small ? <Text className="fx-muted m-0 mt-4 text-[14px] leading-[22px] text-muted">{children}</Text> : <Text className="fx-soft m-0 mb-4 text-[16px] leading-[26px] text-soft">{children}</Text>;
}

export function Cta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section className="my-6">
      <Button href={href} className="fx-btn box-border inline-block bg-brand text-white text-[16px] font-semibold no-underline rounded-[999px] px-7 py-[14px]">
        {children}
      </Button>
    </Section>
  );
}

/** The plain link under the button, for mail apps that block buttons. */
export function Fallback({ lang, href }: { lang: Lang; href: string }) {
  return (
    <>
      <Hr className="fx-hr my-6" style={{ border: 'none', borderTop: '1px solid #E4E5E1' }} />
      <Text className="fx-muted m-0 text-[13px] leading-[20px] text-muted">{common[lang].fallback}</Text>
      <Text className="m-0 mt-1 text-[13px] leading-[20px] break-all">
        <Link href={href} className="fx-brand text-brand underline">
          {href}
        </Link>
      </Text>
    </>
  );
}

/** A tinted box, for a code or the old/new email. */
export function Box({ children }: { children: ReactNode }) {
  return <Section className="fx-box my-5 rounded-[14px] border border-solid border-[#D5E8E4] bg-brand-light px-5 py-4">{children}</Section>;
}

/** A big one-time code, easy to read and copy. */
export function Code({ children }: { children: ReactNode }) {
  return (
    <Section className="fx-box my-5 rounded-[14px] border border-solid border-[#D5E8E4] bg-brand-light px-5 py-5 text-center">
      <Text className="fx-ink m-0 text-[32px] leading-[40px] font-semibold tracking-[8px] text-ink">{children}</Text>
    </Section>
  );
}
