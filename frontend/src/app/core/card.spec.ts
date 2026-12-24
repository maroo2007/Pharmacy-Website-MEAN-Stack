import { FormControl } from '@angular/forms';
import { cardBrand, cardExpiry, cardNumber, formatExpiry, formatNumber } from './card';

const ok = (validator: typeof cardNumber, value: string) => validator(new FormControl(value)) === null;
const inMonths = (n: number) => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + n, 1);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
};

describe('card fields', () => {
  it.each([
    ['4', 'visa'],
    ['5105', 'mastercard'],
    ['2221', 'mastercard'],
    ['2720', 'mastercard'],
    ['2721', ''],
    ['22', ''],
    ['6011', ''],
    ['', ''],
  ])('reads the brand of "%s"', (value, brand) => expect(cardBrand(value)).toBe(brand));

  it('groups the number and drops everything else', () => {
    expect(formatNumber('4242-4242 4242x4242')).toBe('4242 4242 4242 4242');
    expect(formatNumber('4242')).toBe('4242');
    expect(formatNumber('٤٢٤٢٤')).toBe('4242 4');
  });

  it.each([
    ['1', '1'],
    ['9', '09'],
    ['1/', '01/'],
    ['12/', '12/'],
    ['1228', '12/28'],
    ['12/2028', '12/28'],
    ['9/28', '09/28'],
  ])('writes "%s" as "%s"', (value, date) => expect(formatExpiry(value)).toBe(date));

  it('checks the number', () => {
    expect(ok(cardNumber, '4242 4242 4242 4242')).toBe(true);
    expect(ok(cardNumber, '4242 4242 4242 4241')).toBe(false);
    expect(ok(cardNumber, '4242 4242')).toBe(false);
    expect(ok(cardNumber, '0000 0000 0000 0000')).toBe(false);
  });

  it('accepts this month and refuses the last one', () => {
    expect(ok(cardExpiry, inMonths(0))).toBe(true);
    expect(ok(cardExpiry, inMonths(-1))).toBe(false);
    expect(ok(cardExpiry, '13/40')).toBe(false);
    expect(ok(cardExpiry, '12/')).toBe(false);
  });
});
