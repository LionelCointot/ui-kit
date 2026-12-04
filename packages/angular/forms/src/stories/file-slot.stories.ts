import { Component, computed, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcFileSlotComponent, LcFileUploadComponent, type LcFileRefusal, type LcFileSlotFile, type LcFileUploadItem } from '@lionelcointot/ui-angular/forms';
import { LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

interface DemoSlot {
  readonly id: string;
  readonly label: string;
  readonly maxFiles: number;
  readonly files: readonly LcFileSlotFile[];
  readonly message: string | null;
}

const file = (name: string, size: number, detail: string): LcFileSlotFile => ({ name, size, detail });

const SINGLE: readonly DemoSlot[] = [
  { id: 'proof', label: 'Justificatif de domicile', maxFiles: 1, files: [file('justificatif-domicile.pdf', 240_000, '12/11/2026')], message: null },
  { id: 'identity', label: 'Pièce d\'identité', maxFiles: 1, files: [], message: null },
  { id: 'contract', label: 'Contrat signé', maxFiles: 1, files: [], message: 'Fichier refusé : scan.docx n\'est pas un PDF.' },
  { id: 'statement', label: 'Relevé de compte', maxFiles: 1, files: [file('releve-novembre.pdf', 320_000, '30/11/2026')], message: null },
  { id: 'proxy', label: 'Procuration', maxFiles: 1, files: [file('procuration.pdf', 180_000, '02/12/2026')], message: 'Un seul fichier par emplacement : le premier est pris.' },
  { id: 'insurance', label: 'Attestation d\'assurance', maxFiles: 1, files: [], message: null },
];

const SEVERAL: readonly DemoSlot[] = [
  SINGLE[0],
  SINGLE[1],
  { id: 'photos1', label: 'Photos, première série', maxFiles: 3, files: [], message: null },
  { id: 'photos2', label: 'Photos, deuxième série', maxFiles: 3, files: [file('vue-1.jpg', 1_800_000, '02/12/2026'), file('vue-2.jpg', 2_100_000, '02/12/2026')], message: null },
  { id: 'photos3', label: 'Photos, troisième série', maxFiles: 3, files: [file('detail-1.jpg', 900_000, '01/12/2026'), file('detail-2.jpg', 1_200_000, '01/12/2026'), file('detail-3.jpg', 1_400_000, '01/12/2026')], message: null },
  { id: 'readings', label: 'Relevés de compteur', maxFiles: 3, files: [file('releve-nov.pdf', 320_000, '30/11/2026'), file('releve-dec.pdf', 310_000, '03/12/2026')], message: 'Fichier refusé : scan-releve.docx n\'est pas un PDF, JPG ou PNG.' },
];

/**
 * Liste d'emplacements tenue par l'application : elle garde les fichiers, écrit la raison d'un refus et, pour un emplacement à plusieurs fichiers,
 * ouvre son propre panneau (`lc-sheet` avec `lc-file-upload`) quand la ligne émet `manage`. Aucun envoi : les fichiers sont seulement listés.
 */
@Component({
  selector: 'lc-file-slot-demo',
  imports: [LcFileSlotComponent, LcFileUploadComponent, LcSheetComponent],
  template: `
    <ul style="display:grid;gap:var(--lc-sys-border-width-thin);list-style:none;margin:0;padding:0;overflow:hidden;border:var(--lc-sys-border-width-thin) solid var(--lc-sys-color-border);border-radius:var(--lc-sys-radius-lg);background:var(--lc-sys-color-border)">
      @for (slot of slots(); track slot.id) {
        <li style="background:var(--lc-sys-color-background)">
          <lc-file-slot [label]="slot.label" accept=".pdf,.jpg,.png" [files]="slot.files" [maxFiles]="slot.maxFiles" [rejectionMessage]="slot.message"
            (filesAdded)="add(slot.id, $event)" (rejected)="reject(slot.id, $event)" (remove)="remove(slot.id, $event.name)" (manage)="current.set(slot.id)" />
        </li>
      }
    </ul>
    <lc-sheet [open]="current() !== null" (openChange)="current.set(null)" [title]="panel()?.label ?? ''">
      @if (panel(); as slot) {
        <lc-file-upload [ariaLabel]="slot.label" accept=".pdf,.jpg,.png" multiple [maxFiles]="slot.maxFiles" [items]="items()"
          (filesAdded)="add(slot.id, $event)" (rejected)="reject(slot.id, $event)" (remove)="remove(slot.id, $event)" />
      }
    </lc-sheet>
  `,
})
export class FileSlotDemoComponent {
  readonly several = input(false);
  protected readonly state = signal<readonly DemoSlot[] | null>(null);
  protected readonly slots = computed(() => this.state() ?? (this.several() ? SEVERAL : SINGLE));
  protected readonly current = signal<string | null>(null);
  protected readonly panel = computed(() => this.slots().find((slot) => slot.id === this.current()) ?? null);
  protected readonly items = computed<readonly LcFileUploadItem[]>(() =>
    (this.panel()?.files ?? []).map((f) => ({ id: f.name, name: f.name, size: f.size, status: 'done' })));

  protected add(id: string, added: File[]): void {
    const day = new Date().toLocaleDateString('fr-FR');
    const files = added.map((f) => file(f.name, f.size, day));
    this.patch(id, (slot) => ({ files: slot.maxFiles === 1 ? files.slice(0, 1) : [...slot.files, ...files], message: null }));
  }

  protected reject(id: string, refusals: LcFileRefusal[]): void {
    const text = refusals.map(({ file: f, reason }) => (reason === 'type' ? `${f.name} n'est pas un PDF, JPG ou PNG.` : `${f.name} dépasse le nombre de fichiers permis.`)).join(' ');
    this.patch(id, () => ({ message: `Fichier refusé : ${text}` }));
  }

  protected remove(id: string, name: string): void {
    this.patch(id, (slot) => ({ files: slot.files.filter((f) => f.name !== name) }));
  }

  private patch(id: string, change: (slot: DemoSlot) => Partial<DemoSlot>): void {
    this.state.set(this.slots().map((slot) => (slot.id === id ? { ...slot, ...change(slot) } : slot)));
  }
}

// Code affiché de « List » et « Several files » : version simplifiée de `lc-file-slot-demo` ci-dessus (deux emplacements, un seul
// message de refus). Écrit à la main : à tenir à jour quand la démonstration change, aucun test ne les compare.
const FILE_SLOT_CODE = `import { Component, computed, signal } from '@angular/core';
import { LcFileSlotComponent, LcFileUploadComponent, type LcFileRefusal, type LcFileSlotFile, type LcFileUploadItem } from '@lionelcointot/ui-angular/forms';
import { LcSheetComponent } from '@lionelcointot/ui-angular/overlay';

interface Slot {
  readonly id: string;
  readonly label: string;
  readonly maxFiles: number;
  readonly files: readonly LcFileSlotFile[];
  readonly message: string | null;
}

@Component({
  selector: 'app-file-slots',
  imports: [LcFileSlotComponent, LcFileUploadComponent, LcSheetComponent],
  template: \`
    @for (slot of slots(); track slot.id) {
      <lc-file-slot [label]="slot.label" accept=".pdf,.jpg,.png" [files]="slot.files" [maxFiles]="slot.maxFiles" [rejectionMessage]="slot.message"
        (filesAdded)="add(slot.id, $event)" (rejected)="reject(slot.id, $event)" (remove)="remove(slot.id, $event.name)" (manage)="current.set(slot.id)" />
    }
    <lc-sheet [open]="current() !== null" (openChange)="current.set(null)" [title]="panel()?.label ?? ''">
      @if (panel(); as slot) {
        <lc-file-upload [ariaLabel]="slot.label" accept=".pdf,.jpg,.png" multiple [maxFiles]="slot.maxFiles" [items]="items()"
          (filesAdded)="add(slot.id, $event)" (rejected)="reject(slot.id, $event)" (remove)="remove(slot.id, $event)" />
      }
    </lc-sheet>\`,
})
export class FileSlotsComponent {
  protected readonly slots = signal<readonly Slot[]>([
    { id: 'identity', label: 'Pièce d\\'identité', maxFiles: 1, files: [], message: null },
    { id: 'photos', label: 'Photos', maxFiles: 3, files: [], message: null },
  ]);
  protected readonly current = signal<string | null>(null);
  protected readonly panel = computed(() => this.slots().find((slot) => slot.id === this.current()) ?? null);
  protected readonly items = computed<readonly LcFileUploadItem[]>(() =>
    (this.panel()?.files ?? []).map((f) => ({ id: f.name, name: f.name, size: f.size, status: 'done' })));

  protected add(id: string, added: File[]): void {
    const day = new Date().toLocaleDateString('fr-FR');
    const files = added.map((f) => ({ name: f.name, size: f.size, detail: day }));
    this.patch(id, (slot) => ({ files: slot.maxFiles === 1 ? files.slice(0, 1) : [...slot.files, ...files], message: null }));
  }

  protected reject(id: string, refusals: LcFileRefusal[]): void {
    this.patch(id, () => ({ message: 'Fichier refusé : ' + refusals.map(({ file }) => file.name).join(', ') }));
  }

  protected remove(id: string, name: string): void {
    this.patch(id, (slot) => ({ files: slot.files.filter((f) => f.name !== name) }));
  }

  private patch(id: string, change: (slot: Slot) => Partial<Slot>): void {
    this.slots.update((slots) => slots.map((slot) => (slot.id === id ? { ...slot, ...change(slot) } : slot)));
  }
}`;

/**
 * One line per expected file (`lc-file-slot`): a status (missing or provided), the slot name, the file and its actions.
 * It accepts a file picked with the button or dropped on the line, filters it (`accept`, room left) and emits it; it uploads nothing.
 * The application keeps `files`, writes the reason of a refusal (`rejectionMessage`) and owns the list, its title and its rules.
 * With `maxFiles` above 1 the line sums the files up and "Manage" emits `manage`: the application opens its own panel.
 *
 * Import: `import { LcFileSlotComponent } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta<LcFileSlotComponent> = {
  title: 'Forms/File slot',
  component: LcFileSlotComponent,
  decorators: [moduleMetadata({ imports: [LcFileSlotComponent, FileSlotDemoComponent] })],
  args: { label: 'Pièce d\'identité', maxFiles: 1, accept: '.pdf', rejectionMessage: null, disabled: false, iconOnly: true },
  argTypes: {
    maxFiles: { control: 'number' },
    rejectionMessage: { control: 'text' },
    files: { control: false },
    filesAdded: { action: 'filesAdded' },
    rejected: { action: 'rejected' },
    remove: { action: 'remove' },
    manage: { action: 'manage' },
  },
};
export default meta;
type Story = StoryObj<LcFileSlotComponent>;

const provided: readonly LcFileSlotFile[] = [{ name: 'carte-identite.pdf', size: 2_048, detail: 'déposé le 2 décembre' }];

/** Every input is bound: change them in the Controls panel (the file stays fixed; see `List` for a line that keeps its files). */
export const Playground: Story = {
  render: (args) => ({
    props: { ...args, files: provided },
    template: `<lc-file-slot [label]="label" [files]="files" [maxFiles]="maxFiles" [accept]="accept" [rejectionMessage]="rejectionMessage"
      [disabled]="disabled" [iconOnly]="iconOnly" (filesAdded)="filesAdded($event)" (rejected)="rejected($event)" (remove)="remove($event)" (manage)="manage()" />`,
  }),
};

/** Six slots in a list written by the application: it keeps the files, writes the refusals and draws the frame and the lines between rows. */
export const List: Story = {
  parameters: { ...fixedExample, docs: { source: { code: FILE_SLOT_CODE } } },
  render: () => ({ template: `<lc-file-slot-demo />` }),
};

/** The five situations of a single-file slot: empty, provided, empty with a refusal, provided with a refusal, disabled. */
export const Situations: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { provided },
    template: `
      <div style="display:flex;flex-direction:column;gap:var(--lc-sys-space-2)">
        <lc-file-slot label="Pièce d'identité" accept=".pdf" />
        <lc-file-slot label="Pièce d'identité" accept=".pdf" [files]="provided" />
        <lc-file-slot label="Justificatif de domicile" accept=".pdf" rejectionMessage="Fichier trop lourd, 5 Mo au maximum." />
        <lc-file-slot label="Justificatif de domicile" accept=".pdf" [files]="provided" rejectionMessage="Remplacement refusé : le fichier n'est pas un PDF." />
        <lc-file-slot label="Attestation d'assurance" accept=".pdf" [disabled]="true" />
      </div>`,
  }),
};

/** Slots that wait for up to three files: "Manage" opens a panel the application owns (`lc-sheet` holding an `lc-file-upload`). */
export const SeveralFiles: Story = {
  parameters: { ...fixedExample, docs: { source: { code: FILE_SLOT_CODE } } },
  render: () => ({ template: `<lc-file-slot-demo [several]="true" />` }),
};
