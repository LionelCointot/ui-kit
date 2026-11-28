// Attentes sur condition pour les harnais navigateur (remplacent les pauses fixes) : `calm` = plus aucune animation finie en cours pendant `ms`.
// Les boucles infinies ne finissent jamais et une animation `fill: forwards` terminée reste dans `getAnimations()` : ni l'une ni l'autre n'est attendue.

/** Attend `ms` de calme (une animation qui démarre dans cette fenêtre la prolonge) ; faux après `timeout` ms. */
export const calm = (page, ms = 250, timeout = 15000) => page.evaluate(async ({ ms, timeout }) => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const running = () => document.getAnimations().some((a) => Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.playState === 'running' || a.pending));
  const end = performance.now() + timeout;
  let calmSince = performance.now();
  await frame();
  while (performance.now() < end) {
    if (running()) calmSince = performance.now();
    else if (performance.now() - calmSince >= ms) return true;
    await frame();
  }
  return false;
}, { ms, timeout });

/** Attend que la boîte de `selector` ne bouge plus pendant 5 images (un élément à animation longue ou infinie, comme un toast). */
export const stable = (page, selector, timeout = 15000) => page.evaluate(async ({ selector, timeout }) => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const key = () => JSON.stringify(document.querySelector(selector)?.getBoundingClientRect());
  const end = performance.now() + timeout;
  let last = key(), same = 0;
  while (performance.now() < end) {
    await frame();
    const now = key();
    same = now === last ? same + 1 : 0;
    last = now;
    if (same >= 5) return true;
  }
  return false;
}, { selector, timeout });

/**
 * CA-4 de 2026-12-mouvement-complements : retire la ligne `index` de `rowSel` par `action` et relève ce qui s'observe (boîte noire, aucun nom de classe interne hors `lc-leave` / `data-leaving`) :
 * la ligne retirée porte `lc-leave` puis quitte le DOM (durée entre les deux), les suivantes sont, dès leur glissement et mises à t = 0, à leur ancienne place, et finissent à leur place réelle (± 0,5 px : aucun décalage résiduel),
 * et à la fin la ligne qui contient le focus. Rend le relevé ; `removalChecks` l'assert.
 */
export async function removal(page, rowSel, index, action) {
  await page.evaluate(({ rowSel, index }) => {
    const rows = [...document.querySelectorAll(rowSel)];
    const pos = (r) => { const b = r.getBoundingClientRect(); return [b.left, b.top]; };
    const rec = (window.__rm = { rows, index, gone: rows[index], before: rows.map(pos), frames: [], start: null, end: null, armed: false, stop: false });
    const tick = (now) => {
      if (rec.stop) return;
      rec.frames.push({ t: now, connected: rec.gone.isConnected, leave: rec.gone.classList.contains('lc-leave') || rec.gone.hasAttribute('data-leaving') });
      if (!rec.gone.isConnected && rec.start === null) {
        if (!rec.armed) rec.armed = true; // une image de plus : le glissement des suivantes est créé après le retrait
        else {
          const followers = rows.map((r, i) => [r, i]).filter(([r, i]) => i > index && r.isConnected);
          const anims = followers.flatMap(([r]) => r.getAnimations().filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime)));
          anims.forEach((a) => { a.pause(); a.currentTime = 0; });
          rec.start = followers.map(([r, i]) => { const [x, y] = pos(r); return Math.max(Math.abs(x - rec.before[i][0]), Math.abs(y - rec.before[i][1])); });
          anims.forEach((a) => a.finish());
          const fin = followers.map(([r]) => pos(r));
          anims.forEach((a) => a.cancel());
          rec.end = followers.map(([r], j) => { const [x, y] = pos(r); return Math.max(Math.abs(x - fin[j][0]), Math.abs(y - fin[j][1])); }); // fin du glissement = place réelle (aucun décalage résiduel)
          rec.glides = anims.length;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { rowSel, index });
  await action();
  await calm(page, 150);
  return page.evaluate(() => {
    const r = window.__rm; r.stop = true;
    const firstLeave = r.frames.find((f) => f.leave), gone = r.frames.find((f) => !f.connected);
    return { leaveFrames: r.frames.filter((f) => f.leave).length, leaveMs: firstLeave && gone ? gone.t - firstLeave.t : null, removed: !r.gone.isConnected, start: r.start, end: r.end, glides: r.glides ?? 0, focusIn: r.rows.findIndex((row) => row.isConnected && row.contains(document.activeElement)), active: document.activeElement?.outerHTML.slice(0, 90) };
  });
}

/** Les assertions de `removal` ; `exitMs` = jeton `duration-exit` ; `want` = indice (dans les lignes d'origine) de la ligne qui doit avoir le focus, ou -1 si c'est un contrôle hors des lignes (champ, bouton d'ajout). `check(ok, label, detail)`. */
export function removalChecks(check, label, r, exitMs, want, glide = true) {
  check(r.leaveFrames >= 5 && r.removed && r.leaveMs !== null && r.leaveMs >= exitMs - 20 && r.leaveMs <= exitMs + 60, `CA-4 ${label} : la ligne retirée porte lc-leave pendant ${exitMs} ms (duration-exit) puis quitte le DOM`, JSON.stringify({ images: r.leaveFrames, ms: r.leaveMs, retirée: r.removed }));
  if (glide) {
    check(r.glides > 0 && r.start?.every((d) => d <= 0.5), `CA-4 ${label} : les suivantes glissent (lcFlip) depuis leur ancienne place (± 0,5 px)`, JSON.stringify({ glissements: r.glides, écarts: r.start }));
    check(r.glides > 0 && r.end?.length > 0 && r.end.every((d) => d <= 0.5), `CA-4 ${label} : le glissement des suivantes finit à leur place réelle (± 0,5 px)`, JSON.stringify(r.end));
  }
  check(r.focusIn === want && (want >= 0 || !/^<body/.test(r.active)), `CA-4 ${label} : focus sur ${want >= 0 ? `la ligne ${want}` : 'le champ ou le bouton d\'ajout'}`, JSON.stringify({ ligne: r.focusIn, actif: r.active }));
}
