import { useCallback, useEffect, useState } from 'react';
import { sheetDelayMs } from '../../domain/intro';

/** 인트로를 잠깐 보여준 뒤 시트를 올린다. open()으로 바로 올릴 수도 있다. */
export function useSheetOpen(hasPhoto: boolean, loading: boolean) {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), sheetDelayMs(hasPhoto, loading));
    return () => clearTimeout(timer);
  }, [hasPhoto, loading]);
  const open = useCallback(() => setOpen(true), []);
  return { isOpen, open };
}
