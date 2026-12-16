import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { roleGuard, safeNext } from './guards';
import { Role } from './models';

describe('safeNext', () => {
  it('keeps paths inside the site', () => {
    expect(safeNext('/products/1?q=a')).toBe('/products/1?q=a');
  });

  it.each(['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', '/login', '', null])('refuses %s', (next) => {
    expect(safeNext(next)).toBeNull();
  });
});

describe('roleGuard', () => {
  const open = (role: Role | null, ...allowed: Role[]) => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { role: signal(role) } }],
    });
    const answer = TestBed.runInInjectionContext(() =>
      roleGuard(...allowed)({} as ActivatedRouteSnapshot, { url: '/admin' } as RouterStateSnapshot),
    );
    return answer instanceof UrlTree ? answer.toString() : answer;
  };

  it('sends a guest to login and remembers the page', () => expect(open(null, 'admin')).toBe('/login?next=%2Fadmin'));
  it('sends a customer home', () => expect(open('customer', 'admin')).toBe('/'));
  it('sends staff to their own page', () => expect(open('staff', 'admin')).toBe('/staff'));
  it('lets an admin in', () => expect(open('admin', 'admin')).toBe(true));
});
