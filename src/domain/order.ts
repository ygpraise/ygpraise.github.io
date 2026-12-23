/** from 항목을 to 자리로 옮길 때 순번(1부터)이 바뀌는 항목만 돌려준다 */
export function reorder<T extends { id: string; position: number }>(items: T[], from: number, to: number) {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next.flatMap((item, i) => (item.position === i + 1 ? [] : [{ id: item.id, position: i + 1 }]));
}
