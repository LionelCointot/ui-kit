import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcCardComponent, LcCardStackComponent, LcCardStackItemDirective } from '@lionelcointot/ui-angular/layout';

/** Support de `tools/qa/card-stack-first-render-browser.mjs` (CA-19 [J1e]) : une pile à côté de deux `lc-card` non repliables, rien ne doit s'animer au premier rendu. */
const meta: Meta = {
  title: 'QA/Layout/Card stack first render',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcCardComponent, LcCardStackComponent, LcCardStackItemDirective] })],
  render: () => ({
    template: `<div style="display: grid; gap: 16px">
      <lc-card id="before">Carte avant</lc-card>
      <lc-card-stack id="stack" [rows]="3" ariaLabel="Tuiles">
        @for (i of [1, 2, 3, 4, 5]; track i) { <a lcCardStackItem [href]="'#c' + i">Carte {{ i }}</a> }
      </lc-card-stack>
      <lc-card id="after">Carte après</lc-card>
    </div>`,
  }),
};
export default meta;
export const Page: StoryObj = {};
