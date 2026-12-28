import { copy, type Lang } from './components/copy';
import { Cta, Fallback, Layout, P, Title } from './components/layout';

type Props = { lang: Lang; url: string; site: string };

/** Supabase: Reset password */
export default function Recovery({ lang, url, site }: Props) {
  const c = copy.recovery[lang];
  return (
    <Layout lang={lang} preview={c.preview} site={site}>
      <Title>{c.heading}</Title>
      <P>{c.body}</P>
      <Cta href={url}>{c.button}</Cta>
      <P small>{c.expires}</P>
      <P small>{c.note}</P>
      <Fallback lang={lang} href={url} />
    </Layout>
  );
}

Recovery.PreviewProps = { lang: 'sq', url: 'https://gjejsendin.com/reset-password?token=abc123', site: 'https://foundly-ruby-phi.vercel.app' } satisfies Props;
