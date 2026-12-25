import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { CatalogService } from '../core/catalog.service';
import { HOME } from '../core/models';
import { SITE } from '../core/site';
import { categoryIcon } from '../shared/category';
import { Icon } from '../shared/icon';
import { Footer } from './footer';
import { Logo } from './logo';

@Component({
  selector: 'app-shop-shell',
  imports: [RouterOutlet, RouterLink, Icon, Logo, Footer],
  host: { '(document:keydown.escape)': 'menu.set(false)', '(window:scroll)': 'onScroll()' },
  template: `
    <a class="skip btn" href="#main" (click)="skip($event)">Skip to content</a>
    <header>
      <div class="bar">
        <div class="container">
          <span class="side">
            @if (site.phone) {
              <a [href]="'tel:' + site.phone"><app-icon name="phone" [size]="12" /> {{ site.phone }}</a>
            }
          </span>
          <span>Order online, <b>pay in cash on delivery</b></span>
          <span class="side end">
            @if (workHome(); as home) {
              <a [routerLink]="home">Back to work</a>
            } @else {
              <a routerLink="/careers">Careers</a>
            }
          </span>
        </div>
      </div>
      <div class="main">
        <button type="button" class="products" [attr.aria-expanded]="menu()" aria-controls="menu" (click)="menu.set(!menu())">
          <app-icon [name]="menu() ? 'x' : 'menu'" [size]="22" />
          <span>Products</span>
        </button>
        <app-logo class="logo" />
        <form role="search" (submit)="search($event, box.value)">
          <label class="sr" for="site-search">Search products</label>
          <button type="submit" aria-label="Search"><app-icon name="search" [size]="22" /></button>
          <input
            #box
            id="site-search"
            type="search"
            name="q"
            maxlength="100"
            autocomplete="off"
            placeholder="Search by product or what it's for"
            [value]="query()"
          />
        </form>
        <nav class="icons" aria-label="Account and cart">
          <a
            class="icon-btn"
            [routerLink]="auth.user() ? '/account' : '/login'"
            [attr.aria-label]="auth.user() ? 'Your account' : 'Log in'"
          >
            <app-icon name="user" [size]="24" [stroke]="1.8" />
          </a>
          @if (!workHome()) {
            <a
              class="icon-btn cart"
              routerLink="/cart"
              [attr.aria-label]="'Cart, ' + cart.count() + (cart.count() === 1 ? ' item' : ' items')"
            >
              <app-icon name="shopping-bag" [size]="24" [stroke]="1.8" />
              @for (n of [cart.count()]; track n) {
                <span class="count num">{{ n }}</span>
              }
            </a>
          }
        </nav>
      </div>
    </header>

    <div class="shade" [class.on]="menu()" (click)="menu.set(false)"></div>
    <nav id="menu" #panel aria-label="Products" [class.on]="menu()" [inert]="!menu()">
      <a class="first" routerLink="/products"
        ><span class="tile"><app-icon name="boxes" /></span> All products</a
      >
      @for (c of catalog.categories(); track c.name) {
        <a routerLink="/products" [queryParams]="{ category: c.name }">
          <span class="tile"><app-icon [name]="icon(c.name)" [size]="22" [stroke]="1.6" /></span>
          {{ c.name }}
          <app-icon name="chevron-right" [size]="18" />
        </a>
      }
      <div class="more">
        <a routerLink="/orders"><app-icon name="truck" [size]="18" /> Your orders</a>
        <a routerLink="/careers"><app-icon name="briefcase" [size]="18" /> Careers</a>
      </div>
    </nav>

    <main id="main" tabindex="-1"><router-outlet /></main>
    <app-footer />
    <button type="button" class="top" aria-label="Back to top" [class.on]="far()" [inert]="!far()" (click)="toTop()">
      <app-icon name="chevron-up" [size]="22" />
    </button>
  `,
  styles: `
    :host {
      --head: 78px;
    }
    .skip {
      position: fixed;
      top: 8px;
      left: 8px;
      z-index: 50;
      transform: translateY(-80px);
    }
    .skip:focus {
      transform: none;
    }
    header {
      position: sticky;
      top: -26px;
      z-index: 30;
      background: #fff;
      view-transition-name: site-header;
    }
    .bar {
      height: 26px;
      background: var(--c-700);
      color: #fff;
      font-size: 12px;
    }
    .bar .container {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      height: 100%;
    }
    .bar a {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #fff;
      text-decoration: none;
    }
    .bar a:hover {
      text-decoration: underline;
    }
    .end {
      text-align: right;
    }
    .main {
      display: grid;
      grid-template: 'logo products search icons' / auto auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 0 clamp(16px, 3.6vw, 52px);
      height: var(--head);
      padding-inline: 24px 32px;
    }
    .logo {
      grid-area: logo;
    }
    .products {
      grid-area: products;
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 46px;
      padding: 0 18px;
      border-radius: var(--r);
      background: var(--c-100);
      color: var(--c-900);
      font-weight: 700;
      transition: background-color var(--fast);
    }
    .products:hover,
    .products[aria-expanded='true'] {
      background: var(--c-200);
    }
    form {
      grid-area: search;
      position: relative;
      max-width: 780px;
    }
    form button {
      position: absolute;
      inset: 0 auto 0 0;
      display: grid;
      place-items: center;
      width: 50px;
      color: var(--c-800);
    }
    input {
      width: 100%;
      height: 46px;
      padding: 0 16px 0 52px;
      border: 1px solid transparent;
      border-radius: var(--r-lg);
      background: var(--field);
      text-overflow: ellipsis;
      transition:
        background-color var(--fast),
        border-color var(--fast);
    }
    input::placeholder {
      color: #646b75;
    }
    input:focus {
      outline: none;
      border-color: var(--c-600);
      background: #fff;
      box-shadow: 0 0 0 3px var(--c-200);
    }
    .icons {
      grid-area: icons;
      display: flex;
    }
    .cart {
      position: relative;
    }
    .count {
      position: absolute;
      top: 3px;
      right: 1px;
      display: grid;
      place-items: center;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      border-radius: 9px;
      background: var(--accent);
      color: #3a2000;
      font-size: 11px;
      font-weight: 700;
      animation: count 360ms var(--ease);
    }
    @keyframes count {
      from {
        transform: scale(0.5);
      }
    }

    .shade {
      position: fixed;
      inset: 0;
      z-index: 20;
      background: rgb(20 32 38 / 0.4);
      opacity: 0;
      pointer-events: none;
      transition: opacity 280ms;
    }
    .shade.on {
      opacity: 1;
      pointer-events: auto;
    }
    #menu {
      position: fixed;
      top: 0;
      bottom: 0;
      left: 0;
      z-index: 25;
      width: min(340px, 88vw);
      padding: calc(var(--head) + 26px + 16px) 24px 24px;
      background: #f7f7f6;
      overflow-y: auto;
      overscroll-behavior: contain;
      visibility: hidden;
      transform: translateX(-100%);
      transition:
        transform 360ms var(--ease),
        visibility 360ms;
    }
    #menu.on {
      visibility: visible;
      transform: none;
    }
    #menu > a {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 56px;
      padding-right: 6px;
      border-radius: var(--r);
      color: var(--c-900);
      font-size: 15px;
      font-weight: 500;
      text-decoration: none;
    }
    #menu > a:hover {
      color: var(--c-600);
    }
    #menu > a .tile {
      border-radius: var(--r);
      box-shadow: none;
    }
    #menu > a > app-icon {
      margin-left: auto;
    }
    #menu .first {
      margin-bottom: 8px;
      padding-left: 6px;
      background: var(--c-200);
      font-weight: 600;
    }
    .more {
      margin-top: 12px;
      padding: 6px 14px;
      border-radius: var(--r);
      background: #ecedec;
    }
    .more a {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 44px;
      color: var(--ink);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
    }
    .more a:hover {
      color: var(--c-700);
    }

    main {
      min-height: 60vh;
      outline: none;
    }
    .top {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 15;
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #fff;
      color: var(--c-900);
      box-shadow: var(--shadow-float);
      opacity: 0;
      transform: translateY(12px);
      transition:
        opacity var(--fast),
        transform var(--slow) var(--ease),
        background-color var(--fast);
    }
    .top.on {
      opacity: 1;
      transform: none;
    }
    .top:hover {
      background: var(--c-150);
    }

    @media (max-width: 760px) {
      :host {
        --head: 124px;
      }
      .bar .container {
        grid-template-columns: 1fr;
        text-align: center;
      }
      .bar .side {
        display: none;
      }
      .main {
        grid-template: 'products logo icons' 62px 'search search search' 54px / auto 1fr auto;
        align-content: start;
        gap: 0 4px;
        padding-inline: 15px;
      }
      .products {
        width: 44px;
        height: 44px;
        padding: 0;
        justify-content: center;
        margin-left: -10px;
        background: none;
      }
      .products span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .icons {
        margin-right: -10px;
      }
      .top {
        right: 15px;
        bottom: 15px;
      }
    }
  `,
})
export class ShopShell {
  protected auth = inject(AuthService);
  protected cart = inject(CartService);
  protected catalog = inject(CatalogService);
  private router = inject(Router);
  private doc = inject(DOCUMENT);
  private panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  protected site = SITE;
  protected icon = categoryIcon;
  protected menu = signal(false);
  protected far = signal(false);
  protected workHome = computed(() => {
    const role = this.auth.role();
    return role === 'staff' || role === 'admin' ? HOME[role] : null;
  });
  protected query = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.parseUrl(this.router.url).queryParams['q'] ?? ''),
    ),
    { initialValue: '' },
  );

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => this.menu.set(false));
    effect(() => {
      const open = this.menu();
      this.doc.body.style.overflow = open ? 'hidden' : '';
      if (open) setTimeout(() => this.panel().nativeElement.querySelector('a')?.focus({ preventScroll: true }));
    });
  }

  protected search(event: Event, q: string) {
    event.preventDefault();
    this.router.navigate(['/products'], { queryParams: { q: q.trim() || null } });
  }

  protected skip(event: Event) {
    event.preventDefault();
    this.doc.getElementById('main')?.focus();
  }

  protected onScroll() {
    this.far.set(scrollY > 700);
  }

  protected toTop() {
    scrollTo({ top: 0, behavior: 'smooth' });
  }
}
