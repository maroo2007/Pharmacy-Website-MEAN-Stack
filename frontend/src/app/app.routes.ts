import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard, unsavedChangesGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'staff',
    canActivate: [roleGuard('staff', 'admin')],
    loadChildren: () => import('./staff/staff.routes').then((m) => m.staffRoutes),
  },
  {
    path: 'admin',
    canActivate: [roleGuard('admin')],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: '',
    // Without this the empty home address would stop here.
    canMatch: [(_route, segments) => segments.length > 0],
    loadComponent: () => import('./layout/plain-shell').then((m) => m.PlainShell),
    children: [
      {
        path: 'login',
        title: 'Log in',
        canActivate: [guestGuard],
        loadComponent: () => import('./public/login.page').then((m) => m.LoginPage),
      },
      {
        path: 'signup',
        title: 'Create an account',
        canActivate: [guestGuard],
        loadComponent: () => import('./public/signup.page').then((m) => m.SignupPage),
      },
      {
        path: 'checkout',
        title: 'Checkout',
        canActivate: [roleGuard('customer')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./customer/checkout.page').then((m) => m.CheckoutPage),
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./layout/shop-shell').then((m) => m.ShopShell),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./public/home.page').then((m) => m.HomePage) },
      { path: 'products', title: 'Products', loadComponent: () => import('./public/products.page').then((m) => m.ProductsPage) },
      { path: 'products/:id', title: 'Product', loadComponent: () => import('./public/product.page').then((m) => m.ProductPage) },
      {
        path: 'careers',
        title: 'Careers',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./public/careers.page').then((m) => m.CareersPage),
      },
      { path: 'privacy', title: 'Privacy', loadComponent: () => import('./public/privacy.page').then((m) => m.PrivacyPage) },
      { path: 'terms', title: 'Terms', loadComponent: () => import('./public/terms.page').then((m) => m.TermsPage) },
      {
        path: 'cart',
        title: 'Your cart',
        canActivate: [roleGuard('customer')],
        loadComponent: () => import('./customer/cart.page').then((m) => m.CartPage),
      },
      {
        path: 'orders',
        title: 'Your orders',
        canActivate: [roleGuard('customer')],
        loadComponent: () => import('./customer/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'orders/:id',
        title: 'Your order',
        canActivate: [roleGuard('customer')],
        loadComponent: () => import('./customer/order.page').then((m) => m.OrderPage),
      },
      {
        path: 'account',
        title: 'Your account',
        canActivate: [authGuard],
        loadComponent: () => import('./customer/account.page').then((m) => m.AccountPage),
      },
      { path: '**', title: 'Page not found', loadComponent: () => import('./public/not-found.page').then((m) => m.NotFoundPage) },
    ],
  },
];
