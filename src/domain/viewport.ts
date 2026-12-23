/** 화면 키보드가 가린 높이. 손가락 확대 중에는 0 */
export const keyboardInset = (layoutHeight: number, visual: { height: number; offsetTop: number; scale: number }) =>
  visual.scale > 1.01 ? 0 : Math.max(0, Math.round(layoutHeight - visual.height - visual.offsetTop));
