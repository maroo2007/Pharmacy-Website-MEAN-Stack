import { httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';
import { Category } from './models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private resource = httpResource<{ items: Category[] }>(() => '/api/products/categories');
  readonly loading = this.resource.isLoading;
  readonly categories = computed(() => (this.resource.hasValue() ? this.resource.value().items : []));

  /** After an admin changes the products. */
  reload() {
    this.resource.reload();
  }
}
