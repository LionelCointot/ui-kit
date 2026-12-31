// Temps processeur du fil principal (threadTicks) pour rendre un tableau de 500 lignes (1 500 icônes) : insensible à la charge de la machine.
import { launch } from '../kit-mouvement/tools/qa/launch.mjs';
import { staticServer } from '../kit-mouvement/tools/qa/static-server.mjs';
const S = '/tmp/claude-0/s/365288688242/scratchpad/mouvement';
const b = await launch(); const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const srv = { avant: await staticServer(S + '/sb-avant'), apres: await staticServer(S + '/sb-apres') };
const out = { avant: [], apres: [] };
for (let pass = 0; pass < 6; pass++) for (const k of pass % 2 ? ['avant', 'apres'] : ['apres', 'avant']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable', { timeDomain: 'threadTicks' });
  await p.goto(srv[k].base + '/iframe.html?id=qa-bench--icons&viewMode=story'); await p.waitForFunction(() => window.bench); await p.waitForTimeout(300);
  const cpu = async () => (await c.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value * 1000;
  const step = (n) => p.evaluate(async (n) => { bench.fill(n); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); }, n);
  const runs = [];
  for (let i = 0; i < 10; i++) { await step(0); const a = await cpu(); await step(500); runs.push(await cpu() - a); }
  out[k].push(med(runs.slice(3))); await p.close();
}
for (const k in out) console.log(k, 'médiane', med(out[k]).toFixed(1), 'ms', out[k].map((x) => x.toFixed(1)).join(' '));
process.exit(0);
