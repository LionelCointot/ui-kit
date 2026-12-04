import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LC_DEFAULT_ICONS, LC_LABELS, LC_LABELS_EN, LC_LABELS_FR, LcIconComponent, type LcLabels } from '@lionelcointot/ui-angular';
import { LcFileSlotComponent, type LcFileRefusal, type LcFileSlotFile } from '../public-api';

// Acceptation de docs/specs/2026-12-depot-de-fichier-en-ligne.md (v5, sections 0 bis et 5.4 bis), écrite avant le code : rouge attendu (file-slot.component.ts absent).
// Navigateur (mesures, filechooser, axe, contrastes forcés, invite de glisser) : tools/qa/file-slot-browser.mjs. Statique : tools/qa/file-slot.static.test.mjs.
// Non couvert ici : CA-1 « detail non vide non affiché sans fichier » (en v5 `detail` est porté par chaque fichier : sans fichier, rien à afficher).

@Component({
  imports: [LcFileSlotComponent],
  template: `<lc-file-slot [label]="label()" [files]="files()" [maxFiles]="maxFiles()" [accept]="accept()" [rejectionMessage]="message()"
    [disabled]="disabled()" [iconOnly]="iconOnly()"
    (filesAdded)="added.push($event)" (rejected)="rejections.push($event)" (remove)="removed.push($event)" (manage)="managed = managed + 1" />`,
})
class HostComponent {
  readonly label = signal('Pièce d\'identité');
  readonly files = signal<readonly LcFileSlotFile[]>([]);
  readonly maxFiles = signal(1);
  readonly accept = signal('');
  readonly message = signal<string | null>(null);
  readonly disabled = signal(false);
  readonly iconOnly = signal(true);
  readonly added: File[][] = [];
  readonly rejections: LcFileRefusal[][] = [];
  readonly removed: LcFileSlotFile[] = [];
  managed = 0;
}

const pdf = (name = 'a.pdf') => new File([new Uint8Array(4)], name, { type: 'application/pdf' });
const png = (name = 'a.png') => new File([new Uint8Array(4)], name, { type: 'image/png' });
const provided = (name = 'cni.pdf', extra: Partial<LcFileSlotFile> = {}): LcFileSlotFile => ({ name, size: 2048, ...extra });
const squash = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, '');

/** jsdom n'a ni DataTransfer ni DragEvent : un événement ordinaire porte ce que le composant lit (précédent : message-composer.attachments.spec.ts). */
function dragEvent(type: string, files: File[], init: { relatedTarget?: EventTarget | null; types?: string[] } = {}): DragEvent {
  const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
  Object.defineProperties(event, {
    dataTransfer: { value: { types: init.types ?? (files.length ? ['Files'] : []), files, dropEffect: 'move' } },
    relatedTarget: { value: init.relatedTarget ?? null },
  });
  return event;
}

async function setup() {
  const fixture = TestBed.createComponent(HostComponent);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const host = fixture.componentInstance;
  const q = <T extends HTMLElement>(selector: string) => element.querySelector<T>(selector);
  const api = {
    host, element, q,
    slot: () => q('lc-file-slot')!,
    row: () => q('.lc-file-slot__row')!,
    input: () => q<HTMLInputElement>('input[type="file"]')!,
    buttons: () => [...element.querySelectorAll<HTMLButtonElement>('button')],
    choose: () => q<HTMLButtonElement>('.lc-file-slot__actions button')!,
    alerts: () => [...element.querySelectorAll<HTMLElement>('[role="alert"]')],
    settle: () => fixture.whenStable(),
    pick: async (files: File[]) => { // le choix au sélecteur natif : `files` du champ, puis `change`
      Object.defineProperty(api.input(), 'files', { value: Object.assign(files.slice(), { item: (i: number) => files[i] ?? null }), configurable: true });
      api.input().dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();
    },
    drop: async (files: File[]) => { api.row().dispatchEvent(dragEvent('drop', files)); await fixture.whenStable(); },
  };
  return api;
}
const name = (b: Element) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim();
const live = (el: HTMLElement) => el.querySelector('[aria-live="polite"]')?.textContent ?? '';

describe('lc-file-slot : acceptation (CA-n de docs/specs/2026-12-depot-de-fichier-en-ligne.md)', () => {
  describe('états', () => {
    it('CA-1 sans fichier : pastille « Manquant » avec icône, label, « Aucun fichier », un seul bouton « Déposer : {label} »', async () => {
      const { element, q, buttons } = await setup();
      expect(q('.lc-file-slot__status')!.textContent).toContain('Manquant');
      expect(q('.lc-file-slot__status lc-icon')).not.toBeNull();
      expect(q('.lc-file-slot__label')!.textContent).toContain('Pièce d\'identité');
      expect(q('.lc-file-slot__file')!.textContent).toContain('Aucun fichier');
      expect(buttons().length).toBe(1);
      expect(name(buttons()[0])).toBe('Déposer : Pièce d\'identité');
      expect(element.textContent).not.toContain('Fourni');
    });

    it('CA-2 avec un fichier : pastille « Fourni » avec icône ; nom, poids et detail séparés par « · » ; « Remplacer : {label} » et « Retirer {label} »', async () => {
      const { host, element, q, buttons, settle } = await setup();
      host.files.set([provided('cni.pdf', { detail: 'déposé le 2 décembre' })]);
      await settle();
      expect(q('.lc-file-slot__status')!.textContent).toContain('Fourni');
      expect(q('.lc-file-slot__status lc-icon')).not.toBeNull();
      const zone = q('.lc-file-slot__file')!;
      expect(squash(zone.textContent)).toMatch(/^cni\.pdf·2Ko·déposéle2décembre$/);
      const seps = [...zone.querySelectorAll('[aria-hidden="true"]')].filter((e) => e.textContent?.trim() === '·');
      expect(seps.length).toBe(2);
      expect(buttons().map(name)).toEqual(['Remplacer : Pièce d\'identité', 'Retirer Pièce d\'identité']);
      expect(element.textContent).not.toContain('Aucun fichier');
    });

    it('CA-3 detail vide : nom et poids, un seul « · », aucun texte de détail', async () => {
      const { host, q, settle } = await setup();
      host.files.set([provided('cni.pdf')]);
      await settle();
      const zone = q('.lc-file-slot__file')!;
      expect(squash(zone.textContent)).toMatch(/^cni\.pdf·2Ko$/);
      expect([...zone.querySelectorAll('[aria-hidden="true"]')].filter((e) => e.textContent?.trim() === '·').length).toBe(1);
    });
  });

  describe('sorties', () => {
    it('CA-4 le bouton de choix appelle click() du champ natif une fois ; sans multiple, accept repris', async () => {
      const { host, input, choose, settle } = await setup();
      host.accept.set('.pdf,image/png');
      await settle();
      const click = vi.spyOn(input(), 'click');
      choose().click();
      expect(click).toHaveBeenCalledTimes(1);
      expect(input().multiple).toBe(false);
      expect(input().getAttribute('accept')).toBe('.pdf,image/png');
    });

    it('CA-5 un fichier choisi émet filesAdded une fois avec ce File, sans rejected', async () => {
      const { host, pick } = await setup();
      const file = pdf();
      await pick([file]);
      expect(host.added.length).toBe(1);
      expect(host.added[0].length).toBe(1);
      expect(host.added[0][0]).toBe(file);
      expect(host.rejections.length).toBe(0);
    });

    it('CA-7 accept=".pdf" : un .png choisi émet rejected [{ file, reason: type }], pas filesAdded', async () => {
      const { host, settle, pick } = await setup();
      host.accept.set('.pdf');
      await settle();
      const file = png();
      await pick([file]);
      expect(host.rejections).toEqual([[{ file, reason: 'type' }]]);
      expect(host.added.length).toBe(0);
    });

    it('CA-8 « Retirer » émet remove une fois, avec le fichier retiré', async () => {
      const { host, buttons, settle } = await setup();
      const f = provided();
      host.files.set([f]);
      await settle();
      buttons().find((b) => name(b).startsWith('Retirer'))!.click();
      expect(host.removed.length).toBe(1);
      expect(host.removed[0]).toEqual(f);
    });

    it('CA-8 disabled : tous les boutons ont l\'attribut disabled, un clic n\'émet rien', async () => {
      const { host, buttons, settle } = await setup();
      host.files.set([provided()]);
      host.disabled.set(true);
      await settle();
      expect(buttons().length).toBe(2);
      for (const b of buttons()) { expect(b.hasAttribute('disabled')).toBe(true); b.click(); }
      expect(host.removed.length + host.added.length + host.rejections.length + host.managed).toBe(0);
    });
  });

  describe('refus', () => {
    it('CA-9 sans fichier : un seul role="alert" dans .lc-file-slot__message, avec icône et texte ; pastille « Manquant » ; nul : aucune alerte', async () => {
      const { host, q, alerts, settle } = await setup();
      expect(alerts().length).toBe(0);
      host.message.set('Fichier trop lourd');
      await settle();
      expect(alerts().length).toBe(1);
      expect(alerts()[0].closest('.lc-file-slot__message')).not.toBeNull();
      expect(alerts()[0].querySelector('lc-icon')).not.toBeNull();
      expect(alerts()[0].textContent).toContain('Fichier trop lourd');
      expect(q('.lc-file-slot__status')!.textContent).toContain('Manquant');
      host.message.set(null);
      await settle();
      expect(alerts().length).toBe(0);
    });

    it('CA-9 avec un fichier présent : pastille « Fourni » et message affiché', async () => {
      const { host, q, alerts, settle } = await setup();
      host.files.set([provided()]);
      host.message.set('Remplacement refusé');
      await settle();
      expect(q('.lc-file-slot__status')!.textContent).toContain('Fourni');
      expect(alerts().length).toBe(1);
      expect(alerts()[0].textContent).toContain('Remplacement refusé');
    });

    it('CA-10 même message : l\'alerte est un nœud neuf après un choix refusé, après un choix accepté, et une seconde fois ; stable sans tentative', async () => {
      const { host, alerts, settle, pick } = await setup();
      host.accept.set('.pdf');
      host.message.set('Raison');
      host.files.set([provided('cni.pdf', { detail: 'avant' })]);
      await settle();
      let before = alerts()[0];
      await pick([png()]); // refusé par le filtre : rejected
      expect(before.isConnected).toBe(false);
      expect(alerts().length).toBe(1);
      expect(alerts()[0].textContent).toContain('Raison');
      before = alerts()[0];
      await pick([pdf()]); // accepté : filesAdded (le refus est décidé ensuite par l'application)
      expect(before.isConnected).toBe(false);
      expect(alerts()[0].textContent).toContain('Raison');
      before = alerts()[0];
      await pick([pdf()]); // une seconde fois
      expect(before.isConnected).toBe(false);
      expect(alerts().length).toBe(1);
      before = alerts()[0];
      host.files.set([provided('cni.pdf', { detail: 'après' })]); // aucune tentative
      await settle();
      expect(alerts()[0]).toBe(before);
    });

    it('CA-10 un sélecteur annulé (aucun fichier) ne recrée pas l\'alerte', async () => {
      const { host, alerts, settle, pick } = await setup();
      host.message.set('Raison');
      await settle();
      const before = alerts()[0];
      await pick([]);
      expect(alerts()[0]).toBe(before);
      expect(host.added.length + host.rejections.length).toBe(0);
    });
  });

  describe('accessibilité', () => {
    it('CA-11 exactement un [role=group] nommé par label ; l\'alerte n\'a pas d\'ancêtre [aria-live]', async () => {
      const { host, slot, alerts, settle } = await setup();
      host.message.set('Raison');
      await settle();
      const groups = [...slot().querySelectorAll('[role="group"]'), ...(slot().matches('[role="group"]') ? [slot()] : [])];
      expect(groups.length).toBe(1);
      const g = groups[0];
      const labelledby = g.getAttribute('aria-labelledby');
      const accessible = g.getAttribute('aria-label') ?? labelledby?.split(' ').map((id) => document.getElementById(id)?.textContent?.trim()).join(' ');
      expect(accessible).toBe('Pièce d\'identité');
      expect(alerts()[0].closest('[aria-live]')).toBeNull();
    });

    it('CA-12 après un choix puis fichier fourni : même bouton focalisé, « Remplacer : {label} », annonce ; après « Retirer » : focus sur le bouton de choix, annonce du retrait', async () => {
      const { host, element, choose, buttons, settle, pick } = await setup();
      const first = choose();
      first.focus();
      await pick([pdf('cni.pdf')]);
      host.files.set([provided('cni.pdf')]);
      await settle();
      expect(document.activeElement).toBe(first);
      expect(choose()).toBe(first);
      expect(name(first)).toBe('Remplacer : Pièce d\'identité');
      expect(live(element)).toContain(LC_LABELS_FR.fileUploadAnnounceDone('cni.pdf'));
      buttons().find((b) => name(b).startsWith('Retirer'))!.click();
      host.files.set([]);
      await settle();
      expect(document.activeElement).toBe(choose());
      expect(live(element)).toContain(LC_LABELS_FR.fileUploadAnnounceRemoved('cni.pdf'));
    });

    it('CA-13 label, nom de fichier, detail et message valant <b>x</b> sont du texte, sans élément b', async () => {
      const { host, element, settle } = await setup();
      host.label.set('<b>x</b>');
      host.files.set([provided('<b>x</b>', { detail: '<b>x</b>' })]);
      host.message.set('<b>x</b>');
      await settle();
      expect(element.querySelector('b')).toBeNull();
      expect(element.textContent!.split('<b>x</b>').length - 1).toBeGreaterThanOrEqual(4);
    });

    it('CA-14 chaque libellé ajouté existe en français et en anglais', () => {
      const keys = ['fileSlotMissing', 'fileSlotProvided', 'fileSlotEmpty', 'fileSlotChoose', 'fileSlotReplace', 'fileSlotChooseFor', 'fileSlotReplaceFor',
        'fileSlotAdd', 'fileSlotAddFor', 'fileSlotUpTo', 'fileSlotCount', 'fileSlotCountFull', 'fileSlotManage', 'fileSlotManageFor'] as const;
      for (const labels of [LC_LABELS_FR, LC_LABELS_EN] as unknown as Record<string, unknown>[]) {
        for (const key of keys) {
          const v = labels[key];
          expect(v, key).toBeDefined();
          const text = typeof v === 'function' ? (v as (...a: unknown[]) => string)('X', 3) : v;
          expect(typeof text === 'string' && text.length > 0, key).toBe(true);
        }
      }
      expect(LC_LABELS_EN['fileSlotMissing' as keyof LcLabels]).not.toBe(LC_LABELS_FR['fileSlotMissing' as keyof LcLabels]);
    });

    it('CA-14 avec LC_LABELS où chaque libellé vaut sa clé, tout texte, aria-label et title visibles sont une clé ou une donnée injectée', async () => {
      const own = (k: string) => /^fileSlot|^fileUploadRemove|^fileUploadAnnounce/.test(k);
      const keyed = Object.fromEntries(Object.entries(LC_LABELS_FR).map(([k, v]) => [k, !own(k) ? v : typeof v === 'function' ? () => `"${k}"` : `"${k}"`])) as unknown as LcLabels;
      TestBed.overrideProvider(LC_LABELS, { useValue: keyed });
      const { host, element, settle } = await setup();
      const injected = ['Pièce X', 'cni.pdf', 'le 2 décembre', 'Raison'];
      const leftover = () => {
        let texts = [element.textContent ?? '', ...[...element.querySelectorAll('[aria-label],[title]')].flatMap((e) => [e.getAttribute('aria-label') ?? '', e.getAttribute('title') ?? ''])];
        texts = texts.map((t) => { for (const d of injected) t = t.split(d).join(''); return t.replace(/"[A-Za-z]+"/g, '').replace(/\d+\s*Ko/g, '').replace(/[\s·,]/g, ''); });
        return texts.join('');
      };
      host.label.set('Pièce X');
      await settle();
      expect(leftover()).toBe('');
      host.files.set([provided('cni.pdf', { detail: 'le 2 décembre' })]);
      host.message.set('Raison');
      await settle();
      expect(leftover()).toBe('');
      host.maxFiles.set(3);
      host.files.set([provided('cni.pdf'), provided('cni.pdf')]);
      await settle();
      expect(leftover()).toBe('');
    });
  });

  describe('dépôt par glisser', () => {
    const three = () => [png('a.png'), pdf('b.pdf'), pdf('c.pdf')];

    it('CA-25 accept=".pdf" : a.png, b.pdf, c.pdf émet filesAdded [b.pdf], rejected a.png (type) et c.pdf (count) ; même résultat avec un fichier présent', async () => {
      const { host, settle, drop } = await setup();
      host.accept.set('.pdf');
      await settle();
      const [a, b, c] = three();
      await drop([a, b, c]);
      expect(host.added).toEqual([[b]]);
      expect(host.rejections.flat()).toEqual([{ file: a, reason: 'type' }, { file: c, reason: 'count' }]);
      host.added.length = 0; host.rejections.length = 0;
      host.files.set([provided()]);
      await settle();
      await drop([a, b, c]);
      expect(host.added).toEqual([[b]]);
      expect(host.rejections.flat()).toEqual([{ file: a, reason: 'type' }, { file: c, reason: 'count' }]);
    });

    it('CA-26 le signal suit Files : pas pour du texte ou un lien ; dragleave vers un descendant le laisse, sorti de la ligne ou drop le retire', async () => {
      const { slot, row, buttons, settle } = await setup();
      const dragging = () => slot().classList.contains('lc-file-slot--dragging');
      for (const types of [['text/plain'], ['text/uri-list']]) {
        row().dispatchEvent(dragEvent('dragenter', [], { types }));
        await settle();
        expect(dragging()).toBe(false);
      }
      row().dispatchEvent(dragEvent('dragenter', [png()]));
      await settle();
      expect(dragging()).toBe(true);
      row().dispatchEvent(dragEvent('dragleave', [png()], { relatedTarget: buttons()[0] }));
      await settle();
      expect(dragging()).toBe(true);
      row().dispatchEvent(dragEvent('dragleave', [png()], { relatedTarget: document.body }));
      await settle();
      expect(dragging()).toBe(false);
      row().dispatchEvent(dragEvent('dragenter', [png()]));
      await settle();
      row().dispatchEvent(dragEvent('drop', [png()]));
      await settle();
      expect(dragging()).toBe(false);
    });

    it('CA-27 dragover et drop de fichiers ont defaultPrevented, même disabled ; disabled : rien d\'émis, jamais de classe de glisser', async () => {
      const { host, slot, row, settle } = await setup();
      host.disabled.set(true);
      await settle();
      row().dispatchEvent(dragEvent('dragenter', [pdf()]));
      await settle();
      expect(slot().classList.contains('lc-file-slot--dragging')).toBe(false);
      const over = dragEvent('dragover', [pdf()]);
      const drop = dragEvent('drop', [pdf()]);
      row().dispatchEvent(over);
      row().dispatchEvent(drop);
      await settle();
      expect(over.defaultPrevented).toBe(true);
      expect(drop.defaultPrevented).toBe(true);
      expect(host.added.length + host.rejections.length).toBe(0);
      expect(slot().classList.contains('lc-file-slot--dragging')).toBe(false);
    });
  });

  describe('plusieurs fichiers (maxFiles > 1)', () => {
    const three = (host: HostComponent) => host.files.set([provided('a.pdf'), provided('b.pdf'), provided('c.pdf')]);

    it('CA-29 maxFiles 3, vide : « Aucun fichier · jusqu\'à 3 », un seul bouton nommé fileSlotAddFor(label), champ avec multiple', async () => {
      const { host, q, input, buttons, settle } = await setup();
      host.maxFiles.set(3);
      await settle();
      expect(squash(q('.lc-file-slot__file')!.textContent)).toContain(squash('Aucun fichier · jusqu\'à 3'));
      expect(buttons().length).toBe(1);
      expect(name(buttons()[0])).toBe(LC_LABELS_FR.fileSlotAddFor('Pièce d\'identité'));
      expect(input().multiple).toBe(true);
    });

    it('CA-30 maxFiles 3, deux fichiers : « Fourni », les noms, « 2 sur 3 fichiers », un seul bouton « Gérer » qui émet manage une fois ; trois : « 3 sur 3 · maximum atteint »', async () => {
      const { host, q, buttons, settle } = await setup();
      host.maxFiles.set(3);
      host.files.set([provided('a.pdf'), provided('b.pdf')]);
      await settle();
      expect(q('.lc-file-slot__status')!.textContent).toContain('Fourni');
      const zone = squash(q('.lc-file-slot__file')!.textContent);
      expect(zone).toContain('a.pdf');
      expect(zone).toContain('b.pdf');
      expect(zone).toContain('2sur3fichiers');
      expect(buttons().length).toBe(1);
      expect(name(buttons()[0])).toBe('Gérer les fichiers : Pièce d\'identité');
      buttons()[0].click();
      expect(host.managed).toBe(1);
      expect(host.removed.length).toBe(0);
      three(host);
      await settle();
      expect(squash(q('.lc-file-slot__file')!.textContent)).toContain(squash('3 sur 3 · maximum atteint'));
    });

    it('CA-31 un fichier sur trois : un dépôt de trois pdf émet filesAdded avec les deux premiers et rejected avec le troisième (count) ; au choix de même ; à trois fichiers, seulement rejected', async () => {
      const { host, settle, drop, pick } = await setup();
      host.maxFiles.set(3);
      host.files.set([provided('a.pdf')]);
      await settle();
      const [x, y, z] = [pdf('x.pdf'), pdf('y.pdf'), pdf('z.pdf')];
      await drop([x, y, z]);
      expect(host.added).toEqual([[x, y]]);
      expect(host.rejections.flat()).toEqual([{ file: z, reason: 'count' }]);
      host.added.length = 0; host.rejections.length = 0;
      await pick([x, y, z]);
      expect(host.added).toEqual([[x, y]]);
      expect(host.rejections.flat()).toEqual([{ file: z, reason: 'count' }]);
      host.added.length = 0; host.rejections.length = 0;
      three(host);
      await settle();
      await drop([x]);
      expect(host.added.length).toBe(0);
      expect(host.rejections.flat()).toEqual([{ file: x, reason: 'count' }]);
    });
  });

  describe('livraison', () => {
    it('CA-21 LcFileSlotComponent, LcFileSlotFile et LcFileRefusal s\'importent du point d\'entrée forms ; lc-icon circle-minus se rend sans avertissement', async () => {
      expect(LcFileSlotComponent).toBeDefined();
      const sample: { file: LcFileSlotFile; refusal: LcFileRefusal } = { file: { name: 'a', size: 1, detail: 'd' }, refusal: { file: pdf(), reason: 'count' } };
      expect(sample.file.name).toBe('a');
      expect(LC_DEFAULT_ICONS['circle-minus']).toBeTruthy();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      try {
        @Component({ imports: [LcIconComponent], template: `<lc-icon name="circle-minus" />` })
        class IconHostComponent {}
        const fixture = TestBed.createComponent(IconHostComponent);
        await fixture.whenStable();
        expect((fixture.nativeElement as HTMLElement).querySelector('svg')).not.toBeNull();
        expect(warn).not.toHaveBeenCalled();
      } finally { warn.mockRestore(); }
    });
  });
});
