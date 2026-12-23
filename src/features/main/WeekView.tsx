import { weekLabel } from '../../domain/dates';
import type { Week } from '../../domain/weeks';
import { usePlayer } from '../../player/PlayerContext';
import { CardTitle, Heading } from '../../ui/components';
import { Icon } from '../../ui/icons';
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
      {week.sermon && <VideoCard video={week.sermon} kind="말씀 영상" />}
      {week.chants.map((c) => (
        <VideoCard key={c.id} video={c} kind="첸트 영상" />
      ))}
      {week.songs.length > 0 && (
        <section className="card">
          <CardTitle icon="note">찬양 {week.songs.length}곡</CardTitle>
          <div className="two">
            <button className="btn primary" onClick={() => player.play(week.songs)}>
              <Icon name="play" size={18} />
              전체 연속 재생
            </button>
            <button className="btn accent" onClick={() => onKid(week.songs)}>
              <Icon name="smile" size={20} />
              아이 모드
            </button>
          </div>
          <SongList songs={week.songs} />
        </section>
      )}
      {week.photos.length > 0 && (
        <section className="card">
          <CardTitle icon="image">사진 {week.photos.length}장</CardTitle>
          <PhotoGrid photos={week.photos} />
        </section>
      )}
      {showNotices && week.notices.map((n) => <NoticeCard key={n.id} notice={n} />)}
    </>
  );
}
