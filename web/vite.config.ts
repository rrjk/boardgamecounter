import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths, so the build works in any folder
  build: {
    rolldownOptions: {
      input: ['game.html', 'stats.html'],
    },
  },
  server: {
    open: '/game.html',
    proxy: { '/api': 'http://localhost:8000' }, // local PHP server
  },
});
