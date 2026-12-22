import { useRef, useState } from 'react';
import { parentService } from '../../data';

const RETRY_GAP_MS = 60_000; // 새 주소도 실패하면 반복하지 않는다

/** 서명 URL이 만료돼 불러오지 못하면 새 주소로 바꾼다 */
export function useResigned(url?: string, path?: string | null) {
  const [fresh, setFresh] = useState<{ from?: string; url: string }>();
  const tried = useRef(-RETRY_GAP_MS);
  const onError = () => {
    if (!path || Date.now() - tried.current < RETRY_GAP_MS) return;
    tried.current = Date.now();
    parentService.refreshUrl(path).then(
      (next) => next && setFresh({ from: url, url: next }),
      () => {}, // 오프라인이면 그대로 두고 다음 오류 때 다시 시도
    );
  };
  return { src: fresh && fresh.from === url ? fresh.url : url, onError };
}
