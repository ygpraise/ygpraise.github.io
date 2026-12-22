// 헷갈리는 0/O, 1/I/L은 뺀다 (31^8 ≈ 8,500억 가지)
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;
const LIMIT = Math.floor(2 ** 32 / ALPHABET.length) * ALPHABET.length; // modulo 편향 제거

const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0];

export function generateCode(random: () => number = secureRandom): string {
  let code = '';
  while (code.length < CODE_LENGTH) {
    const n = random();
    if (n < LIMIT) code += ALPHABET[n % ALPHABET.length];
  }
  return code;
}
export const normalizeCode = (input: string) =>
  [...input.normalize('NFKC').toUpperCase()]
    .filter((c) => ALPHABET.includes(c))
    .join('')
    .slice(0, CODE_LENGTH);
export const isCode = (code: string) => code.length === CODE_LENGTH && normalizeCode(code) === code;
export const formatCode = (code: string) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);
export const shareText = (label: string, code: string, url: string) =>
  `[유치부 찬양반] ${label} 가정 코드\n코드: ${formatCode(code)}\n접속: ${url}\n다른 가정에는 공유하지 말아 주세요.`;
