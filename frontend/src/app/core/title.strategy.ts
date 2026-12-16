import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE } from './site';

@Injectable()
export class PageTitle extends TitleStrategy {
  private title = inject(Title);

  override updateTitle(state: RouterStateSnapshot) {
    const page = this.buildTitle(state);
    this.title.setTitle(page ? `${page} | ${SITE.name}` : `${SITE.name} online pharmacy`);
  }
}
