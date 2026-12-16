import { Component, computed, input } from '@angular/core';
import { OrderStatus, STATUS_LABEL } from '../core/models';
import { Icon } from './icon';

const STEPS: { status: OrderStatus; icon: string }[] = [
  { status: 'placed', icon: 'clipboard-list' },
  { status: 'preparing', icon: 'package' },
  { status: 'out_for_delivery', icon: 'truck' },
  { status: 'delivered', icon: 'house' },
];

@Component({
  selector: 'app-status',
  template: `<span
    class="badge"
    [class.bad]="status() === 'cancelled'"
    [class.warn]="status() === 'placed'"
    [class.plain]="status() === 'delivered'"
    >{{ label() }}</span
  >`,
})
export class StatusBadge {
  readonly status = input.required<OrderStatus>();
  protected label = computed(() => STATUS_LABEL[this.status()]);
}

@Component({
  selector: 'app-order-steps',
  imports: [Icon],
  template: `
    <ol>
      @for (s of steps; track s.status; let i = $index) {
        <li [class.done]="i <= at()" [attr.aria-current]="i === at() ? 'step' : null">
          <span class="dot"><app-icon [name]="s.icon" [size]="22" [stroke]="1.8" /></span>
          {{ labels[s.status] }}
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
    }
    li {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 8px;
      color: var(--ink-soft);
      font-size: 13px;
      text-align: center;
    }
    li + li::before {
      content: '';
      position: absolute;
      top: 23px;
      right: calc(50% + 30px);
      left: calc(-50% + 30px);
      height: 3px;
      border-radius: 2px;
      background: var(--line);
    }
    li.done + li.done::before {
      background: var(--c-500);
    }
    .dot {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--r-lg);
      background: #eef0f1;
    }
    .done {
      color: var(--c-900);
      font-weight: 600;
    }
    .done .dot {
      background: var(--c-200);
      color: var(--c-800);
    }
    [aria-current] .dot {
      background: var(--c-700);
      color: #fff;
    }
  `,
})
export class OrderSteps {
  readonly status = input.required<OrderStatus>();
  protected steps = STEPS;
  protected labels = STATUS_LABEL;
  protected at = computed(() => STEPS.findIndex((s) => s.status === this.status()));
}
