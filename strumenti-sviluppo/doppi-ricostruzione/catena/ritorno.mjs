// Niente ritorni lunghi sopra le colonne (Lorenzo, 2026-11-11, sul raso definitivo). Quando un pezzo finisce a un capo della
// colonna e il pezzo dopo comincia la colonna accanto dal capo opposto, il filo torna indietro con un punto lungo quasi
// parallelo alle colonne (12-16 mm), che si vede sopra il raso. Lorenzo ha tolto quella colonna e ha spostato le colonne prima
// per chiudere lo spazio («in teoria andrebbe ragionata diversa ma per me è la modalità più veloce»). Qui lo stesso, fatto piano:
// si toglie la colonna che comincia dal capo sbagliato e le RITORNO_COLONNE colonne cucite prima si allargano un poco ciascuna
// (0,5 mm divisi per 8: 0,06 mm l'una), così la densità non cambia a vista. I capi delle colonne spostate tornano sul contorno.
// Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [ing, usc] = process.argv.slice(2);
const PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), K = Number(process.env.RITORNO_COLONNE ?? 8);
const anelli = [ring, ...fori.map((f) => f.punti)];
const tagli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
const vicino = (ys, y) => ys.sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0];
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
let fatti = 0, mossi = 0;
if (process.env.RITORNO !== '0') for (let giro = 0; giro < 20; giro++) {
  const F = []; g.forEach((o, io) => o.punti.forEach((p, k) => F.push({ io, k, x: p[0] / 1000, y: p[1] / 1000 })));
  const col = (u, w) => Math.abs(u.x - w.x) < 0.03 && Math.abs(u.y - w.y) > 0.2;
  let trovato = null;
  for (let i = 2; i + 1 < F.length && !trovato; i++) { const z = F[i - 2], a = F[i - 1], b = F[i], c = F[i + 1];
    if (Math.abs(Math.abs(b.x - a.x) - PASSO) > 0.05 || Math.abs(b.y - a.y) <= 2 * PUNTO) continue;
    if (!col(z, a) || !col(b, c)) continue; let r0 = i - 1; while (r0 > 0 && col(F[r0 - 1], F[r0])) r0--; // il verso della colonna intera (alla fine può esserci un dentino all'indietro)
    const v = Math.sign(a.y - F[r0].y); if (!v || Math.sign(c.y - b.y) !== v) continue; // stesso verso: il ritorno
    let e = i; while (e + 1 < F.length && Math.abs(F[e + 1].x - b.x) < 0.03) e++;
    trovato = { i, e, a, b, ogg: new Set([a.io, F[r0].io]) }; }
  if (!trovato) break;
  const { i, e, a, b, ogg } = trovato, s = Math.sign(b.x - a.x);
  const ys = F.slice(i, e + 1).map((q) => q.y), ylo = Math.min(...ys) - 0.5, yhi = Math.max(...ys) + 0.5;
  // quanto si sposta un punto: tutta la distanza alla colonna di prima, sempre meno fino a zero dopo K colonne
  const sposta = (x) => { const j = Math.max(0, (a.x - x) * s / PASSO); return j >= K ? 0 : s * PASSO * (K - j) / K; };
  const dentro = (q) => ogg.has(q.io) && (a.x - q.x) * s > -PASSO - 0.03 && (a.x - q.x) * s < K * PASSO - 0.03;
  // le colonne intere toccate (si spostano intere) e i punti di passaggio nella fascia
  const muovi = new Set();
  for (let h = 0; h < i; h++) { const q = F[h]; if (!dentro(q)) continue; if (q.y >= ylo && q.y <= yhi) muovi.add(h); }
  for (const h of [...muovi]) { let u = h; while (u > 0 && col(F[u - 1], F[u]) && ogg.has(F[u - 1].io)) muovi.add(--u); u = h; while (u + 1 < i && col(F[u], F[u + 1]) && ogg.has(F[u + 1].io)) muovi.add(++u); }
  for (const h of muovi) { const q = F[h], d = sposta(q.x); if (!d) continue; const nx = q.x + d; let ny = q.y;
    const capo = (h > 0 && col(F[h - 1], q)) !== (h + 1 < F.length && col(q, F[h + 1])); // primo o ultimo punto di una colonna
    if (capo) { const t0 = vicino(tagli(q.x), q.y); if (t0 !== undefined && Math.abs(t0 - q.y) < 0.6) { const t1 = vicino(tagli(nx), t0); if (t1 !== undefined && Math.abs(t1 - t0) < 2) ny = t1 + (q.y - t0); } }
    g[q.io].punti[q.k] = [Math.round(nx * 1000), Math.round(ny * 1000), g[q.io].punti[q.k][2] ?? 0]; mossi++; }
  // via la colonna cominciata dal capo sbagliato, col ritorno
  const via = new Map(); for (let h = i; h <= e; h++) { const q = F[h]; if (!via.has(q.io)) via.set(q.io, new Set()); via.get(q.io).add(q.k); }
  for (const [io, ks] of via) { const resto = g[io].punti.filter((_, k) => !ks.has(k)); g[io].punti = resto.length ? resto : g[io].punti.slice(0, 1); }
  fatti++;
  console.log(`ritorno di ${Math.abs(b.y - a.y).toFixed(1)} mm a x ${a.x.toFixed(2)}, y ${a.y.toFixed(1)}: tolta la colonna a x ${b.x.toFixed(2)} (${e - i + 1} punti), spostati ${muovi.size} punti delle ${K} colonne prima`);
}
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`ritorni lunghi sopra le colonne tolti: ${fatti}; punti spostati ${mossi}`);
