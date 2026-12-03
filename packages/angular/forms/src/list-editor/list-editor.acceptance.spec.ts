// Tests d'acceptation de lc-list-editor triable (spec 2026-12-pile-et-liste-triable, §5.2, §9, CA-8 à CA-12), écrits d'après la spec seule.
// Hypothèses : poignée = `.cdk-drag-handle` (classe posée par cdkDragHandle) dans `.lc-list-editor__row` ; annonces dans `[role=status]` ;
// `move` = { id, index } ; le dépôt est simulé sur l'évènement `dropped` de la CdkDropList ; la ligne épinglée est la dernière de `items`.
import { CdkDropList } from '@angular/cdk/drag-drop';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LcListEditorComponent, LcListEditorItem } from '../public-api';

const base = (pinnedLast = false): LcListEditorItem[] => [
  { id: 'a', label: 'Premier', active: true },
  { id: 'b', label: 'Deuxième', active: true, locked: true },
  { id: 'c', label: 'Troisième', active: false },
  { id: 'd', label: 'Quatrième', active: true, ...(pinnedLast ? { pinned: true } : {}) } as LcListEditorItem,
];

@Component({
  imports: [LcListEditorComponent],
  template: `<lc-list-editor ariaLabel="Liste" [items]="items()" [busy]="busy()" [disabled]="disabled()" (move)="moved.push($event)" />`,
})
class HostComponent {
  readonly items = signal<readonly LcListEditorItem[]>(base());
  readonly busy = signal(false);
  readonly disabled = signal(false);
  readonly moved: { id: string; index: number }[] = [];
}

async function setup(items = base()) {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.items.set(items);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const host = fixture.componentInstance;
  const root = fixture.nativeElement as HTMLElement;
  const rows = () => Array.from(root.querySelectorAll<HTMLElement>('.lc-list-editor__row'));
  const labels = () => rows().map((r) => r.querySelector('.lc-list-editor__name')!.textContent!.trim());
  const handle = (i: number) => rows()[i].querySelector<HTMLElement>('.cdk-drag-handle[data-command="handle"]');
  const status = () => root.querySelector('[role=status]')?.textContent?.trim() ?? '';
  const press = async (target: Element, key: string, init: KeyboardEventInit = {}) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
    await fixture.whenStable();
  };
  const dropList = () => fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);
  const drop = async (from: number, to: number, overList = true) => {
    const list = dropList();
    list.dropped.emit({ previousIndex: from, currentIndex: to, container: list, previousContainer: list, isPointerOverContainer: overList, item: {} as never, distance: { x: 0, y: 0 }, dropPoint: { x: 0, y: 0 }, event: new MouseEvent('mouseup') });
    await fixture.whenStable();
  };
  return { fixture, host, root, rows, labels, handle, status, press, drop, dropList };
}

describe('lc-list-editor triable (acceptation)', () => {
  afterEach(() => document.body.replaceChildren());

  it('CA-8 : plus de boutons monter/descendre ; une poignée <button> par ligne mobile', async () => {
    const { rows, handle, root } = await setup();
    expect(root.querySelector('[data-command="up"], [data-command="down"], [data-command="move-up"], [data-command="move-down"]')).toBeNull();
    for (let i = 0; i < rows().length; i++) expect(handle(i)?.tagName).toBe('BUTTON');
  });

  describe('CA-9 : clavier', () => {
    it('Espace saisit, flèches déplacent sans émettre, Espace pose : un seul move', async () => {
      const { handle, press, host, labels, status } = await setup();
      const h = handle(1)!;
      h.focus();
      await press(h, ' ');
      const grabbed = status();
      expect(grabbed).not.toBe('');
      await press(handle(1)!, 'ArrowDown');
      expect(labels()).toEqual(['Premier', 'Troisième', 'Deuxième', 'Quatrième']);
      expect(host.moved).toEqual([]);
      expect(status()).not.toBe(grabbed);
      const moving = status();
      await press(document.activeElement ?? handle(2)!, ' ');
      expect(host.moved).toEqual([{ id: 'b', index: 2 }]);
      expect(status()).not.toBe(moving);
    });

    it('Échap annule : ordre restauré, aucun move, annoncé', async () => {
      const { handle, press, host, labels, status } = await setup();
      handle(0)!.focus();
      await press(handle(0)!, ' ');
      await press(handle(0)!, 'ArrowDown');
      const moving = status();
      await press(document.activeElement ?? handle(1)!, 'Escape');
      expect(labels()).toEqual(['Premier', 'Deuxième', 'Troisième', 'Quatrième']);
      expect(host.moved).toEqual([]);
      expect(status()).not.toBe(moving);
    });

    it('Alt + flèche depuis un autre contrôle de la ligne : un cran, émis tout de suite', async () => {
      const { rows, press, host } = await setup();
      const control = rows()[2].querySelector<HTMLElement>('button:not(.cdk-drag-handle), input')!;
      await press(control, 'ArrowUp', { altKey: true });
      expect(host.moved).toEqual([{ id: 'c', index: 1 }]);
    });
  });

  describe('CA-10 : dépôt du CDK', () => {
    it('nouvel index : move { id, index } et l\'ordre local suit', async () => {
      const { drop, host, labels } = await setup();
      await drop(0, 2);
      expect(host.moved).toEqual([{ id: 'a', index: 2 }]);
      expect(labels()).toEqual(['Deuxième', 'Troisième', 'Premier', 'Quatrième']);
    });

    it('même index ou hors de la liste : rien', async () => {
      const { drop, host, labels } = await setup();
      await drop(1, 1);
      await drop(1, 1, false);
      expect(host.moved).toEqual([]);
      expect(labels()).toEqual(['Premier', 'Deuxième', 'Troisième', 'Quatrième']);
    });

    it('busy ou disabled : poignées inactives (le clavier ne saisit rien)', async () => {
      for (const flag of ['busy', 'disabled'] as const) {
        TestBed.resetTestingModule();
        document.body.replaceChildren();
        const { host, fixture, handle, press, labels } = await setup();
        host[flag].set(true);
        await fixture.whenStable();
        const h = handle(0)!;
        await press(h, ' ');
        await press(h, 'ArrowDown');
        await press(h, ' ');
        expect(host.moved).toEqual([]);
        expect(labels()[0]).toBe('Premier');
      }
    });

    it('une ligne locked reste réordonnable', async () => {
      const { drop, host, handle } = await setup();
      expect(handle(1)).not.toBeNull(); // « Deuxième » est locked
      await drop(1, 0);
      expect(host.moved).toEqual([{ id: 'b', index: 0 }]);
    });
  });

  describe('CA-11 : ligne pinned', () => {
    it('pas de poignée, et aucun déplacement ne la franchit', async () => {
      const { rows, handle, press, host, labels, dropList } = await setup(base(true));
      expect(handle(3)).toBeNull();
      expect(rows().length).toBe(4);
      expect(dropList().sortPredicate(3, {} as never, dropList())).toBe(false); // place après / sur la ligne épinglée refusée
      const h = handle(2)!;
      h.focus();
      await press(h, ' ');
      await press(h, 'ArrowDown');
      await press(document.activeElement ?? h, ' ');
      await press(rows()[2].querySelector<HTMLElement>('button:not(.cdk-drag-handle), input')!, 'ArrowDown', { altKey: true });
      expect(host.moved.every((m) => m.index <= 2)).toBe(true);
      expect(labels().at(-1)).toBe('Quatrième');
    });
  });

  it('CA-12 : aucun badge « Désactivé » ; le badge locked reste', async () => {
    const { root } = await setup();
    expect(root.textContent).not.toContain('Désactivé');
    expect(root.textContent).toContain('Protégé'); // libellé listEditorLocked : à ajuster si la spec de libellés diffère
  });
});
