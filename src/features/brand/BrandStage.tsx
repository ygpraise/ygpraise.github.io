import { Decor } from './Decor';
import { Emblem } from './Emblem';
import { Titles } from './Titles';

/** 사진이 없을 때 보여주는 브랜드 화면 */
export const BrandStage = () => (
  <>
    <Decor />
    <div className="lockup">
      <Emblem size={132} flag />
      <Titles />
    </div>
  </>
);
