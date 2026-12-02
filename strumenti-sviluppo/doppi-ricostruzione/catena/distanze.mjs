// Le distanze fra colonne vicine: per ogni fascia di 1 mm in y, le x delle colonne cucite; dove fra due colonne c'è più del passo
// e in mezzo il disegno è pieno, si segna. Argomenti: file, [fascia x da, a].
import { readFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [f, xa, xb] = process.argv.slice(2), X0 = Number(xa ?? 204), X1 = Number(xb ?? 226), PASSO = Number(process.env.PASSO_COL);
const inPol = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const dentro = (x, y) => inPol(ring, x, y) && !fori.some((v) => inPol(v.punti, x, y));
const g = JSON.parse(readFileSync(f, 'utf8')).oggetti, fasce = new Map();
for (const o of g) for (let k = 1; k < o.punti.length; k++) { const a = o.punti[k - 1], b = o.punti[k]; if (Math.abs(a[0] - b[0]) > 20 || Math.abs(a[1] - b[1]) < 200) continue; const x = a[0] / 1000; if (x < X0 || x > X1) continue; for (let y = Math.ceil(Math.min(a[1], b[1]) / 1000); y <= Math.floor(Math.max(a[1], b[1]) / 1000); y++) { const e = fasce.get(y) ?? new Set(); e.add(Math.round(x * 100) / 100); fasce.set(y, e); } }
const buchi = new Map();
for (const [y, s] of fasce) { const xs = [...s].sort((p, q) => p - q); for (let i = 1; i < xs.length; i++) { const d = xs[i] - xs[i - 1]; if (d > 1.5 * PASSO && d < 3 && dentro((xs[i] + xs[i - 1]) / 2, y + 0.01)) { const k = `${xs[i - 1].toFixed(2)}-${xs[i].toFixed(2)}`; const e = buchi.get(k) ?? []; e.push(y); buchi.set(k, e); } } }
const L = [...buchi].map(([k, ys]) => { ys.sort((p, q) => p - q); const tr = []; let a = ys[0], b = ys[0]; for (const y of ys.slice(1)) { if (y === b + 1) b = y; else { tr.push([a, b]); a = b = y; } } tr.push([a, b]); return tr.map(([p, q]) => ({ k, p, q, l: q - p + 1 })); }).flat().filter((t) => t.l >= 3).sort((p, q) => q.l - p.l);
console.log(`${f}: tratti di almeno 3 mm dove due colonne vicine distano più di 1,5 passi: ${L.length}`); for (const t of L.slice(0, 15)) console.log(`  x ${t.k} y ${t.p}-${t.q} (${t.l} mm)`);
