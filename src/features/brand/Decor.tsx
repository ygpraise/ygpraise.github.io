import { Icon } from '../../ui/icons';

const STAR = 'M12 2.500l2.700 5.800 6.300.800-4.600 4.400 1.200 6.300-5.600-3.100-5.600 3.100 1.200-6.300L3 9.100l6.300-.800z';

const Star = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d={STAR} />
  </svg>
);

/** 인트로와 모든 화면이 함께 쓰는 별·음표·하트 장식 */
export const Decor = () => (
  <div className="decor" aria-hidden="true">
    <span className="deco d1">
      <Star />
    </span>
    <span className="deco d2">
      <Icon name="note" size={28} />
    </span>
    <span className="deco d3">
      <Icon name="heart" size={22} />
    </span>
    <span className="deco d4">
      <Star />
    </span>
    <span className="deco d5">
      <Icon name="note" size={20} />
    </span>
    <span className="deco d6">
      <Star />
    </span>
  </div>
);
