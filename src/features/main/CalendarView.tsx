import { useState } from 'react';
import { today, toSunday, weekLabel } from '../../domain/dates';
import type { Song } from '../../domain/types';
import { featuredWeek, hasMedia, type Week } from '../../domain/weeks';
import { Empty, Heading } from '../../ui/components';
import { Calendar } from './Calendar';
import { WeekView } from './WeekView';

const titleOf = (sunday: string, current: string) =>
  sunday === current ? '이번 주 말씀과 찬양' : sunday < current ? '지난 말씀과 찬양' : '다가오는 말씀과 찬양';

/** 달력에서 날짜를 고르면 그 주의 자료를 바로 아래에 보여준다 */
export function CalendarView({ weeks, onKid }: { weeks: Week[]; onKid: (songs: Song[]) => void }) {
  const current = toSunday(today());
  // 이번 주 자료가 아직 없으면 가장 최근 자료가 있는 주를 고른다
  const initial = featuredWeek(weeks, today())?.sunday ?? current;
  const [picked, setPicked] = useState<string>();
  const [month, setMonth] = useState<string>();
  const selected = picked ?? initial;
  const sunday = toSunday(selected);
  const week = weeks.find((w) => w.sunday === sunday);
  return (
    <>
      <Calendar
        month={month ?? selected.slice(0, 7)}
        selected={selected}
        media={new Set(weeks.filter(hasMedia).map((w) => w.sunday))}
        notices={new Set(weeks.flatMap((w) => w.notices.map((n) => n.day)))}
        onMonth={setMonth}
        onSelect={(day) => {
          setPicked(day);
          setMonth(day.slice(0, 7));
        }}
      />
      {week ? (
        <WeekView week={week} title={titleOf(sunday, current)} onKid={onKid} showNotices />
      ) : (
        <>
          <Heading kicker={weekLabel(sunday)} title={titleOf(sunday, current)} />
          <Empty>{weeks.length ? '이 주에는 올라온 자료가 없어요.' : '아직 올라온 말씀과 찬양이 없어요.'}</Empty>
        </>
      )}
    </>
  );
}
