// Acceptation de docs/specs/2026-12-mouvement-v2.md, tâche T3 : CA-7 (partie statique), contrat public de lcReveal / lcStagger (§5.1, §5.3), migration de data-table.
// Lancer : node --test tools/qa/motion-reveal.static.test.mjs
// T7 (CA-7, CA-17, CA-26) : `staggerDelay` et `lcCssMs` n'existent qu'une fois (runtime), contrat de `flip.ts` / `lcFlip`, data-table sans `fadeOut` ni contournement `tr.lc-leave`, plus aucune entrée de liste blanche pour data-table et message-thread.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, test } from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const angular = join(root, 'packages/angular');
const read = (file) => readFileSync(file, 'utf8');
const strip = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const sources = (dir, extensions) => readdirSync(dir, { withFileTypes: true, recursive: true })
  .filter((f) => f.isFile() && extensions.some((e) => f.name.endsWith(e)) && !/\.(spec|stories)\.ts$|\.stories\.|\.d\.ts$/.test(f.name))
  .map((f) => join(f.parentPath, f.name))
  .filter((f) => !/\/(node_modules|dist)\//.test(f));

describe('ancien bloc [lcReveal] retiré, motion.css en place (CA-7, §5.1)', () => {
  const sheet = join(angular, 'styles/ui-angular.css');
  const motion = join(angular, 'styles/motion.css');

  test('ui-angular.css ne contient plus de règle [lcReveal] ni de jeton --lc-reveal-*', () => {
    const css = strip(read(sheet));
    assert.doesNotMatch(css, /\[lcReveal\]/i, 'le sélecteur [lcReveal] existe encore dans ui-angular.css');
    // `--lc-reveal-curve` est la variable locale de motion.css (§13 T3) : le tiroir la surcharge (cascade en courbe soft) ; tout autre --lc-reveal-* reste interdit.
    assert.doesNotMatch(css, /--lc-reveal-(?!curve\b)/, 'un jeton --lc-reveal-* (hors --lc-reveal-curve) est encore lu par ui-angular.css');
  });

  test('ui-angular.css importe motion.css', () => {
    assert.match(strip(read(sheet)), /@import\s+(url\()?['"]?\.?\/?motion\.css['"]?\)?/, '@import "motion.css" absent de ui-angular.css');
  });

  test('motion.css porte lc-reveal-in, .lc-reveal et .lc-leave, avec .lc-leave après .lc-reveal', () => {
    assert.ok(existsSync(motion), 'packages/angular/styles/motion.css absent');
    const css = strip(read(motion));
    assert.match(css, /@keyframes\s+lc-reveal-in\b/, '@keyframes lc-reveal-in absent');
    const reveal = css.search(/\.lc-reveal\b(?!-)/);
    const leave = css.search(/\.lc-leave\b/);
    assert.ok(reveal >= 0, 'règle .lc-reveal absente');
    assert.ok(leave >= 0, 'règle .lc-leave absente');
    assert.ok(leave > reveal, '.lc-leave doit venir après .lc-reveal dans la feuille (essai 1)');
  });

  test('motion.css : durées, courbes et distances viennent des tokens sys, aucune valeur en dur', () => {
    assert.ok(existsSync(motion), 'packages/angular/styles/motion.css absent');
    const css = strip(read(motion));
    assert.doesNotMatch(css, /cubic-bezier\(/, 'une courbe en dur apparaît dans motion.css');
    assert.match(css, /--lc-reveal-duration/, 'la durée d\'entrée doit lire --lc-reveal-duration');
    assert.match(css, /--lc-reveal-curve: var\(--lc-reveal-easing\)/, 'la courbe d\'entrée par défaut doit lire --lc-reveal-easing (Talmo : power3.out)');
    assert.match(css, /--lc-sys-duration-exit/, 'la durée de sortie doit lire --lc-sys-duration-exit');
    assert.match(css, /--lc-sys-motion-stagger-cap/, 'le plafond de rang doit lire --lc-sys-motion-stagger-cap');
  });
});

describe('@keyframes, .animate( et getAnimations hors des emplacements autorisés (CA-7, CA-5 d\'architecture)', () => {
  const ALLOWED_DIRS = ['src/lib/motion/', 'styles/motion.css'];
  /** Liste blanche écrite, réduite aux exceptions justifiées (boucles de chargement, bandes indéterminées, défilement du texte tronqué : pas des entrées ni des sorties). Stricte : une entrée sans occurrence fait échouer le test. */
  const KEYFRAMES = {
    'src/lib/skeleton/skeleton.component.css': ['lc-skeleton-pulse'], // boucle de chargement, hors périmètre des primitives
    'src/lib/spinner/spinner.component.css': ['lc-spinner-spin', 'lc-spinner-pulse'], // boucle de chargement
    'src/lib/button/button.component.css': ['lc-button-spin'], // bouton en chargement
    'feedback/src/progress-bar/progress-bar.component.css': ['lc-progress-slide'], // bande indéterminée, gardée
    'forms/src/message-composer/message-composer.component.css': ['lc-message-composer-spin', 'lc-message-composer-slide'], // bande indéterminée et rotation d'envoi, gardées (la barre de progression passe par lcFill) ; la secousse de refus est la secousse commune lc-shake (erreur-de-formulaire CA-3)
    'forms/src/file-upload/file-upload.component.css': ['lc-file-upload-slide'], // bande indéterminée, gardée
    'data/src/data-table/column-filter.component.css': ['lc-column-filter-spin'], // indicateur de chargement
    'styles/ui-angular.css': ['lc-truncate-scroll'], // défilement du texte tronqué au survol (T12)
  };
  const WAAPI = {}; // aucune exception : toute animation WAAPI passe par lib/motion/ (lcAnimate)

  test('aucun @keyframes hors lib/motion/, motion.css et la liste blanche', () => {
    const offenders = [];
    for (const file of sources(angular, ['.css'])) {
      const where = relative(angular, file);
      if (ALLOWED_DIRS.some((d) => where.includes(d))) continue;
      for (const m of strip(read(file)).matchAll(/@keyframes\s+([\w-]+)/g)) {
        if (!(KEYFRAMES[where] ?? []).includes(m[1])) offenders.push(`${where} : @keyframes ${m[1]}`);
      }
    }
    assert.deepEqual(offenders, []);
  });

  test('liste blanche stricte : chaque @keyframes listé existe encore dans son fichier', () => {
    const stale = [];
    for (const [where, names] of Object.entries(KEYFRAMES)) {
      const file = join(angular, where);
      const css = existsSync(file) ? strip(read(file)) : '';
      for (const name of names) if (!new RegExp(`@keyframes\\s+${name}\\b`).test(css)) stale.push(`${where} : ${name}`);
    }
    assert.deepEqual(stale, [], 'entrée sans occurrence : la retirer de la liste blanche');
    assert.deepEqual(Object.keys(WAAPI).filter((where) => !existsSync(join(angular, where)) || !/\.animate\(|getAnimations/.test(strip(read(join(angular, where))))), []);
  });

  test('aucun .animate( ni getAnimations hors lib/motion/ et la liste blanche', () => {
    const offenders = [];
    for (const file of sources(angular, ['.ts'])) {
      const where = relative(angular, file);
      if (ALLOWED_DIRS.some((d) => where.includes(d)) || where in WAAPI) continue;
      const code = strip(read(file));
      if (/\.animate\(|getAnimations/.test(code)) offenders.push(where);
    }
    assert.deepEqual(offenders, []);
  });

  test('les keyframes de l\'entrée vivent dans motion.css, pas dans un composant', () => {
    const where = (n) => sources(angular, ['.css']).filter((f) => new RegExp(`@keyframes\\s+${n}\\b`).test(strip(read(f)))).map((f) => relative(angular, f));
    assert.deepEqual(where('lc-reveal-in'), ['styles/motion.css']);
  });
});

describe('contrat public de lcReveal et lcStagger (§5.3)', () => {
  const dir = join(angular, 'src/lib/motion/directives');
  const file = (name) => join(dir, name);

  test('les directives existent et sont exportées par public-api.ts', () => {
    assert.ok(existsSync(file('reveal.directive.ts')), 'lib/motion/directives/reveal.directive.ts absent');
    assert.ok(existsSync(file('stagger.directive.ts')), 'lib/motion/directives/stagger.directive.ts absent');
    const index = strip(read(join(angular, 'src/lib/motion/index.ts')));
    assert.match(index, /directives\/reveal\.directive/, 'index.ts doit réexporter reveal.directive');
    assert.match(index, /directives\/stagger\.directive/, 'index.ts doit réexporter stagger.directive');
  });

  test('sélecteurs, entrées et sortie déclarés par la spec', () => {
    const reveal = strip(read(file('reveal.directive.ts')));
    assert.match(reveal, /selector:\s*['"]\[lcReveal\]['"]/);
    assert.match(reveal, /lcRevealIndex/);
    assert.match(reveal, /animate\.leave['"]?\s*:\s*['"]lc-leave['"]/, 'host : animate.leave: \'lc-leave\'');
    assert.match(reveal, /lc-reveal-in/, 'la classe est retirée à animationend de lc-reveal-in');
    for (const variant of ['rise', 'drop', 'fade', 'scale', 'pop', 'left', 'right', 'tilt']) assert.match(reveal, new RegExp(`['"]${variant}['"]`), `variante ${variant} absente du type LcRevealVariant`);
    const stagger = strip(read(file('stagger.directive.ts')));
    assert.match(stagger, /selector:\s*['"]\[lcStagger\]['"]/);
    for (const pace of ['fine', 'normal', 'cards']) assert.match(stagger, new RegExp(`['"]${pace}['"]`), `rythme ${pace} absent du type LcStaggerPace`);
  });

  test('les quatre noms publics sont exportés', () => {
    const code = strip(read(file('reveal.directive.ts'))) + strip(read(file('stagger.directive.ts')));
    for (const name of ['LcRevealDirective', 'LcRevealVariant', 'LcStaggerDirective', 'LcStaggerPace']) assert.match(code, new RegExp(`export\\s+(class|type)\\s+${name}\\b`), `${name} non exporté`);
  });
});

describe('migration de data-table et des stories (§11, T3)', () => {
  test('plus aucun [attr.lcReveal] ni --lc-reveal-index dans les gabarits, composants et stories', () => {
    const offenders = [];
    for (const f of sources(join(angular), ['.html', '.ts'])) {
      if (/\[attr\.lcReveal\]|--lc-reveal-index/i.test(strip(read(f)))) offenders.push(relative(angular, f));
    }
    for (const f of [join(root, 'docs/storybook/foundations/foundation-pages.ts'), join(angular, 'forms/src/stories/motion.acceptance.qa.stories.ts')]) {
      if (existsSync(f) && /\[attr\.lcReveal\]|--lc-reveal-index/.test(read(f))) offenders.push(relative(root, f));
    }
    assert.deepEqual(offenders, []);
  });

  test('data-table importe LcRevealDirective (la cascade des cartes passe par la directive)', () => {
    const ts = strip(read(join(angular, 'data/src/data-table/data-table.component.ts')));
    assert.match(ts, /LcRevealDirective/, 'data-table.component.ts n\'importe pas LcRevealDirective');
  });
});

describe('T7 : un seul staggerDelay et un seul lcCssMs, dans le runtime (CA-7)', () => {
  for (const name of ['staggerDelay', 'lcCssMs']) {
    test(`${name} est défini une fois, sous src/lib/motion/runtime/`, () => {
      const found = sources(angular, ['.ts']).filter((f) => new RegExp(`(function|const)\\s+${name}\\b`).test(strip(read(f)))).map((f) => relative(angular, f));
      assert.equal(found.length, 1, `${name} défini dans : ${found.join(', ') || 'aucun fichier'}`);
      assert.match(found[0], /^src\/lib\/motion\/runtime\//);
    });
  }
});

describe('T7 : flip.ts et lcFlip (§5.1, §5.3), data-table sans contournement (§11)', () => {
  const motion = join(angular, 'src/lib/motion');
  const flip = join(motion, 'runtime/flip.ts');
  const directive = join(motion, 'directives/flip.directive.ts');

  test('flip.ts : lectures groupées, seuil de 0,5 px, tokens list-move, aucune durée ni courbe en dur', () => {
    assert.ok(existsSync(flip), 'lib/motion/runtime/flip.ts absent');
    const code = strip(read(flip));
    assert.match(code, /--lc-list-move-duration/);
    assert.match(code, /--lc-list-move-easing/);
    assert.match(code, /\b0\.5\b/, 'seuil de 0,5 px absent');
    assert.doesNotMatch(code, /cubic-bezier\(|duration\s*:\s*\d/, 'durée ou courbe en dur');
  });

  test('flip.directive.ts : [lcFlip], entrée lcFlip, LcFlipDirective exportée par index.ts', () => {
    assert.ok(existsSync(directive), 'lib/motion/directives/flip.directive.ts absent');
    const code = strip(read(directive));
    assert.match(code, /selector:\s*['"]\[lcFlip\]['"]/);
    assert.match(code, /export\s+class\s+LcFlipDirective\b/);
    assert.match(code, /lcFlip\s*=\s*input/);
    assert.match(strip(read(join(motion, 'index.ts'))), /directives\/flip\.directive/);
  });

  test('lcFlip ne pose pas de transform dans une feuille : WAAPI seulement (motion.css sans règle FLIP)', () => {
    assert.doesNotMatch(strip(read(join(angular, 'styles/motion.css'))), /lc-flip/i);
  });

  const table = join(angular, 'data/src/data-table');
  test('data-table : la sortie d\'une ligne est celle de lcReveal : ni fadeOut, ni animate.leave sur un <tr>, ni tr.lc-leave', () => {
    const bad = (file, re) => re.test(strip(read(join(table, file))));
    assert.ok(!bad('data-table.component.ts', /\bfadeOut\b/), 'data-table.component.ts : fadeOut');
    assert.ok(!bad('data-table.component.html', /\bfadeOut\b/), 'data-table.component.html : fadeOut');
    assert.ok(!bad('data-table.component.html', /<tr\b[^>]*animate\.leave/), 'data-table.component.html : animate.leave sur un <tr>');
    assert.ok(!bad('data-table.component.css', /tr\.lc-leave/), 'data-table.component.css : contournement tr.lc-leave de T3');
  });

  test('data-table : le glissement des lignes passe par lcFlip (gabarit) et plus par un FLIP maison', () => {
    assert.ok(/\[lcFlip\]/.test(strip(read(join(table, 'data-table.component.html')))), 'aucun [lcFlip] dans le gabarit');
    assert.ok(/LcFlipDirective/.test(strip(read(join(table, 'data-table.component.ts')))), 'LcFlipDirective non importée');
  });
});

describe('tests d\'architecture (ADR 0011, spec §5.1 point 4)', () => {
  test('aucun transform dans motion.css : entrée et sortie animent opacity + translate/scale/rotate, transform est réservé au FLIP et au survol (CA-18)', () => {
    /** Liste blanche : seules les règles FLIP (T7) et `.lc-lift` (T4, survol, ADR 0011) peuvent y figurer ; T7 l'alimentera en nommant le sélecteur. */
    const ALLOWED = ['.lc-lift'];
    // Exception écrite (erreur-de-formulaire CA-1) : la secousse commune est un translateX seul, mesuré en `transform` dans le navigateur.
    const css = strip(read(join(angular, 'styles/motion.css'))).replace(/@keyframes lc-shake\s*\{[\s\S]*?\}\s*\}/, '');
    const offenders = [...css.matchAll(/(?<![\w-])transform\b(?!-)/g)].map((m) => css.slice(css.lastIndexOf('}', m.index) + 1, m.index + 40).trim().replace(/\s+/g, ' '))
      .filter((rule) => !ALLOWED.some((s) => rule.includes(s)));
    assert.deepEqual(offenders, []);
  });

  /** Exceptions écrites (T10b, ADR 0011) : l'hôte est lui-même l'élément qui entre (carte, pile de cartes, ligne d'un fil) et n'a pas d'`animate.leave` propre ; une carte entre seule, sans attribut côté application. */
  const HOST_ENTERS = ['layout/src/card/card.component.ts', 'layout/src/card-stack/card-stack.component.ts', 'data/src/kpi-card/kpi-card.component.ts', 'data/src/activity-feed/activity-item.component.ts'];

  test('aucun lcReveal ni animate.leave sur l\'hôte d\'un composant du kit (host: {} et hostDirectives)', () => {
    const offenders = [];
    for (const file of sources(angular, ['.component.ts']).filter((f) => !/\/testing\//.test(f))) {
      const code = strip(read(file));
      for (const m of code.matchAll(/\bhost\s*:\s*\{/g)) {
        let depth = 1, i = m.index + m[0].length;
        while (depth && i < code.length) depth += code[i] === '{' ? 1 : code[i] === '}' ? -1 : 0, i++;
        if (/lcReveal|animate\.leave/.test(code.slice(m.index, i))) offenders.push(`${relative(angular, file)} : host`);
      }
      for (const m of code.matchAll(/\bhostDirectives\s*:\s*\[/g)) {
        const end = code.indexOf(']', m.index);
        if (/LcRevealDirective/.test(code.slice(m.index, end)) && !HOST_ENTERS.includes(relative(angular, file))) offenders.push(`${relative(angular, file)} : hostDirectives`);
      }
    }
    assert.deepEqual(offenders, []);
  });
});

describe('T4 : .lc-pulse, .lc-lift, lcFill, lcDraw dans motion.css (CA-12, CA-13, CA-30, CA-5)', () => {
  const css = () => strip(read(join(angular, 'styles/motion.css')));
  const block = (c, selector) => [...c.matchAll(new RegExp(`${selector.replace(/[.]/g, '\\.')}[^{}]*\\{([^}]*)\\}`, 'g'))].map((m) => m[1]).join(';');

  test('.lc-pulse : animation infinie qui lit les tokens --lc-live-* (aucune valeur en dur)', () => {
    const c = css();
    const rule = block(c, '.lc-pulse');
    assert.ok(rule, 'règle .lc-pulse absente de motion.css');
    assert.match(rule, /animation[^;]*infinite/, '.lc-pulse doit boucler (infinite)');
    assert.match(c, /--lc-live-duration/, 'durée : --lc-live-duration');
    assert.match(c, /--lc-live-opacity-from/);
    assert.match(c, /--lc-live-opacity-to/);
  });

  test('.lc-lift : survol réservé au pointeur fin, tokens --lc-lift-*, transition sur transform', () => {
    const c = css();
    assert.ok(block(c, '.lc-lift'), 'règle .lc-lift absente de motion.css');
    const media = [...c.matchAll(/@media([^{]*)\{((?:[^{}]|\{[^{}]*\})*)\}/g)].filter((m) => /\.lc-lift:hover/.test(m[2]));
    assert.ok(media.length, '.lc-lift:hover doit être dans un @media');
    assert.ok(media.every((m) => /pointer:\s*fine/.test(m[1])), 'le survol de .lc-lift exige (pointer: fine)');
    for (const t of ['--lc-lift-offset', '--lc-lift-duration', '--lc-lift-easing']) assert.match(c, new RegExp(t), `${t} non lu`);
    assert.match(block(c, '.lc-lift'), /transition[^;]*transform/, 'transition sur transform');
  });

  test('lcFill et lcDraw : le CSS lit --lc-progress et anime scale / stroke-dashoffset, jamais width ni transform', () => {
    const c = css();
    assert.match(c, /--lc-progress/, '--lc-progress non lu par motion.css');
    assert.match(c, /scale\s*:[^;]*--lc-progress/, 'scale doit dépendre de --lc-progress');
    assert.match(c, /stroke-dashoffset\s*:[^;]*--lc-progress/, 'stroke-dashoffset doit dépendre de --lc-progress');
    assert.doesNotMatch(c, /transition[^;]*\b(width|height)\b/, 'aucune transition de width ou height');
  });

  test('directives lcFill et lcDraw exportées par lib/motion/index.ts, avec LcFillAxis', () => {
    const index = read(join(angular, 'src/lib/motion/index.ts'));
    assert.match(index, /directives\/fill\.directive/);
    assert.match(index, /directives\/draw\.directive/);
    assert.match(read(join(angular, 'src/lib/motion/directives/fill.directive.ts')), /export type LcFillAxis\s*=\s*'x'\s*\|\s*'y'/);
  });
});

describe('T10a : barres en lcFill, toast, disclosure lisent leurs tokens (CA-25, §5.4.1)', () => {
  const css = (f) => strip(read(join(angular, f)));
  const ts = (f) => strip(read(join(angular, f)));

  test('les barres ne transitionnent plus width et passent par [lcFill] ; la bande indéterminée reste', () => {
    for (const [c, t, band] of [
      ['feedback/src/progress-bar/progress-bar.component.css', 'feedback/src/progress-bar/progress-bar.component.ts', 'lc-progress-slide'],
      ['forms/src/file-upload/file-upload.component.css', 'forms/src/file-upload/file-upload.component.ts', 'lc-file-upload-slide'],
      ['forms/src/message-composer/message-composer.component.css', 'forms/src/message-composer/message-composer.component.ts', 'lc-message-composer-slide'],
    ]) {
      assert.doesNotMatch(css(c), /transition:\s*width/, `${c} : transition sur width`);
      assert.match(css(c), new RegExp(`@keyframes\\s+${band}`), `${c} : bande indéterminée retirée`);
      assert.match(ts(t), /\[lcFill\]/, `${t} : [lcFill] absent`);
      assert.doesNotMatch(ts(t), /\[style\.width\.%\]/, `${t} : width inline`);
    }
    assert.match(ts('data/src/timeline-bar/timeline-bar.component.ts'), /\[lcFill\]/);
    assert.match(css('data/src/timeline-bar/timeline-bar.component.css'), /transition: flex-grow/);
    assert.match(ts('data/src/timeline-bar/timeline-bar.component.ts'), /lc-timeline-bar__track lc-fill-front/);
  });

  test('toast : animate.enter / animate.leave, keyframes dans motion.css sur les tokens toast.*', () => {
    const outlet = ts('feedback/src/toast/toast-outlet.component.ts');
    assert.match(outlet, /animate\.enter="lc-toast-enter"/);
    assert.match(outlet, /animate\.leave="lc-toast-leave"/);
    const motion = css('styles/motion.css');
    for (const t of ['enter-offset', 'enter-scale', 'enter-duration', 'enter-easing', 'exit-offset', 'exit-duration', 'exit-easing']) assert.match(motion, new RegExp(`--lc-toast-${t}`), `--lc-toast-${t} non lu`);
  });

  test('disclosure : durées d\'ouverture et de repli, décalage et chevron depuis disclosure.*', () => {
    const c = css('layout/src/disclosure/disclosure.component.css') + css('layout/src/disclosure/collapse.css'); // le mécanisme est partagé avec lc-card
    for (const t of ['enter-duration', 'exit-duration', 'offset', 'chevron-duration']) assert.match(c, new RegExp(`--lc-disclosure-${t}`), `--lc-disclosure-${t} non lu`);
    assert.doesNotMatch(c, /--lc-collapse-duration/);
  });
});

describe('fidélité au site Talmo (d08, d25, d46)', () => {
  test('d08 : les lignes de data-table gardent la courbe `out` après un filtre (aucune surcharge de --lc-reveal-curve)', () => {
    assert.doesNotMatch(read(join(angular, 'data/src/data-table/data-table.component.css')), /--lc-reveal-curve/);
  });
  test('d25 : le contenu du tiroir lit les jetons drawer.content-* (y, durée, départ, rythme)', () => {
    const css = read(join(angular, 'styles/motion.css'));
    // Départ et rythme sont hérités du conteneur (un lcStagger de l'application garde la priorité) ; y et durée vivent sur la ligne.
    const rule = (css.match(/\.lc-drawer__content \{([^}]*)\}/)?.[1] ?? '') + (css.match(/\.lc-drawer__content \.lc-reveal \{([^}]*)\}/)?.[1] ?? '');
    for (const name of ['offset', 'duration', 'delay', 'stagger']) assert.match(rule, new RegExp(`var\\(--lc-drawer-content-${name}\\)`));
  });
  test('d46 : l\'interrupteur n\'anime que la couleur de la piste et le glissement du bouton', () => {
    const css = read(join(angular, 'forms/src/switch/switch.component.css'));
    assert.equal((css.match(/transition:/g) ?? []).length, 3); // piste, bouton, mouvement réduit
    assert.doesNotMatch(css, /border-color var/);
  });
});
