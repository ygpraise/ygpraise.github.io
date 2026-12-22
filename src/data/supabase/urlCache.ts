type Sign = (paths: string[]) => Promise<Record<string, string>>;

/** 서명 URL을 만료가 가까워질 때까지 재사용한다(영상 초기화·재다운로드 방지) */
export function createUrlCache(sign: Sign, ttlMs: number, marginMs: number, now: () => number = Date.now) {
  const cache = new Map<string, { url: string; expires: number }>();
  return {
    async get(paths: string[], fresh = false) {
      const stale = paths.filter((p) => fresh || !(cache.get(p)?.expires! - now() > marginMs));
      if (stale.length) {
        const expires = now() + ttlMs;
        for (const [path, url] of Object.entries(await sign(stale))) cache.set(path, { url, expires });
      }
      return Object.fromEntries(paths.flatMap((p) => (cache.has(p) ? [[p, cache.get(p)!.url]] : [])));
    },
    forget: (paths: string[]) => paths.forEach((p) => cache.delete(p)),
    clear: () => cache.clear(),
  };
}
