// 배포 전 환경 변수 점검: 비밀 키 차단, 실수로 데모 모드가 배포되는 것 방지
import { fileURLToPath } from 'node:url';

function role(key) {
  try {
    return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role;
  } catch {
    return undefined;
  }
}

export function envProblem({ VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, ALLOW_DEMO }) {
  if (key && (key.startsWith('sb_secret_') || role(key) === 'service_role'))
    return '비밀 키(service_role / sb_secret_)가 설정돼 있어요. anon 또는 publishable 키만 넣고, 노출된 비밀 키는 폐기하세요.';
  if ((!url || !key) && ALLOW_DEMO !== 'true')
    return 'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 변수가 없어요. 데모 모드로 배포하려면 저장소 변수 ALLOW_DEMO=true 를 넣으세요.';
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problem = envProblem(process.env);
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
}
