import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { CartItem } from '../core/models';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { PricePipe } from '../shared/price.pipe';
import { ProductImage } from '../shared/product-image';
import { Quantity } from '../shared/quantity';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, Icon, Message, PricePipe, ProductImage, Quantity],
  template: `
    <div class="container page">
      <h1>Your cart</h1>
      @if (service.cart(); as cart) {
        @if (cart.items.length) {
          <div class="cols">
            <ul>
              @for (i of cart.items; track i.product.id) {
                <li [class.off]="!i.available" [attr.aria-busy]="service.changing() === i.product.id">
                  <a [routerLink]="['/products', i.product.id]" tabindex="-1" aria-hidden="true"
                    ><app-product-image [product]="i.product"
                  /></a>
                  <div class="name">
                    <a [routerLink]="['/products', i.product.id]">{{ i.product.name }}</a>
                    <span class="num">{{ i.product.price | price }} each</span>
                    @if (!i.available) {
                      <strong><app-icon name="circle-alert" [size]="16" /> {{ problem(i) }}</strong>
                    }
                  </div>
                  @if (i.product.isActive && i.product.countInStock) {
                    <app-quantity
                      [value]="i.quantity"
                      [max]="most(i)"
                      [busy]="!!service.changing()"
                      (valueChange)="service.setQuantity(i.product.id, $event > most(i) ? most(i) : $event)"
                    />
                  }
                  <span class="total num">{{ i.lineTotal | price }}</span>
                  <button
                    type="button"
                    class="icon-btn"
                    [attr.aria-label]="'Remove ' + i.product.name"
                    [disabled]="!!service.changing()"
                    (click)="service.remove(i.product.id)"
                  >
                    <app-icon name="trash-2" [stroke]="1.7" />
                  </button>
                </li>
              }
            </ul>

            <aside class="card">
              <h2>Summary</h2>
              <dl>
                <div>
                  <dt>{{ cart.count }} {{ cart.count === 1 ? 'item' : 'items' }}</dt>
                  <dd class="num">{{ cart.totalPrice | price }}</dd>
                </div>
                <div class="sum">
                  <dt>Total</dt>
                  <dd class="num">{{ cart.totalPrice | price }}</dd>
                </div>
              </dl>
              @if (blocked()) {
                <p class="notice bad"><app-icon name="circle-alert" /> Fix or remove the marked products to continue.</p>
                <button type="button" class="btn wide" disabled>Go to checkout</button>
              } @else {
                <a class="btn wide" routerLink="/checkout">Go to checkout</a>
              }
              <p class="cod"><app-icon name="banknote" [size]="20" [stroke]="1.7" /> You pay in cash when the order arrives</p>
            </aside>
          </div>
        } @else {
          <app-message icon="shopping-bag" heading="Your cart is empty" text="Products you add will show here.">
            <a class="btn" routerLink="/products">See all products</a>
          </app-message>
        }
      } @else if (service.failed()) {
        <app-message
          icon="circle-alert"
          heading="Your cart didn't load"
          [text]="service.failed()"
          [retry]="true"
          (again)="service.load()"
        />
      } @else {
        <div class="cols" aria-label="Loading your cart">
          <div class="skeleton wait"></div>
          <div class="skeleton wait"></div>
        </div>
      }
    </div>
  `,
  styles: `
    h1 {
      margin-bottom: 20px;
    }
    .cols {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 350px;
      gap: 28px;
      align-items: start;
    }
    ul {
      border: 1px solid var(--line);
      border-radius: var(--r-lg);
    }
    li {
      display: grid;
      grid-template-columns: 92px minmax(0, 1fr) auto 100px 44px;
      gap: 16px;
      align-items: center;
      padding: 14px 12px 14px 16px;
      transition: opacity var(--fast);
    }
    li + li {
      border-top: 1px solid var(--line);
    }
    [aria-busy='true'] {
      opacity: 0.55;
    }
    app-product-image {
      width: 92px;
      height: 92px;
    }
    .name {
      display: grid;
      gap: 2px;
      font-size: 14px;
    }
    .name a {
      color: var(--c-900);
      font-size: 16px;
      font-weight: 600;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .name a:hover {
      text-decoration: underline;
    }
    .name span {
      color: var(--ink-soft);
    }
    .name strong {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
      color: var(--bad);
      font-weight: 600;
    }
    .off app-product-image {
      opacity: 0.5;
    }
    .total {
      color: var(--c-900);
      font-weight: 700;
      text-align: right;
    }
    aside {
      position: sticky;
      top: 98px;
      display: grid;
      gap: 16px;
    }
    aside h2 {
      font-size: 20px;
    }
    dl {
      display: grid;
      gap: 12px;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }
    dd {
      color: var(--c-900);
      font-weight: 600;
    }
    .sum {
      padding-top: 14px;
      border-top: 1px solid var(--line);
      color: var(--c-900);
      font-size: 19px;
      font-weight: 700;
    }
    .sum dd {
      font-weight: 700;
    }
    .cod {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
    }
    .cod app-icon {
      color: var(--c-700);
    }
    .wait {
      min-height: 280px;
    }
    @media (max-width: 960px) {
      .cols {
        grid-template-columns: minmax(0, 1fr);
      }
      aside {
        position: static;
      }
    }
    @media (max-width: 620px) {
      li {
        grid-template-columns: 76px minmax(0, 1fr) 44px;
        gap: 8px 12px;
        padding: 12px 6px 12px 12px;
      }
      app-product-image {
        width: 76px;
        height: 76px;
      }
      .icon-btn {
        grid-area: 1 / 3;
        align-self: start;
      }
      app-quantity {
        grid-column: 2;
        grid-row: 2;
        justify-self: start;
      }
      .total {
        grid-column: 2 / 4;
        grid-row: 2;
        padding-right: 12px;
      }
    }
  `,
})
export class CartPage {
  protected service = inject(CartService);
  protected blocked = computed(() => this.service.cart()?.items.some((i) => !i.available) ?? false);

  constructor() {
    // Prices and stock may have changed since the cart was last read.
    if (this.service.cart()) this.service.load();
  }

  protected most(i: CartItem) {
    return Math.max(1, Math.min(99, i.product.countInStock));
  }

  protected problem({ product }: CartItem) {
    if (!product.isActive) return 'No longer sold';
    return product.countInStock ? `Only ${product.countInStock} left` : 'Out of stock';
  }
}
