import { addDays, toSunday } from './dates';
import type { Chant, Content, Notice, Photo, Sermon, Song } from './types';

export interface Week {
  sunday: string;
  sermon?: Sermon;
  chants: Chant[];
  songs: Song[];
  photos: Photo[];
  notices: Notice[];
}
export function buildWeeks({ sermons, chants, songs, photos, notices }: Content): Week[] {
  const weeks = new Map<string, Week>();
  const week = (sunday: string) => {
    let w = weeks.get(sunday);
    if (!w) weeks.set(sunday, (w = { sunday, chants: [], songs: [], photos: [], notices: [] }));
    return w;
  };
  for (const s of sermons) week(s.sunday).sermon = s;
  for (const c of chants) week(c.sunday).chants.push(c);
  for (const s of [...songs].sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)))
    week(s.sunday).songs.push(s);
  for (const p of photos) week(p.sunday).photos.push(p);
  for (const n of notices) week(toSunday(n.day)).notices.push(n);
  return [...weeks.values()].sort((a, b) => b.sunday.localeCompare(a.sunday));
}

/** "이번 주": 다음 주일까지의 주 중 말씀·찬양·사진이 있는 가장 최신 주 (weeks는 최신순). 공지만 있는 주는 제외 */
export function featuredWeek(weeks: Week[], day: string) {
  const limit = addDays(toSunday(day), 7);
  return weeks.find((w) => w.sunday <= limit && hasMedia(w));
}

export interface MonthSummary {
  month: string;
  weeks: Week[];
  sermons: number;
  chants: number;
  songs: number;
  photos: number;
  notices: number;
}

export function monthSummaries(weeks: Week[]): MonthSummary[] {
  const months = new Map<string, MonthSummary>();
  for (const w of weeks) {
    const month = w.sunday.slice(0, 7);
    const m = months.get(month) ?? { month, weeks: [], sermons: 0, chants: 0, songs: 0, photos: 0, notices: 0 };
    m.weeks.push(w);
    m.sermons += w.sermon ? 1 : 0;
    m.chants += w.chants.length;
    m.songs += w.songs.length;
    m.photos += w.photos.length;
    m.notices += w.notices.length;
    months.set(month, m);
  }
  return [...months.values()];
}

export const weekSummary = (w: Week) =>
  [
    w.sermon && '말씀 1',
    w.chants.length && `첸트 ${w.chants.length}`,
    w.songs.length && `찬양 ${w.songs.length}`,
    w.photos.length && `사진 ${w.photos.length}`,
    w.notices.length && `공지 ${w.notices.length}`,
  ]
    .filter(Boolean)
    .join(' · ');

/** 말씀·첸트·찬양·사진 중 하나라도 있는 주 (공지만 있는 주는 제외) */
export const hasMedia = (w: Week) => !!(w.sermon || w.chants.length || w.songs.length || w.photos.length);
