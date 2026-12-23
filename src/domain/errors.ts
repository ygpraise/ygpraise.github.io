const NETWORK = /failed to fetch|networkerror|load failed|network request failed|timeout|timed out|aborterror|gateway|upstream/i;

const OUTDATED = /could not find the table|relation "[^"]+" does not exist|bucket not found/i;

/** 새 schema.sql을 아직 실행하지 않아 테이블이 없는 경우 */
export const isMissingTable = (error: unknown) => ['PGRST205', '42P01'].includes(String((error as { code?: unknown })?.code));

const RULES: [RegExp, string][] = [
  [OUTDATED, '서버 설정이 최신이 아니에요. Supabase에서 supabase/schema.sql을 다시 실행해 주세요.'],
  [NETWORK, '인터넷 연결을 확인하고 다시 시도해 주세요.'],
  [/invalid login credentials/i, '선생님 코드가 맞지 않아요.'],
  [/429|rate limit|too many requests/i, '여러 번 시도해서 잠시 막혔어요. 잠시 뒤에 다시 시도해 주세요.'],
  [/row-level security|permission denied|unauthorized|jwt/i, '권한이 없어요. 다시 로그인해 주세요.'],
  [/payload too large|maximum allowed size|413/i, '파일이 50MB를 넘어요.'],
  [/anonymous sign-ins are disabled/i, '서버 설정이 필요해요. 선생님께 알려 주세요. (익명 로그인 꺼짐)'],
];

// Postgres SQLSTATE(데이터 22, 제약 23, 권한·문법 42, raise P0)와 PostgREST 코드
const REJECTED = /^(22|23|42|P0)[0-9A-Z]{3}$|^PGRST/;

/** 서버가 저장을 확실히 거부한 경우. 그 밖의 실패는 반영됐을 수도 있다고 본다. */
export function isRejected(error: unknown) {
  const e = (error ?? {}) as { name?: string; code?: unknown };
  return REJECTED.test(String(e.code ?? '')) || e.name === 'QuotaExceededError'; // 데모 저장 공간 부족
}

export function toMessage(error: unknown): string {
  const e = (error ?? {}) as { name?: string; message?: string; status?: number; statusCode?: string };
  const text = `${e.name ?? ''} ${e.status ?? e.statusCode ?? ''} ${e.message ?? ''}`;
  const rule = RULES.find(([pattern]) => pattern.test(text));
  if (rule) return rule[1];
  // 앱에서 직접 만든 한국어 메시지는 그대로 보여준다
  return /[가-힣]/.test(e.message ?? '') ? e.message! : '문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
}
