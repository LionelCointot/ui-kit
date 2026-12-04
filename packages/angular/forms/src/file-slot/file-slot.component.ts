import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { LC_LABELS, LcButtonComponent, LcFormatService, LcIconComponent } from '@lionelcointot/ui-angular';
import { announcedName, cleanFileName, fileSizeText } from '../shared/file-display';
import { dragHasFiles, dragLeftZone, droppedFiles, filterFiles, type LcFileRefusal } from '../shared/file-filter';

/** Un fichier fourni, décrit par l'application : le composant n'en lit ni n'en garde aucun. */
export interface LcFileSlotFile {
  readonly name: string;
  /** Taille en octets. */
  readonly size: number;
  /** Texte libre de l'application affiché après le poids (par exemple une date). */
  readonly detail?: string;
}

/**
 * Un emplacement de fichier sur une ligne : état (manquant ou fourni), nom de l'emplacement, fichier, actions.
 * Il accepte un fichier choisi au bouton ou déposé par glisser sur la ligne, le filtre (`accept`, place restante)
 * et l'émet par `filesAdded` ; il **n'envoie rien** et n'est pas un contrôle de formulaire : l'application tient les fichiers
 * (`files`) et écrit la raison d'un refus (`rejectionMessage`). Avec `maxFiles` > 1, la ligne résume les fichiers
 * et « Gérer » émet `manage` : l'application ouvre son propre panneau. La liste, son titre et ses traits sont à l'application.
 *
 * @example
 * <lc-file-slot label="Pièce d'identité" accept=".pdf" [files]="files()" [rejectionMessage]="problem()"
 *   (filesAdded)="add($event)" (rejected)="explain($event)" (remove)="remove()" />
 */
@Component({
  selector: 'lc-file-slot',
  imports: [LcButtonComponent, LcIconComponent],
  template: `
    <div class="lc-file-slot__row"
      (dragenter)="onDrag($event)" (dragover)="onDrag($event)" (dragleave)="onDragLeave($event)" (drop)="onDrop($event)">
      <span class="lc-file-slot__status" [class.lc-file-slot__status--provided]="provided()">
        <lc-icon [name]="provided() ? 'circle-check' : 'circle-minus'" />{{ provided() ? labels.fileSlotProvided : labels.fileSlotMissing }}
      </span>
      <span class="lc-file-slot__label">{{ label() }}</span>
      <span class="lc-file-slot__file" [class.lc-file-slot__file--names]="managing() && !dragging()">
        @if (dragging()) {
          <span class="lc-file-slot__drop" aria-hidden="true"><lc-icon name="upload" />{{ invite() }}</span>
        } @else if (!provided()) {
          <span class="lc-file-slot__empty">{{ multi() ? labels.fileSlotUpTo(maxFiles()) : labels.fileSlotEmpty }}</span>
        } @else if (multi()) {
          <lc-icon name="file-text" />
          <span class="lc-file-slot__names">{{ names() }}</span>
          <span class="lc-file-slot__count">{{ countText() }}</span>
        } @else {
          <lc-icon name="file-text" />
          <span class="lc-file-slot__name">{{ first().cleanName }}</span>
          <span class="lc-file-slot__part"><span class="lc-file-slot__sep" aria-hidden="true">·</span>{{ first().sizeText }}</span>
          @if (first().detail) {
            <span class="lc-file-slot__part"><span class="lc-file-slot__sep" aria-hidden="true">·</span><span class="lc-file-slot__detail">{{ first().detail }}</span></span>
          }
        }
      </span>
      <div class="lc-file-slot__actions">
        <button #choose lcButton type="button" themeColor="primary" class="lc-file-slot__choose"
          [fillMode]="choice().fill" [class.lc-file-slot__choose--icon-only]="iconOnly() && !managing()" [class.lc-file-slot__choose--manage]="managing()"
          [disabled]="disabled()" [attr.aria-label]="choice().name" [attr.title]="choice().word" (click)="onChoose()">
          <lc-icon [name]="choice().icon" /><span class="lc-file-slot__word">{{ choice().word }}</span>
        </button>
        @if (provided() && !multi()) {
          <button lcButton type="button" iconOnly fillMode="flat" themeColor="error"
            [disabled]="disabled()" [attr.aria-label]="labels.fileUploadRemove(label())" [attr.title]="labels.fileUploadRemoveShort" (click)="onRemove()">
            <lc-icon name="trash-2" />
          </button>
        }
      </div>
      @if (rejectionMessage()) {
        @for (attempt of attemptKeys(); track attempt) {
          <p class="lc-file-slot__message" role="alert"><lc-icon name="triangle-alert" /><span>{{ rejectionMessage() }}</span></p>
        }
      }
    </div>
    <input #native type="file" hidden tabindex="-1" aria-hidden="true"
      [attr.accept]="accept() || null" [multiple]="multi()" (change)="onNativeChange($event)" />
    <div class="lc-visually-hidden lc-file-slot__live" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
  styleUrl: './file-slot.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lc-file-slot',
    role: 'group',
    '[attr.aria-label]': 'label()',
    '[class.lc-file-slot--dragging]': 'dragging()',
  },
})
export class LcFileSlotComponent {
  protected readonly labels = inject(LC_LABELS);
  private readonly format = inject(LcFormatService);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Nom de l'emplacement : affiché, nom accessible du groupe, repris dans le nom accessible des boutons. */
  readonly label = input.required<string>();
  /** Fichiers fournis, tenus à jour par l'application : au plus `maxFiles` éléments. */
  readonly files = input<readonly LcFileSlotFile[]>([]);
  /** Nombre de fichiers que l'emplacement attend, au moins 1. Au-delà de 1, la ligne résume les fichiers et « Gérer » émet `manage`. */
  readonly maxFiles = input(1, { transform: (value: number) => Math.max(1, Math.floor(value) || 1) });
  /** Types acceptés, au format de l'attribut natif. Vide : tous. */
  readonly accept = input('');
  /** Raison du dernier refus, écrite par l'application ; elle la pose ou l'efface dans le gestionnaire de `filesAdded` et `rejected`. */
  readonly rejectionMessage = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Vrai : à partir de 768 px de largeur du composant, le mot de « Déposer », « Remplacer » et « Ajouter » est masqué (il reste dans le nom accessible et le `title`). */
  readonly iconOnly = input(true, { transform: booleanAttribute });

  /** Fichiers choisis ou déposés qui passent le filtre (type et place restante). */
  readonly filesAdded = output<File[]>();
  /** Fichiers écartés avec la raison, pour que l'application l'écrive à sa façon. */
  readonly rejected = output<LcFileRefusal[]>();
  /** Clic sur « Retirer » (un seul fichier) : le fichier à retirer. */
  readonly remove = output<LcFileSlotFile>();
  /** Clic sur « Gérer » (plusieurs fichiers) : l'application ouvre son panneau. */
  readonly manage = output<void>();

  protected readonly dragging = signal(false);
  /** Chaque choix ou dépôt change la clé de l'alerte : un refus identique au précédent est un nœud neuf, annoncé de nouveau. */
  private readonly attempts = signal(0);
  protected readonly attemptKeys = computed(() => [this.attempts()]);

  private readonly nativeInput = viewChild.required<ElementRef<HTMLInputElement>>('native');
  private readonly chooseButton = viewChild.required('choose', { read: ElementRef<HTMLButtonElement> });
  private removing = false;

  protected readonly multi = computed(() => this.maxFiles() > 1);
  protected readonly provided = computed(() => this.files().length > 0);
  protected readonly managing = computed(() => this.multi() && this.provided());
  private readonly full = computed(() => this.multi() && this.files().length >= this.maxFiles());

  protected readonly first = computed(() => {
    const file = this.files()[0];
    const detail = file.detail?.trim();
    return { cleanName: cleanFileName(file.name), sizeText: fileSizeText(file.size, this.labels.fileSizeUnits, (v) => this.format.number(v)), detail };
  });
  protected readonly names = computed(() => this.files().map((file) => cleanFileName(file.name)).join(', '));
  protected readonly countText = computed(() => {
    const count = this.files().length;
    return count >= this.maxFiles() ? this.labels.fileSlotCountFull(count, this.maxFiles()) : this.labels.fileSlotCount(count, this.maxFiles());
  });

  /** Le bouton de choix est toujours le même élément : le focus y reste quand son rôle change. */
  protected readonly choice = computed(() => {
    const l = this.labels;
    const label = this.label();
    if (this.managing()) return { icon: 'folder-open', word: l.fileSlotManage, name: l.fileSlotManageFor(label), fill: 'outline' as const };
    if (this.multi()) return { icon: 'upload', word: l.fileSlotAdd, name: l.fileSlotAddFor(label), fill: 'outline' as const };
    if (this.provided()) return { icon: 'upload', word: l.fileSlotReplace, name: l.fileSlotReplaceFor(label), fill: 'flat' as const };
    return { icon: 'upload', word: l.fileSlotChoose, name: l.fileSlotChooseFor(label), fill: 'outline' as const };
  });

  protected readonly invite = computed(() => {
    const l = this.labels;
    if (!this.multi()) return this.provided() ? l.fileSlotDropReplace : l.fileSlotDropOne;
    return this.provided() ? l.fileSlotDropAdd(this.maxFiles() - this.files().length) : l.fileSlotDropMany;
  });

  /** Annonce polie : fichier fourni (nom nouveau) ou retiré. Le refus s'annonce par son `role="alert"`. */
  protected readonly announcement = linkedSignal<readonly LcFileSlotFile[], string>({
    source: this.files,
    computation: (files, previous) => {
      if (!previous) return '';
      const before = new Set(previous.source.map((file) => file.name));
      const now = new Set(files.map((file) => file.name));
      const added = files.filter((file) => !before.has(file.name));
      const removed = previous.source.filter((file) => !now.has(file.name));
      const messages = added.length > 0
        ? added.map((file) => this.labels.fileUploadAnnounceDone(announcedName(file.name)))
        : removed.map((file) => this.labels.fileUploadAnnounceRemoved(announcedName(file.name)));
      return messages.length > 0 ? messages.join('. ') : previous.value;
    },
  });

  constructor() {
    // Après « Retirer », le bouton disparaît avec le fichier : le focus passe au bouton de choix (sinon il tomberait sur <body>).
    afterRenderEffect(() => {
      const provided = this.provided(); // relu à chaque changement de `files` : une demande de retrait ignorée par l'application ne dure pas
      if (!this.removing) return;
      this.removing = false;
      if (provided) return;
      const active = this.document.activeElement;
      if (!active || active === this.document.body || this.host.contains(active)) this.chooseButton().nativeElement.focus();
    });
  }

  focus(options?: FocusOptions): void {
    this.chooseButton().nativeElement.focus(options);
  }

  protected onChoose(): void {
    if (this.managing()) this.manage.emit();
    else this.nativeInput().nativeElement.click();
  }

  protected onRemove(): void {
    this.removing = true;
    this.remove.emit(this.files()[0]);
  }

  protected onNativeChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // permet de rechoisir le même fichier
    this.receive(files);
  }

  protected onDrag(event: DragEvent): void {
    if (!dragHasFiles(event)) return;
    event.preventDefault(); // sans cela, le navigateur ouvrirait le fichier déposé
    const blocked = this.disabled() || this.full();
    event.dataTransfer.dropEffect = blocked ? 'none' : 'copy';
    this.dragging.set(!blocked);
  }

  protected onDragLeave(event: DragEvent): void {
    if (dragLeftZone(event)) this.dragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    if (!dragHasFiles(event)) return;
    event.preventDefault();
    this.dragging.set(false);
    this.receive(droppedFiles(event.dataTransfer));
  }

  /** Trie les fichiers reçus : type d'abord, puis place restante (un seul fichier à `maxFiles` 1, où il remplace l'actuel). */
  private receive(list: File[]): void {
    if (list.length === 0 || this.disabled()) return;
    const max = this.maxFiles();
    const room = max === 1 ? 1 : Math.max(0, max - this.files().length);
    const { accepted, refused } = filterFiles(list, { accept: this.accept(), room, multiple: max > 1 });
    this.attempts.update((n) => n + 1);
    if (accepted.length > 0) this.filesAdded.emit(accepted);
    if (refused.length > 0) this.rejected.emit(refused);
  }
}
