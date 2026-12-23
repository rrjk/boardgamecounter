import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths, so the build works in any folder
  build: {
    rolldownOptions: {
      input: ['game.html'], // add stats.html and admin.html here later
    },
  },
  server: {
    open: '/game.html',
    proxy: { '/api': 'http://localhost:8000' }, // local PHP server
  },
});
