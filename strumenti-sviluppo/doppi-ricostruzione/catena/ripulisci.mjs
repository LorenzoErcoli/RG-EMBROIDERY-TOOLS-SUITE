// Le regole ricavate dalle correzioni di Lorenzo sul raso ricostruito (2026-11-10), su tutti i passaggi:
// 1. niente vertici inutili: un punto di passaggio che fa fare al filo un giro (andare e tornare) si toglie, se la strada dritta sta dentro;
// 2. niente passaggi in verticale: un tratto di passaggio quasi verticale, oltre 3 mm, diventa uno zig zag di 0,9 mm per lato, punti da 2,5 mm;
// 3. i punti dei passaggi non superano STRADA mm.
// Un tratto è di colonna se sta su una colonna della griglia e ha un capo su un foro della sua fase o sul contorno; il resto è passaggio.
// Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori, XL, XR } from './piano.mjs';
const [ing, usc] = process.argv.slice(2);
const BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA), STRADA = Number(process.env.STRADA ?? 2.8);
const anelli = [ring, ...fori.map((f) => f.punti)];
const inPol = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const secchi = new Map(); for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const lo = Math.floor(Math.min(r[i][1], r[j][1])), hi = Math.floor(Math.max(r[i][1], r[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([r[i], r[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c; };
const tuttoDentro = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(l / 0.2)); for (let i = 1; i < n; i++) { const t = i / n; if (!dentro(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false; } return true; };
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const tagli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys; };
const suGriglia = (x) => { const k = Math.round((x - BASE) / PASSO); return Math.abs(x - (BASE + k * PASSO)) < 0.03 ? k : null; };
const foro = (k, y) => { const f = fase(k), r = (((y - f) % PUNTO) + PUNTO) % PUNTO; return Math.min(r, PUNTO - r) < 0.03; };
const capo = (x, y) => tagli(x).some((t) => Math.abs(t - y) < 0.35);
const diColonna = (a, b) => { if (Math.abs(a[0] - b[0]) > 0.03 || Math.abs(a[1] - b[1]) < 0.2) return false; const k = suGriglia(a[0]); if (k === null) return false; return foro(k, a[1]) || foro(k, b[1]) || capo(a[0], a[1]) || capo(a[0], b[1]); };
const giro = (a, b) => Math.abs(Math.abs(a[0] - b[0]) - PASSO) < 0.03; // il punto obliquo fra due colonne vicine
// Lorenzo (2026-11-11), correggendo il raso definitivo: la colonna arriva fino al contorno anche quando dopo parte un passaggio.
// La fine di una colonna portata sul contorno non è un vertice inutile e non si toglie, se il passaggio dopo si stacca di lato
// (almeno 1 mm ogni 5 che torna indietro: così resta sopra la colonna meno di 1 mm) o è il giro verso la colonna accanto.
// Misurato: il passaggio di Lorenzo nella S 4 si stacca 0,83 mm su 2,9; quello del raso denso che fa 1,6 mm di doppio 0,38 su 3,2.
// La stessa protezione alla giunta con un altro pezzo della stessa colonna, cucito in un altro momento: se la fine si toglie,
// fra i due pezzi resta un tratto senza linea (Lorenzo, 2026-11-24: «non finisci la linea, e uscendo prima si crea un buco»).
const giunta = (a, b) => process.env.GIUNTE !== '0' && (tratti.get(Math.round(b[0] * 100)) ?? []).some(([s0, s1]) => { const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (Math.min(s1, hi) - Math.max(s0, lo) > 0.3) return false; return Math.abs(s0 - b[1]) < 0.6 || Math.abs(s1 - b[1]) < 0.6; });
const fondo = (a, b) => process.env.FONDO_FERMO !== '0' && !cucitoAltrove(a, b) && Math.abs(a[0] - b[0]) < 0.03 && Math.abs(a[1] - b[1]) >= 0.2 && suGriglia(b[0]) !== null && (tagli(b[0]).some((t) => Math.abs(t - b[1]) < 0.6) || giunta(a, b));
const stacca = (a, b, c) => !c || giro(b, c) || Math.abs(c[0] - b[0]) >= 0.2 * Math.abs(c[1] - b[1]) || Math.sign(c[1] - b[1]) !== -Math.sign(b[1] - a[1]);
// Se dopo la fine c'è un punto che torna lungo la colonna e quello dopo ancora si stacca bene, si toglie quel punto, non la fine.
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
// i tratti di colonna cuciti in tutto il disegno, per colonna: la fine di una colonna si tiene solo se quel tratto non è cucito altrove
const tratti = new Map(); for (const o of g) for (let i = 1; i < o.punti.length; i++) { const p = o.punti[i - 1], q = o.punti[i]; if (Math.abs(p[0] - q[0]) > 30 || Math.abs(p[1] - q[1]) < 200) continue; const x = Math.round(p[0] / 10); if (!tratti.has(x)) tratti.set(x, []); tratti.get(x).push([Math.min(p[1], q[1]) / 1000, Math.max(p[1], q[1]) / 1000]); }
const cucitoAltrove = (a, b) => { const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); let n = 0; for (const dx of [-1, 0, 1]) for (const [s0, s1] of tratti.get(Math.round(a[0] * 100) + dx) ?? []) { if (Math.abs(s0 - lo) < 0.01 && Math.abs(s1 - hi) < 0.01) { n++; continue; } if (Math.min(s1, hi) - Math.max(s0, lo) > 0.3) return true; } return false; };
const REP = { vertici: 0, verticali: 0, verticaliMm: 0, spezzati: 0 };
for (const o of g) {
  let P = o.punti.map((p) => [p[0] / 1000, p[1] / 1000]);
  const passaggio = (i) => i > 0 && i < P.length && !diColonna(P[i - 1], P[i]) && !giro(P[i - 1], P[i]);
  // 1. i vertici inutili (nelle lingue, e all'arrivo in una lingua: i denti del corpo restano)
  const io = g.indexOf(o), primaDiLingua = g[io + 1]?.tipo === 'lingua';
  let cambiato = true; while (cambiato) { cambiato = false; for (let i = 1; i + 1 < P.length; i++) { if (!passaggio(i + 1)) continue; if (fondo(P[i - 1], P[i])) { if (stacca(P[i - 1], P[i], P[i + 1])) continue; if (i + 2 < P.length && stacca(P[i - 1], P[i], P[i + 2]) && (giro(P[i], P[i + 2]) || tuttoDentro(P[i], P[i + 2]))) { P.splice(i + 1, 1); REP.vertici++; cambiato = true; break; } } const a = P[i - 1], b = P[i], c = P[i + 1], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]); let hF = i + 1; while (hF + 1 < P.length && passaggio(hF + 1)) hF++; const fineX = P[hF][0], versoLingua = fineX < XL - 1 || fineX > XR + 1 || (primaDiLingua && hF >= P.length - 1); const partenza = process.env.INVERSIONE !== '0' && versoLingua; const inversione = partenza && ac >= 0.3 && (ab + bc) / ac >= 2.0 && ac <= 4; if (!inversione && o.tipo !== 'lingua' && !(primaDiLingua && i >= P.length - 5)) continue; if (!inversione && !passaggio(i)) continue; if (ac < 0.3 || (ab + bc) / ac < 1.35 || ac > 8) continue; if (!tuttoDentro(a, c)) continue; P.splice(i, 1); REP.vertici++; cambiato = true; break; } }
  if (primaDiLingua && P.length > 2) { const n = g[io + 1].punti, c0 = n.length > 1 ? [n[1][0] / 1000, n[1][1] / 1000] : null, a = P.at(-2), b = P.at(-1); if (c0) { const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c0[0] - b[0], c0[1] - b[1]), ac = Math.hypot(c0[0] - a[0], c0[1] - a[1]); if (!(fondo(a, b) && stacca(a, b, c0)) && ac >= 0.3 && (ab + bc) / ac >= 1.5 && ac <= 4 && tuttoDentro(a, c0)) { P.pop(); n[0] = [Math.round(a[0] * 1000), Math.round(a[1] * 1000), 0]; REP.dentiVersoLingua = (REP.dentiVersoLingua ?? 0) + 1; } } }
  // 4. i pezzetti di colonna (sotto PEZZETTO mm) raggiunti con un giro: se il giro è lungo più di 3 volte la strada dritta, si tolgono
  if (o.tipo !== 'lingua' && process.env.PEZZETTI !== '0') { let cambiatoP = true; while (cambiatoP) { cambiatoP = false;
    const verticaleGriglia = (a, b) => Math.abs(a[0] - b[0]) < 0.03 && Math.abs(a[1] - b[1]) > 0.2 && suGriglia(a[0]) !== null; const giroVero = (h) => giro(P[h - 1], P[h]) && ((h + 1 < P.length && verticaleGriglia(P[h], P[h + 1])) || (h > 1 && verticaleGriglia(P[h - 2], P[h - 1]))); const passaggioP = (h) => h > 0 && h < P.length && !verticaleGriglia(P[h - 1], P[h]) && !giroVero(h);
    for (let i = 1; i + 1 < P.length; i++) { if (!verticaleGriglia(P[i - 1], P[i])) continue; let j = i; while (j + 1 < P.length && verticaleGriglia(P[j], P[j + 1]) && Math.abs(P[j + 1][0] - P[i][0]) < 0.03) j++; const lung = Math.abs(P[j][1] - P[i - 1][1]); if (lung >= Number(process.env.PEZZETTO ?? 3.5)) { i = j; continue; }
      let a = i - 1; while (a > 0 && passaggioP(a)) a--; let b = j + 1; while (b < P.length && passaggioP(b)) b++; b = Math.min(b, P.length - 1); if (a === i - 1 || b === j + 1 || b >= P.length - 1) { i = j; continue; }
      const A = P[a], B = P[b]; let giroL = 0; for (let h = a + 1; h <= b; h++) giroL += Math.hypot(P[h][0] - P[h - 1][0], P[h][1] - P[h - 1][1]); const dritta = Math.hypot(B[0] - A[0], B[1] - A[1]);
      let sostituto = null; if (giroL > 3 * dritta + 4 && tuttoDentro(A, B)) { if (dritta < 1.5 || Math.abs(B[0] - A[0]) >= 0.27 * Math.abs(B[1] - A[1])) sostituto = []; else { const n = Math.max(2, Math.round(Math.abs(B[1] - A[1]) / 2.3)); for (const amp of [0.9, -0.9, 0.6, -0.6]) { const v = []; for (let m = 1; m < n; m++) v.push([A[0] + (B[0] - A[0]) * m / n + amp * (m % 2 ? 1 : -1), A[1] + (B[1] - A[1]) * m / n]); const tutto = [A, ...v, B]; let ok = true; for (let m = 1; m < tutto.length && ok; m++) ok = tuttoDentro(tutto[m - 1], tutto[m]); if (ok) { sostituto = v; break; } } } }
      if (sostituto) { P.splice(a + 1, b - a - 1, ...sostituto); REP.pezzetti = (REP.pezzetti ?? 0) + 1; REP.pezzettiMm = (REP.pezzettiMm ?? 0) + lung; REP.giriTolti = (REP.giriTolti ?? 0) + giroL - dritta; cambiatoP = true; break; } i = j; } } }
  // 2. i passaggi in verticale, a zig zag. Con GAMBO_INTERO=1 lo zig zag va prima dal lato dove si va: dall'altro ci sono le colonne
  // appena cucite (Lorenzo, 2026-11-27: «togli anche i passaggi in cima al gambo»; misurato: fra due colonne del gambo di destra lo
  // zig zag tornava sulla colonna già cucita, 3,7 mm in vista). Non nelle lingue: lì faceva 12 mm di doppi in più
  const Q = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i];
    if (passaggio(i)) { let j = i; let L = 0; while (j < P.length && passaggio(j) && Math.abs(P[j][0] - P[j - 1][0]) < 0.27 * Math.abs(P[j][1] - P[j - 1][1])) { L += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); j++; }
      if (j > i && L > 3) { const A = P[i - 1], Z = P[j - 1], n = Math.max(2, Math.round(Math.abs(Z[1] - A[1]) / 2.5)); let fatto = null; const versi = process.env.GAMBO_INTERO === '1' && o.tipo !== 'lingua' && Math.abs(Z[0] - A[0]) > 0.1 ? [Math.sign(Z[0] - A[0]), -Math.sign(Z[0] - A[0])] : [1, -1]; for (const amp of [0.9, 0.7, 0.5, 1.1]) for (const s of versi) { if (fatto) break; const v = []; for (let m = 1; m < n; m++) v.push([A[0] + (Z[0] - A[0]) * m / n + s * amp * (m % 2 ? 1 : -1), A[1] + (Z[1] - A[1]) * m / n]); const tutto = [A, ...v, Z]; let ok = true; for (let m = 1; m < tutto.length && ok; m++) ok = tuttoDentro(tutto[m - 1], tutto[m]); if (ok) fatto = v; }
        if (fatto) { Q.push(...fatto, Z); REP.verticali++; REP.verticaliMm += L; i = j - 1; continue; } }
    }
    Q.push(b);
  }
  P = Q;
  // 3. punti dei passaggi non oltre STRADA
  const R = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!diColonna(a, b) && !giro(a, b) && l > STRADA * 1.12) { const m = Math.ceil(l / STRADA); for (let w = 1; w < m; w++) R.push([a[0] + (b[0] - a[0]) * w / m, a[1] + (b[1] - a[1]) * w / m]); REP.spezzati++; } R.push(b); }
  o.punti = R.map((p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]);
}
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(JSON.stringify({ ...REP, verticaliMm: Math.round(REP.verticaliMm) }));
