import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { Icon } from '../shared/icon';
import { Modal } from '../shared/modal';
import { PricePipe } from '../shared/price.pipe';
import { ProductImage } from '../shared/product-image';
import { Quantity } from '../shared/quantity';

@Component({
  selector: 'app-added-to-cart',
  imports: [RouterLink, Icon, Modal, PricePipe, ProductImage, Quantity],
  template: `
    <app-modal heading="Added to your cart" icon="circle-check" [open]="!!item()" (closed)="close()">
      @if (item(); as i) {
        <div class="item">
          <app-product-image [product]="i.product" />
          <div>
            <p class="name">{{ i.product.name }}</p>
            <p class="price num">{{ i.product.price | price }}</p>
          </div>
          <div class="tools">
            <app-quantity
              [value]="i.quantity"
              [max]="max(i.product.countInStock)"
              [busy]="!!cart.changing()"
              (valueChange)="cart.setQuantity(i.product.id, $event)"
            />
            <button type="button" class="icon-btn" [attr.aria-label]="'Remove ' + i.product.name" (click)="cart.remove(i.product.id)">
              <app-icon name="trash-2" [size]="18" />
            </button>
          </div>
        </div>
        <p class="total">
          Cart total <strong class="num">{{ cart.cart()!.totalPrice | price }}</strong>
        </p>
        <div class="actions">
          <button type="button" class="btn ghost" (click)="close()">Keep shopping</button>
          <button type="button" class="btn" (click)="checkout()">Check out</button>
        </div>
        <a class="all" routerLink="/cart" (click)="close()">See your cart</a>
      }
    </app-modal>
  `,
  styles: `
    .item {
      display: grid;
      grid-template-columns: 72px 1fr;
      gap: 4px 14px;
      align-items: center;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--line);
    }
    .name {
      color: var(--c-900);
      font-size: 15px;
      font-weight: 600;
      line-height: 1.35;
    }
    .price {
      margin-top: 4px;
      color: var(--c-900);
      font-weight: 700;
    }
    .tools {
      grid-column: 2;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .total {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin: 14px 0;
      font-size: 15px;
    }
    .total strong {
      color: var(--c-900);
      font-size: 19px;
    }
    .actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .actions .btn {
      padding-inline: 10px;
    }
    .all {
      display: block;
      width: max-content;
      margin: 8px auto -8px;
      padding: 10px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }
    .all:hover {
      text-decoration: underline;
    }
  `,
})
export class AddedToCart {
  protected cart = inject(CartService);
  private router = inject(Router);
  protected item = computed(() => this.cart.cart()?.items.find((i) => i.product.id === this.cart.added()));
  protected max = (stock: number) => Math.min(99, stock);

  protected close() {
    this.cart.added.set(null);
  }

  protected checkout() {
    this.close();
    this.router.navigateByUrl('/checkout');
  }
}
