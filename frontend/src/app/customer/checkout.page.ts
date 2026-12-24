import { HttpClient } from '@angular/common/http';
import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { showErrors, showInvalid } from '../core/errors';
import { HasUnsavedChanges } from '../core/guards';
import { Order } from '../core/models';
import { filled, PHONE, PHONE_HINT } from '../core/validation';
import { Field } from '../shared/field';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { PricePipe } from '../shared/price.pipe';
import { CardForm, cardGroup } from './card-form';

@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, RouterLink, CardForm, Field, Icon, Message, PricePipe],
  template: `
    <div class="container page">
      <h1>Checkout</h1>
      @if (cart.cart(); as bag) {
        @if (!bag.items.length) {
          <app-message icon="shopping-bag" heading="Your cart is empty" text="Add something first, then come back to check out.">
            <a class="btn" routerLink="/products">See all products</a>
          </app-message>
        } @else {
          <form class="cols" novalidate [formGroup]="form" (ngSubmit)="submit()">
            <div class="main">
              <section aria-labelledby="where">
                <h2 id="where">Where should we bring it?</h2>
                <div class="form">
                  <div class="row">
                    <app-field label="City" for="city" [control]="c.city">
                      <input class="input" id="city" autocomplete="address-level2" maxlength="80" formControlName="city" />
                    </app-field>
                    <app-field label="Street" for="street" [control]="c.street">
                      <input class="input" id="street" autocomplete="address-line1" maxlength="160" formControlName="street" />
                    </app-field>
                  </div>
                  <div class="three">
                    <app-field label="Building" for="building" [control]="c.building">
                      <input class="input" id="building" maxlength="40" formControlName="building" />
                    </app-field>
                    <app-field label="Floor" for="floor" [control]="c.floor">
                      <input class="input" id="floor" maxlength="20" formControlName="floor" />
                    </app-field>
                    <app-field label="Apartment" for="apartment" [control]="c.apartment">
                      <input class="input" id="apartment" maxlength="20" formControlName="apartment" />
                    </app-field>
                  </div>
                  <app-field
                    label="Phone"
                    for="phone"
                    hint="We call this number if we can't find you"
                    [control]="c.phone"
                    [invalid]="phoneHint"
                  >
                    <input class="input" id="phone" type="tel" autocomplete="tel" formControlName="phone" />
                  </app-field>
                </div>
              </section>

              <section aria-labelledby="pay">
                <h2 id="pay">How do you want to pay?</h2>
                <div class="options" role="radiogroup" aria-labelledby="pay">
                  <label class="option">
                    <input type="radio" name="payment" [checked]="!byCard()" (change)="byCard.set(false)" />
                    <app-icon name="banknote" [size]="26" [stroke]="1.6" />
                    <span><strong>Cash on delivery</strong> Pay the person who brings the order</span>
                  </label>
                  <label class="option">
                    <input type="radio" name="payment" [checked]="byCard()" (change)="byCard.set(true)" />
                    <app-icon name="credit-card" [size]="26" [stroke]="1.6" />
                    <span><strong>Card</strong> Visa or Mastercard</span>
                  </label>
                </div>
                @if (byCard()) {
                  <p class="notice trial">
                    <app-icon name="circle-alert" />
                    <span>
                      Card payment isn't switched on yet. We don't charge, send or save your card, and you pay for this order in cash when
                      it arrives.
                    </span>
                  </p>
                  <app-card-form [group]="card" />
                }
              </section>
            </div>

            <aside class="card">
              <h2>Summary</h2>
              <ul>
                @for (i of bag.items; track i.product.id) {
                  <li>
                    <span class="num">{{ i.quantity }} ×</span>
                    <span>{{ i.product.name }}</span>
                    <span class="num">{{ i.lineTotal | price }}</span>
                  </li>
                }
              </ul>
              <a class="edit" routerLink="/cart">Change the cart</a>
              <p class="sum">
                <span>Total</span> <span class="num">{{ bag.totalPrice | price }}</span>
              </p>
              @if (blocked()) {
                <p class="notice bad">
                  <app-icon name="circle-alert" /> <span>Some products ran out. <a routerLink="/cart">Open your cart</a> to fix them.</span>
                </p>
              } @else if (problem()) {
                <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ problem() }}</p>
              }
              <button class="btn wide" type="submit" [disabled]="busy() || blocked()">
                @if (busy()) {
                  <span class="spin"></span>
                }
                Place order
              </button>
            </aside>
          </form>
        }
      } @else if (cart.failed()) {
        <app-message icon="circle-alert" heading="Your cart didn't load" [text]="cart.failed()" [retry]="true" (again)="cart.load()" />
      } @else {
        <div class="cols" aria-label="Loading checkout">
          <div class="skeleton wait"></div>
          <div class="skeleton wait"></div>
        </div>
      }
    </div>
  `,
  styles: `
    h1 {
      margin-bottom: 24px;
    }
    .cols {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 370px;
      gap: 40px;
      align-items: start;
    }
    .main {
      display: grid;
      gap: 36px;
    }
    h2 {
      margin-bottom: 16px;
      font-size: 19px;
    }
    .three {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px 16px;
      align-items: start;
    }
    .option {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 18px;
      border: 1px solid var(--line-strong);
      border-radius: var(--r);
      font-size: 14px;
      cursor: pointer;
      transition:
        background-color var(--fast),
        border-color var(--fast);
    }
    .option:hover {
      border-color: var(--c-600);
    }
    .option:has(:checked) {
      border-color: var(--c-600);
      background: var(--c-100);
    }
    .options {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
      gap: 12px 16px;
    }
    .notice.trial {
      margin: 16px 0 24px;
      font-size: 14px;
    }
    .option input {
      flex: none;
      width: 20px;
      height: 20px;
    }
    .option app-icon {
      color: var(--c-700);
    }
    .option strong {
      display: block;
      color: var(--c-900);
      font-size: 16px;
    }
    aside {
      position: sticky;
      top: 20px;
    }
    li {
      display: grid;
      grid-template-columns: 34px 1fr auto;
      gap: 8px;
      padding: 6px 0;
      font-size: 14px;
      overflow-wrap: anywhere;
    }
    li .num {
      color: var(--c-900);
      font-weight: 600;
    }
    .edit {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      font-size: 14px;
      font-weight: 600;
    }
    .sum {
      display: flex;
      justify-content: space-between;
      margin: 4px 0 16px;
      padding-top: 14px;
      border-top: 1px solid var(--line);
      color: var(--c-900);
      font-size: 20px;
      font-weight: 700;
    }
    .notice {
      margin-bottom: 14px;
    }
    .wait {
      min-height: 340px;
    }
    @media (max-width: 960px) {
      .cols {
        grid-template-columns: minmax(0, 1fr);
        gap: 28px;
      }
      aside {
        position: static;
      }
    }
  `,
})
export class CheckoutPage implements HasUnsavedChanges {
  private http = inject(HttpClient);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected cart = inject(CartService);
  protected phoneHint = PHONE_HINT;
  protected busy = signal(false);
  protected problem = signal('');
  protected blocked = computed(() => this.cart.cart()?.items.some((i) => !i.available) ?? false);
  private done = false;
  protected form = inject(NonNullableFormBuilder).group({
    city: ['', filled],
    street: ['', filled],
    building: ['', filled],
    floor: ['', filled],
    apartment: ['', filled],
    phone: [inject(AuthService).user()?.phone ?? '', [filled, PHONE]],
  });
  protected c = this.form.controls;
  protected byCard = signal(false);
  protected card = cardGroup(inject(NonNullableFormBuilder));

  constructor() {
    if (this.cart.cart()) this.cart.load();
  }

  hasUnsavedChanges() {
    return (this.form.dirty || this.card.dirty) && !this.done;
  }

  protected submit() {
    this.problem.set('');
    if (this.busy()) return;
    const wrong = [this.form, ...(this.byCard() ? [this.card] : [])].filter((f) => f.invalid);
    if (wrong.length) return wrong.forEach((f) => showInvalid(f, this.host.nativeElement));
    this.busy.set(true);
    this.http.post<{ order: Order }>('/api/orders', this.form.getRawValue()).subscribe({
      next: ({ order }) => {
        this.done = true;
        this.cart.load();
        this.router.navigate(['/orders', order.id], { state: { placed: true }, replaceUrl: true });
      },
      error: (err) => {
        this.busy.set(false);
        this.problem.set(showErrors(this.form, err));
        this.cart.load();
      },
    });
  }
}
