import { useEffect, useState, type FormEvent } from 'react';
import { adminService, mode } from '../../data';
import { DEMO_ADMIN } from '../../data/demo/backend';
import { toMessage } from '../../domain/errors';
import { DemoBadge, ErrorText, Loading } from '../../ui/components';
import { useBusy, useLoad } from '../../ui/hooks';
import { FamilyAdmin } from './FamilyAdmin';
import { IntroAdmin } from './IntroAdmin';
import { NoticeAdmin } from './NoticeAdmin';
import { LockContext, useLockState } from './shared';
import { StorageCard } from './StorageCard';
import { WeekAdmin } from './WeekAdmin';

export function AdminApp() {
  const [signedIn, setSignedIn] = useState<boolean>();
  const [error, setError] = useState('');
  useEffect(() => {
    adminService.restore().then(setSignedIn, (e) => {
      setError(toMessage(e));
      setSignedIn(false);
    });
  }, []);
  if (signedIn === undefined) return <Loading />;
  return signedIn ? <Dashboard onLogout={() => setSignedIn(false)} /> : <Login notice={error} onDone={() => setSignedIn(true)} />;
}

function Login({ notice, onDone }: { notice: string; onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, run } = useBusy();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await adminService.signIn(email, password);
      onDone();
    });
  };
  return (
    <main className="screen login">
      <h1>교사 로그인</h1>
      <p className="mute">자료를 올리고 가정 코드를 관리해요.</p>
      <form onSubmit={submit}>
        <label htmlFor="email">이메일</label>
        <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">비밀번호</label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <ErrorText>{error || notice}</ErrorText>
        <button className="btn primary wide" disabled={busy}>
          {busy ? '확인 중…' : '로그인'}
        </button>
      </form>
      {mode === 'demo' && (
        <p className="info">
          체험용 계정: {DEMO_ADMIN.email} / {DEMO_ADMIN.password}
        </p>
      )}
      <DemoBadge />
      <a className="link" href="#/">
        부모님 화면으로
      </a>
    </main>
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
        <span className="brand">교사 관리</span>
        <span>
          <a className="link subtle" href={locked ? undefined : '#/'} aria-disabled={locked}>
            부모 화면
          </a>
          <button className="link subtle" onClick={logout} disabled={locked}>
            로그아웃
          </button>
        </span>
      </div>
      <DemoBadge />
      <div className="segments" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} disabled={locked && tab !== t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <ErrorText onRetry={reload}>{error}</ErrorText>
      {tab === '가정 코드' ? (
        <FamilyAdmin />
      ) : tab === '인트로 사진' ? (
        <IntroAdmin />
      ) : !data ? (
        !error && <Loading />
      ) : tab === '공지' ? (
        <NoticeAdmin notices={data.notices} reload={reload} />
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
