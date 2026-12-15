import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import tailwindcss from '@tailwindcss/vite';

// Keep the local Google OAuth origin in sync with API and Socket.IO CORS.
const localServer = { host: 'localhost', port: 5173, strictPort: true };
const localOrigin = `http://${localServer.host}:${localServer.port}`;

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tsconfigPaths(),
    tailwindcss(),
    {
      name: 'mindsnap-local-origin',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const host = req.headers.host;
          if (req.method === 'GET' && req.headers.accept?.includes('text/html') &&
              host && /^(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(host) &&
              `http://${host}` !== localOrigin && req.url?.startsWith('/')) {
            res.writeHead(302, { Location: localOrigin + req.url });
            res.end();
            return;
          }
          next();
        });
      },
    },
  ],
  define: {
    'process.env.NODE_ENV': JSON.stringify(mode),
  },
  server: localServer,
  preview: localServer,
  build: {
    rollupOptions: {
      external: [],
    },
  },
}));
