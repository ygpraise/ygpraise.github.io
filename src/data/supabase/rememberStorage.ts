import type { KV } from '../demo/backend';

const FLAG = 'praise:remember';

/** "이 기기에서 계속 로그인" 선택에 따라 localStorage 또는 sessionStorage에 세션을 둔다 */
export function rememberStorage(local: KV, session: KV) {
  const keys = new Set<string>();
  const target = () => (local.getItem(FLAG) === '0' ? session : local);
  const other = () => (target() === local ? session : local);
  const getItem = (key: string) => {
    keys.add(key);
    return target().getItem(key);
  };
  const setItem = (key: string, value: string) => {
    keys.add(key);
    other().removeItem(key);
    target().setItem(key, value);
  };
  return {
    getItem,
    setItem,
    removeItem(key: string) {
      local.removeItem(key);
      session.removeItem(key);
    },
    remember(keep: boolean) {
      const current = [...keys].map((k) => [k, getItem(k)] as const);
      local.setItem(FLAG, keep ? '1' : '0');
      for (const [key, value] of current) if (value !== null) setItem(key, value);
    },
  };
}
