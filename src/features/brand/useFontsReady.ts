import { useEffect, useState } from 'react';

const GIVE_UP_MS = 1500; // 글꼴이 늦어도 화면은 보여준다

/** 글꼴이 준비된 뒤에 등장 애니메이션을 시작해, 도중에 글자 모양이 바뀌지 않게 한다 */
export function useFontsReady(font: string, text: string) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    const done = () => active && setReady(true);
    const timer = setTimeout(done, GIVE_UP_MS);
    document.fonts.load(font, text).then(done, done);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [font, text]);
  return ready;
}
