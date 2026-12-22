export type Table = 'families' | 'weeks' | 'songs' | 'photos' | 'notices' | 'intro_photos';
export type Role = 'parent' | 'admin';
export type RedeemResult = 'ok' | 'invalid' | 'rate_limited';
export type Progress = (ratio: number) => void;
export type Row = Record<string, unknown>;

/** 저장소별로 다른 부분만 담는다. 업무 규칙은 service.ts에 있다. */
export interface Backend {
  mode: 'demo' | 'supabase';
  parent: {
    restore(): Promise<boolean>;
    signIn(code: string, remember: boolean): Promise<RedeemResult>;
    signOut(): Promise<void>;
  };
  admin: {
    restore(): Promise<boolean>;
    signIn(email: string, password: string): Promise<void>;
    signOut(): Promise<void>;
  };
  select<T>(role: Role, table: Table): Promise<T[]>;
  insert(table: Table, row: Row): Promise<void>;
  upsert(table: Table, row: Row): Promise<void>;
  update(table: Table, id: string, patch: Row): Promise<void>;
  delete(table: Table, id: string): Promise<void>;
  putFile(path: string, file: Blob, onProgress?: Progress): Promise<void>;
  removeFiles(paths: string[]): Promise<void>;
  urls(role: Role, paths: string[]): Promise<Record<string, string>>;
  /** 로컬 개발 미리보기 전용 인트로 이미지 */
  localIntro?(): Promise<string[]>;
}

export const primaryKey = (table: Table) => (table === 'weeks' ? 'sunday' : 'id');
