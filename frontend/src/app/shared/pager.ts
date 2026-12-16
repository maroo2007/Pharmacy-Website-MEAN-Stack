import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-pager',
  imports: [RouterLink, Icon],
  template: `
    @if (pages() > 1) {
      <nav aria-label="Pages">
        @if (page() > 1) {
          <a class="btn ghost small" [routerLink]="[]" [queryParams]="{ page: page() - 1 }" queryParamsHandling="merge">
            <app-icon name="chevron-left" [size]="18" /> Previous
          </a>
        }
        <span class="num">Page {{ page() }} of {{ pages() }}</span>
        @if (page() < pages()) {
          <a class="btn ghost small" [routerLink]="[]" [queryParams]="{ page: page() + 1 }" queryParamsHandling="merge">
            Next <app-icon name="chevron-right" [size]="18" />
          </a>
        }
      </nav>
    }
  `,
  styles: `
    nav {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin-top: 32px;
      font-size: 14px;
    }
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly total = input.required<number>();
  readonly pageSize = input.required<number>();
  protected pages = computed(() => Math.ceil(this.total() / this.pageSize()));
}
