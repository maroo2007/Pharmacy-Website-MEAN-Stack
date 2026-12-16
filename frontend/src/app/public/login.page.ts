import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { showErrors, showInvalid } from '../core/errors';
import { safeNext } from '../core/guards';
import { HOME } from '../core/models';
import { Field } from '../shared/field';
import { Icon } from '../shared/icon';
import { Password } from '../shared/password';
import { AuthFrame } from './auth-frame';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, AuthFrame, Field, Icon, Password],
  template: `
    <app-auth-frame heading="Welcome back" text="Log in to order and to see your orders." tab="login" [next]="next()">
      <form class="form" novalidate [formGroup]="form" (ngSubmit)="submit()">
        @if (problem()) {
          <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ problem() }}</p>
        }
        <app-field label="Email" for="email" [control]="form.controls.email">
          <input class="input" id="email" type="email" autocomplete="email" formControlName="email" />
        </app-field>
        <app-field label="Password" for="password" [control]="form.controls.password">
          <app-password for="password" [control]="form.controls.password" />
        </app-field>
        <button class="btn wide" type="submit" [disabled]="busy()">
          @if (busy()) {
            <span class="spin"></span>
          }
          Log in
        </button>
      </form>
    </app-auth-frame>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly next = input<string>();
  protected busy = signal(false);
  protected problem = signal('');
  protected form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected submit() {
    this.problem.set('');
    if (this.form.invalid) return showInvalid(this.form, this.host.nativeElement);
    this.busy.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: ({ user }) => this.router.navigateByUrl(safeNext(this.next()) ?? HOME[user.role]),
      error: (err) => {
        this.busy.set(false);
        this.problem.set(showErrors(this.form, err));
      },
    });
  }
}
