import type { Plugin } from 'vite';

export function contentSecurityPolicy(supabaseUrl: string) {
  const backend = supabaseUrl ? ` ${new URL(supabaseUrl).origin}` : '';
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    `img-src 'self' data: blob:${backend}`,
    `media-src 'self' blob:${backend}`,
    `connect-src 'self' blob:${backend}`,
    'frame-src https://www.youtube-nocookie.com',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');
}

/** 빌드 결과에만 CSP를 넣는다(개발 서버는 인라인 스크립트를 사용한다) */
export const csp = (supabaseUrl: string): Plugin => ({
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy(supabaseUrl) }, injectTo: 'head-prepend' },
  ],
});
