import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { showErrors, showInvalid } from '../core/errors';
import { HasUnsavedChanges } from '../core/guards';
import { POSITIONS } from '../core/models';
import { SITE } from '../core/site';
import { filled, PHONE, PHONE_HINT } from '../core/validation';
import { Field } from '../shared/field';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';

@Component({
  selector: 'app-careers-page',
  imports: [ReactiveFormsModule, RouterLink, Field, Icon, Message],
  template: `
    <div class="container page">
      @if (sent()) {
        <app-message
          icon="circle-check"
          heading="We have your application"
          text="Thank you. If there's a match, we'll contact you by phone or email."
        >
          <a class="btn" routerLink="/">Back to home</a>
        </app-message>
      } @else {
        <header>
          <span class="medal"><app-icon name="briefcase-medical" [size]="38" [stroke]="1.6" /></span>
          <div>
            <h1>Work at {{ site.name }}</h1>
            <p>Choose the job you want, tell us about your training, and say when you could start.</p>
          </div>
        </header>

        <form class="form" novalidate [formGroup]="form" (ngSubmit)="submit()">
          @if (problem()) {
            <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ problem() }}</p>
          }
          <fieldset>
            <legend>The job</legend>
            <div class="jobs">
              @for (p of positions; track p) {
                <label><input type="radio" formControlName="position" [value]="p" /> {{ p }}</label>
              }
            </div>
            <div class="row">
              <app-field label="Start date" for="startDate" [control]="c.startDate">
                <input class="input" id="startDate" type="date" [min]="today" formControlName="startDate" />
              </app-field>
              <app-field
                label="Expected monthly salary"
                for="expectedSalary"
                [optional]="true"
                invalid="Use a whole number"
                [control]="c.expectedSalary"
              >
                <input class="input" id="expectedSalary" inputmode="numeric" maxlength="8" formControlName="expectedSalary" />
              </app-field>
            </div>
          </fieldset>
          <fieldset>
            <legend>About you</legend>
            <div class="row">
              <app-field label="First name" for="firstName" [control]="c.firstName">
                <input class="input" id="firstName" autocomplete="given-name" maxlength="60" formControlName="firstName" />
              </app-field>
              <app-field label="Last name" for="lastName" [control]="c.lastName">
                <input class="input" id="lastName" autocomplete="family-name" maxlength="60" formControlName="lastName" />
              </app-field>
            </div>
            <div class="row">
              <app-field label="Email" for="email" [control]="c.email">
                <input class="input" id="email" type="email" autocomplete="email" formControlName="email" />
              </app-field>
              <app-field label="Phone" for="phone" [control]="c.phone" [invalid]="phoneHint">
                <input class="input" id="phone" type="tel" autocomplete="tel" formControlName="phone" />
              </app-field>
            </div>
            <app-field label="Address" for="address" [control]="c.address">
              <input class="input" id="address" autocomplete="street-address" maxlength="240" formControlName="address" />
            </app-field>
            <app-field label="Education and training" for="education" hint="Degrees, licences and courses" [control]="c.education">
              <textarea class="input" id="education" maxlength="2000" formControlName="education"></textarea>
            </app-field>
          </fieldset>
          <button class="btn" type="submit" [disabled]="busy()">
            @if (busy()) {
              <span class="spin"></span>
            }
            Send application
          </button>
        </form>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 860px;
    }
    header {
      display: flex;
      gap: 16px;
      padding: 28px clamp(18px, 3vw, 32px);
      border-radius: var(--r-lg);
      background: var(--accent-soft);
      color: #3f2300;
    }
    header h1 {
      color: #2f1a00;
    }
    header p {
      max-width: 52ch;
      margin-top: 6px;
      font-size: 17px;
    }
    .medal {
      color: var(--c-800);
    }
    form {
      margin-top: 32px;
    }
    fieldset {
      display: grid;
      gap: 18px;
      min-width: 0;
      padding: 0 0 14px;
      border: 0;
    }
    legend {
      margin-bottom: 16px;
      color: var(--c-900);
      font-size: 20px;
      font-weight: 700;
    }
    .jobs {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 10px;
    }
    .jobs label {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 52px;
      padding: 8px 14px;
      border: 1px solid var(--line-strong);
      border-radius: var(--r);
      color: var(--c-900);
      font-weight: 500;
      cursor: pointer;
      transition:
        background-color var(--fast),
        border-color var(--fast);
    }
    .jobs label:hover {
      border-color: var(--c-600);
    }
    .jobs label:has(:checked) {
      border-color: var(--c-600);
      background: var(--c-100);
    }
    .jobs input {
      width: 20px;
      height: 20px;
    }
    .btn {
      justify-self: start;
      min-width: 220px;
    }
    @media (max-width: 760px) {
      .btn {
        justify-self: stretch;
      }
    }
  `,
})
export class CareersPage implements HasUnsavedChanges {
  private http = inject(HttpClient);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected site = SITE;
  protected positions = POSITIONS;
  protected phoneHint = PHONE_HINT;
  protected today = new Date().toLocaleDateString('en-CA');
  protected busy = signal(false);
  protected sent = signal(false);
  protected problem = signal('');
  protected form = inject(NonNullableFormBuilder).group({
    position: [POSITIONS[0], Validators.required],
    startDate: ['', Validators.required],
    expectedSalary: ['', Validators.pattern(/^\s*\d{0,8}\s*$/)],
    firstName: ['', filled],
    lastName: ['', filled],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [filled, PHONE]],
    address: ['', filled],
    education: ['', filled],
  });
  protected c = this.form.controls;

  hasUnsavedChanges() {
    return this.form.dirty && !this.sent();
  }

  protected submit() {
    this.problem.set('');
    if (this.form.invalid) return showInvalid(this.form, this.host.nativeElement);
    this.busy.set(true);
    this.http.post('/api/applications', this.form.getRawValue()).subscribe({
      next: () => {
        this.sent.set(true);
        scrollTo({ top: 0 });
      },
      error: (err) => {
        this.busy.set(false);
        this.problem.set(showErrors(this.form, err));
      },
    });
  }
}
