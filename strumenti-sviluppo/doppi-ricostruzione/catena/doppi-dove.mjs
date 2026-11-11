// Dove stanno i doppi (per indice dell'oggetto) e quanti restano in vista: un doppio è nascosto se il raso dopo copre
// almeno il 90% di tutti e due i passaggi. Argomenti: file...
import { readFileSync } from 'node:fs';
const O = process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const { diagnosi } = await import('file:///' + O + 'motore.mjs');
for (const f of process.argv.slice(2)) {
  const g = JSON.parse(readFileSync(f, 'utf8')).oggetti, d = diagnosi(g), per = new Map(g.map((o, i) => [o.indice ?? i, o]));
  const tipo = (i) => per.get(i)?.tipo ?? 'riempimento';
  const c = {}, add = (k, v) => { c[k] = (c[k] ?? 0) + v; }; let vista = 0, nv = 0, nasc = 0;
  for (const x of d.doppi) {
    const a = x.primo.oggetti, b = x.secondo.oggetti, k = a.length === 1 && b.length === 1 && a[0] === b[0] ? `dentro ${tipo(a[0])}` : `fra ${[...new Set([...a, ...b].map(tipo))].sort().join('+')}`;
    const nascosto = Math.min(x.primo.copertura ?? 0, x.secondo.copertura ?? 0) >= 0.9;
    add(k + (nascosto ? ' coperti' : ' in vista'), x.mm); if (nascosto) nasc += x.mm; else { vista += x.mm; nv++; }
  }
  console.log(`${f}: doppi ${d.riepilogo.doppiMm.toFixed(0)} mm; coperti dopo ${nasc.toFixed(0)}; in vista ${vista.toFixed(0)} mm in ${nv}`);
  console.log('   ' + Object.entries(c).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' | '));
}
