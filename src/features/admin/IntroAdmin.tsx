import { adminService } from '../../data';
import { resizeImage } from '../../media/image';
import { ErrorText, Loading } from '../../ui/components';
import { useLoad } from '../../ui/hooks';
import { FilePicker, Thumbs, useAction } from './shared';

export function IntroAdmin() {
  const { data, error, reload } = useLoad(adminService.listIntro);
  const { busy, act, each, status } = useAction(reload);
  return (
    <section className="card">
      <h2>인트로 사진</h2>
      <p className="mute">사진은 크기를 줄여서 올라가고(촬영 위치 정보는 지워져요) 로그인한 가정에만 보여요. 한 장에 3.5초씩 모두 보여주니 12장 안팎을 권장해요.</p>
      <ErrorText onRetry={reload}>{error}</ErrorText>
      {!data && !error && <Loading />}
      {data && <Thumbs items={data} disabled={busy} onDelete={(i) => void act(() => adminService.deleteIntro(data[i]), '삭제했어요.')} />}
      {status}
      <FilePicker label="사진 고르기 (여러 장 가능)" accept="image/*" multiple disabled={busy} onFiles={(files) => void each(files, (file) => file.name, async (file, onProgress) => adminService.addIntro(await resizeImage(file, 1200), onProgress))} />
    </section>
  );
}
