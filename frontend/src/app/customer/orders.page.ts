import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../core/errors';
import { List, OrderSummary } from '../core/models';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { StatusBadge } from '../shared/order-status';
import { Pager } from '../shared/pager';
import { PricePipe } from '../shared/price.pipe';

@Component({
  selector: 'app-orders-page',
  imports: [DatePipe, RouterLink, Icon, Message, Pager, PricePipe, StatusBadge],
  template: `
    <div class="container page">
      <h1>Your orders</h1>
      @if (list.error(); as e) {
        <app-message icon="circle-alert" heading="Your orders didn't load" [text]="message(e)" [retry]="true" (again)="list.reload()" />
      } @else if (list.hasValue()) {
        @if (list.value().items.length) {
          <ul>
            @for (o of list.value().items; track o.id) {
              <li>
                <a [routerLink]="['/orders', o.id]">
                  <span class="tile big"><app-icon name="package" [size]="26" [stroke]="1.6" /></span>
                  <span class="what">
                    <strong class="num">Order {{ o.id }}</strong>
                    {{ o.createdAt | date: 'd MMMM y' }}, {{ o.itemCount }} {{ o.itemCount === 1 ? 'item' : 'items' }}
                  </span>
                  <app-status [status]="o.status" />
                  <span class="total num">{{ o.totalPrice | price }}</span>
                  <span class="round"><app-icon name="arrow-right" [size]="18" /></span>
                </a>
              </li>
            }
          </ul>
          <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
        } @else {
          <app-message icon="package" heading="No orders yet" text="After you order, you can follow it here.">
            <a class="btn" routerLink="/products">See all products</a>
          </app-message>
        }
      } @else {
        <div aria-label="Loading your orders">
          @for (n of [1, 2, 3]; track n) {
            <div class="skeleton wait"></div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 900px;
    }
    h1 {
      margin-bottom: 20px;
    }
    ul {
      border: 1px solid var(--line);
      border-radius: var(--r-lg);
      overflow: hidden;
    }
    li + li {
      border-top: 1px solid var(--line);
    }
    a:not(.btn) {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto 100px auto;
      align-items: center;
      gap: 18px;
      padding: 16px 18px;
      color: inherit;
      font-size: 14px;
      text-decoration: none;
      transition: background-color var(--fast);
    }
    li a:focus-visible {
      outline-offset: -3px;
    }
    li a:hover {
      background: var(--c-100);
    }
    .what strong {
      display: block;
      color: var(--c-900);
      font-size: 17px;
    }
    .total {
      color: var(--c-900);
      font-size: 16px;
      font-weight: 700;
      text-align: right;
    }
    .wait {
      height: 88px;
      margin-bottom: 10px;
    }
    @media (max-width: 620px) {
      li a {
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 8px 12px;
      }
      .tile,
      .round {
        display: none;
      }
      app-status {
        justify-self: start;
        grid-row: 2;
      }
      .total {
        grid-area: 1 / 2;
      }
    }
  `,
})
export class OrdersPage {
  readonly page = input<string>();
  protected message = errorMessage;
  protected list = httpResource<List<OrderSummary>>(() => ({
    url: '/api/orders/mine',
    params: { page: Math.max(1, Number(this.page()) || 1) },
  }));
}
