import { Component, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcKpiCardComponent, LcKpiCardLinkDirective } from '@lionelcointot/ui-angular/data';
import { LcChoiceCardComponent, LcRadioDirective, LcRadioGroupComponent, LcSegmentedControlComponent } from '@lionelcointot/ui-angular/forms';
import { LcCardComponent, LcCardLinkDirective } from '@lionelcointot/ui-angular/layout';

/**
 * Harnais de docs/specs/2026-12-theme-relief-surfaces.md, § 14 (appui propre au thème) : chaque surface qui s'enfonce, et le segment dont la pastille
 * passe sous les libellés. Lu par `tools/qa/press-browser.mjs` sous les thèmes d'exemple « relief » et « verre ».
 */
@Component({
  selector: 'lc-qa-press',
  imports: [
    LcButtonComponent, LcIconComponent, LcKpiCardComponent, LcKpiCardLinkDirective, LcCardComponent, LcCardLinkDirective, LcChoiceCardComponent, LcRadioDirective, LcRadioGroupComponent,
    LcSegmentedControlComponent,
  ],
  template: `
    <div style="display:grid;gap:var(--lc-sys-space-6);max-width:44rem;padding:var(--lc-sys-space-6)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        <button lcButton id="solid" type="button" fillMode="solid"><lc-icon name="plus" /> Enregistrer</button>
        <button lcButton id="error" type="button" fillMode="solid" themeColor="error">Supprimer</button>
        <button lcButton id="outline" type="button" fillMode="outline">Contour</button>
        <button lcButton id="flat" type="button" fillMode="flat">À plat</button>
        <button lcButton id="icon" type="button" fillMode="outline" size="small" iconOnly aria-label="Ajouter"><lc-icon name="plus" /></button>
        <button lcButton id="toggle" type="button" fillMode="outline" [pressed]="toggled()" (click)="toggled.set(!toggled())">Bascule</button>
        <button lcButton id="loading" type="button" fillMode="solid" loading>Chargement</button>
        <button lcButton id="disabled" type="button" fillMode="outline" disabled>Désactivé</button>
      </div>
      <lc-card id="card"><p style="margin:0">Carte à lien</p><a lcCardLink href="#card-opened" aria-label="Ouvrir la carte"></a></lc-card>
      <lc-kpi-card id="kpi" layout="horizontal" label="Terminées" [value]="4" format="integer"><a lcKpiCardLink href="#kpi-opened"></a></lc-kpi-card>
      <lc-kpi-card id="kpi-solid" fillMode="solid" themeColor="primary" layout="horizontal" label="À traiter" [value]="2" format="integer"><a lcKpiCardLink href="#solid-opened"></a></lc-kpi-card>
      <lc-radio-group legend="Formule">
        @for (name of ['Une', 'Deux']; track name) {
          <lc-choice-card [title]="'Formule ' + name"><input type="radio" lcRadio name="plan" [value]="name" [checked]="plan() === name" (change)="plan.set(name)" /></lc-choice-card>
        }
      </lc-radio-group>
      <div><lc-segmented-control aria-label="Période" [options]="options" [(value)]="period" /></div>
    </div>`,
})
class PressHarnessComponent {
  protected readonly toggled = signal(false);
  protected readonly plan = signal<string | null>('Une');
  protected readonly options = [{ value: 'day', label: 'Aujourd’hui' }, { value: 'week', label: 'Cette semaine' }, { value: 'month', label: 'Ce mois-ci' }];
  protected readonly period = signal<string | null>('day');
}

const meta: Meta<PressHarnessComponent> = {
  title: 'QA/Press',
  component: PressHarnessComponent,
  tags: ['!autodocs'],
};
export default meta;

export const Acceptance: StoryObj<PressHarnessComponent> = {};
