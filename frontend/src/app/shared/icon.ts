import { Component, input } from '@angular/core';

/** An icon from public/icons.svg. Decorative: the text next to it carries the meaning. */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      aria-hidden="true"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.stroke-width]="stroke()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <use [attr.href]="'/icons.svg#' + name()" />
    </svg>
  `,
  styles: ':host { display: inline-block; flex: none; }',
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(20);
  readonly stroke = input(2);
}
