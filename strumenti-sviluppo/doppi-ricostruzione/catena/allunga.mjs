// L'allungamento di Stilista (PIAllungamentoPunto): ogni capo di colonna che sta sul contorno esce di ALL mm, nel verso della colonna.
// Vale per il contorno esterno e per i vuoti; non per i capi interni (giunte, tagli fra lingua e corpo). Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [ing, usc] = process.argv.slice(2), ALL = Number(process.env.ALLUNGA ?? 0.2) * 1000, BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL);
const anelli = [ring, ...fori.map((f) => f.punti)];
const cache = new Map(); const tagli = (k) => { if (cache.has(k)) return cache.get(k); const x = BASE + k * PASSO, ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push((yi + (yj - yi) * (x - xi) / (xj - xi)) * 1000); } cache.set(k, ys); return ys; };
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti; let mossi = 0, visti = 0;
const F = []; g.forEach((o, io) => o.punti.forEach((p, k) => F.push({ io, k })));
const REP_FONDO = { n: 0, mm: 0 }; const spanPer = new Map(); g.forEach((o) => o.punti.forEach((p, k) => { if (!k) return; const q = o.punti[k - 1]; if (Math.abs(q[0] - p[0]) > 20 || Math.abs(q[1] - p[1]) < 200) return; const kk = Math.round((p[0] / 1000 - BASE) / PASSO); const e = spanPer.get(kk) ?? []; e.push([Math.min(q[1], p[1]), Math.max(q[1], p[1])]); spanPer.set(kk, e); }));
const pt = (i) => g[F[i].io].punti[F[i].k];
for (let i = 0; i < F.length; i++) {
  const p = pt(i), kc = Math.round((p[0] / 1000 - BASE) / PASSO); if (Math.abs(p[0] / 1000 - (BASE + kc * PASSO)) > 0.02) continue;
  // un capo: il punto prima o dopo sta sulla stessa colonna, dall'altra parte c'è il giro
  const a = i > 0 ? pt(i - 1) : null, b = i + 1 < F.length ? pt(i + 1) : null, col = (q) => q && Math.abs(q[0] - p[0]) < 20 && Math.abs(q[1] - p[1]) > 200;
  const dentro = col(a) && !col(b) ? a : col(b) && !col(a) ? b : null; if (!dentro) continue; visti++;
  const v = Math.sign(p[1] - dentro[1]); const altro = dentro === a ? b : a; const passaggio = altro && Math.abs(Math.abs(altro[0] - p[0]) / 1000 - PASSO) > 0.03 && !col(altro); const tol = passaggio ? Number(process.env.FINO_IN_FONDO ?? 2.5) : Number(process.env.ALLUNGA_TOLLERANZA ?? 0.06);
  const y = tagli(kc).filter((t) => { const d = (t - p[1]) * v; return d > -60 && d < tol * 1000; }).sort((s, r) => Math.abs(s - p[1]) - Math.abs(r - p[1]))[0]; if (y === undefined) continue;
  if (passaggio && Math.abs(y - p[1]) > Number(process.env.ALLUNGA_TOLLERANZA ?? 0.06) * 1000) { const lo = Math.min(y, p[1]), hi = Math.max(y, p[1]); if ((spanPer.get(kc) ?? []).some(([s0, s1]) => s1 > lo + 50 && s0 < hi - 50)) continue; REP_FONDO.n++; REP_FONDO.mm += Math.abs(y - p[1]) / 1000; } g[F[i].io].punti[F[i].k] = [p[0], Math.round(y + v * ALL), p[2] ?? 0]; mossi++;
}
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`capi di colonna ${visti}, sul contorno e allungati di ${ALL / 1000} mm: ${mossi}; portati fino in fondo prima di un passaggio: ${REP_FONDO.n}, ${REP_FONDO.mm.toFixed(1)} mm`);
