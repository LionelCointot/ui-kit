import * as layout from './page-nav.direction';

// Acceptation de docs/specs/2027-01-mouvement-des-pages.md, §1 (fonction pure du sens) : le GESTE décide, jamais le niveau ni l'ordre des adresses.
// CONTRAT (exporté de `./page-nav.direction.ts`, `@internal`) :
//   lcNavStep(history, step): { direction, history } ; LC_NAV_HISTORY_EMPTY
//     history: { entries: readonly { key: number; url: string; title: string; id: number | null }[]; index: number }   (id = navigationId du routeur)
//     step: { url; title?; trigger: 'imperative' | 'popstate'; gesture?: 'back' | 'section'; replace?; restoredId?: number | null; id?: number | null }
//   direction: 'none' | 'forward' | 'back' | 'section'
//   lcPathLevel ne sert plus qu'à l'en-tête.
type Direction = 'none' | 'forward' | 'back' | 'section';
type History = { entries: readonly { key: number; url: string; title: string; id: number | null }[]; index: number };
type Step = { url: string; title?: string; trigger: 'imperative' | 'popstate'; gesture?: 'back' | 'section'; replace?: boolean; restoredId?: number | null; id?: number | null };
const api = layout as unknown as Record<string, unknown>;
const lcPathLevel = (url: string): number => (api['lcPathLevel'] as (u: string) => number)(url);
const lcNavStep = (h: History, s: Step) => (api['lcNavStep'] as (h: History, s: Step) => { direction: Direction; history: History })(h, s);

const push = (url: string, gesture?: 'back' | 'section'): Step => ({ url, trigger: 'imperative', gesture });
const pop = (url: string, restoredId?: number | null): Step => ({ url, trigger: 'popstate', restoredId });
const replace = (url: string, gesture?: 'back'): Step => ({ url, trigger: 'imperative', replace: true, gesture });
/** Joue les étapes (les navigations impératives reçoivent les ids 1, 2, 3… dans l'ordre) ; rend les sens et la pile finale. */
function run(steps: Step[]) {
  let history = api['LC_NAV_HISTORY_EMPTY'] as History;
  let id = 0;
  const directions: Direction[] = [];
  for (const step of steps) {
    const result = lcNavStep(history, step.trigger === 'imperative' ? { ...step, id: ++id } : step);
    directions.push(result.direction);
    history = result.history;
  }
  const current = history.entries[history.index]?.url;
  return { directions, history, current };
}

describe('lcPathLevel (en-tête seulement)', () => {
  it.each([['/credit', 1], ['/credit/detail', 2], ['/credit/detail/7', 3], ['/credit/detail?x=1#haut', 2], ['/', 1]])('%s : niveau %i', (url, level) => {
    expect(lcPathLevel(url)).toBe(level);
  });
});

describe('§1 : le sens vient du geste', () => {
  it('premier affichage : aucun sens', () => {
    const { directions, history } = run([push('/credit/detail')]);
    expect(directions).toEqual(['none']);
    expect(history.index).toBe(0);
  });

  it.each([
    ['plus profonde', '/a', '/a/b'],
    ['moins profonde (CA-1 : fiche -> liste)', '/folders/7', '/items'],
    ['même niveau', '/a', '/b'],
    ['rubrique « au-dessus » dans le menu', '/aide', '/credit'],
  ])('navigation impérative vers une page %s : forward', (_nom, from, to) => {
    expect(run([push(from), push(to)]).directions).toEqual(['none', 'forward']);
  });

  it('CA-2 : geste de retour (bouton, glissement, [lcPageBack]) : back, même vers une page plus profonde', () => {
    expect(run([push('/a'), push('/a/b/c', 'back')]).directions[1]).toBe('back');
  });

  it('CA-3 : lien du menu, de la barre ou du logo : section, même depuis une page profonde', () => {
    expect(run([push('/a/b/c'), push('/z', 'section')]).directions[1]).toBe('section');
    expect(run([push('/a'), push('/b', 'section')]).directions[1]).toBe('section');
  });

  it('Précédent puis Suivant : back puis forward, quel que soit le niveau des adresses', () => {
    const { directions } = run([push('/a/b'), push('/c'), pop('/a/b', 1), pop('/c', 2)]);
    expect(directions).toEqual(['none', 'forward', 'back', 'forward']);
  });

  it('CA-4 : A -> B -> A : Précédent puis Suivant se reconnaissent à l’identifiant (back, forward)', () => {
    const { directions, current } = run([push('/a'), push('/b'), push('/a'), pop('/b', 2), pop('/a', 3)]);
    expect(directions).toEqual(['none', 'forward', 'forward', 'back', 'forward']);
    expect(current).toBe('/a');
  });

  it('sans identifiant dans history.state : la page se reconnaît à son chemin', () => {
    expect(run([push('/a'), push('/b'), pop('/a', null), pop('/b', null)]).directions).toEqual(['none', 'forward', 'back', 'forward']);
  });

  it('entrée inconnue (rechargement) : back, et elle est ajoutée devant la pile (y revenir depuis elle : forward)', () => {
    const first = run([push('/x'), pop('/y', 99)]);
    expect(first.directions[1]).toBe('back');
    expect(first.current).toBe('/y');
    expect(run([push('/x'), pop('/y', 99), pop('/x', 1)]).directions[2]).toBe('forward');
  });

  it('une navigation après un retour coupe l’avance', () => {
    const { history, directions } = run([push('/a'), push('/b'), pop('/a', 1), push('/c')]);
    expect(directions.at(-1)).toBe('forward');
    expect(history.entries.map((entry) => entry.url)).toEqual(['/a', '/c']);
  });

  it('replaceUrl : l’entrée courante est remplacée, pas d’entrée en plus', () => {
    const { directions, history } = run([push('/a'), replace('/a/b')]);
    expect(directions).toEqual(['none', 'forward']);
    expect(history.entries.map((entry) => entry.url)).toEqual(['/a/b']);
  });

  it('CA-6 : retour sans page d’avant, par remplacement : back', () => {
    const { directions, history } = run([push('/credit/detail'), replace('/credit', 'back')]);
    expect(directions[1]).toBe('back');
    expect(history.entries.map((entry) => entry.url)).toEqual(['/credit']);
  });
});
