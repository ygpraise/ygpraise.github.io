import { formatCode, normalizeCode } from '../domain/codes';

interface Props {
  id: string;
  label: string;
  length: number;
  value: string;
  onChange: (code: string) => void;
  secret?: boolean;
}

export const CodeInput = ({ id, label, length, value, onChange, secret }: Props) => (
  <>
    <label htmlFor={id}>{label}</label>
    <input
      id={id}
      className="code-input"
      type={secret ? 'password' : 'text'}
      autoComplete={secret ? 'current-password' : 'one-time-code'}
      autoCapitalize="characters"
      autoCorrect="off"
      spellCheck={false}
      placeholder={formatCode('ABCDEFGHJKMN'.slice(0, length))}
      value={formatCode(value)}
      onChange={(e) => onChange(normalizeCode(e.target.value, length))}
    />
  </>
);

export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className="check">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);
