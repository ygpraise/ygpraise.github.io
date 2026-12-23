import { useEffect, useState } from 'react';
import { keyboardInset } from '../../domain/viewport';

/** iOS는 키보드가 떠도 레이아웃 높이가 그대로라서 직접 재서 시트를 올린다 */
export function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const visual = window.visualViewport;
    if (!visual) return;
    const update = () => setInset(keyboardInset(window.innerHeight, visual));
    visual.addEventListener('resize', update);
    visual.addEventListener('scroll', update);
    return () => {
      visual.removeEventListener('resize', update);
      visual.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}
