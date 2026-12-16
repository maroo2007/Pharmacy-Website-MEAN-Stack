import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../core/errors';
import { List, OrderSummary, Stats } from '../core/models';
import { formatPrice } from '../core/site';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { StatusBadge } from '../shared/order-status';
import { PricePipe } from '../shared/price.pipe';

@Component({
  selector: 'app-overview-page',
  imports: [DatePipe, RouterLink, Icon, Message, PricePipe, StatusBadge],
  template: `
    <div class="page-head"><h1>Overview</h1></div>
    @if (stats.error(); as e) {
      <app-message icon="circle-alert" heading="The numbers didn't load" [text]="message(e)" [retry]="true" (again)="stats.reload()" />
    } @else {
      <dl>
        @for (n of numbers(); track n.label) {
          <div [class.alert]="n.alert">
            <dt>{{ n.label }}</dt>
            @if (stats.hasValue()) {
              <dd class="num">{{ n.value }}</dd>
            } @else {
              <dd class="skeleton">&nbsp;</dd>
            }
            <dd class="go">
              <a class="link" [routerLink]="n.path" [queryParams]="n.params">{{ n.go }} <app-icon name="arrow-right" [size]="18" /></a>
            </dd>
          </div>
        }
      </dl>
    }

    <section class="section" aria-labelledby="latest">
      <div class="head-row">
        <h2 id="latest">New orders</h2>
        <a class="link" routerLink="/staff" [queryParams]="{ status: 'placed' }"
          >See them all <app-icon name="arrow-right" [size]="18"
        /></a>
      </div>
      @if (orders.error(); as e) {
        <app-message icon="circle-alert" heading="The orders didn't load" [text]="message(e)" [retry]="true" (again)="orders.reload()" />
      } @else if (orders.hasValue()) {
        @if (orders.value().items.length) {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Placed</th>
                  <th scope="col">Status</th>
                  <th scope="col" class="right">Total</th>
                </tr>
              </thead>
              <tbody>
                @for (o of orders.value().items.slice(0, 6); track o.id) {
                  <tr>
                    <td data-label="Order">
                      <a class="num" [routerLink]="['/staff/orders', o.id]">{{ o.id }}</a>
                    </td>
                    <td data-label="Customer">
                      <strong>{{ o.customer?.name }}</strong>
                    </td>
                    <td data-label="Placed" class="num">{{ o.createdAt | date: 'd MMM, h:mm a' }}</td>
                    <td data-label="Status"><app-status [status]="o.status" /></td>
                    <td data-label="Total" class="right num">
                      <strong>{{ o.totalPrice | price }}</strong>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-message icon="package-check" heading="No new orders" text="Orders show here until someone starts preparing them." />
        }
      } @else {
        <div class="skeleton wait" aria-label="Loading orders"></div>
      }
    </section>
  `,
  styles: `
    dl {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border: 1px solid var(--line);
      border-radius: var(--r-lg);
    }
    dl > div {
      padding: 18px 20px 8px;
    }
    dl > div + div {
      border-left: 1px solid var(--line);
    }
    dt {
      font-size: 14px;
    }
    dd {
      width: fit-content;
      min-width: 60px;
      margin: 2px 0 4px;
      color: var(--c-900);
      font-size: 30px;
      font-weight: 700;
      line-height: 1.3;
    }
    .go {
      margin: 0;
      line-height: inherit;
    }
    .alert dd {
      color: var(--warn);
    }
    .link {
      font-size: 14px;
    }
    .section {
      margin-top: 40px;
    }
    .head-row {
      margin-bottom: 14px;
    }
    h2 {
      font-size: 20px;
    }
    td a {
      display: inline-grid;
      place-items: center;
      min-width: 44px;
      min-height: 44px;
      margin: -8px -10px;
      padding-inline: 10px;
      font-size: 16px;
      font-weight: 700;
    }
    .wait {
      min-height: 260px;
    }
    @media (max-width: 1100px) {
      dl {
        grid-template-columns: 1fr 1fr;
      }
      dl > div:nth-child(3) {
        border-left: 0;
      }
      dl > div:nth-child(n + 3) {
        border-top: 1px solid var(--line);
      }
    }
    @media (max-width: 420px) {
      dl > div {
        padding: 14px 14px 4px;
      }
      dd {
        font-size: 24px;
      }
    }
  `,
})
export class OverviewPage {
  protected message = errorMessage;
  protected stats = httpResource<Stats>(() => '/api/admin/stats');
  protected orders = httpResource<List<OrderSummary>>(() => '/api/orders?status=placed');

  protected numbers = computed(() => {
    const s = this.stats.hasValue() ? this.stats.value() : null;
    return [
      { label: 'Orders today', value: s?.ordersToday, path: '/staff', params: {}, go: 'See orders', alert: false },
      {
        label: 'Sales this month',
        value: formatPrice(s?.salesThisMonth ?? 0),
        path: '/staff',
        params: { status: 'delivered' },
        go: 'Delivered orders',
        alert: false,
      },
      { label: 'Orders waiting', value: s?.ordersWaiting, path: '/staff', params: {}, go: 'Open orders', alert: false },
      { label: 'Low on stock', value: s?.lowStock, path: '/staff/stock', params: { low: 'true' }, go: 'Check stock', alert: !!s?.lowStock },
    ];
  });
}
