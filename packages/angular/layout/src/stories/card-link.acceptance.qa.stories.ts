import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcCardComponent, LcCardHeaderComponent, LcCardLinkDirective } from '@lionelcointot/ui-angular/layout';

/**
 * Support de docs/specs/2026-12-carte-cliquable.md (CA-2, CA-3, CA-4), piloté par tools/qa/card-link-browser.mjs.
 * `button#before[lcButton]` (pour Tab), `lc-card#linked` avec `a[lcCardLink][href="#opened"]` (texte « Ouvrir le projet »), `lc-card#plain` sans lien.
 * Les deux cartes sont dans une grille à deux colonnes écartées : survoler l'une ne touche pas l'autre.
 */
const meta: Meta = {
  title: 'QA/Layout/Linked card',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcCardComponent, LcCardHeaderComponent, LcCardLinkDirective, LcButtonComponent] })],
  render: () => ({
    template: `
      <button lcButton id="before" type="button">Avant</button>
      <div style="display:grid;grid-template-columns:repeat(2, 20rem);gap:3rem;margin-block-start:2rem">
        <lc-card id="linked"><lc-card-header title="Projet Atlas" subtitle="Mis à jour il y a 2 min" /><p>Trois tâches ouvertes.</p><a lcCardLink href="#opened">Ouvrir le projet</a></lc-card>
        <lc-card id="plain"><lc-card-header title="Projet Borée" subtitle="Archivé" /><p>Aucune tâche.</p></lc-card>
      </div>`,
  }),
};
export default meta;
export const Acceptance: StoryObj = {};
