import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, ElementRef, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { errorMessage, isNotFound, showInvalid } from '../core/errors';
import { Order, OrderStatus, STATUS_LABEL } from '../core/models';
import { ToastService } from '../core/toast.service';
import { filled } from '../core/validation';
import { Field } from '../shared/field';
import { Message } from '../shared/message';
import { Modal } from '../shared/modal';
import { StatusBadge } from '../shared/order-status';
import { OrderView } from '../shared/order-view';

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  placed: { status: 'preparing', label: 'Start preparing' },
  preparing: { status: 'out_for_delivery', label: 'Send out for delivery' },
  out_for_delivery: { status: 'delivered', label: 'Mark as delivered' },
};

@Component({
  selector: 'app-staff-order-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, Field, Message, Modal, OrderView, StatusBadge],
  template: `
    @if (loaded.error(); as e) {
      @if (missing(e)) {
        <app-message [page]="true" heading="There is no order with that number">
          <a class="btn" routerLink="/staff">See all orders</a>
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
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><a routerLink="/staff">Orders</a></li>
          <li aria-current="page">Order {{ o.id }}</li>
        </ol>
      </nav>
      <div class="page-head">
        <div>
          <div class="name">
            <h1>Order {{ o.id }}</h1>
            <app-status [status]="o.status" />
          </div>
          <p>Placed {{ o.createdAt | date: "d MMMM y 'at' h:mm a" }}</p>
        </div>
        @if (next(); as n) {
          <div class="do">
            <button type="button" class="btn danger" [disabled]="busy()" (click)="asking.set(true)">Cancel order</button>
            <button type="button" class="btn" [disabled]="busy()" (click)="move(o.id, n.status)">
              @if (busy() && !asking()) {
                <span class="spin"></span>
              }
              {{ n.label }}
            </button>
          </div>
        }
      </div>
      <app-order-view [order]="o" />

      <app-modal heading="Cancel this order?" [open]="asking()" (closed)="asking.set(false)">
        <form class="form" novalidate [formGroup]="form" (ngSubmit)="cancel(o.id)">
          <p>The products go back to stock. The customer sees the reason you write.</p>
          <app-field label="Reason" for="reason" [control]="form.controls.reason">
            <textarea class="input" id="reason" maxlength="300" formControlName="reason"></textarea>
          </app-field>
          <div class="do">
            <button type="button" class="btn ghost" (click)="asking.set(false)">Keep the order</button>
            <button type="submit" class="btn danger" [disabled]="busy()">
              @if (busy()) {
                <span class="spin"></span>
              }
              Cancel order
            </button>
          </div>
        </form>
      </app-modal>
    } @else {
      <div aria-label="Loading the order">
        <div class="skeleton" style="height: 120px"></div>
        <div class="skeleton" style="height: 320px; margin-top: 20px"></div>
      </div>
    }
  `,
  styles: `
    .page-head {
      margin-top: 10px;
    }
    .name {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .do {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    form .do .btn {
      flex: 1 1 150px;
    }
    @media (max-width: 620px) {
      .do {
        width: 100%;
      }
      .do .btn {
        flex: 1 1 150px;
      }
    }
  `,
})
export class StaffOrderPage {
  private http = inject(HttpClient);
  private toasts = inject(ToastService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected message = errorMessage;
  protected missing = isNotFound;
  readonly id = input.required<string>();
  protected asking = signal(false);
  protected busy = signal(false);
  protected form = inject(NonNullableFormBuilder).group({ reason: ['', filled] });
  protected loaded = httpResource<{ order: Order }>(() => `/api/orders/${encodeURIComponent(this.id())}`);
  protected next = computed(() => (this.loaded.hasValue() ? NEXT[this.loaded.value().order.status] : undefined));

  protected move(id: number, status: OrderStatus) {
    this.send(
      this.http.patch<{ order: Order }>(`/api/orders/${id}/status`, { status }),
      `Order ${id}: ${STATUS_LABEL[status].toLowerCase()}`,
    );
  }

  protected cancel(id: number) {
    if (this.form.invalid) return showInvalid(this.form, this.host.nativeElement);
    this.send(this.http.post<{ order: Order }>(`/api/orders/${id}/cancel`, this.form.getRawValue()), `Order ${id} is cancelled`);
  }

  private send(request: Observable<{ order: Order }>, done: string) {
    this.busy.set(true);
    request.subscribe({
      next: (answer) => {
        this.loaded.set(answer);
        this.toasts.show(done);
        this.finish();
      },
      error: (err) => {
        // Someone else may have moved it first, so show where it is now.
        this.toasts.show(errorMessage(err), 'error');
        this.loaded.reload();
        this.finish();
      },
    });
  }

  private finish() {
    this.busy.set(false);
    this.asking.set(false);
    this.form.reset();
  }
}
