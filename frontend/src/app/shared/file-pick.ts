import { Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { Icon } from './icon';

const MAX = 4 * 1024 * 1024;
let next = 0;

/** Picks one JPG, PNG or WebP image and shows it. */
@Component({
  selector: 'app-file-pick',
  imports: [Icon],
  template: `
    <span class="label" [id]="id + '-label'">{{ label() }} <small>(optional)</small></span>
    <div>
      @if (preview() || current(); as src) {
        <img [src]="src" alt="" width="64" height="64" />
      }
      <label class="btn ghost small">
        <app-icon name="image-plus" [size]="18" /> {{ preview() || current() ? 'Change' : 'Choose a file' }}
        <input
          #box
          type="file"
          accept="image/jpeg,image/png,image/webp"
          [attr.aria-labelledby]="id + '-label'"
          [attr.aria-describedby]="id + '-help'"
          (change)="pick(box.files?.[0])"
        />
      </label>
      @if (preview()) {
        <button type="button" class="btn ghost small" (click)="clear()">{{ current() ? 'Undo' : 'Remove' }}</button>
      }
    </div>
    <p [id]="id + '-help'" [class.bad]="problem()" [attr.role]="problem() ? 'alert' : null">
      {{ problem() || 'JPG, PNG or WebP, up to 4 MB' }}
    </p>
  `,
  styles: `
    .label {
      display: block;
      margin-bottom: 6px;
      color: var(--c-900);
      font-size: 14px;
      font-weight: 600;
    }
    .label small {
      color: var(--ink-soft);
      font-size: inherit;
      font-weight: 400;
    }
    div {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    img {
      width: 64px;
      height: 64px;
      border: 1px solid var(--line);
      border-radius: var(--r);
      object-fit: cover;
    }
    .btn {
      position: relative;
    }
    .btn:has(:focus-visible) {
      outline: 3px solid var(--c-500);
      outline-offset: 2px;
    }
    input {
      position: absolute;
      inset: 0;
      width: 100%;
      opacity: 0;
      cursor: pointer;
    }
    p {
      margin-top: 6px;
      color: var(--ink-soft);
      font-size: 13px;
    }
    .bad {
      color: var(--bad);
      font-weight: 500;
    }
  `,
})
export class FilePick {
  readonly label = input.required<string>();
  /** The image already saved, if there is one. */
  readonly current = input<string | null>(null);
  readonly picked = output<File | null>();
  private box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected id = `file-${++next}`;
  protected preview = signal('');
  protected problem = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => URL.revokeObjectURL(this.preview()));
  }

  protected pick(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return this.refuse('Choose a JPG, PNG or WebP image');
    if (file.size > MAX) return this.refuse('That image is over 4 MB. Choose a smaller one.');
    this.problem.set('');
    this.show(URL.createObjectURL(file));
    this.picked.emit(file);
  }

  clear() {
    this.box().nativeElement.value = '';
    this.problem.set('');
    this.show('');
    this.picked.emit(null);
  }

  private refuse(message: string) {
    this.clear();
    this.problem.set(message);
  }

  private show(url: string) {
    URL.revokeObjectURL(this.preview());
    this.preview.set(url);
  }
}
