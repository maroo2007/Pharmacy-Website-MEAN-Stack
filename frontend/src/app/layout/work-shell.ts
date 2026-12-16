import { afterRenderEffect, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { Logo } from './logo';

const LINKS = [
  { path: '/admin', label: 'Overview', icon: 'layout-dashboard', admin: true },
  { path: '/staff', label: 'Orders', icon: 'clipboard-list', admin: false },
  { path: '/staff/stock', label: 'Stock', icon: 'boxes', admin: false },
  { path: '/admin/products', label: 'Products', icon: 'tag', admin: true },
  { path: '/admin/users', label: 'Users', icon: 'users', admin: true },
  { path: '/admin/applications', label: 'Applications', icon: 'file-text', admin: true },
];

/** The frame around the staff and admin pages. */
@Component({
  selector: 'app-work-shell',
  imports: [RouterOutlet, RouterLink, Icon, Logo],
  template: `
    <header>
      <app-logo />
      <div>
        <a class="btn ghost small shop" routerLink="/"><app-icon name="house" [size]="18" /> <span>View the shop</span></a>
        <a class="who" routerLink="/account">
          @if (auth.user()?.photoUrl; as photo) {
            <img [src]="photo" alt="" width="40" height="40" />
          } @else {
            <span class="round"><app-icon name="user" /></span>
          }
          <span
            ><strong>{{ auth.user()?.name }}</strong
            >{{ auth.role() === 'admin' ? 'Admin' : 'Staff' }}</span
          >
        </a>
        <button type="button" class="icon-btn" aria-label="Log out" (click)="logout()"><app-icon name="log-out" /></button>
      </div>
    </header>
    <div class="cols">
      <nav #nav aria-label="Work">
        @for (l of links(); track l.path) {
          <a [routerLink]="l.path" [class.on]="l === current()" [attr.aria-current]="l === current() ? 'page' : null">
            <span class="tile"><app-icon [name]="l.icon" [stroke]="1.8" /></span> {{ l.label }}
          </a>
        }
      </nav>
      <main><router-outlet /></main>
    </div>
  `,
  styles: `
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      height: 70px;
      padding-inline: 24px;
      border-bottom: 1px solid var(--line);
      background: #fff;
    }
    header div {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .who {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      color: var(--ink-soft);
      font-size: 13px;
      line-height: 1.3;
      text-decoration: none;
    }
    .who strong {
      display: block;
      max-width: 180px;
      overflow: hidden;
      color: var(--c-900);
      font-size: 14px;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .who img {
      border-radius: 50%;
      object-fit: cover;
      width: 40px;
      height: 40px;
    }
    .cols {
      display: grid;
      grid-template-columns: 230px minmax(0, 1fr);
      min-height: calc(100dvh - 70px);
    }
    nav {
      padding: 20px 14px;
      background: var(--c-100);
    }
    nav a {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 54px;
      margin-bottom: 4px;
      padding: 6px;
      border-radius: var(--r);
      color: var(--c-900);
      font-size: 15px;
      font-weight: 500;
      text-decoration: none;
      transition: background-color var(--fast);
    }
    nav a:hover {
      background: var(--c-150);
    }
    nav .on {
      background: var(--c-200);
      font-weight: 600;
    }
    nav .tile {
      border-radius: var(--r);
      box-shadow: none;
    }
    nav .on .tile {
      background: var(--c-700);
      color: #fff;
    }
    main {
      width: min(1240px, 100%);
      padding: 28px clamp(15px, 3vw, 40px) 60px;
    }
    @media (max-width: 900px) {
      header {
        height: 62px;
        padding-inline: 15px 8px;
      }
      .shop span,
      .who > span:last-child {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .shop {
        padding: 0;
        width: 44px;
        border: 0;
      }
      header div {
        gap: 4px;
      }
      .cols {
        grid-template-columns: minmax(0, 1fr);
        align-content: start;
      }
      nav {
        display: flex;
        gap: 8px;
        padding: 10px 15px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      nav a {
        flex: none;
        min-height: 44px;
        margin: 0;
        padding: 4px 16px;
        background: #fff;
      }
      nav .on {
        background: var(--c-700);
        color: #fff;
      }
      nav .tile {
        display: none;
      }
      main {
        padding-top: 22px;
      }
    }
  `,
})
export class WorkShell {
  protected auth = inject(AuthService);
  private router = inject(Router);
  protected links = computed(() => LINKS.filter((l) => !l.admin || this.auth.role() === 'admin'));

  private url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url.split('?')[0]),
    ),
    { requireSync: true },
  );
  /** The longest path that fits, so one order still counts as Orders. */
  protected current = computed(
    () =>
      this.links()
        .filter((l) => this.url().startsWith(l.path))
        .sort((a, b) => b.path.length - a.path.length)[0],
  );
  private nav = viewChild.required<ElementRef<HTMLElement>>('nav');

  constructor() {
    // On a phone the links scroll sideways, so the current one is brought into view.
    afterRenderEffect(() => {
      this.current();
      this.nav().nativeElement.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    });
  }

  protected logout() {
    this.auth.logout().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
