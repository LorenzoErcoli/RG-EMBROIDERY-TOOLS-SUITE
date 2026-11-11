// Le fessure nelle colonne: dove una colonna, dentro il disegno, ha un tratto non cucito fra due pezzi cuciti (fino a MAX mm),
// i due capi che lo guardano si allungano fino a incontrarsi. Argomenti: ingresso, uscita.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, fori } from './piano.mjs';
const [ing, usc] = process.argv.slice(2), BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), MAX = Number(process.env.FESSURA_MAX ?? 6);
const anelli = [ring, ...fori.map((f) => f.punti)];
const intervalli = (x) => { const ys = []; for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } ys.sort((a, b) => a - b); const o = []; for (let i = 0; i + 1 < ys.length; i += 2) o.push([ys[i], ys[i + 1]]); return o; };
const g = JSON.parse(readFileSync(ing, 'utf8')).oggetti;
// i tratti di colonna cuciti, con chi li ha
const tratti = new Map();
g.forEach((o, io) => o.punti.forEach((p, k) => { if (!k) return; const a = o.punti[k - 1]; if (Math.abs(a[0] - p[0]) > 20 || Math.abs(a[1] - p[1]) < 200) return; const kc = Math.round((p[0] / 1000 - BASE) / PASSO); if (Math.abs(p[0] / 1000 - (BASE + kc * PASSO)) > 0.03) return; const e = tratti.get(kc) ?? []; e.push({ y0: Math.min(a[1], p[1]) / 1000, y1: Math.max(a[1], p[1]) / 1000, io, ka: k - 1, kb: k, giu: p[1] > a[1] }); tratti.set(kc, e); }));
let chiuse = 0, mm = 0, coperte = 0; const dove = [];
// tutti i tratti cuciti, per sapere se un punto è già coperto da qualcosa (per esempio dal punto obliquo del giro)
const G = new Map(); g.forEach((o) => o.punti.forEach((p, k) => { if (!k) return; const a = o.punti[k - 1], s = [[a[0] / 1000, a[1] / 1000], [p[0] / 1000, p[1] / 1000]]; const x0 = Math.floor(Math.min(s[0][0], s[1][0])), x1 = Math.floor(Math.max(s[0][0], s[1][0])), y0 = Math.floor(Math.min(s[0][1], s[1][1])), y1 = Math.floor(Math.max(s[0][1], s[1][1])); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const kk = x + ',' + y; let e = G.get(kk); if (!e) G.set(kk, (e = [])); e.push(s); } }));
const dSeg = (p, [a, b]) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, u = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0; return Math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy); };
const coperto = (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of G.get((Math.floor(x) + i) + ',' + (Math.floor(y) + j)) ?? []) if (dSeg([x, y], s) < 0.3) return true; return false; };
for (const [kc, lista] of tratti) {
  const x = BASE + kc * PASSO; lista.sort((a, b) => a.y0 - b.y0);
  for (const [a, b] of intervalli(x)) {
    const dentro = lista.filter((t) => t.y1 > a + 0.05 && t.y0 < b - 0.05); if (dentro.length < 2) continue;
    // unione dei tratti, e i buchi fra un pezzo e l'altro
    let fine = dentro[0], fineY = dentro[0].y1;
    for (const t of dentro.slice(1)) {
      if (t.y0 > fineY + 0.3 && t.y0 - fineY <= MAX && fineY > a + 0.3 && t.y0 < b - 0.3) {
        const m = (fineY + t.y0) / 2, sopra = fine, sotto = t; let tutto = true; for (let y = fineY + 0.4; y < t.y0 - 0.3; y += 0.4) if (!coperto(x, y)) tutto = false; if (tutto && process.env.FESSURE_TUTTE !== '1') { coperte++; if (t.y1 > fineY) { fineY = t.y1; fine = t; } continue; }
        // il capo basso del pezzo sopra scende a m, il capo alto del pezzo sotto sale a m
        const ps = g[sopra.io].punti, pt = g[sotto.io].punti, ks = sopra.giu ? sopra.kb : sopra.ka, kt = sotto.giu ? sotto.ka : sotto.kb;
        ps[ks] = [ps[ks][0], Math.round(m * 1000), ps[ks][2] ?? 0]; pt[kt] = [pt[kt][0], Math.round(m * 1000), pt[kt][2] ?? 0];
        chiuse++; mm += t.y0 - fineY; dove.push(`${x.toFixed(2)},${fineY.toFixed(1)}-${t.y0.toFixed(1)}`);
      }
      if (t.y1 > fineY) { fineY = t.y1; fine = t; }
    }
  }
}
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: g }));
console.log(`fessure già coperte da un punto ${coperte}; chiuse ${chiuse}, ${mm.toFixed(1)} mm: ${dove.slice(0, 20).join(' | ')}`);
