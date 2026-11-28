import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcCardComponent } from './card.component';
import { LcCardHeaderComponent } from './card-header.component';

@Component({
  imports: [LcCardComponent, LcCardHeaderComponent],
  template: `<lc-card collapsible [(expanded)]="open"><lc-card-header title="Titre" /><p>Contenu</p></lc-card>`,
})
class HostComponent {
  open = true;
}

describe('lc-card repliable : états du corps', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, body: () => el.querySelector('.lc-card__body')!, button: () => el.querySelector<HTMLButtonElement>('.lc-card-header__toggle')! };
  };

  it('replié : le corps reste dans le DOM (sans hidden), classe d\'ouverture retirée, aria-controls valide', async () => {
    const { fixture, el, body, button } = await setup();
    expect(body().classList.contains('lc-collapse--open')).toBe(true);
    button().click();
    await fixture.whenStable();
    expect(body().classList.contains('lc-collapse--open')).toBe(false);
    expect(body().hasAttribute('hidden')).toBe(false);
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector(`#${button().getAttribute('aria-controls')}`)).toBe(body());
    expect(el.querySelector('.lc-card-header__chevron')!.classList.contains('lc-card-header__chevron--open')).toBe(false);
  });

  it('une carte non repliable est toujours ouverte', async () => {
    const fixture = TestBed.createComponent(LcCardComponent);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.lc-card__body').classList.contains('lc-collapse--open')).toBe(true);
  });
});
