import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../core/site';

@Component({
  selector: 'app-terms-page',
  imports: [RouterLink],
  styleUrl: './legal.css',
  template: `
    <article class="container page">
      <h1>Terms</h1>
      <p>These are the rules for ordering from {{ site.name }}.</p>

      <h2>Orders and prices</h2>
      <p>
        You need an account to order. The price you pay is the one shown when you place the order, even if it changes on the site later.
      </p>

      <h2>Payment</h2>
      <p>You pay the full total in cash when the order reaches you.</p>

      <h2>Cancelling</h2>
      <p>
        You can cancel an order on <a routerLink="/orders">your orders page</a> while its status is Placed. Once we start preparing it, that
        button goes away. We may cancel an order too, and the reason will show on the order.
      </p>

      <h2>Using medicine safely</h2>
      <p>
        Product descriptions on this site are short and don't replace the leaflet in the pack. Read the leaflet, and ask a doctor or
        pharmacist if you are unsure, pregnant, breastfeeding or taking other medicine.
      </p>

      <h2>Your account</h2>
      <p>Keep your password to yourself and give us a phone number we can reach you on. We may close an account that is misused.</p>
    </article>
  `,
})
export class TermsPage {
  protected site = SITE;
}
