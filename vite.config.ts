import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { csp } from './dev/cspPlugin';
import { localIntro } from './dev/localIntroPlugin';

export default defineConfig(({ mode }) => ({
  base: './', // GitHub Pages의 /저장소이름/ 경로에서도 동작
  plugins: [react(), localIntro(), csp(loadEnv(mode, process.cwd()).VITE_SUPABASE_URL ?? '')],
  // 개발 서버가 private/ 원본 경로를 직접 내주지 않게 한다
  server: { fs: { deny: ['.env', '.env.*', '**/private/**', '**/.git/**'] } },
}));
