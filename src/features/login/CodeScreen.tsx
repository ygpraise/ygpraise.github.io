import { useState, type FormEvent } from 'react';
import { mode, parentService } from '../../data';
import { DEMO_CODE } from '../../data/demo/backend';
import { formatCode, isCode, normalizeCode } from '../../domain/codes';
import { DemoBadge, ErrorText, Icon } from '../../ui/components';
import { useBusy } from '../../ui/hooks';
import { ChurchMark } from '../brand/ChurchMark';

const MESSAGES = {
  invalid: '코드가 맞지 않아요. 다시 확인해 주세요.',
  rate_limited: '여러 번 틀려서 잠시 잠겼어요. 15분 뒤에 다시 시도해 주세요.',
};

export function CodeScreen({ notice, onDone }: { notice?: string; onDone: () => void }) {
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [help, setHelp] = useState(false);
  const { busy, error, run } = useBusy();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const result = await parentService.signIn(code, remember);
      if (result !== 'ok') throw new Error(MESSAGES[result]);
      onDone();
    });
  };

  return (
    <main className="screen login">
      <div className="hero">
        <span className="badge-circle">
          <Icon name="note" size={44} />
        </span>
        <p className="brand">유치부 찬양반</p>
      </div>
      <h1>
        우리 가정 코드를
        <br />
        입력해 주세요
      </h1>
      <p className="mute">선생님께 받은 8자리 코드를 입력하면 바로 볼 수 있어요.</p>
      {notice && <p className="info">{notice}</p>}
      <form onSubmit={submit}>
        <label htmlFor="code">가정 코드</label>
        <input id="code" className="code-input" autoComplete="one-time-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="ABCD-EFGH" value={formatCode(code)} onChange={(e) => setCode(normalizeCode(e.target.value))} />
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />이 기기에서 계속 로그인
        </label>
        <ErrorText>{error}</ErrorText>
        <button className="btn primary wide" disabled={busy || !isCode(code)}>
          {busy ? '확인 중…' : '들어가기'}
        </button>
      </form>
      <button className="link" onClick={() => setHelp(!help)} aria-expanded={help}>
        코드를 잊으셨나요?
      </button>
      {help && <p className="info">찬양반 선생님께 말씀하시면 코드를 다시 알려 드려요.</p>}
      {mode === 'demo' && <p className="info">체험용 가정 코드: {formatCode(DEMO_CODE)}</p>}
      <DemoBadge />
      <footer>
        <ChurchMark />
        <a className="link subtle" href="#/admin">
          교사용
        </a>
      </footer>
    </main>
  );
}
