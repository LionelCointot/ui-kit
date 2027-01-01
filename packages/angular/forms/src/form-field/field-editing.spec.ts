import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form, required, validate } from '@angular/forms/signals';
import { LcComboboxComponent } from '../combobox/combobox.component';
import { LcDateInputComponent } from '../date-input/date-input.component';
import { LC_DATE_PICKER } from '../date-input/date-picker-mode';
import { LcDateRangeInputComponent } from '../date-input/date-range-input.component';
import { LcFormFieldComponent } from './form-field.component';

/** Le panneau d'un champ en fait partie : pas d'erreur tant que la personne n'y compose sa réponse. */
@Component({
  imports: [FormField, LcFormFieldComponent, LcComboboxComponent, LcDateInputComponent, LcDateRangeInputComponent],
  template: `
    <lc-form-field id="person" label="Personne">
      <lc-combobox [options]="people" [displayWith]="name" [trackBy]="name" [formField]="model.person" />
    </lc-form-field>
    <lc-form-field id="day" label="Jour"><lc-date-input [formField]="model.day" /></lc-form-field>
    <lc-form-field id="period" label="Période"><lc-date-range-input [formField]="model.period" /></lc-form-field>
  `,
})
class HostComponent {
  readonly people = ['Alice', 'Bruno'];
  readonly name = (person: string) => person;
  private readonly draft = signal({ person: null as string | null, day: null as string | null, period: { from: null as string | null, to: null as string | null } });
  readonly model = form(this.draft, (path) => {
    required(path.person, { message: 'Choisissez une personne.' });
    required(path.day, { message: 'Choisissez un jour.' });
    validate(path.period, ({ value }) => (value().from ? undefined : { kind: 'required', message: 'Choisissez une période.' }));
  });
}

describe('lc-form-field : pas d’erreur tant que le panneau du champ est en cours', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [{ provide: LC_DATE_PICKER, useValue: 'calendar' }] });
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const field = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    const errors = (id: string) => field(id).querySelector('.lc-form-field__error')?.textContent?.trim() ?? '';
    return { fixture, host: fixture.componentInstance, field, errors };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('combobox : déjà quitté une fois, la saisie et la liste ouverte n’affichent rien ; Échap puis sortie, l’erreur', async () => {
    const { fixture, field, errors } = await setup();
    const input = field('person').querySelector('input')!;
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
    };
    input.focus();
    input.blur();
    await fixture.whenStable();
    expect(errors('person')).toBe('Choisissez une personne.');

    input.focus();
    await type('ali');
    expect(errors('person')).toBe('');
    const option = document.querySelector<HTMLElement>('[role="option"]')!;
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    option.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(errors('person')).toBe('');
    input.blur();
    await fixture.whenStable();
    expect(errors('person')).toBe('Choisissez une personne.');
  });

  it('combobox : Entrée sans proposition (envoi du formulaire) montre l’erreur', async () => {
    const { fixture, host, field, errors } = await setup();
    const input = field('person').querySelector('input')!;
    input.focus();
    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    host.model().markAsTouched();
    await fixture.whenStable();
    expect(errors('person')).toBe('Choisissez une personne.');
  });

  it.each([['day', 'Choisissez un jour.'], ['period', 'Choisissez une période.']])('champ de date %s : calendrier ouvert, rien ; refermé dehors, l’erreur', async (id, message) => {
    const { fixture, field, errors } = await setup();
    const button = field(id).querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
    field(id).querySelector('input')!.focus();
    button.focus();
    button.click();
    await fixture.whenStable();
    expect(errors(id)).toBe('');
    document.body.click();
    await fixture.whenStable();
    // Refermé, le focus revient au bouton : la sortie du champ suit.
    (document.activeElement as HTMLElement).blur();
    field(id).querySelector<HTMLElement>('input')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();
    expect(errors(id)).toBe(message);
  });
});
