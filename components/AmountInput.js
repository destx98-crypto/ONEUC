'use client';
import { useRef, useLayoutEffect } from 'react';
import { fmtInputAmount } from '../lib/budget';

/**
 * Pul summasini kiritishda raqamlarni avtomatik orasi ochilgan holda formatlaydi:
 * 50000 -> 50 000, 11000000 -> 11 000 000.
 * Kursor joylashuvini saqlab qoladi, adashishlarni kamaytiradi.
 */
export default function AmountInput({ value, onChange, className = 'input num', placeholder = '0', autoFocus = false, ...rest }) {
  const inputRef = useRef(null);
  const caretDigitsRef = useRef(null);

  const formatted = fmtInputAmount(value);

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || caretDigitsRef.current === null) return;
    const targetDigits = caretDigitsRef.current;
    caretDigitsRef.current = null;

    if (targetDigits <= 0) {
      el.setSelectionRange(0, 0);
      return;
    }

    let seen = 0;
    let pos = formatted.length;
    for (let i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) {
        seen += 1;
        if (seen === targetDigits) {
          pos = i + 1;
          break;
        }
      }
    }
    try {
      el.setSelectionRange(pos, pos);
    } catch {
      // ignore selection errors on unsupported input modes
    }
  }, [formatted]);

  const handleChange = (e) => {
    const raw = e.target.value;
    const selStart = e.target.selectionStart ?? raw.length;
    const digitsBefore = raw.slice(0, selStart).replace(/[^\d]/g, '').length;
    caretDigitsRef.current = digitsBefore;
    onChange(fmtInputAmount(raw));
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={className}
      placeholder={placeholder}
      autoFocus={autoFocus}
      value={formatted}
      onChange={handleChange}
      {...rest}
    />
  );
}
