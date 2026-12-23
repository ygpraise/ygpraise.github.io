import { Titles } from '../brand/Titles';

/** 잘리지 않게 전체를 보여주고 빈 곳은 흐린 배경으로 채운다. 아래에 제목. */
export const Slideshow = ({ photos, index }: { photos: string[]; index: number }) => (
  <div className="slideshow">
    <div className="paper">
      {photos.map(
        (url, i) =>
          // 앞뒤 장만 그려 메모리를 아낀다
          Math.abs(i - index) <= 1 && (
            <div key={url} className={i === index ? 'slide on' : 'slide'}>
              <img className="backdrop" src={url} alt="" />
              <img className="photo" src={url} alt="" />
            </div>
          ),
      )}
    </div>
    <Titles />
  </div>
);
