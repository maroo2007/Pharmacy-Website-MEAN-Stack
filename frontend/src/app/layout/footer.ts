import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CatalogService } from '../core/catalog.service';
import { SITE } from '../core/site';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon],
  template: `
    <footer>
      <div class="container cols">
        <section>
          <h2>{{ contact ? 'Contact' : site.name }}</h2>
          @if (site.phone) {
            <a class="way" [href]="'tel:' + site.phone"
              ><span class="ring"><app-icon name="phone" [size]="16" /></span>
              <span
                ><b class="num">{{ site.phone }}</b> {{ site.hours }}</span
              ></a
            >
          }
          @if (site.email) {
            <a class="way" [href]="'mailto:' + site.email"
              ><span class="ring"><app-icon name="mail" [size]="16" /></span> <b>{{ site.email }}</b></a
            >
          }
          @if (site.address) {
            <p class="way">
              <span class="ring"><app-icon name="map-pin" [size]="16" /></span> {{ site.address }}
            </p>
          }
          @if (!contact) {
            <p class="way">
              <span class="ring"><app-icon name="banknote" [size]="16" /></span> Pay in cash when your order arrives
            </p>
            <a class="way" routerLink="/orders"
              ><span class="ring"><app-icon name="truck" [size]="16" /></span> Follow your order</a
            >
          }
        </section>
        <nav aria-label="Shop">
          <h2>Shop</h2>
          <a routerLink="/products">All products</a>
          @for (c of catalog.categories(); track c.name) {
            <a routerLink="/products" [queryParams]="{ category: c.name }">{{ c.name }}</a>
          }
        </nav>
        <nav aria-label="Your account">
          <h2>Your account</h2>
          @if (auth.user()) {
            <a routerLink="/account">Details and password</a>
          } @else {
            <a routerLink="/login">Log in</a>
            <a routerLink="/signup">Create an account</a>
          }
          <a routerLink="/cart">Cart</a>
          <a routerLink="/orders">Orders</a>
        </nav>
        <nav [attr.aria-label]="'About ' + site.name">
          <h2>About us</h2>
          <a routerLink="/" fragment="about">The pharmacy</a>
          <a routerLink="/careers">Careers</a>
          <a routerLink="/privacy">Privacy</a>
          <a routerLink="/terms">Terms</a>
        </nav>
      </div>
      <p class="container legal">
        Food supplements don't replace a varied diet. Read the leaflet before you use any medicine, and ask a doctor or pharmacist if you
        are pregnant, breastfeeding or already taking something else.
        <span>© {{ year }} {{ site.name }}</span>
      </p>
    </footer>
  `,
  styles: `
    footer {
      margin-top: var(--section);
      border-top: 1px solid var(--line);
    }
    .cols {
      display: grid;
      grid-template-columns: 2fr 1.1fr 1.1fr 1fr;
      gap: 32px;
      padding-block: 40px;
    }
    h2 {
      margin-bottom: 12px;
      font-size: 16px;
    }
    nav a {
      display: flex;
      align-items: center;
      width: fit-content;
      min-height: 34px;
      color: var(--ink);
      font-size: 14px;
      text-decoration: none;
    }
    nav a:hover {
      color: var(--c-700);
      text-decoration: underline;
    }
    .way {
      display: flex;
      align-items: center;
      gap: 12px;
      width: fit-content;
      min-height: 48px;
      color: var(--ink);
      font-size: 14px;
      text-decoration: none;
    }
    a.way:hover {
      color: var(--c-700);
    }
    .ring {
      display: grid;
      place-items: center;
      flex: none;
      width: 32px;
      height: 32px;
      border: 1px solid var(--c-500);
      border-radius: 50%;
      color: var(--c-700);
    }
    .legal {
      padding-block: 20px 32px;
      border-top: 1px solid var(--line);
      color: var(--ink-soft);
      font-size: 12px;
    }
    .legal span {
      display: block;
      margin-top: 8px;
    }
    @media (max-width: 860px) {
      .cols {
        grid-template-columns: 1fr 1fr;
        gap: 24px 16px;
      }
      nav a {
        min-height: 44px;
      }
    }
  `,
})
export class Footer {
  protected auth = inject(AuthService);
  protected catalog = inject(CatalogService);
  protected site = SITE;
  protected contact = !!(SITE.phone || SITE.email || SITE.address);
  protected year = new Date().getFullYear();
}
