import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

import { site as seenergy } from './src/lib/site.ts';

// The German and the Spanish pages stay out of the sitemap until the imprint is filled in.
const listed = (page) => !page.includes('/go/') && (seenergy.impressum !== null || !/\.com\/(de|es)\//.test(page));

export default defineConfig({
  site: 'https://seenergy.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  integrations: [mdx(), sitemap({ filter: listed })],
});
