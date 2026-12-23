import { addDays, today, toSunday } from '../../domain/dates';
import { primaryKey, type Backend, type Row, type Table } from '../backend';
import { wavBlob } from './tone';

export const DEMO_CODE = 'PRAY2345';
export const DEMO_ADMIN_CODE = 'PRAYTEACHER2';

export type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export interface BlobStore {
  get(path: string): Promise<Blob | undefined>;
  put(path: string, blob: Blob): Promise<void>;
  delete(path: string): Promise<void>;
  keys(): Promise<string[]>;
}
export interface Stores {
  local: KV;
  session: KV;
  blobs: BlobStore;
}

export function memoryKV(): KV {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}
export function memoryStores(): Stores {
  const map = new Map<string, Blob>();
  return {
    local: memoryKV(),
    session: memoryKV(),
    blobs: {
      get: async (p) => map.get(p),
      put: async (p, b) => void map.set(p, b),
      delete: async (p) => void map.delete(p),
      keys: async () => [...map.keys()],
    },
  };
}

const DB = 'demo:db:v2'; // 저장 형식이나 코드 규칙이 바뀌면 올린다
const PARENT = 'demo:parent';
const ADMIN = 'demo:admin';
const FAILS = 'demo:fails';
const ADMIN_FAILS = 'demo:admin-fails';
const UPLOADED = 'demo:uploaded';

type Db = Record<Table, Row[]>;

function sampleDb(day: string): Db {
  const now = new Date().toISOString();
  const db: Db = {
    families: [{ id: 'f1', code: DEMO_CODE, label: '샘플 가정', revoked: false, created_at: now }],
    weeks: [],
    songs: [],
    photos: [],
    notices: [],
    intro_photos: [],
    intro_public: [],
    chants: [],
    notice_photos: [],
  };
  const notices = [
    ['주일 부모 모임 안내', '예배 후 교육관에서 20분간 모임이 있습니다.'],
    ['성탄 발표회 준비', '아이들 의상 준비물을 확인해 주세요.'],
    ['겨울 방학 일정', '방학 중 예배 시간은 동일합니다.'],
  ];
  for (let i = 0; i < 8; i++) {
    const sunday = addDays(toSunday(day), -7 * i);
    const created_at = new Date(`${addDays(sunday, -2)}T12:00:00`).toISOString();
    db.weeks.push({ sunday, title: `샘플 말씀 제목 ${8 - i}`, youtube_id: null, video_path: null, created_at });
    for (let k = 1; k <= 3; k++)
      db.songs.push({ id: `s${i}-${k}`, sunday, title: `샘플 찬양 ${k}`, position: k, path: `sample/${i * 10 + k}`, duration: 12, created_at });
  }
  notices.forEach(([title, body], i) => {
    const noticeDay = addDays(day, -7 * i - 1);
    db.notices.push({ id: `n${i}`, day: noticeDay, title, body, created_at: new Date(`${noticeDay}T12:00:00`).toISOString() });
  });
  return db;
}

/** 브라우저 안에만 저장하는 체험용 백엔드. 보안 기능이 아니다. */
export function createDemoBackend(stores: Stores, localIntro?: () => Promise<string[]>): Backend {
  const { local, session, blobs } = stores;
  const read = (): Db => {
    const saved = local.getItem(DB);
    if (saved) return { intro_public: [], chants: [], notice_photos: [], ...JSON.parse(saved) }; // 이 표가 없던 때 저장한 데이터도 그대로 쓴다
    const db = sampleDb(today());
    local.setItem(DB, JSON.stringify(db));
    return db;
  };
  const isAdmin = () => (session.getItem(ADMIN) ?? local.getItem(ADMIN)) === '1';
  /** 15분에 5번까지만 틀릴 수 있다. record()는 실패를 기록한다. */
  const attempts = (key: string) => {
    const since = Date.now() - 15 * 60_000;
    const fails: number[] = JSON.parse(local.getItem(key) ?? '[]').filter((t: number) => t > since);
    return { locked: fails.length >= 5, record: () => local.setItem(key, JSON.stringify([...fails, Date.now()])) };
  };
  /** 선택에 따라 이 기기(local) 또는 이번 방문(session)에만 로그인 상태를 둔다 */
  const forget = (key: string) => {
    local.removeItem(key);
    session.removeItem(key);
  };
  const keep = (key: string, value: string, remember: boolean) => {
    forget(key);
    (remember ? local : session).setItem(key, value);
  };
  const write = (change: (db: Db) => void) => {
    if (!isAdmin()) throw Object.assign(new Error('관리자 권한이 없어요.'), { code: '42501' });
    const db = read();
    change(db);
    local.setItem(DB, JSON.stringify(db));
  };
  const activeFamily = (id: string | null) => read().families.find((f) => f.id === id && !f.revoked);
  const cache = new Map<string, string>();
  const uploadedAt = (): Record<string, string> => JSON.parse(local.getItem(UPLOADED) ?? '{}');

  return {
    mode: 'demo',
    localIntro,
    parent: {
      async restore() {
        return !!activeFamily(session.getItem(PARENT) ?? local.getItem(PARENT));
      },
      async signIn(code, remember) {
        const tries = attempts(FAILS);
        if (tries.locked) return 'rate_limited';
        const family = read().families.find((f) => f.code === code && !f.revoked);
        if (!family) {
          tries.record();
          return 'invalid';
        }
        keep(PARENT, family.id as string, remember);
        return 'ok';
      },
      async signOut() {
        forget(PARENT);
      },
    },
    admin: {
      async restore() {
        return isAdmin();
      },
      async signIn(code, remember) {
        const tries = attempts(ADMIN_FAILS);
        if (tries.locked) throw new Error('여러 번 틀려서 잠시 잠겼어요. 15분 뒤에 다시 시도해 주세요.');
        if (code !== DEMO_ADMIN_CODE) {
          tries.record();
          throw new Error('선생님 코드가 맞지 않아요.');
        }
        keep(ADMIN, '1', remember);
      },
      async signOut() {
        forget(ADMIN);
      },
    },
    async select<T>(_role: unknown, table: Table) {
      return read()[table] as T[];
    },
    async insert(table, row) {
      write((db) => {
        if (table === 'families' && db.families.some((f) => f.code === (row as Row).code))
          throw Object.assign(new Error('duplicate code'), { code: '23505' });
        for (const r of [row].flat()) db[table].push({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...r });
      });
    },
    async upsert(table, row) {
      write((db) => {
        const key = primaryKey(table);
        const found = db[table].find((r) => r[key] === row[key]);
        if (found) Object.assign(found, row);
        else db[table].push({ created_at: new Date().toISOString(), ...row });
      });
    },
    async update(table, id, patch) {
      write((db) => {
        const found = db[table].find((r) => r[primaryKey(table)] === id);
        if (!found) throw new Error('이미 삭제된 항목이에요.');
        Object.assign(found, patch);
      });
    },
    async delete(table, id) {
      write((db) => {
        db[table] = db[table].filter((r) => r[primaryKey(table)] !== id);
      });
    },
    async putFile(path, file, onProgress) {
      write(() => {});
      await blobs.put(path, file);
      local.setItem(UPLOADED, JSON.stringify({ ...uploadedAt(), [path]: new Date().toISOString() }));
      onProgress?.(1);
    },
    async removeFiles(paths) {
      write(() => {});
      for (const path of paths) {
        await blobs.delete(path);
        cache.delete(path);
      }
    },
    async listFiles() {
      write(() => {});
      const times = uploadedAt();
      return Promise.all(
        (await blobs.keys()).map(async (path) => ({ path, size: (await blobs.get(path))?.size ?? 0, created_at: times[path] ?? '' })),
      );
    },
    async urls(_role, paths) {
      const result: Record<string, string> = {};
      for (const path of paths) {
        let url = cache.get(path);
        if (!url) {
          const blob = path.startsWith('sample/') ? wavBlob(Number(path.slice(7))) : await blobs.get(path);
          if (!blob) continue;
          cache.set(path, (url = URL.createObjectURL(blob)));
        }
        result[path] = url;
      }
      return result;
    },
  };
}
