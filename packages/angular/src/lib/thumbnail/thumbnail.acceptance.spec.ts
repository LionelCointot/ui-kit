// Acceptation de docs/specs/2026-12-visionneuse-et-vignette.md : CA-8, et la part de CA-9 qui ne dépend pas du rendu
// (le coin, la zone de 44 px, le contraste et le menu sont dans tools/qa/image-viewer-browser.mjs).
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LcIconComponent, LcThumbnailComponent } from '../../public-api';

const GOOD = 'data:image/png;base64,iVBORw0KGgo=';

@Component({
  imports: [LcThumbnailComponent],
  template: `
    <lc-thumbnail [name]="name()" [src]="src()" [showName]="showName()" [openable]="openable()" (open)="opened()">
      <button lcThumbnailAction type="button" aria-label="Retirer photo" (click)="removed()">x</button>
      <p id="below">Envoyée par A</p>
    </lc-thumbnail>
  `,
})
class HostComponent {
  readonly name = signal('photo.png');
  readonly src = signal<string | undefined>(GOOD);
  readonly showName = signal(false);
  readonly openable = signal(false);
  readonly opened = vi.fn();
  readonly removed = vi.fn();
}

@Component({ imports: [LcIconComponent], template: `<lc-icon name="file-text" />` })
class IconComponent {}

async function setup(set: (host: HostComponent) => void = () => {}) {
  const fixture = TestBed.createComponent(HostComponent);
  const host = fixture.componentInstance;
  set(host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    fixture, host, root,
    img: () => root.querySelector('img'),
    icon: () => root.querySelector('lc-icon'),
    action: () => root.querySelector<HTMLButtonElement>('[lcThumbnailAction]')!,
    openers: () => Array.from(root.querySelectorAll('button')).filter((b) => !b.hasAttribute('lcThumbnailAction')),
    stable: () => fixture.whenStable(),
  };
}

const fileTextSvg = () => {
  const fixture = TestBed.createComponent(IconComponent);
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).querySelector('svg')!.innerHTML;
};

afterEach(() => { document.body.innerHTML = ''; });

describe('LcThumbnailComponent', () => {
  it('CA-8 montre l\'aperçu de `src`, sans bouton quand elle n\'est pas `openable`', async () => {
    const t = await setup();
    expect(t.img()?.getAttribute('src')).toBe(GOOD);
    expect(t.openers()).toHaveLength(0);
    t.img()!.click();
    expect(t.host.opened).not.toHaveBeenCalled();
  });

  it('CA-8 `openable` : l\'aperçu est un bouton « Ouvrir {nom} » qui émet `open`', async () => {
    const t = await setup((h) => h.openable.set(true));
    expect(t.openers()).toHaveLength(1);
    const button = t.openers()[0];
    expect((button.getAttribute('aria-label') ?? button.textContent ?? '').trim()).toBe('Ouvrir photo.png');
    button.click();
    expect(t.host.opened).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['sans `src`', undefined],
    ['adresse d\'une autre origine', 'https://tiers.example.org/a.png'],
    ['schéma exécutable', 'javascript:alert(1)'],
    ['données qui ne sont pas une image', 'data:text/html,<b>x</b>'],
  ])('CA-8 %s : l\'icône `file-text`, et aucune adresse demandée', async (_label, src) => {
    const t = await setup((h) => h.src.set(src));
    expect(t.root.querySelector('img[src], [srcset]')).toBeNull();
    expect(t.root.innerHTML).not.toContain('tiers.example.org');
    expect(t.icon()?.querySelector('svg')?.innerHTML).toBe(fileTextSvg());
  });

  it('CA-8 image en échec : l\'icône remplace l\'aperçu', async () => {
    const t = await setup();
    t.img()!.dispatchEvent(new Event('error'));
    await t.stable();
    expect(t.img()).toBeNull();
    expect(t.icon()?.querySelector('svg')?.innerHTML).toBe(fileTextSvg());
  });

  it('CA-8 le nom s\'affiche seulement avec `showName`, sans caractères de contrôle ni bidi', async () => {
    const t = await setup((h) => h.name.set('vacances‮gnp.exe'));
    expect(t.root.textContent).not.toContain('vacances');
    t.host.showName.set(true);
    await t.stable();
    expect(t.root.textContent).toContain('vacancesgnp.exe');
    expect(t.root.innerHTML).not.toContain('‮');
  });

  it('CA-8 le contenu libre est dessous, après l\'aperçu', async () => {
    const t = await setup();
    const below = t.root.querySelector('#below')!;
    expect(below).not.toBeNull();
    expect(t.img()!.compareDocumentPosition(below) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('CA-9 l\'action n\'émet pas `open` et n\'est pas dans le bouton d\'ouverture ; ordre : aperçu puis action', async () => {
    const t = await setup((h) => h.openable.set(true));
    const [opener] = t.openers();
    expect(opener.contains(t.action())).toBe(false);
    expect(opener.compareDocumentPosition(t.action()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    t.action().click();
    expect(t.host.removed).toHaveBeenCalledTimes(1);
    expect(t.host.opened).not.toHaveBeenCalled();
  });
});
