import { TestBed } from '@angular/core/testing';
import { LcStepperComponent } from './stepper.component';

describe('LcStep.unavailable : texte d\'espaces seulement', () => {
  it('ne désactive rien et n\'affiche aucune mention', async () => {
    const fixture = TestBed.createComponent(LcStepperComponent);
    fixture.componentRef.setInput('steps', [
      { id: 'a', label: 'Etape 1', state: 'current' },
      { id: 'b', label: 'Etape 2', state: 'upcoming', unavailable: '   ' },
    ]);
    fixture.componentRef.setInput('ariaLabel', 'Progression');
    fixture.componentRef.setInput('linear', false);
    await fixture.whenStable();
    const item = (fixture.nativeElement as HTMLElement).querySelectorAll('ol > li')[1];
    expect(item.querySelector('button')).not.toBeNull();
    expect(item.querySelector('[aria-disabled]')).toBeNull();
    expect(item.querySelector('.lc-stepper__optional')).toBeNull();
  });
});
