// Stilista genera, il tool corregge: per ogni doppio rimasto sposta di lato di pochi decimi i punti di uno dei due passaggi; tiene solo se i doppi scendono, senza uscire dal contorno. Niente scritture in Stilista.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring } from './piano.mjs';
const O = (process.cwd().split(String.fromCharCode(92)).join('/') + '/');
const { diagnosi } = await import('file:///' + O + 'motore.mjs');
const GRIGLIA = Number(process.env.GRIGLIA ?? 1);
const { oggetti: ogg } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const secchi = new Map(); for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const lo = Math.floor(Math.min(ring[i][1], ring[j][1])), hi = Math.floor(Math.max(ring[i][1], ring[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([ring[i], ring[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c; };
// i punti in fila: l'indice della diagnosi è sulla fila di tutti i punti
const eColonna = (P, k) => { const v = (a, b) => a && b && Math.abs(a[0] - b[0]) < 60 && Math.abs(a[1] - b[1]) > 200; return v(P[k - 1], P[k]) || v(P[k], P[k + 1]); };
const fila = () => { const f = []; ogg.forEach((o, io) => o.punti.forEach((p, k) => f.push([io, k]))); return f; };
const conta = () => { const v = diagnosi(ogg); return { v, mm: v.riepilogo.doppiMm }; };
let F = fila(), { v, mm } = conta(); const inizio = mm; console.log('doppi all\'inizio', mm.toFixed(1), 'mm in', v.riepilogo.doppi);
{ const q = v.doppi[0], [io, k] = F[q.primo.da], p = ogg[io].punti[k]; console.log('controllo indici: centro', q.centro.map((x) => x.toFixed(1)).join(','), 'punto', (p[0] / 1000).toFixed(1), (p[1] / 1000).toFixed(1)); }
const toccati = new Map(); let mosse = 0, puntiMossi = 0;
for (let giro = 0; giro < 6; giro++) {
  let migliorato = false;
  for (const q of [...v.doppi].sort((a, b) => b.mm - a.mm)) {
    if (q.mm < 0.8) continue; if (F[q.primo.da][0] === undefined) continue;
    let best = null;
    for (const pass of [q.secondo, q.primo]) { const a = pass.da, b = pass.a; const [io0] = F[a]; if (F[b][0] !== io0) continue; const o = ogg[io0]; if (process.env.LINGUE_FERME === '1' && o.tipo === 'lingua') continue; const k0 = F[a][1], k1 = F[b][1]; const A = o.punti[k0], Z = o.punti[k1], dx = Z[0] - A[0], dy = Z[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, da = Math.max(0, k0 - 1), fin = Math.min(o.punti.length - 1, k1 + 1);
      for (const off of [240, -240, 380, -380, 520, -520, 700, -700]) { const salvati = []; let ok = true; for (let k = da; k <= fin && ok; k++) { if (k === 0 || k === o.punti.length - 1) continue; if (o.tipo !== 'lingua' && eColonna(o.punti, k)) continue; const f = k < k0 || k > k1 ? 0.5 : 1, nuovo = [Math.round((o.punti[k][0] + nx * off * f) / GRIGLIA) * GRIGLIA, Math.round((o.punti[k][1] + ny * off * f) / GRIGLIA) * GRIGLIA, o.punti[k][2]]; if (!dentro(nuovo[0] / 1000, nuovo[1] / 1000)) ok = false; salvati.push([k, o.punti[k], nuovo]); } if (!ok || !salvati.length) continue;
        for (const [k, , n] of salvati) o.punti[k] = n; const c = diagnosi(ogg).riepilogo.doppiMm; for (const [k, vecchio] of salvati) o.punti[k] = vecchio; if (c < mm - 0.3 && (!best || c < best.c)) best = { c, io: io0, salvati, off }; } }
    if (best) { for (const [k, , n] of best.salvati) ogg[best.io].punti[k] = n; toccati.set(best.io, (toccati.get(best.io) ?? 0) + best.salvati.length); mosse++; puntiMossi += best.salvati.length; const r = conta(); v = r.v; mm = r.mm; migliorato = true; break; }
  }
  if (!migliorato) break;
  giro--; if (mosse > 60) break;
}
console.log(`doppi da ${inizio.toFixed(1)} a ${mm.toFixed(1)} mm, in ${v.riepilogo.doppi}; correzioni ${mosse}, punti spostati ${puntiMossi}, oggetti toccati ${toccati.size}: ${[...toccati.entries()].map(([i, n]) => `${ogg[i].tipo} ${ogg[i].indice}:${n}`).join(' ')}`);
console.log('restano:', v.doppi.slice(0, 10).map((q) => `${q.mm.toFixed(1)} @${q.centro.map((x) => x.toFixed(0))}`).join(' | '));
writeFileSync(process.argv[3], JSON.stringify({ ok: true, oggetti: ogg }));
