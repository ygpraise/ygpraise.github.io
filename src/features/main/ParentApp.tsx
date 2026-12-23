import { useCallback, useEffect, useState } from 'react';
import { adminService, parentService } from '../../data';
import { toMessage } from '../../domain/errors';
import { PlayerProvider } from '../../player/PlayerContext';
import { ErrorText, Loading, Splash } from '../../ui/components';
import { useLoad } from '../../ui/hooks';
import { Intro } from '../intro/Intro';
import { Gate } from '../login/Gate';
import { MainScreen } from './MainScreen';

type Phase = 'checking' | 'login' | 'member' | 'failed';
const STALE_MS = 10 * 60_000; // 새 자료 반영 + 서명 URL(1시간) 만료 전 갱신
const ENDED = '코드 사용이 중지됐거나 로그인이 끝났어요. 다시 입력해 주세요.';

export function ParentApp() {
  const [phase, setPhase] = useState<Phase>('checking');
  // 방금 코드를 넣은 사람은 로그인 전에 이미 인트로를 봤다
  const [entered, setEntered] = useState(false);
  const [message, setMessage] = useState('');
  const [teacher, setTeacher] = useState(false);
  const check = useCallback(() => {
    setPhase('checking');
    parentService.restore().then(
      async (ok) => {
        if (ok) return setPhase('member');
        const signedIn = await adminService.restore().catch(() => false);
        // 주소 없이 앱을 연 선생님은 바로 관리 화면으로
        if (signedIn && !location.hash) return location.replace('#/admin');
        setTeacher(signedIn);
        setPhase('login');
      },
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

  if (phase === 'checking') return <Splash />;
  if (phase === 'failed')
    return (
      <main className="screen">
        <ErrorText onRetry={check}>{message}</ErrorText>
      </main>
    );
  if (phase === 'login')
    return (
      <Gate
        notice={message}
        other={teacher ? { href: '#/admin', label: '선생님 화면으로' } : undefined}
        onDone={(kind) => {
          if (kind === 'teacher') return void (location.hash = '#/admin');
          setEntered(true);
          setPhase('member');
        }}
      />
    );
  return <Member showIntro={!entered} onLeave={leave} />;
}

/** 인트로를 보여주는 동안에도 뒤에서 자료를 불러온다 */
function Member({ showIntro, onLeave }: { showIntro: boolean; onLeave: (notice?: string) => void }) {
  const [intro, setIntro] = useState(showIntro);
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
      <main className="screen">
        <Loading />
      </main>
    );
  return (
    <PlayerProvider>
      <MainScreen content={data} error={error} onReload={reload} onLogout={logout} />
    </PlayerProvider>
  );
}
