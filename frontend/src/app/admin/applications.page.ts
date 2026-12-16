import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input, signal } from '@angular/core';
import { errorMessage } from '../core/errors';
import { Application, List } from '../core/models';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { Modal } from '../shared/modal';
import { Pager } from '../shared/pager';
import { PricePipe } from '../shared/price.pipe';

@Component({
  selector: 'app-applications-page',
  imports: [DatePipe, Icon, Message, Modal, Pager, PricePipe],
  template: `
    <div class="page-head"><h1>Job applications</h1></div>
    @if (list.error(); as e) {
      <app-message icon="circle-alert" heading="The applications didn't load" [text]="message(e)" [retry]="true" (again)="list.reload()" />
    } @else if (list.hasValue()) {
      @if (list.value().items.length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Job</th>
                <th scope="col">Can start</th>
                <th scope="col">Sent</th>
                <th scope="col"><span class="sr">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (a of list.value().items; track a.id) {
                <tr>
                  <td data-label="Person">
                    <strong>{{ a.firstName }} {{ a.lastName }}</strong>
                  </td>
                  <td data-label="Job">{{ a.position }}</td>
                  <td data-label="Can start" class="num">{{ a.startDate | date: 'd MMM y' }}</td>
                  <td data-label="Sent" class="num">{{ a.createdAt | date: 'd MMM y' }}</td>
                  <td class="right">
                    <button type="button" class="btn ghost small" (click)="show(a)">
                      Read<span class="sr"> the application from {{ a.firstName }} {{ a.lastName }}</span>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [page]="list.value().page" [total]="list.value().total" [pageSize]="list.value().pageSize" />
      } @else {
        <app-message icon="file-text" heading="No applications yet" text="They arrive here from the Careers page." />
      }
    } @else {
      <div class="skeleton wait" aria-label="Loading applications"></div>
    }

    <app-modal [heading]="shown()?.position ?? ''" [open]="open()" [side]="true" (closed)="open.set(false)">
      @if (shown(); as a) {
        <p class="name">{{ a.firstName }} {{ a.lastName }}</p>
        <div class="contact">
          <a class="link num" [href]="'tel:' + a.phone"><app-icon name="phone" [size]="18" /> {{ a.phone }}</a>
          <a class="link" [href]="'mailto:' + a.email"><app-icon name="mail" [size]="18" /> {{ a.email }}</a>
        </div>
        <dl>
          <div>
            <dt>Can start</dt>
            <dd>{{ a.startDate | date: 'd MMMM y' }}</dd>
          </div>
          <div>
            <dt>Expected monthly salary</dt>
            <dd class="num">{{ a.expectedSalary === null ? 'Not given' : (a.expectedSalary | price) }}</dd>
          </div>
          <div>
            <dt>Address</dt>
            <dd>{{ a.address }}</dd>
          </div>
          <div>
            <dt>Education and training</dt>
            <dd class="long">{{ a.education }}</dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{{ a.createdAt | date: "d MMMM y 'at' h:mm a" }}</dd>
          </div>
        </dl>
      }
    </app-modal>
  `,
  styles: `
    .wait {
      min-height: 420px;
    }
    .name {
      color: var(--c-900);
      font-size: 22px;
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .contact {
      display: flex;
      flex-wrap: wrap;
      gap: 0 24px;
      margin: 4px 0 12px;
      overflow-wrap: anywhere;
    }
    dl > div {
      padding: 14px 0;
      border-top: 1px solid var(--line);
    }
    dt {
      color: var(--ink-soft);
      font-size: 13px;
    }
    dd {
      margin: 2px 0 0;
      color: var(--c-900);
      overflow-wrap: anywhere;
    }
    .long {
      white-space: pre-line;
    }
    @media (max-width: 760px) {
      td .btn {
        width: 100%;
      }
    }
  `,
})
export class ApplicationsPage {
  readonly page = input<string>();
  protected message = errorMessage;
  protected open = signal(false);
  protected shown = signal<Application | null>(null);
  protected list = httpResource<List<Application>>(() => ({
    url: '/api/applications',
    params: { page: Math.max(1, Number(this.page()) || 1) },
  }));

  protected show(a: Application) {
    this.shown.set(a);
    this.open.set(true);
  }
}
