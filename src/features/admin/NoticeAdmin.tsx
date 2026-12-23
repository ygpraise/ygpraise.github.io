import { useState, type FormEvent } from 'react';
import { adminService } from '../../data';
import { dayLabel, today } from '../../domain/dates';
import type { Notice } from '../../domain/types';
import { resizeImage } from '../../media/image';
import { CardTitle } from '../../ui/components';
import { PhotoGrid } from '../main/shared';
import { NoticeImages } from './NoticeImages';
import { confirmDelete, FilePicker, useAction } from './shared';

const blank = () => ({
  id: undefined as string | undefined,
  newId: crypto.randomUUID() as string,
  day: today(),
  title: '',
  body: '',
  added: [] as Blob[],
  removed: [] as string[],
});

interface Props {
  notices: Notice[];
  /** 서버에 아직 공지 이미지 테이블이 없다 */
  imagesMissing?: boolean;
  reload: () => Promise<void>;
}

export function NoticeAdmin({ notices, imagesMissing, reload }: Props) {
  const [form, setForm] = useState(blank);
  const { busy, act, status, setProgress } = useAction(reload);
  // 지금 서버에 있는 이미지를 보여준다 (수정 화면이 열린 뒤 바뀌었을 수 있다)
  const saved = notices.find((n) => n.id === form.id)?.photos?.filter((p) => !form.removed.includes(p.path)) ?? [];
  const pick = (files: File[]) =>
    void act(async () => {
      for (const file of files) {
        const image = await resizeImage(file);
        setForm((f) => ({ ...f, added: [...f.added, image] }));
      }
    }, '이미지를 담았어요. 공지 저장을 눌러 주세요.');
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void act(async () => {
      await adminService.saveNotice(form, form.added.length ? setProgress : undefined);
      setForm(blank());
    });
  };
  return (
    <>
      <form className="card" onSubmit={submit}>
        <CardTitle icon="bell">{form.id ? '공지 수정' : '새 공지'}</CardTitle>
        <label htmlFor="notice-day">날짜</label>
        <input id="notice-day" type="date" value={form.day} onChange={(e) => set({ day: e.target.value })} />
        <label htmlFor="notice-title">제목</label>
        <input id="notice-title" value={form.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} />
        <label htmlFor="notice-body">내용</label>
        <textarea id="notice-body" rows={4} value={form.body} maxLength={5000} onChange={(e) => set({ body: e.target.value })} />
        {imagesMissing ? (
          <p className="info">이미지를 첨부하려면 Supabase에서 supabase/schema.sql을 다시 실행해 주세요.</p>
        ) : (
          <>
            <NoticeImages
              saved={saved}
              added={form.added}
              disabled={busy}
              onRemoveSaved={(path) => set({ removed: [...form.removed, path] })}
              onRemoveAdded={(i) => set({ added: form.added.filter((_, k) => k !== i) })}
            />
            <FilePicker label="이미지 첨부 (여러 장 가능)" accept="image/*" multiple disabled={busy} onFiles={pick} />
          </>
        )}
        {status}
        <div className="sticky-actions">
          <button className="btn primary wide" disabled={busy}>
            공지 저장
          </button>
        </div>
        {form.id && (
          <button type="button" className="btn wide" onClick={() => setForm(blank())}>
            수정 취소
          </button>
        )}
      </form>
      {notices.map((n) => (
        <article className="card notice" key={n.id}>
          <span className="date">{dayLabel(n.day)}</span>
          <h3>{n.title}</h3>
          <p className="mute pre">{n.body}</p>
          {!!n.photos?.length && <PhotoGrid photos={n.photos} />}
          <div className="actions">
            <button
              className="btn small"
              onClick={() => {
                setForm({ ...blank(), id: n.id, day: n.day, title: n.title, body: n.body });
                scrollTo(0, 0);
              }}
            >
              수정
            </button>
            <button className="btn small danger" disabled={busy} onClick={() => confirmDelete(n.title) && void act(() => adminService.deleteNotice(n.id), '삭제했어요.')}>
              삭제
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
