import { Component, input, output } from '@angular/core';
import { Icon } from './icon';

/** Fills the place of a list or page that is empty or could not load. */
@Component({
  selector: 'app-message',
  imports: [Icon],
  template: `
    <app-icon [name]="icon()" [size]="44" [stroke]="1.3" />
    @if (page()) {
      <h1>{{ heading() }}</h1>
    } @else {
      <h2>{{ heading() }}</h2>
    }
    @if (text()) {
      <p>{{ text() }}</p>
    }
    @if (retry()) {
      <button type="button" class="btn" (click)="again.emit()">Try again</button>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 10px;
      padding: 56px 20px;
      border-radius: var(--r-lg);
      background: var(--c-100);
      text-align: center;
    }
    app-icon {
      color: var(--c-600);
    }
    h1,
    h2 {
      font-size: 20px;
    }
    p {
      max-width: 46ch;
      margin-bottom: 8px;
    }
  `,
})
export class Message {
  readonly icon = input('package-search');
  readonly heading = input.required<string>();
  /** True when nothing else on the page has a title. */
  readonly page = input(false);
  readonly text = input('');
  readonly retry = input(false);
  readonly again = output();
}
