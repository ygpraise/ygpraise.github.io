// 빌드 결과에 로고·아이콘 외의 사진/영상이 섞였는지 점검
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MEDIA = /\.(jpe?g|png|webp|gif|heic|heif|avif|mp4|mov|webm|mp3|m4a|wav)$/i;
const KNOWN = [/^assets\/church-logo-[\w-]+\.png$/, /^icons\/icon-(180|192|512)\.png$/];

export const unexpectedMedia = (files) => files.filter((f) => MEDIA.test(f) && !KNOWN.some((k) => k.test(f)));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = unexpectedMedia(readdirSync('dist', { recursive: true }).map((f) => f.replaceAll('\\', '/')));
  if (found.length) {
    console.error(`빌드에 포함되면 안 되는 파일: ${found.join(', ')}`);
    process.exit(1);
  }
}
