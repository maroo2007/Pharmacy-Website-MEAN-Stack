import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Message } from '../shared/message';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, Message],
  template: `
    <div class="container page">
      <app-message [page]="true" heading="We can't find that page" text="The link may be old, or the address may have a typo.">
        <a class="btn" routerLink="/">Go to home</a>
      </app-message>
    </div>
  `,
})
export class NotFoundPage {}
