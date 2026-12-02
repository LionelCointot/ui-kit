// Tests d'acceptation J1f-1, CA-1 (O1) : `lc-number-input` et son entrée `format`. Écrits depuis la spec seule.
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcNumberInputComponent } from './number-input.component';

@Component({
  imports: [LcNumberInputComponent],
  template: `
    <lc-number-input format="money" [(value)]="amount" ariaLabel="Montant" />
    <lc-number-input format="percent" [(value)]="rate" ariaLabel="Taux" />
    <lc-number-input [(value)]="months" ariaLabel="Durée" unit="mois" showStepper [min]="1" [max]="3" />
    <lc-number-input format="money" [(value)]="ignored" ariaLabel="Ignoré" unit="mois" showStepper />
  `,
})
class FormatHostComponent {
  readonly amount = signal<number | null>(250000);
  readonly rate = signal<number | null>(3.5);
  readonly months = signal<number | null>(2);
  readonly ignored = signal<number | null>(10);
}

describe('CA-1 [J1f-1] lc-number-input format', () => {
  afterEach(() => vi.restoreAllMocks());

  async function setup() {
    const fixture = TestBed.createComponent(FormatHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const field = (label: string) => root.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    const unit = (label: string) => field(label).closest('lc-number-input')!.querySelector('.lc-field__unit')?.textContent?.trim();
    const steppers = (label: string) => field(label).closest('lc-number-input')!.querySelectorAll('.lc-field__step');
    return { fixture, field, unit, steppers };
  }

  it('CA-1 [J1f-1] format="money" : « 250 000 », unité « € », 2 décimales à la sortie du champ', async () => {
    const { fixture, field, unit } = await setup();
    const input = field('Montant');
    expect(input.value.replace(/\s/g, ' ')).toBe('250 000');
    expect(unit('Montant')).toBe('€');
    input.dispatchEvent(new Event('focus'));
    input.value = '1.234,5';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.amount()).toBe(1234.5);
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(input.value.replace(/\s/g, ' ')).toBe('1 234,50');
  });

  it('CA-1 [J1f-1] format="percent" : unité « % », 2 décimales, flèche haut = + 0,05', async () => {
    const { fixture, field, unit } = await setup();
    const input = field('Taux');
    expect(input.value).toBe('3,50');
    expect(unit('Taux')).toBe('%');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await fixture.whenStable();
    expect(fixture.componentInstance.rate()).toBe(3.55);
  });

  it('CA-1 [J1f-1] format par défaut « number » : 0 décimale, unité et boutons demandés, aucun symbole de devise', async () => {
    const { fixture, field, unit, steppers } = await setup();
    expect(field('Durée').value).toBe('2');
    expect(unit('Durée')).toBe('mois');
    const [, increase] = Array.from(steppers('Durée')) as HTMLButtonElement[];
    increase.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.months()).toBe(3);
    expect(increase.disabled).toBe(true);
  });

  it('CA-1 [J1f-1] format="money" : `unit` est ignoré (l\'unité reste « € ») et `showStepper` aussi (aucun bouton − ni +)', async () => {
    const { field, unit, steppers } = await setup();
    expect(field('Ignoré').value).not.toBe('');
    expect(unit('Ignoré')).toBe('€');
    expect(steppers('Ignoré')).toHaveLength(0);
  });

  it('CA-1 [J1f-1] une entrée sans objet pour le format déclenche un avertissement en développement, pas une exception', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup();
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((m) => m.includes('lc-number-input') && m.includes('unit'))).toBe(true);
    expect(messages.some((m) => m.includes('lc-number-input') && m.includes('showStepper'))).toBe(true);
  });

  it('CA-1 [J1f-1] un format valide ne déclenche aucun avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(LcNumberInputComponent);
    fixture.componentRef.setInput('format', 'percent');
    fixture.componentRef.setInput('ariaLabel', 'Taux');
    await fixture.whenStable();
    expect(warn).not.toHaveBeenCalled();
  });
});
