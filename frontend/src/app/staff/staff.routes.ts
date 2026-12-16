import { Routes } from '@angular/router';
import { WorkShell } from '../layout/work-shell';

export const staffRoutes: Routes = [
  {
    path: '',
    component: WorkShell,
    children: [
      { path: '', title: 'Orders', loadComponent: () => import('./orders.page').then((m) => m.StaffOrdersPage) },
      { path: 'orders/:id', title: 'Order', loadComponent: () => import('./order.page').then((m) => m.StaffOrderPage) },
      { path: 'stock', title: 'Stock', loadComponent: () => import('./stock.page').then((m) => m.StockPage) },
      { path: '**', redirectTo: '/staff' },
    ],
  },
];
