import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';
import { LcDescriptionListComponent, LcKpiCardComponent } from '@lionelcointot/ui-angular/data';
import { LcSegmentedControlComponent } from '@lionelcointot/ui-angular/forms';
import { LcNavGroupComponent, LcNavItemComponent, LcNavListComponent } from '@lionelcointot/ui-angular/navigation';

/**
 * Support de docs/specs/2026-12-textes-longs-et-alignement.md (passe 1 : CA-4, CA-6, CA-8, CA-9, CA-10), piloté par tools/qa/textes-longs-browser.mjs.
 * Tous les composants sont dans des boîtes étroites (6 à 20 rem) avec des textes longs :
 * badges `#b-flat`, `#b-solid`, `#b-status` (boîtes `.nb`), `lc-kpi-card#k` (étroite) et `#kref` (large, mêmes valeur et police),
 * `lc-segmented-control#seg`, `lc-description-list#dl` (4 rangées : 0 sans action, 1 avec action, 2 avec pastille, 3 `wrap`),
 * `lc-nav-list` : `a#n-long` et `a#n-short` (même pastille « 12 »), `lc-nav-group#g-long` (titre long), `lc-nav-group#g-fold` (`collapsible`), `button#before`.
 */
const LONG = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls, résolution sur le ravalement des façades';
const meta: Meta = {
  title: 'QA/Textes longs',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcBadgeComponent, LcKpiCardComponent, LcSegmentedControlComponent, LcDescriptionListComponent, LcNavListComponent, LcNavGroupComponent, LcNavItemComponent, LcButtonComponent] })],
};
export default meta;

export const Acceptance: StoryObj = {
  render: () => ({
    props: {
      options: [{ value: 'a', label: LONG }, { value: 'b', label: `${LONG} bis` }, { value: 'c', label: `${LONG} ter` }],
      items: [
        { term: LONG, value: LONG, detail: LONG },
        { term: LONG, value: LONG, detail: LONG, action: { label: 'Modifier' } },
        { term: LONG, value: LONG, detail: LONG, badge: 'estimation' },
        { term: 'Adresse', value: LONG, wrap: true },
      ],
    },
    template: `
      <button lcButton id="before" type="button">Avant</button>
      <div style="display:grid;gap:1.5rem;width:20rem;max-width:100%;margin-block-start:1rem">
        <div class="nb" style="width:6rem"><lc-badge id="b-flat">${LONG}</lc-badge></div>
        <div class="nb" style="width:6rem"><lc-badge id="b-solid" fillMode="solid" themeColor="primary">${LONG}</lc-badge></div>
        <div class="nb" style="width:6rem"><lc-badge id="b-status" status="success">${LONG}</lc-badge></div>
        <div style="width:12rem"><lc-kpi-card id="k" label="${LONG}" hint="${LONG}" valueText="1 234 567 890 euros" /></div>
        <div style="width:20rem;max-width:100%"><lc-kpi-card id="kref" label="Court" valueText="1 234 567 890 euros" /></div>
        <lc-segmented-control id="seg" ariaLabel="Vue" [options]="options" [value]="'a'" />
        <lc-description-list id="dl" [items]="items" />
        <div style="width:14rem">
          <lc-nav-list>
            <lc-nav-group id="g-long" label="${LONG}">
              <a lcNavItem id="n-long" href="#page" icon="settings" badge="12">${LONG}</a>
              <a lcNavItem id="n-short" href="#page2" icon="settings" badge="12">Court</a>
            </lc-nav-group>
            <lc-nav-group id="g-fold" label="${LONG}" [collapsible]="true"><a lcNavItem href="#page3" icon="settings">Autre</a></lc-nav-group>
          </lc-nav-list>
        </div>
      </div>`,
  }),
};
