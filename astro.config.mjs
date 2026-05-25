import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://miguelcentellas.com',
  integrations: [],
  vite: {
    server: {
      fs: {
        allow: ['.']
      }
    }
  }
});
