import { launch } from '../kit-mouvement/tools/qa/launch.mjs';
import { staticServer } from '../kit-mouvement/tools/qa/static-server.mjs';
const srv = await staticServer(process.argv[2]); const b = await launch(); const p = await b.newPage();
p.on('console', (m) => console.log(m.type(), m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 600)));
await p.goto(srv.base + '/iframe.html?id=' + process.argv[3] + '&viewMode=story'); await p.waitForTimeout(3000); console.log((await p.evaluate(() => document.body.innerText)).slice(0, 600)); process.exit(0);
