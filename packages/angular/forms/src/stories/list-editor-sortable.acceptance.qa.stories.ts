import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcListEditorComponent } from '@lionelcointot/ui-angular/forms';

/** Support de `tools/qa/card-stack-sortable-browser.mjs` : `#order` reflète l'ordre publié par l'application à chaque `move` ; `#moves` compte les `move`. */
const meta: Meta = {
  title: 'QA/Forms/List editor sortable acceptance',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [LcListEditorComponent] })],
  render: () => ({
    props: {
      items: [{ id: 'a', label: 'Alpha', active: true }, { id: 'b', label: 'Bravo', active: true }, { id: 'c', label: 'Charlie', active: true }],
      moves: 0,
      move(e: { id: string; index: number }) {
        this['moves']++;
        const next = [...this['items']];
        next.splice(next.findIndex((i) => i.id === e.id), 1).forEach((m) => next.splice(e.index, 0, m));
        this['items'] = next;
      },
    },
    template: `<lc-list-editor ariaLabel="Liste" [items]="items" (move)="move($event)" />
      <output id="order">{{ items.map(i => i.id).join(',') }}</output><output id="moves">{{ moves }}</output>`,
  }),
};
export default meta;
export const Sortable: StoryObj = {};
