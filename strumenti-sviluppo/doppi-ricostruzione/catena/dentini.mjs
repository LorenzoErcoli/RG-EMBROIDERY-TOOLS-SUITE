// Niente dentini sotto 1 mm a fine colonna prima del giro (Lorenzo, 2026-11-11, sul disegno col gambo: li ha tolti a mano).
// Una colonna arriva in fondo, il filo torna indietro di meno di 1 mm sulla stessa colonna e poi fa il giro verso la colonna
// accanto: il punto all'indietro si toglie e il giro parte dalla fine della colonna. Misurato: 16 casi, tutti nella colonna
// della radice di una lingua prima del corpo. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
const [ing, usc] = process.argv.slice(2), PASSO = Number(process.env.PASSO_COL), MAX = Number(process.env.DENTINO_MAX ?? 1.0);
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti; let tolti = 0;
// sulla sequenza intera: il dentino può essere l'ultimo punto di un pezzo e il giro il primo del pezzo dopo
const F = []; g.forEach((o, io) => o.punti.forEach((p) => F.push({ p, io })));
const via = new Set(); const vivo = (h) => !via.has(h);
if (process.env.DENTINI !== '0') for (let i = 2; i + 1 < F.length; i++) {
  let iz = i - 2; while (iz >= 0 && !vivo(iz)) iz--; let ia = i - 1; while (ia >= 0 && !vivo(ia)) ia--; if (iz < 0 || ia <= iz) continue; iz = ia - 1; while (iz >= 0 && !vivo(iz)) iz--; if (iz < 0) continue;
  const z = F[iz].p, a = F[ia].p, b = F[i].p, c = F[i + 1].p;
  if (Math.abs(z[0] - a[0]) < 30 && Math.abs(z[1] - a[1]) > 200 && Math.abs(b[0] - a[0]) < 30) {
    const indietro = (b[1] - a[1]) * Math.sign(a[1] - z[1]);
    if (indietro < 0 && -indietro < MAX * 1000 && Math.abs(Math.abs(c[0] - b[0]) / 1000 - PASSO) < 0.05 && Math.hypot(c[0] - a[0], c[1] - a[1]) >= 500) { via.add(i); tolti++; }
  }
}
const per = g.map(() => []); F.forEach((f, h) => { if (vivo(h)) per[f.io].push(f.p); }); g.forEach((o, io) => { o.punti = per[io].length ? per[io] : o.punti.slice(0, 1); });
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`dentini sotto ${MAX} mm prima di un giro tolti: ${tolti}`);
