import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcFileSlotComponent, type LcFileSlotFile } from '../file-slot/file-slot.component';

// Harnais de la spec 2026-12-depot-de-fichier-en-ligne (T0), piloté par `node tools/qa/file-slot-browser.mjs`, sans `play`.
// Écrit avant le code : en attente de ../file-slot/file-slot.component (LcFileSlotComponent), la construction de Storybook échoue sur cet import.
// Fenêtre : window.__slot = { patch(partiel), reset() } ; window.__qa.events = [{ type, slot, detail }] (filesAdded, rejected, remove, manage).
// Le harnais fixe la largeur de CHAQUE hôte `lc-file-slot` (state.width, en px) : la requête de conteneur se mesure sur l'hôte.

interface SlotState {
  label: string;
  files: LcFileSlotFile[];
  maxFiles: number;
  accept: string;
  rejectionMessage: string | null;
  disabled: boolean;
}
interface QaState { width: number; iconOnly: boolean; slots: SlotState[] }

const slot = (p: Partial<SlotState> = {}): SlotState => ({ label: 'Pièce d\'identité', files: [], maxFiles: 1, accept: '.pdf', rejectionMessage: null, disabled: false, ...p });
/** Deux lignes voisines : une fournie (avec detail), une vide avec un refus. */
const defaults = (): QaState => ({
  width: 1280,
  iconOnly: true,
  slots: [slot({ files: [{ name: 'cni.pdf', size: 2048, detail: 'déposé le 2 décembre' }] }), slot({ label: 'Justificatif de domicile', rejectionMessage: 'Fichier trop lourd, 5 Mo au maximum.' })],
});

declare global {
  interface Window {
    __slot: { patch: (p: Partial<QaState>) => void; reset: () => void };
    __qa: { events: { type: string; slot: number; detail: unknown }[] };
  }
}

@Component({
  selector: 'lc-file-slot-qa',
  imports: [LcFileSlotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @for (s of state().slots; track $index; let i = $index) {
      <lc-file-slot [style.width.px]="state().width" [label]="s.label" [files]="s.files" [maxFiles]="s.maxFiles" [accept]="s.accept"
        [rejectionMessage]="s.rejectionMessage" [disabled]="s.disabled" [iconOnly]="state().iconOnly"
        (filesAdded)="log('filesAdded', i, $event)" (rejected)="log('rejected', i, $event)" (remove)="log('remove', i, $event)" (manage)="log('manage', i, null)" />
    }
  `,
})
class FileSlotQaComponent {
  protected readonly state = signal<QaState>(defaults());

  constructor() {
    window.__qa = { events: [] };
    window.__slot = { patch: (p) => this.state.update((v) => ({ ...v, ...p })), reset: () => { this.state.set(defaults()); window.__qa.events.length = 0; } };
  }

  protected log(type: string, index: number, detail: unknown): void {
    const plain = JSON.parse(JSON.stringify(detail ?? null, (_k, v) => (v instanceof File ? { name: v.name, size: v.size } : v)));
    window.__qa.events.push({ type, slot: index, detail: plain });
  }
}

const meta: Meta = {
  title: 'QA/Forms/File slot',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' }, // pas de marge de la page : la largeur de l'hôte est celle de la fenêtre
  decorators: [moduleMetadata({ imports: [FileSlotQaComponent] })],
};
export default meta;
type Story = StoryObj;

export const Acceptance: Story = { render: () => ({ template: `<lc-file-slot-qa />` }) };
