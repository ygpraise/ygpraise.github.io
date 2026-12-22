import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { nextIndex, prevIndex } from '../domain/queue';
import type { Song } from '../domain/types';

interface PlayerState {
  queue: Song[];
  index: number;
  loop: boolean;
}

function usePlayerValue() {
  const audio = useRef<HTMLAudioElement>(null);
  // 다음 곡 이벤트가 항상 최신 목록을 보도록 ref에도 둔다
  const ref = useRef<PlayerState>({ queue: [], index: 0, loop: false });
  const [state, setState] = useState(ref.current);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState('');

  const actions = useMemo(() => {
    const update = (next: PlayerState) => setState((ref.current = next));
    const resume = () => {
      setError('');
      audio.current?.play().catch((e: Error) => {
        if (e.name !== 'AbortError') setError('재생하지 못했어요. 다시 눌러 주세요.');
      });
    };
    const load = (next: PlayerState) => {
      const song = next.queue[next.index];
      if (!song?.url || !audio.current) return;
      update(next);
      audio.current.src = song.url;
      setTime(0);
      setDuration(song.duration);
      resume();
    };
    const step = (delta: 1 | -1) => {
      const { queue, index, loop } = ref.current;
      const target = delta === 1 ? nextIndex(index, queue.length, loop) : prevIndex(index, queue.length, loop);
      if (target !== null && queue.length) load({ queue, index: target, loop });
    };
    return {
      play: (queue: Song[], index = 0, loop = false) => load({ queue, index, loop }),
      toggle: () => (audio.current?.paused ? resume() : audio.current?.pause()),
      next: () => step(1),
      prev: () => step(-1),
      restart: () => load(ref.current),
      seek: (seconds: number) => {
        if (audio.current) audio.current.currentTime = seconds;
        setTime(seconds);
      },
      setLoop: (loop: boolean) => update({ ...ref.current, loop }),
      pause: () => audio.current?.pause(),
      stop: () => {
        audio.current?.pause();
        audio.current?.removeAttribute('src');
        update({ queue: [], index: 0, loop: false });
      },
    };
  }, []);

  const song: Song | undefined = state.queue[state.index];

  useEffect(() => {
    if (!song || !('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({ title: song.title, artist: '유치부 찬양반', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
    session.setActionHandler('play', actions.toggle);
    session.setActionHandler('pause', actions.pause);
    session.setActionHandler('previoustrack', actions.prev);
    session.setActionHandler('nexttrack', actions.next);
    session.setActionHandler('seekto', (d) => d.seekTime != null && actions.seek(d.seekTime));
  }, [song, actions]);

  const element = (
    <audio
      ref={audio}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
      onEnded={actions.next}
      onError={(e) => e.currentTarget.getAttribute('src') && setError('음원을 불러오지 못했어요. 화면을 새로고침해 주세요.')}
    />
  );
  return { ...state, ...actions, song, playing, time, duration, error, element };
}

const Context = createContext<ReturnType<typeof usePlayerValue> | null>(null);
export const usePlayer = () => useContext(Context)!;

export function PlayerProvider({ children }: { children: ReactNode }) {
  const value = usePlayerValue();
  return (
    <Context.Provider value={value}>
      {value.element}
      {children}
    </Context.Provider>
  );
}
