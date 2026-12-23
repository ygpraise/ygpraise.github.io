import { useEffect, useRef, useState, type FormEvent } from 'react';
import { adminService, mode, parentService } from '../../data';
import { DEMO_ADMIN_CODE, DEMO_CODE } from '../../data/demo/backend';
import { CODE_LENGTH, codeKind, defaultRemember, formatCode, type CodeKind } from '../../domain/codes';
import { Check, CodeInput } from '../../ui/CodeFields';
import { DemoBadge, ErrorText } from '../../ui/components';
import { useBusy } from '../../ui/hooks';
import { Icon } from '../../ui/icons';
import { ChurchMark } from '../brand/ChurchMark';
import { signInByCode } from './signInByCode';

export interface SheetProps {
  notice?: string;
  /** 이미 로그인된 다른 화면으로 가는 길 */
  other?: { href: string; label: string };
  onDone: (kind: CodeKind) => void;
}

export function CodeSheet({ notice, other, onDone, open }: SheetProps & { open: boolean }) {
  const [code, setCode] = useState('');
  const [chosen, setChosen] = useState<boolean>();
  const [visible, setVisible] = useState(false);
  const [help, setHelp] = useState(false);
  const { busy, error, run } = useBusy();
  const sheet = useRef<HTMLElement>(null);
  // 화면 읽기 도구가 올라온 시트를 바로 읽게 한다. 이미 입력 중이면 그대로 둔다.
  useEffect(() => {
    if (open && !sheet.current?.contains(document.activeElement)) sheet.current?.focus({ preventScroll: true });
  }, [open]);

  const long = code.length > CODE_LENGTH;
  const remember = chosen ?? defaultRemember(code);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => onDone(await signInByCode({ parent: parentService, admin: adminService }, code, remember)));
  };

  return (
    <section ref={sheet} className="bottom-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1}>
      <span className="grabber" aria-hidden="true" />
      <h2 id="sheet-title">코드를 입력해 주세요</h2>
      {notice && <p className="info">{notice}</p>}
      <form onSubmit={submit}>
        <label htmlFor="code" className="sr-only">
          접속 코드
        </label>
        <div className="code-field">
          <CodeInput id="code" value={code} masked={long && !visible} onChange={setCode} />
          {long && (
            <button type="button" className="reveal" aria-label={visible ? '코드 가리기' : '코드 보기'} onClick={() => setVisible(!visible)}>
              <Icon name={visible ? 'eyeOff' : 'eye'} />
            </button>
          )}
        </div>
        <Check label="이 기기에서 계속 로그인" checked={remember} onChange={setChosen} />
        <ErrorText>{error}</ErrorText>
        <button className="btn love wide" disabled={busy || !codeKind(code)}>
          {busy ? '확인 중…' : '들어가기'}
        </button>
      </form>
      <div className="sheet-links">
        <button className="link subtle" onClick={() => setHelp(!help)} aria-expanded={help}>
          코드를 잊으셨나요?
        </button>
        {other && (
          <a className="link subtle" href={other.href}>
            {other.label}
          </a>
        )}
      </div>
      {help && <p className="info">찬양반 선생님께 말씀하시면 코드를 다시 알려 드려요.</p>}
      {mode === 'demo' && (
        <p className="info">
          체험용 가정 코드 <b>{formatCode(DEMO_CODE)}</b>
          <br />
          체험용 선생님 코드 <b>{formatCode(DEMO_ADMIN_CODE)}</b>
        </p>
      )}
      <DemoBadge />
      <ChurchMark />
    </section>
  );
}
