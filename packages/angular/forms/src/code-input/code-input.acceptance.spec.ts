import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { LcCodeInputComponent, LcFormFieldComponent } from '../public-api';

// Acceptation de docs/specs/2026-12-champ-de-code.md (CA-1, 2, 4, 5, 6, 7, 10), écrite avant le code, à partir de la spec seule.
// Le navigateur (vrai presse-papiers, vraies touches, géométrie) est prouvé par tools/qa/code-input-browser.mjs.

@Component({
  imports: [LcCodeInputComponent, LcFormFieldComponent, FormField],
  template: `
    <lc-form-field label="Code à six chiffres" labelHidden>
      <lc-code-input [formField]="f.code" (touch)="touches = touches + 1" />
    </lc-form-field>
    <button type="button">Ailleurs</button>`,
})
class HostComponent {
  readonly model = signal({ code: '' });
  readonly locked = signal(false);
  readonly frozen = signal(false);
  readonly f = form(this.model, (p) => {
    required(p.code, { message: 'Code requis' });
    disabled(p.code, () => this.locked());
    readonly(p.code, () => this.frozen());
  });
  touches = 0;
}

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const keepCodeChar = (char: string) => (ALPHABET.includes(char.toUpperCase()) ? char.toUpperCase() : null);

@Component({
  imports: [LcCodeInputComponent, LcFormFieldComponent, FormField],
  template: `
    <lc-form-field label="Code de secours">
      <lc-code-input [formField]="f.code" [length]="16" [groupSize]="4" [mapChar]="mapChar" />
    </lc-form-field>`,
})
class LetterHostComponent {
  readonly model = signal({ code: '' });
  readonly f = form(this.model);
  protected readonly mapChar = keepCodeChar;
}

@Component({
  imports: [LcCodeInputComponent],
  template: `<lc-code-input [length]="length()" [groupSize]="groupSize()" />`,
})
class LengthHostComponent {
  readonly length = signal(4);
  readonly groupSize = signal<number | undefined>(undefined);
}

@Component({
  imports: [LcCodeInputComponent],
  template: `<lc-code-input [length]="3" [mapChar]="double" />`,
})
class DoubleHostComponent {
  protected readonly double = (char: string) => char + char;
}

type Fixture = ReturnType<typeof TestBed.createComponent>;

/** Pilote l'input comme le navigateur : sélection (avec ses événements), puis nouveau texte, curseur et `input`. */
function driver(fixture: Fixture) {
  const el = fixture.nativeElement as HTMLElement;
  const control = el.querySelector<HTMLElement>('lc-code-input')!;
  const input = control.querySelector<HTMLInputElement>('input.lc-code-input__field')!;
  const select = async (start: number, end = start) => {
    input.focus();
    input.setSelectionRange(start, end);
    for (const type of ['selectionchange', 'select', 'keyup']) input.dispatchEvent(new Event(type, { bubbles: true }));
    document.dispatchEvent(new Event('selectionchange'));
    await fixture.whenStable();
  };
  const edit = async (value: string, caret = value.length) => {
    input.value = value;
    input.setSelectionRange(caret, caret);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  };
  /** Frappe ou collage de `text` à la place de la sélection [at, end[. */
  const insert = async (text: string, at: number, end = at) => {
    await select(at, end);
    await edit(input.value.slice(0, at) + text + input.value.slice(end), at + text.length);
  };
  const shown = () => cells(control).map((c) => c.textContent!.trim()).join('');
  const active = () => cells(control).flatMap((c, i) => (c.classList.contains('lc-code-input__cell--active') ? [i] : []));
  return { el, control, input, select, edit, insert, shown, active };
}

async function mount(code = '') {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.model.set({ code });
  await fixture.whenStable();
  const host = fixture.componentInstance;
  return { fixture, host, model: () => host.model().code, ...driver(fixture) };
}

async function mountLetters(code = '') {
  const fixture = TestBed.createComponent(LetterHostComponent);
  fixture.componentInstance.model.set({ code });
  await fixture.whenStable();
  return { fixture, model: () => fixture.componentInstance.model().code, ...driver(fixture) };
}

const ATTRIBUTES = ['type', 'inputmode', 'autocomplete', 'autocapitalize', 'autocorrect', 'spellcheck', 'maxlength'];
const cells = (root: Element) => [...root.querySelectorAll('.lc-code-input__cell')];

describe('lc-code-input, acceptation', () => {
  it('CA-1 : un seul input, six cases cachées au lecteur d\'écran, attributs par défaut, pas de maxlength', async () => {
    const { control, input } = await mount();
    expect(control.querySelectorAll('input')).toHaveLength(1);
    const block = control.querySelector('.lc-code-input__cells')!;
    expect(block.getAttribute('aria-hidden')).toBe('true');
    expect(cells(block)).toHaveLength(6);
    expect(block.querySelectorAll('.lc-code-input__group')).toHaveLength(1);
    expect(cells(block).every((c) => c.tagName === 'SPAN' && c.textContent!.trim() === '')).toBe(true);
    expect(block.contains(input)).toBe(false);
    expect(input.closest('[aria-hidden="true"]')).toBeNull();
    expect(ATTRIBUTES.map((a) => input.getAttribute(a))).toEqual(['text', 'numeric', 'one-time-code', 'none', 'off', 'false', null]);
  });

  it('CA-1 : mapChar fournie, inputmode="text" et autocomplete="off" ; un conteneur par groupe', async () => {
    const { control, input } = await mountLetters();
    expect(ATTRIBUTES.map((a) => input.getAttribute(a))).toEqual(['text', 'text', 'off', 'none', 'off', 'false', null]);
    expect([...control.querySelectorAll('.lc-code-input__group')].map((g) => cells(g).length)).toEqual([4, 4, 4, 4]);
    expect(control.querySelectorAll('input')).toHaveLength(1);
  });

  it.each([[4, undefined, [4]], [8, undefined, [8]], [15, 5, [5, 5, 5]]] as [number, number | undefined, number[]][])(
    'CA-1 : length = %i, groupSize = %s', async (length, groupSize, groups) => {
      const fixture = TestBed.createComponent(LengthHostComponent);
      fixture.componentInstance.length.set(length);
      fixture.componentInstance.groupSize.set(groupSize);
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      expect([...el.querySelectorAll('.lc-code-input__group')].map((g) => cells(g).length)).toEqual(groups);
      expect(cells(el)).toHaveLength(length);
      expect(el.querySelectorAll('input')).toHaveLength(1);
    });

  // [départ, curseur, fin de sélection]
  it.each(['123456', '123 456', '123-456'])('CA-2 : coller « %s » donne 123456, champ vide, partiel ou plein, curseur n\'importe où', async (pasted) => {
    for (const [start, at, end] of [['', 0], ['12', 0], ['12', 1], ['12', 2], ['999999', 0], ['999999', 3], ['999999', 6], ['123000', 0], ['999999', 0, 6]] as [string, number, number?][]) {
      const { fixture, input, insert, model, shown } = await mount(start);
      await insert(pasted, at, end ?? at);
      expect([start, at, input.value, model(), shown()]).toEqual([start, at, '123456', '123456', '123456']);
      fixture.destroy();
    }
  });

  it.each([[5, '654321'], [2, '345678']])('CA-2 : « 123456 », case %i (depuis 0) sélectionnée, coller « %s » remplace tout', async (cell, pasted) => {
    const { input, insert, model } = await mount('123456');
    await insert(pasted, cell, cell + 1);
    expect([input.value, model()]).toEqual([pasted, pasted]);
  });

  it.each([
    ['tirets', 'abcd-efgh\u2013jkmn\u2011pqrs'],
    ['espaces', 'abcd efgh\u00a0jkmn\u202fpqrs'],
    ['espace fine et tabulation', '\tabcd\u2009efgh\tjkmn pqrs '],
  ])('CA-2 : U2, collage avec %s', async (_, pasted) => {
    const { input, insert, model, shown } = await mountLetters();
    await insert(pasted, 0);
    expect([input.value, model(), shown()]).toEqual(Array(3).fill('ABCDEFGHJKMNPQRS'));
  });

  it('CA-4 : code plein, 3e signe sélectionné, taper 9 le remplace, la 4e case devient active', async () => {
    const { input, insert, model, active, select } = await mount('123456');
    await insert('9', 2, 3);
    expect([input.value, model()]).toEqual(['129456', '129456']);
    expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3]);
    await select(3);
    expect(active()).toEqual([3]);
  });

  it('CA-4 : curseur au milieu sans sélection, un signe remplace le suivant', async () => {
    const { input, insert, model } = await mount('123456');
    await insert('9', 2);
    expect([input.value, model(), input.selectionStart]).toEqual(['129456', '129456', 3]);
  });

  it('CA-4 : « 113456 », curseur 1, taper « 1 » : inchangé, curseur 2', async () => {
    const { input, insert, model } = await mount('113456');
    await insert('1', 1);
    expect([input.value, model(), input.selectionStart, input.selectionEnd]).toEqual(['113456', '113456', 2, 2]);
  });

  it('CA-4 : un signe refusé tapé sur une case sélectionnée ne change ni la valeur ni la sélection', async () => {
    const { input, insert, model } = await mount('123456');
    await insert('a', 2, 3);
    expect([input.value, model(), input.selectionStart, input.selectionEnd]).toEqual(['123456', '123456', 2, 3]);
  });

  it('CA-4 : Retour arrière au milieu puis un chiffre corrige', async () => {
    const { input, select, edit, insert, model } = await mount('123456');
    await select(3);
    await edit('12456', 2);
    expect(model()).toBe('12456');
    expect(input.selectionStart).toBe(2);
    await insert('7', 2);
    expect(input.value).toBe('127456');
    expect(model()).toBe('127456');
    expect(input.selectionStart).toBe(3);
  });

  it('CA-4 : un chiffre de trop à la fin et une lettre sans sélection sont ignorés', async () => {
    const { input, insert, model } = await mount('123456');
    for (const [text, at] of [['7', 6], ['a', 6], ['a', 3], ['a', 0]] as [string, number][]) {
      await insert(text, at);
      expect([text, at, input.value, model(), input.selectionStart]).toEqual([text, at, '123456', '123456', at]);
    }
  });

  it('CA-5 : « a » devient « A » à la frappe comme au collage', async () => {
    const { input, insert, model, shown } = await mountLetters();
    await insert('a', 0);
    expect([input.value, model(), shown()]).toEqual(['A', 'A', 'A']);
    await insert('bc', 1);
    expect([input.value, model()]).toEqual(['ABC', 'ABC']);
  });

  it('CA-5 : « 0 », « O », « 1 », « I », « L » refusés en U2, sans message', async () => {
    const { el, control, input, insert, model, shown } = await mountLetters('AB');
    for (const char of ['0', 'O', 'o', '1', 'I', 'i', 'L', 'l']) {
      await insert(char, 2);
      expect([char, input.value, model(), shown()]).toEqual([char, 'AB', 'AB', 'AB']);
    }
    await insert('0O1ILcd', 2);
    expect([input.value, model()]).toEqual(['ABCD', 'ABCD']);
    expect(el.querySelector('.lc-form-field__errors')).toBeNull();
    expect(control.classList).not.toContain('lc-code-input--invalid');
  });

  it('CA-5 : valeur venue du modèle filtrée par mapChar et coupée, modèle non réécrit', async () => {
    const stored = 'a0b-c d'.padEnd(30, '2');
    const { input, model, shown } = await mountLetters(stored);
    expect([input.value, shown()]).toEqual(Array(2).fill('ABCD222222222222'));
    expect(model()).toBe(stored);
  });

  it('CA-5 : un résultat de plusieurs signes est réduit au premier', async () => {
    const fixture = TestBed.createComponent(DoubleHostComponent);
    await fixture.whenStable();
    const { input, insert } = driver(fixture);
    await insert('ab', 0);
    expect(input.value).toBe('ab');
  });

  it('CA-6 : au focus, une seule case active, celle du curseur (la dernière si plein) ; aucune sans focus', async () => {
    const { fixture, input, select, active } = await mount('12');
    expect(active()).toEqual([]);
    await select(2);
    expect(active()).toEqual([2]);
    await select(0);
    expect(active()).toEqual([0]);
    fixture.componentInstance.model.set({ code: '123456' });
    await fixture.whenStable();
    await select(6);
    expect(active()).toEqual([5]);
    await select(3);
    expect(active()).toEqual([3]);
    input.blur();
    await fixture.whenStable();
    expect(active()).toEqual([]);
  });

  it('CA-7 : libellé relié, un seul champ nommé, requis ; erreur et touch après la sortie du champ', async () => {
    const { fixture, el, control, input, host, edit } = await mount();
    const label = el.querySelector('label')!;
    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.id).not.toBe('');
    expect(label.textContent).toContain('Code à six chiffres');
    expect(control.querySelectorAll('input, select, textarea, button, [tabindex]')).toHaveLength(1);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(control.classList).not.toContain('lc-code-input--invalid');
    expect(host.touches).toBe(0);

    input.focus();
    input.blur();
    await fixture.whenStable();
    const errors = el.querySelector('.lc-form-field__errors')!;
    expect(errors.textContent).toContain('Code requis');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(errors.id);
    expect(control.classList).toContain('lc-code-input--invalid');
    expect(host.touches).toBe(1);
    expect(host.f.code().touched()).toBe(true);

    await edit('123456');
    expect(control.classList).not.toContain('lc-code-input--invalid');
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('CA-7 : disabled et readonly viennent du formulaire', async () => {
    const { fixture, input, host } = await mount('123456');
    expect([input.disabled, input.readOnly]).toEqual([false, false]);
    host.locked.set(true);
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    host.locked.set(false);
    host.frozen.set(true);
    await fixture.whenStable();
    expect([input.disabled, input.readOnly]).toEqual([false, true]);
  });

  it('CA-7 : la valeur du modèle va et vient ; venue du modèle, elle est affichée filtrée sans le réécrire', async () => {
    const { fixture, input, host, edit, model } = await mount('12');
    expect(input.value).toBe('12');
    await edit('123');
    expect(model()).toBe('123');
    host.model.set({ code: '12a-34 567890' });
    await fixture.whenStable();
    expect(input.value).toBe('123456');
    expect(model()).toBe('12a-34 567890');
  });

  it.each([['', '654321'], ['12', '654321'], ['999999', '654321'], ['', '654 321']])(
    'CA-10 : remplissage automatique d\'un bloc (champ « %s », valeur « %s ») : le modèle suit', async (start, filled) => {
      const { input, edit, model } = await mount(start);
      await edit(filled);
      expect(input.value).toBe('654321');
      expect(model()).toBe('654321');
    });
});
