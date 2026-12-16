import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toast = signal<{ text: string; kind: 'ok' | 'error' } | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string, kind: 'ok' | 'error' = 'ok') {
    clearTimeout(this.timer);
    this.toast.set({ text, kind });
    this.timer = setTimeout(() => this.toast.set(null), 5000);
  }

  hide() {
    clearTimeout(this.timer);
    this.toast.set(null);
  }
}
