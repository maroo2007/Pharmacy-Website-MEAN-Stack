import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage, showErrors, showInvalid } from '../core/errors';
import { List, Role, User } from '../core/models';
import { ToastService } from '../core/toast.service';
import { filled, PASSWORD, PHONE, PHONE_HINT } from '../core/validation';
import { Field } from '../shared/field';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { Modal } from '../shared/modal';
import { Pager } from '../shared/pager';
import { Password } from '../shared/password';
import { SearchBox } from '../shared/search-box';

const ROLES: { value: Role; label: string; many: string }[] = [
  { value: 'customer', label: 'Customer', many: 'Customers' },
  { value: 'staff', label: 'Staff', many: 'Staff' },
  { value: 'admin', label: 'Admin', many: 'Admins' },
];

@Component({
  selector: 'app-users-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, Field, Icon, Message, Modal, Pager, Password, SearchBox],
  template: `
    <div class="page-head">
      <h1>Users</h1>
      <div class="tools">
        <app-search-box label="Name or email" [value]="q()" />
        <button type="button" class="btn" (click)="add()"><app-icon name="plus" [size]="18" /> Add user</button>
      </div>
    </div>
    <nav class="pills" aria-label="Role">
      <a class="pill" [routerLink]="[]" [queryParams]="{ role: null, page: null }" queryParamsHandling="merge" [attr.aria-current]="!role()"
        >All</a
      >
      @for (r of roles; track r.value) {
        <a
          class="pill"
          [routerLink]="[]"
          [queryParams]="{ role: r.value, page: null }"
          queryParamsHandling="merge"
          [attr.aria-current]="role() === r.value"
          >{{ r.many }}</a
        >
      }
    </nav>

    @if (list.error(); as e) {
      <app-message icon="circle-alert" heading="The users didn't load" [text]="message(e)" [retry]="true" (again)="list.reload()" />
    } @else if (list.hasValue()) {
      @if (list.value().items.length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Phone</th>
                <th scope="col">Joined</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col"><span class="sr">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (u of list.value().items; track u.id) {
                @let me = u.id === auth.user()?.id;
                <tr>
                  <td>
                    <span class="person">
                      @if (u.photoUrl) {
                        <img [src]="u.photoUrl" alt="" width="40" height="40" />
                      } @else {
                        <span class="round"><app-icon name="user" /></span>
                      }
                      <span
                        ><strong>{{ u.name }}</strong
                        ><br />{{ u.email }}</span
                      >
                    </span>
                  </td>
                  <td data-label="Phone" class="num">{{ u.phone }}</td>
                  <td data-label="Joined" class="num">{{ u.createdAt | date: 'd MMM y' }}</td>
                  <td data-label="Role">
                    @if (me) {
                      Admin (you)
                    } @else {
                      <select
                        #pick
                        class="input"
                        [attr.aria-label]="'Role of ' + u.name"
                        [disabled]="working() === u.id"
                        (change)="setRole(u, pick)"
                      >
                        @for (r of roles; track r.value) {
                          <option [value]="r.value" [selected]="r.value === u.role">{{ r.label }}</option>
                        }
                      </select>
                    }
                  </td>
                  <td data-label="Status">
                    <span class="badge" [class.bad]="!u.isActive">{{ u.isActive ? 'Active' : 'Deactivated' }}</span>
                  </td>
                  <td class="right">
                    @if (!me) {
                      <button
                        type="button"
                        class="btn small"
                        [class.danger]="u.isActive"
                        [class.ghost]="!u.isActive"
                        [disabled]="working() === u.id"
                        (click)="setActive(u)"
                      >
                        {{ u.isActive ? 'Deactivate' : 'Activate' }}<span class="sr"> {{ u.name }}</span>
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
      } @else {
        <app-message icon="users" heading="Nobody matches">
          <a class="btn" routerLink="/admin/users">See all users</a>
        </app-message>
      }
    } @else {
      <div class="skeleton wait" aria-label="Loading users"></div>
    }

    <app-modal heading="Add a user" [open]="open()" [side]="true" (closed)="close()">
      <form #userForm class="form" novalidate [formGroup]="form" (ngSubmit)="save(userForm)">
        @if (problem()) {
          <p class="notice bad" role="alert"><app-icon name="circle-alert" /> {{ problem() }}</p>
        }
        <app-field label="Role" for="role" [control]="form.controls.role">
          <select class="input" id="role" formControlName="role">
            @for (r of roles; track r.value) {
              <option [value]="r.value">{{ r.label }}</option>
            }
          </select>
        </app-field>
        <app-field label="Name" for="name" [control]="form.controls.name">
          <input class="input" id="name" maxlength="120" autocomplete="off" formControlName="name" />
        </app-field>
        <app-field label="Email" for="email" [control]="form.controls.email">
          <input class="input" id="email" type="email" autocomplete="off" formControlName="email" />
        </app-field>
        <app-field label="Phone" for="phone" [control]="form.controls.phone" [invalid]="phoneHint">
          <input class="input" id="phone" type="tel" autocomplete="off" formControlName="phone" />
        </app-field>
        <app-field
          label="First password"
          for="password"
          hint="At least 8 characters. Ask them to change it from their account."
          [control]="form.controls.password"
        >
          <app-password for="password" complete="new-password" [control]="form.controls.password" />
        </app-field>
        <button class="btn" type="submit" [disabled]="busy()">
          @if (busy()) {
            <span class="spin"></span>
          }
          Add user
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
    .person {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
      text-align: left;
      overflow-wrap: anywhere;
    }
    .person img {
      flex: none;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      object-fit: cover;
    }
    td select.input {
      width: 140px;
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
      td .btn {
        width: 100%;
        margin-top: 6px;
      }
    }
  `,
})
export class UsersPage {
  private http = inject(HttpClient);
  private toasts = inject(ToastService);
  protected auth = inject(AuthService);
  readonly q = input<string>();
  readonly role = input<string>();
  readonly page = input<string>();
  protected roles = ROLES;
  protected phoneHint = PHONE_HINT;
  protected message = errorMessage;

  protected list = httpResource<List<User>>(() => {
    const params: Record<string, string | number> = { page: Math.max(1, Number(this.page()) || 1) };
    if (this.q()) params['q'] = this.q()!;
    if (ROLES.some((r) => r.value === this.role())) params['role'] = this.role()!;
    return { url: '/api/users', params };
  });

  protected open = signal(false);
  protected busy = signal(false);
  protected problem = signal('');
  protected working = signal<string | null>(null);
  protected form = inject(NonNullableFormBuilder).group({
    role: ['staff' as Role, Validators.required],
    name: ['', filled],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [filled, PHONE]],
    password: ['', PASSWORD],
  });

  protected add() {
    this.form.reset();
    this.problem.set('');
    this.open.set(true);
  }

  protected close() {
    if (this.form.dirty && !confirm('Close without saving?')) return;
    this.open.set(false);
  }

  protected save(form: HTMLElement) {
    this.problem.set('');
    if (this.form.invalid) return showInvalid(this.form, form);
    this.busy.set(true);
    this.http.post<{ user: User }>('/api/users', this.form.getRawValue()).subscribe({
      next: ({ user }) => {
        this.busy.set(false);
        this.open.set(false);
        this.list.reload();
        this.toasts.show(`${user.name} can log in now.`);
      },
      error: (err) => {
        this.busy.set(false);
        this.problem.set(showErrors(this.form, err));
      },
    });
  }

  protected setRole(u: User, pick: HTMLSelectElement) {
    const role = ROLES.find((r) => r.value === pick.value)!;
    const undo = () => (pick.value = u.role);
    if (!confirm(`Change ${u.name} to ${role.label.toLowerCase()}? They will be logged out.`)) return void undo();
    this.change(u, 'role', { role: role.value }, `${u.name} is now ${role.label.toLowerCase()}.`, undo);
  }

  protected setActive(u: User) {
    if (u.isActive && !confirm(`Deactivate ${u.name}? They will be logged out and can't log in again until you activate them.`)) return;
    this.change(u, 'status', { isActive: !u.isActive }, `${u.name} is ${u.isActive ? 'deactivated' : 'active again'}.`);
  }

  private change(u: User, what: 'role' | 'status', body: object, done: string, undo?: () => void) {
    this.working.set(u.id);
    this.http.patch<{ user: User }>(`/api/users/${u.id}/${what}`, body).subscribe({
      next: ({ user }) => {
        this.working.set(null);
        this.list.update((l) => l && { ...l, items: l.items.map((o) => (o.id === user.id ? user : o)) });
        this.toasts.show(done);
      },
      error: (err) => {
        this.working.set(null);
        undo?.();
        this.toasts.show(errorMessage(err), 'error');
      },
    });
  }
}
