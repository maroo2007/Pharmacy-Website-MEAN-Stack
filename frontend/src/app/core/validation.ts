import { AbstractControl, ValidatorFn, Validators } from '@angular/forms';

/** The same rules as the API, so most mistakes show before anything is sent. */
export const PHONE = Validators.pattern(/^\s*\+?[0-9][0-9 -]{6,18}[0-9]\s*$/);
export const PHONE_HINT = 'Use digits, like +20 100 123 4567';
export const PASSWORD = [Validators.required, Validators.minLength(8), Validators.maxLength(72)];

/** Spaces alone do not count as filled in. */
export const filled: ValidatorFn = (c: AbstractControl) => (String(c.value ?? '').trim() ? null : { required: true });
