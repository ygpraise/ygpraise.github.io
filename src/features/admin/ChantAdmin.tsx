import { useState, type FormEvent } from 'react';
import { adminService } from '../../data';
import { validateFile } from '../../domain/files';
import type { Chant } from '../../domain/types';
import { CardTitle } from '../../ui/components';
import { Icon } from '../../ui/icons';
import { confirmDelete, FilePicker, useAction } from './shared';

interface Props {
  sunday: string;
  chants: Chant[];
  /** 서버에 아직 첸트 테이블이 없다 */
  missing?: boolean;
  reload: () => Promise<void>;
}

export function ChantAdmin({ sunday, chants, missing, reload }: Props) {
  const [title, setTitle] = useState('');
  const [youtube, setYoutube] = useState('');
  const [file, setFile] = useState<File>();
  const { busy, act, status, setError, setProgress } = useAction(reload);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void act(async () => {
      await adminService.addChant({ sunday, title, youtube, file }, file && setProgress);
      // 다시 눌러도 같은 영상이 또 올라가지 않게 비운다
      setTitle('');
      setYoutube('');
      setFile(undefined);
    }, '첸트 영상을 올렸어요.');
  };
  const pick = ([picked]: File[]) => {
    const problem = validateFile(picked, 'video');
    setError(problem ?? '');
    setFile(problem ? undefined : picked);
  };

  if (missing)
    return (
      <section className="card">
        <CardTitle icon="video">첸트 영상</CardTitle>
        <p className="info">첸트 영상을 쓰려면 Supabase에서 supabase/schema.sql을 다시 실행해 주세요.</p>
      </section>
    );
  return (
    <form className="card" onSubmit={submit}>
      <CardTitle icon="video">첸트 영상</CardTitle>
      {chants.map((c, i) => (
        <div className="item" key={c.id}>
          <input
            aria-label={`${i + 1}번 첸트 제목`}
            key={c.title}
            defaultValue={c.title}
            maxLength={100}
            onBlur={(e) => e.target.value !== c.title && void act(() => adminService.renameChant(c.id, e.target.value), '제목을 바꿨어요.')}
          />
          <div className="actions">
            <span className="chip">{c.video_path ? '올린 파일' : '유튜브'}</span>
            <button type="button" className="btn small danger" disabled={busy} aria-label={`${i + 1}번 첸트 삭제`} onClick={() => confirmDelete(c.title) && void act(() => adminService.deleteChant(c), '삭제했어요.')}>
              <Icon name="trash" size={14} />
              삭제
            </button>
          </div>
        </div>
      ))}
      <label htmlFor="chant-title">첸트 제목</label>
      <input id="chant-title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
      <label htmlFor="chant-youtube">첸트 유튜브 링크</label>
      <input id="chant-youtube" inputMode="url" placeholder="https://youtu.be/..." value={youtube} disabled={!!file} onChange={(e) => setYoutube(e.target.value)} />
      <FilePicker label={file ? `선택됨: ${file.name}` : '또는 첸트 영상 파일 선택 (50MB 이하)'} accept="video/mp4,video/quicktime,video/webm" disabled={busy} onFiles={pick} />
      {status}
      <button className="btn primary wide" disabled={busy}>
        첸트 영상 추가
      </button>
    </form>
  );
}
