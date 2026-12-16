import { Pipe, PipeTransform } from '@angular/core';
import { formatPrice } from '../core/site';

@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform = formatPrice;
}
