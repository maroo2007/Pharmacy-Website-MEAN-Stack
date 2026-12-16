import { Component, input, model } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-quantity',
  imports: [Icon],
  template: `
    <button type="button" aria-label="One less" [disabled]="busy() || value() <= 1" (click)="value.set(value() - 1)">
      <app-icon name="minus" [size]="16" />
    </button>
    <output class="num" aria-live="polite"><span class="sr">Quantity </span>{{ value() }}</output>
    <button type="button" aria-label="One more" [disabled]="busy() || value() >= max()" (click)="value.set(value() + 1)">
      <app-icon name="plus" [size]="16" />
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--line);
      border-radius: var(--r);
      background: #fff;
    }
    button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: var(--r);
      color: var(--c-800);
    }
    button:hover:enabled {
      background: var(--c-100);
    }
    button:disabled {
      color: #a5adb3;
    }
    output {
      min-width: 28px;
      text-align: center;
      color: var(--c-900);
      font-weight: 600;
    }
  `,
})
export class Quantity {
  readonly value = model.required<number>();
  readonly max = input(99);
  readonly busy = input(false);
}
