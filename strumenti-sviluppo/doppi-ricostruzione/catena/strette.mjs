// L'allungamento anche nelle colonne strette sul bordo dei vuoti (Lorenzo, 2026-11-11, grafica nuova, lingua S 12 vicino a un
// vuoto): dove la colonna è un solo punto obliquo da un bordo all'altro, i capi sul bordo del vuoto escono di ALLUNGA mm come nel raso di Stilista,
// nel verso che allontana dall'altro bordo. allunga.mjs lo fa solo per le colonne dritte. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [ing, usc] = process.argv.slice(2), PASSO = Number(process.env.PASSO_COL), ALL = Number(process.env.ALLUNGA ?? 0.2);
const anelli = [ring, ...fori.map((f) => f.punti)];
const tagli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
// solo sul bordo dei vuoti, come ha fatto Lorenzo: sul contorno esterno le colonne strette gli vanno bene così (misurato: farlo
// anche lì muoveva più di 1.000 punti e allungava molti punti obliqui oltre la soglia dei salti)
const taglVuoti = (x) => { const ys = []; for (const r of fori.map((f) => f.punti)) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
const sulBordo = (p) => taglVuoti(p[0]).some((t) => Math.abs(t - p[1]) < 0.15);
const MAXP = Number(process.env.PUNTO) + 1.3;
const stretta = (a, b) => Math.abs(Math.abs(a[0] - b[0]) - PASSO) < 0.03 && Math.abs(a[1] - b[1]) >= 1;
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
const F = []; g.forEach((o, io) => o.punti.forEach((p, k) => F.push({ io, k, p: [p[0] / 1000, p[1] / 1000] })));
let mossi = 0;
if (process.env.STRETTE_ALLUNGA !== '0' && ALL > 0) for (let i = 1; i + 1 < F.length; i++) {
  const a = F[i - 1].p, b = F[i].p, c = F[i + 1].p; if (!stretta(a, b) || !stretta(b, c) || !sulBordo(b)) continue;
  if (Math.sign(b[1] - a[1]) !== Math.sign(b[1] - c[1])) continue; // b deve essere un vertice del zig zag: a e c dall'altra parte
  const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], dx = b[0] - m[0], dy = b[1] - m[1], l = Math.hypot(dx, dy); if (l < 0.5) continue;
  const q = [b[0] + dx / l * ALL, b[1] + dy / l * ALL]; if (Math.hypot(q[0] - a[0], q[1] - a[1]) > MAXP || Math.hypot(q[0] - c[0], q[1] - c[1]) > MAXP) continue; g[F[i].io].punti[F[i].k] = [Math.round(q[0] * 1000), Math.round(q[1] * 1000), 0]; mossi++;
}
// il primo punto del ricamo non esce dal contorno (Lorenzo l'ha tolto due volte): se è fuori e il secondo è sulla stessa colonna, si toglie
const inPol = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const o0 = g.find((o) => o.punti.length > 1); let primo = 0;
// Lorenzo lo toglie anche col punto dopo a 2,3 mm: i 2 mm in cima alla prima colonna gli vanno bene (con PRIMO_DENTRO=1 si porta
// invece 0,1 mm dentro il contorno)
if (o0) { const [p0, p1] = o0.punti.map((p) => [p[0] / 1000, p[1] / 1000]); if (!inPol(ring, p0[0], p0[1]) && Math.abs(p0[0] - p1[0]) < 0.03) { const v = Math.sign(p1[1] - p0[1]), t = tagli(p0[0]).filter((y) => (y - p0[1]) * v > 0).sort((u, w) => (u - p0[1]) * v - (w - p0[1]) * v)[0];
  if (process.env.PRIMO_DENTRO === '1' && Math.abs(p1[1] - p0[1]) > 1.5 && t !== undefined) o0.punti[0] = [o0.punti[0][0], Math.round((t + v * 0.1) * 1000), 0]; else o0.punti.shift(); primo = 1; } }
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`capi delle colonne strette allungati di ${ALL} mm: ${mossi}; primo punto fuori dal contorno tolto: ${primo}`);
