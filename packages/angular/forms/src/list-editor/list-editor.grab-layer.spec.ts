import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcListEditorComponent, LcListEditorItem } from './list-editor.component';

const items: LcListEditorItem[] = [
  { id: 'a', label: 'Premier', active: true },
  { id: 'b', label: 'Occupé', active: true, busy: true },
  { id: 'p', label: 'Autre', active: true, pinned: true },
];

describe('lc-list-editor : couche de saisie de la tuile', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(LcListEditorComponent);
    fixture.componentRef.setInput('ariaLabel', 'Liste');
    fixture.componentRef.setInput('items', items);
    await fixture.whenStable();
    const layer = (id: string) => (fixture.nativeElement as HTMLElement).querySelector(`[data-id="${id}"] .lc-list-editor__grab`);
    return { fixture, layer };
  }

  it('présente (aria-hidden) sur une ligne qui glisse, absente sur une ligne occupée ou épinglée', async () => {
    const { layer } = await setup();
    expect(layer('a')?.getAttribute('aria-hidden')).toBe('true');
    expect(layer('b')).toBeNull();
    expect(layer('p')).toBeNull();
  });

  it('absente pendant le renommage, de retour après', async () => {
    const { fixture, layer } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>('[data-id="a"] [data-command="rename"]')!.click();
    await fixture.whenStable();
    expect(layer('a')).toBeNull();
    root.querySelector<HTMLElement>('[data-id="a"] .lc-list-editor__edit-input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(layer('a')).not.toBeNull();
  });
});
