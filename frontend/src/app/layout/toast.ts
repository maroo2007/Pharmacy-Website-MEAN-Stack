import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-toast',
  imports: [Icon],
  template: `
    <div role="status" aria-live="polite">
      @if (toasts.toast(); as t) {
        <p [class.bad]="t.kind === 'error'">
          <app-icon [name]="t.kind === 'error' ? 'circle-alert' : 'circle-check'" />
          {{ t.text }}
          <button type="button" aria-label="Close message" (click)="toasts.hide()"><app-icon name="x" [size]="18" /></button>
        </p>
      }
    </div>
  `,
  styles: `
    p {
      position: fixed;
      z-index: 60;
      bottom: 24px;
      left: 50%;
      display: flex;
      align-items: center;
      gap: 12px;
      width: max-content;
      max-width: calc(100vw - 24px);
      padding: 6px 6px 6px 16px;
      border-radius: var(--r);
      background: var(--c-900);
      color: #fff;
      font-size: 15px;
      box-shadow: var(--shadow-float);
      transform: translateX(-50%);
      animation: up 320ms var(--ease);
    }
    p.bad {
      background: #7f1730;
    }
    button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: var(--r-sm);
    }
    @keyframes up {
      from {
        opacity: 0;
        transform: translate(-50%, 16px);
      }
    }
  `,
})
export class Toast {
  protected toasts = inject(ToastService);
}
