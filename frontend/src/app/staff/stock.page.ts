import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../core/errors';
import { List, Product } from '../core/models';
import { LOW_STOCK } from '../core/site';
import { ToastService } from '../core/toast.service';
import { Message } from '../shared/message';
import { Pager } from '../shared/pager';
import { ProductImage } from '../shared/product-image';
import { SearchBox } from '../shared/search-box';

@Component({
  selector: 'app-stock-page',
  imports: [RouterLink, Message, Pager, ProductImage, SearchBox],
  template: `
    <div class="page-head">
      <h1>Stock</h1>
      <app-search-box label="Search products" [value]="q()" />
    </div>
    <nav class="pills" aria-label="Filter">
      <a
        class="pill"
        [routerLink]="[]"
        [queryParams]="{ low: null, page: null }"
        queryParamsHandling="merge"
        [attr.aria-current]="low() !== 'true'"
        >All</a
      >
      <a
        class="pill"
        [routerLink]="[]"
        [queryParams]="{ low: 'true', page: null }"
        queryParamsHandling="merge"
        [attr.aria-current]="low() === 'true'"
        >{{ limit }} or fewer left</a
      >
    </nav>

    @if (list.error(); as e) {
      <app-message icon="circle-alert" heading="The stock didn't load" [text]="message(e)" [retry]="true" (again)="list.reload()" />
    } @else if (list.hasValue()) {
      @if (list.value().items.length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col">State</th>
                <th scope="col">Count</th>
              </tr>
            </thead>
            <tbody>
              @for (p of list.value().items; track p.id) {
                <tr>
                  <td>
                    <span class="product"
                      ><app-product-image [product]="p" /> <strong>{{ p.name }}</strong></span
                    >
                  </td>
                  <td data-label="Category">{{ p.category }}</td>
                  <td data-label="State">
                    @if (!p.countInStock) {
                      <span class="badge bad">Out of stock</span>
                    } @else if (p.countInStock <= limit) {
                      <span class="badge warn">Low</span>
                    } @else {
                      <span class="badge">In stock</span>
                    }
                  </td>
                  <td data-label="Count">
                    <form (submit)="save($event, p, box.value)">
                      <input
                        #box
                        class="input num"
                        type="number"
                        min="0"
                        max="1000000"
                        step="1"
                        inputmode="numeric"
                        required
                        [value]="p.countInStock"
                        [attr.aria-label]="'Count of ' + p.name"
                      />
                      <button class="btn ghost small" type="submit" [disabled]="saving() === p.id">Save</button>
                    </form>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
      } @else {
        <app-message [heading]="low() === 'true' && !q() ? 'Nothing is running low' : 'No products match'">
          <a class="btn" routerLink="/staff/stock">See all products</a>
        </app-message>
      }
    } @else {
      <div class="skeleton wait" aria-label="Loading stock"></div>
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
    .product {
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
    }
    app-product-image {
      flex: none;
      width: 48px;
      height: 48px;
    }
    form {
      display: flex;
      gap: 8px;
    }
    .input {
      width: 104px;
    }
    .wait {
      min-height: 420px;
    }
  `,
})
export class StockPage {
  private http = inject(HttpClient);
  private toasts = inject(ToastService);
  readonly q = input<string>();
  readonly low = input<string>();
  readonly page = input<string>();
  protected limit = LOW_STOCK;
  protected message = errorMessage;
  protected saving = signal<string | null>(null);

  protected list = httpResource<List<Product>>(() => {
    const params: Record<string, string | number> = { page: Math.max(1, Number(this.page()) || 1), archived: 'false' };
    if (this.q()) params['q'] = this.q()!;
    if (this.low() === 'true') params['low'] = 'true';
    return { url: '/api/products/manage', params };
  });

  protected save(event: Event, product: Product, count: string) {
    event.preventDefault();
    if (this.saving()) return;
    this.saving.set(product.id);
    this.http.patch<{ product: Product }>(`/api/products/${product.id}/stock`, { countInStock: count }).subscribe({
      next: ({ product: saved }) => {
        this.saving.set(null);
        this.list.update((l) => l && { ...l, items: l.items.map((p) => (p.id === saved.id ? saved : p)) });
        this.toasts.show(`${saved.name}: ${saved.countInStock} in stock`);
      },
      error: (err) => {
        this.saving.set(null);
        this.toasts.show(errorMessage(err), 'error');
      },
    });
  }
}
