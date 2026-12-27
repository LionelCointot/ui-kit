// Acceptation de docs/specs/2026-12-zone-de-fichier-cliquable.md : CA-4, CA-5, CA-8 (les critères N sont dans tools/qa/file-upload-browser.mjs).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcFileUploadComponent, LcFileUploadItem, LcFileUploadRejection } from './file-upload.component';

const item = (id: string): LcFileUploadItem => ({ id, name: `${id}.pdf`, size: 1500, status: 'done' });
const fileList = (files: File[]): FileList => files.slice() as unknown as FileList;

async function setup(inputs: Record<string, unknown> = {}) {
  const fixture: ComponentFixture<LcFileUploadComponent> = TestBed.createComponent(LcFileUploadComponent);
  for (const [name, value] of Object.entries({ ariaLabel: 'Pièces', ...inputs })) fixture.componentRef.setInput(name, value);
  const added: File[][] = [];
  const rejected: LcFileUploadRejection[][] = [];
  fixture.componentInstance.filesAdded.subscribe((files) => added.push(files));
  fixture.componentInstance.rejected.subscribe((files) => rejected.push(files));
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const q = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T & HTMLElement>(selector)!;
  return {
    fixture, root, added, rejected,
    button: () => q<HTMLButtonElement>('.lc-file-upload__choose'),
    native: () => q<HTMLInputElement>('input[type=file]'),
    removeButtons: () => Array.from(root.querySelectorAll<HTMLButtonElement>('.lc-file-upload__row > button')),
    set: async (name: string, value: unknown) => { fixture.componentRef.setInput(name, value); await fixture.whenStable(); },
  };
}

/** Glisser de fichiers sur le bouton, qui est la zone : l'événement remonte jusqu'à l'écouteur, où qu'il soit posé. */
function drag(target: HTMLElement, type: string, files: File[] = []) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files: fileList(files), dropEffect: 'copy' } });
  target.dispatchEvent(event);
}
const name = (button: HTMLElement) => (button.getAttribute('aria-label') ?? button.textContent!).replace(/\s+/g, ' ').trim();
const text = (element: HTMLElement) => element.textContent!.replace(/\s+/g, ' ').trim();

describe('Zone de fichier cliquable (acceptation)', () => {
  afterEach(() => document.body.replaceChildren());

  it.each([[false, 'Choisir un fichier'], [true, 'Choisir des fichiers']])('CA-4 sans chooseText (multiple %s) : texte et nom « %s »', async (multiple, label) => {
    const { button } = await setup({ multiple });
    expect(text(button())).toBe(label);
    expect(name(button())).toBe(label);
  });

  it.each([[false], [true]])('CA-4 chooseText remplace le texte et le nom du bouton (multiple %s), et peut changer', async (multiple) => {
    const { button, set } = await setup({ multiple, chooseText: 'Joindre des photos' });
    expect(text(button())).toBe('Joindre des photos');
    expect(name(button())).toBe('Joindre des photos');
    await set('chooseText', 'Joindre un devis');
    expect(text(button())).toBe('Joindre un devis');
  });

  it('CA-4 (spec §1) un seul texte dans la zone : la phrase « Glissez vos fichiers ici, ou » a disparu', async () => {
    const { root } = await setup({ multiple: true });
    expect(root.textContent).not.toContain('Glissez');
  });

  it('spec §1 (API) chooseIcon vaut « paperclip » par défaut', async () => {
    const { fixture } = await setup();
    expect((fixture.componentInstance as unknown as { chooseIcon: () => string }).chooseIcon()).toBe('paperclip');
  });

  it('CA-5 limite atteinte : zone inactive (atteignable), texte de limite lié, ni clic ni fichier accepté', async () => {
    const { root, button, native, added, rejected, fixture } = await setup({ maxFiles: 2, items: [item('a'), item('b')] });
    const limit = root.querySelector<HTMLElement>('.lc-file-upload__limit')!;
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().disabled).toBe(false);
    expect(button().getAttribute('aria-describedby')!.split(' ')).toContain(limit.id);
    expect(text(limit)).toContain('2 fichiers');
    const click = vi.spyOn(native(), 'click');
    button().click();
    expect(click).not.toHaveBeenCalled();
    drag(button(), 'dragover');
    await fixture.whenStable();
    expect(text(button())).not.toContain('Relâcher');
    const file = new File(['x'], 'c.pdf');
    drag(button(), 'drop', [file]);
    expect(added).toEqual([]);
    expect(rejected).toEqual([[{ file, reason: 'count' }]]);
  });

  it('CA-5 désactivé : ni clic ni dépôt', async () => {
    const { button, native, added, fixture } = await setup({ disabled: true });
    expect(button().disabled).toBe(true);
    const click = vi.spyOn(native(), 'click');
    button().click();
    drag(button(), 'dragover');
    await fixture.whenStable();
    expect(text(button())).not.toContain('Relâcher');
    drag(button(), 'drop', [new File(['x'], 'a.pdf')]);
    expect(click).not.toHaveBeenCalled();
    expect(added).toEqual([]);
  });

  // « Dans les deux ordres » : jsdom n'a qu'un ordre ; les deux largeurs réelles sont dans le script navigateur.
  it.each([
    ['la suivante', ['a', 'b', 'c'], 1, 'c'],
    ['la précédente', ['a', 'b', 'c'], 2, 'b'],
    ['le bouton', ['a'], 0, null],
  ])('CA-8 après un retrait, le focus va à %s', async (_name, ids, index, expected) => {
    const { button, removeButtons, set } = await setup({ items: ids.map(item) });
    removeButtons()[index].focus();
    removeButtons()[index].click();
    await set('items', ids.filter((_, i) => i !== index).map(item));
    const target = expected ? removeButtons().find((b) => b.getAttribute('aria-label') === `Retirer ${expected}.pdf`) : button();
    expect(document.activeElement).toBe(target);
  });
});
