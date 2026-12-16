import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Icon } from './icon';

@Component({
  selector: 'app-password',
  imports: [ReactiveFormsModule, Icon],
  template: `
    <input
      class="input"
      [id]="for()"
      [type]="shown() ? 'text' : 'password'"
      [formControl]="control()"
      [attr.autocomplete]="complete()"
      maxlength="200"
    />
    <button type="button" [attr.aria-label]="shown() ? 'Hide password' : 'Show password'" (click)="shown.set(!shown())">
      <app-icon [name]="shown() ? 'eye-off' : 'eye'" />
    </button>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    .input {
      padding-right: 50px;
    }
    button {
      position: absolute;
      top: 1px;
      right: 1px;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: var(--r);
      color: var(--c-800);
    }
  `,
})
export class Password {
  readonly for = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly complete = input('current-password');
  protected shown = signal(false);
}
