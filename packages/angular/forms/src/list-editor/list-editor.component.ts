import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  isDevMode,
  linkedSignal,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { LC_LABELS, LcButtonComponent, LcFlipDirective, LC_ICONS, LcIconComponent, joinIds, lcUniqueId, resolveIcon } from '@lionelcointot/ui-angular';
import { LC_FORM_FIELD, LC_FORM_FIELD_CONTROL, LcFormFieldControl } from '../form-field/form-field-control';
import { LcSwitchComponent } from '../switch/switch.component';

/** Un élément de la liste, fourni et tenu à jour par l'application. */
export interface LcListEditorItem {
  readonly id: string;
  readonly label: string;
  readonly active: boolean;
  /** Protégé : ni renommable ni désactivable (il compte comme actif), mais réordonnable. */
  readonly locked?: boolean;
  /** Raison de la protection, affichée sous le libellé (texte de l'application). */
  readonly lockedReason?: string;
  /** Texte du badge d'un élément protégé (défaut : libellé `listEditorLocked`). */
  readonly lockedLabel?: string;
  /** Nom d'icône du registre, affiché en tête de ligne avec `withIcons` (aucune icône si absent ou inconnu du registre). */
  readonly icon?: string;
  /** Texte secondaire facultatif sous le libellé. */
  readonly detail?: string;
  /** Ligne réservée à la fin de liste (par exemple « Autre ») : sans poignée, elle reste dernière et aucune ligne ne la franchit. À placer en fin de liste, sinon comportement indéfini. */
  readonly pinned?: boolean;
  /** Une opération sur cette ligne est en cours : ses commandes sont inertes. */
  readonly busy?: boolean;
  /** Erreur de cette ligne (par exemple venue du serveur), affichée sous elle. */
  readonly error?: string;
  /** Avec `removable` : raison du refus du retrait, affichée sous le libellé ; la corbeille de la ligne est alors inerte. */
  readonly removeRefusedReason?: string;
}

export interface LcListEditorMove {
  readonly id: string;
  /** Nouvelle position dans `items` tel que fourni (ligne épinglée comprise). */
  readonly index: number;
}
export interface LcListEditorRename {
  readonly id: string;
  readonly label: string;
}
export interface LcListEditorRemove {
  readonly id: string;
}
export interface LcListEditorIconRequest {
  readonly id: string;
}
export interface LcListEditorToggle {
  readonly id: string;
  readonly active: boolean;
}

/**
 * Appui long au toucher avant que la tuile se déplace (ms) : plus court, le doigt qui fait défiler la page déplacerait la ligne ;
 * plus long, le geste semble ne rien faire. Seuil de geste, pas un mouvement (ADR 0011 décision 6) ; réglable par `touchDragDelay`.
 */
export const LC_LIST_EDITOR_TOUCH_DRAG_DELAY = 300;

type Command = 'handle' | 'rename' | 'toggle' | 'remove';

/** Ce qui est attendu de l'application après une action de l'utilisateur : sert au focus et à l'annonce. */
type Pending =
  | { readonly kind: 'toggle'; readonly id: string; readonly active: boolean }
  | { readonly kind: 'add'; readonly count: number }
  /** `focusOrder` : lignes qui ont une corbeille, suivantes puis précédentes, de la plus proche à la plus lointaine. */
  | { readonly kind: 'remove'; readonly id: string; readonly focusOrder: readonly string[] };

interface RowView {
  readonly item: LcListEditorItem;
  readonly index: number;
  readonly locked: boolean;
  readonly pinned: boolean;
  readonly blocked: boolean;
  /** Le glisser est inerte : commandes bloquées, ou ligne épinglée. */
  readonly dragDisabled: boolean;
  /** L'interrupteur est inerte parce que la désactivation violerait `minActive`. */
  readonly keepActive: boolean;
  readonly reasonId: string;
  readonly dragLabel: string;
  readonly renameLabel: string;
  readonly renameFieldLabel: string;
  /** Icône à afficher : `withIcons`, et nom connu du registre. */
  readonly iconName: string | null;
  readonly changeIconLabel: string;
  readonly toggleLabel: string;
  readonly removeLabel: string;
  /** Raison du refus du retrait (`removeRefusedReason`), ou `null`. */
  readonly removeReason: string | null;
  readonly removeReasonId: string;
}

const sameText = (existing: string, candidate: string) => existing.trim().toLocaleLowerCase() === candidate.trim().toLocaleLowerCase();

function sameList(a: readonly LcListEditorItem[], b: readonly LcListEditorItem[]): boolean {
  return a.length === b.length && a.every((item, index) => item.id === b[index].id && item.label === b[index].label && item.active === b[index].active);
}

/** Dernière place où une ligne mobile peut aller : juste avant les lignes épinglées de fin de liste. */
function lastMovableIndex(items: readonly { readonly pinned?: boolean }[]): number {
  const firstPinned = items.findIndex((item) => item.pinned);
  return (firstPinned < 0 ? items.length : firstPinned) - 1;
}

/**
 * Liste ordonnée modifiable : ajout, renommage en place, activation, réordonnancement et, avec `removable`, retrait.
 * L'application garde la vérité : le composant émet des demandes (`add`, `rename`, `move`, `toggle`, `remove`) et affiche `items`.
 * Retrait : une corbeille par ligne non protégée ; `remove` (`{ id }`) ne retire rien, l'application republie `items` sans l'élément
 * (le focus passe alors à la ligne voisine) ou refuse en ne changeant rien ; `removeRefusedReason` rend la corbeille d'une ligne inerte.
 * Réordonnancement : glisser la tuile entière de la ligne (CDK ; au doigt, après un appui de `touchDragDelay` ms, sinon la page défile)
 * ou sa poignée, ou au clavier Espace sur la poignée pour saisir, flèches haut et bas
 * pour déplacer, Espace pour poser, Échap pour annuler ; Alt + flèche depuis n'importe quel contrôle de la ligne la déplace
 * d'un cran et la pose. `move` (`{ id, index }`, index dans `items`) n'est émis qu'à la pose ; l'ordre affiché suit tout de suite,
 * jusqu'au prochain `items` : si l'application refuse un `move`, elle republie une **copie** de `items` (`[...items]`) ; la même
 * référence ne réinitialise pas l'ordre affiché. Une ligne `pinned` (fin de liste) n'a pas
 * de poignée et personne ne la franchit. Le focus suit la commande et chaque étape est annoncée.
 * Les erreurs détectées (vide, trop long, doublon) s'affichent sans émettre ; celles de l'application arrivent par
 * `LcListEditorItem.error` (ligne) et `addError` (champ d'ajout).
 *
 * @example
 * <lc-form-field label="Catégories">
 *   <lc-list-editor [items]="items()" [minActive]="1" [maxLength]="60" addLabel="Nouvelle catégorie"
 *     (add)="onAdd($event)" (rename)="onRename($event)" (move)="onMove($event)" (toggle)="onToggle($event)" />
 * </lc-form-field>
 */
@Component({
  selector: 'lc-list-editor',
  imports: [CdkDrag, CdkDragHandle, CdkDropList, LcButtonComponent, LcFlipDirective, LcIconComponent, LcSwitchComponent],
  template: `
    @if (rows().length > 0) {
      <ul class="lc-list-editor__list" cdkDropList [cdkDropListSortPredicate]="allowSlot" (cdkDropListDropped)="onDrop($event)"
        [lcFlip]="dragging() ? noFlip : order()" [attr.aria-label]="listLabel() || labels.listEditorList">
        @for (row of rows(); track row.item.id) {
          <li #rowItem class="lc-list-editor__row" [class.lc-list-editor__row--inactive]="!row.item.active && !row.locked"
            [attr.data-id]="row.item.id" (keydown)="onRowKeydown($event, row)"
            cdkDrag cdkDragLockAxis="y" [cdkDragDisabled]="row.dragDisabled" [cdkDragStartDelay]="dragStartDelay()"
            (cdkDragStarted)="dragging.set(true)" (cdkDragEnded)="onDragEnded()">
            @if (!row.dragDisabled) {
              <div class="lc-list-editor__grab" cdkDragHandle aria-hidden="true" (pointerdown)="lastPointerType = $event.pointerType"
                (contextmenu)="onContextMenu($event)"></div>
            }
            <div class="lc-list-editor__main">
              @if (editing()?.id === row.item.id) {
                <div class="lc-list-editor__edit">
                  <input #editInput type="text" class="lc-input lc-list-editor__edit-input" autocomplete="off"
                    [class.lc-input--invalid]="!!editError()" [value]="editing()?.value ?? ''"
                    [attr.aria-label]="row.renameFieldLabel" [attr.aria-invalid]="editError() ? 'true' : null"
                    [attr.aria-describedby]="editError() ? editErrorId : null"
                    (input)="onEditInput($event)" (keydown.enter)="saveEdit(row)" (keydown.escape)="cancelEdit(row)" />
                  <button lcButton type="button" iconOnly themeColor="primary" [attr.aria-label]="labels.listEditorSave"
                    [disabled]="disabled()" [attr.aria-disabled]="row.blocked && !disabled() ? 'true' : null" (click)="saveEdit(row)">
                    <lc-icon name="save" />
                  </button>
                  <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" [attr.aria-label]="labels.cancel"
                    [disabled]="disabled()" (click)="cancelEdit(row)">
                    <lc-icon name="x" />
                  </button>
                </div>
                @if (editError()) {
                  <p class="lc-list-editor__error" role="alert" [id]="editErrorId"><lc-icon name="circle-alert" /><span>{{ editError() }}</span></p>
                }
              } @else {
                <div class="lc-list-editor__name-line">
                  @if (row.iconName) {
                    <lc-icon class="lc-list-editor__row-icon" [name]="row.iconName" />
                  }
                  @if (row.locked) {
                    <lc-icon name="lock" />
                  }
                  <span class="lc-list-editor__name">{{ row.item.label }}</span>
                  @if (row.locked) {
                    <span class="lc-list-editor__badge">{{ row.item.lockedLabel || labels.listEditorLocked }}</span>
                  }
                </div>
              }
              @if (row.item.detail) {
                <span class="lc-list-editor__detail">{{ row.item.detail }}</span>
              }
              @if (row.locked && row.item.lockedReason) {
                <span class="lc-list-editor__detail">{{ row.item.lockedReason }}</span>
              }
              @if (row.removeReason) {
                <span class="lc-list-editor__detail" [id]="row.removeReasonId">{{ row.removeReason }}</span>
              }
              @if (row.keepActive) {
                <span class="lc-list-editor__detail" [id]="row.reasonId">{{ labels.listEditorMinActive(minActive()) }}</span>
              }
              @if (row.item.error) {
                <p class="lc-list-editor__error" role="alert"><lc-icon name="circle-alert" /><span>{{ row.item.error }}</span></p>
              }
            </div>
            <div class="lc-list-editor__actions">
              @if (!row.pinned) {
                <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" data-command="handle" cdkDragHandle
                  class="lc-list-editor__handle" [disabled]="disabled()" [attr.aria-disabled]="row.blocked ? 'true' : null"
                  [attr.aria-pressed]="grab()?.id === row.item.id" [attr.aria-label]="row.dragLabel"
                  (keydown)="onHandleKeydown($event, row)" (blur)="onHandleBlur()">
                  <lc-icon name="grip-vertical" />
                </button>
              } @else {
                <span class="lc-list-editor__handle-gap" aria-hidden="true"></span>
              }
              @if (withIcons()) {
                <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" data-command="icon"
                  [disabled]="disabled()" [attr.aria-disabled]="row.blocked ? 'true' : null"
                  [attr.aria-label]="row.changeIconLabel" (click)="requestIcon(row)">
                  <lc-icon name="image" />
                </button>
              }
              @if (!row.locked) {
                <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" data-command="rename"
                  [disabled]="disabled()" [attr.aria-disabled]="row.blocked ? 'true' : null"
                  [attr.aria-label]="row.renameLabel" (click)="startEdit(row)">
                  <lc-icon name="pencil" />
                </button>
                <button #toggleSwitch lcSwitch data-command="toggle" [checked]="row.item.active" [disabled]="disabled()"
                  [attr.aria-disabled]="row.blocked || row.keepActive ? 'true' : null"
                  [extraDescribedBy]="row.keepActive ? row.reasonId : null" [attr.aria-label]="row.toggleLabel"
                  (checkedChange)="onToggle(row, $event, toggleSwitch)">{{ labels.listEditorActive }}</button>
              }
              @if (removable() && !row.locked) {
                <button lcButton type="button" iconOnly fillMode="flat" themeColor="neutral" data-command="remove"
                  [disabled]="disabled()" [attr.aria-disabled]="row.blocked || row.removeReason ? 'true' : null"
                  [attr.aria-describedby]="row.removeReason ? row.removeReasonId : null"
                  [attr.aria-label]="row.removeLabel" (click)="onRemove(row)">
                  <lc-icon name="trash-2" />
                </button>
              }
            </div>
          </li>
        }
      </ul>
    } @else {
      <p class="lc-list-editor__empty">{{ emptyText() || labels.listEditorEmpty }}</p>
    }
    <div class="lc-list-editor__add">
      <label class="lc-list-editor__add-label" [attr.for]="addInputId">{{ addLabel() || labels.listEditorAddLabel }}</label>
      <div class="lc-list-editor__add-row">
        <input #addInput type="text" class="lc-input lc-list-editor__add-input" autocomplete="off" [id]="addInputId"
          [class.lc-input--invalid]="!!addErrorText()" [value]="draft()" [disabled]="disabled()"
          [attr.aria-invalid]="addErrorText() ? 'true' : null" [attr.aria-describedby]="addErrorText() ? addErrorId : null"
          (input)="onDraftInput($event)" (keydown.enter)="submitAdd()" />
        <button lcButton type="button" themeColor="primary" [disabled]="disabled()" [attr.aria-disabled]="busy() ? 'true' : null"
          (click)="submitAdd()">
          <lc-icon name="plus" />{{ addButtonLabel() || labels.listEditorAdd }}
        </button>
      </div>
      @if (addErrorText()) {
        <p class="lc-list-editor__error" role="alert" [id]="addErrorId"><lc-icon name="circle-alert" /><span>{{ addErrorText() }}</span></p>
      }
    </div>
    <div class="lc-visually-hidden" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
  styleUrl: './list-editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: LC_FORM_FIELD_CONTROL, useExisting: forwardRef(() => LcListEditorComponent) }],
  // Les contrôles internes (interrupteurs) ne reprennent pas l'aide ni les erreurs du `lc-form-field` : elles décrivent le groupe.
  viewProviders: [{ provide: LC_FORM_FIELD, useValue: null }],
  host: {
    class: 'lc-list-editor',
    role: 'group',
    '[attr.id]': 'id()',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[attr.aria-labelledby]': 'ariaLabel() ? null : (field?.labelId ?? null)',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-disabled]': "disabled() ? 'true' : null",
    '[attr.aria-busy]': "busy() ? 'true' : null",
    '[class.lc-list-editor--disabled]': 'disabled()',
  },
})
export class LcListEditorComponent implements LcFormFieldControl {
  protected readonly labels = inject(LC_LABELS);
  protected readonly field = inject(LC_FORM_FIELD, { optional: true, skipSelf: true });
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly iconSets = inject(LC_ICONS, { optional: true }) ?? [];

  /** Éléments, dans l'ordre d'affichage, fournis et tenus à jour par l'application. */
  readonly items = input<readonly LcListEditorItem[]>([]);
  /** État de référence (par exemple celui enregistré) : `modified` est vrai quand `items` en diffère (ordre, libellés, activations). */
  readonly savedItems = input<readonly LcListEditorItem[] | null>(null);
  /** Nombre minimal d'éléments actifs (les protégés comptent) ; au minimum, l'interrupteur du dernier actif est inerte. 0 : aucune règle. */
  readonly minActive = input(0);
  /** Une corbeille par ligne non protégée : elle émet `remove`, et c'est l'application qui retire l'élément de `items`. */
  readonly removable = input(false, { transform: booleanAttribute });
  /** Appui long au toucher (ms) avant que la tuile se déplace ; une valeur non finie ou négative revient à `LC_LIST_EDITOR_TOUCH_DRAG_DELAY`. */
  readonly touchDragDelay = input(LC_LIST_EDITOR_TOUCH_DRAG_DELAY);
  /** Montre l'icône de chaque ligne (`LcListEditorItem.icon`) et un bouton « Changer l'icône de … » qui émet `iconRequest`. */
  readonly withIcons = input(false, { transform: booleanAttribute });
  /** Longueur maximale d'un libellé ; `null` : sans limite. */
  readonly maxLength = input<number | null>(null);
  /** Compare un libellé existant et un libellé proposé ; vrai : doublon. Par défaut, égalité insensible à la casse et aux espaces de bord. */
  readonly isDuplicate = input<(existing: string, candidate: string) => boolean>(sameText);
  /** Libellé visible du champ d'ajout (par exemple « Nouvelle catégorie »). */
  readonly addLabel = input('');
  /** Texte du bouton d'ajout. */
  readonly addButtonLabel = input('');
  /** Erreur du champ d'ajout fournie par l'application (par exemple refus du serveur). */
  readonly addError = input<string | null>(null);
  /** Texte de la liste vide. */
  readonly emptyText = input('');
  /** Nom accessible de la liste (`ul`). */
  readonly listLabel = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Opération en cours sur la liste entière : toutes les commandes sont inertes (mais gardent le focus). */
  readonly busy = input(false, { transform: booleanAttribute });
  /** Nom accessible hors de `lc-form-field` (sinon le libellé du champ est utilisé). */
  readonly ariaLabel = input<string>();
  readonly id = input<string>(lcUniqueId('list-editor'));

  /** Libellé valide à ajouter en fin de liste. */
  readonly add = output<string>();
  readonly rename = output<LcListEditorRename>();
  /** Une ligne a été posée à un nouvel index de `items` (jamais pendant le geste). */
  readonly move = output<LcListEditorMove>();
  readonly toggle = output<LcListEditorToggle>();
  /** L'utilisateur veut changer l'icône d'une ligne : l'application ouvre son sélecteur (`lc-icon-picker`) puis met `items` à jour. */
  readonly iconRequest = output<LcListEditorIconRequest>();
  /** Retrait demandé (`removable`) : l'application republie `items` sans l'élément, ou refuse en ne changeant rien. */
  readonly remove = output<LcListEditorRemove>();

  readonly controlId = computed(() => this.id());
  readonly labelable = false;

  /** Vrai quand `items` diffère de `savedItems` (toujours faux sans `savedItems`) : l'application peut proposer « Enregistrer ». */
  readonly modified = computed(() => {
    const saved = this.savedItems();
    return saved !== null && !sameList(this.items(), saved);
  });

  protected readonly addInputId = lcUniqueId('list-editor-add');
  protected readonly addErrorId = lcUniqueId('list-editor-add-error');
  protected readonly editErrorId = lcUniqueId('list-editor-edit-error');
  protected readonly draft = signal('');
  protected readonly editing = signal<{ id: string; value: string } | null>(null);
  protected readonly editError = signal<string | null>(null);
  private readonly localAddError = signal<string | null>(null);
  protected readonly addErrorText = computed(() => this.localAddError() ?? this.addError());

  /** Ordre affiché : celui de `items`, avancé par les déplacements jusqu'au prochain `items` (aperçu du geste, ou attente de l'application). */
  protected readonly order = linkedSignal(() => this.items());
  /** Ligne saisie au clavier (index de départ gardé pour savoir si la pose change quelque chose). */
  protected readonly grab = signal<{ id: string; from: number } | null>(null);
  /** Glisser du CDK en cours : il possède alors `transform`, donc `lcFlip` est coupé. */
  protected readonly dragging = signal(false);
  protected readonly noFlip: readonly unknown[] = [];
  /** Souris et stylet : départ immédiat ; doigt : après l'appui long. */
  protected readonly dragStartDelay = computed(() => {
    const delay = this.touchDragDelay();
    return { touch: Number.isFinite(delay) && delay >= 0 ? delay : LC_LIST_EDITOR_TOUCH_DRAG_DELAY, mouse: 0 };
  });
  /** Ligne en renommage : son glisser est inerte (comparé par identifiant, donc pas recalculé à chaque frappe). */
  private readonly renamingId = computed(() => this.editing()?.id ?? null);
  protected lastPointerType = '';

  private readonly addInput = viewChild.required<ElementRef<HTMLInputElement>>('addInput');
  private readonly rowElements = viewChildren('rowItem', { read: ElementRef<HTMLElement> });
  private pending: Pending | null = null;
  /** Commande qui doit reprendre le focus quand la ligne a changé de place (le navigateur le perd au déplacement du nœud). */
  private refocus: { id: string; command: Command } | null = null;
  private resyncing = false;

  protected readonly describedBy = computed(() => joinIds(this.field?.describedBy()));

  private readonly lastMovable = computed(() => lastMovableIndex(this.order()));
  /** Refuse toute place après une ligne épinglée. */
  protected readonly allowSlot = (index: number): boolean => index <= this.lastMovable();

  protected readonly rows = computed<readonly RowView[]>(() => {
    const items = this.order();
    const activeCount = items.filter((item) => item.locked || item.active).length;
    return items.map((item, index) => {
      const locked = !!item.locked;
      const blocked = this.disabled() || this.busy() || !!item.busy;
      return {
        item,
        index,
        locked,
        pinned: !!item.pinned,
        blocked,
        dragDisabled: blocked || !!item.pinned || item.id === this.renamingId(),
        keepActive: !locked && item.active && activeCount <= this.minActive(),
        reasonId: `${this.id()}-reason-${index}`,
        dragLabel: this.labels.listEditorDragHandle(item.label),
        renameLabel: this.labels.listEditorRename(item.label),
        renameFieldLabel: this.labels.listEditorRenameField(item.label),
        iconName: this.withIcons() && item.icon && resolveIcon(item.icon, this.iconSets) ? item.icon : null,
        changeIconLabel: this.labels.listEditorChangeIcon(item.label),
        toggleLabel: this.labels.listEditorToggle(item.label),
        removeLabel: this.labels.listEditorRemove(item.label),
        removeReason: item.removeRefusedReason || null,
        removeReasonId: `${this.id()}-remove-reason-${index}`,
      };
    });
  });

  /**
   * Annonce polie : les étapes d'un déplacement sont écrites au moment du geste ; l'ajout et l'activation le sont après
   * l'effet visible, quand l'application a changé `items` (sans changement notable, le texte précédent reste, donc n'est pas ré-annoncé).
   */
  protected readonly announcement = linkedSignal<readonly LcListEditorItem[], string>({
    source: this.items,
    computation: (items, previous) => {
      const pending = this.pending;
      if (!previous || !pending) return previous?.value ?? '';
      if (pending.kind === 'add') {
        const added = items.find((item) => !previous.source.some((before) => before.id === item.id));
        return added ? this.labels.listEditorAnnounceAdded(added.label, items.indexOf(added) + 1) : previous.value;
      }
      if (pending.kind === 'remove') {
        const removed = previous.source.find((before) => before.id === pending.id);
        return removed && !items.some((item) => item.id === pending.id) ? this.labels.listEditorRemoved(removed.label) : previous.value;
      }
      const item = items.find((candidate) => candidate.id === pending.id);
      if (!item) return previous.value;
      return item.active === pending.active
        ? (item.active ? this.labels.listEditorAnnounceActive(item.label) : this.labels.listEditorAnnounceInactive(item.label))
        : previous.value;
    },
  });

  constructor() {
    // Quand l'application a appliqué l'action : le champ d'ajout est vidé et reprend le focus. Si l'application refuse,
    // rien ne change : le texte saisi reste.
    afterRenderEffect(() => {
      const items = this.items();
      const pending = this.pending;
      if (!pending) return;
      if (pending.kind === 'toggle') {
        if (items.find((item) => item.id === pending.id)?.active === pending.active) this.pending = null;
      } else if (pending.kind === 'remove') {
        // Republié sans l'élément : le focus va à la corbeille voisine, sinon au champ d'ajout. Republié avec : rien ne bouge.
        this.pending = null;
        if (items.some((item) => item.id === pending.id)) return;
        const next = pending.focusOrder.find((id) => items.some((item) => item.id === id));
        if (next) this.focusCommand(next, 'remove');
        else this.focusAddInput();
      } else if (items.length > pending.count) {
        this.pending = null;
        this.draft.set('');
        this.focusAddInput();
      }
    });

    // Une ligne déplacée : le focus suit la commande dans sa nouvelle place.
    afterRenderEffect(() => {
      this.order();
      const target = this.refocus;
      if (!target) return;
      this.refocus = null;
      this.focusCommand(target.id, target.command);
    });

    // Un interrupteur « inerte » reste atteignable au clavier (aria-disabled) : on bloque son clic comme le fait `lcButton`.
    const blockInertSwitch = (event: Event) => {
      if ((event.target as Element).closest('[role="switch"][aria-disabled="true"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.host.addEventListener('click', blockInertSwitch, true);
    inject(DestroyRef).onDestroy(() => this.host.removeEventListener('click', blockInertSwitch, true));

    if (isDevMode()) {
      afterNextRender(() => {
        if (!this.ariaLabel() && !this.field && !this.host.hasAttribute('aria-labelledby')) {
          console.warn('[lc-list-editor] ariaLabel est obligatoire hors de lc-form-field.');
        }
      });
    }
  }

  focus(options?: FocusOptions): void {
    this.addInput().nativeElement.focus(options);
  }

  protected onDraftInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
    this.localAddError.set(null);
  }

  /** Ajout : erreur affichée sans émettre si le libellé est invalide ; sinon la demande part et le focus reste au champ. */
  protected submitAdd(): void {
    if (this.disabled() || this.busy()) return;
    const error = this.validate(this.draft(), null);
    this.localAddError.set(error);
    if (!error) {
      this.pending = { kind: 'add', count: this.items().length };
      this.add.emit(this.draft().trim());
    }
    this.focusAddInput();
  }

  protected requestIcon(row: RowView): void {
    if (!row.blocked) this.iconRequest.emit({ id: row.item.id });
  }

  /** Retrait : la demande part, et on retient les voisines pour y reporter le focus quand l'application aura republié `items`. */
  protected onRemove(row: RowView): void {
    if (row.blocked || row.removeReason) return;
    const id = row.item.id;
    const items = this.order();
    const at = items.findIndex((item) => item.id === id);
    const hasTrash = (item: LcListEditorItem) => !item.locked;
    const focusOrder = [...items.slice(at + 1).filter(hasTrash), ...items.slice(0, at).filter(hasTrash).reverse()].map((item) => item.id);
    if (this.editing()?.id === id) {
      this.editing.set(null);
      this.editError.set(null);
    }
    if (this.grab()?.id === id) this.grab.set(null);
    if (this.refocus?.id === id) this.refocus = null;
    this.pending = { kind: 'remove', id, focusOrder };
    this.remove.emit({ id });
  }

  /** Le menu contextuel de l'appui long au toucher ferait avorter le glisser : annulé pour un geste tactile seulement. */
  protected onContextMenu(event: Event): void {
    if (this.lastPointerType === 'touch') event.preventDefault(); // la couche n'existe que sur une ligne qui peut glisser
    this.lastPointerType = ''; // un menu ouvert plus tard au clavier ne doit pas être annulé
  }

  protected startEdit(row: RowView): void {
    if (row.blocked) return;
    this.editError.set(null);
    this.editing.set({ id: row.item.id, value: row.item.label });
    afterNextRender(() => {
      const input = this.rowElement(row.item.id)?.querySelector<HTMLInputElement>('.lc-list-editor__edit-input');
      input?.focus();
      input?.select();
    }, { injector: this.injector });
  }

  protected onEditInput(event: Event): void {
    const editing = this.editing();
    if (editing) this.editing.set({ ...editing, value: (event.target as HTMLInputElement).value });
    this.editError.set(null);
  }

  protected saveEdit(row: RowView): void {
    const editing = this.editing();
    if (!editing || row.blocked) return;
    const label = editing.value.trim();
    if (label === row.item.label) return this.cancelEdit(row);
    const error = this.validate(label, row.item.id);
    this.editError.set(error);
    if (error) return;
    this.rename.emit({ id: row.item.id, label });
    this.closeEdit(row.item.id);
  }

  protected cancelEdit(row: RowView): void {
    this.closeEdit(row.item.id);
  }

  /** Dépôt du CDK : `move` à la pose seulement, jamais hors de la liste ni au même endroit. */
  protected onDrop(event: CdkDragDrop<unknown>): void {
    this.dragging.set(false);
    const { previousIndex: from, currentIndex: to } = event;
    const dragged = this.order()[from];
    if (!event.isPointerOverContainer || !dragged || from === to || to > this.lastMovable()) return;
    this.reorder(from, to, 'handle');
    this.move.emit({ id: dragged.id, index: to });
    this.announce(this.labels.listEditorDropped(dragged.label, to + 1, this.order().length));
  }

  /** Le CDK émet `cdkDragEnded` avant `cdkDropListDropped` : `lcFlip` reste coupé jusqu'au dépôt, et ne reprend ici que sans dépôt. */
  protected onDragEnded(): void {
    queueMicrotask(() => this.dragging.set(false));
  }

  /** Alt + flèche haut ou bas depuis un contrôle de la ligne : un cran, posé tout de suite, focus sur le même contrôle. */
  protected onRowKeydown(event: KeyboardEvent, row: RowView): void {
    const step = event.altKey ? ({ ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[event.key] : undefined;
    if (!step || this.editing()) return;
    event.preventDefault();
    if (row.blocked || row.pinned) return;
    const command = (event.target as Element).closest('[data-command]')?.getAttribute('data-command') as Command | null;
    const to = this.shift(row.item.id, step, command ?? 'handle');
    if (to < 0) return;
    if (this.grab()?.id === row.item.id) this.grab.set(null); // Alt + flèche pose : la saisie en cours se termine ici
    this.move.emit({ id: row.item.id, index: to });
    this.announce(this.labels.listEditorPosition(row.item.label, to + 1, this.order().length));
  }

  /** Poignée au clavier : Espace saisit, flèches déplacent sans émettre, Échap annule, Espace pose (un seul `move`). */
  protected onHandleKeydown(event: KeyboardEvent, row: RowView): void {
    if (event.altKey) return; // Alt + flèche : onRowKeydown
    const grabbed = this.grab()?.id === row.item.id;
    if (!grabbed && row.blocked) return;
    const total = this.order().length;
    if (event.key === ' ') {
      event.preventDefault();
      if (!grabbed) {
        this.grab.set({ id: row.item.id, from: row.index });
        this.announce(this.labels.listEditorGrabbed(row.item.label, row.index + 1, total));
        return;
      }
      const to = this.order().findIndex((item) => item.id === row.item.id);
      if (to !== this.grab()!.from) this.move.emit({ id: row.item.id, index: to });
      this.grab.set(null);
      this.announce(this.labels.listEditorDropped(row.item.label, to + 1, total));
    } else if (grabbed && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const to = this.shift(row.item.id, event.key === 'ArrowUp' ? -1 : 1, 'handle');
      if (to >= 0) this.announce(this.labels.listEditorPosition(row.item.label, to + 1, total));
    } else if (grabbed && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation(); // l'Échap qui annule ne ferme pas la boîte de dialogue qui contiendrait la liste
      this.cancelGrab(row.item.id);
      this.announce(this.labels.listEditorGrabCancelled(row.item.label, this.order().findIndex((item) => item.id === row.item.id) + 1));
    }
  }

  /** Le focus quitte la poignée pendant une saisie (hors du déplacement du nœud, qui le reprend ensuite) : la saisie est annulée. */
  protected onHandleBlur(): void {
    const grab = this.grab();
    if (grab && !this.refocus) this.cancelGrab(grab.id);
  }

  /** L'interrupteur change seul de position : on le remet d'accord avec `items` si l'application n'a pas suivi (refus). */
  protected onToggle(row: RowView, active: boolean, control: LcSwitchComponent): void {
    if (this.resyncing) return; // écho de la remise d'accord ci-dessous : jamais une demande de l'utilisateur
    this.pending = { kind: 'toggle', id: row.item.id, active };
    this.toggle.emit({ id: row.item.id, active });
    afterNextRender(() => {
      const current = this.items().find((item) => item.id === row.item.id)?.active ?? !active;
      if (control.checked() === current) return;
      this.resyncing = true;
      control.checked.set(current);
      this.resyncing = false;
    }, { injector: this.injector });
  }

  private announce(text: string): void {
    this.announcement.set(text);
  }

  private cancelGrab(id: string): void {
    this.grab.set(null);
    this.refocus = { id, command: 'handle' };
    this.order.set(this.items());
  }

  /** Déplace la ligne de `step` places dans l'ordre affiché, sans émettre. Renvoie le nouvel index, ou -1 hors des places permises. */
  private shift(id: string, step: number, command: Command): number {
    const from = this.order().findIndex((item) => item.id === id);
    const to = from + step;
    if (from < 0 || to < 0 || to > this.lastMovable()) return -1;
    this.reorder(from, to, command);
    return to;
  }

  private reorder(from: number, to: number, command: Command): void {
    const id = this.order()[from].id;
    this.refocus = { id, command };
    this.order.update((items) => {
      const next = [...items];
      moveItemInArray(next, from, to);
      return next;
    });
  }

  /** Libellé valide ? Renvoie le message d'erreur, ou `null`. */
  private validate(label: string, ignoreId: string | null): string | null {
    const text = label.trim();
    const max = this.maxLength();
    if (!text) return this.labels.listEditorRequired;
    if (max !== null && text.length > max) return this.labels.listEditorTooLong(max);
    const same = this.isDuplicate();
    return this.items().some((item) => item.id !== ignoreId && same(item.label, text)) ? this.labels.listEditorDuplicate : null;
  }

  private closeEdit(id: string): void {
    this.editing.set(null);
    this.editError.set(null);
    afterNextRender(() => this.focusCommand(id, 'rename'), { injector: this.injector });
  }

  private rowElement(id: string): HTMLElement | undefined {
    return this.rowElements().find((row) => row.nativeElement.dataset['id'] === id)?.nativeElement;
  }

  /** Focus sur un contrôle de la ligne, sauf si l'utilisateur l'a déjà déplacé ailleurs (hors de la liste). */
  private focusCommand(id: string, command: Command): void {
    const active = this.document.activeElement;
    if (active && active !== this.document.body && !this.host.contains(active)) return;
    this.rowElement(id)?.querySelector<HTMLElement>(`[data-command="${command}"]`)?.focus();
  }

  private focusAddInput(): void {
    afterNextRender(() => this.addInput().nativeElement.focus(), { injector: this.injector });
  }
}
