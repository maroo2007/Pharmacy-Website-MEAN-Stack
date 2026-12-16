import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../core/errors';
import { List, OrderStatus, OrderSummary, STATUS_LABEL } from '../core/models';
import { Message } from '../shared/message';
import { StatusBadge } from '../shared/order-status';
import { Pager } from '../shared/pager';
import { PricePipe } from '../shared/price.pipe';
import { SearchBox } from '../shared/search-box';

@Component({
  selector: 'app-staff-orders-page',
  imports: [DatePipe, RouterLink, Message, Pager, PricePipe, SearchBox, StatusBadge],
  template: `
    <div class="page-head">
      <h1>Orders</h1>
      <app-search-box label="Phone or order number" [value]="q()" />
    </div>
    <nav class="pills" aria-label="Status">
      <a
        class="pill"
        [routerLink]="[]"
        [queryParams]="{ status: null, page: null }"
        queryParamsHandling="merge"
        [attr.aria-current]="!status()"
        >All</a
      >
      @for (s of statuses; track s[0]) {
        <a
          class="pill"
          [routerLink]="[]"
          [queryParams]="{ status: s[0], page: null }"
          queryParamsHandling="merge"
          [attr.aria-current]="status() === s[0]"
          >{{ s[1] }}</a
        >
      }
    </nav>

    @if (list.error(); as e) {
      <app-message icon="circle-alert" heading="The orders didn't load" [text]="message(e)" [retry]="true" (again)="list.reload()" />
    } @else if (list.hasValue()) {
      @if (list.value().items.length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">City</th>
                <th scope="col">Placed</th>
                <th scope="col">Status</th>
                <th scope="col" class="right">Items</th>
                <th scope="col" class="right">Total</th>
              </tr>
            </thead>
            <tbody>
              @for (o of list.value().items; track o.id) {
                <tr>
                  <td data-label="Order">
                    <a class="num" [routerLink]="['/staff/orders', o.id]">{{ o.id }}</a>
                  </td>
                  <td data-label="Customer">
                    <span
                      ><strong>{{ o.customer?.name }}</strong
                      ><br /><span class="num">{{ o.address.phone }}</span></span
                    >
                  </td>
                  <td data-label="City">{{ o.address.city }}</td>
                  <td data-label="Placed" class="num">{{ o.createdAt | date: 'd MMM, h:mm a' }}</td>
                  <td data-label="Status"><app-status [status]="o.status" /></td>
                  <td data-label="Items" class="right num">{{ o.itemCount }}</td>
                  <td data-label="Total" class="right num">
                    <strong>{{ o.totalPrice | price }}</strong>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
      } @else if (q() || status()) {
        <app-message icon="clipboard-list" heading="No orders match" text="Try another status, or check the number.">
          <a class="btn" routerLink="/staff">See all orders</a>
        </app-message>
      } @else {
        <app-message icon="clipboard-list" heading="No orders yet" text="New orders show here as soon as a customer places one." />
      }
    } @else {
      <div class="skeleton wait" aria-label="Loading orders"></div>
    }
  `,
  styles: `
    .pills {
      margin-bottom: 18px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      font-size: 14px;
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
      min-height: 420px;
    }
    @media (max-width: 760px) {
      .pills {
        flex-wrap: nowrap;
        margin-inline: -15px;
        padding-inline: 15px;
        overflow-x: auto;
        scrollbar-width: none;
      }
    }
  `,
})
export class StaffOrdersPage {
  readonly q = input<string>();
  readonly status = input<string>();
  readonly page = input<string>();
  protected message = errorMessage;
  protected statuses = Object.entries(STATUS_LABEL) as [OrderStatus, string][];

  protected list = httpResource<List<OrderSummary>>(() => {
    const params: Record<string, string | number> = { page: Math.max(1, Number(this.page()) || 1) };
    if (this.q()) params['q'] = this.q()!;
    if (this.status() && this.status()! in STATUS_LABEL) params['status'] = this.status()!;
    return { url: '/api/orders', params };
  });
}
