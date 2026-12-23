import { ADMIN_CODE_LENGTH, CODE_LENGTH, codeKind, type CodeKind } from '../../domain/codes';

interface Services {
  parent: { signIn: (code: string, remember: boolean) => Promise<'ok' | 'invalid' | 'rate_limited'> };
  admin: { signIn: (code: string, remember: boolean) => Promise<unknown> };
}

const FAMILY_ERRORS = {
  invalid: '코드가 맞지 않아요. 다시 확인해 주세요.',
  rate_limited: '여러 번 틀려서 잠시 잠겼어요. 15분 뒤에 다시 시도해 주세요.',
};

/** 코드 길이에 맞는 로그인 하나만 시도한다. 실패하면 보여줄 메시지를 던진다. */
export async function signInByCode({ parent, admin }: Services, code: string, remember: boolean): Promise<CodeKind> {
  const kind = codeKind(code);
  if (!kind) throw new Error(`코드는 ${CODE_LENGTH}자리(가정) 또는 ${ADMIN_CODE_LENGTH}자리(선생님)예요.`);
  if (kind === 'teacher') await admin.signIn(code, remember);
  else {
    const result = await parent.signIn(code, remember);
    if (result !== 'ok') throw new Error(FAMILY_ERRORS[result]);
  }
  return kind;
}
