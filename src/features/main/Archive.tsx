import { useState } from 'react';
import { monthLabel, today, toSunday, weekLabel } from '../../domain/dates';
import type { Song } from '../../domain/types';
import { monthSummaries, weekSummary, type MonthSummary, type Week } from '../../domain/weeks';
import { CardTitle, Empty, Segments } from '../../ui/components';
import { Icon } from '../../ui/icons';
import { CalendarView } from './CalendarView';
import { NoticeCard, PhotoGrid, SongList } from './shared';

export type ArchiveView = 'calendar' | 'week' | 'month';
const VIEWS: [ArchiveView, string][] = [
  ['calendar', '달력'],
  ['week', '주차별'],
  ['month', '월별'],
];

interface Props {
  weeks: Week[];
  view: ArchiveView;
  onView: (view: ArchiveView) => void;
  onOpen: (sunday: string) => void;
  onKid: (songs: Song[]) => void;
}

/** 홈: 달력(기본) · 주차별 · 월별 */
export function Archive({ weeks, view, onView, onOpen, onKid }: Props) {
  return (
    <>
      <Segments items={VIEWS} value={view} onChange={onView} />
      {view === 'calendar' ? (
        <CalendarView weeks={weeks} onKid={onKid} />
      ) : !weeks.length ? (
        <Empty>아직 올라온 자료가 없어요.</Empty>
      ) : view === 'week' ? (
        <WeekList weeks={weeks} onOpen={onOpen} />
      ) : (
        <MonthView months={monthSummaries(weeks)} onOpen={onOpen} />
      )}
    </>
  );
}

function WeekCards({ weeks, onOpen }: { weeks: Week[]; onOpen: Props['onOpen'] }) {
  const current = toSunday(today());
  return (
    <>
      {weeks.map((w) => (
        <button key={w.sunday} className={`card week-card ${w.sunday === current ? 'current' : ''}`} onClick={() => onOpen(w.sunday)}>
          <span className="date-tile" aria-hidden="true">
            <small>{Number(w.sunday.slice(5, 7))}월</small>
            {Number(w.sunday.slice(8))}
          </span>
          <span className="grow">
            <b>{weekLabel(w.sunday)}</b>
            <span className="mute">{weekSummary(w)}</span>
          </span>
          {w.sunday === current ? <span className="chip primary">이번 주</span> : <Icon name="right" size={18} />}
        </button>
      ))}
    </>
  );
}

function WeekList({ weeks, onOpen }: { weeks: Week[]; onOpen: Props['onOpen'] }) {
  const months = [...new Set(weeks.map((w) => w.sunday.slice(0, 7)))];
  const [month, setMonth] = useState(months[0]);
  const selected = months.includes(month) ? month : months[0];
  const thisYear = today().slice(0, 4);
  return (
    <>
      <div className="chips">
        {months.map((m) => (
          <button key={m} aria-pressed={m === selected} onClick={() => setMonth(m)}>
            {m.startsWith(thisYear) ? `${Number(m.slice(5))}월` : monthLabel(m)}
          </button>
        ))}
      </div>
      <WeekCards weeks={weeks.filter((w) => w.sunday.startsWith(selected))} onOpen={onOpen} />
    </>
  );
}

function MonthView({ months, onOpen }: { months: MonthSummary[]; onOpen: Props['onOpen'] }) {
  const [open, setOpen] = useState(months[0]?.month);
  return (
    <>
      {months.map((m) => {
        const songs = m.weeks.flatMap((w) => w.songs);
        const photos = m.weeks.flatMap((w) => w.photos);
        const notices = m.weeks.flatMap((w) => w.notices);
        return (
          <section key={m.month}>
            <button className="card week-card" aria-expanded={open === m.month} onClick={() => setOpen(open === m.month ? '' : m.month)}>
              <span className="date-tile month" aria-hidden="true">
                {Number(m.month.slice(5))}
                <small>월</small>
              </span>
              <span className="grow">
                <b>{monthLabel(m.month)}</b>
                <span className="mute">
                  말씀 {m.sermons} · 첸트 {m.chants} · 찬양 {m.songs} · 사진 {m.photos} · 공지 {m.notices}
                </span>
              </span>
              <span className={open === m.month ? 'turn down' : 'turn'}>
                <Icon name="right" />
              </span>
            </button>
            {open === m.month && (
              <div className="month-body">
                <h2>주차</h2>
                <WeekCards weeks={m.weeks} onOpen={onOpen} />
                {songs.length > 0 && (
                  <section className="card">
                    <CardTitle icon="note">이 달의 찬양</CardTitle>
                    <SongList songs={songs} />
                  </section>
                )}
                {photos.length > 0 && (
                  <section className="card">
                    <CardTitle icon="image">이 달의 사진</CardTitle>
                    <PhotoGrid photos={photos} />
                  </section>
                )}
                {notices.map((n) => (
                  <NoticeCard key={n.id} notice={n} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
