import { Text } from 'react-email';

import { copy, type Lang } from './components/copy';
import { Box, Cta, Fallback, Layout, P, Title } from './components/layout';

type Props = { lang: Lang; url: string; site: string; email: string; newEmail: string };

/** Supabase: Change email address */
export default function EmailChange({ lang, url, site, email, newEmail }: Props) {
  const c = copy.email_change[lang];
  return (
    <Layout lang={lang} preview={c.preview} site={site}>
      <Title>{c.heading}</Title>
      <P>{c.from}:</P>
      <Box>
        <Text className="fx-soft m-0 text-[15px] leading-[24px] text-soft">
          {c.fromLabel}: <strong className="fx-ink text-ink">{email}</strong>
        </Text>
        <Text className="fx-soft m-0 text-[15px] leading-[24px] text-soft">
          {c.toLabel}: <strong className="fx-ink text-ink">{newEmail}</strong>
        </Text>
      </Box>
      <P>{c.body}</P>
      <Cta href={url}>{c.button}</Cta>
      <P small>{c.note}</P>
      <Fallback lang={lang} href={url} />
    </Layout>
  );
}

EmailChange.PreviewProps = { lang: 'sq', url: 'https://gjejsendin.com/auth/confirm?token=abc123', site: 'https://foundly-ruby-phi.vercel.app', email: 'arta@shembull.com', newEmail: 'arta.k@shembull.com' } satisfies Props;
