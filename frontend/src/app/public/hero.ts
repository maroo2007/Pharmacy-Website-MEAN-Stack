import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../core/catalog.service';
import { Icon } from '../shared/icon';
import { Words } from '../shared/words';

interface Slide {
  heading: string;
  text: string;
  button: string;
  image: string;
  tone: 'deep' | 'warm' | 'cool';
  category?: string;
}

const SLIDES: Slide[] = [
  {
    heading: 'Order from the pharmacy. Pay when it reaches you.',
    text: 'Medicine, vitamins and everyday care, with cash on delivery on every order.',
    button: 'Shop all products',
    image: '/img/hero-everyday.webp',
    tone: 'deep',
  },
  {
    heading: 'Vitamins to keep by the kettle',
    text: 'Effervescent tubes and daily softgels.',
    button: 'See vitamins',
    image: '/img/hero-vitamins.webp',
    tone: 'warm',
    category: 'Vitamins',
  },
  {
    heading: 'Restock the first aid box',
    text: 'Bandages and the small things you only miss when you need them.',
    button: 'See first aid',
    image: '/img/hero-firstaid.webp',
    tone: 'cool',
    category: 'First Aid',
  },
];
const EVERY = 7000;

@Component({
  selector: 'app-hero',
  imports: [RouterLink, Icon, Words],
  host: {
    '(mouseenter)': 'hover.set(true)',
    '(mouseleave)': 'hover.set(false)',
    '(focusin)': 'hover.set(true)',
    '(focusout)': 'hover.set(false)',
  },
  template: `
    <section aria-roledescription="carousel" aria-label="Highlights">
      <div class="frame">
        @for (s of slides(); track s.heading; let i = $index) {
          <div
            class="slide"
            [class]="s.tone"
            [class.on]="i === at()"
            [inert]="i !== at()"
            role="group"
            aria-roledescription="slide"
            [attr.aria-label]="i + 1 + ' of ' + slides().length"
          >
            <div class="words">
              @if (i === 0) {
                <h1><app-words [text]="s.heading" /></h1>
              } @else {
                <h2><app-words [text]="s.heading" /></h2>
              }
              <p>{{ s.text }}</p>
              <a class="btn" routerLink="/products" [queryParams]="s.category ? { category: s.category } : {}">{{ s.button }}</a>
            </div>
            <img
              [src]="s.image"
              alt=""
              width="1020"
              height="850"
              [attr.fetchpriority]="i === 0 ? 'high' : null"
              [attr.loading]="i === 0 ? 'eager' : 'lazy'"
            />
          </div>
        }
        <button type="button" class="arrow prev" aria-label="Previous slide" (click)="go(at() - 1)">
          <app-icon name="chevron-left" [size]="30" [stroke]="1.5" />
        </button>
        <button type="button" class="arrow next" aria-label="Next slide" (click)="go(at() + 1)">
          <app-icon name="chevron-right" [size]="30" [stroke]="1.5" />
        </button>
      </div>
      <div class="dots">
        @for (s of slides(); track s.heading; let i = $index) {
          <button type="button" [attr.aria-label]="'Show slide ' + (i + 1)" [attr.aria-current]="i === at()" (click)="go(i)">
            <span></span>
          </button>
        }
        <button type="button" class="pause" [attr.aria-label]="paused() ? 'Play slides' : 'Pause slides'" (click)="paused.set(!paused())">
          <app-icon [name]="paused() ? 'play' : 'pause'" [size]="14" />
        </button>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .frame {
      position: relative;
      display: grid;
      border-radius: var(--r);
      overflow: hidden;
    }
    .slide {
      grid-area: 1 / 1;
      display: grid;
      grid-template-columns: 1fr 1.08fr;
      align-items: center;
      min-height: 412px;
      padding: 24px 12px 24px 58px;
      visibility: hidden;
      opacity: 0;
      transition:
        opacity 500ms,
        visibility 500ms;
    }
    .slide.on {
      visibility: visible;
      opacity: 1;
    }
    .deep {
      background: radial-gradient(ellipse 60% 75% at 72% 46%, var(--c-600), var(--c-800) 60%, var(--c-900));
      color: #fff;
    }
    .warm {
      background: radial-gradient(ellipse 60% 75% at 72% 46%, #fff1dc, #ffdcae 75%);
      color: #5c3500;
    }
    .cool {
      background: radial-gradient(ellipse 60% 75% at 72% 46%, #fff, var(--c-200) 80%);
      color: var(--c-900);
    }
    .words {
      position: relative;
      z-index: 1;
      display: grid;
      justify-items: start;
      gap: 14px;
      padding-block: 24px;
    }
    h1,
    h2 {
      color: inherit;
      font-size: clamp(25px, 2.5vw, 33px);
      font-weight: 700;
      line-height: 1.22;
      letter-spacing: -0.01em;
    }
    p {
      max-width: 34ch;
      font-size: 16px;
    }
    .btn {
      margin-top: 8px;
    }
    .deep .btn {
      background: #fff;
      color: var(--c-900);
    }
    .deep .btn:hover {
      background: var(--c-200);
    }
    .warm .btn {
      background: #8a4b00;
    }
    .warm .btn:hover {
      background: #5c3500;
    }
    .slide img {
      width: 100%;
      max-height: 400px;
      object-fit: contain;
    }
    /* The heading comes first, then the text, the button and the picture. A hidden slide keeps still. */
    .slide.on .words p,
    .slide.on .btn {
      animation: follow 700ms 260ms var(--ease) backwards;
    }
    .slide.on .btn {
      animation-delay: 360ms;
    }
    .slide.on img {
      animation: set-down 1100ms 80ms var(--ease) backwards;
    }
    .slide:not(.on) ::ng-deep .word > span {
      animation: none;
    }
    @keyframes follow {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
    }
    @keyframes set-down {
      from {
        opacity: 0;
        transform: translateY(-14px) scale(0.975);
      }
    }
    .arrow {
      position: absolute;
      top: calc(50% - 24px);
      z-index: 2;
      display: grid;
      place-items: center;
      width: 44px;
      height: 48px;
      border-radius: var(--r);
      color: #fff;
      mix-blend-mode: difference;
    }
    .prev {
      left: 4px;
    }
    .next {
      right: 4px;
    }
    .dots {
      display: flex;
      align-items: center;
      margin: 2px 0 -8px;
    }
    .dots button {
      display: grid;
      align-items: center;
      width: 34px;
      height: 28px;
      padding-right: 5px;
    }
    .dots span {
      height: 3px;
      border-radius: 2px;
      background: var(--c-300);
      transition: background-color var(--fast);
    }
    .dots [aria-current='true'] span {
      background: var(--c-700);
    }
    .dots .pause {
      width: 28px;
      justify-items: center;
      padding: 0;
      color: var(--c-800);
    }
    @media (max-width: 760px) {
      .slide {
        grid-template-columns: 1fr;
        align-content: space-between;
        min-height: 480px;
        padding: 22px 20px 12px;
      }
      .words {
        gap: 10px;
        padding: 0;
      }
      .slide img {
        max-height: 250px;
      }
      .arrow {
        display: none;
      }
      .dots button {
        width: 44px;
        height: 32px;
      }
    }
  `,
})
export class Hero {
  private catalog = inject(CatalogService);
  protected slides = computed(() => {
    const names = this.catalog.categories().map((c) => c.name);
    return SLIDES.filter((s) => !s.category || names.includes(s.category));
  });
  protected at = signal(0);
  protected hover = signal(false);
  protected paused = signal(matchMedia('(prefers-reduced-motion: reduce)').matches);

  constructor() {
    const timer = setInterval(() => {
      if (!this.paused() && !this.hover() && !document.hidden) this.go(this.at() + 1);
    }, EVERY);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected go(index: number) {
    const n = this.slides().length;
    this.at.set((index + n) % n);
  }
}
