import { ADMIN_CODE_LENGTH, caretAfterFormat, formatCode, normalizeCode } from '../domain/codes';
import { Icon } from './icons';

const CAN_MASK_TEXT = typeof CSS !== 'undefined' && CSS.supports('-webkit-text-security', 'disc');

interface Props {
  id: string;
  value: string;
  masked: boolean;
  onChange: (code: string) => void;
}

/** 4자씩 묶어 보여주면서 커서와 붙여넣기는 그대로 둔다 */
export const CodeInput = ({ id, value, masked, onChange }: Props) => (
  <input
    id={id}
    className={masked ? 'code-input masked' : 'code-input'}
    // 입력 중에 type을 바꾸면 모바일 키보드가 바뀌므로 가능한 곳에서는 CSS로 가린다
    type={masked && !CAN_MASK_TEXT ? 'password' : 'text'}
    autoComplete="off"
    autoCapitalize="characters"
    autoCorrect="off"
    spellCheck={false}
    placeholder="ABCD-2345"
    value={formatCode(value)}
    onChange={(e) => {
      const input = e.target;
      const next = normalizeCode(input.value, ADMIN_CODE_LENGTH);
      const caret = caretAfterFormat(input.value, input.selectionStart ?? input.value.length);
      input.value = formatCode(next);
      input.setSelectionRange(caret, caret);
      onChange(next);
    }}
  />
);

export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className="check">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="box">
      <Icon name="check" size={16} />
    </span>
    {label}
  </label>
);
