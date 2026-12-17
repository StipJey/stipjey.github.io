import markdown from './scripts/markdown.mjs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: "https://stipjey.github.io/",
  integrations: [mdx(), sitemap(), markdown],
});
