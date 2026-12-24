import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../core/site';

@Component({
  selector: 'app-privacy-page',
  imports: [RouterLink],
  styleUrl: './legal.css',
  template: `
    <article class="container page">
      <h1>Privacy</h1>
      <p>This page says what {{ site.name }} keeps about you and why.</p>

      <h2>What we keep</h2>
      <ul>
        <li>Your account: name, email, phone number and a photo if you add one.</li>
        <li>Your orders: the products, the delivery address, the phone number for the delivery and the status.</li>
        <li>Job applications: everything you type in the application form.</li>
      </ul>
      <p>
        Card details you type at checkout stay in your browser. We don't send or save them. Your password is stored scrambled, so our staff
        can't read it.
      </p>

      <h2>Who can see it</h2>
      <p>
        Staff see your orders and delivery details so they can prepare and deliver them. Admins also see account details and job
        applications. Other customers see none of it.
      </p>

      <h2>Cookies</h2>
      <p>We use one cookie. It keeps you logged in, and it's removed when you log out. There are no advertising or tracking cookies.</p>

      <h2>Changing your details</h2>
      <p>
        You can change your name, phone number, photo and password on <a routerLink="/account">your account page</a>.
        @if (site.email) {
          To have your account removed, write to <a [href]="'mailto:' + site.email">{{ site.email }}</a>.
        }
      </p>
    </article>
  `,
})
export class PrivacyPage {
  protected site = SITE;
}
