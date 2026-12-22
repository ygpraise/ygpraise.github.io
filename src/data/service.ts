import { generateCode, isCode } from '../domain/codes';
import { parseDay } from '../domain/dates';
import { extensionOf, mimeOf, validateFile, type FileKind } from '../domain/files';
import type { Content, Family, IntroPhoto, Notice, Photo, Sermon, Song } from '../domain/types';
import { parseYouTubeId } from '../domain/youtube';
import type { Backend, Progress, Role } from './backend';

async function withUrls<T extends { path?: string }>(backend: Backend, role: Role, rows: T[]) {
  const urls = await backend.urls(role, rows.flatMap((r) => r.path ?? []));
  return rows.map((r) => ({ ...r, url: r.path ? urls[r.path] : undefined }));
}

async function loadContent(backend: Backend, role: Role): Promise<Content> {
  const [weeks, songs, photos, notices] = await Promise.all([
    backend.select<Sermon>(role, 'weeks'),
    backend.select<Song>(role, 'songs'),
    backend.select<Photo>(role, 'photos'),
    backend.select<Notice>(role, 'notices'),
  ]);
  const videos = await backend.urls(role, weeks.flatMap((w) => w.video_path ?? []));
  return {
    sermons: weeks.map((w) => ({ ...w, url: w.video_path ? videos[w.video_path] : undefined })),
    songs: await withUrls(backend, role, songs),
    photos: await withUrls(backend, role, photos),
    notices: [...notices].sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at)),
  };
}

async function listIntro(backend: Backend, role: Role) {
  const rows = await backend.select<IntroPhoto>(role, 'intro_photos');
  return withUrls(backend, role, [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at)));
}

export function createParent(backend: Backend) {
  return {
    restore: () => backend.parent.restore(),
    signIn: async (code: string, remember: boolean) =>
      isCode(code) ? backend.parent.signIn(code, remember) : ('invalid' as const),
    signOut: () => backend.parent.signOut(),
    loadContent: () => loadContent(backend, 'parent'),
    async loadIntro(): Promise<string[]> {
      const uploaded = (await listIntro(backend, 'parent')).flatMap((p) => p.url ?? []);
      return uploaded.length ? uploaded : ((await backend.localIntro?.()) ?? []);
    },
  };
}

function required(value: string, message: string) {
  const text = value.trim();
  if (!text) throw new Error(message);
  return text;
}
function sundayOnly(day: string) {
  if (!day || parseDay(day).getDay() !== 0) throw new Error('주일(일요일) 날짜를 골라 주세요.');
  return day;
}

export function createAdmin(backend: Backend) {
  async function upload(folder: string, file: Blob, kind: FileKind, onProgress?: Progress) {
    const meta = { name: (file as File).name ?? '', type: file.type, size: file.size };
    const problem = validateFile(meta, kind);
    if (problem) throw new Error(problem);
    // 저장소 키는 영문만 허용되므로 원래 파일 이름은 쓰지 않는다
    const path = `${folder}/${crypto.randomUUID()}.${extensionOf(meta)}`;
    await backend.putFile(path, file.type ? file : new Blob([file], { type: mimeOf(meta) }), onProgress);
    return path;
  }
  /** 파일을 올린 뒤 DB 저장이 실패하면 올린 파일을 지운다 */
  async function uploadThen(path: string, save: () => Promise<void>) {
    try {
      await save();
    } catch (error) {
      await backend.removeFiles([path]).catch(() => {});
      throw error;
    }
  }
  async function remove(table: 'weeks' | 'songs' | 'photos' | 'intro_photos', id: string, path?: string | null) {
    await backend.delete(table, id);
    if (path) await backend.removeFiles([path]);
  }
  async function addImage(table: 'photos' | 'intro_photos', folder: string, blob: Blob, row: object, onProgress?: Progress) {
    const path = await upload(folder, blob, 'image', onProgress);
    await uploadThen(path, () => backend.insert(table, { ...row, path }));
  }

  return {
    restore: () => backend.admin.restore(),
    signIn: (email: string, password: string) => backend.admin.signIn(email.trim(), password),
    signOut: () => backend.admin.signOut(),
    loadContent: () => loadContent(backend, 'admin'),

    async listFamilies() {
      const rows = await backend.select<Family>('admin', 'families');
      return [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async createFamily(label: string): Promise<Family> {
      const name = required(label, '가정 이름을 입력해 주세요.').slice(0, 40);
      for (let attempt = 1; ; attempt++) {
        const code = generateCode();
        try {
          await backend.insert('families', { code, label: name, revoked: false });
          return (await this.listFamilies()).find((f) => f.code === code)!;
        } catch (error) {
          if ((error as { code?: string }).code !== '23505' || attempt >= 5) throw error;
        }
      }
    },
    renameFamily: async (id: string, label: string) =>
      backend.update('families', id, { label: required(label, '가정 이름을 입력해 주세요.').slice(0, 40) }),
    revokeFamily: (id: string) => backend.update('families', id, { revoked: true }),

    async saveSermon(
      input: { sunday: string; title: string; youtube?: string; file?: File },
      previous?: Sermon,
      onProgress?: Progress,
    ) {
      const sunday = sundayOnly(input.sunday);
      const title = required(input.title, '말씀 제목을 입력해 주세요.');
      let youtube_id = previous?.youtube_id ?? null;
      let video_path = previous?.video_path ?? null;
      if (input.file) {
        video_path = await upload('video', input.file, 'video', onProgress);
        youtube_id = null;
      } else if (input.youtube?.trim()) {
        youtube_id = parseYouTubeId(input.youtube);
        if (!youtube_id) throw new Error('유튜브 링크를 확인해 주세요.');
        video_path = null;
      }
      const save = () => backend.upsert('weeks', { sunday, title, youtube_id, video_path });
      if (input.file) await uploadThen(video_path!, save);
      else await save();
      const old = previous?.video_path;
      if (old && old !== video_path) await backend.removeFiles([old]);
    },
    deleteSermon: (s: Sermon) => remove('weeks', s.sunday, s.video_path),

    async addSong(sunday: string, title: string, file: File, duration: number, position: number, onProgress?: Progress) {
      sundayOnly(sunday);
      const name = required(title, '곡 제목을 입력해 주세요.');
      const path = await upload('song', file, 'audio', onProgress);
      await uploadThen(path, () => backend.insert('songs', { sunday, title: name, position, duration, path }));
    },
    updateSong: async (id: string, patch: { title?: string; position?: number }) =>
      backend.update('songs', id, {
        ...patch,
        ...(patch.title !== undefined && { title: required(patch.title, '곡 제목을 입력해 주세요.') }),
      }),
    deleteSong: (s: Song) => remove('songs', s.id, s.path),

    addPhoto: async (sunday: string, blob: Blob, onProgress?: Progress) =>
      addImage('photos', 'photo', blob, { sunday: sundayOnly(sunday) }, onProgress),
    deletePhoto: (p: Photo) => remove('photos', p.id, p.path),

    async saveNotice(input: { id?: string; day: string; title: string; body: string }) {
      const row = {
        day: required(input.day, '날짜를 골라 주세요.'),
        title: required(input.title, '공지 제목을 입력해 주세요.'),
        body: input.body.trim(),
      };
      await (input.id ? backend.update('notices', input.id, row) : backend.insert('notices', row));
    },
    deleteNotice: (id: string) => backend.delete('notices', id),

    listIntro: () => listIntro(backend, 'admin'),
    addIntro: (blob: Blob, onProgress?: Progress) => addImage('intro_photos', 'intro', blob, {}, onProgress),
    deleteIntro: (p: IntroPhoto) => remove('intro_photos', p.id, p.path),
  };
}

export type ParentService = ReturnType<typeof createParent>;
export type AdminService = ReturnType<typeof createAdmin>;
