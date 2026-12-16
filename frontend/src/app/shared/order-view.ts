import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order } from '../core/models';
import { Icon } from './icon';
import { OrderSteps, StatusBadge } from './order-status';
import { PricePipe } from './price.pipe';

/** The body of one order, the same for the customer and for the staff. */
@Component({
  selector: 'app-order-view',
  imports: [DatePipe, RouterLink, Icon, OrderSteps, PricePipe, StatusBadge],
  template: `
    @if (order().status !== 'cancelled') {
      <app-order-steps class="card" [status]="order().status" />
    }
    <div class="cols">
      <section class="card" aria-labelledby="items">
        <h2 id="items">Products</h2>
        <ul class="items">
          @for (i of order().items; track i.productId) {
            <li>
              <span class="num">{{ i.quantity }} ×</span>
              @if (links()) {
                <a [routerLink]="['/products', i.productId]">{{ i.name }}</a>
              } @else {
                <span>{{ i.name }}</span>
              }
              <small class="num">{{ i.price | price }} each</small>
              <strong class="num">{{ i.price * i.quantity | price }}</strong>
            </li>
          }
        </ul>
        <p class="sum">
          <span>Total</span> <span class="num">{{ order().totalPrice | price }}</span>
        </p>
        <p class="cod"><app-icon name="banknote" [size]="20" [stroke]="1.7" /> Cash on delivery</p>
      </section>

      <div class="side">
        <section class="card" aria-labelledby="address">
          <h2 id="address">Delivery</h2>
          @if (order(); as o) {
            @if (!links() && o.customer) {
              <p>
                <strong>{{ o.customer.name }}</strong
                ><br />{{ o.customer.email }}
              </p>
            }
            <address>
              {{ o.address.street }}, building {{ o.address.building }}<br />
              Floor {{ o.address.floor }}, apartment {{ o.address.apartment }}<br />
              {{ o.address.city }}
            </address>
            <a class="link num" [href]="'tel:' + o.address.phone"><app-icon name="phone" [size]="18" /> {{ o.address.phone }}</a>
          }
        </section>

        <section class="card" aria-labelledby="history">
          <h2 id="history">What happened</h2>
          <ol>
            @for (h of order().history; track $index) {
              <li>
                <app-status [status]="h.status" />
                <time class="num" [attr.datetime]="h.changedAt">{{ h.changedAt | date: 'd MMM y, h:mm a' }}</time>
                @if (h.changedBy) {
                  <small>by {{ h.changedBy }}</small>
                }
                @if (h.reason) {
                  <p>{{ h.reason }}</p>
                }
              </li>
            }
          </ol>
        </section>
      </div>
    </div>
  `,
  styles: `
    app-order-steps {
      display: block;
      margin-bottom: 20px;
    }
    .cols {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }
    .side {
      display: grid;
      gap: 20px;
    }
    h2 {
      margin-bottom: 12px;
      font-size: 18px;
    }
    .items li {
      display: grid;
      grid-template-columns: 40px minmax(0, 1fr) auto;
      gap: 0 8px;
      padding: 12px 0;
      border-bottom: 1px solid var(--line);
      overflow-wrap: anywhere;
    }
    .items li > .num:first-child {
      color: var(--c-900);
      font-weight: 600;
    }
    .items a,
    .items li > span {
      color: var(--c-900);
      font-weight: 500;
    }
    .items strong {
      color: var(--c-900);
      grid-area: 1 / 3;
    }
    .items small {
      grid-column: 2;
      color: var(--ink-soft);
      font-size: 13px;
    }
    .sum {
      display: flex;
      justify-content: space-between;
      padding: 16px 0 10px;
      color: var(--c-900);
      font-size: 20px;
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
    address {
      font-style: normal;
      overflow-wrap: anywhere;
    }
    .side p {
      margin-bottom: 8px;
      overflow-wrap: anywhere;
    }
    .side strong {
      color: var(--c-900);
    }
    ol {
      display: grid;
      gap: 12px;
    }
    ol li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 10px;
      font-size: 14px;
    }
    small {
      color: var(--ink-soft);
      font-size: 13px;
    }
    ol p {
      width: 100%;
      margin: 0;
    }
    @media (max-width: 860px) {
      .cols {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class OrderView {
  readonly order = input.required<Order>();
  /** Customers get links to the products. Staff get the customer's name instead. */
  readonly links = input(false);
}
