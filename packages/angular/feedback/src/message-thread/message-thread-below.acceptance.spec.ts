import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LcMessageThreadComponent } from './message-thread.component';
import type { LcThreadMessage } from './message-thread.model';

// Acceptation de docs/specs/2026-12-fil-de-messages-action-et-mention.md (CA-1 à CA-6), écrite avant le code.
// CA-7 et CA-8 : tools/qa/message-thread-browser.mjs below.

type Msg = LcThreadMessage & { caption?: string };
type Output = { subscribe(fn: (m: LcThreadMessage) => void): unknown };

const msg = (id: string, o: Partial<Msg> = {}): Msg => ({ id, authorId: 'a', authorName: 'Alice', mine: false, sentAt: '2026-11-21T09:00:00Z', text: `t-${id}`, ...o });
const mine = (id: string, o: Partial<Msg> = {}): Msg => msg(id, { authorId: 'me', authorName: 'Vous', mine: true, ...o });
const mark = (id: string, o: Partial<Msg> = {}): Msg => msg(id, { kind: 'system', text: 'Repère', ...o });

@Component({ imports: [LcMessageThreadComponent], template: '<lc-message-thread [messages]="messages()" />' })
class Host {
  readonly messages = signal<Msg[]>([]);
  readonly thread = viewChild.required(LcMessageThreadComponent);
}

async function render(messages: Msg[]) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.messages.set(messages);
  fixture.detectChanges();
  await fixture.whenStable();
  const el: HTMLElement = fixture.nativeElement;
  const one = <T extends Element = HTMLElement>(sel: string) => el.querySelector<T>(sel);
  const all = (sel: string) => [...el.querySelectorAll<HTMLElement>(sel)];
  const message = (id: string) => one(`[data-message-id="${id}"]`)!;
  const thread = fixture.componentInstance.thread() as unknown as { messageAction?: Output; systemAction: Output };
  return { fixture, el, one, all, message, thread };
}

const warnings = () => vi.spyOn(console, 'warn').mockImplementation(() => undefined);
const follows = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

afterEach(() => vi.restoreAllMocks());

describe('CA-1 texte court sous la bulle', () => {
  it('CA-1 caption sous la bulle de son message, des deux côtés', async () => {
    const t = await render([msg('1', { caption: 'Reçu' }), mine('2', { caption: 'Vu' })]);
    for (const [id, text] of [['1', 'Reçu'], ['2', 'Vu']]) {
      const m = t.message(id);
      const caption = m.querySelector('.lc-message-thread__below .lc-message-thread__caption')!;
      expect(caption?.textContent?.trim()).toBe(text);
      expect(follows(m.querySelector('.lc-message-thread__bubble')!, caption)).toBe(true);
      expect(caption.closest('.lc-message-thread__bubble')).toBeNull();
    }
    expect(t.message('2').closest('.lc-message-thread__group--mine')).not.toBeNull();
  });

  it('CA-1 caption absent, vide ou vide après nettoyage : aucun élément', async () => {
    const t = await render([msg('1'), msg('2', { caption: '' }), msg('3', { caption: '\u0007‮', actionLabel: '‏' })]);
    expect(t.all('.lc-message-thread__below, .lc-message-thread__caption, .lc-message-thread__action')).toEqual([]);
    expect(t.all('.lc-message-thread__bubble[aria-describedby], .lc-message-thread__bubble[id]')).toEqual([]);
  });

  it('CA-1 caption sur un repère : ignoré, avec un avertissement en développement', async () => {
    const warn = warnings();
    const t = await render([mark('s', { caption: 'Vu' })]);
    expect(t.one('.lc-message-thread__caption')).toBeNull();
    expect(t.el.textContent).not.toContain('Vu');
    expect(warn).toHaveBeenCalled();
  });
});

describe('CA-2 action sur un message', () => {
  it('CA-2 un button type="button" sous la bulle, décrit par elle, sans avertissement', async () => {
    const warn = warnings();
    const t = await render([msg('1', { actionLabel: 'Corriger' }), mine('2', { actionLabel: 'Corriger', caption: 'Vu' }), msg('3')]);
    const described = ['1', '2'].map((id) => {
      const m = t.message(id);
      const buttons = m.querySelectorAll<HTMLButtonElement>('.lc-message-thread__below button.lc-message-thread__action');
      expect(buttons.length).toBe(1);
      expect(buttons[0].type).toBe('button');
      expect(buttons[0].textContent?.trim()).toBe('Corriger');
      const bubble = m.querySelector('.lc-message-thread__bubble')!;
      expect(bubble.id).toBeTruthy();
      expect(buttons[0].getAttribute('aria-describedby')).toBe(bubble.id);
      return bubble.id;
    });
    expect(new Set(described).size).toBe(2);
    expect(t.message('2').querySelectorAll('.lc-message-thread__below').length).toBe(1);
    expect(t.message('2').querySelector('.lc-message-thread__below .lc-message-thread__caption')).not.toBeNull();
    expect(t.message('3').querySelector('.lc-message-thread__bubble')!.hasAttribute('id')).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it('CA-2 deux fils : les identifiants de description ne se répètent pas', async () => {
    const a = await render([msg('1', { actionLabel: 'Corriger' })]);
    const b = await render([msg('1', { actionLabel: 'Corriger' })]);
    const id = (t: typeof a) => t.one('button.lc-message-thread__action')!.getAttribute('aria-describedby');
    expect(id(a)).toBeTruthy();
    expect(id(a)).not.toBe(id(b));
  });

  it('CA-2 un clic émet messageAction une fois avec ce message, pas systemAction', async () => {
    const messages = [msg('1', { actionLabel: 'Corriger' }), msg('2', { actionLabel: 'Corriger' })];
    const t = await render(messages);
    const onMessage = vi.fn();
    const onSystem = vi.fn();
    expect(t.thread.messageAction).toBeDefined();
    t.thread.messageAction!.subscribe(onMessage);
    t.thread.systemAction.subscribe(onSystem);
    t.message('2').querySelector<HTMLButtonElement>('button.lc-message-thread__action')!.click();
    expect(onMessage.mock.calls).toEqual([[messages[1]]]);
    expect(onSystem).not.toHaveBeenCalled();
  });
});

describe('CA-3 action sur un repère', () => {
  it('CA-3 inchangée : systemAction, pas messageAction, hors de toute ligne sous bulle', async () => {
    const messages = [mark('s', { actionLabel: 'Voir' })];
    const t = await render(messages);
    const onMessage = vi.fn();
    const onSystem = vi.fn();
    t.thread.messageAction?.subscribe(onMessage);
    t.thread.systemAction.subscribe(onSystem);
    const button = t.one<HTMLButtonElement>('.lc-message-thread__system > button.lc-message-thread__action')!;
    expect(button.hasAttribute('aria-describedby')).toBe(false);
    button.click();
    expect(onSystem.mock.calls).toEqual([[messages[0]]]);
    expect(onMessage).not.toHaveBeenCalled();
    expect(t.one('.lc-message-thread__below')).toBeNull();
  });
});

/**
 * DOM du fil sans ce qui ne relève pas de lui : commentaires et attributs d'Angular, contenu des composants voisins, textes et dates des <time> (fuseau).
 * Le résultat attendu de CA-4 est relevé sur le composant d'avant l'évolution : ne pas le régénérer pour faire passer le test.
 */
function skeleton(root: Element): string {
  const clone = root.cloneNode(true) as Element;
  clone.querySelectorAll('lc-avatar, lc-icon').forEach((e) => e.replaceChildren());
  clone.querySelectorAll('time').forEach((e) => { e.textContent = 'T'; e.setAttribute('datetime', 'D'); });
  return clone.innerHTML
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/ (_ng[\w-]*|ng-reflect-[\w-]+)(="[^"]*")?/g, '')
    .replace(/>\s+</g, '><')
    .replace(/></g, '>\n<')
    .replace(/day-\d+-\d+-\d+/g, 'day-D')
    .replace(/\d{2}:\d{2}/g, 'T');
}

describe('CA-4 sans caption ni actionLabel de message, DOM inchangé', () => {
  it("CA-4 le fil (groupes, deux côtés, pièce jointe, repère avec et sans action) est celui d'avant", async () => {
    const t = await render([
      msg('1'), msg('2'), mine('3', { attachments: [{ id: 'p', name: 'doc.pdf' }] }),
      mark('s', { actionLabel: 'Voir', detail: 'Raison' }), mark('r'),
    ]);
    expect(skeleton(t.one('lc-message-thread')!)).toMatchSnapshot();
  });
});

describe('CA-5 repère sans date', () => {
  const unread = mark('new', { text: 'Nouveaux messages', sentAt: '' });

  it('CA-5 pastille entre les deux messages, sans heure ni avertissement', async () => {
    const warn = warnings();
    const t = await render([msg('1'), unread, msg('2')]);
    const system = t.one('.lc-message-thread__system')!;
    expect(system.querySelector('lc-badge')!.textContent?.trim()).toBe('Nouveaux messages');
    expect(system.querySelector('time')).toBeNull();
    expect(follows(t.message('1'), system)).toBe(true);
    expect(follows(system, t.message('2'))).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it("CA-5 si le premier non lu ouvre un jour, le repère précède le séparateur de jour", async () => {
    const t = await render([msg('1', { sentAt: '2026-11-18T12:00:00Z' }), unread, msg('2', { sentAt: '2026-11-21T12:00:00Z' })]);
    const days = t.all('.lc-message-thread__day');
    expect(days.length).toBe(2);
    expect(follows(t.one('.lc-message-thread__system')!, days[1])).toBe(true);
  });

  it.each([
    ['message à date vide', msg('x', { sentAt: '' })],
    ['message à date illisible', msg('x', { sentAt: 'hier' })],
    ['repère à date illisible non vide', mark('x', { sentAt: 'hier' })],
  ])('CA-5 avertit toujours : %s', async (_, m) => {
    const warn = warnings();
    await render([m]);
    expect(warn).toHaveBeenCalled();
  });
});

describe('CA-6 nettoyage', () => {
  it('CA-6 caption et actionLabel sans caractères de contrôle ni marqueurs bidi', async () => {
    const t = await render([msg('1', { caption: 'V\u0000u‮ ici', actionLabel: 'Cor\u0007ri‏ger⁦' })]);
    expect(t.one('.lc-message-thread__caption')?.textContent?.trim()).toBe('Vu ici');
    expect(t.one('button.lc-message-thread__action')?.textContent?.trim()).toBe('Corriger');
  });
});
