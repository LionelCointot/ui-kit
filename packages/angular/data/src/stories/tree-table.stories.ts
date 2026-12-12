import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcCellDirective, LcTreeTableComponent } from '@lionelcointot/ui-angular/data';
import { fixedExample } from '@lc/storybook';
import type { LcTableColumn } from '@lionelcointot/ui-angular/data';

interface Unit { id: string; name: string; members: number; budget: number; subUnits?: Unit[] }

const units: Unit[] = [
  {
    id: 'north', name: 'Région Nord', members: 120, budget: 480000, subUnits: [
      { id: 'north-a', name: 'Agence A', members: 40, budget: 150000, subUnits: [
        { id: 'north-a-1', name: 'Équipe A1', members: 18, budget: 70000 },
        { id: 'north-a-2', name: 'Équipe A2', members: 22, budget: 80000 },
      ] },
      { id: 'north-b', name: 'Agence B', members: 80, budget: 330000, subUnits: [
        { id: 'north-b-1', name: 'Équipe B1', members: 35, budget: 140000 },
        { id: 'north-b-2', name: 'Équipe B2', members: 45, budget: 190000 },
      ] },
    ],
  },
  {
    id: 'south', name: 'Région Sud', members: 75, budget: 310000, subUnits: [
      { id: 'south-a', name: 'Agence C', members: 75, budget: 310000, subUnits: [
        { id: 'south-a-1', name: 'Équipe C1', members: 75, budget: 310000 },
      ] },
    ],
  },
  { id: 'hq', name: 'Siège', members: 12, budget: 95000 },
];

const columns: LcTableColumn<Unit>[] = [
  { id: 'name', header: 'Entité', value: (unit) => unit.name, sortable: true },
  { id: 'members', header: 'Effectif', value: (unit) => unit.members, format: 'integer', sortable: true },
  { id: 'budget', header: 'Budget', value: (unit) => unit.budget, format: 'money', sortable: true },
];

/** Génère un arbre de `count` nœuds visibles (région > agences > équipes) pour la limite d'affichage. */
function bigTree(count: number): Unit[] {
  const roots: Unit[] = [];
  let total = 0;
  for (let r = 0; total < count; r++) {
    const root: Unit = { id: `r${r}`, name: `Région ${r + 1}`, members: 10, budget: 1000, subUnits: [] };
    total += 1;
    for (let a = 0; a < 20 && total < count; a++) {
      const agency: Unit = { id: `r${r}a${a}`, name: `Agence ${r + 1}.${a + 1}`, members: 5, budget: 500, subUnits: [] };
      total += 1;
      for (let t = 0; t < 20 && total < count; t++) {
        agency.subUnits!.push({ id: `r${r}a${a}t${t}`, name: `Équipe ${r + 1}.${a + 1}.${t + 1}`, members: t + 1, budget: 100 * (t + 1) });
        total += 1;
      }
      root.subUnits!.push(agency);
    }
    roots.push(root);
  }
  return roots;
}

const base = { data: units, columns, trackBy: (unit: Unit) => unit.id, children: (unit: Unit) => unit.subUnits };

type TreeTableArgs = LcTreeTableComponent<Unit> & { hasData: boolean };

/**
 * Hierarchical table (ARIA treegrid): rows expand and collapse, sorting reorders the siblings of each level without breaking the hierarchy,
 * and a filter keeps the ancestors of the matches. Up to 2,000 visible rows are rendered; beyond, the display is truncated with a notice.
 * Keyboard: arrows move between rows, Right and Left expand and collapse.
 *
 * Import: `import { LcTreeTableComponent, LcCellDirective } from '@lionelcointot/ui-angular/data';`
 */
const meta: Meta<TreeTableArgs> = {
  title: 'Data/Tree table',
  component: LcTreeTableComponent,
  decorators: [moduleMetadata({ imports: [LcTreeTableComponent, LcCellDirective] })],
  args: {
    caption: 'Organisation',
    captionHidden: false,
    expandAllInitially: false,
    stickyHeader: false,
    density: 'comfortable',
    emptyMessage: 'Aucune entité à afficher.',
    hasData: true,
  },
  argTypes: {
    density: { control: 'inline-radio', options: ['comfortable', 'compact'] },
    hasData: { control: 'boolean', description: 'Off: no data, so the empty message shows. Not an input of the component.' },
    data: { control: false }, columns: { control: false }, trackBy: { control: false }, children: { control: false },
    filter: { control: false }, sort: { control: false }, expanded: { control: false },
  },
};
export default meta;
type Story = StoryObj<TreeTableArgs>;

/** Every input is bound: change them in the Controls panel. Click a row's chevron to expand it. */
export const Playground: Story = {
  // Contrôles sans effet dans l'état initial (texte d'état vide, erreur affichée après interaction…) : vérifiés à la main.
  parameters: { controlsCheck: { stateDependent: ['emptyMessage'] } },
  render: (args) => ({
    props: { ...args, columns, trackBy: base.trackBy, children: base.children, units },
    template: `<lc-tree-table [caption]="caption" [captionHidden]="captionHidden" [expandAllInitially]="expandAllInitially"
      [stickyHeader]="stickyHeader" [density]="density" [emptyMessage]="emptyMessage"
      [data]="hasData ? units : []" [columns]="columns" [trackBy]="trackBy" [children]="children" />`,
  }),
};

/** Long texts: every cell stays on one line and the table scrolls sideways, like `lc-table`. Hovering a row or focusing it is the trigger zone for texts a template cuts with `lcTruncate`. */
export const LongTexts: Story = {
  name: 'Textes longs',
  // Extrait écrit à la main : le générateur type `data` en littéral `readonly`, que `Unit[]` refuse.
  parameters: {
    ...fixedExample,
    docs: {
      source: {
        code: [
          "import { Component } from '@angular/core';",
          "import { LcTableColumn, LcTreeTableComponent } from '@lionelcointot/ui-angular/data';",
          '',
          'interface Unit { id: string; name: string; members: number; budget: number; subUnits?: Unit[] }',
          '',
          "const long = 'Direction régionale des copropriétés, service des assemblées générales extraordinaires et du ravalement des façades';",
          '',
          '@Component({',
          "  selector: 'app-example',",
          '  imports: [LcTreeTableComponent],',
          '  template: `',
          '    <lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" [expandAllInitially]="true" />',
          '  `,',
          '})',
          'export class ExampleComponent {',
          '  readonly data: Unit[] = [',
          "    { id: 'a', name: long, members: 12, budget: 1000, subUnits: [{ id: 'a1', name: long, members: 3, budget: 200 }] },",
          "    { id: 'b', name: long, members: 5, budget: 500 },",
          '  ];',
          '  readonly columns: LcTableColumn<Unit>[] = [',
          "    { id: 'name', header: 'Entité', value: (unit) => unit.name, sortable: true },",
          "    { id: 'members', header: 'Effectif', value: (unit) => unit.members, format: 'integer', sortable: true },",
          "    { id: 'budget', header: 'Budget', value: (unit) => unit.budget, format: 'money', sortable: true },",
          '  ];',
          '  readonly trackBy = (unit: Unit) => unit.id;',
          '  readonly children = (unit: Unit) => unit.subUnits;',
          '}',
        ].join('\n'),
      },
    },
  },
  render: () => {
    const long = 'Direction régionale des copropriétés, service des assemblées générales extraordinaires et du ravalement des façades';
    const nodes: Unit[] = [{ id: 'a', name: long, members: 12, budget: 1000, subUnits: [{ id: 'a1', name: long, members: 3, budget: 200 }] }, { id: 'b', name: long, members: 5, budget: 500 }];
    return {
      props: { ...base, data: nodes },
      template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" [expandAllInitially]="true" />`,
    };
  },
};

/** Every node expanded from the start (`expandAllInitially`). */
export const AllExpanded: Story = {
  parameters: fixedExample,
  render: () => ({
    props: base,
    template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" [expandAllInitially]="true" />`,
  }),
};

/** Sorting reorders the siblings of each level without breaking the hierarchy. */
export const SortAmongSiblings: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { ...base, sort: { columnId: 'budget', direction: 'desc' } },
    template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children"
      [expandAllInitially]="true" [sort]="sort" />`,
  }),
};

/** The filter keeps the ancestors of the results and expands them. */
export const Filter: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { ...base, filter: (unit: Unit) => unit.name.includes('B2') },
    template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" [filter]="filter" />`,
  }),
};

/** A filter that matches nothing shows the empty message. */
export const FilterWithoutResult: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { ...base, filter: () => false },
    template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" [filter]="filter"
      emptyMessage="Aucune entité ne correspond." />`,
  }),
};

/** A custom cell template (`lcCell`) receives the node and its `level`. */
export const CellWithLevel: Story = {
  parameters: fixedExample,
  render: () => ({
    props: base,
    template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" [expandAllInitially]="true">
      <ng-template lcCell="name" let-unit let-level="level"><strong>{{ unit.name }}</strong> <small>(niveau {{ level }})</small></ng-template>
    </lc-tree-table>`,
  }),
};

/** Compact density with every node expanded. */
export const CompactDensity: Story = {
  parameters: fixedExample,
  render: () => ({
    props: base,
    template: `<lc-tree-table caption="Organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children" density="compact" [expandAllInitially]="true" />`,
  }),
};

/** Below 600 px: sticky first column and whole-column scrolling. */
export const SmallScreen: Story = {
  parameters: { ...fixedExample, viewport: { defaultViewport: 'mobile1' } },
  render: () => ({
    props: {
      ...base,
      // Colonnes en plus : le tableau déborde à 412 px, donc il y a quelque chose à caler.
      columns: [
        ...columns,
        { id: 'perMember', header: 'Budget par personne', value: (unit: Unit) => unit.budget / unit.members, format: 'money' },
        { id: 'reference', header: 'Référence', value: (unit: Unit) => unit.id },
      ],
    },
    template: `<div><lc-tree-table caption="Organisation" [data]="data" [columns]="columns"
      [trackBy]="trackBy" [children]="children" [expandAllInitially]="true" /></div>`,
  }),
};

/** Data states: `undefined` shows the skeleton (real headers, 3 placeholder rows), `null` or `[]` the empty message, `stale` shows a thin progress bar during a reload. The last table has 3 rows, for comparison. */
export const States: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { ...base, three: units },
    template: `<div style="display:grid;gap:var(--lc-sys-space-6)">
      <section><h3>Chargement</h3><div data-qa-state="loading"><lc-tree-table caption="Organisation en chargement" [data]="undefined" [columns]="columns" [trackBy]="trackBy" [children]="children" /></div></section>
      <section><h3>Vide</h3><div data-qa-state="empty"><lc-tree-table caption="Organisation, aucune entité" [data]="null" [columns]="columns" [trackBy]="trackBy" [children]="children" /></div></section>
      <section><h3>Rechargement</h3><div data-qa-state="stale"><lc-tree-table caption="Organisation en rechargement" [data]="three" [columns]="columns" [trackBy]="trackBy" [children]="children" [stale]="true" /></div></section>
      <section><h3>Trois lignes</h3><div data-qa-state="three"><lc-tree-table caption="Organisation, trois lignes" [data]="three" [columns]="columns" [trackBy]="trackBy" [children]="children" /></div></section></div>`,
  }),
};

/** 1,500 visible nodes: under the 2,000-row display limit. */
export const FifteenHundredNodes: Story = {
  // Story de charge : hors de la page Overview (trop lourde sur mobile), ouverte depuis la barre latérale.
  // Analyse a11y automatique coupée : sur 1 500 lignes, axe gèle l'iframe 3 à 6 s après le rendu (la suite `axe` lance sa propre analyse).
  tags: ['!autodocs'],
  parameters: fixedExample,
  globals: { a11y: { manual: true } },
  render: () => ({
    props: { ...base, data: bigTree(1500) },
    template: `<lc-tree-table caption="Grande organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children"
      [expandAllInitially]="true" [stickyHeader]="true" />`,
  }),
};

/** 2,600 visible nodes: the display is truncated at 2,000 rows and a notice says so. */
export const TruncatedBeyondTwoThousand: Story = {
  // Story de charge : hors de la page Overview (trop lourde sur mobile), ouverte depuis la barre latérale.
  // Analyse a11y automatique coupée : sur 2 000 lignes, axe gèle l'iframe 3 à 6 s après le rendu (la suite `axe` lance sa propre analyse).
  tags: ['!autodocs'],
  parameters: fixedExample,
  globals: { a11y: { manual: true } },
  render: () => ({
    props: { ...base, data: bigTree(2600) },
    template: `<lc-tree-table caption="Très grande organisation" [data]="data" [columns]="columns" [trackBy]="trackBy" [children]="children"
      [expandAllInitially]="true" [stickyHeader]="true" />`,
  }),
};
