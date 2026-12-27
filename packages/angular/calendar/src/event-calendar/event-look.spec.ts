import { LC_LABELS_FR } from '@lionelcointot/ui-angular';
import { EventTexts } from './event-look';
import { readEvents } from './month-layout';

const item = (end: string) =>
  readEvents([{ id: 'a', title: 'Atelier', description: 'Salle bleue', start: '2026-12-16T09:00', end }]).items[0];

// WCAG 2.5.3 : le nom d'un bloc commence par ce qui y est écrit, dans le même ordre.
describe('nom d’un bloc', () => {
  const texts = new EventTexts('fr-FR', LC_LABELS_FR);

  it('dit les heures avant la description quand le bloc les écrit', () => {
    expect(texts.blockName(item('2026-12-16T10:30'), true)).toBe('Atelier, 09:00 – 10:30, Salle bleue, mercredi 16 décembre 2026');
  });

  it('dit la description d’abord quand le bloc n’écrit pas les heures', () => {
    expect(texts.blockName(item('2026-12-16T10:00'), false)).toBe('Atelier, Salle bleue, 09:00 – 10:00, mercredi 16 décembre 2026');
  });
});
