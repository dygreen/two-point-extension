import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.json';

export default defineConfig({
  server: {
    port: 5173,  // HMR WebSocket URL이 undefined가 되지 않도록 포트 고정
  },
  plugins: [
    react(),
    crx({ manifest }),
  ],
  // 사이드패널 높이에 맞게 빌드 청크 분리
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
});
