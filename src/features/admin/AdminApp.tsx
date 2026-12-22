import { useEffect, useState, type FormEvent } from 'react';
import { adminService, mode } from '../../data';
import { DEMO_ADMIN_CODE } from '../../data/demo/backend';
import { ADMIN_CODE_LENGTH, formatCode, isCode } from '../../domain/codes';
import { Check, CodeInput } from '../../ui/CodeFields';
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
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(false);
  const [visible, setVisible] = useState(false);
  const { busy, error, run } = useBusy();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await adminService.signIn(code, remember);
      onDone();
    });
  };
  return (
    <main className="screen login">
      <h1>선생님 로그인</h1>
      <p className="mute">{ADMIN_CODE_LENGTH}자리 선생님 코드를 입력해 주세요.</p>
      <form onSubmit={submit}>
        <CodeInput id="teacher-code" label="선생님 코드" length={ADMIN_CODE_LENGTH} value={code} onChange={setCode} secret={!visible} />
        <Check label="코드 보기" checked={visible} onChange={setVisible} />
        <Check label="이 기기에서 계속 로그인" checked={remember} onChange={setRemember} />
        <ErrorText>{error || notice}</ErrorText>
        <button className="btn primary wide" disabled={busy || !isCode(code, ADMIN_CODE_LENGTH)}>
          {busy ? '확인 중…' : '로그인'}
        </button>
      </form>
      {mode === 'demo' && <p className="info">체험용 선생님 코드: {formatCode(DEMO_ADMIN_CODE)}</p>}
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
        <span className="brand">선생님 관리</span>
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
