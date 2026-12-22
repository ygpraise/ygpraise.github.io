import { useState, type FormEvent } from 'react';
import { adminService } from '../../data';
import { dayLabel, today } from '../../domain/dates';
import type { Notice } from '../../domain/types';
import { confirmDelete, useAction } from './shared';

const blank = () => ({ id: undefined as string | undefined, day: today(), title: '', body: '' });

export function NoticeAdmin({ notices, reload }: { notices: Notice[]; reload: () => Promise<void> }) {
  const [form, setForm] = useState(blank);
  const { busy, act, status } = useAction(reload);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void act(async () => {
      await adminService.saveNotice(form);
      setForm(blank());
    });
  };
  return (
    <>
      <form className="card" onSubmit={submit}>
        <h2>{form.id ? '공지 수정' : '새 공지'}</h2>
        <label htmlFor="notice-day">날짜</label>
        <input id="notice-day" type="date" value={form.day} onChange={(e) => set({ day: e.target.value })} />
        <label htmlFor="notice-title">제목</label>
        <input id="notice-title" value={form.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} />
        <label htmlFor="notice-body">내용</label>
        <textarea id="notice-body" rows={4} value={form.body} maxLength={5000} onChange={(e) => set({ body: e.target.value })} />
        {status}
        <button className="btn primary wide" disabled={busy}>
          공지 저장
        </button>
        {form.id && (
          <button type="button" className="btn wide" onClick={() => setForm(blank())}>
            수정 취소
          </button>
        )}
      </form>
      {notices.map((n) => (
        <article className="card" key={n.id}>
          <span className="mute">{dayLabel(n.day)}</span>
          <h3>{n.title}</h3>
          <p className="mute pre">{n.body}</p>
          <div className="actions">
            <button
              className="btn small"
              onClick={() => {
                set(n);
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
