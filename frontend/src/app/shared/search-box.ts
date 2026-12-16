import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from './icon';

/** Search for the work pages. It keeps the text in the address as ?q= and goes back to page 1. */
@Component({
  selector: 'app-search-box',
  imports: [Icon],
  template: `
    <form role="search" (submit)="search($event, box.value)">
      <button type="submit" aria-label="Search"><app-icon name="search" /></button>
      <input
        #box
        class="input"
        type="search"
        maxlength="40"
        [attr.aria-label]="label()"
        [placeholder]="label()"
        [value]="value() ?? ''"
        (search)="search($event, box.value)"
      />
    </form>
  `,
  styles: `
    :host {
      flex: 0 1 320px;
      min-width: min(240px, 100%);
    }
    form {
      position: relative;
    }
    button {
      position: absolute;
      inset: 0 auto 0 0;
      display: grid;
      place-items: center;
      width: 44px;
      color: var(--c-800);
    }
    .input {
      padding-left: 46px;
    }
  `,
})
export class SearchBox {
  private router = inject(Router);
  readonly label = input.required<string>();
  readonly value = input<string>();

  protected search(event: Event, q: string) {
    event.preventDefault();
    this.router.navigate([], { queryParams: { q: q.trim() || null, page: null }, queryParamsHandling: 'merge' });
  }
}
