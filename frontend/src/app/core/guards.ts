import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { HOME, Role } from './models';
import { ToastService } from './toast.service';

/** Accepts only paths inside the site, so a link can never send someone elsewhere after login. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !/^\/(?![/\\])/.test(next)) return null;
  const url = new URL(next, location.origin);
  return url.origin === location.origin && !/^\/(login|signup)\b/.test(url.pathname) ? url.pathname + url.search + url.hash : null;
}

export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });

export const roleGuard =
  (...roles: Role[]): CanActivateFn =>
  (_route, state) => {
    const role = inject(AuthService).role();
    const router = inject(Router);
    if (!role) return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
    if (roles.includes(role)) return true;
    inject(ToastService).show("Your account can't open that page.", 'error');
    return router.parseUrl(HOME[role]);
  };

export const guestGuard: CanActivateFn = () => {
  const role = inject(AuthService).role();
  return role ? inject(Router).parseUrl(HOME[role]) : true;
};

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (page) =>
  !page.hasUnsavedChanges() || confirm('Leave this page? What you typed will be lost.');
