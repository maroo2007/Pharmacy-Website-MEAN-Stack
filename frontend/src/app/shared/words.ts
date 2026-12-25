import { Component, computed, input } from '@angular/core';

/** Text that settles into place word by word. The motion itself is in styles.css. */
@Component({
  selector: 'app-words',
  template: `@for (w of words(); track $index) {
    <span class="word"
      ><span [style.--i]="from() + $index">{{ w }}</span></span
    >{{ ' ' }}
  }`,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class Words {
  readonly text = input.required<string>();
  /** Where to start counting, when a heading has two parts. */
  readonly from = input(0);
  protected words = computed(() => this.text().split(' ').filter(Boolean));
}
