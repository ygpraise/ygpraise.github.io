import { useState } from 'react';
import { useBusy } from '../../ui/hooks';
import { ErrorText } from '../../ui/components';

/** 저장·삭제·업로드 공통: 중복 실행 방지, 진행률, 결과 메시지, 목록 새로고침 */
export function useAction(reload: () => unknown) {
  const { busy, error, run, setError } = useBusy();
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState('');

  const act = (task: () => Promise<unknown>, message = '저장했어요.') =>
    run(async () => {
      setDone('');
      try {
        await task();
        setDone(message);
      } finally {
        setProgress(null);
        await reload(); // 일부만 성공했어도 화면은 실제 상태를 보여준다
      }
    });

  /** 여러 파일을 차례로 처리하며 전체 진행률을 보여준다 */
  const each = <T,>(items: T[], task: (item: T, onProgress: (ratio: number) => void, i: number) => Promise<unknown>) =>
    act(async () => {
      for (const [i, item] of items.entries()) {
        setProgress(i / items.length);
        await task(item, (ratio) => setProgress((i + ratio) / items.length), i);
      }
    }, `${items.length}개를 올렸어요.`);

  const status = (
    <div aria-live="polite">
      <ErrorText>{error}</ErrorText>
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
  return (
    <label className={`btn yellow wide file ${disabled ? 'disabled' : ''}`}>
      {label}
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

export function Thumbs({ items, disabled, onDelete }: { items: { id: string; url?: string }[]; disabled: boolean; onDelete: (i: number) => void }) {
  return (
    <div className="grid">
      {items.map((item, i) => (
        <figure key={item.id}>
          <img src={item.url} alt={`사진 ${i + 1}`} loading="lazy" />
          <button className="btn small danger" disabled={disabled} onClick={() => confirmDelete('이 사진') && onDelete(i)}>
            삭제
          </button>
        </figure>
      ))}
    </div>
  );
}
