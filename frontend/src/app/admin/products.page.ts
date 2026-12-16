import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, input, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../core/catalog.service';
import { errorMessage, showErrors, showInvalid } from '../core/errors';
import { List, Product } from '../core/models';
import { ToastService } from '../core/toast.service';
import { filled } from '../core/validation';
import { Field } from '../shared/field';
import { FilePick } from '../shared/file-pick';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { Modal } from '../shared/modal';
import { Pager } from '../shared/pager';
import { PricePipe } from '../shared/price.pipe';
import { ProductImage } from '../shared/product-image';
import { SearchBox } from '../shared/search-box';

@Component({
  selector: 'app-admin-products-page',
  imports: [ReactiveFormsModule, RouterLink, Field, FilePick, Icon, Message, Modal, Pager, PricePipe, ProductImage, SearchBox],
  template: `
    <div class="page-head">
      <h1>Products</h1>
      <div class="tools">
        <app-search-box label="Search products" [value]="q()" />
        <button type="button" class="btn" (click)="edit(null)"><app-icon name="plus" [size]="18" /> Add product</button>
      </div>
    </div>
    <nav class="pills" aria-label="Filter">
      <a
        class="pill"
        [routerLink]="[]"
        [queryParams]="{ archived: null, page: null }"
        queryParamsHandling="merge"
        [attr.aria-current]="archived() !== 'true'"
        >On sale</a
      >
      <a
        class="pill"
        [routerLink]="[]"
        [queryParams]="{ archived: 'true', page: null }"
        queryParamsHandling="merge"
        [attr.aria-current]="archived() === 'true'"
        >Archived</a
      >
    </nav>

    @if (list.error(); as e) {
      <app-message icon="circle-alert" heading="The products didn't load" [text]="message(e)" [retry]="true" (again)="list.reload()" />
    } @else if (list.hasValue()) {
      @if (list.value().items.length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col" class="right">Price</th>
                <th scope="col" class="right">In stock</th>
                <th scope="col"><span class="sr">Actions</span></th>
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
                  <td data-label="Price" class="right num">{{ p.price | price }}</td>
                  <td data-label="In stock" class="right num">{{ p.countInStock }}</td>
                  <td class="right">
                    <span class="actions">
                      <button type="button" class="btn ghost small" (click)="edit(p)" [attr.aria-label]="'Edit ' + p.name">
                        <app-icon name="pencil" [size]="16" /> Edit
                      </button>
                      @if (p.isActive) {
                        <button
                          type="button"
                          class="btn ghost small"
                          [disabled]="working() === p.id"
                          (click)="archive(p)"
                          [attr.aria-label]="'Archive ' + p.name"
                        >
                          <app-icon name="archive" [size]="16" /> Archive
                        </button>
                      } @else {
                        <button
                          type="button"
                          class="btn ghost small"
                          [disabled]="working() === p.id"
                          (click)="restore(p)"
                          [attr.aria-label]="'Put back ' + p.name"
                        >
                          <app-icon name="archive-restore" [size]="16" /> Put back
                        </button>
                      }
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
      } @else if (q()) {
        <app-message heading="No products match">
          <a class="btn" routerLink="/admin/products">See all products</a>
        </app-message>
      } @else if (archived() === 'true') {
        <app-message icon="archive" heading="Nothing is archived" text="Archived products leave the shop but stay on old orders." />
      } @else {
        <app-message heading="No products yet" text="Add the first one and it shows in the shop right away." />
      }
    } @else {
      <div class="skeleton wait" aria-label="Loading products"></div>
    }

    <app-modal [heading]="editing() ? 'Edit product' : 'Add a product'" [open]="open()" [side]="true" (closed)="close()">
      <form #productForm class="form" novalidate [formGroup]="form" (ngSubmit)="save(productForm)">
        @if (problem()) {
          <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ problem() }}</p>
        }
        <app-file-pick label="Picture" [current]="editing()?.imageUrl ?? null" (picked)="image = $event" />
        <app-field
          label="Name"
          for="name"
          hint="With the strength and the pack size, like Cetirizine 10 mg, 30 tablets"
          [control]="form.controls.name"
        >
          <input class="input" id="name" maxlength="120" formControlName="name" />
        </app-field>
        <app-field label="Category" for="category" hint="Pick one from the list, or type a new one" [control]="form.controls.category">
          <input class="input" id="category" list="categories" maxlength="60" autocomplete="off" formControlName="category" />
          <datalist id="categories">
            @for (c of catalog.categories(); track c.name) {
              <option [value]="c.name"></option>
            }
          </datalist>
        </app-field>
        <div class="row">
          <app-field label="Price in dollars" for="price" invalid="Use a number with 2 decimals at most" [control]="form.controls.price">
            <input class="input" id="price" inputmode="decimal" maxlength="11" formControlName="price" />
          </app-field>
          <app-field label="Stock" for="countInStock" invalid="Use a whole number" [control]="form.controls.countInStock">
            <input class="input" id="countInStock" inputmode="numeric" maxlength="7" formControlName="countInStock" />
          </app-field>
        </div>
        <app-field
          label="Description"
          for="description"
          hint="What it is for, in one or two sentences"
          [control]="form.controls.description"
        >
          <textarea class="input" id="description" maxlength="2000" formControlName="description"></textarea>
        </app-field>
        <button class="btn" type="submit" [disabled]="busy()">
          @if (busy()) {
            <span class="spin"></span>
          }
          {{ editing() ? 'Save changes' : 'Add product' }}
        </button>
      </form>
    </app-modal>
  `,
  styles: `
    .tools {
      display: flex;
      flex: 1;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
    }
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
    td app-product-image {
      flex: none;
      width: 52px;
      height: 52px;
    }
    .actions {
      display: inline-flex;
      gap: 8px;
    }
    .wait {
      min-height: 420px;
    }
    @media (max-width: 760px) {
      .tools {
        flex-basis: 100%;
      }
      .tools > * {
        flex: 1 1 100%;
      }
      .actions {
        display: flex;
        width: 100%;
        margin-top: 6px;
      }
      .actions .btn {
        flex: 1;
      }
    }
  `,
})
export class AdminProductsPage {
  private http = inject(HttpClient);
  private toasts = inject(ToastService);
  protected catalog = inject(CatalogService);
  private picker = viewChild(FilePick);
  readonly q = input<string>();
  readonly archived = input<string>();
  readonly page = input<string>();
  protected message = errorMessage;

  protected list = httpResource<List<Product>>(() => {
    const params: Record<string, string | number> = {
      page: Math.max(1, Number(this.page()) || 1),
      archived: this.archived() === 'true' ? 'true' : 'false',
    };
    if (this.q()) params['q'] = this.q()!;
    return { url: '/api/products/manage', params };
  });

  protected open = signal(false);
  protected editing = signal<Product | null>(null);
  protected busy = signal(false);
  protected problem = signal('');
  protected working = signal<string | null>(null);
  protected image: File | null = null;
  protected form = inject(NonNullableFormBuilder).group({
    name: ['', filled],
    category: ['', filled],
    price: ['', [Validators.required, Validators.pattern(/^\s*\d{1,8}(\.\d{1,2})?\s*$/)]],
    countInStock: ['', [Validators.required, Validators.pattern(/^\s*\d{1,7}\s*$/)]],
    description: ['', filled],
  });

  protected edit(p: Product | null) {
    this.picker()?.clear();
    this.editing.set(p);
    this.image = null;
    this.problem.set('');
    this.form.reset({
      name: p?.name ?? '',
      category: p?.category ?? '',
      price: p?.price.toFixed(2) ?? '',
      countInStock: p ? String(p.countInStock) : '',
      description: p?.description ?? '',
    });
    this.open.set(true);
  }

  protected close() {
    if ((this.form.dirty || this.image) && !confirm('Close without saving?')) return;
    this.open.set(false);
  }

  protected save(form: HTMLElement) {
    this.problem.set('');
    if (this.form.invalid) return showInvalid(this.form, form);
    this.busy.set(true);
    const data = new FormData();
    for (const [key, value] of Object.entries(this.form.getRawValue())) data.set(key, value);
    if (this.image) data.set('image', this.image);
    const p = this.editing();
    const request = p ? this.http.put(`/api/products/${p.id}`, data) : this.http.post('/api/products', data);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.open.set(false);
        this.changed(p ? 'The changes are saved.' : 'The product is in the shop.');
      },
      error: (err) => {
        this.busy.set(false);
        this.problem.set(showErrors(this.form, err));
      },
    });
  }

  protected archive(p: Product) {
    if (!confirm(`Archive ${p.name}? It leaves the shop, and you can put it back later.`)) return;
    this.working.set(p.id);
    this.http.delete(`/api/products/${p.id}`).subscribe({
      next: () => this.changed(`${p.name} is archived.`),
      error: (err) => this.failed(err),
    });
  }

  protected restore(p: Product) {
    this.working.set(p.id);
    this.http.put(`/api/products/${p.id}`, { isActive: true }).subscribe({
      next: () => this.changed(`${p.name} is back in the shop.`),
      error: (err) => this.failed(err),
    });
  }

  private changed(text: string) {
    this.working.set(null);
    this.list.reload();
    this.catalog.reload();
    this.toasts.show(text);
  }

  private failed(err: unknown) {
    this.working.set(null);
    this.toasts.show(errorMessage(err), 'error');
  }
}
