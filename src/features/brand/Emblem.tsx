/** 하트 모양 방패: 하나님의 사랑을 받는 작은 용사들 */
export const Emblem = ({ size = 64, flag = false }: { size?: number; flag?: boolean }) => (
  <svg className="emblem" width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
    {flag && (
      <g className="flag">
        <path className="pole" d="M96 62V10" />
        <path className="pennant" d="M96 12c9-5 16 5 28 1l-7 11 7 11c-12 4-19-6-28-1z" />
      </g>
    )}
    <path className="rim" d="M64 34C55 14 13 13 12 50c-1 32 29 54 52 68 23-14 53-36 52-68-1-37-43-36-52-16z" />
    <path className="heart" d="M64 46c-7-13-39-13-39 8 0 22 21 39 39 51 18-12 39-29 39-51 0-21-32-21-39-8z" />
    <path className="cross" d="M64 56v30M53 66h22" />
  </svg>
);
