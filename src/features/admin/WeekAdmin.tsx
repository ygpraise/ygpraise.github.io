import { useContext, useState, type FormEvent } from 'react';
import { adminService } from '../../data';
import { today, toSunday, weekLabel } from '../../domain/dates';
import { validateFile } from '../../domain/files';
import { reorder } from '../../domain/order';
import type { Content, Sermon, Song } from '../../domain/types';
import { buildWeeks } from '../../domain/weeks';
import { resizeImage } from '../../media/image';
import { CardTitle } from '../../ui/components';
import { Icon } from '../../ui/icons';
import { audioDuration } from '../../media/audio';
import { ChantAdmin } from './ChantAdmin';
import { confirmDelete, FilePicker, LockContext, Thumbs, useAction } from './shared';

interface Props {
  content: Content;
  reload: () => Promise<void>;
}

export function WeekAdmin({ content, reload }: Props) {
  const [sunday, setSunday] = useState(toSunday(today()));
  const week = buildWeeks(content).find((w) => w.sunday === sunday);
  const { locked } = useContext(LockContext);
  return (
    <>
      <section className="card">
        <label htmlFor="sunday">주일 날짜</label>
        <input id="sunday" type="date" value={sunday} disabled={locked} onChange={(e) => e.target.value && setSunday(toSunday(e.target.value))} />
        <p className="mute">
          {weekLabel(sunday)} · 어떤 날을 골라도 그 주의 주일로 맞춰져요.
        </p>
      </section>
      <SermonForm key={sunday} sunday={sunday} sermon={week?.sermon} reload={reload} />
      <ChantAdmin key={`c${sunday}`} sunday={sunday} chants={content.chants.filter((c) => c.sunday === sunday)} missing={content.chantsMissing} reload={reload} />
      <Songs key={`s${sunday}`} sunday={sunday} songs={week?.songs ?? []} reload={reload} />
      <Photos key={`p${sunday}`} sunday={sunday} photos={week?.photos ?? []} reload={reload} />
    </>
  );
}

function SermonForm({ sunday, sermon, reload }: { sunday: string; sermon?: Sermon; reload: Props['reload'] }) {
  const saved = {
    title: sermon?.title ?? '',
    youtube: sermon?.youtube_id ? `https://youtu.be/${sermon.youtube_id}` : '',
  };
  const [title, setTitle] = useState(saved.title);
  const [youtube, setYoutube] = useState(saved.youtube);
  const [file, setFile] = useState<File>();
  // 저장·삭제로 서버 값이 바뀌면 입력값을 다시 맞춘다(옛 링크가 새 영상을 덮어쓰지 않게)
  const version = JSON.stringify([saved, sermon?.video_path]);
  const [synced, setSynced] = useState(version);
  if (synced !== version) {
    setSynced(version);
    setTitle(saved.title);
    setYoutube(saved.youtube);
  }
  const { busy, act, status, setError, setProgress } = useAction(reload);
  const current = sermon?.video_path ? '올린 영상 파일' : sermon?.youtube_id ? '유튜브 영상' : '없음';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void act(async () => {
      await adminService.saveSermon({ sunday, title, youtube, file }, sermon, file && setProgress);
      // 다시 불러오기에 실패해도 옛 링크가 남지 않게 바로 비운다
      if (file) setYoutube('');
      setFile(undefined);
    });
  };
  const pick = ([picked]: File[]) => {
    const problem = validateFile(picked, 'video');
    setError(problem ?? '');
    setFile(problem ? undefined : picked);
  };

  return (
    <form className="card" onSubmit={submit}>
      <CardTitle icon="video">말씀 영상</CardTitle>
      <p className="mute">현재 영상: {current}</p>
      <label htmlFor="sermon-title">말씀 제목</label>
      <input id="sermon-title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
      <label htmlFor="youtube">유튜브 링크 (일부 공개 권장)</label>
      <input id="youtube" inputMode="url" placeholder="https://youtu.be/..." value={youtube} disabled={!!file} onChange={(e) => setYoutube(e.target.value)} />
      <FilePicker label={file ? `선택됨: ${file.name}` : '또는 영상 파일 선택 (50MB 이하)'} accept="video/mp4,video/quicktime,video/webm" disabled={busy} onFiles={pick} />
      {status}
      <div className="sticky-actions">
        <button className="btn primary wide" disabled={busy}>
          말씀 저장
        </button>
      </div>
      {sermon && (
        <button type="button" className="btn danger wide" disabled={busy} onClick={() => confirmDelete('말씀 영상') && void act(async () => {
          await adminService.deleteSermon(sermon);
          setTitle('');
          setYoutube('');
        }, '삭제했어요.')}>
          말씀 삭제
        </button>
      )}
    </form>
  );
}

function Songs({ sunday, songs, reload }: { sunday: string; songs: Song[]; reload: Props['reload'] }) {
  const { busy, act, each, status, setError } = useAction(reload);
  const nextPosition = songs.reduce((max, s) => Math.max(max, s.position), 0) + 1;

  const add = (files: File[]) => {
    const problem = files.map((f) => validateFile(f, 'audio')).find(Boolean);
    if (problem) return setError(problem);
    const items = files.map((file, i) => ({ file, position: nextPosition + i }));
    void each(items, (item) => item.file.name, async ({ file, position }, onProgress) => {
      const title = file.name.replace(/\.[^.]+$/, '').slice(0, 100) || '찬양';
      await adminService.addSong(sunday, title, file, await audioDuration(file), position, onProgress);
    });
  };
  const move = (from: number, to: number) =>
    void act(async () => {
      for (const { id, position } of reorder(songs, from, to)) await adminService.updateSong(id, { position });
    }, '순서를 바꿨어요.');

  return (
    <section className="card">
      <CardTitle icon="note">찬양 음원</CardTitle>
      {songs.length === 0 && <p className="mute">아직 곡이 없어요.</p>}
      {songs.map((s, i) => (
        <div className="item" key={s.id}>
          <input
            aria-label={`${i + 1}번 곡 제목`}
            key={s.title}
            defaultValue={s.title}
            maxLength={100}
            onBlur={(e) => e.target.value !== s.title && void act(() => adminService.updateSong(s.id, { title: e.target.value }), '제목을 바꿨어요.')}
          />
          <div className="actions">
            <button className="btn small" disabled={busy || i === 0} onClick={() => move(i, i - 1)}>
              <Icon name="up" size={14} />
              위로
            </button>
            <button className="btn small" disabled={busy || i === songs.length - 1} onClick={() => move(i, i + 1)}>
              <Icon name="down" size={14} />
              아래로
            </button>
            <button className="btn small danger" disabled={busy} onClick={() => confirmDelete(s.title) && void act(() => adminService.deleteSong(s), '삭제했어요.')}>
              삭제
            </button>
          </div>
        </div>
      ))}
      {status}
      <FilePicker label="음원 파일 올리기 (여러 개 가능)" accept="audio/*,.m4a,.mp3" multiple disabled={busy} onFiles={add} />
    </section>
  );
}

function Photos({ sunday, photos, reload }: { sunday: string; photos: Content['photos']; reload: Props['reload'] }) {
  const { busy, act, each, status } = useAction(reload);
  return (
    <section className="card">
      <CardTitle icon="image">사진</CardTitle>
      <Thumbs items={photos} disabled={busy} onDelete={(i) => void act(() => adminService.deletePhoto(photos[i]), '삭제했어요.')} />
      {status}
      <FilePicker
        label="사진 올리기 (여러 장 가능)"
        accept="image/*"
        multiple
        disabled={busy}
        onFiles={(files) => void each(files, (file) => file.name, async (file, onProgress) => adminService.addPhoto(sunday, await resizeImage(file), onProgress))}
      />
    </section>
  );
}
