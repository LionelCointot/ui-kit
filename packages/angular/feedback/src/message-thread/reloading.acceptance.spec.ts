import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LcMessageThreadComponent } from './message-thread.component';
import type { LcThreadMessage } from './message-thread.model';

// Spec 2026-12-reflet-rechargement, CA-1 : le texte des bulles porte `lc-reloading__value` en stale, jamais autrement.
const messages: LcThreadMessage[] = [{ id: '1', authorId: 'a', authorName: 'Alice', mine: false, sentAt: new Date(2026, 10, 18, 9, 0).toISOString(), text: 'Bonjour Alice' }];
async function set(fixture: ComponentFixture<unknown>, inputs: Record<string, unknown>) {
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
}

describe('reflet de rechargement : lc-message-thread', () => {
  it('pose la classe sur le texte des bulles en stale, la retire ensuite', async () => {
    const fixture = TestBed.createComponent(LcMessageThreadComponent);
    await set(fixture, { messages });
    const host = fixture.nativeElement as HTMLElement;
    const text = () => host.querySelector('.lc-message-thread__text')!;
    expect(text().classList).not.toContain('lc-reloading__value');
    await set(fixture, { stale: true });
    expect(host.classList).toContain('lc-reloading');
    expect(text().classList).toContain('lc-reloading__value');
    await set(fixture, { stale: false });
    expect(host.querySelector('.lc-reloading__value')).toBeNull();
  });
});
