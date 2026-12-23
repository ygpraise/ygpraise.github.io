import { useEffect, useState } from 'react';
import { adminService, parentService } from '../../data';
import { toMessage } from '../../domain/errors';
import { DemoBadge, ErrorText, Loading, Segments, Splash } from '../../ui/components';
import { useLoad } from '../../ui/hooks';
import { Icon } from '../../ui/icons';
import { Emblem } from '../brand/Emblem';
import { Gate } from '../login/Gate';
import { FamilyAdmin } from './FamilyAdmin';
import { IntroAdmin } from './IntroAdmin';
import { NoticeAdmin } from './NoticeAdmin';
import { LockContext, useLockState } from './shared';
import { StorageCard } from './StorageCard';
import { WeekAdmin } from './WeekAdmin';

type Session = { signedIn: boolean; parent?: boolean; error?: string };

/** #/admin: 선생님이면 관리 화면, 아니면 공용 코드 화면 */
export function AdminApp() {
  const [session, setSession] = useState<Session>();
  useEffect(() => {
    const restore = async (): Promise<Session> => {
      const [signedIn, error] = await adminService.restore().then(
        (ok) => [ok, ''] as const,
        (e) => [false, toMessage(e)] as const,
      );
      return { signedIn, error, parent: !signedIn && (await parentService.restore().catch(() => false)) };
    };
    void restore().then(setSession);
  }, []);
  if (!session) return <Splash />;
  if (session.signedIn) return <Dashboard onLogout={() => setSession({ signedIn: false })} />;
  return (
    <Gate
      notice={session.error}
      other={session.parent ? { href: '#/', label: '부모 화면으로' } : undefined}
      onDone={(kind) => (kind === 'teacher' ? setSession({ signedIn: true }) : (location.hash = '#/'))}
    />
  );
}

const TABS = ['주차 자료', '공지', '가정 코드', '인트로 사진'] as const;

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('주차 자료');
  const { data, error, reload } = useLoad(adminService.loadContent);
  const logout = () => void adminService.signOut().finally(onLogout);
  const lockState = useLockState();
  const { locked } = lockState;
  return (
    <LockContext.Provider value={lockState}>
    <main className="screen admin">
      <div className="topbar">
        <span className="brand">
          <Emblem size={28} />
          선생님 관리
        </span>
        <span>
          <a className="link subtle" href={locked ? undefined : '#/'} aria-disabled={locked}>
            부모 화면
          </a>
          <button className="link subtle" onClick={logout} disabled={locked}>
            <Icon name="logout" size={16} />
            로그아웃
          </button>
        </span>
      </div>
      <DemoBadge />
      <Segments className="sticky" items={TABS.map((t) => [t, t] as const)} value={tab} onChange={setTab} locked={locked} />
      <ErrorText onRetry={reload}>{error}</ErrorText>
      {tab === '가정 코드' ? (
        <FamilyAdmin />
      ) : tab === '인트로 사진' ? (
        <IntroAdmin />
      ) : !data ? (
        !error && <Loading />
      ) : tab === '공지' ? (
        <NoticeAdmin notices={data.notices} imagesMissing={data.noticeImagesMissing} reload={reload} />
      ) : (
        <>
          <WeekAdmin content={data} reload={reload} />
          <StorageCard version={data} />
        </>
      )}
    </main>
    </LockContext.Provider>
  );
}
