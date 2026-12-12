// After `expo export --platform web`: the app's page becomes /app.html and the public
// landing page (landing/, built with taste-skill) becomes the site's front page at /.
// vercel.json sends every path that is not a file (/login, /home, /admin ...) to /app.html.
import { cpSync, existsSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const landing = 'landing';
if (!existsSync(join(dist, 'index.html'))) throw new Error('Run `npx expo export --platform web` first');

renameSync(join(dist, 'index.html'), join(dist, 'app.html'));
for (const name of readdirSync(landing)) {
  if (name.startsWith('.')) continue; // .taste-skill build notes stay out of the site
  cpSync(join(landing, name), join(dist, name), { recursive: true, errorOnExist: name !== 'assets', force: true });
}
console.log('landing merged: / = landing page, app routes -> /app.html');
