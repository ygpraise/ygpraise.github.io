const NETWORK = /failed to fetch|networkerror|load failed|network request failed|timeout|timed out|aborterror|gateway|upstream/i;

const RULES: [RegExp, string][] = [
  [NETWORK, '인터넷 연결을 확인하고 다시 시도해 주세요.'],
  [/invalid login credentials/i, '선생님 코드가 맞지 않아요.'],
  [/429|rate limit|too many requests/i, '여러 번 시도해서 잠시 막혔어요. 잠시 뒤에 다시 시도해 주세요.'],
  [/row-level security|permission denied|unauthorized|jwt/i, '권한이 없어요. 다시 로그인해 주세요.'],
  [/payload too large|maximum allowed size|413/i, '파일이 50MB를 넘어요.'],
  [/anonymous sign-ins are disabled/i, '서버 설정이 필요해요. 선생님께 알려 주세요. (익명 로그인 꺼짐)'],
];

/** 요청이 서버에 반영됐는지 알 수 없는 실패 */
export function isUncertain(error: unknown) {
  const e = (error ?? {}) as { name?: string; message?: string };
  return NETWORK.test(`${e.name ?? ''} ${e.message ?? ''}`);
}

export function toMessage(error: unknown): string {
  const e = (error ?? {}) as { name?: string; message?: string; status?: number; statusCode?: string };
  const text = `${e.name ?? ''} ${e.status ?? e.statusCode ?? ''} ${e.message ?? ''}`;
  const rule = RULES.find(([pattern]) => pattern.test(text));
  if (rule) return rule[1];
  // 앱에서 직접 만든 한국어 메시지는 그대로 보여준다
  return /[가-힣]/.test(e.message ?? '') ? e.message! : '문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
}
