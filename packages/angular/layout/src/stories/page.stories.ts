import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample, replayable } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';
import { LcCardComponent, LcCardHeaderComponent, LcGridComponent, LcGridItemComponent, LcPageComponent } from '@lionelcointot/ui-angular/layout';

/**
 * Page layout: `<h1>` title, way back (`[lcPageBack]`), description, actions (`[lcPageActions]`), toolbar (`[lcPageToolbar]`) and content.
 *
 * Import: `import { LcPageComponent } from '@lionelcointot/ui-angular/layout';`
 */
const meta: Meta<LcPageComponent> = {
  title: 'Layout/Page',
  component: LcPageComponent,
  decorators: [moduleMetadata({
    imports: [LcPageComponent, LcButtonComponent, LcCardComponent, LcCardHeaderComponent, LcGridComponent, LcGridItemComponent, StoryMotionNoticeComponent],
  })],
  args: { title: 'Projets', description: 'Tous les projets de votre équipe.' },
  argTypes: { title: { control: 'text' }, description: { control: 'text' } },
};
export default meta;
type Story = StoryObj<LcPageComponent>;

/** Every input is bound: change them in the Controls panel. */
export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <lc-page [title]="title" [description]="description">
        <button lcPageActions lcButton type="button">Nouveau projet</button>
        <p>Contenu de la page.</p>
      </lc-page>`,
  }),
};

/** Header actions, a toolbar slot and a card grid as content. */
export const WithActionsAndToolbar: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { projects: ['Atlas', 'Boréal', 'Cèdre'] },
    template: `
      <lc-page title="Projets" description="Tous les projets de votre équipe.">
        <button lcPageActions lcButton type="button" fillMode="outline" themeColor="neutral">Exporter</button>
        <button lcPageActions lcButton type="button">Nouveau projet</button>
        <div lcPageToolbar style="display:flex;gap:var(--lc-sys-space-2)">
          <button lcButton type="button" size="small" fillMode="flat" themeColor="neutral">Tous</button>
          <button lcButton type="button" size="small" fillMode="flat" themeColor="neutral">Actifs</button>
          <button lcButton type="button" size="small" fillMode="flat" themeColor="neutral">Archivés</button>
        </div>
        <lc-grid [columns]="{ sm: 1, md: 3 }" gap="4">
          @for (p of projects; track p) {
            <lc-grid-item><lc-card><lc-card-header [title]="'Projet ' + p" /><p>Dernière activité aujourd'hui.</p></lc-card></lc-grid-item>
          }
        </lc-grid>
      </lc-page>`,
  }),
};

/** A way back next to the title (`[lcPageBack]`): the application gives the link and its accessible name. On phones, inside `lc-app-shell`, it replaces the back button of the header. */
export const WithBack: Story = {
  parameters: fixedExample,
  decorators: [moduleMetadata({ imports: [LcIconComponent] })],
  render: () => ({
    template: `
      <lc-page title="Tableau de bord" description="Vue d'ensemble du projet.">
        <a lcPageBack lcButton iconOnly fillMode="flat" themeColor="neutral" href="#projets" aria-label="Retour à Projets"><lc-icon name="chevron-left" /></a>
        <button lcPageActions lcButton type="button">Nouveau projet</button>
        <p>Contenu de la page.</p>
      </lc-page>`,
  }),
};

/** Title only: no description, actions or toolbar. */
export const TitleOnly: Story = {
  parameters: fixedExample,
  render: () => ({ template: `<lc-page title="Paramètres"><p>Contenu de la page.</p></lc-page>` }),
};

const ANIMATION_CODE = `import { Component } from '@angular/core';
import { LcPageComponent } from '@lionelcointot/ui-angular/layout';

@Component({
  selector: 'app-example',
  imports: [LcPageComponent],
  // The title appears letter by letter, then a line is drawn under it.
  template: \`<lc-page title="Projets" />\`,
})
export class ExampleComponent {}

// The same effect on any element: <h1 [lcSplitText]="title()"></h1> (import LcSplitTextDirective from '@lionelcointot/ui-angular').`;

/** The title of `lc-page` enters letter by letter, then a line is drawn under it. "Rejouer" reinserts the page next to it. */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  render: () => ({
    props: { titles: replayable(), line: replayable() },
    // The letters travel 115 % of their own height: a 2rem title on a 1.22 line gives the 44.8 px of the design catalogue.
    template: `
      <lc-story-motion-notice />
      <div style="--lc-sys-font-size-2xl:2rem;--lc-sys-font-line-height-tight:1.22">
        <section data-demo="d01" #d01>
          <button lcButton fillMode="outline" size="small" (click)="titles.replay(d01)">Rejouer</button>
          @for (key of titles.keys(); track key) {
            <lc-page title="Projets" />
          }
        </section>
        <section data-demo="d02" #d02>
          <button lcButton fillMode="outline" size="small" (click)="line.replay(d02)">Rejouer</button>
          @for (key of line.keys(); track key) {
            <lc-page title="Rapports" />
          }
        </section>
      </div>`,
  }),
};
