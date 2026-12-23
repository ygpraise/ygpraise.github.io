import { useEffect, useRef, useState } from 'react';
import { clock, dayLabel } from '../../domain/dates';
import type { Chant, Notice, Photo, Sermon, Song } from '../../domain/types';
import { usePlayer } from '../../player/PlayerContext';
import { Icon } from '../../ui/icons';
import { Emblem } from '../brand/Emblem';
import { useResigned } from './useResigned';

export function SongList({ songs }: { songs: Song[] }) {
  const player = usePlayer();
  return (
    <>
      {songs.map((s, i) => (
        <button key={s.id} className={`row ${player.song?.id === s.id ? 'on' : ''}`} onClick={() => player.play(songs, i)}>
          <span className={`track t${i % 3}`}>
            {player.song?.id === s.id && player.playing ? (
              <span className="eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            ) : (
              <Icon name="note" size={20} />
            )}
          </span>
          <span className="grow">
            <b>{s.title}</b>
            <span className="mute">{s.duration ? clock(s.duration) : ''}</span>
          </span>
          <span className="go">
            <Icon name={player.song?.id === s.id && player.playing ? 'pause' : 'play'} size={18} />
          </span>
        </button>
      ))}
    </>
  );
}

export function VideoCard({ video, kind }: { video: Sermon | Chant; kind: '말씀 영상' | '첸트 영상' }) {
  const player = usePlayer();
  const frame = useRef<HTMLIFrameElement>(null);
  const { pause } = player;
  // 유튜브 화면을 누르면 포커스가 iframe으로 옮겨간다. 그때 찬양을 멈춘다.
  useEffect(() => {
    const onBlur = () => setTimeout(() => document.activeElement === frame.current && frame.current && pause());
    addEventListener('blur', onBlur);
    return () => removeEventListener('blur', onBlur);
  }, [pause]);
  return (
    <section className="card flush hero">
      {video.youtube_id ? (
        <iframe ref={frame} className="video" src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}?rel=0&playsinline=1`} title={video.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      ) : video.url ? (
        <Video key={video.video_path} url={video.url} path={video.video_path} onPlay={player.pause} />
      ) : (
        <div className="video placeholder">
          <Emblem size={64} />
          영상이 아직 없어요
        </div>
      )}
      <div className="card-body">
        <Emblem size={44} />
        <div className="grow">
          <span className="kicker">{kind}</span>
          <b>{video.title}</b>
        </div>
      </div>
    </section>
  );
}

function Video({ url, path, onPlay }: { url: string; path: string | null; onPlay: () => void }) {
  const { src, onError } = useResigned(url, path);
  const position = useRef(0);
  return (
    <video
      className="video"
      src={src}
      controls
      playsInline
      preload="metadata"
      onPlay={onPlay}
      onError={onError}
      onTimeUpdate={(e) => e.currentTarget.currentTime > 0 && (position.current = e.currentTarget.currentTime)}
      onLoadedMetadata={(e) => position.current > 0 && (e.currentTarget.currentTime = position.current)}
    />
  );
}

type Picture = Pick<Photo, 'id' | 'path' | 'url'>;

function SignedImage({ photo, alt, lazy }: { photo: Picture; alt: string; lazy?: boolean }) {
  const { src, onError } = useResigned(photo.url, photo.path);
  return <img src={src} alt={alt} loading={lazy ? 'lazy' : undefined} onError={onError} />;
}

export function PhotoGrid({ photos }: { photos: Picture[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="grid">
        {photos.map((p, i) => (
          <button key={p.id} onClick={() => setOpen(i)} aria-label={`사진 ${i + 1} 크게 보기`}>
            <SignedImage photo={p} alt="" lazy />
          </button>
        ))}
      </div>
      {open !== null && <Album photos={photos} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Album({ photos, start, onClose }: { photos: Picture[]; start: number; onClose: () => void }) {
  const [selected, setIndex] = useState(start);
  // 열어 둔 사이에 사진이 삭제될 수 있다
  const index = Math.min(selected, photos.length - 1);
  const photo = photos[index];
  const touch = useRef(0);
  const move = (delta: number) => setIndex((index + delta + photos.length) % photos.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });
  if (!photo) return null;
  return (
    <div
      className="overlay album"
      role="dialog"
      aria-modal="true"
      aria-label="사진 보기"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const delta = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(delta) > 50) move(delta > 0 ? -1 : 1);
      }}
    >
      <button className="round ghost close" onClick={onClose} aria-label="닫기">
        <Icon name="close" />
      </button>
      <SignedImage key={photo.id} photo={photo} alt={`사진 ${index + 1}`} />
      <div className="album-nav">
        <button className="round ghost" onClick={() => move(-1)} aria-label="이전 사진">
          <Icon name="left" />
        </button>
        <span>
          {index + 1} / {photos.length}
        </span>
        <button className="round ghost" onClick={() => move(1)} aria-label="다음 사진">
          <Icon name="right" />
        </button>
      </div>
    </div>
  );
}

export function NoticeCard({ notice, isNew }: { notice: Notice; isNew?: boolean }) {
  return (
    <article className="card notice">
      <div className="between">
        <span className="date">{dayLabel(notice.day)}</span>
        {isNew && <span className="chip love">새 공지</span>}
      </div>
      <h3>{notice.title}</h3>
      {notice.body && <p className="mute pre">{notice.body}</p>}
      {!!notice.photos?.length && <PhotoGrid photos={notice.photos} />}
    </article>
  );
}
