export const INTRO_PHOTO_MS = 2000;
const BRAND_MS = 1700; // 제목과 태그라인이 다 나올 때까지
const PATIENCE_MS = 4000;

/** 다음 장이 준비됐으면 넘기고, 아직 내려받는 중이면 기다리고, 다 보여줬으면 끝낸다 */
export const introStep = (index: number, ready: number, loading: boolean) =>
  index < ready - 1 ? 'advance' : loading ? 'wait' : 'finish';

/** 로그인 전 화면에서 코드 시트가 올라오기까지의 시간 */
export const sheetDelayMs = (hasPhoto: boolean, loading: boolean) =>
  hasPhoto ? INTRO_PHOTO_MS : loading ? PATIENCE_MS : BRAND_MS;
