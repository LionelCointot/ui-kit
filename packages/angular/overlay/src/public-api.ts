/*
 * API publique du point d'entrée @lionelcointot/ui-angular/overlay : dialogues centrés ou en panneau latéral (CDK Dialog), feuilles du bas (<dialog> natif), info-bulles et info-bulles ouvertes au clic, appui maintenu, visionneuse d'images.
 */
export { LC_DIALOG_DATA, LcDialogRef } from './dialog/dialog-ref';
export type { LcDialogPlacement } from './dialog/dialog-ref';
export * from './dialog/dialog.service';
export { LC_DIALOG_DEFAULTS, provideLcDialogDefaults } from './dialog/drawer';
export type { LcDialogDefaults } from './dialog/drawer';
export * from './dialog/dialog.component';
export * from './dialog/dialog-initial-focus.directive';
export * from './tooltip/tooltip.directive';
export * from './toggletip/toggletip.component';
export * from './toggletip/toggletip.directive';
export * from './sheet/sheet.component';
export type { LcSheetAction, LcSheetQuestion } from './question/foot-question.component';
export * from './long-press/long-press.directive';
export * from './image-viewer/image-viewer.service';
