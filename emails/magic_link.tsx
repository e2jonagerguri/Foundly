import { copy, type Lang } from './components/copy';
import { Code, Cta, Fallback, Layout, P, Title } from './components/layout';

type Props = { lang: Lang; url: string; site: string; token: string };

/** Supabase: Magic link or one-time code */
export default function MagicLink({ lang, url, site, token }: Props) {
  const c = copy.magic_link[lang];
  return (
    <Layout lang={lang} preview={c.preview} site={site}>
      <Title>{c.heading}</Title>
      <P>{c.body}</P>
      <Cta href={url}>{c.button}</Cta>
      <P>{c.code}</P>
      <Code>{token}</Code>
      <P small>{c.note}</P>
      <Fallback lang={lang} href={url} />
    </Layout>
  );
}

MagicLink.PreviewProps = { lang: 'sq', url: 'https://gjejsendin.com/auth/confirm?token=abc123', site: 'https://foundly-ruby-phi.vercel.app', token: '482913' } satisfies Props;
