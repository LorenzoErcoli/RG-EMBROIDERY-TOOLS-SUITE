// I buchi veri: a ogni altezza, lo spazio fra due file di punti vicine; se è largo almeno quanto una riga mancante e nell'originale lì non c'è, è un buco. Vale per tutto il disegno. Solo conti. Argomenti: file...
import { readFileSync } from 'node:fs';
const D = 'dati/';
const STEP = 0.25, GAP = Number(process.env.GAP ?? 0.85), MINL = Number(process.env.MINL ?? 2);
const taglia = (oggetti) => { const r = new Map(); for (const o of oggetti) { const P = o.punti; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = Math.abs(a[0] - b[0]) / 1000, dy = Math.abs(a[1] - b[1]) / 1000; if (dy < 0.2 || dy > 12 || dy < 3 * dx) continue; const lo = Math.ceil(Math.min(a[1], b[1]) / 1000 / STEP), hi = Math.floor(Math.max(a[1], b[1]) / 1000 / STEP); for (let t = lo; t <= hi; t++) { const q = (t * STEP * 1000 - a[1]) / (b[1] - a[1]), x = (a[0] + (b[0] - a[0]) * q) / 1000; let e = r.get(t); if (!e) r.set(t, (e = [])); e.push(x); } } } for (const e of r.values()) e.sort((u, v) => u - v); return r; };
const coperto = (e, x, m) => { if (!e) return false; let lo = 0, hi = e.length; while (lo < hi) { const c = (lo + hi) >> 1; if (e[c] < x) lo = c + 1; else hi = c; } return (lo < e.length && e[lo] - x <= m) || (lo > 0 && x - e[lo - 1] <= m); };
const orig = taglia([{ punti: JSON.parse(readFileSync(D + 'primo-caso-punti.json', 'utf8')).oggetti[1].punti }]);
for (const f of process.argv.slice(2)) { const mio = taglia(JSON.parse(readFileSync(f, 'utf8')).oggetti);
  const ap = []; // tratti aperti {x, y0, y1, gapMax}
  const fatti = []; for (const t of [...mio.keys()].sort((a, b) => a - b)) { const e = mio.get(t), o = orig.get(t); const qui = []; for (let i = 1; i < e.length; i++) { const g = e[i] - e[i - 1]; if (g < GAP || g > 6) continue; const c = (e[i] + e[i - 1]) / 2; if (!coperto(o, c, 0.3)) continue; qui.push({ c, g }); }
    for (const q of qui) { const v = ap.find((a) => a.t === t - 1 && Math.abs(a.x - q.c) < 0.4); if (v) { v.t = t; v.y1 = t * STEP; v.x = q.c; v.g = Math.max(v.g, q.g); } else ap.push({ t, x: q.c, y0: t * STEP, y1: t * STEP, g: q.g }); }
    for (let i = ap.length - 1; i >= 0; i--) if (ap[i].t < t - 1) { fatti.push(ap[i]); ap.splice(i, 1); } }
  fatti.push(...ap); const c = fatti.map((z) => ({ ...z, l: z.y1 - z.y0 })).filter((z) => z.l >= MINL).sort((a, b) => b.l - a.l);
  console.log(`${f}: buchi lunghi almeno ${MINL} mm: ${c.length}`); console.log(c.slice(0, 60).map((z) => `x ${z.x.toFixed(1)} y ${z.y0.toFixed(1)}-${z.y1.toFixed(1)} (lungo ${z.l.toFixed(1)}, largo ${z.g.toFixed(1)})`).join('\n')); }
