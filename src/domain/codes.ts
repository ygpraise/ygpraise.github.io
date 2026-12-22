const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0];
const LIMIT = 4_294_000_000; // 1e6의 배수: modulo 편향 제거

export function generateCode(random: () => number = secureRandom): string {
  let n = random();
  while (n >= LIMIT) n = random();
  return String(n % 1_000_000).padStart(6, '0');
}
export const normalizeCode = (input: string) => input.normalize('NFKC').replace(/\D/g, '').slice(0, 6);
export const isCode = (code: string) => /^\d{6}$/.test(code);
export const shareText = (label: string, code: string, url: string) =>
  `[유치부 찬양반] ${label} 가정 코드\n코드: ${code}\n접속: ${url}\n다른 가정에는 공유하지 말아 주세요.`;
