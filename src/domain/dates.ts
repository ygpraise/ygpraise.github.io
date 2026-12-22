const pad = (n: number) => String(n).padStart(2, '0');

export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => ymd(new Date());
/** ISO 시각 문자열을 기기 현지 날짜로 */
export const localDay = (iso: string) => ymd(new Date(iso));

export function addDays(day: string, n: number) {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
export const toSunday = (day: string) => addDays(day, -parseDay(day).getDay());

export function weekLabel(sunday: string) {
  const d = parseDay(sunday);
  return `${d.getMonth() + 1}월 ${Math.floor((d.getDate() - 1) / 7) + 1}주차`;
}
export const monthLabel = (month: string) => `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`;
export const dayLabel = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;
export const clock = (seconds: number) =>
  Number.isFinite(seconds) && seconds > 0 ? `${Math.floor(seconds / 60)}:${pad(Math.floor(seconds % 60))}` : '0:00';
