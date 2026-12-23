import { BrandStage } from '../brand/BrandStage';
import { Decor } from '../brand/Decor';
import { Emblem } from '../brand/Emblem';
import { Slideshow } from '../intro/Slideshow';
import { useIntroPhotos } from '../intro/useIntroPhotos';
import { useSlides } from '../intro/useSlides';
import { CodeSheet, type SheetProps } from './CodeSheet';
import { useKeyboardInset } from './useKeyboardInset';
import { useSheetOpen } from './useSheetOpen';

/**
 * 로그인 전 화면: 공개 인트로 사진(없으면 브랜드 화면) 위에 코드 시트가 겹쳐 올라온다.
 * 배경은 처음부터 위쪽에 자리 잡고 움직이지 않는다. 키보드 높이는 시트에만 반영한다.
 */
export function Gate(props: SheetProps) {
  const inset = useKeyboardInset();
  const { photos, loading } = useIntroPhotos();
  const { index } = useSlides(photos.length, loading);
  const { isOpen, open } = useSheetOpen(photos.length > 0, loading);
  return (
    <main className={isOpen ? 'gate open' : 'gate'}>
      <div className="stage" onClick={open}>
        {photos.length ? <Slideshow photos={photos} index={index} /> : <BrandStage />}
      </div>
      {photos.length > 0 && (
        <>
          <Decor />
          <div className="emblem-under">
            <Emblem size={112} flag />
          </div>
        </>
      )}
      <div className="sheet-slot" style={{ bottom: inset, maxHeight: `calc(100% - ${inset}px - 8px)` }} onFocus={open}>
        <CodeSheet {...props} open={isOpen} />
      </div>
    </main>
  );
}
