import { Component, computed, ElementRef, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { Product } from '../core/models';
import { LOW_STOCK } from '../core/site';
import { Icon } from './icon';
import { PricePipe } from './price.pipe';
import { ProductImage } from './product-image';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, Icon, PricePipe, ProductImage],
  template: `
    @let p = product();
    <article>
      <div class="pic" #pic>
        <app-product-image [product]="p" />
        @if (stock(); as s) {
          <span class="badge stock" [class.bad]="s.out" [class.warn]="!s.out">{{ s.text }}</span>
        }
        <span class="badge cat">{{ p.category }}</span>
      </div>
      <h3>
        <a [routerLink]="['/products', p.id]" (click)="morph()">{{ p.name }}</a>
      </h3>
      <p class="desc">{{ p.description }}</p>
      <div class="buy">
        <span class="price num">{{ p.price | price }}</span>
        <button
          type="button"
          class="bag"
          [disabled]="!p.countInStock || cart.adding() === p.id"
          [attr.aria-label]="p.countInStock ? 'Add ' + p.name + ' to cart' : p.name + ' is out of stock'"
          (click)="cart.add(p)"
        >
          @if (cart.adding() === p.id) {
            <span class="spin"></span>
          } @else {
            <app-icon name="shopping-bag" [size]="22" [stroke]="1.8" />
          }
        </button>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    article {
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 5px 5px 8px;
      border-radius: var(--r-sm);
      background: #fff;
    }
    .pic {
      position: relative;
      aspect-ratio: 1;
      border: 1px solid var(--line);
      border-radius: 2px;
      overflow: hidden;
      background: #fff;
    }
    .pic app-product-image {
      height: 100%;
      padding: 8px;
      transition: transform var(--slow) var(--ease);
    }
    article:hover .pic app-product-image {
      transform: scale(1.045);
    }
    .stock {
      position: absolute;
      top: 4px;
      right: 4px;
    }
    .cat {
      position: absolute;
      left: 0;
      bottom: 0;
      border-radius: 0 var(--r-sm) 0 0;
      font-weight: 500;
    }
    h3 {
      margin: 10px 4px 0;
      font-size: 14px;
      font-weight: 600;
      line-height: 18px;
    }
    h3 a {
      color: var(--c-900);
      text-decoration: none;
    }
    h3 a::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: var(--r-sm);
    }
    h3 a:focus-visible {
      outline: none;
    }
    h3 a:focus-visible::after {
      outline: 3px solid var(--c-500);
      outline-offset: 2px;
    }
    article:hover h3 a {
      color: var(--c-700);
    }
    .desc {
      display: -webkit-box;
      margin: 4px 4px 0;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      color: var(--ink-soft);
      font-size: 13px;
      line-height: 18px;
    }
    .buy {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin: auto 4px 0;
      padding-top: 12px;
    }
    .price {
      color: var(--c-900);
      font-size: 19px;
      font-weight: 700;
    }
    .bag {
      position: relative;
      z-index: 1;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: var(--r);
      background: var(--c-600);
      color: #fff;
      transition:
        background-color var(--fast),
        transform var(--fast) var(--ease);
    }
    .bag:hover {
      background: var(--c-800);
    }
    .bag:active {
      transform: scale(0.92);
    }
    .bag:disabled {
      background: #e8eaeb;
      color: #6b737d;
      transform: none;
    }
  `,
})
export class ProductCard {
  protected cart = inject(CartService);
  readonly product = input.required<Product>();
  private pic = viewChild.required<ElementRef<HTMLElement>>('pic');

  protected stock = computed(() => {
    const left = this.product().countInStock;
    if (!left) return { text: 'Out of stock', out: true };
    return left <= LOW_STOCK ? { text: `Only ${left} left`, out: false } : null;
  });

  /** The picture grows into the one on the product page. */
  protected morph() {
    this.pic().nativeElement.style.viewTransitionName = 'product-image';
  }
}
