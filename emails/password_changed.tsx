import { copy, type Lang } from './components/copy';
import { Box, Cta, Layout, P, Title } from './components/layout';
import { Text } from 'react-email';

type Props = { lang: Lang; site: string; email: string };

/** Supabase security notification: Password changed */
export default function PasswordChanged({ lang, site, email }: Props) {
  const c = copy.password_changed[lang];
  return (
    <Layout lang={lang} preview={c.preview} site={site}>
      <Title>{c.heading}</Title>
      <P>{c.body}</P>
      <Box>
        <Text className="fx-ink m-0 text-[15px] leading-[24px] font-semibold text-ink">{email}</Text>
      </Box>
      <P>{c.ok}</P>
      <Cta href={`${site}/forgot-password`}>{c.button}</Cta>
      <P small>{c.note}</P>
    </Layout>
  );
}

PasswordChanged.PreviewProps = { lang: 'sq', site: 'https://foundly-ruby-phi.vercel.app', email: 'arta@shembull.com' } satisfies Props;
