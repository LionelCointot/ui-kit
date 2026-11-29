import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcCardStackComponent, LcCardStackItemDirective } from '@lionelcointot/ui-angular/layout';

/** Support de `tools/qa/card-stack-sortable-browser.mjs` : 5 liens dans `#stack` (3 rangées), sous 2000 px de page pour que la page puisse défiler. */
const meta: Meta = {
  title: 'QA/Layout/Card stack acceptance',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcCardStackComponent, LcCardStackItemDirective] })],
  render: () => ({
    template: `<lc-card-stack id="stack" [rows]="3" ariaLabel="Tuiles">
      @for (i of [1, 2, 3, 4, 5]; track i) { <a lcCardStackItem [href]="'#c' + i">Carte {{ i }}</a> }
    </lc-card-stack><div style="height: 2000px"></div>`,
  }),
};
export default meta;
export const Stack: StoryObj = {};
