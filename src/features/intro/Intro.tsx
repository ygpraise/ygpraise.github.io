import { useEffect, useState } from 'react';
import { parentService } from '../../data';
import { INTRO_PHOTO_MS, introStep } from '../../domain/intro';
import { Icon } from '../../ui/components';
import { ChurchMark } from '../brand/ChurchMark';

const STALL_MS = 5000; // 사진이 이만큼 더 오지 않으면 넘어간다
const FALLBACK_MS = 2200;

const preload = (url: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });

/** 준비되는 사진부터 차례로 늘어난다 */
function useIntroPhotos() {
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const add = (url: string) => active && setPhotos((list) => (list.includes(url) ? list : [...list, url]));
    parentService
      .loadIntro()
      .then((urls) => Promise.all(urls.map(async (url) => (await preload(url)) && add(url))))
      .catch(() => {}) // 인트로는 실패해도 메인 화면으로 넘어간다
      .finally(() => active && setLoading(false));
    return () => void (active = false);
  }, []);
  return { photos, loading };
}

export function Intro({ onDone }: { onDone: () => void }) {
  const { photos, loading } = useIntroPhotos();
  const [index, setIndex] = useState(0);
  const empty = photos.length === 0;
  const step = introStep(index, photos.length, loading);

  useEffect(() => {
    const [ms, action] = empty
      ? [loading ? STALL_MS : FALLBACK_MS, onDone]
      : step === 'advance'
        ? [INTRO_PHOTO_MS, () => setIndex(index + 1)]
        : [step === 'wait' ? INTRO_PHOTO_MS + STALL_MS : INTRO_PHOTO_MS, onDone];
    const timer = setTimeout(action, ms);
    return () => clearTimeout(timer);
  }, [empty, loading, step, index, onDone]);

  return (
    <div className="intro" onClick={onDone}>
      <button className="skip">건너뛰기</button>
      <div className="intro-center">
        <div className="paper">
          {empty ? (
            !loading && (
              <div className="fallback">
                <span className="badge-circle">
                  <Icon name="note" size={56} />
                </span>
              </div>
            )
          ) : (
            photos.map(
              (url, i) =>
                // 앞뒤 장만 그려 메모리를 아낀다. 잘리지 않게 전체를 보여주고 빈 곳은 흐린 배경으로 채운다.
                Math.abs(i - index) <= 1 && (
                  <div key={url} className={i === index ? 'slide on' : 'slide'}>
                    <img className="backdrop" src={url} alt="" />
                    <img className="photo" src={url} alt="" />
                  </div>
                ),
            )
          )}
        </div>
        <h1>유치부 찬양반</h1>
      </div>
      <ChurchMark />
    </div>
  );
}
