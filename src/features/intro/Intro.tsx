import { useEffect, useState } from 'react';
import { parentService } from '../../data';
import { perPhotoMs, settleWithin } from '../../domain/intro';
import { Icon } from '../../ui/components';
import { ChurchMark } from '../brand/ChurchMark';

const LOAD_LIMIT_MS = 5000;
const FALLBACK_MS = 2200;

const preload = (url: string) =>
  new Promise<string | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(url);
    image.onerror = () => resolve(null);
    image.src = url;
  });

/** 제한 시간 안에 준비된 사진만 보여준다 */
async function loadPhotos() {
  const started = Date.now();
  const [urls = []] = await settleWithin([parentService.loadIntro()], LOAD_LIMIT_MS);
  return settleWithin(urls.map(preload), Math.max(500, LOAD_LIMIT_MS - (Date.now() - started)));
}

export function Intro({ onDone }: { onDone: () => void }) {
  const [photos, setPhotos] = useState<string[]>();
  const [index, setIndex] = useState(0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 사진이 늦거나 실패해도 인트로에서 멈추지 않는다
  useEffect(() => {
    let active = true;
    const finish = (list: string[]) => active && setPhotos(list);
    loadPhotos().then(finish, () => finish([]));
    return () => void (active = false);
  }, []);

  useEffect(() => {
    if (!photos) return;
    const still = reduced || photos.length === 0;
    const last = still || index >= photos.length - 1;
    const timer = setTimeout(last ? onDone : () => setIndex(index + 1), still ? FALLBACK_MS : perPhotoMs(photos.length));
    return () => clearTimeout(timer);
  }, [photos, index, reduced, onDone]);

  return (
    <div className="intro" onClick={onDone}>
      <button className="skip">건너뛰기</button>
      <div className="intro-center">
        <div className="paper">
          {photos?.length ? (
            photos.map((url, i) => <img key={url} src={url} alt="" className={i === index ? 'on' : ''} />)
          ) : (
            <div className="fallback">
              <span className="badge-circle">
                <Icon name="note" size={56} />
              </span>
            </div>
          )}
        </div>
        <h1>유치부 찬양반</h1>
      </div>
      <ChurchMark />
    </div>
  );
}
