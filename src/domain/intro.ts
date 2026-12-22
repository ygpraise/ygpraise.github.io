export const INTRO_PHOTO_MS = 3500;

/** 다음 장이 준비됐으면 넘기고, 아직 내려받는 중이면 기다리고, 다 보여줬으면 끝낸다 */
export const introStep = (index: number, ready: number, loading: boolean) =>
  index < ready - 1 ? 'advance' : loading ? 'wait' : 'finish';
