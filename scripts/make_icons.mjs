// PWA·앱 아이콘을 화면의 상징(Emblem.tsx, brand.css)과 같은 그림으로 만든다. 사용법: node scripts/make_icons.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const shapes = read('src/features/brand/Emblem.tsx')
  .match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1]
  .replace(/\{flag && \(|\)\}/g, '')
  .replaceAll('className=', 'class=');
const styles = read('src/styles/brand.css')
  .split('\n')
  .filter((line) => line.startsWith('.emblem .'))
  .join('');

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [180, 192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  // 상징은 마스크 아이콘의 안전 영역(가운데 80% 원) 안에 둔다
  await page.setContent(`<style>body{margin:0;width:100vw;height:100vh;display:grid;place-items:center;background:#fff6ea}
svg{width:68%;height:68%;overflow:visible}${styles}</style><svg class="emblem" viewBox="0 0 128 128">${shapes}</svg>`);
  await page.screenshot({ path: fileURLToPath(new URL(`public/icons/icon-${size}.png`, root)) });
}
await browser.close();
