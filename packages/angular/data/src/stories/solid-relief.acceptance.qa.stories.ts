import { Component, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent, LcIconComponent, type LcThemeColor } from '@lionelcointot/ui-angular';
import { LcKpiCardComponent, LcKpiCardLinkDirective } from '@lionelcointot/ui-angular/data';
import { LcSegmentedControlComponent } from '@lionelcointot/ui-angular/forms';

/**
 * Harnais de docs/specs/2026-12-theme-relief-surfaces.md (surfaces pleines) : tout ce qui lit `sys.relief.solid-*`, lu par
 * `tools/qa/solid-relief-browser.mjs` sous les thèmes d'exemple « relief ».
 */
@Component({
  selector: 'lc-qa-solid-relief',
  imports: [LcButtonComponent, LcIconComponent, LcKpiCardComponent, LcKpiCardLinkDirective, LcSegmentedControlComponent],
  template: `
    <div style="display:grid;gap:var(--lc-sys-space-6);max-width:44rem;padding:var(--lc-sys-space-6)">
      <lc-kpi-card id="card" class="lc-lift" fillMode="solid" themeColor="primary" layout="horizontal" label="À traiter" [value]="2" format="integer"><a lcKpiCardLink href="#opened"></a></lc-kpi-card>
      <lc-kpi-card id="card-error" fillMode="solid" themeColor="error" layout="horizontal" label="En retard" [value]="3" format="integer"><a lcKpiCardLink href="#opened"></a></lc-kpi-card>
      <lc-kpi-card id="card-plain" layout="horizontal" label="Terminées" [value]="0" format="integer"><a lcKpiCardLink href="#opened"></a></lc-kpi-card>
      <div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-4)">
        @for (color of colors; track color) {
          <button lcButton type="button" fillMode="solid" [themeColor]="color" [attr.data-color]="color">Enregistrer</button>
        }
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        <button lcButton id="small" type="button" fillMode="solid" size="small">Petit</button>
        <button lcButton id="large" type="button" fillMode="solid" size="large">Grand</button>
        <button lcButton id="icon" type="button" fillMode="solid" iconOnly aria-label="Ajouter"><lc-icon name="plus" /></button>
        <button lcButton id="loading" type="button" fillMode="solid" loading>Chargement</button>
        <button lcButton id="disabled" type="button" fillMode="solid" disabled>Désactivé</button>
        <button lcButton id="toggle" type="button" fillMode="solid" [pressed]="true">Bascule</button>
        <button lcButton id="outline" type="button" fillMode="outline">Contour</button>
      </div>
      <div><lc-segmented-control aria-label="Période" [options]="options" [(value)]="period" /></div>
    </div>`,
})
class SolidReliefHarnessComponent {
  protected readonly colors: readonly LcThemeColor[] = ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral'];
  protected readonly options = [{ value: 'day', label: 'Jour' }, { value: 'week', label: 'Semaine' }, { value: 'month', label: 'Mois' }];
  protected readonly period = signal<string | null>('day');
}

const meta: Meta<SolidReliefHarnessComponent> = {
  title: 'QA/Solid relief',
  component: SolidReliefHarnessComponent,
  tags: ['!autodocs'],
};
export default meta;

export const Acceptance: StoryObj<SolidReliefHarnessComponent> = {};
