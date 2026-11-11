// Lo stacco fra lingua e corpo a sinistra: la riga che manca viene cucita prima della colonna accanto, con una strada a zig zag sotto il corpo ancora da fare. Poi il cuneo finale: se il punto di svolta è troppo lungo si aggiunge un punto. Niente scritture in Stilista. Argomenti: ingresso, uscita, soglia cuneo (mm).
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, inForo } from './piano.mjs';
const [ing, usc, sogliaS] = process.argv.slice(2), SOGLIA = Number(sogliaS ?? 3.5), { oggetti: ogg } = JSON.parse(readFileSync(ing, 'utf8')), m = (a) => Math.round(a * 1000);
const secchi = new Map(); for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const lo = Math.floor(Math.min(ring[i][1], ring[j][1])), hi = Math.floor(Math.max(ring[i][1], ring[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([ring[i], ring[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c && !inForo(x, y); };
// 1. lo stacco
// 2. i cunei
const eC = (a, b) => Math.abs(a[0] - b[0]) < 160 && Math.abs(a[1] - b[1]) > 300, DELTA = 1100; const REP = { lingua: 0, corpo: 0, fuori: 0 }; const lun = [];
for (const q of ogg) { const R = q.punti, Q = []; for (let i = 0; i < R.length; i++) { Q.push(R[i]); if (i < 1 || i + 2 >= R.length) continue; const a = R[i - 1], e = R[i], s = R[i + 1], n = R[i + 2]; if (!eC(a, e) || !eC(s, n)) continue; const dx = Math.abs(s[0] - e[0]) / 1000; if (dx < 0.7 * Number(process.env.PASSO_COL ?? 0.4996) || dx > 1.3 * Number(process.env.PASSO_COL ?? 0.4996)) continue; const d = Math.sign(n[1] - s[1]); if (d === Math.sign(e[1] - a[1])) continue; const cuneo = (s[1] - e[1]) * d / 1000; if (cuneo <= SOGLIA) continue; lun.push(cuneo); const p = [s[0], e[1] + d * DELTA, 0]; if (!dentro(p[0] / 1000, p[1] / 1000)) { REP.fuori++; continue; } Q.push(p); if (q.tipo === 'lingua') REP.lingua++; else REP.corpo++; } q.punti = Q; }
console.log(`cunei oltre ${SOGLIA} mm: ${lun.length}, punti aggiunti nelle lingue ${REP.lingua}, nel corpo ${REP.corpo}, saltati perché fuori dal contorno ${REP.fuori}`);
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: ogg }));
