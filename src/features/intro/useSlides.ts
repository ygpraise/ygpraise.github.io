import { useEffect, useState } from 'react';
import { INTRO_PHOTO_MS, introStep } from '../../domain/intro';

/** 사진을 차례로 넘긴다. 마지막 장에서 멈추고 finished가 된다. */
export function useSlides(count: number, loading: boolean) {
  const [index, setIndex] = useState(0);
  const step = introStep(index, count, loading);
  useEffect(() => {
    if (step !== 'advance') return;
    const timer = setTimeout(() => setIndex(index + 1), INTRO_PHOTO_MS);
    return () => clearTimeout(timer);
  }, [step, index]);
  return { index, step };
}
