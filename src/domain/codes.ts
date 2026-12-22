// 헷갈리는 0/O, 1/I/L은 뺀다 (31^8 ≈ 8,500억 가지)
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8; // 가정 코드
export const ADMIN_CODE_LENGTH = 12; // 선생님 코드
const LIMIT = Math.floor(2 ** 32 / ALPHABET.length) * ALPHABET.length; // modulo 편향 제거

const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0];

export function generateCode(random: () => number = secureRandom, length = CODE_LENGTH): string {
  let code = '';
  while (code.length < length) {
    const n = random();
    if (n < LIMIT) code += ALPHABET[n % ALPHABET.length];
  }
  return code;
}
/** 대문자로 바꾸고 하이픈·공백 등 코드에 없는 문자는 버린다 */
export const normalizeCode = (input: string, length = CODE_LENGTH) =>
  [...input.normalize('NFKC').toUpperCase()]
    .filter((c) => ALPHABET.includes(c))
    .join('')
    .slice(0, length);
export const isCode = (code: string, length = CODE_LENGTH) => code.length === length && normalizeCode(code, length) === code;
/** 4자씩 묶어 보여준다 */
export const formatCode = (code: string) => code.match(/.{1,4}/g)?.join('-') ?? '';
export const shareText = (label: string, code: string, url: string) =>
  `[유치부 찬양반] ${label} 가정 코드\n코드: ${formatCode(code)}\n접속: ${url}\n다른 가정에는 공유하지 말아 주세요.`;
