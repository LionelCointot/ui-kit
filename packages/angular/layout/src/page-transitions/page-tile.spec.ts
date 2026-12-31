import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sameName, shootText } from './page-tile';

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
