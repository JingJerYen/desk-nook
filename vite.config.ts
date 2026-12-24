import { defineConfig } from 'vite';
// Relative base so the same build works on GitHub Pages, a preview page, or inside a Trusted Web Activity.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
