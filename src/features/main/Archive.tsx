import { useState } from 'react';
import { dayLabel, monthLabel, parseDay, today, toSunday, weekLabel, ymd } from '../../domain/dates';
import type { Content } from '../../domain/types';
import { dayEntries, monthSummaries, weekSummary, type Entry, type MonthSummary, type Week } from '../../domain/weeks';
import { Empty, Heading, Icon } from '../../ui/components';
import { NoticeCard, PhotoGrid, SongList, VideoCard } from './shared';

export type ArchiveView = 'day' | 'week' | 'month';
const VIEWS: [ArchiveView, string][] = [
  ['day', '일별'],
  ['week', '주차별'],
  ['month', '월별'],
];

interface Props {
  content: Content;
  weeks: Week[];
  view: ArchiveView;
  onView: (view: ArchiveView) => void;
  onOpen: (sunday: string) => void;
}

export function Archive({ content, weeks, view, onView, onOpen }: Props) {
  const empty = !weeks.length;
  return (
    <>
      <Heading kicker="모아보기" title="전체 주차" />
      <div className="segments" role="tablist">
        {VIEWS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={view === key} onClick={() => onView(key)}>
            {label}
          </button>
        ))}
      </div>
      {empty ? (
        <Empty>아직 올라온 자료가 없어요.</Empty>
      ) : view === 'day' ? (
        <DayView content={content} />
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
          <span>
            <b>{weekLabel(w.sunday)}</b>
            <span className="mute">{weekSummary(w)}</span>
          </span>
          {w.sunday === current ? <span className="chip blue">이번 주</span> : <Icon name="right" />}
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
              <span>
                <b>{monthLabel(m.month)}</b>
                <span className="mute">
                  말씀 {m.sermons} · 찬양 {m.songs} · 사진 {m.photos} · 공지 {m.notices}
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
                    <b>이 달의 찬양</b>
                    <SongList songs={songs} />
                  </section>
                )}
                {photos.length > 0 && (
                  <section className="card">
                    <b>이 달의 사진</b>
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

function DayView({ content }: { content: Content }) {
  const days = dayEntries(content);
  const latest = Object.keys(days).sort().pop() ?? today();
  const [selected, setSelected] = useState(latest);
  const [month, setMonth] = useState(latest.slice(0, 7));
  const first = parseDay(`${month}-01`);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const shift = (n: number) => setMonth(ymd(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7));

  return (
    <>
      <div className="between">
        <button className="round ghost" onClick={() => shift(-1)} aria-label="이전 달">
          <Icon name="left" />
        </button>
        <b>{monthLabel(month)}</b>
        <button className="round ghost" onClick={() => shift(1)} aria-label="다음 달">
          <Icon name="right" />
        </button>
      </div>
      <div className="calendar">
        {[...'일월화수목금토'].map((d) => (
          <span key={d} className="mute">
            {d}
          </span>
        ))}
        {Array.from({ length: first.getDay() }, (_, i) => (
          <span key={`blank${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, '0')}`;
          return days[day] ? (
            <button key={day} className="has" aria-pressed={day === selected} aria-label={dayLabel(day)} onClick={() => setSelected(day)}>
              {i + 1}
            </button>
          ) : (
            <span key={day}>{i + 1}</span>
          );
        })}
      </div>
      {days[selected] && selected.startsWith(month) ? (
        <DayDetail key={selected} day={selected} entries={days[selected]} />
      ) : (
        <p className="mute center">표시된 날짜를 누르면 그날 올라온 자료가 보여요.</p>
      )}
    </>
  );
}

function DayDetail({ day, entries }: { day: string; entries: Entry[] }) {
  const of = <K extends Entry['kind']>(kind: K) =>
    entries.filter((e): e is Extract<Entry, { kind: K }> => e.kind === kind).map((e) => e.item as Extract<Entry, { kind: K }>['item']);
  const songs = of('song');
  const photos = of('photo');
  return (
    <>
      <h2>{dayLabel(day)}에 올라온 자료</h2>
      {of('notice').map((n) => (
        <NoticeCard key={n.id} notice={n} />
      ))}
      {of('sermon').map((s) => (
        <VideoCard key={s.sunday} sermon={s} />
      ))}
      {songs.length > 0 && (
        <section className="card">
          <b>찬양 {songs.length}곡</b>
          <SongList songs={songs} />
        </section>
      )}
      {photos.length > 0 && (
        <section className="card">
          <b>사진 {photos.length}장</b>
          <PhotoGrid photos={photos} />
        </section>
      )}
    </>
  );
}
