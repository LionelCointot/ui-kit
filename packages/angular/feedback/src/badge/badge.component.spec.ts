import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_DEFAULT_ICONS, LcFillMode, LcThemeColor } from '@lionelcointot/ui-angular';
import { LC_STATUS_ICONS, LcStatusBadgeKind } from '../status-icons';
import { LcBadgeComponent } from './badge.component';

@Component({
  imports: [LcBadgeComponent],
  template: `<lc-badge [themeColor]="color()" [fillMode]="fillMode()">Relief</lc-badge>`,
})
class BadgeHostComponent {
  readonly color = signal<LcThemeColor>('highlight');
  readonly fillMode = signal<LcFillMode>('flat');
}

describe('LcBadgeComponent : rôle highlight (K2)', () => {
  // CA-K2.2
  it.each(['solid', 'flat', 'outline'] as const)('CA-K2.2 : themeColor="highlight" rend le remplissage « %s » avec les classes de variante', async (fillMode) => {
    const fixture = TestBed.createComponent(BadgeHostComponent);
    fixture.componentInstance.fillMode.set(fillMode);
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('lc-badge')!;
    expect(badge.classList).toContain('lc-badge');
    expect(badge.classList).toContain('lc-badge--highlight');
    expect(badge.classList).toContain(`lc-badge--${fillMode}`);
    expect(badge.textContent).toBe('Relief');
  });

  it('highlight est distinct des autres rôles (classe propre, pas de repli sur neutral)', async () => {
    const fixture = TestBed.createComponent(BadgeHostComponent);
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('lc-badge')!;
    expect(badge.classList).not.toContain('lc-badge--neutral');
    fixture.componentInstance.color.set('success');
    await fixture.whenStable();
    expect(badge.classList).toContain('lc-badge--success');
    expect(badge.classList).not.toContain('lc-badge--highlight');
  });
});

const STATUS_KINDS: readonly LcStatusBadgeKind[] = ['success', 'error', 'warning', 'highlight', 'info', 'neutral'];

@Component({
  imports: [LcBadgeComponent],
  template: `<lc-badge [status]="kind()" [icon]="icon()" [size]="size()">{{ label() }}</lc-badge>`,
})
class StatusBadgeHostComponent {
  readonly kind = signal<LcStatusBadgeKind>('success');
  readonly icon = signal<string | undefined>(undefined);
  readonly size = signal<'small' | 'medium' | 'large' | undefined>(undefined);
  readonly label = signal('Réussi');
}

@Component({ imports: [LcBadgeComponent], template: '<lc-badge status="neutral">Inconnu</lc-badge>' })
class DefaultBadgeHostComponent {}

@Component({ imports: [LcBadgeComponent], template: '<lc-badge status="info" [themeColor]="color()">Info</lc-badge>' })
class IgnoredInputHostComponent {
  readonly color = signal<LcThemeColor | undefined>(undefined);
}

@Component({ imports: [LcBadgeComponent], template: '<lc-badge>Ordinaire</lc-badge>' })
class PlainBadgeHostComponent {}

/** Contenu du SVG d'une icône du jeu par défaut, normalisé par le parseur du navigateur. */
function svgContent(name: string): string {
  const holder = document.createElement('div');
  holder.innerHTML = LC_DEFAULT_ICONS[name];
  return holder.querySelector('svg')!.innerHTML;
}

describe('LcBadgeComponent : status', () => {
  async function setup() {
    const fixture = TestBed.createComponent(StatusBadgeHostComponent);
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('lc-badge') as HTMLElement;
    return { fixture, badge };
  }

  // CA-K1.1
  it.each([
    ['success', 'circle-check'],
    ['error', 'circle-x'],
    ['warning', 'triangle-alert'],
    ['highlight', 'activity'],
    ['info', 'info'],
    ['neutral', 'minus'],
  ] as const)('CA-K1.1 : le kind « %s » rend l\'icône « %s » et le texte', async (kind, iconName) => {
    const { fixture, badge } = await setup();
    fixture.componentInstance.kind.set(kind);
    fixture.componentInstance.label.set(`Libellé ${kind}`);
    await fixture.whenStable();
    const icon = badge.querySelector('lc-icon') as HTMLElement;
    expect(icon.querySelector('svg')).not.toBeNull();
    expect(icon.querySelector('svg')!.innerHTML).toBe(svgContent(iconName));
    expect(badge.textContent!.trim()).toBe(`Libellé ${kind}`);
    expect(badge.classList).toContain(`lc-badge--status-${kind}`);
  });

  it('les six kinds ont une icône distincte (l\'état n\'est pas porté par la seule couleur)', () => {
    expect(new Set(STATUS_KINDS.map((kind) => LC_STATUS_ICONS[kind])).size).toBe(6);
  });

  it('kind par défaut : neutral', async () => {
    const fixture = TestBed.createComponent(DefaultBadgeHostComponent);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('lc-badge')!.classList).toContain('lc-badge--status-neutral');
  });

  it('sans `status` : badge ordinaire, sans classe `lc-badge--status`', async () => {
    const fixture = TestBed.createComponent(PlainBadgeHostComponent);
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('lc-badge')!;
    expect(badge.classList).not.toContain('lc-badge--status');
    expect(badge.classList).toContain('lc-badge--neutral');
    expect(badge.querySelector('lc-icon')).toBeNull();
  });

  it('l\'icône est décorative : aria-hidden, le texte porte le nom accessible', async () => {
    const { badge } = await setup();
    const icon = badge.querySelector('lc-icon') as HTMLElement;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('role')).toBeNull();
    expect(badge.getAttribute('role')).toBeNull();
    expect(badge.textContent!.trim()).toBe('Réussi');
  });

  it('une icône personnalisée remplace celle du rôle', async () => {
    const { fixture, badge } = await setup();
    fixture.componentInstance.kind.set('error');
    fixture.componentInstance.icon.set('git-branch');
    await fixture.whenStable();
    const icon = badge.querySelector('lc-icon') as HTMLElement;
    expect(icon.querySelector('svg')!.innerHTML).toBe(svgContent('git-branch'));
    expect(icon.querySelector('svg')!.innerHTML).not.toBe(svgContent('circle-x'));
    expect(badge.classList).toContain('lc-badge--status-error');
  });

  it('applique la taille demandée, la taille par défaut sinon', async () => {
    const { fixture, badge } = await setup();
    expect(badge.className).toMatch(/lc-badge--(small|medium|large)/);
    fixture.componentInstance.size.set('large');
    await fixture.whenStable();
    expect(badge.classList).toContain('lc-badge--large');
  });

  it('un libellé long reste dans le texte du badge, sans être tronqué par le composant', async () => {
    const { fixture, badge } = await setup();
    const long = 'Intermittent depuis la dernière exécution planifiée du traitement de nuit '.repeat(5).trim();
    fixture.componentInstance.label.set(long);
    await fixture.whenStable();
    expect(badge.querySelector('.lc-badge__label')!.textContent).toBe(long);
  });

  // T12 (décision du 2026-12-10) : une pastille d'état reste sur une ligne (le rayon plein devenait un ovale sur deux lignes) ; le texte entier reste dans le DOM.
  // Les points de suspension viennent de `.lc-truncate` (feuille globale, absente de ce banc) : on vérifie la classe ; le rendu est prouvé en navigateur (textes-longs-browser.mjs).
  it('un libellé long reste sur une ligne, avec des points de suspension', async () => {
    const { badge } = await setup();
    expect(getComputedStyle(badge).whiteSpace).toBe('nowrap');
    expect(badge.querySelector('.lc-badge__label')!.classList).toContain('lc-truncate');
  });

  // CA-K1.1 (avertissement)
  describe('avertissement en développement', () => {
    afterEach(() => vi.restoreAllMocks());

    it('CA-K1.1 : un contenu vide déclenche un avertissement', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fixture = TestBed.createComponent(StatusBadgeHostComponent);
      fixture.componentInstance.label.set('   ');
      await fixture.whenStable();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toContain('lc-badge');
    });

    it('une entrée ignorée posée après le premier rendu déclenche un avertissement, une seule fois', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fixture = TestBed.createComponent(IgnoredInputHostComponent);
      await fixture.whenStable();
      expect(warn).not.toHaveBeenCalled();
      fixture.componentInstance.color.set('success');
      await fixture.whenStable();
      await fixture.whenStable();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toContain('themeColor');
    });

    it('un contenu renseigné ne déclenche aucun avertissement', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      await setup();
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
