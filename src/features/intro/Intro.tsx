import { useEffect } from 'react';
import { INTRO_PHOTO_MS } from '../../domain/intro';
import { BrandStage } from '../brand/BrandStage';
import { ChurchMark } from '../brand/ChurchMark';
import { Slideshow } from './Slideshow';
import { useIntroPhotos } from './useIntroPhotos';
import { useSlides } from './useSlides';

const STALL_MS = 5000; // 사진이 이만큼 더 오지 않으면 넘어간다
const FALLBACK_MS = 2200;

/** 로그인이 유지된 가정이 앱을 열 때: 한 번 보여주고 메인으로 */
export function Intro({ onDone }: { onDone: () => void }) {
  const { photos, loading } = useIntroPhotos();
  const { index, step } = useSlides(photos.length, loading);
  const empty = photos.length === 0;

  useEffect(() => {
    if (!empty && step === 'advance') return;
    const ms = empty ? (loading ? STALL_MS : FALLBACK_MS) : step === 'wait' ? INTRO_PHOTO_MS + STALL_MS : INTRO_PHOTO_MS;
    const timer = setTimeout(onDone, ms);
    return () => clearTimeout(timer);
  }, [empty, loading, step, onDone]);

  return (
    <div className="intro" onClick={onDone}>
      <button className="skip">건너뛰기</button>
      <div className="stage">{empty ? <BrandStage /> : <Slideshow photos={photos} index={index} />}</div>
      <ChurchMark />
    </div>
  );
}
