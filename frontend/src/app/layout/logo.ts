import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../core/site';

@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  template: `
    <a routerLink="/" [attr.aria-label]="site.name + ', home'">
      <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
        <g transform="rotate(45 16 16)">
          <path d="M9.500 16V9a6.500 6.500 0 0 1 13 0v7z" fill="var(--c-500)" />
          <path d="M9.500 16h13v7a6.500 6.500 0 0 1-13 0z" fill="var(--accent)" />
        </g>
      </svg>
      <span>Pharma<b>Co</b></span>
    </a>
  `,
  styles: `
    a {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      color: var(--c-600);
      font-size: 25px;
      font-weight: 600;
      letter-spacing: -0.03em;
      text-decoration: none;
    }
    b {
      color: var(--c-900);
      font-weight: 700;
    }
    @media (max-width: 400px) {
      a {
        font-size: 22px;
      }
    }
  `,
})
export class Logo {
  protected site = SITE;
}
