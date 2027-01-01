import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sameName, shootText, travelFrames } from './page-tile';

/** Le voyage lui-même se prouve dans un navigateur : `tools/qa/page-transitions-browser.mjs`, scénario `tuile`. */
describe('nom de tuile et titre de page', () => {
  const range = Range.prototype as { getBoundingClientRect?: () => DOMRect };
  const real = range.getBoundingClientRect;
  beforeEach(() => { range.getBoundingClientRect = () => ({ left: 0, top: 0, width: 10, height: 10 }) as DOMRect; });
  afterEach(() => { range.getBoundingClientRect = real; });

  const element = (html: string): HTMLElement => {
    const host = document.createElement('h1');
    host.innerHTML = html;
    return host;
  };

  it('un titre écrit lettre par lettre se lit une fois', () => {
    const title = element('<span class="lc-visually-hidden">Le lot</span><span class="lc-split-word"><span>L</span><span>e</span></span> <span class="lc-split-word"><span>l</span><span>o</span><span>t</span></span>');
    expect(shootText(title)?.text).toBe('Le lot');
    expect(sameName(shootText(element(' Le\n lot ')), shootText(title))).toBe(true);
  });

  it('des noms différents, ou absents, ne voyagent pas', () => {
    expect(sameName(shootText(element('Toto')), shootText(element('Tata')))).toBe(false);
    expect(shootText(element('  '))).toBeNull();
    expect(sameName(shootText(null), shootText(element('Tata')))).toBe(false);
  });
});

describe('chemin de la carte à sa page', () => {
  // `<main>` de 400 × 1000 à y = 100 ; zone visible de y = 150 au bas (850).
  const box = new DOMRect(0, 100, 400, 1000);
  const view = new DOMRect(0, 150, 400, 700);
  const card = new DOMRect(100, 500, 200, 100);
  /** Relit sur une image clé les bords à l'écran de la fenêtre (gauche, droit, bas) et le haut de la page. */
  const seen = (frame: Keyframe, inner: Keyframe) => {
    const [x, y, s] = /translate\((.+)px, (.+)px\) scale\((.+)\)/.exec(String(frame['transform']))!.slice(1).map(Number);
    const ty = parseFloat(String(inner['translate']).split(' ')[1]);
    const screen = (local: number) => box.top + y + s * (local - box.top);
    return [box.left + x, box.left + x + s * box.width, screen(view.bottom), screen(view.top + ty)];
  };

  it('part de la carte, suit ses quatre bords à chaque image, et finit au rendu du repos', () => {
    const { frame, inner } = travelFrames(card, view, box, true);
    expect(frame.length).toBe(13);
    expect(seen(frame[0], inner[0])).toEqual([100, 300, 600, 500]);
    // À mi-chemin, la carte interpolée : 50, 325, 300 × 400.
    seen(frame[6], inner[6]).forEach((edge, index) => expect(edge).toBeCloseTo([50, 350, 725, 325][index]));
    expect([frame[12]['transform'], inner[12]['translate']]).toEqual(['translate(0px, 0px) scale(1)', '0px 0px']);
  });

  it('au retour, les mêmes images à l’envers', () => {
    const there = travelFrames(card, view, box, true);
    const back = travelFrames(card, view, box, false);
    expect(back.frame).toEqual([...there.frame].reverse());
    expect(back.inner).toEqual([...there.inner].reverse());
  });
});
