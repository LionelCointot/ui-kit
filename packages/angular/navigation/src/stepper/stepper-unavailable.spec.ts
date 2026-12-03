/// <reference types="node" />
// Critères CA-1 à CA-5 de docs/specs/2026-12-etape-indisponible-et-selecteur-de-theme.md.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { LC_LABELS } from '@lionelcointot/ui-angular';
import { LcStep, LcStepperComponent } from './stepper.component';

// Le champ `unavailable` n'existe pas encore dans LcStep : intersection locale, sans affaiblir les assertions.
type Step = LcStep & { readonly unavailable?: string };

const base = (extra: Partial<Step> = {}): readonly Step[] => [
  { id: 'e1', label: 'Etape 1', state: 'done' },
  { id: 'e2', label: 'Etape 2', state: 'current' },
  { id: 'e3', label: 'Etape 3', state: 'upcoming', ...extra },
];

async function render(steps: readonly Step[], options: { variant?: 'default' | 'rail'; linear?: boolean } = {}) {
  const fixture = TestBed.createComponent(LcStepperComponent);
  fixture.componentRef.setInput('steps', steps);
  fixture.componentRef.setInput('ariaLabel', 'Progression');
  if (options.variant) fixture.componentRef.setInput('variant', options.variant);
  if (options.linear !== undefined) fixture.componentRef.setInput('linear', options.linear);
  const emitted: string[] = [];
  fixture.componentInstance.stepSelect.subscribe((id) => emitted.push(id));
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const item = element.querySelectorAll<HTMLElement>('ol > li')[2];
  return { element, item, emitted };
}

/** Texte lu : tout sauf les nœuds `aria-hidden`, plus l'`aria-label` d'un éventuel bouton. */
function spoken(item: HTMLElement): string {
  const read = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (node instanceof HTMLElement && node.getAttribute('aria-hidden') === 'true') return '';
    return Array.from(node.childNodes).map(read).join('');
  };
  return read(item).replace(/\s+/g, ' ').trim();
}

const stateClass = (item: HTMLElement) => Array.from(item.classList).filter((c) => c.includes('disabled'));
const ariaDisabled = (item: HTMLElement) => item.querySelector('[aria-disabled]')?.getAttribute('aria-disabled');

describe('LcStep.unavailable', () => {
  for (const linear of [false, true]) {
    it(`CA-1 : se comporte comme disabled, sans bouton, un clic n'émet rien (linear=${linear})`, async () => {
      const { item, emitted } = await render(base({ unavailable: 'Bientôt' }), { linear });
      const reference = (await render(base({ disabled: true }), { linear })).item;
      expect(item.querySelector('button')).toBeNull();
      expect(ariaDisabled(item)).toBe('true');
      expect(stateClass(item).length).toBeGreaterThan(0);
      expect(stateClass(item)).toEqual(stateClass(reference));
      item.querySelector<HTMLElement>('.lc-stepper__step')!.click();
      expect(emitted).toEqual([]);
    });
  }

  it('CA-1 : une étape déjà faite (normalement cliquable) devient non cliquable', async () => {
    const fixture = TestBed.createComponent(LcStepperComponent);
    fixture.componentRef.setInput('steps', [{ id: 'a', label: 'Etape 1', state: 'done', unavailable: 'Bientôt' }, ...base().slice(1)]);
    fixture.componentRef.setInput('ariaLabel', 'Progression');
    await fixture.whenStable();
    const first = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('ol > li')!;
    expect(first.querySelector('button')).toBeNull();
    expect(ariaDisabled(first)).toBe('true');
  });

  for (const variant of ['default', 'rail'] as const) {
    it(`CA-2 : « Bientôt » affiché dans la mention, aria-hidden, et lu (${variant})`, async () => {
      const { item } = await render(base({ unavailable: 'Bientôt' }), { variant });
      const mention = item.querySelectorAll('.lc-stepper__optional');
      expect(mention.length).toBe(1);
      expect(mention[0].textContent!.trim()).toBe('Bientôt');
      expect(mention[0].getAttribute('aria-hidden')).toBe('true');
      expect(item.querySelector('.lc-stepper__hidden')!.textContent).toContain('Bientôt');
      expect(spoken(item).match(/Bientôt/g)).toHaveLength(1);
    });
  }

  it('CA-3 : avec optional, une seule mention visible et lecture « Bientôt » puis « facultative »', async () => {
    const { item } = await render(base({ unavailable: 'Bientôt', optional: true }));
    const mention = item.querySelectorAll('.lc-stepper__optional');
    expect(mention.length).toBe(1);
    expect(mention[0].textContent!.trim()).toBe('Bientôt');
    const hidden = item.querySelector('.lc-stepper__hidden')!.textContent!;
    expect(hidden.indexOf('Bientôt')).toBeGreaterThanOrEqual(0);
    expect(hidden.indexOf(TestBed.inject(LC_LABELS).stepOptionalHidden)).toBeGreaterThan(hidden.indexOf('Bientôt'));
  });

  it('CA-3 : avec invalid, « à corriger » est lu avant « Bientôt »', async () => {
    const { item } = await render(base({ unavailable: 'Bientôt', invalid: true }));
    const hidden = item.querySelector('.lc-stepper__hidden')!.textContent!;
    expect(hidden.indexOf(TestBed.inject(LC_LABELS).stepInvalid)).toBeGreaterThanOrEqual(0);
    expect(hidden.indexOf('Bientôt')).toBeGreaterThan(hidden.indexOf(TestBed.inject(LC_LABELS).stepInvalid));
  });

  for (const unavailable of ['', undefined]) {
    it(`CA-4 : unavailable ${JSON.stringify(unavailable)} : rendu identique à une étape sans le champ`, async () => {
      for (const variant of ['default', 'rail'] as const) {
        const { element } = await render(base({ unavailable }), { variant });
        const reference = (await render(base(), { variant })).element;
        const same = (e: HTMLElement) => e.innerHTML.replace(/lc-stepper-answers-\d+/g, "id").replace(/(id|aria-controls)="[^"]*\d[^"]*"/g, "$1=\"x\"");
        expect(same(element)).toBe(same(reference));
      }
    });
  }

  it("CA-5 : story « Unavailable step » dans les stories de lc-stepper", () => {
    const stories = readFileSync(resolve(process.cwd(), 'packages/angular/navigation/src/stories/stepper.stories.ts'), 'utf8');
    expect(stories).toMatch(/name:\s*['"]Unavailable step['"]/);
  });
});
