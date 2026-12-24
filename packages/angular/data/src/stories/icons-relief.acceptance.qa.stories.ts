import { Component } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { LcAvatarComponent, LcButtonComponent, LcIconComponent, type LcOption, type LcThemeColor } from '@lionelcointot/ui-angular';
import { LcAlertComponent, LcBadgeComponent, type LcStatusBadgeKind } from '@lionelcointot/ui-angular/feedback';
import { LcSegmentedControlComponent } from '@lionelcointot/ui-angular/forms';
import { LcDisclosureComponent } from '@lionelcointot/ui-angular/layout';

/**
 * Harnais de docs/specs/2026-12-theme-relief-surfaces.md, § 17 (icônes en relief) : les mêmes icônes à 16, 20, 24 et 40 px sur la page, puis sur des fonds pleins et teintés,
 * désactivées, et une icône qui pivote. Lu par `tools/qa/relief-badges-browser.mjs`.
 */
@Component({
  selector: 'lc-qa-icons-relief',
  imports: [LcAlertComponent, LcAvatarComponent, LcBadgeComponent, LcButtonComponent, LcDisclosureComponent, LcIconComponent, LcSegmentedControlComponent],
  template: `
    <div style="display:grid;gap:var(--lc-sys-space-6);max-width:42rem;padding:var(--lc-sys-space-6)">
      @for (size of sizes; track size) {
        <div [id]="'size-' + size" style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)" [style.--lc-icon-size.px]="size">
          @for (name of names; track name) { <lc-icon [name]="name" /> }
          <span>{{ size }} px</span>
        </div>
      }
      <div id="solid" style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        @for (color of colors; track color) { <button lcButton type="button" iconOnly [themeColor]="color" [attr.aria-label]="color"><lc-icon name="plus" /></button> }
        <button lcButton type="button" themeColor="primary"><lc-icon name="save" />Enregistrer</button>
      </div>
      <div id="page" style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        <button lcButton type="button" fillMode="outline" themeColor="neutral"><lc-icon name="pencil" />Modifier</button>
        <button lcButton type="button" fillMode="flat" themeColor="neutral" iconOnly aria-label="Rechercher"><lc-icon name="search" /></button>
      </div>
      <div id="disabled" style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        <button lcButton type="button" themeColor="primary" disabled><lc-icon name="save" />Enregistrer</button>
        <button lcButton type="button" fillMode="outline" themeColor="neutral" disabled><lc-icon name="pencil" />Modifier</button>
      </div>
      <div id="tinted" style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--lc-sys-space-4)">
        <lc-avatar name="" /><lc-avatar name="" size="large" />
        @for (item of statuses; track item.status) { <lc-badge [status]="item.status">{{ item.label }}</lc-badge> }
      </div>
      <lc-segmented-control id="segment" ariaLabel="Présentation" [options]="options" value="list" />
      <lc-alert kind="warning" title="À compléter">Il manque une pièce.</lc-alert>
      <lc-disclosure id="turn"><span lcDisclosureSummary>Détail</span>Contenu</lc-disclosure>
    </div>`,
})
class IconsReliefHarnessComponent {
  protected readonly sizes = [16, 20, 24, 40] as const;
  protected readonly names = ['house', 'building-2', 'list', 'settings', 'search', 'bell', 'calendar', 'file-text', 'trash-2', 'check'] as const;
  protected readonly colors: readonly LcThemeColor[] = ['primary', 'secondary', 'success', 'warning', 'error', 'highlight', 'neutral'];
  protected readonly statuses: readonly { status: LcStatusBadgeKind; label: string }[] = [
    { status: 'neutral', label: 'Reçue' }, { status: 'info', label: 'Lue' }, { status: 'success', label: 'Ouverte' },
    { status: 'warning', label: 'À compléter' }, { status: 'error', label: 'Urgente' }, { status: 'highlight', label: 'Prise en charge' },
  ];
  protected readonly options: readonly LcOption<string>[] = [{ value: 'list', label: 'Liste', icon: 'list' }, { value: 'calendar', label: 'Calendrier', icon: 'calendar' }];
}

const meta: Meta<IconsReliefHarnessComponent> = {
  title: 'QA/Icons relief',
  component: IconsReliefHarnessComponent,
  tags: ['!autodocs'],
};
export default meta;

export const Acceptance: StoryObj<IconsReliefHarnessComponent> = {};
