import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcCardComponent, LcCardHeaderComponent, LcCardLinkDirective, LcGridComponent } from '@lionelcointot/ui-angular/layout';

/**
 * Support de docs/specs/2026-12-textes-longs-et-alignement.md (CA-4, CA-5, CA-13 pour les cartes), piloté par tools/qa/textes-longs-browser.mjs.
 * Acceptance : `button#before`, `lc-card#head` (titre, sous-titre longs, action), `lc-card#linked` (carte cliquable, ancre `#opened`), `lc-card#fold` (`collapsible`).
 * Row : `lc-grid` à 2 colonnes, `lc-card#c1` (1 ligne de contenu) et `lc-card#c2` (6 lignes).
 */
const LONG = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls, résolution sur le ravalement des façades et la toiture';
const meta: Meta = {
  title: 'QA/Layout/Card long texts',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcCardComponent, LcCardHeaderComponent, LcCardLinkDirective, LcGridComponent, LcButtonComponent] })],
};
export default meta;

export const Acceptance: StoryObj = {
  render: () => ({
    template: `
      <button lcButton id="before" type="button">Avant</button>
      <div style="display:grid;gap:2rem;width:min(22rem,100%);margin-block-start:1rem">
        <lc-card id="head"><lc-card-header title="${LONG}" subtitle="${LONG}"><button lcButton lcCardActions type="button">Action</button></lc-card-header><p>Contenu</p></lc-card>
        <lc-card id="linked"><lc-card-header title="${LONG}" subtitle="Mis à jour il y a 2 min" /><p>Ligne 1</p><p>Ligne 2</p><p>Ligne 3</p><a lcCardLink href="#opened">Ouvrir</a></lc-card>
        <lc-card id="fold" [collapsible]="true"><lc-card-header title="${LONG}" /><p>Contenu replié ou non</p></lc-card>
      </div>`,
  }),
};

export const Row: StoryObj = {
  render: () => ({
    template: `
      <lc-grid [columns]="2" gap="4">
        <lc-card id="c1"><p>Une ligne</p></lc-card>
        <lc-card id="c2"><p>L1</p><p>L2</p><p>L3</p><p>L4</p><p>L5</p><p>L6</p></lc-card>
      </lc-grid>`,
  }),
};
