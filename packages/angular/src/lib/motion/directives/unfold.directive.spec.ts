import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LcUnfoldDirective } from './unfold.directive';

@Component({
  imports: [LcUnfoldDirective],
  template: `
    <div style="display: flex; flex-direction: column; row-gap: 24px">
      <p>avant</p>
      @if (shown()) { <div id="field" lcUnfold>champ</div> }
      @if (group()) { <ul id="group" lcUnfold="group"></ul> }
      @if (off()) { <div id="off" [lcUnfold]="null">rien</div> }
    </div>`,
})
class HostComponent {
  readonly shown = signal(false);
  readonly group = signal(false);
  readonly off = signal(false);
}

describe('lcUnfold (M6, M7)', () => {
  let calls: { id: string; frames: Keyframe[]; duration: number; end: () => void; cancel: ReturnType<typeof vi.fn> }[];

  beforeEach(() => {
    calls = [];
    document.documentElement.style.cssText = '--lc-sys-duration-fast: 150ms; --lc-sys-duration-normal: 250ms; --lc-disclosure-exit-duration: 100ms; --lc-sys-easing-out: ease-out';
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    (Element.prototype as { animate?: unknown }).animate = function (this: Element, frames: Keyframe[], { duration }: { duration: number }) {
      let end = () => {};
      const finished = new Promise<void>((resolve) => (end = resolve));
      const cancel = vi.fn();
      calls.push({ id: this.id, frames, duration, end, cancel });
      return { finished, cancel };
    };
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    document.documentElement.style.cssText = '';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const setup = async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const set = async (name: 'shown' | 'group' | 'off', value: boolean) => {
      fixture.componentInstance[name].set(value);
      await fixture.whenStable();
    };
    return { fixture, set, find: (id: string) => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`) };
  };

  it('ouvre la place, écart compris : 150 ms pour un champ, 250 ms pour un groupe, sans fondu', async () => {
    const { set } = await setup();
    await set('shown', true);
    await set('group', true);
    expect(calls.map(({ id, duration }) => [id, duration])).toEqual([['field', 150], ['group', 250]]);
    expect(calls[0].frames[0]).toMatchObject({ height: '0px', marginBlockEnd: '-24px' });
    expect(calls.every(({ frames }) => frames.every((frame) => !('opacity' in frame)))).toBe(true);
  });

  /** jsdom ne joue pas `animate.leave` : on l'appelle comme Angular le ferait. */
  const leave = (directive: LcUnfoldDirective, target: HTMLElement) => {
    const animationComplete = vi.fn();
    (directive as unknown as { leave(event: unknown): void }).leave({ target, animationComplete });
    return animationComplete;
  };

  it('à la sortie, l’élément part aussitôt (Angular ne retient rien) et une copie vide referme sa place', async () => {
    const { fixture, set, find } = await setup();
    await set('shown', true);
    const field = find('field')!;
    const gone = leave(fixture.debugElement.query(By.directive(LcUnfoldDirective)).injector.get(LcUnfoldDirective), field);
    expect(gone).toHaveBeenCalledOnce();
    const room = field.previousElementSibling as HTMLElement;
    expect([room.textContent, room.id, room.getAttribute('aria-hidden'), room.inert]).toEqual(['', '', 'true', true]);
    expect(calls[1].duration).toBe(100);
    expect(calls[1].frames[1]).toMatchObject({ height: '0px', marginBlockEnd: '-24px' });
    calls[1].end();
    await vi.waitFor(() => expect(room.isConnected).toBe(false));
  });

  it('pas pendant qu’une page en remplace une autre ; de nouveau ensuite', async () => {
    const copy = document.body.appendChild(document.createElement('div'));
    copy.setAttribute('data-lc-page-copy', '');
    const { set } = await setup();
    await set('shown', true);
    expect(calls).toEqual([]);
    copy.remove();
    await set('group', true);
    expect(calls.map(({ id }) => id)).toEqual(['group']);
  });

  it('`null`, mouvement réduit, élément masqué : rien ne joue et le retrait est immédiat', async () => {
    const { set, find } = await setup();
    await set('off', true);
    await set('off', false);
    expect(find('off')).toBeNull();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await set('shown', true);
    await set('shown', false);
    await vi.waitFor(() => expect(find('field')).toBeNull());
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.mocked(Element.prototype.getClientRects).mockReturnValue([] as unknown as DOMRectList);
    await set('group', true);
    await set('group', false);
    await vi.waitFor(() => expect(find('group')).toBeNull());
    expect(calls).toEqual([]);
  });
});
