import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { showErrors, showInvalid } from '../core/errors';
import { safeNext } from '../core/guards';
import { filled, PASSWORD, PHONE, PHONE_HINT } from '../core/validation';
import { Field } from '../shared/field';
import { FilePick } from '../shared/file-pick';
import { Icon } from '../shared/icon';
import { Password } from '../shared/password';
import { AuthFrame } from './auth-frame';

@Component({
  selector: 'app-signup-page',
  imports: [ReactiveFormsModule, RouterLink, AuthFrame, Field, FilePick, Icon, Password],
  template: `
    <app-auth-frame heading="Create your account" text="You need one to order." tab="signup" [next]="next()">
      <form class="form" novalidate [formGroup]="form" (ngSubmit)="submit()">
        @if (problem()) {
          <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ problem() }}</p>
        }
        <app-field label="Your name" for="name" [control]="form.controls.name">
          <input class="input" id="name" autocomplete="name" maxlength="120" formControlName="name" />
        </app-field>
        <app-field label="Email" for="email" [control]="form.controls.email">
          <input class="input" id="email" type="email" autocomplete="email" formControlName="email" />
        </app-field>
        <app-field label="Phone" for="phone" [control]="form.controls.phone" [invalid]="phoneHint">
          <input class="input" id="phone" type="tel" autocomplete="tel" formControlName="phone" />
        </app-field>
        <app-field label="Password" for="password" hint="At least 8 characters" [control]="form.controls.password">
          <app-password for="password" complete="new-password" [control]="form.controls.password" />
        </app-field>
        <app-file-pick label="Photo" (picked)="photo = $event" />
        <button class="btn wide" type="submit" [disabled]="busy()">
          @if (busy()) {
            <span class="spin"></span>
          }
          Create account
        </button>
        <p class="small">
          By creating an account you accept the <a routerLink="/terms">terms</a> and the <a routerLink="/privacy">privacy page</a>.
        </p>
      </form>
    </app-auth-frame>
  `,
  styles: '.small { font-size: 13px; }',
})
export class SignupPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly next = input<string>();
  protected phoneHint = PHONE_HINT;
  protected photo: File | null = null;
  protected busy = signal(false);
  protected problem = signal('');
  protected form = inject(NonNullableFormBuilder).group({
    name: ['', filled],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [filled, PHONE]],
    password: ['', PASSWORD],
  });

  protected submit() {
    this.problem.set('');
    if (this.form.invalid) return showInvalid(this.form, this.host.nativeElement);
    this.busy.set(true);
    const data = new FormData();
    for (const [key, value] of Object.entries(this.form.getRawValue())) data.set(key, value);
    if (this.photo) data.set('photo', this.photo);
    this.auth.signup(data).subscribe({
      next: () => this.router.navigateByUrl(safeNext(this.next()) ?? '/'),
      error: (err) => {
        this.busy.set(false);
        this.problem.set(showErrors(this.form, err));
      },
    });
  }
}
