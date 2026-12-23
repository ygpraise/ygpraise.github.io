import { createContext, useContext, useEffect, useState } from 'react';
import { toMessage } from '../../domain/errors';
import { useBusy } from '../../ui/hooks';
import { ErrorText } from '../../ui/components';
import { Icon } from '../../ui/icons';

/** 작업 중에는 탭·날짜 전환을 막고 페이지를 닫을 때 경고한다 */
export const LockContext = createContext({ locked: false, lock: () => () => {} });

export function useLockState() {
  const [count, setCount] = useState(0);
  const [lock] = useState(() => () => {
    setCount((n) => n + 1);
    return () => setCount((n) => n - 1);
  });
  const locked = count > 0;
  useEffect(() => {
    if (!locked) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [locked]);
  return { locked, lock };
}

/** 저장·삭제·업로드 공통: 중복 실행 방지, 진행률, 결과 메시지, 목록 새로고침 */
export function useAction(reload: () => unknown) {
  const { busy, error, run, setError } = useBusy();
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState('');
  const [failed, setFailed] = useState<{ names: string[]; retry: () => void }>();
  const { lock } = useContext(LockContext);
  useEffect(() => (busy ? lock() : undefined), [busy, lock]);

  const act = (task: () => Promise<unknown>, message = '저장했어요.') =>
    run(async () => {
      setDone('');
      setFailed(undefined);
      try {
        await task();
        setDone(message);
      } finally {
        setProgress(null);
        await reload(); // 일부만 성공했어도 화면은 실제 상태를 보여준다
      }
    });

  /** 여러 파일을 차례로 처리한다. 일부가 실패해도 계속하고, 실패한 것만 다시 시도할 수 있게 남긴다. */
  const each = <T,>(items: T[], name: (item: T) => string, task: (item: T, onProgress: (ratio: number) => void) => Promise<unknown>): Promise<boolean> =>
    act(async () => {
      const failures: { item: T; error: unknown }[] = [];
      for (const [i, item] of items.entries()) {
        setProgress(i / items.length);
        try {
          await task(item, (ratio) => setProgress((i + ratio) / items.length));
        } catch (error) {
          failures.push({ item, error });
        }
      }
      if (!failures.length) return;
      const rest = failures.map((f) => f.item);
      setFailed({ names: rest.map(name), retry: () => void each(rest, name, task) });
      throw new Error(
        `${items.length}개 중 ${items.length - rest.length}개를 올렸고 ${rest.length}개는 실패했어요. ${toMessage(failures[0].error)}`,
      );
    }, `${items.length}개를 올렸어요.`);

  const status = (
    <div aria-live="polite">
      <ErrorText>{error}</ErrorText>
      {failed && !busy && (
        <div className="info">
          <div>올리지 못한 파일: {failed.names.join(', ')}</div>
          <button type="button" className="btn small" onClick={failed.retry}>
            실패한 {failed.names.length}개 다시 올리기
          </button>
        </div>
      )}
      {progress !== null && (
        <div className="progress">
          <progress value={progress} max={1} />
          <span>올리는 중 {Math.round(progress * 100)}%</span>
        </div>
      )}
      {done && !busy && <p className="info">{done}</p>}
    </div>
  );
  return { busy, act, each, status, setError, setProgress };
}

export const confirmDelete = (what: string) => confirm(`${what}을(를) 삭제할까요? 되돌릴 수 없어요.`);

export function FilePicker({ label, accept, multiple, disabled, onFiles }: { label: string; accept: string; multiple?: boolean; disabled?: boolean; onFiles: (files: File[]) => void }) {
  // 파일 입력이 영역 전체를 덮어서 누르기와 끌어다 놓기를 모두 받는다
  return (
    <label className={`dropzone ${disabled ? 'disabled' : ''}`}>
      <span className="tile">
        <Icon name="upload" />
      </span>
      <b>{label}</b>
      <span className="hint" aria-hidden="true">
        눌러서 고르거나 파일을 끌어다 놓으세요
      </span>
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = ''; // 같은 파일을 다시 고를 수 있게 비운다
          if (files.length) onFiles(files);
        }}
      />
    </label>
  );
}

interface ThumbsProps {
  items: { id: string; url?: string }[];
  disabled: boolean;
  onDelete: (i: number) => void;
  onMove?: (from: number, to: number) => void;
}

export function Thumbs({ items, disabled, onDelete, onMove }: ThumbsProps) {
  return (
    <div className="grid">
      {items.map((item, i) => (
        <figure key={item.id}>
          <img src={item.url} alt={`사진 ${i + 1}`} loading="lazy" />
          {onMove && (
            <div className="move">
              <button className="btn small" disabled={disabled || i === 0} onClick={() => onMove(i, i - 1)} aria-label={`사진 ${i + 1} 앞으로 옮기기`}>
                <Icon name="left" size={16} />
              </button>
              <button className="btn small" disabled={disabled || i === items.length - 1} onClick={() => onMove(i, i + 1)} aria-label={`사진 ${i + 1} 뒤로 옮기기`}>
                <Icon name="right" size={16} />
              </button>
            </div>
          )}
          <button className="btn small danger" disabled={disabled} onClick={() => confirmDelete('이 사진') && onDelete(i)}>
            <Icon name="trash" size={14} />
            삭제
          </button>
        </figure>
      ))}
    </div>
  );
}
