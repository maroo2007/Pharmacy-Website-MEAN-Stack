import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Icon } from './icon';

/** A row that scrolls sideways. Arrows show only when there is more to see. */
@Component({
  selector: 'app-carousel',
  imports: [Icon],
  template: `
    <div class="track" #track tabindex="0" role="group" [attr.aria-label]="label()" (scroll)="measure()"><ng-content /></div>
    @if (canBack()) {
      <button type="button" class="back" [attr.aria-label]="'Previous: ' + label()" (click)="move(-1)">
        <app-icon name="chevron-left" />
      </button>
    }
    @if (canNext()) {
      <button type="button" class="next" [attr.aria-label]="'Next: ' + label()" (click)="move(1)"><app-icon name="chevron-right" /></button>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    .track {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: calc((100% - (var(--show, 4) - 1) * var(--gap, 14px)) / var(--show, 4));
      gap: var(--gap, 14px);
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
      scrollbar-width: none;
    }
    .track::-webkit-scrollbar {
      display: none;
    }
    :host ::ng-deep .track > * {
      scroll-snap-align: start;
      min-width: 0;
    }
    button {
      position: absolute;
      top: calc(50% - 22px);
      z-index: 2;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: var(--r-lg);
      background: #fff;
      color: var(--c-900);
      box-shadow: var(--shadow-float);
      transition: background-color var(--fast);
    }
    button:hover {
      background: var(--c-150);
    }
    .back {
      left: -18px;
    }
    .next {
      right: -18px;
    }
    @media (max-width: 760px) {
      .back {
        left: -8px;
      }
      .next {
        right: -8px;
      }
    }
  `,
})
export class Carousel {
  readonly label = input.required<string>();
  private track = viewChild.required<ElementRef<HTMLElement>>('track');
  protected canBack = signal(false);
  protected canNext = signal(false);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.track().nativeElement;
      const resize = new ResizeObserver(() => this.measure());
      const content = new MutationObserver(() => this.measure());
      resize.observe(el);
      content.observe(el, { childList: true });
      destroy.onDestroy(() => {
        resize.disconnect();
        content.disconnect();
      });
    });
  }

  protected measure() {
    const el = this.track().nativeElement;
    this.canBack.set(el.scrollLeft > 4);
    this.canNext.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }

  protected move(direction: 1 | -1) {
    const el = this.track().nativeElement;
    el.scrollBy({ left: direction * el.clientWidth * 0.75 });
  }
}
