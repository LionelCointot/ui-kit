import { LC_LABELS_FR } from '@lionelcointot/ui-angular';
import { EventTexts } from './event-look';
import { readEvents } from './month-layout';

const item = (end: string) =>
  readEvents([{ id: 'a', title: 'Atelier', description: 'Salle bleue', start: '2026-12-16T09:00', end }]).items[0];

// WCAG 2.5.3 : le nom d'un bloc commence par ce qui y est écrit, dans le même ordre.
describe('nom d’un bloc', () => {
  const texts = new EventTexts('fr-FR', LC_LABELS_FR);

  it('dit les heures avant la description quand le bloc les écrit', () => {
    expect(texts.blockName(item('2026-12-16T10:30'), true)).toBe('Atelier, 9\u00a0h – 10\u00a0h\u00a030, Salle bleue, mercredi 16 décembre 2026');
  });

  it('dit la description d’abord quand le bloc n’écrit pas les heures', () => {
    expect(texts.blockName(item('2026-12-16T10:00'), false)).toBe('Atelier, Salle bleue, 9\u00a0h – 10\u00a0h, mercredi 16 décembre 2026');
  });
});

describe('heures et détail', () => {
  const texts = new EventTexts('fr-FR', LC_LABELS_FR);

  it('écrit les heures à la française, sans minutes nulles', () => {
    expect([texts.time('11:00'), texts.time('11:30'), texts.time('08:05')]).toEqual(['11\u00a0h', '11\u00a0h\u00a030', '8\u00a0h\u00a005']);
  });

  it('avec `detail`, le bloc l’écrit sous les heures et la description n’est que lue', () => {
    const [item] = readEvents([{ id: 'a', title: 'Visite', start: '2026-12-16T09:00', end: '2026-12-16T11:00', detail: 'Bâtiment A', description: 'Rendez-vous' }]).items;
    expect(texts.blockName(item, true)).toMatch(/^Visite, 9.h – 11.h, Bâtiment A, Rendez-vous, /);
  });
});
