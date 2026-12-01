import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Where the FastAPI backend actually listens. Kept configurable so the
  // backend can be moved without exposing its URL to the browser.
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8000';

  const proxy = {
    // Every frontend request to `/api/*` is forwarded to the backend, so the
    // browser only ever talks to the Vite dev server (single user-facing URL).
    '/api': {
      target: apiProxyTarget,
      changeOrigin: true,
    },
  };

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { proxy },
    preview: { proxy },
  };
});
