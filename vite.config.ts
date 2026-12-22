import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { localIntro } from './dev/localIntroPlugin';

export default defineConfig({
  base: './', // GitHub Pages의 /저장소이름/ 경로에서도 동작
  plugins: [react(), localIntro()],
  // 개발 서버가 private/ 원본 경로를 직접 내주지 않게 한다
  server: { fs: { deny: ['.env', '.env.*', '**/private/**', '**/.git/**'] } },
});
