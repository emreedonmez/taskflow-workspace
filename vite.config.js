import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwind()],
  test: {
    include: ['tests/{unit,components}/**/*.test.{js,jsx}'],
    coverage: { include: ['src/**/*.{js,jsx}'], reporter: ['text', 'json-summary', 'html'] },
  },
});
