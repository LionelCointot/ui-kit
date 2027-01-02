import { RouterLink, provideRouter } from '@angular/router';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcAppShellComponent } from '@lionelcointot/ui-angular/layout';
import { LcNavGroupComponent, LcNavItemComponent, LcNavListComponent, type LcNavSubItem } from '@lionelcointot/ui-angular/navigation';

/** Three levels; icons on the first level only; a row with an address, one with an action, an inert one, and one with an address and children. */
const DOCUMENTS: readonly LcNavSubItem[] = [
  {
    label: 'Brouillons',
    icon: 'file-text',
    children: [
      { label: 'En cours', routerLink: '/documents/brouillons/en-cours' },
      { label: 'Relus', children: [{ label: 'Validés', routerLink: '/documents/brouillons/relus/valides' }, { label: 'Refusés', routerLink: '/documents/brouillons/relus/refuses' }] },
      { label: 'Corbeille', routerLink: '/documents/brouillons/corbeille' },
    ],
  },
  { label: 'Tous les documents', routerLink: '/documents/tous', children: [{ label: 'Récents', routerLink: '/documents/tous/recents' }, { label: 'Partagés', routerLink: '/documents/tous/partages' }] },
  { label: 'Modèles', routerLink: '/documents/modeles' },
  { label: 'Archives' },
  { label: 'Lettres', action: () => undefined },
];

const REPORTS: readonly LcNavSubItem[] = [
  { label: 'Mensuels', children: [{ label: 'Janvier', routerLink: '/rapports/mensuels/janvier' }, { label: 'Février', routerLink: '/rapports/mensuels/fevrier' }] },
  { label: 'Annuels', routerLink: '/rapports/annuels' },
];

/** `data` is read by the application template only: here a counter. */
const COUNTED: readonly LcNavSubItem[] = [
  { label: 'Brouillons', data: 12, children: [{ label: 'En cours', data: 7, routerLink: '/documents/brouillons/en-cours' }, { label: 'Corbeille', data: 5, routerLink: '/documents/brouillons/corbeille' }] },
  { label: 'Modèles', data: 3, routerLink: '/documents/modeles' },
];

const SETTINGS: readonly LcNavSubItem[] = [
  { label: 'Profil', routerLink: '/reglages/profil' },
  { label: 'Apparence', children: [{ label: 'Clair', action: () => undefined }, { label: 'Sombre', action: () => undefined }] },
];

/**
 * Navigation list: a container of `a[lcNavItem]` entries, with a sliding background for the active one. With `subNav="flyout"`, an entry that has `subItems`
 * opens them in cascading panels to the right of the list (menu fixed on the side, 1 024 px or wider), or one level at a time inside the list (drawer, narrower window).
 * Each entry then has an arrow button, the only added tab stop. `subItemTemplate` draws the inside of every sub-item row.
 *
 * Import: `import { LcNavListComponent, LcNavItemComponent } from '@lionelcointot/ui-angular/navigation';`
 */
const meta: Meta<LcNavListComponent> = {
  title: 'Navigation/Nav list',
  component: LcNavListComponent,
  args: { collapsed: false, subNav: 'flyout', variant: 'menu', opensPage: false },
  argTypes: { variant: { control: 'inline-radio', options: ['menu', 'grouped'] }, subNav: { control: 'select', options: ['page', 'flyout'] }, subItemTemplate: { control: false } },
  decorators: [
    applicationConfig({ providers: [provideRouter([{ path: '**', children: [] }])] }),
    moduleMetadata({ imports: [LcNavListComponent, LcNavItemComponent, LcAppShellComponent, RouterLink] }),
  ],
};
export default meta;
type Story = StoryObj<LcNavListComponent>;

/** Every input is bound. With `subNav="page"` the sub-items are ignored and each entry is a plain link; with `collapsed`, only the icons stay. */
export const Playground: Story = {
  parameters: { controlsCheck: { stateDependent: ['opensPage'] } }, // only with `variant="grouped"`
  render: (args) => ({
    props: { ...args, documents: DOCUMENTS, reports: REPORTS },
    template: `<nav aria-label="Navigation principale" style="max-width:16rem">
      <lc-nav-list [subNav]="subNav" [collapsed]="collapsed" [variant]="variant" [opensPage]="opensPage">
        <a lcNavItem routerLink="/accueil" icon="house">Accueil</a>
        <a lcNavItem routerLink="/documents" icon="file-text" [subItems]="documents">Documents</a>
        <a lcNavItem routerLink="/rapports" icon="activity" [subItems]="reports">Rapports</a>
      </lc-nav-list>
    </nav>`,
  }),
};

/**
 * `variant="grouped"`: the contents list of a page (settings), not the sections of the application. Each `lc-nav-group` is a card and each row a key: it sinks when chosen while
 * the previous one comes back up; nothing slides between them. On a phone, where a row opens another page, set `opensPage`: rows show a chevron. `value` is the short text at the end.
 */
export const Grouped: Story = {
  parameters: fixedExample,
  decorators: [moduleMetadata({ imports: [LcNavGroupComponent] })],
  render: () => ({
    template: `<div style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-8)">
      <nav aria-label="Sujets des réglages" style="inline-size:18rem"><lc-nav-list variant="grouped">
        <lc-nav-group label="Compte"><a lcNavItem routerLink="/apparence" icon="sun">Apparence</a><a lcNavItem routerLink="/alertes" icon="bell" [active]="true">Alertes</a><a lcNavItem routerLink="/securite" icon="lock">Sécurité</a></lc-nav-group>
        <lc-nav-group label="Application"><a lcNavItem routerLink="/langue" icon="file-text">Langue</a></lc-nav-group>
      </lc-nav-list></nav>
      <nav aria-label="Sujets des réglages, téléphone" style="inline-size:22rem"><lc-nav-list variant="grouped" opensPage>
        <lc-nav-group label="Compte"><a lcNavItem routerLink="/apparence" icon="sun" value="Claire">Apparence</a><a lcNavItem routerLink="/alertes" icon="bell" value="2 actives">Alertes</a></lc-nav-group>
      </lc-nav-list></nav>
    </div>`,
  }),
};

/** Default rendering over three levels: hover or focus the arrow of "Documents", then go right. Rows are an address (link), an action, an inert line, or an address with children. */
export const ThreeLevels: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { documents: DOCUMENTS, reports: REPORTS },
    template: `<nav aria-label="Navigation principale" style="max-width:16rem">
      <lc-nav-list subNav="flyout">
        <a lcNavItem routerLink="/accueil" icon="house">Accueil</a>
        <a lcNavItem routerLink="/documents" icon="file-text" [subItems]="documents">Documents</a>
        <a lcNavItem routerLink="/rapports" icon="activity" [subItems]="reports">Rapports</a>
      </lc-nav-list>
    </nav>`,
  }),
};

/** `subItemTemplate` replaces the icon and label of every row, at every level; the arrow, the element and its attributes stay with the kit. It receives the sub-item (with its `data`) and `active`. */
export const RowTemplate: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { counted: COUNTED },
    template: `<nav aria-label="Navigation principale" style="max-width:16rem">
      <lc-nav-list subNav="flyout" [subItemTemplate]="row">
        <a lcNavItem routerLink="/documents" icon="file-text" [subItems]="counted">Documents</a>
      </lc-nav-list>
      <ng-template #row let-item let-active="active">
        <span style="flex:1;min-inline-size:0">{{ item.label }}</span>
        @if (item.data !== undefined) {
          <span style="font-size:var(--lc-sys-font-size-xs);color:var(--lc-sys-color-on-surface-muted)">{{ item.data }}</span>
        }
      </ng-template>
    </nav>`,
  }),
};

/** Collapsed to icons: the arrow is hidden but stays in the tab order; hovering the icon opens the first panel, headed by the entry name. */
export const Collapsed: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { documents: DOCUMENTS },
    template: `<nav aria-label="Navigation principale" style="inline-size:var(--lc-sys-space-16)">
      <lc-nav-list subNav="flyout" [collapsed]="true">
        <a lcNavItem routerLink="/accueil" icon="house">Accueil</a>
        <a lcNavItem routerLink="/documents" icon="file-text" [subItems]="documents">Documents</a>
      </lc-nav-list>
    </nav>`,
  }),
};

/** An entry without an address is a `button[lcNavItem]`: pressing it, or its arrow, opens the panel; its own `(click)` runs as well. */
export const EntryWithoutAddress: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { settings: SETTINGS },
    template: `<nav aria-label="Navigation principale" style="max-width:16rem">
      <lc-nav-list subNav="flyout">
        <a lcNavItem routerLink="/accueil" icon="house">Accueil</a>
        <button lcNavItem type="button" icon="settings" [subItems]="settings">Réglages</button>
      </lc-nav-list>
    </nav>`,
  }),
};

/** Narrow window (a drawer, or under 1 024 px): the arrow replaces the entries with the level, headed by a back row; a row with an address and children is a link followed by an arrow button. */
export const NarrowWindow: Story = {
  parameters: { ...fixedExample, layout: 'fullscreen', viewport: { defaultViewport: 'mobile1' } },
  render: () => ({
    props: { documents: DOCUMENTS, reports: REPORTS },
    template: `<lc-app-shell navMode="drawer" [navOpen]="true" navLabel="Rubriques">
      <lc-nav-list lcShellNav subNav="flyout" aria-label="Rubriques">
        <a lcNavItem routerLink="/accueil" icon="house">Accueil</a>
        <a lcNavItem routerLink="/documents" icon="file-text" [subItems]="documents">Documents</a>
        <a lcNavItem routerLink="/rapports" icon="activity" [subItems]="reports">Rapports</a>
      </lc-nav-list>
      <p>Contenu de la page</p>
    </lc-app-shell>`,
  }),
};
