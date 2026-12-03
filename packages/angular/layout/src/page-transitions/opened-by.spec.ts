import { OPENED_BY_MAX, rememberOpener } from './page-transitions.directive';

describe('rememberOpener : mémoire des liens d\'origine bornée', () => {
  it('garde les plus récentes entrées et oublie la plus ancienne au-delà de la borne', () => {
    const map = new Map<string, string>();
    for (let i = 0; i <= OPENED_BY_MAX; i += 1) rememberOpener(map, `/page-${i}`, `/lien-${i}`);
    expect(map.size).toBe(OPENED_BY_MAX);
    expect(map.has('/page-0')).toBe(false);
    expect(map.get(`/page-${OPENED_BY_MAX}`)).toBe(`/lien-${OPENED_BY_MAX}`);
  });

  it('une page revisitée repasse parmi les plus récentes', () => {
    const map = new Map<string, string>();
    for (let i = 0; i < OPENED_BY_MAX; i += 1) rememberOpener(map, `/page-${i}`, `/lien-${i}`);
    rememberOpener(map, '/page-0', '/autre');
    rememberOpener(map, '/nouvelle', '/lien');
    expect(map.get('/page-0')).toBe('/autre');
    expect(map.has('/page-1')).toBe(false);
  });
});
