// Addolcimento del contorno: per ogni punta, dal raso già pieno verso l'esterno, colonne di fila, senza saltarne. Niente scritture in Stilista. Argomenti: ingresso, uscita, da quante V, apertura massima, quante colonne.
import { readFileSync, writeFileSync } from 'node:fs';
import { colonne } from './piano.mjs';
const [ing, usc, sogliaS, maxS, quanteS] = process.argv.slice(2), SOGLIA = Number(sogliaS ?? 3), MAXGAP = Number(maxS ?? 4), QUANTE = Number(quanteS ?? 2);
const { oggetti: ogg } = JSON.parse(readFileSync(ing, 'utf8'));
const PUNTO = 3.2, SFASA = 0.7, MIN = 1.0, fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO, eCol = (a, b) => Math.abs(a[0] - b[0]) < 60 && Math.abs(a[1] - b[1]) > 200;
// tutti i passaggi fuori dalle lingue
const salti = []; ogg.forEach((o, io) => { if (o.tipo === 'lingua') return; const P = o.punti; let i = 0; while (i < P.length - 1) { if (eCol(P[i], P[i + 1])) { i++; continue; } let j = i; while (j + 1 < P.length && !eCol(P[j], P[j + 1])) j++; if (j - i >= 1 && i > 0 && j < P.length - 1) salti.push({ io, i, j, A: [P[i][0] / 1000, P[i][1] / 1000], Z: [P[j][0] / 1000, P[j][1] / 1000], n: j - i }); i = j; } });
const haSalto = (c, g) => salti.find((s) => s.n >= 2 && Math.abs(s.A[0] - c.x) < 0.9 * Number(process.env.PASSO_COL ?? 0.4996) && Math.abs(s.Z[0] - c.x) < 0.9 * Number(process.env.PASSO_COL ?? 0.4996) && Math.min(s.A[1], s.Z[1]) <= g[0] + 2.5 && Math.max(s.A[1], s.Z[1]) >= g[1] - 2.5 && Math.min(s.A[1], s.Z[1]) >= g[0] - 6 && Math.max(s.A[1], s.Z[1]) <= g[1] + 6);
const vuoti = (c) => { const o = []; for (let k = 0; k + 1 < c.int.length; k++) o.push([c.int[k][1], c.int[k + 1][0]]); return o; };
const punte = [];
for (const [lato, verso] of [['S', 1], ['D', -1]]) { // verso: da una colonna a quella verso il pieno
  const perK = new Map(colonne.map((c) => [c.k, c]));
  for (const c of colonne) { if (lato === 'S' ? c.x >= Number(process.env.CENTRO ?? 214.5) : c.x <= Number(process.env.CENTRO ?? 214.5)) continue; const inn = perK.get(c.k + verso); if (!inn) continue;
    for (const g of vuoti(c)) { if (g[1] - g[0] > 30) continue; if (vuoti(inn).some((h) => h[0] < g[1] + 0.5 && h[1] > g[0] - 0.5)) continue; // è la punta: la colonna verso il pieno qui non è interrotta
      const fila = []; let q = c, gg = g; while (q) { fila.push({ c: q, g: gg, s: haSalto(q, gg) }); const est = perK.get(q.k - verso); if (!est) break; const nx = vuoti(est).find((h) => h[0] < gg[1] + 0.5 && h[1] > gg[0] - 0.5); if (!nx || nx[1] - nx[0] > 30) break; q = est; gg = nx; }
      punte.push({ lato, y: (g[0] + g[1]) / 2, x: c.x, fila, v: fila.filter((f) => f.s).length }); } } }
console.log(`punte ${punte.length}; con ${SOGLIA} V o più: ${punte.filter((p) => p.v >= SOGLIA).length}`);
const tolte = [], ferme = [], usati = new Set();
for (const p of punte) { if (p.v < SOGLIA) continue; for (let n = 0; n < QUANTE; n++) { const f = p.fila[n]; if (!f) break; const ap = f.g[1] - f.g[0]; if (ap > MAXGAP) { ferme.push(`${p.lato} y ${p.y.toFixed(0)}: x ${f.c.x.toFixed(1)} vuoto ${ap.toFixed(1)}`); break; } if (!f.s) { ferme.push(`${p.lato} y ${p.y.toFixed(0)}: x ${f.c.x.toFixed(1)} senza passaggio riconosciuto`); break; } if (usati.has(f.s)) break; usati.add(f.s); tolte.push({ ...f.s, c: f.c, ap, y: p.y, lato: p.lato, n: n + 1, nv: p.v }); } }
let area = 0; const perO = new Map(); for (const t of tolte) { const e = perO.get(t.io) ?? []; e.push(t); perO.set(t.io, e); }
for (const [io, l] of perO) { const P = ogg[io].punti; l.sort((a, b) => b.i - a.i); for (const t of l) { const A = P[t.i], Z = P[t.j], y0 = A[1] / 1000, y1 = Z[1] / 1000, v = Math.sign(y1 - y0), f = fase(t.c.k), lo = Math.min(y0, y1), hi = Math.max(y0, y1), fori = []; for (let m = Math.ceil((lo - f) / PUNTO); m * PUNTO + f < hi; m++) { const y = m * PUNTO + f; if (y - lo >= MIN && hi - y >= MIN) fori.push(y); } if (v < 0) fori.reverse(); P.splice(t.i + 1, t.j - t.i - 1, ...fori.map((y) => [Math.round(t.c.x * 1000), Math.round(y * 1000), 0])); area += t.ap * 0.4996; } }
console.log(`colonne che passano dritte ${tolte.length}, ${area.toFixed(1)} mm2 di disegno in più`); console.log('dove:', [...tolte].sort((a, b) => a.y - b.y || a.n - b.n).map((t) => `${t.lato} y ${t.y.toFixed(0)}: ${t.n}a colonna x ${t.c.x.toFixed(1)} vuoto ${t.ap.toFixed(1)} (${t.nv} V)`).join(' | ')); console.log('fermate:', ferme.join(' | ') || 'nessuna');
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: ogg }));
