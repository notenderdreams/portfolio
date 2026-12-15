import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  server: { host: '0.0.0.0', port: 8000, open: true },
  // Fonts stay as cacheable files instead of base64 bloating the render-blocking CSS.
  vite: { build: { assetsInlineLimit: 0 } },
});
