import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcKpiCardComponent, LcKpiCardLinkDirective, type LcKpiDelta } from '@lionelcointot/ui-angular/data';

// Fixtures de docs/specs/2026-12-duree-des-toasts-et-retour-de-page.md, CA-6 ; pilotées par tools/qa/kpi-horizontal-browser.mjs, sans `play`.

const DELTA: LcKpiDelta = { value: 4.2, format: 'percent', trend: 'up', sentiment: 'positive' };
const LINK = '<a lcKpiCardLink href="#ouvert"></a>';
const CASES = [
  ['centred-plain', '[value]="3"', ''],
  ['centred-linked', '[value]="3"', LINK],
  ['centred-skeleton', '[value]="undefined"', ''],
  ['centred-skeleton-linked', '[value]="undefined"', LINK],
  ['footer-hint', '[value]="3" hint="Depuis minuit"', ''],
  ['footer-delta', '[value]="3" [delta]="delta"', LINK],
];

const meta: Meta = {
  title: 'QA/Data/KPI card : horizontale',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcKpiCardComponent, LcKpiCardLinkDirective] })],
};
export default meta;
type Story = StoryObj;

export const Horizontal: Story = {
  render: () => ({
    props: { delta: DELTA },
    template: `<div style="display:grid;gap:var(--lc-sys-space-4);max-width:28rem">
      ${CASES.map(([id, inputs, link]) => `<lc-kpi-card id="${id}" layout="horizontal" label="À traiter" format="integer" ${inputs}>${link}</lc-kpi-card>`).join('')}
      <lc-kpi-card id="vertical" label="À traiter" [value]="3" format="integer" /></div>`,
  }),
};
