// Nessun punto di colonna più lungo del punto + 1,3 mm, come nel raso di Stilista (misurato: al massimo 4,5 mm col punto da 3,2).
// Le regole che allungano le colonne (fessure, colonna fino in fondo) allungano anche l'ultimo punto: si spezza su un foro della
// fase della colonna, ad almeno MIN_FORO dai capi, se no a metà. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
const [ing, usc] = process.argv.slice(2);
const BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA), PB = Number(process.env.MIN_FORO ?? 0.5);
const MAX = PUNTO + 1.3, fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti; let spezzati = 0;
for (const o of g) { const Q = [];
  o.punti.forEach((p, i) => { const a = Q.at(-1); if (a && Math.abs(a[0] - p[0]) < 30 && Math.abs(a[1] - p[1]) / 1000 > MAX) { const x = p[0] / 1000, k = Math.round((x - BASE) / PASSO);
      if (Math.abs(x - (BASE + k * PASSO)) < 0.03) { const y0 = a[1] / 1000, y1 = p[1] / 1000, lo = Math.min(y0, y1), hi = Math.max(y0, y1), f = fase(k), fori = [];
        for (let m = Math.ceil((lo + PB - f) / PUNTO); m * PUNTO + f <= hi - PB; m++) fori.push(m * PUNTO + f);
        if (!fori.length) fori.push((lo + hi) / 2); if (y1 < y0) fori.reverse(); for (const y of fori) Q.push([p[0], Math.round(y * 1000), 0]); spezzati++; } }
    Q.push(p); });
  o.punti = Q; }
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`punti di colonna oltre ${MAX.toFixed(1)} mm spezzati: ${spezzati}`);
