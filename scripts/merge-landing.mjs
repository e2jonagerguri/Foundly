// After `expo export --platform web`: the app's page becomes /app.html and the public
// landing page (landing/, built with taste-skill) becomes the site's front page at /.
// vercel.json sends every path that is not a file (/login, /home, /admin ...) to /app.html.
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const landing = 'landing';
if (!existsSync(join(dist, 'index.html'))) throw new Error('Run `npx expo export --platform web` first');

renameSync(join(dist, 'index.html'), join(dist, 'app.html'));

// The app's page gets the same head as the landing page: a description, share tags and the page's kind.
const app = join(dist, 'app.html');
const head = [
  '<meta name="description" content="Posto, kërko dhe ndiq sendet e humbura dhe të gjetura në gjithë Kosovën.">',
  '<meta property="og:type" content="website">',
  '<meta property="og:title" content="GjejSendin: sende të humbura dhe të gjetura në Kosovë">',
  '<meta property="og:description" content="Posto falas një send që ke humbur ose që ke gjetur. Çdo postim kontrollohet para publikimit.">',
  '<meta property="og:image" content="/share.jpg">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="theme-color" content="#f7f7f5">',
  '<meta name="site-kind" content="software">',
  '<meta name="page-type" content="software">',
].join('');
let html = readFileSync(app, 'utf8');
if (!html.includes('og:title')) html = html.replace('</head>', head + '</head>');
html = html.replace(/<html lang="[^"]*"/, '<html lang="sq" data-type="software"').replace(/<title>[^<]*<\/title>/, '<title>GjejSendin: sende të humbura dhe të gjetura</title>');
writeFileSync(app, html);
for (const name of readdirSync(landing)) {
  if (name.startsWith('.')) continue; // .taste-skill build notes stay out of the site
  cpSync(join(landing, name), join(dist, name), { recursive: true, errorOnExist: name !== 'assets', force: true });
}
console.log('landing merged: / = landing page, app routes -> /app.html');
