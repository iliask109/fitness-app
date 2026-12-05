import { InputHTMLAttributes, useEffect, useState } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min'> & {
  value: number;
  onChange: (n: number) => void;
  /** Smallest allowed value; an empty or smaller value becomes this when the field is left. */
  min?: number;
};

/**
 * A number field that can be cleared while typing: 0 shows as an empty field (with a "0" hint),
 * tapping it selects the number so typing replaces it, and the value is fixed up when the field is left.
 */
export default function NumberInput({ value, onChange, min = 0, ...rest }: Props) {
  const show = (n: number) => (n ? String(n) : '');
  const [text, setText] = useState(show(value));
  // Follow changes from outside (e.g. "+ Set" copies the last set) without fighting what is being typed.
  useEffect(() => { if (Number(text || 0) !== value) setText(show(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <input {...rest} type="number" min={min} value={text} placeholder={rest.placeholder ?? String(min)}
      onFocus={(e) => { e.target.select(); rest.onFocus?.(e); }}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const n = Number(t);
        if (t !== '' && Number.isFinite(n)) onChange(n);
        else if (t === '') onChange(min);
      }}
      onBlur={(e) => {
        const n = Number(text);
        if (text === '' || !Number.isFinite(n) || n < min) { onChange(min); setText(show(min)); }
        rest.onBlur?.(e);
      }} />
  );
}
