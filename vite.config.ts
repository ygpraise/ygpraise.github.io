import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { csp } from './dev/cspPlugin';
import { localIntro } from './dev/localIntroPlugin';

export default defineConfig(({ mode }) => ({
  base: './', // GitHub Pages의 /저장소이름/ 경로에서도 동작
  // CSP의 font-src 'self'에 걸리지 않게 글꼴은 data: 주소로 바꾸지 않는다
  build: { assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? false : undefined) },
  plugins: [react(), localIntro(), csp(loadEnv(mode, process.cwd()).VITE_SUPABASE_URL ?? '')],
  // 개발 서버가 private/ 원본 경로를 직접 내주지 않게 한다
  server: { fs: { deny: ['.env', '.env.*', '**/private/**', '**/.git/**'] } },
}));
