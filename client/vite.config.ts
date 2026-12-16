import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // Pages and dialogs are split where they are imported. Groups keep libraries, which rarely
              // change, cacheable on their own, and collect what would otherwise be some thirty tiny files.
              { name: 'vendor', priority: 2, test: /node_modules[\\/](react|react-dom|scheduler|@tanstack)[\\/]|i18next/ },
              { name: 'forms', priority: 1, test: /node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/ },
              { name: 'shared', test: /[\\/]src[\\/]/, minShareCount: 3 },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': `http://127.0.0.1:${env.PORT || 4000}` },
    },
  };
});
