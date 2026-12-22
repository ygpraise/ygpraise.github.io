import { createDemoBackend } from './demo/backend';
import { indexedDbBlobs } from './demo/idb';
import { createAdmin, createParent } from './service';
import { createSupabaseBackend } from './supabase/backend';

/** 개발 서버에서만: private/intro의 사진을 보여준다 */
async function devIntro() {
  const response = await fetch('/__local_intro/');
  if (!response.ok) return [];
  const names: string[] = await response.json();
  return names.map((name) => `/__local_intro/${encodeURIComponent(name)}`);
}

function createBackend() {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, VITE_LOCAL_INTRO } = import.meta.env;
  if (url && key) return createSupabaseBackend(url, key);
  return createDemoBackend(
    { local: localStorage, session: sessionStorage, blobs: indexedDbBlobs() },
    import.meta.env.DEV && VITE_LOCAL_INTRO !== '0' ? devIntro : undefined,
  );
}

const backend = createBackend();
export const mode = backend.mode;
export const parentService = createParent(backend);
export const adminService = createAdmin(backend);
