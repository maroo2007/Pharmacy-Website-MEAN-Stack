import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const NO_REFRESH = ['/api/auth/login', '/api/auth/refresh', '/api/auth/logout'];

/** Adds the access token. When it has expired, refreshes once and repeats the request. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  const auth = inject(AuthService);
  const router = inject(Router);

  const send = () => {
    const token = auth.token();
    return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
  };

  return send().pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || NO_REFRESH.includes(req.url)) return throwError(() => err);
      return auth.refresh().pipe(
        catchError((refreshError: HttpErrorResponse) => {
          if (refreshError.status === 401) {
            auth.clear();
            router.navigate(['/login'], { queryParams: { next: router.url } });
          }
          return throwError(() => err);
        }),
        switchMap(send),
      );
    }),
  );
};
