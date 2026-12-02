// Il controllo finale sui doppi in verticale (Lorenzo: vanno evitati sempre). Per ogni doppio quasi verticale, se uno dei due passaggi
// è una strada (punti che non sono fori di una colonna), i suoi punti si spostano di lato (0,45-0,9 mm) e si tiene la prova solo se i
// doppi scendono e i punti restano dentro il disegno. Le colonne non si toccano. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const O = (process.cwd().split(String.fromCharCode(92)).join('/') + '/');
const { diagnosi } = await import('file:///' + O + 'motore.mjs');
const [ing, usc] = process.argv.slice(2), BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA);
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
const inPol = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const dentro = (p) => inPol(ring, p[0] / 1000, p[1] / 1000) && !fori.some((f) => inPol(f.punti, p[0] / 1000, p[1] / 1000));
// un punto già fuori (in una rientranza riempita dai gambi, piano.mjs) può restare fuori, se 2 mm verso il centro è dentro
const cx = (Number(process.env.RADICE_S ?? 210) + Number(process.env.RADICE_D ?? 219)) / 2;
const ammesso = (n, v) => dentro(n) || (!dentro(v) && dentro([n[0] + Math.sign(cx * 1000 - n[0]) * 2000, n[1]]));
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const diColonna = (p) => { const x = p[0] / 1000, k = Math.round((x - BASE) / PASSO); if (Math.abs(x - (BASE + k * PASSO)) > 0.03) return false; const r = (((p[1] / 1000 - fase(k)) % PUNTO) + PUNTO) % PUNTO; return Math.min(r, PUNTO - r) < 0.03; };
const mappa = []; g.forEach((o, io) => o.punti.forEach((p, k) => mappa.push([io, k])));
const totale = () => diagnosi(g).riepilogo.doppiMm;
let base = totale(); const prima = base; let mossi = 0, casi = 0;
for (let giro = 0; giro < 3; giro++) {
  const d = diagnosi(g), S = d.sequenza; let cambiato = false;
  for (const x of [...d.doppi].sort((a, b) => b.mm - a.mm)) {
    const i = x.primo.da, j = x.primo.a; if (Math.abs(S.y[j] - S.y[i]) <= 2 * Math.abs(S.x[j] - S.x[i])) continue;
    let fatto = false;
    for (const pass of [x.secondo, x.primo]) { if (fatto) break;
      const idx = []; for (let q = pass.da; q <= pass.a; q++) { const [io, k] = mappa[q] ?? []; if (io === undefined) continue; const p = g[io].punti[k]; if (!diColonna(p) && k > 0 && k < g[io].punti.length - 1) idx.push([io, k]); }
      if (!idx.length) continue;
      for (const off of [450, -450, 650, -650, 900, -900]) { const vecchi = idx.map(([io, k]) => g[io].punti[k]); const nuovi = vecchi.map((p) => [p[0] + off, p[1], p[2] ?? 0]); if (!nuovi.every((n, h) => ammesso(n, vecchi[h]))) continue; idx.forEach(([io, k], h) => { g[io].punti[k] = nuovi[h]; }); const c = totale(); if (c < base - 0.3) { base = c; mossi += idx.length; casi++; fatto = true; cambiato = true; break; } idx.forEach(([io, k], h) => { g[io].punti[k] = vecchi[h]; }); }
    }
  }
  if (!cambiato) break;
}
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`doppi da ${prima.toFixed(1)} a ${base.toFixed(1)} mm; passaggi spostati di lato ${casi}, punti ${mossi}`);
