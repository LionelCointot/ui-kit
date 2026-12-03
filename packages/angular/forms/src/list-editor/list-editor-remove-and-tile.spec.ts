// Tests d'acceptation de docs/specs/2026-12-liste-retrait-et-tuile.md (v2), CA-1 à CA-5, CA-9, CA-10, CA-13 (libellés), écrits d'après la spec seule.
// Entrées et sorties absentes avant T1/T2 : `setInput` et abonnement par nom, pour ne pas faire tomber la compilation du fichier.
// Hypothèse : la corbeille se trouve par son nom accessible « Retirer « libellé » » (la spec ne fixe ni classe ni data-command).
import { CdkDrag } from '@angular/cdk/drag-drop';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LC_LABELS, LC_LABELS_EN, LC_LABELS_FR } from '@lionelcointot/ui-angular';
import { LcListEditorComponent, LcListEditorItem } from './list-editor.component';

const base = (): LcListEditorItem[] => [
  { id: 'a', label: 'Premier', active: true },
  { id: 'b', label: 'Deuxième', active: true, locked: true },
  { id: 'c', label: 'Troisième', active: true },
  { id: 'd', label: 'Quatrième', active: true },
];
type Inputs = Record<string, unknown>;

async function setup(inputs: Inputs = {}, items: LcListEditorItem[] = base()) {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  const fixture = TestBed.createComponent(LcListEditorComponent);
  const set = async (values: Inputs) => { for (const [k, v] of Object.entries(values)) fixture.componentRef.setInput(k, v); await fixture.whenStable(); };
  await set({ ariaLabel: 'Liste', items, ...inputs });
  document.body.append(fixture.nativeElement);
  const removed: unknown[] = [];
  const moved: { id: string; index: number }[] = [];
  const outputs = fixture.componentInstance as unknown as Record<string, { subscribe?: (fn: (v: never) => void) => void } | undefined>;
  outputs['remove']?.subscribe?.((v) => removed.push(v));
  outputs['move']?.subscribe?.((v) => moved.push(v));
  const root = fixture.nativeElement as HTMLElement;
  const rows = () => Array.from(root.querySelectorAll<HTMLElement>('.lc-list-editor__row'));
  const trash = (label: string) => root.querySelector<HTMLElement>(`button[aria-label^="Retirer"][aria-label*="${label}"]`);
  const trashes = () => Array.from(root.querySelectorAll<HTMLElement>('button[aria-label^="Retirer"]'));
  const status = () => root.querySelector('[role=status]')?.textContent?.trim() ?? '';
  const press = async (target: Element, key: string, init: KeyboardEventInit = {}) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
    await fixture.whenStable();
  };
  const click = async (el: Element) => { (el as HTMLElement).click(); await fixture.whenStable(); };
  const without = (id: string) => (fixture.componentInstance.items() as readonly LcListEditorItem[]).filter((i) => i.id !== id);
  return { fixture, set, root, rows, trash, trashes, status, press, click, removed, moved, without };
}

describe('lc-list-editor : retrait et tuile (acceptation)', () => {
  afterEach(() => document.body.replaceChildren());

  it('CA-1 : sans removable, aucune corbeille', async () => {
    const { trashes } = await setup();
    expect(trashes()).toEqual([]);
  });

  describe('CA-2 : corbeille', () => {
    it('une corbeille nommée « Retirer « libellé » » par ligne non locked, aucune pour la locked', async () => {
      const { trash, trashes } = await setup({ removable: true });
      expect(trashes().length).toBe(3);
      expect(trash('Premier')?.getAttribute('aria-label')).toMatch(/^Retirer\s*«\s*Premier\s*»$/);
      expect(trash('Deuxième')).toBeNull();
    });

    it('un clic émet remove { id } une fois', async () => {
      const { trash, click, removed } = await setup({ removable: true });
      await click(trash('Troisième')!);
      expect(removed).toEqual([{ id: 'c' }]);
    });
  });

  describe('CA-3 : refus par ligne', () => {
    const refused = () => base().map((i) => (i.id === 'c' ? { ...i, removeRefusedReason: 'Utilisé par 3 dossiers' } : i));

    it('aria-disabled, focus gardé, rien émis au clic ni à Entrée, raison affichée et reliée', async () => {
      const { trash, click, press, removed, root } = await setup({ removable: true }, refused());
      const btn = trash('Troisième')!;
      expect(btn.getAttribute('aria-disabled')).toBe('true');
      btn.focus();
      expect(document.activeElement).toBe(btn);
      await click(btn);
      await press(btn, 'Enter');
      expect(removed).toEqual([]);
      const ids = (btn.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      expect(ids.map((id) => root.querySelector(`[id="${id}"]`)?.textContent ?? '').join(' ')).toContain('Utilisé par 3 dossiers');
      expect(root.textContent).toContain('Utilisé par 3 dossiers');
    });
  });

  describe('CA-4 : focus et annonce après retrait', () => {
    it('la ligne suivante prend le focus, et l\'annonce contient « retiré »', async () => {
      const { trash, click, set, without, status } = await setup({ removable: true });
      await click(trash('Troisième')!);
      await set({ items: without('c') });
      expect(document.activeElement).toBe(trash('Quatrième'));
      expect(status()).toContain('retiré');
    });

    it('dernière ligne : focus sur la corbeille de la précédente', async () => {
      const { trash, click, set, without } = await setup({ removable: true });
      await click(trash('Quatrième')!);
      await set({ items: without('d') });
      expect(document.activeElement).toBe(trash('Troisième'));
    });

    it('seule ligne : focus sur le champ d\'ajout', async () => {
      const { trash, click, set, without, root } = await setup({ removable: true }, [{ id: 'a', label: 'Seul', active: true }]);
      await click(trash('Seul')!);
      await set({ items: without('a') });
      expect(document.activeElement).toBe(root.querySelector('.lc-list-editor__add-input'));
    });

    it('ligne pinned retirée : même règle (la précédente)', async () => {
      const items = [...base().slice(0, 1), { id: 'p', label: 'Autre', active: true, pinned: true }];
      const { trash, click, set, without } = await setup({ removable: true }, items);
      await click(trash('Autre')!);
      await set({ items: without('p') });
      expect(document.activeElement).toBe(trash('Premier'));
    });

    it('CA-4c : suivante locked : focus sur la corbeille de la ligne d\'après', async () => {
      const { trash, click, set, without } = await setup({ removable: true });
      await click(trash('Premier')!); // la suivante, « Deuxième », est locked
      await set({ items: without('a') });
      expect(document.activeElement).toBe(trash('Troisième'));
    });

    it('CA-4c : suivante locked et rien après : focus sur la corbeille de la précédente', async () => {
      const items: LcListEditorItem[] = [{ id: 'p', label: 'Avant', active: true }, { id: 'a', label: 'Milieu', active: true }, { id: 'l', label: 'Fin', active: true, locked: true }];
      const { trash, click, set, without } = await setup({ removable: true }, items);
      await click(trash('Milieu')!);
      await set({ items: without('a') });
      expect(document.activeElement).toBe(trash('Avant'));
    });

    it('items republié avec l\'élément : le focus ne bouge pas', async () => {
      const { trash, click, set, fixture } = await setup({ removable: true });
      const btn = trash('Premier')!;
      btn.focus();
      await click(btn);
      await set({ items: [...fixture.componentInstance.items()] });
      expect(document.activeElement).toBe(btn);
    });
  });

  it('CA-4b : retirer la ligne en cours de renommage vide le renommage', async () => {
    const { rows, trash, click, set, without, removed, root } = await setup({ removable: true });
    await click(rows()[0].querySelector('button[aria-label^="Renommer"]')!);
    expect(root.querySelector('.lc-list-editor__edit-input')).not.toBeNull();
    await click(trash('Premier')!);
    expect(removed).toEqual([{ id: 'a' }]);
    await set({ items: without('a') });
    expect(root.querySelector('.lc-list-editor__edit-input')).toBeNull();
  });

  describe('CA-5 : corbeille inerte', () => {
    const inert = (el: HTMLElement | null) => !!el && (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true');
    for (const flag of ['disabled', 'busy']) {
      it(`liste ${flag}`, async () => {
        const { trashes, click, removed } = await setup({ removable: true, [flag]: true });
        expect(trashes().length).toBe(3);
        for (const t of trashes()) { expect(inert(t)).toBe(true); await click(t); }
        expect(removed).toEqual([]);
      });
    }

    it('ligne busy', async () => {
      const { trash, click, removed } = await setup({ removable: true }, base().map((i) => (i.id === 'c' ? { ...i, busy: true } : i)));
      expect(inert(trash('Troisième'))).toBe(true);
      expect(inert(trash('Premier'))).toBe(false);
      await click(trash('Troisième')!);
      expect(removed).toEqual([]);
    });
  });

  describe('CA-9 : délai d\'appui au toucher', () => {
    const delay = (f: Awaited<ReturnType<typeof setup>>['fixture']) => f.debugElement.queryAll(By.directive(CdkDrag))[0].injector.get(CdkDrag).dragStartDelay;
    it('défaut 300 au toucher, 0 à la souris', async () => {
      const { fixture } = await setup();
      expect(delay(fixture)).toEqual({ touch: 300, mouse: 0 });
    });
    it('500 réglé : 500', async () => {
      const { fixture } = await setup({ touchDragDelay: 500 });
      expect((delay(fixture) as { touch: number }).touch).toBe(500);
    });
    for (const bad of [-1, NaN]) {
      it(`${bad} : retour à 300`, async () => {
        const { fixture } = await setup({ touchDragDelay: bad });
        expect((delay(fixture) as { touch: number }).touch).toBe(300);
      });
    }
  });

  describe('CA-10 : clavier inchangé', () => {
    it('Espace sur la poignée, flèche bas, Espace : move émis', async () => {
      const { rows, press, moved } = await setup();
      const handle = () => rows()[0].querySelector<HTMLElement>('.cdk-drag-handle[data-command="handle"]')!;
      handle().focus();
      await press(handle(), ' ');
      await press(handle(), 'ArrowDown');
      await press(document.activeElement ?? handle(), ' ');
      expect(moved).toEqual([{ id: 'a', index: 1 }]);
    });

    it('Alt + flèche depuis la corbeille déplace la ligne', async () => {
      const { trash, press, moved } = await setup({ removable: true });
      await press(trash('Troisième')!, 'ArrowUp', { altKey: true });
      expect(moved).toEqual([{ id: 'c', index: 1 }]);
    });
  });

  describe('CA-13 : libellés', () => {
    it('français et anglais : listEditorRemove et listEditorRemoved', () => {
      for (const labels of [LC_LABELS_FR, LC_LABELS_EN] as unknown as Record<string, unknown>[]) {
        for (const key of ['listEditorRemove', 'listEditorRemoved']) {
          expect(typeof labels[key]).toBe('function');
          expect((labels[key] as (l: string) => string)('Zed')).toContain('Zed');
        }
      }
    });
    it('anglais : la corbeille prend le libellé anglais', async () => {
      TestBed.configureTestingModule({ providers: [{ provide: LC_LABELS, useValue: LC_LABELS_EN }] });
      const { trashes } = await setup({ removable: true });
      expect(trashes().length).toBe(0); // « Retirer » français absent en anglais
      expect(document.body.querySelector('button[aria-label*="Remove"]')).not.toBeNull();
    });
  });
});
