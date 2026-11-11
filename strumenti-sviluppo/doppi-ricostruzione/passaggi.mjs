// Quanti passaggi stanno sotto il raso nello stesso posto (Lorenzo, 2026-11-11: «quando ci sono più di 3 passaggi sarebbe meglio
// semplificare», per non fare grumi di filo). Un passaggio è un tratto di filo di seguito che non è colonna né giro.
// Due conti: le righe del corpo (ogni 2 mm, fra i tagli allargati di 3 mm) attraversate da più di 3 passaggi, e le celle da 1 mm
// con più di 3 passaggi sovrapposti. Solo conti. Argomenti: file, cartella di lavoro (per parametri.json).
import { readFileSync } from 'node:fs';
const [F, L] = process.argv.slice(2), par = JSON.parse(readFileSync(`${L}/parametri.json`, 'utf8')), PASSO = par.PASSO_COL, [XL, XR] = par.tagli, X0 = XL - 3, X1 = XR + 3;
const P = JSON.parse(readFileSync(F, 'utf8')).oggetti.flatMap((o) => o.punti.map((p) => [p[0] / 1000, p[1] / 1000]));
const col = (a, b) => Math.abs(a[0] - b[0]) < 0.03 && Math.abs(a[1] - b[1]) > 0.2, giro = (a, b) => Math.abs(Math.abs(a[0] - b[0]) - PASSO) < 0.03;
const pass = []; let cur = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (col(a, b) || giro(a, b)) { cur = null; continue; } if (!cur) { cur = []; pass.push(cur); } cur.push([a, b]); }
// le righe del corpo
const ys = P.map((p) => p[1]); let righe = 0, maxR = 0; const tratti = [];
for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y += 2) { let n = 0; for (const q of pass) if (q.some(([a, b]) => (a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1] && (() => { const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); return x >= X0 && x <= X1; })())) n++;
  maxR = Math.max(maxR, n); if (n > 3) { righe++; const t = tratti.at(-1); if (t && y - t[1] <= 2) { t[1] = y; t[2] = Math.max(t[2], n); } else tratti.push([y, y, n]); } }
// le celle da 1 mm
const celle = new Map(); pass.forEach((q, id) => { for (const [a, b] of q) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.25)); for (let t = 0; t <= n; t++) { const k = `${Math.floor(a[0] + (b[0] - a[0]) * t / n)},${Math.floor(a[1] + (b[1] - a[1]) * t / n)}`; if (!celle.has(k)) celle.set(k, new Set()); celle.get(k).add(id); } } });
let oltre = 0, maxC = 0; for (const s of celle.values()) { maxC = Math.max(maxC, s.size); if (s.size > 3) oltre++; }
console.log(`passaggi sotto il raso: righe del corpo con più di 3 passaggi ${righe} (al massimo ${maxR})${tratti.length ? ': ' + tratti.map(([a, b, n]) => `y ${a}-${b} ${n}`).join(', ') : ''}; celle da 1 mm con più di 3 passaggi ${oltre} (al massimo ${maxC})`);
