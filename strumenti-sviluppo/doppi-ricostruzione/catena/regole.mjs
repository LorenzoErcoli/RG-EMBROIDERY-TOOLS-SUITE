// Le regole di Lorenzo applicate a tutte le V, sui punti che ci sono: le sue correzioni restano come le ha fatte. Niente scritture in Stilista. Uscita: file.
import { readFileSync, writeFileSync } from 'node:fs';
import { ring, inForo } from './piano.mjs';
const N = '';
const uscita = process.argv[2];
const mio = JSON.parse(readFileSync(N + 'doppi-con-vuoti.json', 'utf8')).oggetti, suo = mio.map((o) => ({ punti: o.punti.map((p) => [p[0] + 1900000, p[1], p[2]]) }));
const ogg = mio.map((o, i) => (o.tipo === 'lingua' ? { ...o, punti: o.punti.map((p) => [...p]) } : { ...o, punti: suo[i].punti.map((p) => [p[0] - 1900000, p[1], p[2] ?? 0]) }));
// agganciati ai punti veri delle lingue
ogg.forEach((o, i) => { if (o.tipo === 'lingua') return; if (ogg[i - 1]?.tipo === 'lingua') { const z = ogg[i - 1].punti.at(-1); o.punti[0] = [z[0], z[1], 0]; } if (ogg[i + 1]?.tipo === 'lingua') { const a = ogg[i + 1].punti[0]; o.punti[o.punti.length - 1] = [a[0], a[1], 0]; } });
const secchi = new Map(); for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const lo = Math.floor(Math.min(ring[i][1], ring[j][1])), hi = Math.floor(Math.max(ring[i][1], ring[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([ring[i], ring[j]]); } }
const dentro = (x, y) => { let c = false; for (const [[xi, yi], [xj, yj]] of secchi.get(Math.floor(y)) ?? []) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c && !inForo(x, y); };
const libero = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000, n = Math.max(2, Math.ceil(l / 0.2)); for (let i = 1; i < n; i++) { const q = i / n; if (q * l < 0.35 || (1 - q) * l < 0.35) continue; if (!dentro((a[0] + (b[0] - a[0]) * q) / 1000, (a[1] + (b[1] - a[1]) * q) / 1000)) return false; } return true; };
const cucite = new Map(), chiave = (x) => Math.round(x / (500 * Number(process.env.PASSO_COL ?? 0.4996)));
const segna = (a, b) => { const k = chiave(a[0]), e = cucite.get(k) ?? []; e.push([Math.min(a[1], b[1]), Math.max(a[1], b[1])]); cucite.set(k, e); };
const giaCucita = (x, y0, y1) => (cucite.get(chiave(x)) ?? []).some(([a, b]) => Math.min(b, Math.max(y0, y1)) - Math.max(a, Math.min(y0, y1)) > 0.3);
const eColonna = (a, b) => Math.abs(a[0] - b[0]) < 60 && Math.abs(a[1] - b[1]) > 200, passi = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000, n = Math.max(1, Math.round(l / 3.2)), o = []; for (let k = 1; k <= n; k++) o.push([Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), 0]); return o; };
const REP = { rombi: 0, rombiStretti: 0, rombiNo: [], giaFatte: 0, passi: [], tolti: [], tolteMm2: 0, viste: 0 };
const fmt = (p) => `${(p[0] / 1000).toFixed(1)},${(p[1] / 1000).toFixed(1)}`;
/** Da i in avanti, l'indice dove finisce il tratto non colonna che parte da i. */
const fineSalto = (P, i) => { let j = i; while (j + 1 < P.length && !eColonna(P[j], P[j + 1])) j++; return j; };
for (const o of ogg) {
  if (o.tipo === 'lingua') { continue; }
  const P = o.punti, Q = [P[0]]; let i = 0;
  while (i < P.length - 1) {
    if (eColonna(P[i], P[i + 1])) { segna(P[i], P[i + 1]); Q.push(P[i + 1]); i++; continue; }
    const j = fineSalto(P, i), pz = P.slice(i, j + 1), A = pz[0], Z = pz[pz.length - 1], xs = pz.map((p) => p[0]), larg = Math.max(Math.abs(Math.max(...xs) - A[0]), Math.abs(Math.min(...xs) - A[0])) / 1000, dx = Math.abs(Z[0] - A[0]) / 1000;
    const inizio = i === 0, fine = j === P.length - 1;
    if (pz.length < 3 || dx > 2.1 * Number(process.env.PASSO_COL ?? 0.4996) || larg < 1 || inizio || fine) { for (const p of pz.slice(1)) Q.push(p); i = j; continue; }
    REP.viste++;
    const verso = Math.sign(Z[1] - A[1]) || 1, s = Math.sign(pz.slice(1, -1).reduce((m, p) => (Math.abs(p[0] - A[0]) > Math.abs(m - A[0]) ? p[0] : m), A[0]) - A[0]) || 1;
    // regola 3: un pezzetto di colonna raggiunto da una V e lasciato da una V, e la colonna di prima che continua
    let k = j, lung = [], ok = true; const colonneP = new Set(); while (k < P.length - 1 && lung.length < 3) { let m = k; while (m + 1 < P.length && eColonna(P[m], P[m + 1]) && Math.abs(P[m + 1][0] - P[k][0]) < 60) m++; if (m === k) break; lung.push(Math.abs(P[m][1] - P[k][1]) / 1000); colonneP.add(chiave(P[k][0])); k = m; if (k + 1 < P.length && !eColonna(P[k], P[k + 1])) { const m2 = fineSalto(P, k); if (m2 - k === 1 && Math.abs(P[m2][0] - P[k][0]) / 1000 < 1.4 * Number(process.env.PASSO_COL ?? 0.4996) && eColonna(P[m2], P[Math.min(P.length - 1, m2 + 1)])) { k = m2; continue; } break; } }
    const fineP = k, j2 = fineSalto(P, fineP), Y = P[j2];
    if (lung.length >= 1 && lung.length <= 3 && colonneP.size <= 2 && lung.every((l) => l < 10) && j2 > fineP + 1 && Math.abs(Y[0] - A[0]) < 60 && Math.abs(Y[1] - A[1]) / 1000 < 20 && eColonna(Y, P[Math.min(P.length - 1, j2 + 1)]) && libero(A, Y)) {
      const mm_ = lung.reduce((a, b) => a + b, 0), xx = P.slice(j, fineP + 1).map((p) => p[0] / 1000), yy = P.slice(j, fineP + 1).map((p) => p[1] / 1000); REP.tolti.push(`x ${Math.min(...xx).toFixed(1)}-${Math.max(...xx).toFixed(1)} y ${Math.min(...yy).toFixed(0)}-${Math.max(...yy).toFixed(0)}: ${mm_.toFixed(1)} mm in ${colonneP.size} colonne`); REP.tolteMm2 += mm_ * 0.5;
      for (const q of passi(A, Y)) Q.push(q); segna(A, Y); i = j2; continue; }
    // già corretta a mano: il primo passo va all'indietro
    if (((pz[1][1] - A[1]) * verso) / 1000 < -0.5) { REP.giaFatte++; for (const p of pz.slice(1)) Q.push(p); i = j; continue; }
    // regola 2: un passo dritto alla colonna accanto, se quel tratto è ancora da cucire
    if (dx >= 0.3) { const yq = A[1] + verso * Math.min(2600, Math.abs(Z[1] - A[1])), q = [Z[0], yq, 0]; if (libero(A, q) && libero(q, Z) && !giaCucita(Z[0], yq, Z[1]) && Math.abs(Z[1] - yq) / 1000 < Number(process.env.PASSO_DRITTO_MAX ?? 12)) { Q.push(q); if (Math.abs(Z[1] - yq) > 300) { for (const u of passi(q, Z)) Q.push(u); segna(q, Z); } REP.passi.push(`${fmt(A)}>${fmt(Z)}`); i = j; continue; } }
    // regola 1: il rombo
    let fatto = false;
    for (const [ind, lat] of [[1600, 800], [1200, 700], [800, 600], [500, 500]]) { const p1 = [A[0] + s * lat, A[1] - verso * ind, 0], p3 = [Z[0] + s * (lat + 100), Z[1] + verso * Math.max(500, ind - 200), 0], medi = pz.slice(1, -1); if (!dentro(p1[0] / 1000, p1[1] / 1000) || !dentro(p3[0] / 1000, p3[1] / 1000) || !libero(A, p1) || !libero(p1, medi[0]) || !libero(medi[medi.length - 1], p3) || !libero(p3, Z)) continue; Q.push(p1); for (const p of medi) Q.push(p); Q.push(p3); Q.push(Z); REP.rombi++; if (ind < 1600) REP.rombiStretti++; fatto = true; break; }
    if (!fatto) { REP.rombiNo.push(fmt(A)); for (const p of pz.slice(1)) Q.push(p); }
    i = j;
  }
  o.punti = Q;
}
console.log(`V viste ${REP.viste}: già corrette da te ${REP.giaFatte}, rombi nuovi ${REP.rombi} (più stretti ${REP.rombiStretti}), passi dritti ${REP.passi.length}, pezzetti tolti ${REP.tolti.length} (${REP.tolteMm2.toFixed(1)} mm2), senza spazio ${REP.rombiNo.length}: ${REP.rombiNo.join(' ')}`);
console.log('passi dritti:', REP.passi.join(' | ')); console.log('pezzetti tolti:', REP.tolti.join(' | '));
writeFileSync(uscita, JSON.stringify({ ok: true, oggetti: ogg })); writeFileSync(uscita + '.rep.json', JSON.stringify(REP));
