import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://seenergy.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
