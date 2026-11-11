import { readFileSync } from 'node:fs';
const O=(process.cwd().split(String.fromCharCode(92)).join('/') + '/');
const { diagnosi } = await import('file:///'+O+'motore.mjs');
for (const f of process.argv.slice(2)) { const { oggetti: g } = JSON.parse(readFileSync(f,'utf8')); const r = diagnosi(g).riepilogo; let l=0,n=0; for (const o of g){n+=o.punti.length; for(let i=1;i<o.punti.length;i++) l+=Math.hypot(o.punti[i][0]-o.punti[i-1][0],o.punti[i][1]-o.punti[i-1][1]);} console.log(f,'doppi',r.doppiMm.toFixed(1),'mm in',r.doppi,'filo',(l/1e6).toFixed(1),'m punti',n); }
