// Le giunzioni dritte (Lorenzo, 2026-11-24: «il raso non deve mai unirsi in orizzontale su due blocchi di colonne verticali, si
// vedrebbe la giunzione»). Per ogni colonna, dove un pezzo cucito finisce e il pezzo dopo (cucito in un altro momento) comincia;
// una giunzione è dritta se almeno 3 colonne vicine si spezzano entro 0,5 mm di altezza (spezzate sui fori della fase, che scalano
// di colonna in colonna, non contano). Anche i buchi fra i due pezzi, oltre 1 mm. Solo conti. Argomenti: file, cartella di lavoro.
import { readFileSync } from 'node:fs';
const [F, L] = process.argv.slice(2), par = JSON.parse(readFileSync(`${L}/parametri.json`, 'utf8')), PASSO = par.PASSO_COL, BASE = par.BASE_COL;
const g = JSON.parse(readFileSync(F, 'utf8')).oggetti;
const per = new Map(); let t = 0;
g.forEach((o) => { const P = o.punti; let cur = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; t++;
  if (Math.abs(a[0] - b[0]) < 30 && Math.abs(a[1] - b[1]) > 200) { const k = Math.round((a[0] / 1000 - BASE) / PASSO); if (!cur || cur.k !== k || t - cur.t > 1) { cur = { k, lo: Math.min(a[1], b[1]) / 1000, hi: Math.max(a[1], b[1]) / 1000, t }; if (!per.has(k)) per.set(k, []); per.get(k).push(cur); } else { cur.lo = Math.min(cur.lo, a[1] / 1000, b[1] / 1000); cur.hi = Math.max(cur.hi, a[1] / 1000, b[1] / 1000); cur.t = t; } } else cur = null; } });
const tagli = []; for (const [k, L2] of per) { L2.sort((p, q) => p.lo - q.lo); for (let i = 1; i < L2.length; i++) { const a = L2[i - 1], b = L2[i], d = b.lo - a.hi; if (d > -1 && d < 3) tagli.push({ k, y: (a.hi + b.lo) / 2, buco: d }); } }
tagli.sort((p, q) => p.k - q.k || p.y - q.y);
const dritte = []; const usati = new Set();
for (const s of tagli) { if (usati.has(s)) continue; const fila = [s]; let u = s; for (;;) { const n = tagli.find((q) => q.k === u.k + 1 && Math.abs(q.y - u.y) <= 0.5 && !usati.has(q)); if (!n) break; fila.push(n); u = n; } if (fila.length >= 3) { fila.forEach((q) => usati.add(q)); dritte.push(fila); } }
const buchi = tagli.filter((q) => q.buco > 1);
console.log(`giunzioni dritte (almeno 3 colonne spezzate alla stessa altezza): ${dritte.length}${dritte.length ? ': ' + dritte.slice(0, 8).map((f) => `x ${(BASE + f[0].k * PASSO).toFixed(1)}-${(BASE + f.at(-1).k * PASSO).toFixed(1)} y ${f[0].y.toFixed(0)} (${f.length} colonne)`).join(', ') : ''}; buchi fra due pezzi di colonna oltre 1 mm: ${buchi.length}`);
