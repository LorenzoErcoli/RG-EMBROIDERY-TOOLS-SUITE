// Gli attacchi fra lingua e corpo senza buchi (2026-11-11, grafica nuova: 8 buchi da 2-2,8 mm, tutti nella prima colonna del
// corpo accanto al taglio, dove arriva una rientranza). Uscendo dalla lingua il filo andava al secondo foro della colonna e il
// tratto fra il contorno e quel foro restava vuoto. Nelle colonne a meno di un passo dai tagli fra corpo e lingue: se l'inizio o
// la fine di una colonna sta fra 1,5 e 4 mm dal contorno, lungo la colonna, e quel tratto non è cucito da nessun'altra parte,
// la colonna si porta fino al contorno. Argomenti: ingresso, uscita, cartella di lavoro (per i tagli).
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [ing, usc] = process.argv.slice(2), PASSO = Number(process.env.PASSO_COL), BASE = Number(process.env.BASE_COL), ALL = Number(process.env.ALLUNGA ?? 0.2);
const par = JSON.parse(readFileSync('parametri.json', 'utf8')), [XL, XR] = par.tagli;
const anelli = [ring, ...fori.map((f) => f.punti)];
const tagli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } return ys.sort((a, b) => a - b); };
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
const F = []; g.forEach((o, io) => o.punti.forEach((p) => F.push({ p: [p[0] / 1000, p[1] / 1000], io })));
const col = (a, b) => Math.abs(a[0] - b[0]) < 0.03 && Math.abs(a[1] - b[1]) > 0.2;
// i tratti cuciti lungo ogni colonna
const tratti = new Map(); for (let i = 1; i < F.length; i++) { const a = F[i - 1].p, b = F[i].p; if (!col(a, b)) continue; const k = Math.round(a[0] * 100); if (!tratti.has(k)) tratti.set(k, []); tratti.get(k).push([Math.min(a[1], b[1]), Math.max(a[1], b[1])]); }
const cucito = (x, lo, hi) => (tratti.get(Math.round(x * 100)) ?? []).some(([s, e]) => Math.min(e, hi) - Math.max(s, lo) > 0.3);
const vicinoAlTaglio = (x) => Math.abs(x - XL) < PASSO || Math.abs(x - XR) < PASSO;
const nuovi = new Map(); let fatti = 0, mm = 0;
if (process.env.ATTACCHI !== '0') for (let i = 0; i < F.length; i++) {
  const p = F[i].p, k = Math.round((p[0] - BASE) / PASSO); if (Math.abs(p[0] - (BASE + k * PASSO)) > 0.02 || !vicinoAlTaglio(p[0])) continue;
  const prima = i > 0 ? F[i - 1].p : null, dopo = i + 1 < F.length ? F[i + 1].p : null;
  const inizio = dopo && col(p, dopo) && !(prima && col(prima, p)), fine = prima && col(prima, p) && !(dopo && col(p, dopo)); if (!inizio && !fine) continue;
  const dentro = inizio ? dopo : prima, v = Math.sign(p[1] - dentro[1]); // verso il capo, lungo la colonna
  const t = tagli(p[0]).filter((y) => (y - p[1]) * v > 0).sort((a, b) => (a - p[1]) * v - (b - p[1]) * v)[0]; if (t === undefined) continue;
  const d = (t - p[1]) * v; if (d < 1.5 || d > 4) continue;
  const yC = t - v * Math.max(0.1, -ALL); // sul contorno (l'allungamento lo fa già allunga.mjs; qui basta arrivarci)
  // solo dove c'è davvero il buco: le due colonne accanto coprono quel tratto e lei no (una colonna che manca in mezzo al raso)
  const lo = Math.min(p[1], yC), hi = Math.max(p[1], yC), copre = (x) => (tratti.get(Math.round(x * 100)) ?? []).reduce((t, [a, b]) => t + Math.max(0, Math.min(b, hi) - Math.max(a, lo)), 0) >= 0.6 * (hi - lo);
  if (cucito(p[0], lo, hi) || !copre(p[0] - PASSO) || !copre(p[0] + PASSO)) continue;
  const altro = inizio ? prima : dopo; if (altro && Math.hypot(altro[0] - p[0], altro[1] - yC) < 0.5) continue;
  nuovi.set(i, { prima: inizio, punto: [p[0], yC] }); fatti++; mm += d;
}
const per = g.map(() => []); F.forEach((f, i) => { const n = nuovi.get(i); if (n && n.prima) per[f.io].push(n.punto); per[f.io].push(f.p); if (n && !n.prima) per[f.io].push(n.punto); });
g.forEach((o, io) => { o.punti = per[io].map((p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]); });
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`attacchi fra lingua e corpo portati fino al contorno: ${fatti}, ${mm.toFixed(1)} mm`);
