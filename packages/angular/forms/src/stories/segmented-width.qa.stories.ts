import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcSegmentedControlComponent } from '@lionelcointot/ui-angular/forms';

// Fixture de `node tools/qa/segmented-width-browser.mjs` : le contrôle dans des conteneurs qui le serrent, à côté d'un texte qui peut passer à la ligne.
// `count` (2 à 4 options) se règle par l'adresse (`&args=count:3`).

const LABELS = ['Cumul', 'Par équipe', 'Par année', 'Tout'];

interface Args {
  readonly count: number;
}

const CONTROL = '<lc-segmented-control ariaLabel="Vue" [options]="options" [(value)]="selection" />';
const TEXT = '<p style="margin:0">Un texte assez long dans la colonne voisine, qui se répartit sur plusieurs lignes pour remplir toute la place</p>';

const meta: Meta<Args> = {
  title: 'QA/Segmented width',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcSegmentedControlComponent] })],
  args: { count: 2 },
};
export default meta;

export const Contexts: StoryObj<Args> = {
  render: ({ count }) => ({
    props: { options: LABELS.slice(0, count).map((label) => ({ value: label, label })), selection: signal<string | null>(LABELS[0]) },
    template: `
      <div style="display:grid;gap:16px;grid-template-columns:minmax(0,1fr)">
        <div data-context="bloc"><div>${CONTROL}</div></div>
        <div data-context="barre, enveloppe" style="display:flex;gap:8px;max-width:500px"><div>${CONTROL}</div>${TEXT}</div>
        <div data-context="barre, enfant direct" style="display:flex;gap:8px;max-width:500px">${CONTROL}${TEXT}</div>
        <div data-context="cellule de tableau" style="max-width:500px"><table style="width:100%;border-spacing:0"><tr><td style="padding:0">${CONTROL}</td><td style="padding:0">${TEXT}</td></tr></table></div>
        <div data-context="colonne min-content" style="display:grid;gap:8px;grid-template-columns:min-content minmax(0,1fr);max-width:500px"><div>${CONTROL}</div>${TEXT}</div>
        <div data-context="grille, enfant direct" style="display:grid">${CONTROL}</div>
        <div data-context="grille, enveloppe" style="display:grid"><div>${CONTROL}</div></div>
      </div>`,
  }),
};
