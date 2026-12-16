import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AddedToCart } from './layout/added-to-cart';
import { Toast } from './layout/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AddedToCart, Toast],
  template: `
    <router-outlet />
    <app-added-to-cart />
    <app-toast />
  `,
})
export class App {}
