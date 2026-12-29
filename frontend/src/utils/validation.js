export const passwordChecks = (password = '') => [
  { label: 'At least 8 characters', valid: password.length >= 8 },
  { label: 'One uppercase letter', valid: /[A-Z]/.test(password) },
  { label: 'One lowercase letter', valid: /[a-z]/.test(password) },
  { label: 'One number', valid: /[0-9]/.test(password) },
  { label: 'One special character', valid: /[^A-Za-z0-9]/.test(password) },
];

export const isStrongPassword = (password) =>
  passwordChecks(password).every((check) => check.valid);

export const passwordPattern =
  '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}';

export const phonePattern = '03[0-9]{9}';
export const phoneMessage = 'Enter the 9 digits after 03.';
export const sanitizePhone = (value = '') => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('03') ? digits.slice(0, 11) : `03${digits}`.slice(0, 11);
};
export const isValidPhone = (value = '') => /^03[0-9]{9}$/.test(value);

export const todayIso = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
};
