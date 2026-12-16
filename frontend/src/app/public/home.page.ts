import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogService } from '../core/catalog.service';
import { errorMessage } from '../core/errors';
import { List, Product } from '../core/models';
import { SITE } from '../core/site';
import { Carousel } from '../shared/carousel';
import { categoryIcon } from '../shared/category';
import { Icon } from '../shared/icon';
import { Message } from '../shared/message';
import { PricePipe } from '../shared/price.pipe';
import { ProductCard } from '../shared/product-card';
import { ProductImage } from '../shared/product-image';
import { Hero } from './hero';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, Carousel, Hero, Icon, Message, PricePipe, ProductCard, ProductImage],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
})
export class HomePage {
  protected catalog = inject(CatalogService);
  private router = inject(Router);
  protected site = SITE;
  protected icon = categoryIcon;
  protected skeletons = [1, 2, 3, 4];
  protected message = errorMessage;

  protected newest = httpResource<List<Product>>(() => '/api/products?sort=newest');
  private products = computed(() => (this.newest.hasValue() ? this.newest.value().items : []));
  protected arrivals = computed(() => this.products().slice(0, 4));

  /** Each category with the products we already have for it. */
  protected shelves = computed(() =>
    this.catalog
      .categories()
      .map((c) => ({ ...c, products: this.products().filter((p) => p.category === c.name) }))
      .filter((c) => c.products.length),
  );
  protected featured = computed(() => this.shelves().find((s) => s.name === 'Vitamins') ?? this.shelves()[0]);
  protected side = computed(() => this.shelves().find((s) => s.name === 'Skin Care') ?? this.shelves().at(-1));
  /** The two fullest shelves, apart from the one already at the top. */
  protected needs = computed(() =>
    this.shelves()
      .filter((s) => s !== this.featured() && s !== this.side())
      .sort((a, b) => b.count - a.count)
      .slice(0, 2),
  );

  /** An empty tab means every category. */
  protected tab = signal('');
  protected shelf = httpResource<List<Product>>(() => ({
    url: '/api/products',
    params: { sort: 'price_asc', ...(this.tab() && { category: this.tab() }) },
  }));

  protected names = (products: Product[]) =>
    products
      .slice(0, 3)
      .map((p) => p.name)
      .join(', ');

  protected orderError = signal('');

  protected track(event: Event, value: string) {
    event.preventDefault();
    const id = value.trim().replace(/^#/, '');
    if (!/^\d{1,9}$/.test(id)) {
      this.orderError.set('Order numbers have digits only, like 1001.');
      return;
    }
    this.router.navigate(['/orders', id]);
  }
}
