import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';
import { Session, User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private session = signal<Session | null>(null);
  private refreshing?: Observable<Session>;

  readonly user = computed(() => this.session()?.user ?? null);
  readonly role = computed(() => this.user()?.role ?? null);
  /** Kept in memory only. A page reload gets a new one from the refresh cookie. */
  readonly token = computed(() => this.session()?.accessToken ?? null);

  /** Runs before the first page shows. A failure means the visitor is a guest. */
  restore() {
    return this.refresh().pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
    );
  }

  login(email: string, password: string) {
    return this.open(this.http.post<Session>('/api/auth/login', { email, password }));
  }

  signup(form: FormData) {
    return this.open(this.http.post<Session>('/api/auth/signup', form));
  }

  /** Requests that fail together share one refresh. */
  refresh(): Observable<Session> {
    this.refreshing ??= this.open(this.http.post<Session>('/api/auth/refresh', {})).pipe(
      finalize(() => (this.refreshing = undefined)),
      shareReplay(1),
    );
    return this.refreshing;
  }

  logout() {
    return this.http.post('/api/auth/logout', {}).pipe(
      catchError(() => of(null)),
      tap(() => this.clear()),
    );
  }

  updateProfile(form: FormData) {
    return this.http.patch<{ user: User }>('/api/auth/me', form).pipe(tap(({ user }) => this.session.update((s) => s && { ...s, user })));
  }

  /** Every older session ends, so the answer carries a new token. */
  changePassword(currentPassword: string, newPassword: string) {
    return this.open(this.http.post<Session>('/api/auth/change-password', { currentPassword, newPassword }));
  }

  clear() {
    this.session.set(null);
  }

  private open(request: Observable<Session>) {
    return request.pipe(tap((s) => this.session.set(s)));
  }
}
