import type { CSSProperties, ReactNode } from 'react';
import { mode } from '../data';
import { Decor } from '../features/brand/Decor';
import { Emblem } from '../features/brand/Emblem';
import { Icon, type IconName } from './icons';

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

/** 로그인 확인처럼 아주 짧은 대기 */
export const Splash = () => (
  <div className="splash" role="status">
    <span className="pulse">
      <Emblem size={72} />
    </span>
    <span className="sr-only">불러오는 중…</span>
  </div>
);

export const Loading = () => (
  <div className="skeleton" role="status">
    <span className="sr-only">불러오는 중…</span>
    <i className="bone title" />
    <i className="bone hero" />
    <i className="bone" />
    <i className="bone" />
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="empty">
    <Emblem size={76} />
    <p>{children}</p>
  </div>
);

export const Heading = ({ kicker, title }: { kicker: string; title: string }) => (
  <header className="heading">
    <Decor />
    <Emblem size={52} />
    <div className="grow">
      <div className="kicker">{kicker}</div>
      <h1>{title}</h1>
    </div>
  </header>
);

export const CardTitle = ({ icon, children }: { icon: IconName; children: ReactNode }) => (
  <h2 className="card-title">
    <span className="tile">
      <Icon name={icon} size={20} />
    </span>
    {children}
  </h2>
);

interface SegmentsProps<T extends string> {
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  locked?: boolean;
  className?: string;
}

/** 선택 표시가 미끄러지는 구분 선택 */
export function Segments<T extends string>({ items, value, onChange, locked, className = '' }: SegmentsProps<T>) {
  const style = { '--count': items.length, '--index': items.findIndex(([key]) => key === value) } as CSSProperties;
  return (
    <div className={`segments ${className}`} role="tablist" style={style}>
      {items.map(([key, label]) => (
        <button key={key} role="tab" aria-selected={value === key} disabled={locked && value !== key} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export const DemoBadge = () =>
  mode === 'demo' ? <p className="demo">데모 모드 · 이 브라우저에만 저장되며 실제 보안이 아니에요</p> : null;
