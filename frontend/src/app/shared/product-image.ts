import { Component, computed, input, linkedSignal } from '@angular/core';
import { Product } from '../core/models';
import { categoryImage } from './category';

@Component({
  selector: 'app-product-image',
  template: `
    <img
      [src]="src()"
      [alt]="alt()"
      [attr.loading]="eager() ? 'eager' : 'lazy'"
      [attr.fetchpriority]="eager() ? 'high' : null"
      width="720"
      height="720"
      decoding="async"
      (error)="broken.set(true)"
    />
  `,
  styles: `
    :host {
      display: block;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  `,
})
export class ProductImage {
  readonly product = input.required<Pick<Product, 'name' | 'category' | 'imageUrl'>>();
  readonly alt = input('');
  readonly eager = input(false);
  protected broken = linkedSignal({ source: this.product, computation: () => false });
  readonly src = computed(() => {
    const p = this.product();
    return p.imageUrl && !this.broken() ? p.imageUrl : categoryImage(p.category);
  });
}
