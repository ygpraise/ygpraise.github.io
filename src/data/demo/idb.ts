import type { BlobStore } from './backend';

export function indexedDbBlobs(name = 'praise-demo'): BlobStore {
  let opening: Promise<IDBDatabase> | undefined;
  const open = () =>
    (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('blobs');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }));
  const run = async <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction('blobs', mode);
      const request = action(tx.objectStore('blobs'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('브라우저 저장 공간이 부족해요.'));
    });
  };
  return {
    get: (path) => run('readonly', (s) => s.get(path)),
    put: async (path, blob) => void (await run('readwrite', (s) => s.put(blob, path))),
    delete: async (path) => void (await run('readwrite', (s) => s.delete(path))),
    keys: async () => (await run('readonly', (s) => s.getAllKeys())).map(String),
  };
}
