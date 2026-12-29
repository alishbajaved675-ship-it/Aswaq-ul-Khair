import React from 'react';
import { phoneMessage, sanitizePhone } from '../utils/validation';

export default function PhoneInput({ value, onChange, required = false, className = 'input-field', placeholder, ...props }) {
  const normalized = sanitizePhone(value);
  const displayValue = normalized || '03';
  const fullPlaceholder = String(placeholder || '03001234567').replace(/\D/g, '').slice(0, 11) || '03001234567';
  return (
    <input
      {...props}
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      className={className}
      required={required}
      minLength={required ? 11 : undefined}
      maxLength={11}
      pattern={required || normalized.length > 2 ? '03[0-9]{9}' : undefined}
      title={phoneMessage}
      placeholder={fullPlaceholder}
      value={displayValue}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '');
        const suffix = digits.startsWith('03') ? digits.slice(2) : digits.replace(/^0?3?/, '');
        onChange(suffix ? `03${suffix.slice(0, 9)}` : '');
      }}
    />
  );
}
