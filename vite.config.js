import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: 'teams-entry',
      config: () => ({ build: { assetsInlineLimit: 0 } }),
      apply(_config, env) {
        return env.mode === 'teams';
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html
            .replace('/src/main.jsx', '/src/teams/main.jsx')
            .replace('TaskFlow Workspace', 'TaskFlow Teams')
            .replace(
              /<meta\s+name="description"[^>]*>/,
              '<meta name="description" content="A shared seven-day board for a small team.">',
            )
            .replace('<script src="/theme.js"></script>', '');
        },
      },
    },
  ],
  test: {
    include: ['tests/{unit,components}/**/*.test.{js,jsx}'],
    coverage: { include: ['src/**/*.{js,jsx}'], reporter: ['text', 'json-summary', 'html'] },
  },
});
