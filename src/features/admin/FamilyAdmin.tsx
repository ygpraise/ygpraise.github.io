import { useState, type FormEvent } from 'react';
import { adminService, mode } from '../../data';
import { formatCode, shareText } from '../../domain/codes';
import type { Family } from '../../domain/types';
import { CardTitle, ErrorText, Loading } from '../../ui/components';
import { Icon } from '../../ui/icons';
import { useLoad } from '../../ui/hooks';
import { useAction } from './shared';

export function FamilyAdmin() {
  const { data, error, reload } = useLoad(adminService.listFamilies);
  const { busy, act, status } = useAction(reload);
  const [label, setLabel] = useState('');
  const [copied, setCopied] = useState('');

  const create = (e: FormEvent) => {
    e.preventDefault();
    void act(async () => {
      await adminService.createFamily(label);
      setLabel('');
    }, '코드를 만들었어요.');
  };
  const copy = async (family: Family) => {
    if (mode === 'demo')
      return setCopied('데모 코드는 이 브라우저에서만 통해요. 부모님께 보내지 마세요. Supabase를 연결한 뒤에 안내할 수 있어요.');
    const text = shareText(family.label, family.code, location.origin + location.pathname);
    try {
      await navigator.clipboard.writeText(text);
      setCopied('안내 문구를 복사했어요. 카톡에 붙여 넣으세요.');
    } catch {
      prompt('아래 문구를 복사해 주세요.', text);
    }
  };
  const rename = (family: Family) => {
    const next = prompt('새 가정 이름', family.label);
    if (next !== null) void act(() => adminService.renameFamily(family.id, next), '이름을 바꿨어요.');
  };
  const revoke = (family: Family) => {
    if (confirm(`${family.label} 코드를 중지할까요? 이 코드로 들어온 기기는 더 이상 볼 수 없어요.`))
      void act(() => adminService.revokeFamily(family.id), '코드를 중지했어요.');
  };

  return (
    <>
      <form className="card" onSubmit={create}>
        <CardTitle icon="users">새 가정 코드</CardTitle>
        <label htmlFor="family">가정 이름</label>
        <input id="family" placeholder="예: 하준이네" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn primary wide" disabled={busy}>
          코드 만들기
        </button>
        {status}
        {copied && <p className="info">{copied}</p>}
      </form>
      <ErrorText onRetry={reload}>{error}</ErrorText>
      {!data && !error && <Loading />}
      {data?.map((f) => (
        <article className={`card ${f.revoked ? 'revoked' : ''}`} key={f.id}>
          <div className="between">
            <b>{f.label}</b>
            {f.revoked && <span className="chip love">중지됨</span>}
          </div>
          <div className="family-code">{formatCode(f.code)}</div>
          {!f.revoked && (
            <div className="actions">
              <button className="btn small primary" onClick={() => void copy(f)}>
                <Icon name="copy" size={14} />
                안내 복사
              </button>
              <button className="btn small" disabled={busy} onClick={() => rename(f)}>
                이름 변경
              </button>
              <button className="btn small danger" disabled={busy} onClick={() => revoke(f)}>
                사용 중지
              </button>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
