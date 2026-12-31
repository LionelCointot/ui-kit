// fluide.mjs <storybook…> : images vraiment présentées pendant le zoom de l'agenda (trace du compositeur), processeur ×1 et ×4.
import { launch } from '../../../tools/qa/launch.mjs';
import { staticServer } from '../../../tools/qa/static-server.mjs';
const S = '<dossier des Storybook>'; const names = process.argv.slice(2); const N = +(process.env.N ?? 5);
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const b = await launch(); const out = {};
const STEPS = [['mois→semaine', 'week'], ['semaine→jour', 'day'], ['jour→semaine', 'week'], ['semaine→mois', 'month'], ['mois→jour', 'day'], ['jour→mois', 'month']];
const srv = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await staticServer(`${S}/sb-${n}`)])));
for (const width of (process.env.W ?? '1280,360').split(',').map(Number)) for (const rate of (process.env.X ?? '1,4').split(',').map(Number)) for (let run = 0; run < N; run++) for (const n of run % 2 ? names : [...names].reverse()) {
  const p = await b.newPage({ viewport: { width, height: 760 } }); const c = await p.context().newCDPSession(p);
  await p.addInitScript(() => { const o = MutationObserver.prototype.observe; MutationObserver.prototype.observe = function (t, x) { if (t?.id !== 'storybook-root' && t !== document.body) o.call(this, t, x); }; }); await p.goto(`${srv[n].base}/iframe.html?id=qa-bench--calendar&viewMode=story`); await p.waitForFunction(() => window.bench); await p.waitForTimeout(300);
  for (const v of ['week', 'day', 'month']) { await p.evaluate((v) => bench.view.set(v), v); await p.waitForTimeout(350); } // échauffement
  await p.waitForTimeout(300); await c.send('Emulation.setCPUThrottlingRate', { rate });
  for (const [label, view] of STEPS) {
    if (width < 640 && (view === 'week' || label.startsWith('semaine'))) continue;
    const events = []; const on = (e) => events.push(...e.value); c.on('Tracing.dataCollected', on);
    await c.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-devtools.timeline.frame', 'devtools.timeline.frame', 'blink.user_timing'] } });
    await p.evaluate(async (v) => { performance.mark('debut'); bench.view.set(v); await new Promise((r) => setTimeout(r, 560)); performance.mark('fin'); }, view);
    const ended = new Promise((r) => c.once('Tracing.tracingComplete', r)); await c.send('Tracing.end'); await ended; c.off('Tracing.dataCollected', on);
    const at = (name) => events.find((e) => e.name === name).ts; const [t0, t1] = [at('debut'), at('fin')];
    const draw = events.filter((e) => e.name === 'DrawFrame' && e.ts > t0 && e.ts < t1).map((e) => e.ts).sort((x, y) => x - y);
    const gaps = draw.slice(1).map((t, i) => (t - draw[i]) / 1000);
    const o = ((out[`${width} px ×${rate} ${label}`] ??= {})[n] ??= { first: [], max: [], lost: [], n: [] });
    o.first.push((draw[0] - t0) / 1000); o.max.push(Math.max(0, ...gaps)); o.lost.push(gaps.reduce((s, g) => s + Math.max(0, Math.round(g / 16.67) - 1), 0)); o.n.push(draw.length);
    await p.waitForTimeout(rate > 1 ? 150 : 60);
  }
  await p.close();
}
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(28), names.map((n) => `${n} : 1re image ${med(v[n].first).toFixed(0)} ms, images ${med(v[n].n)}, perdues ${med(v[n].lost)} (max ${Math.max(...v[n].lost)}), pire trou ${med(v[n].max).toFixed(0)}`).join('  |  '));
process.exit(0);
