import { ADMIN_CODE_LENGTH, generateCode, isCode, normalizeCode } from '../domain/codes';
import { isMissingTable, isRejected } from '../domain/errors';
import { parseDay } from '../domain/dates';
import { reorder } from '../domain/order';
import { extensionOf, mimeOf, validateFile, type FileKind } from '../domain/files';
import type { Chant, Content, Family, IntroPhoto, Notice, NoticePhoto, Photo, Sermon, Song } from '../domain/types';
import { parseYouTubeId } from '../domain/youtube';
import type { Backend, Progress, Role } from './backend';
import { PUBLIC_FOLDER } from './publicFiles';

/** 방금 올라와 아직 DB에 기록 중일 수 있는 파일은 정리하지 않는다 */
const ORPHAN_MIN_AGE_MS = 60 * 60_000;

async function withUrls<T extends { path?: string }>(backend: Backend, role: Role, rows: T[]) {
  const urls = await backend.urls(role, rows.flatMap((r) => r.path ?? []));
  return rows.map((r) => ({ ...r, url: r.path ? urls[r.path] : undefined }));
}

async function loadContent(backend: Backend, role: Role): Promise<Content> {
  const missing = new Set<string>();
  /** 새 SQL을 실행하기 전에도 나머지 자료는 보여준다 */
  const optional = <T,>(table: 'chants' | 'notice_photos') =>
    backend.select<T>(role, table).catch((error) => {
      if (!isMissingTable(error)) throw error;
      missing.add(table);
      return [] as T[];
    });
  const [chants, noticeRows, weeks, songs, photos, notices] = await Promise.all([
    optional<Chant>('chants'),
    optional<NoticePhoto>('notice_photos'),
    backend.select<Sermon>(role, 'weeks'),
    backend.select<Song>(role, 'songs'),
    backend.select<Photo>(role, 'photos'),
    backend.select<Notice>(role, 'notices'),
  ]);
  const videos = await backend.urls(role, [...weeks, ...chants].flatMap((w) => w.video_path ?? []));
  const noticePhotos = await withUrls(backend, role, [...noticeRows].sort((a, b) => a.created_at.localeCompare(b.created_at)));
  return {
    chantsMissing: missing.has('chants'),
    noticeImagesMissing: missing.has('notice_photos'),
    chants: [...chants]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((c) => ({ ...c, url: c.video_path ? videos[c.video_path] : undefined })),
    sermons: weeks.map((w) => ({ ...w, url: w.video_path ? videos[w.video_path] : undefined })),
    // DB가 돌려주는 순서(id)는 의미가 없으므로 여기서 정렬한다
    songs: await withUrls(
      backend,
      role,
      [...songs].sort((a, b) => b.sunday.localeCompare(a.sunday) || a.position - b.position || a.created_at.localeCompare(b.created_at)),
    ),
    photos: await withUrls(backend, role, [...photos].sort((a, b) => a.created_at.localeCompare(b.created_at))),
    notices: [...notices]
      .sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at))
      .map((n) => ({ ...n, photos: noticePhotos.filter((p) => p.notice_id === n.id) })),
  };
}

async function listIntro(backend: Backend, role: Role) {
  const rows = await backend.select<IntroPhoto>(role, 'intro_public');
  return withUrls(backend, role, [...rows].sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)));
}

export function createParent(backend: Backend) {
  return {
    restore: () => backend.parent.restore(),
    signIn: async (code: string, remember: boolean) =>
      isCode(code) ? backend.parent.signIn(code, remember) : ('invalid' as const),
    signOut: () => backend.parent.signOut(),
    loadContent: () => loadContent(backend, 'parent'),
    refreshUrl: async (path: string) => (await backend.urls('parent', [path], true))[path] as string | undefined,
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
  /** DB에서 더는 쓰지 않는 파일 삭제. 실패해도 작업 자체는 성공이며 남은 파일은 "정리"로 지운다 */
  const discard = (path: string) => backend.removeFiles([path]).catch(() => {});
  /** 파일을 올린 뒤 서버가 저장을 거부하면 올린 파일을 지운다. 결과를 모르면 남겨 "정리"에 맡긴다. */
  async function uploadThen(path: string, save: () => Promise<void>) {
    try {
      await save();
    } catch (error) {
      if (isRejected(error)) await discard(path);
      throw error;
    }
  }
  async function remove(table: 'weeks' | 'chants' | 'songs' | 'photos' | 'intro_public' | 'notice_photos', id: string, path?: string | null) {
    await backend.delete(table, id);
    if (path) await discard(path);
  }
  /** 화면에 열려 있던 값은 낡았을 수 있으니 지우기 직전에 다시 읽는다 */
  const currentSermon = async (sunday: string) =>
    (await backend.select<Sermon>('admin', 'weeks')).find((w) => w.sunday === sunday);

  const noticePhotos = async (noticeId: string) =>
    (await backend.select<NoticePhoto>('admin', 'notice_photos')).filter((p) => p.notice_id === noticeId);
  async function removeNoticePhotos(rows: NoticePhoto[]) {
    for (const row of rows) await remove('notice_photos', row.id, row.path);
  }
  /** 모두 올라가거나 하나도 남지 않는다 */
  async function uploadAll(folder: string, blobs: Blob[], onProgress?: Progress) {
    const paths: string[] = [];
    try {
      for (const [i, blob] of blobs.entries())
        paths.push(await upload(folder, blob, 'image', onProgress && ((ratio) => onProgress((i + ratio) / blobs.length))));
    } catch (error) {
      for (const path of paths) await discard(path);
      throw error;
    }
    return paths;
  }

  async function storageUsage(now = Date.now()) {
    if (!(await backend.admin.restore())) throw new Error('관리자 권한이 없어요. 다시 로그인해 주세요.');
    // 파일 목록을 먼저 읽어야 그 뒤에 추가된 행의 파일을 지우지 않는다
    const files = await backend.listFiles();
    const [weeks, chants, songs, photos, noticeImages, privateIntro, intro] = await Promise.all([
      backend.select<Sermon>('admin', 'weeks'),
      backend.select<Chant>('admin', 'chants'),
      backend.select<Song>('admin', 'songs'),
      backend.select<Photo>('admin', 'photos'),
      backend.select<NoticePhoto>('admin', 'notice_photos'),
      backend.select<IntroPhoto>('admin', 'intro_photos'), // 예전 비공개 인트로 사진은 지우지 않는다
      backend.select<IntroPhoto>('admin', 'intro_public'),
    ]);
    const used = new Set([...[...weeks, ...chants].map((w) => w.video_path), ...[...songs, ...photos, ...noticeImages, ...privateIntro, ...intro].map((r) => r.path)]);
    const old = (created: string) => now - Date.parse(created) > ORPHAN_MIN_AGE_MS;
    return {
      bytes: files.reduce((sum, f) => sum + f.size, 0),
      orphans: files.filter((f) => !used.has(f.path) && old(f.created_at)).map((f) => f.path),
    };
  }

  async function addImage(table: 'photos' | 'intro_public', folder: string, blob: Blob, row: object, onProgress?: Progress) {
    const path = await upload(folder, blob, 'image', onProgress);
    await uploadThen(path, () => backend.insert(table, { ...row, path }));
  }

  return {
    restore: () => backend.admin.restore(),
    async signIn(input: string, remember: boolean) {
      const code = normalizeCode(input, ADMIN_CODE_LENGTH);
      if (!isCode(code, ADMIN_CODE_LENGTH)) throw new Error(`선생님 코드는 ${ADMIN_CODE_LENGTH}자리예요.`);
      await backend.admin.signIn(code, remember);
    },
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
      // previous는 화면이 열릴 때의 값이다. 새 파일이나 바뀐 링크가 있을 때만 영상을 교체한다.
      const link = input.youtube?.trim();
      const youtube_id = !input.file && link ? parseYouTubeId(link) : null;
      if (!input.file && link && !youtube_id) throw new Error('유튜브 링크를 확인해 주세요.');
      if (!input.file && (!youtube_id || youtube_id === previous?.youtube_id)) {
        await backend.upsert('weeks', { sunday, title }); // 제목만: 영상 칸은 건드리지 않는다
        return;
      }
      const video_path = input.file ? await upload('video', input.file, 'video', onProgress) : null;
      let old: string | null | undefined;
      const save = async () => {
        old = (await currentSermon(sunday))?.video_path;
        await backend.upsert('weeks', { sunday, title, youtube_id, video_path });
      };
      if (video_path) await uploadThen(video_path, save);
      else await save();
      if (old && old !== video_path) await discard(old);
    },
    async deleteSermon({ sunday }: Sermon) {
      await remove('weeks', sunday, (await currentSermon(sunday))?.video_path);
    },

    /** 첸트는 추가와 삭제만 한다. 올린 파일이 있으면 링크보다 우선한다. */
    async addChant(input: { sunday: string; title: string; youtube?: string; file?: File }, onProgress?: Progress) {
      const sunday = sundayOnly(input.sunday);
      const title = required(input.title, '첸트 제목을 입력해 주세요.');
      const youtube_id = input.file ? null : parseYouTubeId(input.youtube?.trim() ?? '');
      if (!input.file && !youtube_id) throw new Error('유튜브 링크를 확인하거나 영상 파일을 골라 주세요.');
      const video_path = input.file ? await upload('chant', input.file, 'video', onProgress) : null;
      const save = () => backend.insert('chants', { sunday, title, youtube_id, video_path });
      if (video_path) await uploadThen(video_path, save);
      else await save();
    },
    renameChant: async (id: string, title: string) =>
      backend.update('chants', id, { title: required(title, '첸트 제목을 입력해 주세요.') }),
    deleteChant: (c: Chant) => remove('chants', c.id, c.video_path),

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

    /**
     * 이미지는 추가할 파일(added)과 뺄 경로(removed)만 받는다. 화면이 열린 뒤 다른 곳에서 바뀐 이미지는 건드리지 않는다.
     * 새 공지는 newId를 주면 실패 후 다시 저장해도 하나만 생긴다.
     */
    async saveNotice(input: { id?: string; newId?: string; day: string; title: string; body: string; added?: Blob[]; removed?: string[] }, onProgress?: Progress) {
      const row = {
        day: required(input.day, '날짜를 골라 주세요.'),
        title: required(input.title, '공지 제목을 입력해 주세요.'),
        body: input.body.trim(),
      };
      const { added = [], removed = [] } = input;
      const id = input.id ?? input.newId ?? crypto.randomUUID();
      // 올리기 전에 확인: 표가 없거나 이미 삭제된 공지면 파일을 만들지 않는다
      const current = added.length || removed.length ? await noticePhotos(id) : [];
      if (input.id && added.length && !(await backend.select<Notice>('admin', 'notices')).some((n) => n.id === id))
        throw new Error('이미 삭제된 항목이에요.');
      const paths = await uploadAll('notice', added, onProgress);
      try {
        await (input.id ? backend.update('notices', id, row) : backend.upsert('notices', { id, ...row }));
        if (paths.length) await backend.insert('notice_photos', paths.map((path) => ({ notice_id: id, path })));
      } catch (error) {
        if (isRejected(error)) for (const path of paths) await discard(path);
        throw error;
      }
      await removeNoticePhotos(current.filter((p) => removed.includes(p.path)));
    },
    async deleteNotice(id: string) {
      const rows = await noticePhotos(id).catch((error) => {
        if (!isMissingTable(error)) throw error;
        return [];
      });
      await backend.delete('notices', id);
      await removeNoticePhotos(rows);
    },

    storageUsage,
    async cleanStorage(now?: number) {
      const { orphans } = await storageUsage(now);
      if (orphans.length) await backend.removeFiles(orphans);
      return orphans.length;
    },

    listIntro: () => listIntro(backend, 'admin'),
    async addIntro(blob: Blob, onProgress?: Progress) {
      const position = (await listIntro(backend, 'admin')).reduce((max, p) => Math.max(max, p.position), 0) + 1;
      await addImage('intro_public', PUBLIC_FOLDER, blob, { position }, onProgress);
    },
    async moveIntro(photos: IntroPhoto[], from: number, to: number) {
      for (const { id, position } of reorder(photos, from, to)) await backend.update('intro_public', id, { position });
    },
    deleteIntro: (p: IntroPhoto) => remove('intro_public', p.id, p.path),
  };
}

export type ParentService = ReturnType<typeof createParent>;
export type AdminService = ReturnType<typeof createAdmin>;
