import { useEffect, useRef, useState } from 'react';
import { clock, dayLabel } from '../../domain/dates';
import type { Notice, Photo, Sermon, Song } from '../../domain/types';
import { usePlayer } from '../../player/PlayerContext';
import { Icon } from '../../ui/components';

export function SongList({ songs }: { songs: Song[] }) {
  const player = usePlayer();
  return (
    <>
      {songs.map((s, i) => (
        <button key={s.id} className={`row ${player.song?.id === s.id ? 'on' : ''}`} onClick={() => player.play(songs, i)}>
          <span className="round">
            <Icon name={player.song?.id === s.id && player.playing ? 'pause' : 'play'} />
          </span>
          <b className="grow">{s.title}</b>
          <span className="mute">{s.duration ? clock(s.duration) : ''}</span>
        </button>
      ))}
    </>
  );
}

export function VideoCard({ sermon }: { sermon: Sermon }) {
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
    <section className="card flush">
      {sermon.youtube_id ? (
        <iframe ref={frame} className="video" src={`https://www.youtube-nocookie.com/embed/${sermon.youtube_id}?rel=0&playsinline=1`} title={sermon.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      ) : sermon.url ? (
        <video className="video" src={sermon.url} controls playsInline preload="metadata" onPlay={player.pause} />
      ) : (
        <div className="video placeholder">영상이 아직 없어요</div>
      )}
      <div className="card-body">
        <b>말씀 영상</b>
        <div className="mute">{sermon.title}</div>
      </div>
    </section>
  );
}

export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="grid">
        {photos.map((p, i) => (
          <button key={p.id} onClick={() => setOpen(i)} aria-label={`사진 ${i + 1} 크게 보기`}>
            <img src={p.url} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {open !== null && <Album photos={photos} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Album({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const touch = useRef(0);
  const move = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });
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
      <img src={photos[index]?.url} alt={`사진 ${index + 1}`} />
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
    <article className="card">
      <div className="between">
        <span className="mute">{dayLabel(notice.day)}</span>
        {isNew && <span className="chip">새 공지</span>}
      </div>
      <h3>{notice.title}</h3>
      {notice.body && <p className="mute pre">{notice.body}</p>}
    </article>
  );
}
