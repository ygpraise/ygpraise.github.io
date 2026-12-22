// 선생님(관리자) 코드 만들기: npm run admin-code (Node 22.6 이상)
import { ADMIN_CODE_LENGTH, formatCode, generateCode } from '../src/domain/codes.ts';

const code = generateCode(undefined, ADMIN_CODE_LENGTH);
console.log(`
Supabase의 Password 칸에 넣을 값 (하이픈 없이 그대로 복사):
  ${code}

선생님께 알려줄 모양 (앱에는 하이픈·소문자로 넣어도 됩니다):
  ${formatCode(code)}
`);
