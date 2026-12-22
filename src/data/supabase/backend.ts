import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { primaryKey, type Backend, type Role } from '../backend';
import { rememberStorage } from './rememberStorage';
import { xhrUpload } from './upload';

const BUCKET = 'media';
const PAGE = 1000;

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

export function createSupabaseBackend(url: string, key: string): Backend {
  const storage = rememberStorage(localStorage, sessionStorage);
  const make = (auth: object) =>
    createClient(url, key, { auth: { detectSessionInUrl: false, ...auth }, global: { fetch: timedFetch } });
  const clients: Record<Role, SupabaseClient> = {
    parent: make({ storageKey: 'praise-parent', storage }),
    admin: make({ storageKey: 'praise-admin' }),
  };
  const { parent, admin } = clients;

  const hasSession = async (client: SupabaseClient) => !!check(await client.auth.getSession()).session;
  const signOut = async (client: SupabaseClient) => void (await client.auth.signOut({ scope: 'local' }));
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
      async signIn(email, password) {
        check(await admin.auth.signInWithPassword({ email, password }));
        if (!check(await admin.rpc('is_admin'))) {
          await signOut(admin);
          throw new Error('관리자 권한이 없는 계정이에요.');
        }
      },
      signOut: () => signOut(admin),
    },
    async select<T>(role: Role, table: string) {
      const rows: T[] = [];
      for (let from = 0; ; from += PAGE) {
        const page = check(
          await clients[role].from(table).select('*').order(primaryKey(table as 'weeks')).range(from, from + PAGE - 1),
        ) as T[];
        rows.push(...page);
        if (page.length < PAGE) return rows;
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
        `${url.replace(/\/$/, '')}/storage/v1/object/${BUCKET}/${path}`,
        { authorization: `Bearer ${token}`, apikey: key, 'cache-control': 'max-age=3600' },
        file,
        onProgress,
      );
    },
    async removeFiles(paths) {
      check(await admin.storage.from(BUCKET).remove(paths));
    },
    async urls(role, paths) {
      if (!paths.length) return {};
      const signed = check(await clients[role].storage.from(BUCKET).createSignedUrls(paths, 3600));
      return Object.fromEntries((signed ?? []).flatMap((s) => (s.signedUrl && s.path ? [[s.path, s.signedUrl]] : [])));
    },
  };
}
