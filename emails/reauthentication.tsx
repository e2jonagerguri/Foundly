import { copy, type Lang } from './components/copy';
import { Code, Layout, P, Title } from './components/layout';

type Props = { lang: Lang; site: string; token: string };

/** Supabase: Reauthentication (sent when "Secure password change" is on) */
export default function Reauthentication({ lang, site, token }: Props) {
  const c = copy.reauthentication[lang];
  return (
    <Layout lang={lang} preview={c.preview} site={site}>
      <Title>{c.heading}</Title>
      <P>{c.body}</P>
      <Code>{token}</Code>
      <P small>{c.expires}</P>
      <P small>{c.note}</P>
    </Layout>
  );
}

Reauthentication.PreviewProps = { lang: 'sq', site: 'https://foundly-ruby-phi.vercel.app', token: '482913' } satisfies Props;
