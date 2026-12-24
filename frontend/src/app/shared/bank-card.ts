/*
 * From Uiverse.io by Praashoo7 - https://uiverse.io/Praashoo7/black-lizard-62
 * MIT License, Copyright (c) Praashoo7 (Prashant)
 */
import { Component, computed, input } from '@angular/core';
import { cardBrand } from '../core/card';

/**
 * A bank card that shows what is typed next to it. It turns over on hover, and while the security code is typed.
 * Decorative: the fields hold the same text, so screen readers skip it.
 */
@Component({
  selector: 'app-bank-card',
  host: { 'aria-hidden': 'true' },
  template: `
    <div class="flip" [class.turned]="side() === 'back'" [class.free]="!side()">
      <div class="inner">
        <div class="face">
          <p class="heading">{{ brand() }}</p>
          <svg class="sim" viewBox="0 0 34 28">
            <rect x=".5" y=".5" width="33" height="27" rx="6" fill="#f0c97f" stroke="#8d7138" />
            <path
              d="M.5 9.500H10a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H.5M33.500 9.500H24a3 3 0 0 0-3 3v3a3 3 0 0 0 3 3h9.500M12 .5v4a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3v-4M12 27.500v-4a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v4"
              fill="none"
              stroke="#8d7138"
              stroke-width="1.300"
            />
          </svg>
          <svg class="waves" viewBox="0 0 16 20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round">
            <path d="M1.500 7a7 7 0 0 1 0 6M5.500 5a11 11 0 0 1 0 10M9.500 3a15 15 0 0 1 0 14M13 1.300a19 19 0 0 1 0 17.400" />
          </svg>
          <p class="number">{{ shownNumber() }}</p>
          <p class="valid">VALID THRU</p>
          <p class="date">{{ expiry() || 'MM/YY' }}</p>
          <p class="holder">{{ holder().trim() || 'YOUR NAME' }}</p>
          @switch (brand()) {
            @case ('mastercard') {
              <svg class="logo" viewBox="2 10 44 28">
                <path fill="#ff9800" d="M32 10A14 14 0 1 0 32 38A14 14 0 1 0 32 10Z" />
                <path fill="#d50000" d="M16 10A14 14 0 1 0 16 38A14 14 0 1 0 16 10Z" />
                <path
                  fill="#ff3d00"
                  d="M18,24c0,4.755,2.376,8.95,6,11.48c3.624-2.53,6-6.725,6-11.48s-2.376-8.95-6-11.48C20.376,15.05,18,19.245,18,24z"
                />
              </svg>
            }
            @case ('visa') {
              <p class="visa">VISA</p>
            }
          }
        </div>
        <div class="face back">
          <div class="stripe"></div>
          <div class="signature"></div>
          <div class="code">{{ code() || '***' }}</div>
        </div>
      </div>
    </div>
  `,
  /* Drawn at 240 by 154 with 16px text, so 15em is the full width and the whole card scales with its box. */
  styles: `
    :host {
      display: block;
      container-type: inline-size;
    }
    .flip {
      height: 9.625em;
      color: #fff;
      font-size: calc(100cqw / 15);
      line-height: 1;
      perspective: 62.5em;
      user-select: none;
    }
    .inner {
      position: relative;
      height: 100%;
      transition: transform 0.8s;
      transform-style: preserve-3d;
    }
    .turned .inner {
      transform: rotateY(180deg);
    }
    /* A resting mouse must not hide the side being typed on, so hover only counts when no field is in use. */
    @media (hover: hover) {
      .free:hover .inner {
        transform: rotateY(180deg);
      }
    }
    .face {
      position: absolute;
      inset: 0;
      border-radius: 1em;
      background: #171717;
      box-shadow:
        rgb(0 0 0 / 0.4) 0 2px 2px,
        rgb(0 0 0 / 0.3) 0 7px 13px -3px,
        rgb(0 0 0 / 0.2) 0 -1px 0 inset;
      backface-visibility: hidden;
    }
    .back {
      transform: rotateY(180deg);
    }
    .face > * {
      position: absolute;
    }
    p {
      font-weight: 700;
      white-space: nowrap;
    }
    .heading {
      top: 2.25em;
      right: 2.3em;
      font-size: 0.5em;
      letter-spacing: 0.2em;
      text-transform: uppercase;
    }
    .sim {
      top: 2.45em;
      left: 1.55em;
      width: 1.7em;
      height: 1.4em;
    }
    .waves {
      top: 3.6em;
      left: 12.6em;
      width: 0.85em;
      height: 1.06em;
    }
    .number {
      top: 7.2em;
      left: 1.35em;
      font-size: 0.7em;
      font-variant-numeric: tabular-nums;
    }
    .valid {
      top: 15.4em;
      left: 2.5em;
      font-size: 0.4em;
    }
    .date {
      top: 13.7em;
      left: 2em;
      font-size: 0.5em;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.2em;
    }
    .holder {
      top: 15.9em;
      left: 2em;
      max-width: 20em;
      overflow: hidden;
      font-size: 0.5em;
      line-height: 1.4;
      text-overflow: ellipsis;
      text-transform: uppercase;
    }
    .logo {
      top: 7.2em;
      left: 11.75em;
      width: 2.1em;
      height: 1.34em;
    }
    .visa {
      right: 1.1em;
      bottom: 1.1em;
      font-size: 1.05em;
      font-style: italic;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .stripe {
      top: 2.4em;
      width: 100%;
      height: 1.5em;
      background: repeating-linear-gradient(45deg, #303030, #303030 10px, #202020 10px, #202020 20px);
    }
    .signature,
    .code {
      top: 5em;
      height: 1em;
      border-radius: 2.5px;
      background: #fff;
    }
    .signature {
      left: 0.8em;
      width: 8em;
    }
    .code {
      left: 10em;
      width: 4.1em;
      color: #000;
      font-weight: 700;
      line-height: 1.05;
      text-align: center;
    }
  `,
})
export class BankCard {
  readonly number = input('');
  readonly holder = input('');
  readonly expiry = input('');
  readonly code = input('');
  /** The side being typed on, or nothing when the card is free to turn on hover. */
  readonly side = input<'front' | 'back' | ''>('');

  protected brand = computed(() => cardBrand(this.number()));
  /** Dots stand in for the digits still to come. */
  protected shownNumber = computed(() => this.number() + '•••• •••• •••• ••••'.slice(this.number().length));
}
