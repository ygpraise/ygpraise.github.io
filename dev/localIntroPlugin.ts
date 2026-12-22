import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

/** 같은 컴퓨터에서 온 요청만 허용(LAN 공개·DNS rebinding으로 사진이 새지 않게) */
export const isLocalHost = (host?: string) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? '');

/** private/intro의 사진을 개발 서버에서만 제공한다. 빌드 결과에는 포함되지 않는다. */
export function localIntro(): Plugin {
  const dir = resolve(import.meta.dirname, '../private/intro');
  return {
    name: 'local-intro',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__local_intro', (req, res) => {
        if (!isLocalHost(req.headers.host)) {
          res.statusCode = 403;
          return res.end();
        }
        const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f)).sort() : [];
        const name = decodeURIComponent((req.url ?? '/').slice(1).split('?')[0]);
        if (!name) {
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(files));
        } else if (files.includes(name)) {
          res.setHeader('content-type', 'image/jpeg');
          res.end(readFileSync(resolve(dir, name)));
        } else {
          res.statusCode = 404;
          res.end();
        }
      });
    },
  };
}
