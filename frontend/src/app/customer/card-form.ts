import { Component, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';
import { cardCode, cardExpiry, cardNumber, digits, formatCode, formatExpiry, formatNumber } from '../core/card';
import { filled } from '../core/validation';
import { BankCard } from '../shared/bank-card';
import { Field } from '../shared/field';

/** The card's own form. Keep it apart from the order: its values must never be posted to the API. */
export const cardGroup = (fb: NonNullableFormBuilder) =>
  fb.group({
    number: ['', [filled, cardNumber]],
    holder: ['', filled],
    expiry: ['', [filled, cardExpiry]],
    code: ['', [filled, cardCode]],
  });
export type CardGroup = ReturnType<typeof cardGroup>;

@Component({
  selector: 'app-card-form',
  imports: [ReactiveFormsModule, BankCard, Field],
  template: `
    @if (typed(); as v) {
      <app-bank-card [number]="v.number ?? ''" [holder]="v.holder ?? ''" [expiry]="v.expiry ?? ''" [code]="v.code ?? ''" [side]="side()" />
    }
    <div class="form" [formGroup]="group()" (focusout)="side.set('')">
      <app-field label="Card number" for="card-number" invalid="Check the card number" [control]="group().controls.number">
        <input
          class="input num"
          id="card-number"
          inputmode="numeric"
          autocomplete="cc-number"
          placeholder="1234 1234 1234 1234"
          formControlName="number"
          (focus)="side.set('front')"
          (input)="tidy($event, group().controls.number, numberFormat)"
        />
      </app-field>
      <app-field label="Name on card" for="card-holder" [control]="group().controls.holder">
        <input
          class="input"
          id="card-holder"
          autocomplete="cc-name"
          autocapitalize="characters"
          spellcheck="false"
          maxlength="60"
          formControlName="holder"
          (focus)="side.set('front')"
        />
      </app-field>
      <div class="pair">
        <app-field
          label="Expiry date"
          for="card-expiry"
          invalid="Use a date that hasn't passed, like 09/28"
          [control]="group().controls.expiry"
        >
          <input
            class="input num"
            id="card-expiry"
            inputmode="numeric"
            autocomplete="cc-exp"
            placeholder="MM/YY"
            formControlName="expiry"
            (focus)="side.set('front')"
            (input)="tidy($event, group().controls.expiry, expiryFormat)"
          />
        </app-field>
        <app-field
          label="Security code"
          for="card-code"
          hint="On the back of the card"
          invalid="Enter the 3 or 4 digits"
          [control]="group().controls.code"
        >
          <input
            class="input num"
            id="card-code"
            inputmode="numeric"
            autocomplete="cc-csc"
            placeholder="123"
            formControlName="code"
            (focus)="side.set('back')"
            (input)="tidy($event, group().controls.code, codeFormat)"
          />
        </app-field>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
      gap: 24px 28px;
      align-items: start;
    }
    .pair {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      align-items: start;
    }
    @media (max-width: 1100px) {
      :host {
        grid-template-columns: minmax(0, 1fr);
      }
      app-bank-card {
        width: min(100%, 340px);
        margin-inline: auto;
      }
    }
  `,
})
export class CardForm {
  readonly group = input.required<CardGroup>();
  protected side = signal<'front' | 'back' | ''>('');
  protected typed = toSignal(toObservable(this.group).pipe(switchMap((g) => g.valueChanges.pipe(startWith(g.value)))));
  protected numberFormat = formatNumber;
  protected expiryFormat = formatExpiry;
  protected codeFormat = formatCode;

  /** Rewrites the field as it is typed, and keeps the cursor after the same digit. */
  protected tidy(event: Event, control: AbstractControl<string>, format: (value: string) => string) {
    const el = event.target as HTMLInputElement;
    const at = el.selectionStart ?? el.value.length;
    const atEnd = at === el.value.length;
    let left = digits(el.value.slice(0, at)).length;
    const value = format(el.value);
    if (value !== el.value) {
      control.setValue(value);
      let caret = 0;
      while (left > 0 && caret < value.length) if (/\d/.test(value[caret++])) left--;
      if (atEnd) caret = value.length;
      el.setSelectionRange(caret, caret);
    }
  }
}
