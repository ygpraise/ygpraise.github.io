import { useRef } from 'react';
import { clock } from '../domain/dates';
import { Decor } from '../features/brand/Decor';
import { Emblem } from '../features/brand/Emblem';
import { ErrorText } from '../ui/components';
import { Icon } from '../ui/icons';
import { usePlayer } from './PlayerContext';

const PlayButton = ({ className, size }: { className: string; size?: number }) => {
  const { playing, toggle } = usePlayer();
  return (
    <button className={className} onClick={toggle} aria-label={playing ? '일시정지' : '재생'}>
      <Icon name={playing ? 'pause' : 'play'} size={size} />
    </button>
  );
};

export function MiniPlayer({ onOpen }: { onOpen: () => void }) {
  const { song, time, duration, next, error } = usePlayer();
  if (!song) return null;
  return (
    <div className="mini">
      <Emblem size={40} />
      <button className="mini-title" onClick={onOpen} aria-label="재생 화면 열기">
        <b>{error || song.title}</b>
        <span className="bar">
          <i style={{ width: `${duration ? (time / duration) * 100 : 0}%` }} />
        </span>
      </button>
      <PlayButton className="round" />
      <button className="round ghost" onClick={next} aria-label="다음 곡">
        <Icon name="next" />
      </button>
    </div>
  );
}

export function FullPlayer({ onClose, onKid }: { onClose: () => void; onKid: () => void }) {
  const { song, queue, index, time, duration, error, prev, next, seek, play, loop } = usePlayer();
  if (!song) return null;
  return (
    <div className="overlay sheet" role="dialog" aria-modal="true" aria-label="찬양 재생">
      <button className="back" onClick={onClose}>
        <Icon name="left" /> 돌아가기
      </button>
      <div className="art">
        <Decor />
        <Emblem size={170} flag />
      </div>
      <h2>{song.title}</h2>
      <p className="mute">유치부 찬양</p>
      <input className="seek" type="range" aria-label="재생 위치" min={0} max={duration || 1} step={0.1} value={Math.min(time, duration || 1)} onChange={(e) => seek(Number(e.target.value))} />
      <div className="times mute">
        <span>{clock(time)}</span>
        <span>{clock(duration)}</span>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="controls">
        <button className="round big ghost" onClick={prev} aria-label="이전 곡">
          <Icon name="prev" size={28} />
        </button>
        <PlayButton className="round huge" size={40} />
        <button className="round big ghost" onClick={next} aria-label="다음 곡">
          <Icon name="next" size={28} />
        </button>
      </div>
      <button className="btn accent wide" onClick={onKid}>
        <Icon name="smile" size={20} />
        아이 모드
      </button>
      {queue.length > 1 && (
        <section className="card">
          <b className="mute">재생 목록</b>
          {queue.map((s, i) => (
            <button key={s.id} className={`row ${i === index ? 'on' : ''}`} onClick={() => play(queue, i, loop)}>
              <span className="track">{i + 1}</span>
              <span className="grow">{s.title}</span>
            </button>
          ))}
        </section>
      )}
    </div>
  );
}

export function KidMode({ onClose }: { onClose: () => void }) {
  const { song, playing, restart, next, error } = usePlayer();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancel = () => clearTimeout(timer.current);
  return (
    <div className="overlay kid" role="dialog" aria-modal="true" aria-label="아이 모드">
      <div className="kid-top">
        <span className="chip">아이 모드</span>
        <button
          className="link subtle"
          onPointerDown={() => (timer.current = setTimeout(onClose, 800))}
          onPointerUp={cancel}
          onPointerLeave={cancel}
          onPointerCancel={cancel}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => e.detail === 0 && onClose()}
        >
          나가기 (길게 누르기)
        </button>
      </div>
      <div className={playing ? 'disc playing' : 'disc'}>
        <Emblem size={150} flag />
      </div>
      <h1>{song?.title}</h1>
      <ErrorText>{error}</ErrorText>
      <PlayButton className="round kid-play" size={64} />
      <div className="kid-buttons">
        <button className="btn" onClick={restart}>
          <Icon name="restart" />
          다시 듣기
        </button>
        <button className="btn" onClick={next}>
          <Icon name="next" />
          다음 곡
        </button>
      </div>
    </div>
  );
}
