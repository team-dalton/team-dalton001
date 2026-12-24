import { globSync, readFileSync } from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';

// The fonts are cut down to the characters used in src/ and hosted with the site (over 1 MB down to about a tenth).
// A character added while `npm run dev` is running shows in the computer's own font until the next start.
const glyphs = [
  ...new Set([
    ...globSync('src/**/*.{astro,md,ts,js}').flatMap((file) => [...readFileSync(file, 'utf8')]),
    ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)),
  ]),
].filter((character) => character >= ' ');

const font = (name, cssVariable, characters) => ({
  provider: fontProviders.google(),
  name,
  cssVariable,
  weights: ['400 900'],
  styles: ['normal'],
  fallbacks: [],
  options: { experimental: { glyphs: characters } },
});

// SITE_URL / BASE_PATH are only needed when the site is not served from the
// root of its own domain (e.g. GitHub Pages project sites use /<repo-name>).
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  fonts: [
    font('Archivo', '--font-archivo', glyphs.filter((character) => character < '\u0250')),
    // In two halves: Google ignores the list and sends the whole font when it is longer than about 800 characters.
    font('Noto Sans JP', '--font-noto-1', glyphs.filter((_, i) => i % 2 === 0)),
    font('Noto Sans JP', '--font-noto-2', glyphs.filter((_, i) => i % 2 === 1)),
  ],
});
