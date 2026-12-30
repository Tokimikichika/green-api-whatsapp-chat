import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/green-api-whatsapp-chat/' : '/',
  server: {
    port: 5175,
    host: true,
  },
}));
