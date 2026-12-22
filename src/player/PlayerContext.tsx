import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { parentService } from '../data';
import { nextIndex, playableIndex, prevIndex } from '../domain/queue';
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
  const retried = useRef(false);
  const position = useRef(0); // 오류 뒤에도 이어 듣기 위한 마지막 위치

  const actions = useMemo(() => {
    const update = (next: PlayerState) => setState((ref.current = next));
    const resume = () => {
      setError('');
      audio.current?.play().catch((e: Error) => {
        // 주소 만료 등 불러오기 실패는 onError에서 처리한다
        if (e.name !== 'AbortError' && e.name !== 'NotSupportedError') setError('재생하지 못했어요. 다시 눌러 주세요.');
      });
    };
    const load = (next: PlayerState, delta: 1 | -1 = 1) => {
      const index = playableIndex(next.queue, next.index, delta, next.loop);
      if (index === null || !audio.current) return;
      const song = next.queue[index];
      retried.current = false;
      position.current = 0;
      update({ ...next, index });
      audio.current.src = song.url!;
      setTime(0);
      setDuration(song.duration);
      resume();
    };
    const step = (delta: 1 | -1) => {
      const { queue, index, loop } = ref.current;
      const target = delta === 1 ? nextIndex(index, queue.length, loop) : prevIndex(index, queue.length, loop);
      if (target !== null && queue.length) load({ queue, index: target, loop }, delta);
    };
    /** 불러오기에 실패하면 새 주소를 받아 한 번만 다시 시도한다 */
    const recover = async () => {
      const element = audio.current;
      const song = ref.current.queue[ref.current.index];
      if (!element?.getAttribute('src') || !song) return;
      const fail = () => setError('음원을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');
      if (retried.current) return fail();
      retried.current = true;
      try {
        const url = await parentService.refreshUrl(song.path);
        if (ref.current.queue[ref.current.index]?.id !== song.id) return;
        if (!url) return fail();
        update({ ...ref.current, queue: ref.current.queue.map((s) => (s.id === song.id ? { ...s, url } : s)) });
        element.src = url;
        element.currentTime = position.current;
        resume();
      } catch {
        fail();
      }
    };
    /** 재생 버튼: 불러오기에 실패한 상태면 새 주소부터 받는다 */
    const start = () => {
      if (!audio.current?.error) return resume();
      retried.current = false;
      void recover();
    };
    return {
      recover,
      resume: start,
      remember: (seconds: number) => void (seconds > 0 && (position.current = seconds)),
      recovered: () => {
        retried.current = false;
        setError('');
      },
      /** 자료를 다시 불러오면 목록의 곡 정보(주소 포함)를 id로 갱신 */
      sync: (songs: Song[]) => {
        const byId = new Map(songs.map((s) => [s.id, s]));
        update({ ...ref.current, queue: ref.current.queue.map((s) => byId.get(s.id) ?? s) });
      },
      play: (queue: Song[], index = 0, loop = false) => load({ queue, index, loop }),
      toggle: () => (audio.current?.paused || audio.current?.error ? start() : audio.current?.pause()),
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
    session.setActionHandler('play', actions.resume);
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
      onTimeUpdate={(e) => {
        setTime(e.currentTarget.currentTime);
        actions.remember(e.currentTarget.currentTime);
      }}
      onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
      onEnded={actions.next}
      onPlaying={actions.recovered}
      onError={() => void actions.recover()}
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
