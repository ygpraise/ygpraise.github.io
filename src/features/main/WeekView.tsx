import { weekLabel } from '../../domain/dates';
import type { Week } from '../../domain/weeks';
import { usePlayer } from '../../player/PlayerContext';
import { Heading } from '../../ui/components';
import { NoticeCard, PhotoGrid, SongList, VideoCard } from './shared';

interface Props {
  week: Week;
  title: string;
  onKid: (songs: Week['songs']) => void;
  showNotices?: boolean;
}

export function WeekView({ week, title, onKid, showNotices }: Props) {
  const player = usePlayer();
  return (
    <>
      <Heading kicker={weekLabel(week.sunday)} title={title} />
      {week.sermon && <VideoCard sermon={week.sermon} />}
      {week.songs.length > 0 && (
        <section className="card">
          <b>찬양 {week.songs.length}곡</b>
          <div className="two">
            <button className="btn primary" onClick={() => player.play(week.songs)}>
              전체 연속 재생
            </button>
            <button className="btn yellow" onClick={() => onKid(week.songs)}>
              아이 모드
            </button>
          </div>
          <SongList songs={week.songs} />
        </section>
      )}
      {week.photos.length > 0 && (
        <section className="card">
          <b>사진 {week.photos.length}장</b>
          <PhotoGrid photos={week.photos} />
        </section>
      )}
      {showNotices && week.notices.map((n) => <NoticeCard key={n.id} notice={n} />)}
    </>
  );
}
