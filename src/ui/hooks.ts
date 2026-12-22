import { useCallback, useEffect, useRef, useState } from 'react';
import { toMessage } from '../domain/errors';

/** 처리 중에는 같은 작업을 다시 실행하지 않는다(중복 제출 방지) */
export function useBusy() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async (task: () => Promise<unknown>) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await task();
      return true;
    } catch (e) {
      setError(toMessage(e));
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, error, run, setError };
}

/** 마지막 요청의 결과만 반영한다. 다시 불러오기에 실패해도 기존 데이터는 유지한다. */
export function useLoad<T>(load: () => Promise<T>) {
  const latest = useRef(0);
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    const id = ++latest.current;
    setError('');
    try {
      const next = await load();
      if (id === latest.current) setData(() => next);
    } catch (e) {
      if (id === latest.current) setError(toMessage(e));
    }
  }, [load]);
  useEffect(() => void reload(), [reload]);
  return { data, error, reload };
}
