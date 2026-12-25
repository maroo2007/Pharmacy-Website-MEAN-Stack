import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogService } from '../core/catalog.service';
import { errorMessage } from '../core/errors';
import { List, Product, ProductSort } from '../core/models';
import { categoryIcon } from '../shared/category';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { Pager } from '../shared/pager';
import { ProductCard } from '../shared/product-card';
import { Words } from '../shared/words';

const SORTS: { value: ProductSort; label: string }[] = [
  { value: 'name', label: 'Name, A to Z' },
  { value: 'price_asc', label: 'Lowest price' },
  { value: 'price_desc', label: 'Highest price' },
  { value: 'newest', label: 'Newest' },
];

@Component({
  selector: 'app-products-page',
  imports: [RouterLink, Icon, Message, Pager, ProductCard, Words],
  template: `
    <div class="container page">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><a routerLink="/">Home</a></li>
          @if (category()) {
            <li><a routerLink="/products">Products</a></li>
          }
          <li aria-current="page">{{ category() || 'Products' }}</li>
        </ol>
      </nav>

      <div class="page-head">
        <div>
          @for (h of [heading()]; track h) {
            <h1><app-words [text]="h" /></h1>
          }
          <p class="count" aria-live="polite">
            @if (list.hasValue()) {
              {{ list.value().total }} {{ list.value().total === 1 ? 'product' : 'products' }}
            } @else {
              &nbsp;
            }
          </p>
        </div>
        <label class="sort">
          <span>Sort by</span>
          <select #sortBox class="input" (change)="setSort(sortBox.value)">
            @for (s of sorts; track s.value) {
              <option [value]="s.value" [selected]="s.value === order()">{{ s.label }}</option>
            }
          </select>
        </label>
      </div>

      <div class="cols">
        <nav class="filters" aria-label="Category">
          <a routerLink="/products" [queryParams]="{ q: q(), sort: sort() }" [attr.aria-current]="!category()">
            <span class="tile"><app-icon name="boxes" /></span> All products
          </a>
          @for (c of catalog.categories(); track c.name) {
            <a
              routerLink="/products"
              [queryParams]="{ category: c.name, q: q(), sort: sort() }"
              [attr.aria-current]="category() === c.name"
            >
              <span class="tile"><app-icon [name]="icon(c.name)" [stroke]="1.7" /></span> {{ c.name }}
              <small class="num">{{ c.count }}</small>
            </a>
          }
        </nav>

        <div>
          @if (q()) {
            <a class="clear" routerLink="/products" [queryParams]="{ category: category(), sort: sort() }"
              >Search: {{ q() }} <app-icon name="x" [size]="16" /><span class="sr">Clear search</span></a
            >
          }
          @if (list.error(); as e) {
            <app-message
              icon="circle-alert"
              heading="The products didn't load"
              [text]="message(e)"
              [retry]="true"
              (again)="list.reload()"
            />
          } @else if (list.hasValue()) {
            @if (list.value().items.length) {
              <div class="grid arrive">
                @for (p of list.value().items; track p.id) {
                  <app-product-card [product]="p" />
                }
              </div>
            } @else {
              <app-message heading="Nothing matches" text="Check the spelling, or try a shorter word like vitamin.">
                <a class="btn" routerLink="/products">See all products</a>
              </app-message>
            }
            <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
          } @else {
            <div class="grid" aria-label="Loading products">
              @for (n of [1, 2, 3, 4, 5, 6]; track n) {
                <div class="skeleton wait"></div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    h1 {
      margin-top: 12px;
    }
    .count {
      color: var(--ink-soft);
      font-size: 14px;
    }
    .sort {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
    }
    .sort .input {
      width: 180px;
      font-weight: 400;
    }
    .cols {
      display: grid;
      grid-template-columns: 250px minmax(0, 1fr);
      gap: 28px;
      align-items: start;
    }
    .filters {
      position: sticky;
      top: 98px;
      display: grid;
      gap: 2px;
      max-height: calc(100vh - 116px);
      padding: 12px;
      border-radius: var(--r-lg);
      background: var(--c-100);
      overflow-y: auto;
      scrollbar-width: thin;
    }
    .filters a {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 50px;
      padding: 5px 12px 5px 6px;
      border-radius: var(--r);
      color: var(--c-900);
      font-size: 15px;
      font-weight: 500;
      text-decoration: none;
      transition: background-color var(--fast);
    }
    .filters a:hover {
      background: var(--c-150);
    }
    .filters [aria-current='true'] {
      background: var(--c-200);
      font-weight: 600;
    }
    .filters .tile {
      box-shadow: none;
      border-radius: var(--r);
    }
    .filters small {
      margin-left: auto;
      color: var(--c-800);
      font-size: 13px;
    }
    /* The cards are white, so the grid sits on a tint as it does on the home page. */
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      padding: 14px;
      border-radius: var(--r-lg);
      background: var(--c-100);
    }
    .wait {
      min-height: 390px;
    }
    .clear {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      margin-bottom: 12px;
      padding: 4px 14px;
      border-radius: 99px;
      background: var(--c-200);
      color: var(--c-900);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .clear:hover {
      background: var(--c-300);
    }
    @media (max-width: 960px) {
      .cols {
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }
      .filters {
        position: static;
        display: flex;
        max-height: none;
        gap: 8px;
        margin-inline: calc(-1 * var(--gutter));
        padding: 0 var(--gutter);
        border-radius: 0;
        background: none;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .filters a {
        flex: none;
        background: var(--c-150);
      }
    }
    @media (max-width: 760px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-inline: calc(-1 * var(--gutter));
        padding: 12px var(--gutter);
        border-radius: 0;
      }
      .sort {
        width: 100%;
      }
      .sort .input {
        flex: 1;
        width: auto;
      }
      .wait {
        min-height: 320px;
      }
    }
  `,
})
export class ProductsPage {
  protected catalog = inject(CatalogService);
  private router = inject(Router);
  protected sorts = SORTS;
  protected icon = categoryIcon;
  protected message = errorMessage;

  // From the address: /products?q=&category=&sort=&page=
  readonly q = input<string>();
  readonly category = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  protected order = computed(() => SORTS.find((s) => s.value === this.sort())?.value ?? 'name');
  protected heading = computed(() => this.category() || (this.q() ? 'Search results' : 'All products'));

  protected list = httpResource<List<Product>>(() => {
    const params: Record<string, string | number> = { sort: this.order(), page: Math.max(1, Number(this.page()) || 1) };
    if (this.q()) params['q'] = this.q()!;
    if (this.category()) params['category'] = this.category()!;
    return { url: '/api/products', params };
  });

  protected setSort(sort: string) {
    this.router.navigate([], { queryParams: { sort, page: null }, queryParamsHandling: 'merge' });
  }
}
