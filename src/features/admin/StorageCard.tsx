import { useCallback } from 'react';
import { adminService } from '../../data';
import { CardTitle, ErrorText } from '../../ui/components';
import { useLoad } from '../../ui/hooks';
import { useAction } from './shared';

const LIMIT = 1024 ** 3; // 무료 요금제 1GB
const mb = (bytes: number) => `${(bytes / 1024 ** 2).toFixed(1)}MB`;

/** version이 바뀌면(자료 추가·삭제) 사용량을 다시 계산한다 */
export function StorageCard({ version }: { version: unknown }) {
  const usage = useCallback(() => adminService.storageUsage(), [version]);
  const { data, error, reload } = useLoad(usage);
  const { busy, act, status } = useAction(reload);
  return (
    <section className="card">
      <CardTitle icon="storage">저장 공간</CardTitle>
      <ErrorText onRetry={reload}>{error}</ErrorText>
      {data && (
        <>
          <progress className="usage" value={data.bytes} max={LIMIT} />
          <p className="mute">
            {mb(data.bytes)} / 1GB 사용 · 쓰지 않는 파일 {data.orphans.length}개
          </p>
        </>
      )}
      {status}
      <button className="btn wide" disabled={busy || !data?.orphans.length} onClick={() => confirm('어디에도 쓰이지 않는 파일을 지울까요?') && void act(() => adminService.cleanStorage(), '정리했어요.')}>
        정리
      </button>
    </section>
  );
}
