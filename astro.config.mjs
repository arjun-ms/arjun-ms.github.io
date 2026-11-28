import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://arjun-ms.github.io',
  output: 'static',
  redirects: {
    '/resume': 'https://dub.sh/arjun-ms-resume'
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true
    }
  }
});
