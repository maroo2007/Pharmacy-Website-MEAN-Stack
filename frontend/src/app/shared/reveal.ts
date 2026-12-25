import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/** Holds an element's entrance until it is on screen, once. Without it, or with less motion asked for, nothing is hidden. */
@Directive({ selector: '[appReveal]' })
export class Reveal {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.classList.add('waiting');
    const seen = new IntersectionObserver(
      ([entry]) => {
        // Anything already scrolled past is shown too.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        el.classList.remove('waiting');
        seen.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    seen.observe(el);
    inject(DestroyRef).onDestroy(() => seen.disconnect());
  }
}
