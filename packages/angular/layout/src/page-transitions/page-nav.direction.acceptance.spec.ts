import { type LcNavHistory, type LcNavStepInput, lcNavStep, lcPathLevel } from './page-nav.direction';

// Sens d'une navigation (docs/specs/2027-01-sens-des-pages-et-arrivee.md, CA-1 à CA-4 ; remplace le calcul par le niveau de 2026-12-mouvement-v2 §5.4.3, CA-32).
// Le sens vient du geste, jamais de l'adresse : un lien ou un bouton du contenu avance ; un retour recule ; une entrée du menu ou un onglet change de rubrique, de côté.
//   step.by : `section` (menu, onglet), `back` (retour qui nomme sa page), absent (lien, bouton, code)
//   direction : 'none' | 'forward' | 'back' | 'side' ; lateral : null = en profondeur, sinon -1 | 0 | 1 = de côté, selon l'ordre des rubriques (0 : ordre inconnu, fondu)
const push = (url: string): LcNavStepInput => ({ url, trigger: 'imperative' });
const menu = (url: string): LcNavStepInput => ({ url, trigger: 'imperative', by: 'section' });
const up = (url: string): LcNavStepInput => ({ url, trigger: 'imperative', by: 'back' });
const pop = (url: string): LcNavStepInput => ({ url, trigger: 'popstate' });
const replace = (url: string): LcNavStepInput => ({ url, trigger: 'imperative', replace: true });
const ORDER = ['/coproprietes', '/demandes', '/aide'];

/** Joue les étapes et rend chaque mouvement (`forward`, `back`, `side 1`, `back -1`…), plus la pile finale. */
function run(steps: LcNavStepInput[], order: readonly string[] = ORDER) {
  let history: LcNavHistory = { urls: [], index: -1 };
  const moves: string[] = [];
  for (const step of steps) {
    const next = lcNavStep(history, step, order);
    moves.push(next.lateral === null ? next.direction : `${next.direction} ${next.lateral}`);
    history = next.history;
  }
  return { moves, history };
}

describe('lcPathLevel', () => {
  it.each([['/credit', 1], ['/credit/detail', 2], ['/credit/detail/7', 3], ['/credit/detail?x=1#haut', 2], ['/', 1]])('%s : niveau %i', (url, level) => {
    expect(lcPathLevel(url)).toBe(level);
  });
});

describe('CA-1 : un lien ou un bouton du contenu avance, toujours', () => {
  it('premier affichage : aucun mouvement', () => {
    const { moves, history } = run([push('/coproprietes/str_x')]);
    expect(moves).toEqual(['none']);
    expect(history).toEqual({ urls: ['/coproprietes/str_x'], index: 0 });
  });
  it('d\'une copropriété à ses demandes (adresse moins profonde) : avancer ; en revenir : reculer', () => {
    expect(run([push('/coproprietes/str_x'), push('/demandes'), pop('/coproprietes/str_x')]).moves).toEqual(['none', 'forward', 'back']);
  });
  it('l\'inverse, des demandes à une copropriété (plus profonde) : avancer ; en revenir : reculer', () => {
    expect(run([push('/demandes'), push('/coproprietes/str_x'), pop('/demandes')]).moves).toEqual(['none', 'forward', 'back']);
  });
  it.each([['rubrique plus bas', '/coproprietes', '/demandes'], ['rubrique plus haut', '/aide', '/coproprietes'], ['page voisine', '/demandes/1', '/demandes/2'], ['page qui contient celle-ci', '/demandes/1', '/demandes'], ['rubrique inconnue', '/demandes', '/autre']])('%s : avancer', (_, from, to) => {
    expect(run([push(from), push(to)]).moves[1]).toBe('forward');
  });
  it('replaceUrl : avancer, et l\'entrée courante est remplacée', () => {
    const { moves, history } = run([push('/demandes'), replace('/demandes/1'), replace('/demandes')]);
    expect(moves).toEqual(['none', 'forward', 'forward']);
    expect(history).toEqual({ urls: ['/demandes'], index: 0 });
  });
});

describe('CA-2 : un retour recule, et lui seul', () => {
  it('retour puis avance du navigateur, quelle que soit la profondeur', () => {
    const { moves, history } = run([push('/demandes/1'), push('/demandes'), pop('/demandes/1'), pop('/demandes'), pop('/demandes/1')]);
    expect(moves).toEqual(['none', 'forward', 'back', 'forward', 'back']);
    expect(history.index).toBe(0);
  });
  it('bouton de retour qui nomme la page parente : reculer', () => {
    expect(run([push('/demandes/1'), push('/demandes/2'), up('/demandes')]).moves).toEqual(['none', 'forward', 'back']);
  });
  it('retour du navigateur vers une page d\'avant le rechargement : reculer, et la page prend sa place avant les autres', () => {
    const { moves, history } = run([push('/demandes'), pop('/coproprietes/str_x'), pop('/demandes')]);
    expect(moves).toEqual(['none', 'back', 'forward']);
    expect(history.urls).toEqual(['/coproprietes/str_x', '/demandes']);
  });
  it('aucun enchaînement de liens et de menus ne recule', () => {
    const all = ['/coproprietes', '/coproprietes/1', '/demandes', '/demandes/1/suite', '/autre'];
    for (const from of all) for (const to of all) for (const go of [push, menu, replace]) if (from !== to) expect(run([push(from), go(to)]).moves[1]).not.toMatch(/^back/);
  });
});

describe('CA-3 : le menu et les onglets changent de rubrique, de côté', () => {
  it('vers une rubrique plus bas, puis plus haut, même depuis une page profonde', () => {
    expect(run([push('/coproprietes/str_x'), menu('/demandes'), menu('/coproprietes')]).moves).toEqual(['none', 'side 1', 'side -1']);
  });
  it('même rubrique, ordre inconnu ou registre vide : de côté sans sens (fondu)', () => {
    expect(run([push('/demandes/1'), menu('/demandes')]).moves[1]).toBe('side 0');
    expect(run([push('/demandes'), menu('/autre')]).moves[1]).toBe('side 0');
    expect(run([push('/coproprietes'), menu('/demandes')], []).moves[1]).toBe('side 0');
    expect(run([push('/aide-auto'), menu('/demandes')]).moves[1]).toBe('side 0'); // « /aide-auto » n'est pas dans « /aide »
  });
  it('en revenir refait le chemin à l\'envers, de côté ; y retourner aussi', () => {
    expect(run([push('/coproprietes'), menu('/demandes'), pop('/coproprietes'), pop('/demandes')]).moves).toEqual(['none', 'side 1', 'back -1', 'forward 1']);
  });
  it('un lien suivi après le menu revient en profondeur', () => {
    expect(run([push('/coproprietes'), menu('/demandes'), push('/demandes/1'), pop('/demandes')]).moves.slice(2)).toEqual(['forward', 'back']);
  });
});

it('CA-2 : la même page deux fois dans l\'historique, « suivant » avance quand même', () => {
  const ids = [{ ...menu('/demandes'), id: 1 }, { ...menu('/aide'), id: 2 }, { ...menu('/demandes'), id: 3 }, { ...pop('/aide'), id: 4, restored: 2 }, { ...pop('/demandes'), id: 5, restored: 3 }, { ...pop('/aide'), id: 6, restored: 4 }, { ...pop('/demandes'), id: 7, restored: 1 }];
  const { moves, history } = run(ids);
  expect(moves).toEqual(['none', 'side 1', 'side -1', 'back 1', 'forward -1', 'back 1', 'back -1']);
  expect(history.index).toBe(0);
});

it('CA-4 : une navigation après un retour coupe l\'avance', () => {
  expect(run([push('/a'), push('/a/b'), pop('/a'), push('/c')]).history.urls).toEqual(['/a', '/c']);
});
