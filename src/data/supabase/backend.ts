import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { primaryKey, type Backend, type Role } from '../backend';
import { isPublicFile, PUBLIC_FOLDER } from '../publicFiles';
import { rememberStorage } from './rememberStorage';
import { xhrUpload } from './upload';
import { createUrlCache } from './urlCache';

const BUCKET = 'media';
const PUBLIC_BUCKET = 'intro-public';
const bucketOf = (path: string) => (isPublicFile(path) ? PUBLIC_BUCKET : BUCKET);
const PAGE = 1000;
const FOLDERS = ['video', 'chant', 'song', 'photo', 'intro', 'notice', PUBLIC_FOLDER];
const URL_SECONDS = 3600;

const timedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(15_000) });

function check<R extends { data?: unknown; error: unknown }>({ data, error }: R) {
  if (error) throw error;
  return data as R['data'];
}
/** RLS에 막힌 수정·삭제는 오류 없이 0건이 되므로 직접 확인한다 */
function touched(result: { data: unknown[] | null; error: unknown }) {
  if (!check(result)?.length) throw new Error('권한이 없거나 이미 삭제된 항목이에요.');
}

export function createSupabaseBackend(url: string, key: string, adminEmail: string): Backend {
  const storage = rememberStorage(localStorage, sessionStorage);
  const adminStorage = rememberStorage(localStorage, sessionStorage, 'praise:remember-admin');
  const make = (auth: object) =>
    createClient(url, key, { auth: { detectSessionInUrl: false, ...auth }, global: { fetch: timedFetch } });
  const clients: Record<Role, SupabaseClient> = {
    parent: make({ storageKey: 'praise-parent', storage }),
    admin: make({ storageKey: 'praise-admin', storage: adminStorage }),
  };
  const { parent, admin } = clients;

  const hasSession = async (client: SupabaseClient) => !!check(await client.auth.getSession()).session;
  const signer = (client: SupabaseClient) =>
    createUrlCache(
      async (paths) => {
        const signed = check(await client.storage.from(BUCKET).createSignedUrls(paths, URL_SECONDS));
        return Object.fromEntries((signed ?? []).flatMap((s) => (s.signedUrl && s.path ? [[s.path, s.signedUrl]] : [])));
      },
      URL_SECONDS * 1000,
      30 * 60_000, // 남은 시간이 이보다 짧으면 새로 받는다
    );
  const caches: Record<Role, ReturnType<typeof createUrlCache>> = { parent: signer(parent), admin: signer(admin) };

  async function signOut(client: SupabaseClient) {
    caches[client === parent ? 'parent' : 'admin'].clear();
    await client.auth.signOut({ scope: 'local' });
  }
  async function restore(client: SupabaseClient, rpc: 'is_member' | 'is_admin') {
    if (!(await hasSession(client))) return false;
    if (check(await client.rpc(rpc))) return true;
    await signOut(client);
    return false;
  }

  return {
    mode: 'supabase',
    parent: {
      restore: () => restore(parent, 'is_member'),
      async signIn(code, remember) {
        const existing = await hasSession(parent); // 저장 위치를 옮기기 전에 세션을 읽어 둔다
        storage.remember(remember);
        if (!existing) {
          const { error } = await parent.auth.signInAnonymously();
          if (error?.status === 429) return 'rate_limited';
          if (error) throw error;
        }
        return check(await parent.rpc('redeem_code', { p_code: code }));
      },
      signOut: () => signOut(parent),
    },
    admin: {
      restore: () => restore(admin, 'is_admin'),
      // 선생님 코드는 고정 계정의 비밀번호다. 권한은 admins 테이블이 결정한다.
      async signIn(code, remember) {
        adminStorage.remember(remember);
        check(await admin.auth.signInWithPassword({ email: adminEmail, password: code }));
        if (!check(await admin.rpc('is_admin'))) {
          await signOut(admin);
          throw new Error('관리자 권한이 없는 계정이에요.');
        }
      },
      signOut: () => signOut(admin),
    },
    async select<T>(role: Role, table: string) {
      const rows: T[] = [];
      // 서버의 최대 행 수가 PAGE보다 작아도 빠뜨리지 않도록 빈 페이지까지 읽는다
      for (let from = 0; ; ) {
        const page = check(
          await clients[role].from(table).select('*').order(primaryKey(table as 'weeks')).range(from, from + PAGE - 1),
        ) as T[];
        rows.push(...page);
        if (!page.length) return rows;
        from += page.length;
      }
    },
    async insert(table, row) {
      check(await admin.from(table).insert(row));
    },
    async upsert(table, row) {
      check(await admin.from(table).upsert(row));
    },
    async update(table, id, patch) {
      touched(await admin.from(table).update(patch).eq(primaryKey(table), id).select());
    },
    async delete(table, id) {
      touched(await admin.from(table).delete().eq(primaryKey(table), id).select());
    },
    async putFile(path, file, onProgress) {
      const token = check(await admin.auth.getSession()).session?.access_token;
      if (!token) throw new Error('다시 로그인해 주세요.');
      await xhrUpload(
        `${url.replace(/\/$/, '')}/storage/v1/object/${bucketOf(path)}/${path}`,
        { authorization: `Bearer ${token}`, apikey: key, 'cache-control': 'max-age=3600' },
        file,
        onProgress,
      );
    },
    async removeFiles(paths) {
      for (const bucket of [BUCKET, PUBLIC_BUCKET]) {
        const own = paths.filter((p) => bucketOf(p) === bucket);
        if (own.length) check(await admin.storage.from(bucket).remove(own));
      }
      caches.parent.forget(paths);
      caches.admin.forget(paths);
    },
    async urls(role, paths, fresh) {
      // 공개 파일은 서명 없이 고정 주소를 쓴다
      const open = paths.filter(isPublicFile).map((p) => [p, clients[role].storage.from(PUBLIC_BUCKET).getPublicUrl(p).data.publicUrl]);
      return { ...Object.fromEntries(open), ...(await caches[role].get(paths.filter((p) => !isPublicFile(p)), fresh)) };
    },
    async listFiles() {
      const files = [];
      for (const folder of FOLDERS) {
        for (let offset = 0; ; ) {
          const page = check(await admin.storage.from(bucketOf(`${folder}/`)).list(folder, { limit: PAGE, offset })) ?? [];
          if (!page.length) break;
          offset += page.length;
          for (const f of page)
            if (f.id) files.push({ path: `${folder}/${f.name}`, size: Number(f.metadata?.size ?? 0), created_at: f.created_at ?? '' });
        }
      }
      return files;
    },
  };
}
