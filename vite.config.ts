import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1100 },
  // In development the API is reached through this server (/nzt-api), so a local copy of the room can sign in:
  // the API only answers pages from nzt48.uk and quest.nzt48.uk (CORS).
  server: {
    proxy: {
      '/nzt-api': {
        target: 'https://api.nzt48.uk',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nzt-api/, ''),
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
});
