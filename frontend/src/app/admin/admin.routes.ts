import { Routes } from '@angular/router';
import { WorkShell } from '../layout/work-shell';

export const adminRoutes: Routes = [
  {
    path: '',
    component: WorkShell,
    children: [
      { path: '', title: 'Overview', loadComponent: () => import('./overview.page').then((m) => m.OverviewPage) },
      { path: 'products', title: 'Products', loadComponent: () => import('./products.page').then((m) => m.AdminProductsPage) },
      { path: 'users', title: 'Users', loadComponent: () => import('./users.page').then((m) => m.UsersPage) },
      { path: 'applications', title: 'Applications', loadComponent: () => import('./applications.page').then((m) => m.ApplicationsPage) },
      { path: '**', redirectTo: '/admin' },
    ],
  },
];
