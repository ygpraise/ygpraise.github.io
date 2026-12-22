import type { ReactNode } from 'react';
import { mode } from '../data';

const PATHS = {
  play: <polygon points="7,4 20,12 7,20" fill="currentColor" stroke="none" />,
  pause: <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none" />,
  prev: <path d="M6 5v14M19 5l-10 7 10 7z" fill="currentColor" />,
  next: <path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor" />,
  note: (
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>
  ),
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
};

export const Icon = ({ name, size = 22 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {PATHS[name]}
  </svg>
);

export const ErrorText = ({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) =>
  children ? (
    <div className="error" role="alert">
      <span>{children}</span>
      {onRetry && (
        <button className="btn small" onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  ) : null;

export const Loading = () => (
  <div className="center" role="status">
    <span className="spinner" />
    <span className="mute">불러오는 중…</span>
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="empty">
    <span className="badge-circle small">
      <Icon name="note" size={28} />
    </span>
    <p>{children}</p>
  </div>
);

export const Heading = ({ kicker, title }: { kicker: string; title: string }) => (
  <header className="heading">
    <div className="kicker">{kicker}</div>
    <h1>{title}</h1>
  </header>
);

export const DemoBadge = () =>
  mode === 'demo' ? <p className="demo">데모 모드 · 이 브라우저에만 저장되며 실제 보안이 아니에요</p> : null;
