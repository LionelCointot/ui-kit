import { TestBed } from '@angular/core/testing';
import { LcCodeSelection, editCode, mapCode } from './code-edit';
import { LcCodeInputComponent } from './code-input.component';

const digits = (char: string) => (/\d/.test(char) ? char : null);
const letters = (char: string) => (/[a-z]/i.test(char) ? char.toUpperCase() : null);

describe('editCode (§3.3)', () => {
  const edit = (previous: string, raw: string, caret: number, selection: LcCodeSelection | null = null) =>
    editCode(previous, raw, caret, 6, digits, selection);
  const at = (start: number, end = start) => ({ start, end });

  it('retire les signes refusés, le curseur reste après les signes insérés', () => {
    expect(edit('', '123-456', 7)).toEqual({ value: '123456', start: 6, end: 6 });
    expect(mapCode('ab-c d', letters)).toBe('ABCD');
  });

  it('rien que des refusés : ancienne valeur et ancienne sélection ; une suppression reste une suppression', () => {
    expect(edit('123456', '12O456', 3, at(2, 3))).toEqual({ value: '123456', start: 2, end: 3 });
    expect(edit('123456', '123a456', 4)).toEqual({ value: '123456', start: 3, end: 3 });
    expect(edit('123456', '12456', 2, at(2, 3))).toEqual({ value: '12456', start: 2, end: 2 });
  });

  it('un code entier collé dans un champ partiel ou plein remplace tout', () => {
    expect(edit('12', '1123 4562', 8, at(1)).value).toBe('123456');
    expect(edit('123456', '12345654321', 11, at(5, 6)).value).toBe('654321');
    expect(edit('123456', '12345678456', 8, at(2, 3)).value).toBe('345678');
    expect(edit('123456', '123456123456', 6, at(0)).value).toBe('123456');
  });

  it('plein, les signes insérés écrasent les suivants et le dépassement est ignoré', () => {
    expect(edit('123456', '1293456', 3, at(2))).toEqual({ value: '129456', start: 3, end: 3 });
    expect(edit('113456', '1113456', 2, at(1))).toEqual({ value: '113456', start: 2, end: 2 });
    expect(edit('123456', '1234567', 7, at(6)).value).toBe('123456');
  });

  it('dépassement : seuls les signes en trop juste après le curseur sont retirés', () => {
    expect(edit('123456', '17890456', 5, at(1, 3)).value).toBe('178906');
    expect(edit('123456', '1239456', 4, at(0)).value).toBe('123956');
  });

  it('pendant une composition, supprimer un signe admis reste une suppression', () => {
    expect(editCode('AB', 'AO', 2, 6, letters, at(3)).value).toBe('AO');
    expect(editCode('AB', 'AO', 2, 6, (char) => (char === 'O' ? null : letters(char)), at(3)).value).toBe('A');
  });

  it('sélection remplacée', () => {
    expect(edit('123456', '19456', 2, at(1, 3)).value).toBe('19456');
    expect(edit('123456', '1987656', 6, at(1, 5)).value).toBe('198765');
  });
});

describe('LcCodeInputComponent', () => {
  function setup(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(LcCodeInputComponent);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const cells = () => [...host.querySelectorAll('.lc-code-input__cell')];
    const marked = (state: string) => cells().flatMap((cell, index) => (cell.classList.contains(`lc-code-input__cell--${state}`) ? [index] : []));
    return { fixture, host, field: host.querySelector('input')!, cells, marked };
  }

  it('montre les signes de la valeur filtrée par groupes, sans réécrire le modèle', () => {
    const { fixture, host, cells } = setup({ value: 'ab-cd efg', length: 6, groupSize: 4, mapChar: letters });
    expect([...host.querySelectorAll('.lc-code-input__group')].map((group) => group.children.length)).toEqual([4, 2]);
    expect(cells().map((cell) => cell.textContent)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(fixture.componentInstance.value()).toBe('ab-cd efg');
  });

  it('avec mapChar : clavier texte, sans remplissage de code à usage unique', () => {
    const { field } = setup({ mapChar: letters });
    expect([field.getAttribute('inputmode'), field.getAttribute('autocomplete')]).toEqual(['text', 'off']);
  });

  it('tout sélectionner teinte les cases remplies, sans focus aucune', () => {
    const { fixture, field, marked } = setup({ value: '123' });
    field.focus();
    field.select();
    document.dispatchEvent(new Event('selectionchange'));
    fixture.detectChanges();
    expect(marked('selected')).toEqual([0, 1, 2]);
    field.blur();
    fixture.detectChanges();
    expect(marked('selected')).toEqual([]);
  });

  it('une valeur venue du modèle resynchronise la case active et la teinte', async () => {
    const { fixture, field, marked } = setup({ value: '123456' });
    field.focus();
    field.select();
    document.dispatchEvent(new Event('selectionchange'));
    fixture.detectChanges();
    fixture.componentRef.setInput('value', '');
    await fixture.whenStable();
    expect(marked('selected')).toEqual([]);
    expect(marked('active')).toEqual([0]);
  });

  it('un code déposé à la souris, resté sélectionné, remplace tout', () => {
    const { fixture, field } = setup({ value: '12' });
    field.focus();
    field.value = '12654 321';
    field.setSelectionRange(2, 9);
    field.dispatchEvent(new InputEvent('input', { inputType: 'insertFromDrop' }));
    expect(fixture.componentInstance.value()).toBe('654321');
  });

  it('ne réécrit pas le champ pendant une composition, seulement à la fin', () => {
    const { fixture, field, cells } = setup({ mapChar: letters });
    field.value = 'ab-';
    field.dispatchEvent(new InputEvent('input', { isComposing: true }));
    fixture.detectChanges();
    expect(field.value).toBe('ab-');
    expect(fixture.componentInstance.value()).toBe('AB');
    expect(cells()[1].textContent).toBe('B');
    field.dispatchEvent(new CompositionEvent('compositionend'));
    fixture.detectChanges();
    expect(field.value).toBe('AB');
  });
});

describe('LcCodeInputComponent : fullWidth', () => {
  async function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(LcCodeInputComponent);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { host, cells: host.querySelector<HTMLElement>('.lc-code-input__cells')! };
  }

  it('absent par défaut ; l’attribut seul suffit à l’activer', async () => {
    expect((await render({})).host.classList).not.toContain('lc-code-input--full-width');
    expect((await render({ fullWidth: '' })).host.classList).toContain('lc-code-input--full-width');
  });

  it('dit à la feuille si les groupes sont égaux, et les tailles', async () => {
    const even = await render({ length: 8, groupSize: 4 });
    const uneven = await render({ length: 8, groupSize: 3 });
    expect(even.cells.classList).toContain('lc-code-input__cells--even');
    expect(uneven.cells.classList).not.toContain('lc-code-input__cells--even');
    expect(uneven.cells.style.getPropertyValue('--_size')).toBe('3');
    expect(uneven.cells.lastElementChild!.getAttribute('style')).toContain('--_n: 2');
  });
});
