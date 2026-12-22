export const perPhotoMs = (count: number) => Math.min(1300, Math.floor(12000 / Math.max(1, count)));

/** 제한 시간까지 끝난 것만 원래 순서대로 돌려준다 */
export function settleWithin<T>(tasks: Promise<T | null>[], ms: number): Promise<T[]> {
  const results: (T | null)[] = tasks.map(() => null);
  const all = Promise.all(tasks.map((task, i) => task.then((v) => void (results[i] = v), () => {})));
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise((resolve) => (timer = setTimeout(resolve, ms)));
  return Promise.race([all, deadline]).then(() => {
    clearTimeout(timer);
    return results.filter((v): v is Awaited<T> => v !== null) as T[];
  });
}
