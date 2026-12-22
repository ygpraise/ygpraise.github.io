export function nextIndex(i: number, length: number, loop: boolean): number | null {
  if (i + 1 < length) return i + 1;
  return loop && length > 0 ? 0 : null;
}
export const prevIndex = (i: number, length: number, loop: boolean) => (i > 0 ? i - 1 : loop ? length - 1 : 0);
