import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

interface ApiErrorBody {
  error?: { code?: string; message?: string; fields?: Record<string, string> };
}

const body = (err: unknown) => (err instanceof HttpErrorResponse ? (err.error as ApiErrorBody | null)?.error : undefined);

/** A sentence that can be shown to the person. */
export function errorMessage(err: unknown): string {
  const message = body(err)?.message;
  if (message) return message;
  if (err instanceof HttpErrorResponse && (err.status === 0 || err.status >= 502)) {
    return "We can't reach the pharmacy right now. Check your connection and try again.";
  }
  return 'Something went wrong. Try again.';
}

export const isNotFound = (err: unknown) => err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400);

/** Puts the server's message on each wrong field. Returns the general message when no field matched. */
export function showErrors(form: FormGroup, err: unknown): string {
  let matched = false;
  for (const [name, message] of Object.entries(body(err)?.fields ?? {})) {
    const control = form.get(name);
    if (!control) continue;
    control.setErrors({ server: message });
    control.markAsTouched();
    matched = true;
  }
  return matched ? '' : errorMessage(err);
}

/** Marks every field and moves the keyboard to the first wrong one. */
export function showInvalid(form: FormGroup, root: HTMLElement) {
  form.markAllAsTouched();
  setTimeout(() => root.querySelector<HTMLElement>('input.ng-invalid, select.ng-invalid, textarea.ng-invalid')?.focus());
}
