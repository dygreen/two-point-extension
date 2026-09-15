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
  // MapLibre 워커를 확장 패키지 안의 동일 origin 파일로 묶는다 (MV3 CSP는 blob: 워커를 막음).
  worker: {
    format: 'es',
  },
  // 사이드패널 높이에 맞게 빌드 청크 분리
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
});
