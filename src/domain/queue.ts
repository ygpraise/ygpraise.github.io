export function nextIndex(i: number, length: number, loop: boolean): number | null {
  if (i + 1 < length) return i + 1;
  return loop && length > 0 ? 0 : null;
}
export const prevIndex = (i: number, length: number, loop: boolean) => (i > 0 ? i - 1 : loop ? length - 1 : 0);

/** start부터 delta 방향으로 주소(url)가 있는 첫 곡. 없으면 null */
export function playableIndex(queue: { url?: string }[], start: number, delta: 1 | -1, loop: boolean): number | null {
  const n = queue.length;
  for (let k = 0; k < n; k++) {
    let i = start + k * delta;
    if (loop) i = ((i % n) + n) % n;
    if (i < 0 || i >= n) break;
    if (queue[i].url) return i;
  }
  return null;
}
