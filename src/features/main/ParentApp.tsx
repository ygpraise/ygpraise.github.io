import { useCallback, useEffect, useState } from 'react';
import { parentService } from '../../data';
import { toMessage } from '../../domain/errors';
import { PlayerProvider } from '../../player/PlayerContext';
import { ErrorText, Loading } from '../../ui/components';
import { useLoad } from '../../ui/hooks';
import { Intro } from '../intro/Intro';
import { CodeScreen } from '../login/CodeScreen';
import { MainScreen } from './MainScreen';

type Phase = 'checking' | 'login' | 'member' | 'failed';
const STALE_MS = 10 * 60_000; // 새 자료 반영 + 서명 URL(1시간) 만료 전 갱신
const ENDED = '코드 사용이 중지됐거나 로그인이 끝났어요. 다시 입력해 주세요.';

export function ParentApp() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [message, setMessage] = useState('');
  const check = useCallback(() => {
    setPhase('checking');
    parentService.restore().then(
      (ok) => setPhase(ok ? 'member' : 'login'),
      (e) => {
        setMessage(toMessage(e));
        setPhase('failed');
      },
    );
  }, []);
  useEffect(check, [check]);

  const leave = useCallback((notice = '') => {
    setMessage(notice);
    setPhase('login');
  }, []);

  if (phase === 'checking') return <Loading />;
  if (phase === 'failed')
    return (
      <main className="screen">
        <ErrorText onRetry={check}>{message}</ErrorText>
      </main>
    );
  if (phase === 'login') return <CodeScreen notice={message} onDone={() => setPhase('member')} />;
  return <Member onLeave={leave} />;
}

/** 인트로를 보여주는 동안 뒤에서 자료를 불러온다 */
function Member({ onLeave }: { onLeave: (notice?: string) => void }) {
  const [intro, setIntro] = useState(true);
  const { data, error, reload } = useLoad(parentService.loadContent);
  const done = useCallback(() => setIntro(false), []);

  useEffect(() => {
    let loadedAt = Date.now();
    const onVisible = async () => {
      if (document.visibilityState !== 'visible') return;
      // 코드가 중지됐는지 돌아올 때마다 확인한다. 네트워크 오류면 그대로 둔다.
      const ok = await parentService.restore().catch(() => true);
      if (!ok) return onLeave(ENDED);
      if (Date.now() - loadedAt > STALE_MS) {
        loadedAt = Date.now();
        await reload();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [onLeave, reload]);

  const logout = () => void parentService.signOut().finally(() => onLeave());

  if (intro) return <Intro onDone={done} />;
  if (!data)
    return error ? (
      <main className="screen">
        <ErrorText onRetry={reload}>{error}</ErrorText>
        <button className="link" onClick={logout}>
          로그아웃
        </button>
      </main>
    ) : (
      <Loading />
    );
  return (
    <PlayerProvider>
      <MainScreen content={data} error={error} onReload={reload} onLogout={logout} />
    </PlayerProvider>
  );
}
