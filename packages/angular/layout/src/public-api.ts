/*
 * API publique du point d'entrée @lionelcointot/ui-angular/layout : mise en page, ligne dépliable.
 */
export type { LcResponsiveNumber } from './space';
export * from './stack/stack.component';
export * from './grid/grid.component';
export * from './grid/grid-item.component';
export * from './card/card.component';
export * from './card/card-header.component';
export { LcCardLinkDirective } from './card/card-link.directive';
export * from './divider/divider.component';
export * from './page/page.component';
export * from './app-shell/app-shell.component';
export * from './app-shell/shell-search.component';
export * from './disclosure/disclosure.component';
export { LcPageAsideDirective, LcPageHeaderActionsDirective, LcPageHeaderDirective, LcPageHeaderSubtitleDirective, LcPageHeaderTitleDirective } from './page-header/page-header.directive';
export * from './page-transitions/page-nav.service';
export type { LcPageDirection } from './page-transitions/page-nav.direction';
export * from './card-stack/card-stack.component';
export { LcCardStackItemDirective } from './card-stack/card-stack-item.directive';
export { restBlockSize } from './card-stack/card-stack.logic';
