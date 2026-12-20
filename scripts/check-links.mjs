// Checks every link in all-resources-data.js. Run with Node 18+:
//   node check-links.mjs
import { ALL_RESOURCES } from '../src/data/all-resources-data.js';
const urls = [...new Set(ALL_RESOURCES.map(r => r.url))];
const bad = [];
await Promise.all(urls.map(async url => {
  try {
    let res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) });
    if (res.status === 405 || res.status === 403) res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000) });
    const moved = res.url !== url ? ` -> ${res.url}` : '';
    console.log(`${res.ok ? 'OK ' : 'BAD'} ${res.status} ${url}${moved}`);
    if (!res.ok) bad.push(url);
  } catch (e) { console.log(`ERR ${url} (${e.name})`); bad.push(url); }
}));
console.log(`\n${urls.length - bad.length}/${urls.length} links OK`);
if (bad.length) { console.log('Fix or replace:\n' + bad.join('\n')); process.exitCode = 1; }
