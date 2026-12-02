import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import type { LcDateInterval } from './date-interval';
import { LcDateInputComponent } from './date-input.component';
import { LcDateRangeInputComponent } from './date-range-input.component';
import { LC_DATE_PICKER } from './date-picker-mode';

@Component({
  imports: [LcDateInputComponent, LcDateRangeInputComponent],
  template: `
    <lc-date-input ariaLabel="Date" [(value)]="date" />
    <lc-date-range-input ariaLabel="Période" [(value)]="range" />
  `,
})
class HostComponent {
  readonly date = signal<string | null>(null);
  readonly range = signal<LcDateInterval>({ from: null, to: null });
}

const panels = () => [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container lc-calendar-panel')];

// Caractérisation de J1g (T0) : comportement de main, à garder après le contrôleur de panneau partagé.
describe('champ simple puis champ période, ouverts l’un après l’autre (mode calendrier)', () => {
  afterEach(() => {
    document.body.replaceChildren();
    TestBed.resetTestingModule();
  });

  it('ouvrir la période referme le panneau du champ simple : un seul panneau, celui de la période, qui prend le focus', async () => {
    const viewport = new BehaviorSubject({ matches: true, breakpoints: { '(min-width: 640px)': true, '(min-width: 840px)': true } });
    TestBed.configureTestingModule({ providers: [{ provide: LC_DATE_PICKER, useValue: 'calendar' }, { provide: BreakpointObserver, useValue: { observe: () => viewport, isMatched: () => false } }] });
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const single = el.querySelector<HTMLButtonElement>('lc-date-input button')!;
    const range = el.querySelector<HTMLButtonElement>('.lc-date-range-input__button')!;

    single.click();
    await fixture.whenStable();
    expect(panels().map((p) => p.classList.contains('lc-calendar--range'))).toEqual([false]);
    expect(single.getAttribute('aria-expanded')).toBe('true');

    range.click();
    await fixture.whenStable();
    await fixture.whenStable();
    expect(panels().map((p) => p.classList.contains('lc-calendar--range'))).toEqual([true]);
    expect(single.getAttribute('aria-expanded')).toBe('false');
    expect(range.getAttribute('aria-expanded')).toBe('true');
    expect(panels()[0].contains(document.activeElement)).toBe(true);

    range.click();
    await fixture.whenStable();
    expect(panels()).toHaveLength(0);
    expect(document.activeElement).toBe(range);
  });
});
