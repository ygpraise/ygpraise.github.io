import { useEffect, useState } from 'react';
import { parentService } from '../../data';

const preload = (url: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });

/** 공개 인트로 사진. 준비되는 것부터 차례로 늘어난다. */
export function useIntroPhotos() {
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const add = (url: string) => active && setPhotos((list) => (list.includes(url) ? list : [...list, url]));
    parentService
      .loadIntro()
      .then(async (urls) => {
        // 올린 순서를 지키도록 차례로 붙인다
        const loaded = urls.map(preload);
        for (const [i, url] of urls.entries()) if (await loaded[i]) add(url);
      })
      .catch(() => {}) // 인트로는 실패해도 브랜드 화면으로 이어진다
      .finally(() => active && setLoading(false));
    return () => void (active = false);
  }, []);
  return { photos, loading };
}
