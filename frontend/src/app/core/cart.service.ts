import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { errorMessage } from './errors';
import { Cart, Product } from './models';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class CartService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toasts = inject(ToastService);

  readonly cart = signal<Cart | null>(null);
  readonly failed = signal('');
  readonly count = computed(() => this.cart()?.count ?? 0);
  /** The product being added, so only its button shows the wait. */
  readonly adding = signal<string | null>(null);
  /** The product shown in the "added to your cart" window. */
  readonly added = signal<string | null>(null);
  readonly changing = signal<string | null>(null);

  constructor() {
    const customerId = computed(() => (this.auth.role() === 'customer' ? this.auth.user()!.id : null));
    effect(() => {
      const id = customerId();
      untracked(() => (id ? this.load() : this.cart.set(null)));
    });
  }

  load() {
    this.failed.set('');
    this.http.get<Cart>('/api/cart').subscribe({
      next: (cart) => this.cart.set(cart),
      error: (err) => this.failed.set(errorMessage(err)),
    });
  }

  add(product: Product, quantity = 1) {
    const role = this.auth.role();
    if (!role) {
      this.router.navigate(['/login'], { queryParams: { next: `/products/${product.id}` } });
      return;
    }
    if (role !== 'customer') {
      this.toasts.show('Staff and admin accounts have no cart. Use a customer account to order.', 'error');
      return;
    }
    if (this.adding()) return;
    this.adding.set(product.id);
    this.http
      .post<Cart>('/api/cart', { productId: product.id, quantity })
      .pipe(finalize(() => this.adding.set(null)))
      .subscribe({
        next: (cart) => {
          this.cart.set(cart);
          this.added.set(product.id);
        },
        error: (err) => this.toasts.show(errorMessage(err), 'error'),
      });
  }

  setQuantity(productId: string, quantity: number) {
    this.change(productId, this.http.put<Cart>(`/api/cart/item/${productId}`, { quantity }));
  }

  remove(productId: string) {
    this.change(productId, this.http.delete<Cart>(`/api/cart/item/${productId}`));
  }

  private change(productId: string, request: ReturnType<HttpClient['get']>) {
    if (this.changing()) return;
    this.changing.set(productId);
    request
      .pipe(
        tap((cart) => this.cart.set(cart as Cart)),
        finalize(() => this.changing.set(null)),
      )
      .subscribe({ error: (err) => this.toasts.show(errorMessage(err), 'error') });
  }
}
