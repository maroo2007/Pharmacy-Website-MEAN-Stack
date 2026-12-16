import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage, isNotFound } from '../core/errors';
import { Order } from '../core/models';
import { ToastService } from '../core/toast.service';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { Modal } from '../shared/modal';
import { StatusBadge } from '../shared/order-status';
import { OrderView } from '../shared/order-view';

@Component({
  selector: 'app-order-page',
  imports: [DatePipe, RouterLink, Icon, Message, Modal, OrderView, StatusBadge],
  template: `
    <div class="container page">
      @if (loaded.error(); as e) {
        @if (missing(e)) {
          <app-message [page]="true" heading="We can't find that order" text="Check the order number, or open it from your orders.">
            <a class="btn" routerLink="/orders">Your orders</a>
          </app-message>
        } @else {
          <app-message
            [page]="true"
            icon="circle-alert"
            heading="The order didn't load"
            [text]="message(e)"
            [retry]="true"
            (again)="loaded.reload()"
          />
        }
      } @else if (loaded.hasValue()) {
        @let o = loaded.value().order;
        @if (placed && o.status === 'placed') {
          <div class="thanks" role="status">
            <app-icon name="package-check" [size]="44" [stroke]="1.4" />
            <div>
              <h1>We have your order</h1>
              <p>Order {{ o.id }} is in. Have the cash ready when it arrives, and watch this page to see where it is.</p>
            </div>
          </div>
        }
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li><a routerLink="/">Home</a></li>
            <li><a routerLink="/orders">Your orders</a></li>
            <li aria-current="page">Order {{ o.id }}</li>
          </ol>
        </nav>
        <div class="page-head">
          <div>
            <div class="name">
              @if (placed && o.status === 'placed') {
                <h2>Order {{ o.id }}</h2>
              } @else {
                <h1>Order {{ o.id }}</h1>
              }
              <app-status [status]="o.status" />
            </div>
            <p>Placed {{ o.createdAt | date: "d MMMM y 'at' h:mm a" }}</p>
          </div>
          @if (o.status === 'placed') {
            <button type="button" class="btn danger" (click)="asking.set(true)">Cancel order</button>
          }
        </div>
        <app-order-view [order]="o" [links]="true" />

        <app-modal heading="Cancel this order?" [open]="asking()" (closed)="asking.set(false)">
          <p>Nothing will be delivered and there's nothing to pay. You can't undo this.</p>
          <div class="choose">
            <button type="button" class="btn ghost" (click)="asking.set(false)">Keep the order</button>
            <button type="button" class="btn danger" [disabled]="busy()" (click)="cancel(o.id)">
              @if (busy()) {
                <span class="spin"></span>
              }
              Cancel order
            </button>
          </div>
        </app-modal>
      } @else {
        <div aria-label="Loading your order">
          <div class="skeleton" style="height: 120px"></div>
          <div class="skeleton" style="height: 320px; margin-top: 20px"></div>
        </div>
      }
    </div>
  `,
  styles: `
    .thanks {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 24px;
      padding: clamp(20px, 3vw, 32px);
      border-radius: var(--r-lg);
      background: var(--c-200);
      color: var(--c-900);
    }
    .thanks app-icon {
      flex: none;
      color: var(--c-700);
    }
    .page-head {
      margin-top: 12px;
    }
    .name {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .choose {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }
    .choose .btn {
      flex: 1 1 160px;
    }
  `,
})
export class OrderPage {
  private http = inject(HttpClient);
  private toasts = inject(ToastService);
  protected message = errorMessage;
  protected missing = isNotFound;
  readonly id = input.required<string>();
  protected placed = !!history.state?.placed;
  protected asking = signal(false);
  protected busy = signal(false);
  protected loaded = httpResource<{ order: Order }>(() => `/api/orders/${encodeURIComponent(this.id())}`);

  protected cancel(id: number) {
    this.busy.set(true);
    this.http.post<{ order: Order }>(`/api/orders/${id}/cancel`, {}).subscribe({
      next: (answer) => {
        this.loaded.set(answer);
        this.toasts.show('The order is cancelled.');
        this.finish();
      },
      error: (err) => {
        // Most often the staff started preparing it a moment ago, so show the new status.
        this.toasts.show(errorMessage(err), 'error');
        this.loaded.reload();
        this.finish();
      },
    });
  }

  private finish() {
    this.busy.set(false);
    this.asking.set(false);
  }
}
