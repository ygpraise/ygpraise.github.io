import { adminService } from '../../data';
import { resizeImage } from '../../media/image';
import { CardTitle, ErrorText, Loading } from '../../ui/components';
import { useLoad } from '../../ui/hooks';
import { FilePicker, Thumbs, useAction } from './shared';

export function IntroAdmin() {
  const { data, error, reload } = useLoad(adminService.listIntro);
  const { busy, act, each, status } = useAction(reload);
  return (
    <section className="card">
      <CardTitle icon="image">인트로 사진</CardTitle>
      <p className="info warn">여기 올린 사진은 주소를 아는 누구나 볼 수 있어요. 아이 사진은 보호자 동의를 받은 것만 올려 주세요.</p>
      <p className="mute">첫 화면에 순서대로 2초씩 보여요. 크기를 줄여서 올라가고 촬영 위치 정보는 지워져요. 5장 안팎을 권장해요.</p>
      <ErrorText onRetry={reload}>{error}</ErrorText>
      {!data && !error && <Loading />}
      {data && (
        <Thumbs
          items={data}
          disabled={busy}
          onDelete={(i) => void act(() => adminService.deleteIntro(data[i]), '삭제했어요.')}
          onMove={(from, to) => void act(() => adminService.moveIntro(data, from, to), '순서를 바꿨어요.')}
        />
      )}
      {status}
      <FilePicker label="사진 고르기 (여러 장 가능)" accept="image/*" multiple disabled={busy} onFiles={(files) => void each(files, (file) => file.name, async (file, onProgress) => adminService.addIntro(await resizeImage(file, 1200), onProgress))} />
    </section>
  );
}
