import { Component, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LcFileUploadItem } from '../file-upload/file-upload.component';
import type { LcFileRefusal } from '../shared/file-filter';
import { LcMessageComposerComponent, type LcComposerAttachments } from './message-composer.component';

@Component({
  imports: [LcMessageComposerComponent],
  template: `
    <lc-message-composer [(value)]="text" ariaLabel="Message" [items]="items()" [attachments]="settings()"
      [disabled]="disabled()"
      (filesAdded)="added.push($event)" (rejected)="refused.push($event)" (remove)="removed.push($event)" (retry)="retried.push($event)" />
  `,
})
class HostComponent {
  readonly text = signal('');
  readonly items = signal<readonly LcFileUploadItem[]>([]);
  readonly attachments = signal(true);
  readonly disabled = signal(false);
  readonly accept = signal('image/*,.pdf');
  readonly acceptLabel = signal<string | undefined>(undefined);
  readonly maxFiles = signal<number | null>(10);
  readonly showSize = signal(true);
  readonly override = signal<boolean | LcComposerAttachments | null>(null);
  readonly settings = computed<boolean | LcComposerAttachments>(() => this.override() ?? (this.attachments()
    ? { accept: this.accept(), acceptLabel: this.acceptLabel(), maxFiles: this.maxFiles(), showSize: this.showSize() } : false));
  readonly added: File[][] = [];
  readonly refused: LcFileRefusal[][] = [];
  readonly removed: string[] = [];
  readonly retried: string[] = [];
}

const png = (name = 'a.png', size = 4) => new File([new Uint8Array(size)], name, { type: 'image/png' });
const item = (id: string, name: string, extra: Partial<LcFileUploadItem> = {}): LcFileUploadItem => ({ id, name, size: 2048, status: 'done', ...extra });

/** jsdom n'a ni DataTransfer ni DragEvent : un événement ordinaire porte ce que le composant lit. */
function dragEvent(type: string, files: File[], init: { relatedTarget?: EventTarget | null; types?: string[] } = {}): DragEvent {
  const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
  Object.defineProperties(event, {
    dataTransfer: { value: { types: init.types ?? (files.length ? ['Files'] : []), files, dropEffect: 'move' } },
    relatedTarget: { value: init.relatedTarget ?? null },
  });
  return event;
}

const textDrag = (type: string) => dragEvent(type, [], { types: ['text/plain'] });

describe('LcMessageComposerComponent : pièces jointes', () => {
  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const query = <T extends HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const settle = () => fixture.whenStable();
    return { fixture, host: fixture.componentInstance, element, query, settle, box: query('.lc-message-composer__box')!, textarea: query<HTMLTextAreaElement>('textarea')! };
  }

  it('rend un aperçu seulement pour une adresse admise, sinon l\'icône', async () => {
    const { host, element, settle } = await setup();
    host.items.set([
      item('1', 'a.png', { previewUrl: 'data:image/png;base64,AAAA' }),
      item('2', 'b.png', { previewUrl: 'javascript:alert(1)' }),
      item('3', 'c.png', { previewUrl: 'https://evil.example/x.png' }),
      item('4', 'd.png', { previewUrl: '/favicon.svg' }),
    ]);
    await settle();
    const thumbs = Array.from(element.querySelectorAll('[role="list"] > li'));
    expect(thumbs.map((t) => t.querySelector('img') !== null)).toEqual([true, false, false, true]);
    element.querySelector('img')!.dispatchEvent(new Event('error'));
    await settle();
    expect(element.querySelector('[role="list"] > li img[src^="data:"]')).toBeNull();
  });

  it('affiche le nom nettoyé en texte, isolé, avec un nom accessible plafonné', async () => {
    const { host, element, settle } = await setup();
    const long = `${'a'.repeat(300)}.png`;
    host.items.set([item('1', '<img src=x onerror=alert(1)>.png'), item('2', 'facture‮fdp.exe'), item('3', long)]);
    await settle();
    const thumbs = Array.from(element.querySelectorAll('[role="list"] > li'));
    expect(element.querySelector('lc-message-composer img[onerror]')).toBeNull();
    expect(thumbs[0].querySelector('bdi')!.textContent).toBe('<img src=x onerror=alert(1)>.png');
    expect(thumbs[1].querySelector('bdi')!.textContent).toBe('facturefdp.exe');
    expect(thumbs[1].querySelector('[title]')!.getAttribute('title')).toBe('facturefdp.exe');
    const label = thumbs[2].querySelector('button')!.getAttribute('aria-label')!;
    expect(label.length).toBeLessThanOrEqual('Retirer '.length + 80);
    expect(thumbs[2].querySelector('bdi')!.textContent).toBe(long);
  });

  it('émet remove et retry, montre l\'avancement et l\'échec', async () => {
    const { host, element, settle } = await setup();
    host.items.set([item('u', 'up.pdf', { status: 'uploading', progress: 62 }), item('e', 'bad.pdf', { status: 'error' })]);
    await settle();
    expect(element.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('62');
    const buttons = Array.from(element.querySelectorAll<HTMLButtonElement>('[role="list"] button'));
    buttons.find((b) => b.getAttribute('aria-label') === 'Réessayer bad.pdf')!.click();
    buttons.find((b) => b.getAttribute('aria-label') === 'Retirer up.pdf')!.click();
    expect(host.retried).toEqual(['e']);
    expect(host.removed).toEqual(['u']);
  });

  it('après un retrait, le focus va à la vignette suivante, sinon au champ', async () => {
    const { host, element, textarea, settle } = await setup();
    host.items.set([item('a', 'a.png'), item('b', 'b.png')]);
    await settle();
    const remove = (name: string) => element.querySelector<HTMLButtonElement>(`button[aria-label="Retirer ${name}"]`)!;
    remove('a.png').focus();
    remove('a.png').click();
    host.items.set([item('b', 'b.png')]);
    await settle();
    expect(element.querySelector('[role="list"] > li')!.contains(document.activeElement)).toBe(true);
    remove('b.png').focus();
    remove('b.png').click();
    host.items.set([]);
    await settle();
    expect(document.activeElement).toBe(textarea);
  });

  describe('forme boolean | LcComposerAttachments', () => {
    it.each([[true], [{}]] as const)('%j : défauts (trombone « paperclip », tous types, 10 fichiers)', async (value) => {
      const { host, element, settle } = await setup();
      host.override.set(value);
      await settle();
      expect(element.querySelector('.lc-message-composer__attach')).not.toBeNull();
      expect(element.querySelector('input[type="file"]')!.hasAttribute('accept')).toBe(false);
      host.items.set(Array.from({ length: 10 }, (_, i) => item(String(i), `${i}.png`)));
      await settle();
      expect(element.textContent).toContain('10');
    });

    it('false : pas de trombone', async () => {
      const { host, element, settle } = await setup();
      host.override.set(false);
      await settle();
      expect(element.querySelector('.lc-message-composer__attach')).toBeNull();
    });

    it('icon change le pictogramme du trombone', async () => {
      const { host, element, settle } = await setup();
      const icon = () => element.querySelector('.lc-message-composer__attach lc-icon')!.innerHTML;
      const byDefault = icon();
      host.override.set({ icon: 'image' });
      await settle();
      expect(icon()).not.toBe(byDefault);
    });

    it('showSize: false masque le poids des pièces', async () => {
      const { host, element, settle } = await setup();
      host.items.set([item('1', 'a.png', { size: 2048 })]);
      await settle();
      const shown = element.querySelector('[role="list"]')!.textContent;
      host.showSize.set(false);
      await settle();
      expect(shown).toMatch(/Ko|KB|o\b/);
      expect(element.querySelector('[role="list"]')!.textContent).not.toBe(shown);
    });
  });

  describe('dépôt', () => {
    it('allume le calque pour un glisser avec fichier, l\'éteint à la sortie et au lâcher, sans clignoter entre enfants', async () => {
      const { host, box, settle, query } = await setup();
      const lit = () => box.classList.contains('lc-message-composer__box--dragging');
      const over = dragEvent('dragover', [png()]);
      query('textarea')!.dispatchEvent(over);
      await settle();
      expect(over.defaultPrevented).toBe(true);
      expect(lit()).toBe(true);
      query('textarea')!.dispatchEvent(dragEvent('dragleave', [png()], { relatedTarget: query('button') }));
      await settle();
      expect(lit()).toBe(true);
      box.dispatchEvent(dragEvent('dragleave', [png()], { relatedTarget: document.body }));
      await settle();
      expect(lit()).toBe(false);
      box.dispatchEvent(dragEvent('dragenter', [png()]));
      box.dispatchEvent(dragEvent('drop', [png('a.png')]));
      await settle();
      expect(lit()).toBe(false);
      expect(host.added.map((l) => l.map((f) => f.name))).toEqual([['a.png']]);
    });

    it('ignore un glisser sans fichier', async () => {
      const { box } = await setup();
      const event = textDrag('dragover');
      box.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(box.classList.contains('lc-message-composer__box--dragging')).toBe(false);
    });

    it.each([['disabled'], ['attachments']] as const)('%s : rien d\'éclairé ni d\'émis, mais le navigateur n\'ouvre pas le fichier', async (what) => {
      const { host, box, settle } = await setup();
      if (what === 'disabled') host.disabled.set(true); else host.attachments.set(false);
      await settle();
      const over = dragEvent('dragover', [png()]);
      box.dispatchEvent(over);
      const drop = dragEvent('drop', [png()]);
      box.dispatchEvent(drop);
      expect(over.defaultPrevented && drop.defaultPrevented).toBe(true);
      expect(box.classList.contains('lc-message-composer__box--dragging')).toBe(false);
      expect(host.added).toEqual([]);
    });

    it('ignore fichiers vides et éléments non fichiers, sans refus', async () => {
      const { host, box, settle } = await setup();
      box.dispatchEvent(dragEvent('drop', [png('vide.png', 0)]));
      await settle();
      expect(host.added).toEqual([]);
      expect(host.refused).toEqual([]);
    });

    it('un fichier lâché hors du rectangle est annulé sans être ajouté, un texte non ; écouteurs retirés à la destruction', async () => {
      const { fixture, host, settle } = await setup();
      const file = dragEvent('drop', [png()]);
      document.body.dispatchEvent(file);
      const text = textDrag('dragover');
      document.body.dispatchEvent(text);
      expect(file.defaultPrevented).toBe(true);
      expect(text.defaultPrevented).toBe(false);
      expect(host.added).toEqual([]);
      fixture.destroy();
      await settle();
      const after = dragEvent('dragover', [png()]);
      document.body.dispatchEvent(after);
      expect(after.defaultPrevented).toBe(false);
    });

    it('un fichier lâché sur un autre champ de fichier de la page n\'est pas annulé', async () => {
      await setup();
      const other = document.createElement('input');
      other.type = 'file';
      document.body.append(other);
      try {
        const event = dragEvent('drop', [png()]);
        other.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      } finally {
        other.remove();
      }
    });
  });

  describe('collage', () => {
    const paste = (target: HTMLElement, files: File[], types: string[] = ['Files']) => {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { files, types } });
      target.dispatchEvent(event);
      return event;
    };

    it('un fichier collé est ajouté sans insérer de texte ; sans fichier, le collage reste natif', async () => {
      const { host, textarea } = await setup();
      expect(paste(textarea, [png('p.png')]).defaultPrevented).toBe(true);
      expect(host.added.map((l) => l.map((f) => f.name))).toEqual([['p.png']]);
      expect(paste(textarea, []).defaultPrevented).toBe(false);
    });

    it('collage mixte (texte et image, cas Excel ou Word) : le texte prime, le collage natif reste et aucun fichier n\'est joint', async () => {
      const { host, textarea } = await setup();
      const event = paste(textarea, [png('cellules.png')], ['text/plain', 'text/html', 'Files']);
      expect(event.defaultPrevented).toBe(false);
      expect(host.added).toEqual([]);
    });

    it.each([['disabled'], ['attachments']] as const)('%s : aucun fichier ajouté', async (what) => {
      const { host, textarea, settle } = await setup();
      if (what === 'disabled') host.disabled.set(true); else host.attachments.set(false);
      await settle();
      paste(textarea, [png()]);
      expect(host.added).toEqual([]);
      expect(host.refused).toEqual([]);
    });
  });

  describe('refus', () => {
    it('affiche un message par raison dans un role=alert, le litéralement nommé, et émet rejected', async () => {
      const { host, element, box, settle } = await setup();
      host.maxFiles.set(2);
      host.items.set([item('1', '1.png')]);
      await settle();
      const drop = new File(['x'], '<script>.txt', { type: 'text/plain' });
      box.dispatchEvent(dragEvent('drop', [png('a.png'), png('b.png'), drop]));
      await settle();
      const alert = element.querySelector('[role="alert"]')!;
      expect(alert.textContent).toContain('<script>.txt');
      expect(alert.textContent).toContain('b.png');
      expect(alert.querySelector('script')).toBeNull();
      expect(host.refused[0].map((r) => r.reason).sort()).toEqual(['count', 'type']);
      expect(box.classList.contains('lc-shake')).toBe(true); // secousse commune (erreur-de-formulaire CA-3)
    });

    it('le refus par type dit quels fichiers sont acceptés, ou reprend acceptLabel', async () => {
      const { host, element, box, settle } = await setup();
      const refuse = async () => {
        box.dispatchEvent(dragEvent('drop', [new File(['x'], 'x.txt', { type: 'text/plain' })]));
        await settle();
        return element.querySelector('[role="alert"]')!.textContent!;
      };
      expect(await refuse()).toContain("x.txt n'est pas accepté. Fichiers acceptés : .jpg, .png, .gif, .webp, .heic, .pdf.");
      host.acceptLabel.set('Photos');
      await settle();
      expect(await refuse()).toContain('Fichiers acceptés : Photos.');
    });

    it('disparaît à la saisie, au retrait et au prochain ajout', async () => {
      const { host, element, box, textarea, settle } = await setup();
      host.items.set([item('a', 'a.png')]);
      const refuse = async () => {
        box.dispatchEvent(dragEvent('drop', [new File(['x'], 'x.txt', { type: 'text/plain' })]));
        await settle();
        expect(element.querySelector('[role="alert"]')).not.toBeNull();
      };
      await refuse();
      textarea.value = 'a';
      textarea.dispatchEvent(new Event('input'));
      await settle();
      expect(element.querySelector('[role="alert"]')).toBeNull();
      await refuse();
      element.querySelector<HTMLButtonElement>('button[aria-label="Retirer a.png"]')!.click();
      await settle();
      expect(element.querySelector('[role="alert"]')).toBeNull();
      await refuse();
      box.dispatchEvent(dragEvent('drop', [png('ok.png')]));
      await settle();
      expect(element.querySelector('[role="alert"]')).toBeNull();
    });

    it('maxFiles null : sans limite', async () => {
      const { host, box, settle } = await setup();
      host.maxFiles.set(null);
      host.items.set(Array.from({ length: 20 }, (_, i) => item(`${i}`, `${i}.png`)));
      await settle();
      box.dispatchEvent(dragEvent('drop', [png()]));
      expect(host.added).toHaveLength(1);
      expect(host.refused).toEqual([]);
    });
  });

  it('annonce poliment le début, la fin et l\'échec d\'un envoi, sans nom plus long que 80 caractères', async () => {
    const { host, element, settle } = await setup();
    const live = () => element.querySelector('[aria-live="polite"]')!.textContent;
    const name = `${'a'.repeat(120)}.png`;
    host.items.set([item('1', name, { status: 'pending' })]);
    await settle();
    expect(live()).toBe('');
    host.items.set([item('1', name, { status: 'uploading', progress: 10 })]);
    await settle();
    expect(live()).toContain('Envoi de ');
    host.items.set([item('1', name, { status: 'uploading', progress: 60 })]);
    await settle();
    expect(live()).toContain('Envoi de '); // pas de nouvelle annonce par pourcentage
    host.items.set([item('1', name, { status: 'done' })]);
    await settle();
    expect(live()).toContain('envoi terminé');
    expect(live()!.length).toBeLessThan(120);
    host.items.set([item('1', name, { status: 'error', errorMessage: 'Réseau' })]);
    await settle();
    expect(live()).toContain('Réseau');
  });

  it('n\'écrit ni nom de fichier ni texte dans la console', async () => {
    const { host, box, settle } = await setup();
    const spies = (['log', 'warn', 'error', 'info', 'debug'] as const).map((m) => vi.spyOn(console, m));
    try {
      host.items.set([item('1', 'SECRET-NOM.png')]);
      await settle();
      box.dispatchEvent(dragEvent('drop', [new File(['x'], 'SECRET-REFUS.txt', { type: 'text/plain' })]));
      await settle();
      expect(spies.flatMap((s) => s.mock.calls).join('|')).not.toContain('SECRET');
    } finally {
      spies.forEach((s) => s.mockRestore());
    }
  });
});
