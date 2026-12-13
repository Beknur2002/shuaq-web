import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// BASE_PATH задаёт адрес сайта: '/' для своего домена, '/shuaq-web/' для GitHub Pages (выставляет сборка в GitHub Actions).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  test: { globals: true, environment: 'node' },
});
