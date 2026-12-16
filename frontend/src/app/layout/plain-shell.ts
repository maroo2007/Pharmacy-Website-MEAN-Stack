import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SITE } from '../core/site';
import { Icon } from '../shared/icon';
import { Footer } from './footer';
import { Logo } from './logo';

/** Login, signup and checkout: no menu or search, so nothing pulls the person away from the form. */
@Component({
  selector: 'app-plain-shell',
  imports: [RouterOutlet, RouterLink, Icon, Logo, Footer],
  template: `
    <header>
      <div>
        <app-logo />
        <a class="back" routerLink="/"><app-icon name="arrow-left" [size]="18" /> Back to home</a>
      </div>
      @if (site.phone) {
        <p>
          Order by phone
          <a class="num" [href]="'tel:' + site.phone"><app-icon name="phone" [size]="18" /> {{ site.phone }}</a>
          {{ site.hours }}
        </p>
      }
    </header>
    <main><router-outlet /></main>
    <app-footer />
  `,
  styles: `
    header {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      padding: 12px clamp(15px, 5vw, 76px) 8px;
    }
    .back {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      color: var(--c-800);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }
    .back:hover {
      text-decoration: underline;
    }
    header p {
      font-size: 13px;
      text-align: right;
    }
    header p a {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      color: var(--c-900);
      font-size: 18px;
      font-weight: 700;
      text-decoration: none;
    }
  `,
})
export class PlainShell {
  protected site = SITE;
}
