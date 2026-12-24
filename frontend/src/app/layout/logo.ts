import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../core/site';

/** An M folded from a sticking plaster. The name is drawn too, so a new name in site.ts needs new letters here. */
@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  template: `
    <a routerLink="/" [attr.aria-label]="site.name + ', home'">
      <svg class="mark" viewBox="8 16 84 77" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M19 82V27L50 58L81 27V82" stroke="var(--c-600)" stroke-width="22" />
        <rect x="38.500" y="46" width="23" height="23" rx="5" fill="var(--accent)" transform="rotate(45 50 57.500)" />
        <path
          d="M15.500 67h.01M22.500 67h.01M15.500 76h.01M22.500 76h.01M77.500 67h.01M84.500 67h.01M77.500 76h.01M84.500 76h.01"
          stroke="var(--c-200)"
          stroke-width="4.400"
        />
      </svg>
      <svg class="word" viewBox="0 0 89 31" fill="none" stroke="var(--c-900)" stroke-width="4.800" aria-hidden="true">
        <path d="M0 30V5h5l8 11.300L21 5h5v25h-4.800V13L13 24.300 4.800 13v17z" fill="var(--c-900)" stroke="none" />
        <path d="M32.900 21h13.300a6.700 6.700 0 1 0-1.700 4.600M53.900 12v18M53.900 30V20a5.800 5.800 0 0 1 11.600 0v10M86.600 3v27" />
        <circle cx="80" cy="21" r="6.700" />
      </svg>
    </a>
  `,
  styles: `
    a {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-height: 44px;
    }
    .mark {
      width: 37px;
    }
    .word {
      width: 83px;
    }
    @media (max-width: 400px) {
      a {
        gap: 7px;
      }
      .mark {
        width: 34px;
      }
      .word {
        width: 76px;
      }
    }
  `,
})
export class Logo {
  protected site = SITE;
}
