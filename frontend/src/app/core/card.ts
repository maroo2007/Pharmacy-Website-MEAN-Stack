import { AbstractControl, ValidatorFn } from '@angular/forms';

/** Helpers for the card fields. Everything here runs in the browser and nothing is sent. */
export type CardBrand = 'visa' | 'mastercard' | '';

/** Only the digits. Arabic numerals from an Arabic keyboard count too. */
export const digits = (value: string) => value.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/\D/g, '');

export function cardBrand(value: string): CardBrand {
  const n = digits(value);
  if (n.startsWith('4')) return 'visa';
  const four = Number(n.slice(0, 4).padEnd(4, '0'));
  if (/^5[1-5]/.test(n) || (n.length >= 4 && four >= 2221 && four <= 2720)) return 'mastercard';
  return '';
}

export const formatNumber = (value: string) =>
  digits(value)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

/** Any way of writing a date, like 9/28 or 09/2028, becomes MM/YY. */
export function formatExpiry(value: string): string {
  let n = digits(value);
  if (/^[2-9]/.test(n) || (n.length === 1 && value.trimEnd().endsWith('/'))) n = '0' + n;
  if (n.length === 6 && n.slice(2, 4) === '20') n = n.slice(0, 2) + n.slice(4);
  n = n.slice(0, 4);
  if (n.length > 2) return `${n.slice(0, 2)}/${n.slice(2)}`;
  return n.length === 2 && value.trimEnd().endsWith('/') ? `${n}/` : n;
}

export const formatCode = (value: string) => digits(value).slice(0, 4);

/** The Luhn check: it catches a mistyped digit before a bank ever sees the number. */
function luhn(n: string) {
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2) d = d > 4 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

const check =
  (key: string, ok: (value: string) => boolean): ValidatorFn =>
  (c: AbstractControl<string>) =>
    !c.value || ok(c.value) ? null : { [key]: true };

export const cardNumber = check('cardNumber', (v) => {
  const n = digits(v);
  return n.length >= 13 && n.length <= 19 && !/^0+$/.test(n) && luhn(n);
});

export const cardCode = check('cardCode', (v) => /^\d{3,4}$/.test(v));

/** A card works until the last day of the month printed on it. */
export const cardExpiry = check('cardExpiry', (v) => {
  const [, month, year] = /^(\d\d)\/(\d\d)$/.exec(v) ?? [];
  if (!month || +month < 1 || +month > 12) return false;
  const now = new Date();
  const months = (2000 + +year - now.getFullYear()) * 12 + +month - (now.getMonth() + 1);
  return months >= 0 && months <= 240;
});
