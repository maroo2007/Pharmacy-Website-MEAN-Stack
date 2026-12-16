import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { showErrors, showInvalid } from '../core/errors';
import { ToastService } from '../core/toast.service';
import { filled, PASSWORD, PHONE, PHONE_HINT } from '../core/validation';
import { Field } from '../shared/field';
import { FilePick } from '../shared/file-pick';
import { Icon } from '../shared/icon';
import { Password } from '../shared/password';

@Component({
  selector: 'app-account-page',
  imports: [ReactiveFormsModule, RouterLink, Field, FilePick, Icon, Password],
  template: `
    <div class="container page">
      <div class="page-head">
        <h1>Your account</h1>
        <button type="button" class="btn ghost small" (click)="logout()"><app-icon name="log-out" [size]="18" /> Log out</button>
      </div>

      @if (auth.role() === 'customer') {
        <a class="orders" routerLink="/orders">
          <span class="tile big"><app-icon name="package" [size]="26" [stroke]="1.6" /></span>
          <span><strong>Your orders</strong> See past orders and where the latest one is</span>
          <span class="round"><app-icon name="arrow-right" [size]="18" /></span>
        </a>
      }

      <div class="cols">
        <section class="card" aria-labelledby="details">
          <h2 id="details">Your details</h2>
          <form #detailsForm class="form" novalidate [formGroup]="details" (ngSubmit)="saveDetails(detailsForm)">
            @if (detailsProblem()) {
              <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ detailsProblem() }}</p>
            }
            <app-file-pick #photoPick label="Photo" [current]="auth.user()?.photoUrl ?? null" (picked)="photo = $event" />
            <app-field label="Your name" for="name" [control]="details.controls.name">
              <input class="input" id="name" autocomplete="name" maxlength="120" formControlName="name" />
            </app-field>
            <app-field label="Phone" for="phone" [control]="details.controls.phone" [invalid]="phoneHint">
              <input class="input" id="phone" type="tel" autocomplete="tel" formControlName="phone" />
            </app-field>
            <div>
              <span class="fixed">Email</span>
              <p>{{ auth.user()?.email }}</p>
            </div>
            <button class="btn" type="submit" [disabled]="savingDetails()">
              @if (savingDetails()) {
                <span class="spin"></span>
              }
              Save details
            </button>
          </form>
        </section>

        <section class="card" aria-labelledby="pass">
          <h2 id="pass">Change password</h2>
          <form #passwordForm class="form" novalidate [formGroup]="password" (ngSubmit)="savePassword(passwordForm)">
            @if (passwordProblem()) {
              <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ passwordProblem() }}</p>
            }
            <app-field label="Current password" for="currentPassword" [control]="password.controls.currentPassword">
              <app-password for="currentPassword" [control]="password.controls.currentPassword" />
            </app-field>
            <app-field label="New password" for="newPassword" hint="At least 8 characters" [control]="password.controls.newPassword">
              <app-password for="newPassword" complete="new-password" [control]="password.controls.newPassword" />
            </app-field>
            <p class="small">Changing it logs you out on every other device.</p>
            <button class="btn" type="submit" [disabled]="savingPassword()">
              @if (savingPassword()) {
                <span class="spin"></span>
              }
              Change password
            </button>
          </form>
        </section>
      </div>
    </div>
  `,
  styles: `
    .page {
      max-width: 1000px;
    }
    .orders {
      display: flex;
      align-items: center;
      gap: 18px;
      margin-bottom: 20px;
      padding: 16px 20px;
      border-radius: var(--r-lg);
      background: var(--c-100);
      color: inherit;
      font-size: 15px;
      text-decoration: none;
      transition: background-color var(--fast);
    }
    .orders:hover {
      background: var(--c-150);
    }
    .orders strong {
      display: block;
      color: var(--c-900);
      font-size: 17px;
    }
    .orders .round {
      margin-left: auto;
      background: #fff;
    }
    .cols {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
      gap: 20px;
      align-items: start;
    }
    h2 {
      margin-bottom: 18px;
      font-size: 19px;
    }
    .fixed {
      color: var(--c-900);
      font-size: 14px;
      font-weight: 600;
    }
    .fixed + p {
      overflow-wrap: anywhere;
    }
    .small {
      font-size: 14px;
    }
  `,
})
export class AccountPage {
  protected auth = inject(AuthService);
  private router = inject(Router);
  private toasts = inject(ToastService);
  private fb = inject(NonNullableFormBuilder);
  private photoPick = viewChild.required<FilePick>('photoPick');
  protected phoneHint = PHONE_HINT;
  protected photo: File | null = null;

  protected details = this.fb.group({
    name: [this.auth.user()?.name ?? '', filled],
    phone: [this.auth.user()?.phone ?? '', [filled, PHONE]],
  });
  protected savingDetails = signal(false);
  protected detailsProblem = signal('');

  protected password = this.fb.group({ currentPassword: ['', Validators.required], newPassword: ['', PASSWORD] });
  protected savingPassword = signal(false);
  protected passwordProblem = signal('');

  protected saveDetails(form: HTMLElement) {
    this.detailsProblem.set('');
    if (this.details.invalid) return showInvalid(this.details, form);
    this.savingDetails.set(true);
    const data = new FormData();
    for (const [key, value] of Object.entries(this.details.getRawValue())) data.set(key, value);
    if (this.photo) data.set('photo', this.photo);
    this.auth.updateProfile(data).subscribe({
      next: () => {
        this.savingDetails.set(false);
        this.photoPick().clear();
        this.toasts.show('Your details are saved.');
      },
      error: (err) => {
        this.savingDetails.set(false);
        this.detailsProblem.set(showErrors(this.details, err));
      },
    });
  }

  protected savePassword(form: HTMLElement) {
    this.passwordProblem.set('');
    if (this.password.invalid) return showInvalid(this.password, form);
    this.savingPassword.set(true);
    const { currentPassword, newPassword } = this.password.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.password.reset();
        this.toasts.show('Your password is changed.');
      },
      error: (err) => {
        this.savingPassword.set(false);
        this.passwordProblem.set(showErrors(this.password, err));
      },
    });
  }

  protected logout() {
    this.auth.logout().subscribe(() => this.router.navigateByUrl('/'));
  }
}
