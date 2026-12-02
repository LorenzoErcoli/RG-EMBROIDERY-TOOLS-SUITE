// I passaggi lunghi: tratti di fila che non sono colonna (non sulla griglia o senza foro/capo), sommati attraverso gli oggetti. Argomenti: file, [soglia mm].
import { readFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [f, sS] = process.argv.slice(2), SOGLIA = Number(sS ?? 12), BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA);
const anelli = [ring, ...fori.map((v) => v.punti)];
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const tagli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
const col = (a, b) => { if (Math.abs(a[0] - b[0]) > 0.03 || Math.abs(a[1] - b[1]) < 0.2) return false; const x = a[0], k = Math.round((x - BASE) / PASSO); if (Math.abs(x - (BASE + k * PASSO)) > 0.03) return false; const ok = (y) => { const r = (((y - fase(k)) % PUNTO) + PUNTO) % PUNTO; return Math.min(r, PUNTO - r) < 0.03 || tagli(x).some((t) => Math.abs(t - y) < 0.45); }; return ok(a[1]) || ok(b[1]); };
const giro = (a, b) => Math.abs(Math.abs(a[0] - b[0]) - PASSO) < 0.03;
const g = JSON.parse(readFileSync(f, 'utf8')).oggetti; const F = []; for (const o of g) for (const p of o.punti) F.push({ p: [p[0] / 1000, p[1] / 1000], o: o.nome });
const runs = []; let cur = null; for (let i = 1; i < F.length; i++) { const a = F[i - 1].p, b = F[i].p, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; if (col(a, b) || giro(a, b)) { cur = null; continue; } if (!cur) { cur = { da: i - 1, a: i, l: 0, ogg: new Set() }; runs.push(cur); } cur.a = i; cur.l += l; cur.ogg.add(F[i].o); }
const L = runs.filter((r) => r.l >= SOGLIA).sort((p, q) => q.l - p.l);
console.log(`${f}: passaggi di almeno ${SOGLIA} mm: ${L.length}, ${(L.reduce((s, r) => s + r.l, 0) / 1000).toFixed(2)} m`);
for (const r of L.slice(0, 25)) { const A = F[r.da].p, Z = F[r.a].p, dritto = Math.hypot(Z[0] - A[0], Z[1] - A[1]); console.log(`  ${r.l.toFixed(0)} mm (dritto ${dritto.toFixed(0)}) da ${A[0].toFixed(1)},${A[1].toFixed(1)} a ${Z[0].toFixed(1)},${Z[1].toFixed(1)} in ${[...r.ogg].join('+')}`); }
