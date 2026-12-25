import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { errorMessage, isNotFound } from '../core/errors';
import { List, Product } from '../core/models';
import { LOW_STOCK, SITE } from '../core/site';
import { Carousel } from '../shared/carousel';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { PricePipe } from '../shared/price.pipe';
import { ProductCard } from '../shared/product-card';
import { ProductImage } from '../shared/product-image';
import { Quantity } from '../shared/quantity';
import { Words } from '../shared/words';

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, Carousel, Icon, Message, PricePipe, ProductCard, ProductImage, Quantity, Words],
  template: `
    <div class="container page">
      @if (loaded.error(); as e) {
        @if (missing(e)) {
          <app-message
            [page]="true"
            heading="This product isn't available"
            text="It may have been taken off the shelf. The rest of the shop is still open."
          >
            <a class="btn" routerLink="/products">See all products</a>
          </app-message>
        } @else {
          <app-message
            [page]="true"
            icon="circle-alert"
            heading="The product didn't load"
            [text]="message(e)"
            [retry]="true"
            (again)="loaded.reload()"
          />
        }
      } @else if (product(); as p) {
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li><a routerLink="/">Home</a></li>
            <li><a routerLink="/products">Products</a></li>
            <li>
              <a routerLink="/products" [queryParams]="{ category: p.category }">{{ p.category }}</a>
            </li>
            <li aria-current="page">{{ p.name }}</li>
          </ol>
        </nav>

        <div class="cols">
          <div class="pic" #pic (pointermove)="zoom($event, pic)" (pointerleave)="lens.set(null)">
            <app-product-image #image [product]="p" [alt]="p.name" [eager]="true" />
            <app-icon class="glass" name="zoom-in" [size]="24" />
            @if (lens(); as l) {
              <div
                class="lens"
                [style.background-image]="'url(' + image.src() + ')'"
                [style.background-position]="l.x + '% ' + l.y + '%'"
              ></div>
            }
          </div>

          <div class="info">
            @for (name of [p.name]; track name) {
              <h1><app-words [text]="name" /></h1>
            }
            <p class="desc">{{ p.description }}</p>
            <p class="price num">{{ p.price | price }}</p>
            @if (!p.countInStock) {
              <p class="stock out"><app-icon name="ban" [size]="18" /> Out of stock</p>
            } @else if (p.countInStock <= low) {
              <p class="stock few"><app-icon name="circle-alert" [size]="18" /> Only {{ p.countInStock }} left</p>
            } @else {
              <p class="stock"><app-icon name="circle-check" [size]="18" /> In stock</p>
            }

            <div class="buy">
              <app-quantity [(value)]="quantity" [max]="most()" [busy]="!p.countInStock" />
              <button type="button" class="btn" [disabled]="!p.countInStock || cart.adding() === p.id" (click)="cart.add(p, quantity())">
                @if (cart.adding() === p.id) {
                  <span class="spin"></span> Adding
                } @else {
                  {{ p.countInStock ? 'Add to cart' : 'Out of stock' }}
                }
              </button>
            </div>

            <p class="cod"><app-icon name="banknote" [size]="20" [stroke]="1.7" /> You pay in cash when the order arrives</p>

            <details open>
              <summary>Delivery and payment <app-icon name="chevron-down" /></summary>
              <p>Enter your address at checkout, then follow the order from your account. Pay the person who delivers it in cash.</p>
            </details>
            <details>
              <summary>Cancelling an order <app-icon name="chevron-down" /></summary>
              <p>Open the order in your account and cancel it there. You can do this until we start preparing it.</p>
            </details>
            <details>
              <summary>Before you use it <app-icon name="chevron-down" /></summary>
              <p>
                Read the leaflet in the pack. Ask a doctor or pharmacist if you are pregnant, breastfeeding or already taking something
                else.
              </p>
            </details>
          </div>
        </div>

        @if (suggestions().length) {
          <section class="section" aria-labelledby="more">
            <h2 id="more">You might also need</h2>
            <app-carousel label="Suggested products">
              @for (s of suggestions(); track s.id) {
                <app-product-card [product]="s" />
              }
            </app-carousel>
          </section>
        }
      } @else {
        <div class="cols wait" aria-label="Loading product">
          <div class="skeleton pic"></div>
          <div class="skeleton"></div>
        </div>
      }
    </div>
  `,
  styles: `
    .cols {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
      gap: 48px;
      align-items: start;
      margin-top: 18px;
    }
    .wait > * {
      min-height: 480px;
    }
    .pic {
      position: relative;
      display: grid;
      place-items: center;
      border: 1px solid var(--line);
      border-radius: var(--r);
      background: #fff;
    }
    .pic app-product-image {
      width: min(560px, 100%);
      aspect-ratio: 1;
      padding: 12px;
      view-transition-name: product-image;
    }
    .glass {
      position: absolute;
      right: 24px;
      bottom: 24px;
      color: var(--c-800);
    }
    .lens {
      position: absolute;
      top: 0;
      left: calc(100% + 20px);
      z-index: 5;
      width: min(420px, 60%);
      aspect-ratio: 1;
      border: 1px solid var(--line);
      border-radius: var(--r);
      background: #fff no-repeat;
      background-size: 260%;
      box-shadow: var(--shadow-modal);
      pointer-events: none;
    }
    h1 {
      font-size: 25px;
      font-weight: 600;
    }
    .desc {
      margin-top: 4px;
      font-size: 17px;
      white-space: pre-line;
    }
    .price {
      margin-top: 20px;
      color: var(--c-900);
      font-size: 30px;
      font-weight: 700;
    }
    .stock {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 6px;
      color: #18743f;
      font-size: 14px;
      font-weight: 600;
    }
    .stock.out {
      color: var(--bad);
    }
    .stock.few {
      color: var(--warn);
    }
    .buy {
      display: flex;
      gap: 10px;
      margin-top: 22px;
    }
    .buy .btn {
      flex: 1;
    }
    .cod {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 16px 0 20px;
      padding: 12px 14px;
      border: 1px solid var(--line);
      border-radius: var(--r);
      background: #f7f7f7;
      font-size: 14px;
    }
    .cod app-icon {
      color: var(--c-700);
    }
    details {
      border-top: 1px solid var(--line);
    }
    details:last-child {
      border-bottom: 1px solid var(--line);
    }
    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 54px;
      color: var(--c-900);
      font-weight: 600;
      cursor: pointer;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    summary:hover {
      color: var(--c-600);
    }
    summary app-icon {
      transition: transform var(--fast) var(--ease);
    }
    [open] summary app-icon {
      transform: rotate(180deg);
    }
    details p {
      padding-bottom: 16px;
      font-size: 15px;
    }
    h2 {
      margin-bottom: 18px;
    }
    .section app-carousel {
      padding: 14px;
      border-radius: var(--r-lg);
      background: var(--c-100);
    }
    @media (hover: none), (max-width: 960px) {
      .lens,
      .glass {
        display: none;
      }
    }
    @media (max-width: 960px) {
      .cols {
        grid-template-columns: minmax(0, 1fr);
        gap: 22px;
      }
      .pic app-product-image {
        width: min(440px, 100%);
      }
      app-carousel {
        --show: 3;
      }
    }
    @media (max-width: 760px) {
      app-carousel {
        --show: 2;
        --gap: 8px;
      }
      .section app-carousel {
        margin-inline: calc(-1 * var(--gutter));
        padding: 12px var(--gutter);
        border-radius: 0;
        overflow: clip;
      }
      .wait > * {
        min-height: 300px;
      }
    }
  `,
})
export class ProductPage {
  protected cart = inject(CartService);
  protected low = LOW_STOCK;
  protected message = errorMessage;
  protected missing = isNotFound;

  readonly id = input.required<string>();

  protected loaded = httpResource<{ product: Product }>(() => `/api/products/${encodeURIComponent(this.id())}`);
  protected product = computed(() => (this.loaded.hasValue() ? this.loaded.value().product : null));
  protected most = computed(() => Math.max(1, Math.min(99, this.product()?.countInStock ?? 1)));
  protected quantity = linkedSignal({ source: this.id, computation: () => 1 });

  private others = httpResource<List<Product>>(() => (this.product() ? '/api/products?sort=newest' : undefined));
  /** The same category first, then the newest of the rest. */
  protected suggestions = computed(() => {
    const p = this.product();
    if (!p || !this.others.hasValue()) return [];
    const rest = this.others.value().items.filter((o) => o.id !== p.id && o.countInStock > 0);
    return [...rest.filter((o) => o.category === p.category), ...rest.filter((o) => o.category !== p.category)].slice(0, 8);
  });

  protected lens = signal<{ x: number; y: number } | null>(null);

  constructor() {
    const title = inject(Title);
    effect(() => {
      const p = this.product();
      if (p) title.setTitle(`${p.name} | ${SITE.name}`);
    });
  }

  /** Shows the part of the picture under the mouse, enlarged. */
  protected zoom(event: PointerEvent, pic: HTMLElement) {
    if (event.pointerType !== 'mouse') return;
    const box = (pic.querySelector('app-product-image') ?? pic).getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    this.lens.set(x < 0 || x > 100 || y < 0 || y > 100 ? null : { x, y });
  }
}
