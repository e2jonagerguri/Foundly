import { Text } from 'react-email';

import { copy, type Lang } from './components/copy';
import { Box, Cta, Layout, P, Title } from './components/layout';

type Props = { lang: Lang; site: string; email: string; oldEmail: string };

/** Supabase security notification: Email address changed */
export default function EmailChanged({ lang, site, email, oldEmail }: Props) {
  const c = copy.email_changed[lang];
  return (
    <Layout lang={lang} preview={c.preview} site={site}>
      <Title>{c.heading}</Title>
      <P>{c.body}:</P>
      <Box>
        <Text className="fx-soft m-0 text-[15px] leading-[24px] text-soft">
          {c.fromLabel}: <strong className="fx-ink text-ink">{oldEmail}</strong>
        </Text>
        <Text className="fx-soft m-0 text-[15px] leading-[24px] text-soft">
          {c.toLabel}: <strong className="fx-ink text-ink">{email}</strong>
        </Text>
      </Box>
      <P>{c.ok}</P>
      <Cta href={`${site}/help`}>{c.button}</Cta>
      <P small>{c.note}</P>
    </Layout>
  );
}

EmailChanged.PreviewProps = { lang: 'sq', site: 'https://foundly-ruby-phi.vercel.app', email: 'arta.k@shembull.com', oldEmail: 'arta@shembull.com' } satisfies Props;
