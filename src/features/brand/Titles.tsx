import { useFontsReady } from './useFontsReady';

const TITLE = '유치부 찬양반';
const TAGLINE = '하나님의 사랑받는 작은 용사들';

export function Titles() {
  const ready = useFontsReady('1em Jua', TITLE + TAGLINE);
  return (
    <div className={ready ? 'titles ready' : 'titles'}>
      <h1>{TITLE}</h1>
      <p className="tagline">{TAGLINE}</p>
    </div>
  );
}
