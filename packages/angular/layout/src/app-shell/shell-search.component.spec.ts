import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcShellSearchComponent } from './shell-search.component';

@Component({
  imports: [LcShellSearchComponent],
  template: `<lc-shell-search [(open)]="open"><input type="search" /></lc-shell-search>`,
})
class HostComponent {
  readonly open = signal(false);
}

@Component({
  imports: [LcShellSearchComponent],
  template: `
    <div style="display: flex; inline-size: 600px" [dir]="dir()">
      <span style="flex: none; inline-size: 100px">Titre</span>
      <span style="display: none">masqué</span>
      <lc-shell-search collapse="always" style="margin-inline-start: auto; inline-size: 40px" [(open)]="open"><input type="search" /></lc-shell-search>
    </div>`,
})
class AlwaysHostComponent {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly open = signal(false);
}

describe('LcShellSearchComponent collapse="always"', () => {
  it('pose la classe ; à l\'ouverture, mesure la place jusqu\'à l\'élément précédent affiché (LTR et RTL), puis ferme comme au téléphone', async () => {
    const fixture = TestBed.createComponent(AlwaysHostComponent);
    const el: HTMLElement = fixture.nativeElement;
    const frame = async () => { fixture.detectChanges(); await fixture.whenStable(); await new Promise((resolve) => requestAnimationFrame(resolve)); };
    await frame();
    const host = el.querySelector<HTMLElement>('lc-shell-search')!;
    expect(host.classList).toContain('lc-shell-search--always');
    // Pas de mise en page dans le navigateur de test : les boîtes d'une barre de 600 px sont posées à la main (titre de 100 px, loupe de 40 px au bout).
    const box = (node: Element, left: number, width: number) => {
      vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, 0, width, 40));
      vi.spyOn(node, 'getClientRects').mockReturnValue([new DOMRect(left, 0, width, 40)] as unknown as DOMRectList);
    };
    const [title, hidden] = Array.from(host.parentElement!.children);
    vi.spyOn(hidden, 'getClientRects').mockReturnValue([] as unknown as DOMRectList);
    for (const dir of ['ltr', 'rtl'] as const) {
      fixture.componentInstance.dir.set(dir);
      await frame();
      host.style.direction = dir;
      box(title, dir === 'ltr' ? 0 : 500, 100);
      box(host, dir === 'ltr' ? 560 : 0, 40);
      fixture.componentInstance.open.set(true);
      await frame();
      expect(host.classList).toContain('lc-shell-search--open');
      // 600 px de barre moins les 100 px du titre.
      expect(parseFloat(host.style.getPropertyValue('--lc-shell-search-room')), dir).toBeCloseTo(500, 0);
      el.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await frame();
      expect(fixture.componentInstance.open()).toBe(false);
      expect(host.classList).not.toContain('lc-shell-search--open');
    }
    // Aucun élément précédent affiché : la place va jusqu'au début de la barre ; Échap ferme aussi depuis la croix.
    fixture.componentInstance.dir.set('ltr');
    await frame();
    host.style.direction = 'ltr';
    vi.spyOn(title, 'getClientRects').mockReturnValue([] as unknown as DOMRectList);
    box(host.parentElement!, 0, 600);
    box(host, 560, 40);
    fixture.componentInstance.open.set(true);
    await frame();
    expect(parseFloat(host.style.getPropertyValue('--lc-shell-search-room'))).toBeCloseTo(600, 0);
    el.querySelector('.lc-shell-search__cancel')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await frame();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});

describe('LcShellSearchComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  const toggle = () => el.querySelector<HTMLButtonElement>('.lc-shell-search__toggle')!;
  const cancel = () => el.querySelector<HTMLButtonElement>('.lc-shell-search__cancel');
  const input = () => el.querySelector<HTMLInputElement>('input')!;
  /** Le focus est donné une image après le rendu (en « réduire les animations », le champ n'est pas encore focalisable avant). */
  const frame = async () => { fixture.detectChanges(); await fixture.whenStable(); await new Promise((resolve) => requestAnimationFrame(resolve)); };

  beforeEach(() => {
    // La loupe n'existe que sous 768 px (CSS) : on reproduit cette règle, sinon le navigateur de test refuse de lui donner le focus.
    const style = document.createElement('style');
    style.className = 'qa-phone';
    style.textContent = '.lc-shell-search__toggle { display: inline-flex !important; }';
    document.head.append(style);
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => document.head.querySelectorAll('.qa-phone').forEach((style) => style.remove()));

  it('la loupe est un bouton nommé « Rechercher » ; replié par défaut', () => {
    expect(toggle().getAttribute('aria-label')).toBe('Rechercher');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('lc-shell-search')!.classList).not.toContain('lc-shell-search--open');
  });

  it('un appui sur la loupe ouvre (événement `openChange`) et donne le focus au champ projeté', async () => {
    toggle().click();
    await frame();
    expect(fixture.componentInstance.open()).toBe(true);
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('lc-shell-search')!.classList).toContain('lc-shell-search--open');
    expect(document.activeElement).toBe(input());
  });

  it('le champ reçoit le focus pendant l\'appui lui-même, sans attendre une image (Safari iOS n\'ouvre le clavier qu\'à cette condition) ; fermé, il dépend de nouveau de son conteneur', async () => {
    // Replié, comme sous 768 px : le champ est masqué par `visibility`, donc non focalisable tel quel.
    const style = document.createElement('style');
    style.className = 'qa-phone';
    style.textContent = 'lc-shell-search:not(.lc-shell-search--open) .lc-shell-search__field { visibility: hidden; transition: visibility 200ms linear; }';
    document.head.append(style);
    toggle().click();
    expect(document.activeElement).toBe(input());
    await frame();
    expect(document.activeElement).toBe(input());
    cancel()!.click();
    await frame();
    expect(input().style.visibility).toBe('');
    expect(input().style.transition).toBe('');
  });

  it('ouverte, la loupe quitte le clavier et l\'arbre d\'accessibilité (un thème sans plaque la garde visible, c\'est le fond du champ)', async () => {
    expect(toggle().hasAttribute('aria-hidden')).toBe(false);
    toggle().click();
    await frame();
    expect(toggle().getAttribute('aria-hidden')).toBe('true');
    expect(toggle().getAttribute('tabindex')).toBe('-1');
    cancel()!.click();
    await frame();
    expect(toggle().hasAttribute('aria-hidden')).toBe(false);
    expect(toggle().hasAttribute('tabindex')).toBe(false);
  });

  it('Annuler et Échap ferment, vident le champ (événement `input` compris) et rendent le focus à la loupe', async () => {
    for (const close of [() => cancel()!.click(), () => input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))]) {
      toggle().click();
      await frame();
      input().value = 'fuite';
      const seen: string[] = [];
      input().addEventListener('input', () => seen.push(input().value));
      close();
      await frame();
      expect(fixture.componentInstance.open()).toBe(false);
      expect(input().value).toBe('');
      expect(seen).toEqual(['']);
      expect(document.activeElement).toBe(toggle());
    }
  });

  it('Échap ne fait rien tant que la recherche est repliée (le champ garde sa valeur)', async () => {
    input().value = 'fuite';
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await frame();
    expect(input().value).toBe('fuite');
  });

  it('ouvert de l\'extérieur (`open` à true) : même chemin que la loupe, mesure d\'origine et focus dans le champ ; fermé de l\'extérieur : vidé, focus à la loupe', async () => {
    fixture.componentInstance.open.set(true);
    await frame();
    const field = el.querySelector<HTMLElement>('.lc-shell-search__field')!;
    expect(field.style.getPropertyValue('--lc-shell-search-origin')).toMatch(/^-?\d+(\.\d+)?px$/);
    expect(document.activeElement).toBe(input());
    input().value = 'fuite';
    fixture.componentInstance.open.set(false);
    await frame();
    expect(input().value).toBe('');
    expect(document.activeElement).toBe(toggle());
  });

  it('la mesure d\'origine est le centre de la loupe, depuis le bord gauche du champ', async () => {
    toggle().click();
    await frame();
    const reach = toggle().getBoundingClientRect();
    const field = el.querySelector<HTMLElement>('.lc-shell-search__field')!;
    const expected = reach.left + reach.width / 2 - field.getBoundingClientRect().left;
    expect(parseFloat(field.style.getPropertyValue('--lc-shell-search-origin'))).toBeCloseTo(expected, 1);
  });

  it('Échap qui ferme n\'est pas propagé ; replié, il l\'est', async () => {
    const seen: boolean[] = [];
    const press = () => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); input().dispatchEvent(event); };
    el.addEventListener('keydown', () => seen.push(true));
    press();
    expect(seen.length).toBe(1);
    toggle().click();
    await frame();
    press();
    expect(seen.length).toBe(1);
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('les libellés viennent de LC_LABELS : « Annuler » est toujours là', () => {
    expect(cancel()!.textContent!.trim()).toBe('Annuler');
    expect(cancel()!.getAttribute('aria-label')).toBe('Annuler'); // sous un thème sans plaque, le texte cède la place à une croix
  });

  describe('collapse', () => {
    const host = () => el.querySelector<HTMLElement>('lc-shell-search')!;
    const room = () => host().style.getPropertyValue('--lc-shell-search-room');

    it('par défaut (`phone`) : ni classe `--always` ni mesure à l\'ouverture', async () => {
      expect(host().classList).not.toContain('lc-shell-search--always');
      toggle().click();
      await frame();
      expect(room()).toBe('');
    });
  });

  describe('perte de focus', () => {
    const open = async () => { toggle().click(); await frame(); input().value = 'fuite'; };
    const leave = (relatedTarget: EventTarget | null, target: HTMLElement = input()) => target.dispatchEvent(new FocusEvent('focusout', { relatedTarget, bubbles: true }));
    const focusOwner = () => document.activeElement;

    it('le focus qui sort de la recherche ouverte la ferme comme Annuler (champ vidé, `input` émis) sans rendre le focus à la loupe', async () => {
      await open();
      const elsewhere = document.createElement('button');
      document.body.append(elsewhere);
      elsewhere.focus();
      const seen: string[] = [];
      input().addEventListener('input', () => seen.push(input().value));
      leave(elsewhere);
      await frame();
      expect(fixture.componentInstance.open()).toBe(false);
      expect(input().value).toBe('');
      expect(seen).toEqual(['']);
      expect(focusOwner()).toBe(elsewhere);
      elsewhere.remove();
    });

    it('un focus qui passe d\'un élément à l\'autre à l\'intérieur de la recherche ne ferme pas', async () => {
      await open();
      leave(cancel());
      await frame();
      expect(fixture.componentInstance.open()).toBe(true);
      expect(input().value).toBe('fuite');
    });

    it('le clavier qui se replie (aucune cible, document actif) ferme', async () => {
      await open();
      leave(null);
      await frame();
      expect(fixture.componentInstance.open()).toBe(false);
    });

    it('la fenêtre ou l\'onglet qui perd la main ne ferme pas', async () => {
      await open();
      const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
      leave(null);
      await frame();
      expect(fixture.componentInstance.open()).toBe(true);
      hasFocus.mockRestore();
    });

    it('la loupe qui se masque à l\'ouverture ne ferme pas ; replié, une perte de focus ne fait rien', async () => {
      await open();
      leave(null, toggle());
      await frame();
      expect(fixture.componentInstance.open()).toBe(true);
      cancel()!.click();
      await frame();
      input().value = 'garde';
      leave(null);
      await frame();
      expect(input().value).toBe('garde');
    });
  });
});
