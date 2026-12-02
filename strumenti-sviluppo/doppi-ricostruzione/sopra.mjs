// I passaggi che restano sopra il raso (Lorenzo, 2026-11-11: «ci sono dei passaggi che passano sopra», un errore grave): un tratto di passaggio è in vista se passa su colonne già cucite prima e nessuna colonna cucita
// dopo gli passa sopra (entro 0,3 mm). Solo conti. Argomenti: file, passo, [ymax]
import { readFileSync } from 'node:fs';
const [F, PS, YM = '1e9'] = process.argv.slice(2), PASSO = +(PS ?? JSON.parse(readFileSync('parametri.json', 'utf8')).PASSO_COL);
const g = JSON.parse(readFileSync(F, 'utf8')).oggetti; const P = g.flatMap((o) => o.punti.map((p) => [p[0] / 1000, p[1] / 1000, o.nome]));
const col = (a, b) => Math.abs(a[0] - b[0]) < 0.03 && Math.abs(a[1] - b[1]) > 0.2, giro = (a, b) => Math.abs(Math.abs(a[0] - b[0]) - PASSO) < 0.03;
const celle = new Map(); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (!col(a, b) && !giro(a, b)) continue; for (let cy = Math.floor(Math.min(a[1], b[1])); cy <= Math.floor(Math.max(a[1], b[1])); cy++) { const k = Math.floor(a[0]) + ',' + cy; if (!celle.has(k)) celle.set(k, []); celle.get(k).push([a, b, i]); } }
const dSeg = (q, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy || 1e-12, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / l)); return Math.hypot(q[0] - a[0] - t * vx, q[1] - a[1] - t * vy); };
const stato = (q, i) => { let prima = false, dopo = false; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [a, b, j] of celle.get((Math.floor(q[0]) + dx) + ',' + (Math.floor(q[1]) + dy)) ?? []) { if (dSeg(q, a, b) > 0.3) continue; if (j < i) prima = true; else if (j > i) dopo = true; } return { prima, dopo }; };
const out = []; let cur = null;
for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (col(a, b) || giro(a, b)) { cur = null; continue; } if (Math.min(a[1], b[1]) > +YM) continue;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.25)); let vista = 0;
  for (let t = 1; t < n; t++) { const q = [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n], s = stato(q, i); if (s.prima && !s.dopo) vista += l / n; }
  if (vista > 0.3) out.push({ nome: b[2], a, b, vista }); }
const tot = out.reduce((t, o) => t + o.vista, 0); console.log(F.split('/').slice(-2).join('/'), 'passaggi sopra il raso già cucito:', out.length, 'tratti,', tot.toFixed(1), 'mm');
for (const o of out.sort((p, q) => q.vista - p.vista).slice(0, 15)) console.log(`  ${o.nome}: ${o.a[0].toFixed(1)},${o.a[1].toFixed(1)} -> ${o.b[0].toFixed(1)},${o.b[1].toFixed(1)} in vista ${o.vista.toFixed(1)} mm`);
