import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import { Icon } from './icon';

/** A window over the page, or with `side` a panel from the right for longer forms. */
@Component({
  selector: 'app-modal',
  imports: [Icon],
  template: `
    <dialog
      #box
      [class.side]="side()"
      [attr.aria-label]="heading()"
      (cancel)="$event.preventDefault(); closed.emit()"
      (mousedown)="outside($event)"
    >
      @if (open()) {
        <div class="in">
          <header>
            @if (icon()) {
              <app-icon [name]="icon()" [size]="22" [stroke]="1.8" />
            }
            <h2>{{ heading() }}</h2>
            <button type="button" class="icon-btn" aria-label="Close" (click)="closed.emit()"><app-icon name="x" /></button>
          </header>
          <ng-content />
        </div>
      }
    </dialog>
  `,
  styles: `
    dialog {
      width: min(440px, calc(100vw - 24px));
      max-height: calc(100dvh - 24px);
      margin: auto;
      border-radius: var(--r);
      background: #fff;
      box-shadow: var(--shadow-modal);
      overflow: auto;
      opacity: 0;
      transform: translateY(14px);
      transition:
        opacity var(--fast),
        transform 280ms var(--ease),
        overlay 280ms allow-discrete,
        display 280ms allow-discrete;
    }
    dialog[open] {
      opacity: 1;
      transform: none;
    }
    dialog::backdrop {
      background: rgb(20 32 38 / 0);
      transition:
        background-color 280ms,
        overlay 280ms allow-discrete,
        display 280ms allow-discrete;
    }
    dialog[open]::backdrop {
      background: rgb(20 32 38 / 0.45);
    }
    .side {
      width: min(560px, 100vw);
      height: 100dvh;
      max-height: none;
      margin: 0 0 0 auto;
      border-radius: 0;
      transform: translateX(60px);
    }
    @starting-style {
      dialog[open] {
        opacity: 0;
        transform: translateY(14px);
      }
      dialog.side[open] {
        transform: translateX(60px);
      }
      dialog[open]::backdrop {
        background: rgb(20 32 38 / 0);
      }
    }
    .in {
      padding: 12px 22px 24px;
    }
    header {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 52px;
      margin-bottom: 8px;
    }
    header app-icon {
      color: var(--c-600);
    }
    header h2 {
      flex: 1;
      font-size: 19px;
    }
    header button {
      margin-right: -12px;
    }
  `,
})
export class Modal {
  readonly open = input.required<boolean>();
  readonly heading = input.required<string>();
  readonly icon = input('');
  readonly side = input(false);
  readonly closed = output();
  private box = viewChild.required<ElementRef<HTMLDialogElement>>('box');

  constructor() {
    effect(() => {
      const dialog = this.box().nativeElement;
      if (this.open() && !dialog.open) dialog.showModal();
      else if (!this.open() && dialog.open) dialog.close();
    });
  }

  protected outside(event: MouseEvent) {
    if (event.target === this.box().nativeElement) this.closed.emit();
  }
}
