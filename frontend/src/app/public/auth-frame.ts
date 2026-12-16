import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../core/site';
import { Icon } from '../shared/icon';

/** The two-column page shared by login and signup. */
@Component({
  selector: 'app-auth-frame',
  imports: [RouterLink, Icon],
  template: `
    <div class="form-side">
      <div>
        <h1>{{ heading() }}</h1>
        <p class="lead">{{ text() }}</p>
        <nav aria-label="Account">
          <a routerLink="/login" [queryParams]="{ next: next() }" [attr.aria-current]="tab() === 'login' ? 'page' : null">Log in</a>
          <a routerLink="/signup" [queryParams]="{ next: next() }" [attr.aria-current]="tab() === 'signup' ? 'page' : null">Sign up</a>
        </nav>
        <ng-content />
      </div>
    </div>
    <aside>
      <div>
        <h2>With a {{ site.name }} account</h2>
        <p>Your orders stay in one place.</p>
        <ul>
          <li>
            <span><app-icon name="shopping-bag" [size]="18" /></span> Order for cash on delivery
          </li>
          <li>
            <span><app-icon name="truck" [size]="18" /></span> See where an order has got to
          </li>
          <li>
            <span><app-icon name="clock" [size]="18" /></span> Look back at past orders
          </li>
          <li>
            <span><app-icon name="ban" [size]="18" /></span> Cancel before we start preparing
          </li>
        </ul>
      </div>
    </aside>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 520px;
    }
    .form-side {
      display: grid;
      justify-items: center;
      align-content: start;
      padding: 44px var(--gutter) 56px;
    }
    .form-side > div {
      width: min(400px, 100%);
    }
    h1 {
      font-size: 24px;
    }
    .lead {
      margin-top: 4px;
      font-size: 14px;
    }
    nav {
      display: flex;
      gap: 24px;
      margin: 18px 0 24px;
      border-bottom: 1px solid var(--line);
    }
    nav a {
      display: grid;
      align-items: center;
      min-height: 44px;
      margin-bottom: -1px;
      border-bottom: 2px solid transparent;
      color: var(--ink);
      font-weight: 500;
      text-decoration: none;
    }
    nav a:hover {
      color: var(--c-700);
    }
    nav [aria-current] {
      border-color: var(--c-600);
      color: var(--c-700);
      font-weight: 600;
    }
    aside {
      display: grid;
      place-items: center;
      padding: 48px var(--gutter);
      background: var(--c-800);
      color: #fff;
    }
    aside h2 {
      color: #fff;
      font-size: 22px;
    }
    aside p {
      margin: 6px 0 24px;
      color: var(--c-200);
    }
    li {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 46px;
      font-weight: 500;
    }
    li span {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--c-500);
      color: var(--c-900);
    }
    @media (max-width: 860px) {
      :host {
        grid-template-columns: minmax(0, 1fr);
      }
      .form-side {
        padding-top: 24px;
      }
      aside {
        justify-items: start;
        padding-block: 32px;
      }
    }
  `,
})
export class AuthFrame {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly tab = input.required<'login' | 'signup'>();
  readonly next = input<string>();
  protected site = SITE;
}
