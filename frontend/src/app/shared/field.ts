import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';

/** A label, its input and its error. The input goes inside and needs the same id as `for`. */
@Component({
  selector: 'app-field',
  template: `
    <label [attr.for]="for()">
      {{ label() }}
      @if (optional()) {
        <span>(optional)</span>
      }
    </label>
    <ng-content />
    @if (error(); as e) {
      <p class="error" role="alert">{{ e }}</p>
    } @else if (hint()) {
      <p class="hint">{{ hint() }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    label {
      display: block;
      margin-bottom: 6px;
      color: var(--c-900);
      font-size: 14px;
      font-weight: 600;
    }
    label span {
      color: var(--ink-soft);
      font-weight: 400;
    }
    p {
      margin-top: 6px;
      font-size: 13px;
    }
    .error {
      color: var(--bad);
      font-weight: 500;
    }
    .hint {
      color: var(--ink-soft);
    }
  `,
})
export class Field {
  readonly label = input.required<string>();
  readonly for = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly hint = input('');
  readonly optional = input(false);
  /** What to say when the value has the wrong shape. */
  readonly invalid = input('Check this value');

  private state = toSignal(
    toObservable(this.control).pipe(
      switchMap((c) =>
        c.events.pipe(
          startWith(null),
          map(() => ({ touched: c.touched, errors: c.errors })),
        ),
      ),
    ),
  );

  protected error = computed(() => {
    const s = this.state();
    if (!s?.touched || !s.errors) return '';
    const e = s.errors;
    if (e['server']) return e['server'] as string;
    if (e['required']) return `Fill in ${this.label().toLowerCase()}`;
    if (e['email']) return 'Enter a valid email, like name@example.com';
    if (e['minlength']) return `Use at least ${e['minlength'].requiredLength} characters`;
    if (e['maxlength']) return `Use ${e['maxlength'].requiredLength} characters or fewer`;
    return this.invalid();
  });
}
