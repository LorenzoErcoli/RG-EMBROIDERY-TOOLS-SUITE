// Le lingue cucite da me, col modello del raso di Stilista: stessa griglia e stessa fase del corpo, nessun foro più vicino al
// contorno della prima battuta, giro obliquo da una colonna all'altra. Ordine: strada dalla radice alla punta (di traverso
// alle colonne, sotto il raso ancora da fare), raso che torna; dove la lingua si divide, un ramo alla volta.
// Ingresso: il piano (piano-vuoti.json). Uscita: le lingue e i pezzi a punti, come li rileggeva il plugin. Solo calcolo.
import { readFileSync, writeFileSync } from 'node:fs';
import { XL, XR, inForo } from './piano.mjs';
const [ing, usc] = process.argv.slice(2);
const BASE = Number(process.env.BASE_COL), PASSO = Number(process.env.PASSO_COL), PUNTO = Number(process.env.PUNTO), SFASA = Number(process.env.SFASA);
const CAPO_OLTRE = Number(process.env.CAPO_OLTRE ?? 0.4), UNISCI = Number(process.env.UNISCI ?? 0.5), IMB = Number(process.env.IMBASTITURA_BORDO ?? 0), LIMB = Number(process.env.IMBASTITURA_PUNTO ?? 2.2), PB = Number(process.env.MIN_FORO ?? 0.5), BECCO = Number(process.env.BECCO ?? 0.6), STRADA = Number(process.env.STRADA ?? 2.8);
const { piano } = JSON.parse(readFileSync(ing, 'utf8'));
const fase = (k) => ((k * SFASA * PUNTO) % PUNTO + PUNTO) % PUNTO;
const interseca = (pol, x) => { const ys = []; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi)); } ys.sort((p, q) => p - q); const o = []; for (let i = 0; i + 1 < ys.length; i += 2) o.push([ys[i], ys[i + 1]]); return o; };
const inPol = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const REP = { imbastituraMm: 0, imbastitureStrisce: 0, lingue: 0, colonne: 0, becchi: 0, beccoMm2: 0, strisce: 0, rami: 0, strade: 0, stradeMm: 0, fuori: 0, giriObliqui: 0, giriAlCapo: 0 };
function lingua(q, LIVELLI = 1) {
  const Q = q.contorno, lato = q.in[0] < 214.5 ? 'S' : 'D', xs = Q.map((p) => p[0]);
  const kA = Math.ceil((Math.min(...xs) - BASE) / PASSO), kB = Math.floor((Math.max(...xs) - BASE) / PASSO);
  // le colonne, dalla radice verso la punta
  const cols = []; for (let k = kA; k <= kB; k++) { const x = BASE + k * PASSO; if (lato === 'S' ? x >= XL - 0.02 : x <= XR + 0.02) continue; const int = []; const pezzi = []; const pienaVicino = (y) => { for (let d = 1; d <= Number(process.env.UNISCI_COLONNE ?? 6); d++) for (const kk of [k - d, k + d]) { const xx = BASE + kk * PASSO; if (interseca(Q, xx).some(([p, r]) => p < y - 0.05 && r > y + 0.05)) return true; } return false; }; for (const [a, b] of interseca(Q, x)) { const u = pezzi.at(-1); if (u && a - u[1] < UNISCI && !inForo(x, (u[1] + a) / 2) && pienaVicino((u[1] + a) / 2)) { u[1] = b; REP.uniti = (REP.uniti ?? 0) + 1; } else pezzi.push([a, b]); } for (const [a, b] of pezzi) { if (b - a < BECCO) { REP.becchi++; REP.beccoMm2 += (b - a) * PASSO; continue; } int.push({ k, x, a, b }); } if (int.length) cols.push({ k, x, int }); }
  cols.sort((p, r) => (lato === 'S' ? r.x - p.x : p.x - r.x));
  // Lorenzo (biforcazioni): la colonna subito fuori dalla parte comune si cuce di seguito attraverso la punta della V, fino a ATTRAVERSO mm
  for (const [livello, ATT] of [[1, Number(process.env.ATTRAVERSO ?? 2.5)], [2, Number(process.env.ATTRAVERSO2 ?? 3.2)]].slice(0, LIVELLI)) { const base = cols.map((c) => c.int.map((n) => [n.a, n.b]));
    for (let ci = 1; ci < cols.length; ci++) { const c = cols[ci]; if (Math.abs(cols[ci - 1].k - c.k) !== 1 || c.int.length < 2 || (livello === 2 && c.unitaAtt)) continue; const sopra = base[ci - 1];
      for (let h = 0; h + 1 < c.int.length; h++) { const m1 = c.int[h], m2 = c.int[h + 1], gap = m2.a - m1.b, y = (m1.b + m2.a) / 2; if (gap <= 0 || gap > ATT || inForo(c.x, y)) continue;
        if (sopra.some(([p, r]) => p < m1.b - 0.2 && r > m2.a + 0.2) && base[ci].length >= 2 && (livello === 1 || cols[ci - 1].unitaAtt)) { m1.b = m2.b; c.int.splice(h + 1, 1); h--; if (livello === 1) c.unitaAtt = true; else c.unitaAtt2 = true; REP['attraversate' + livello] = (REP['attraversate' + livello] ?? 0) + 1; } } } }
  // i nodi e i collegamenti fra colonne vicine
  const nodi = []; cols.forEach((c, ci) => c.int.forEach((n) => { n.ci = ci; n.succ = []; n.pred = []; nodi.push(n); }));
  for (let ci = 0; ci + 1 < cols.length; ci++) { if (Math.abs(cols[ci + 1].k - cols[ci].k) > 4) continue; for (const a of cols[ci].int) for (const b of cols[ci + 1].int) if (Math.min(a.b, b.b) - Math.max(a.a, b.a) > 0.05) { a.succ.push(b); b.pred.push(a); } }
  // le strisce: catene dove ogni colonna ha un pezzo solo collegato uno a uno
  const strisce = [], di = new Map();
  for (const n of nodi) { if (di.has(n)) continue; if (n.pred.length === 1 && n.pred[0].succ.length === 1) continue; const s = { nodi: [n], figli: [] }; di.set(n, s); let m = n; while (m.succ.length === 1 && m.succ[0].pred.length === 1) { m = m.succ[0]; s.nodi.push(m); di.set(m, s); } strisce.push(s); }
  for (const n of nodi) if (!di.has(n)) { const s = { nodi: [n], figli: [] }; di.set(n, s); strisce.push(s); }
  REP.strisce += strisce.length;
  const P = []; const metti = (p) => { const u = P.at(-1); if (!u || Math.hypot(p[0] - u[0], p[1] - u[1]) > 0.05) P.push(p); };
  const dentroTratto = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(l / 0.2)); for (let i = 1; i < n; i++) { const t = i / n; if (!inPol(Q, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false; } return true; };
  const meta = (n) => [n.x, (n.a + n.b) / 2];
  const mettiCorti = (p, lun = STRADA) => { const u = P.at(-1), d = Math.hypot(p[0] - u[0], p[1] - u[1]), m = Math.max(1, Math.ceil(d / (lun * 1.1))); for (let w = 1; w < m; w++) metti([u[0] + (p[0] - u[0]) * w / m, u[1] + (p[1] - u[1]) * w / m]); metti(p); };
  // la strada lungo i nodi, dall'entrata all'uscita: a metà della lingua, sempre dentro, punti fino a STRADA
  const strada = (ord) => { const u0 = P.at(-1), n0 = ord[0], t0 = Math.max(0.15, Math.min(0.85, (u0[1] - n0.a) / Math.max(0.01, n0.b - n0.a))); const st = ord.filter((n) => Math.abs(n.x - u0[0]) > 0.05).map((n) => { const dd = Math.abs(n.x - u0[0]), tt = t0 + (0.5 - t0) * Math.min(1, dd / 8); return [n.x, n.a + (n.b - n.a) * tt]; }); if (!st.length) return; const v = [P.at(-1)]; let i = 0;
    while (i < st.length) { const u = v.at(-1), traverso = (p) => Math.abs(p[1] - u[1]) < 1 || Math.abs(p[0] - u[0]) >= 0.58 * Math.abs(p[1] - u[1]); let j = -1, jd = -1; for (let h = i; h < st.length; h++) { const lontano = Math.hypot(st[h][0] - u[0], st[h][1] - u[1]) > STRADA * 1.15; if (lontano && j >= 0) break; if (!dentroTratto(u, st[h])) continue; if (traverso(st[h])) j = h; else if (jd < 0) jd = h; } if (j < 0) { j = jd >= 0 ? jd : i; REP.ripide = (REP.ripide ?? 0) + 1; } if (!dentroTratto(u, st[j])) REP.fuori++; const d = Math.hypot(st[j][0] - u[0], st[j][1] - u[1]), m = Math.max(1, Math.round(d / STRADA)); for (let w = 1; w < m; w++) v.push([u[0] + (st[j][0] - u[0]) * w / m, u[1] + (st[j][1] - u[1]) * w / m]); v.push(st[j]); i = j + 1; }
    let l = 0; for (let h = 1; h < v.length; h++) l += Math.hypot(v[h][0] - v[h - 1][0], v[h][1] - v[h - 1][1]); REP.strade++; REP.stradeMm += l; for (const p of v.slice(1)) metti(p); };
  // per cambiare lato senza correre lungo una colonna: un vertice qualche colonna indietro, sotto il raso ancora da fare
  const obliquo = (ord, i, dest) => { const u = P.at(-1); if (dentroTratto(u, dest) && Math.abs(dest[1] - u[1]) <= 3) return;
    { const verso = lato === 'S' ? 1 : -1, dy = dest[1] - u[1], n = Math.max(2, Math.ceil(Math.abs(dy) / 2.5)); for (const [A, B] of [[2.0, 1.2], [1.6, 0.8], [2.6, 1.6], [1.2, 0.5]]) { const v = []; for (let m = 1; m < n; m++) { const t = m / n; v.push([u[0] + (dest[0] - u[0]) * t + verso * (m % 2 ? A : B), u[1] + dy * t]); } const tutto = [u, ...v, dest]; let ok = true; for (let m = 1; m < tutto.length && ok; m++) ok = dentroTratto(tutto[m - 1], tutto[m]); if (ok) { for (const p of v) mettiCorti(p); REP.zigzagRami = (REP.zigzagRami ?? 0) + 1; return; } } } for (const passi of [4, 6, 8, 3, 2, 10, 14]) { const m = ord[Math.max(0, i - passi)], via = meta(m); if (dentroTratto(u, via) && dentroTratto(via, dest)) { mettiCorti(via); REP.obliqui = (REP.obliqui ?? 0) + 1; return; } } REP.obliquiNo = (REP.obliquiNo ?? 0) + 1; };
  // il raso dall'uscita verso l'entrata; fine = l'ultima colonna finisce in basso (true) o in alto (false)
  const raso = (ord, fine) => { for (let i = ord.length - 1; i >= 0; i--) { const n = ord[i], u = P.at(-1), giu = fine === undefined || i !== ord.length - 1 ? Math.abs(u[1] - n.a) <= Math.abs(u[1] - n.b) : (fine === (i % 2 === 0)), [s0, s1] = giu ? [n.a, n.b] : [n.b, n.a], v = giu ? 1 : -1, f = fase(n.k);
    const fori = []; for (let m = Math.ceil((n.a + PB - f) / PUNTO); m * PUNTO + f <= n.b - PB; m++) fori.push(m * PUNTO + f); if (!giu) fori.reverse();
    if (!fori.length && n.b - n.a > PUNTO + 1.3 - 2 * Number(process.env.ALLUNGA ?? 0.2)) { fori.push((n.a + n.b) / 2); REP.foriInMezzo = (REP.foriInMezzo ?? 0) + 1; } // come Stilista: nessun punto di colonna oltre punto + 1,3 mm
    const daColonna = Math.abs(Math.abs(n.x - P.at(-1)[0]) - PASSO) < 0.02;
    if (i === ord.length - 1 && !daColonna) { obliquo(ord, i, [n.x, s0]); } if (daColonna) while (fori.length && Math.abs(fori[0] - P.at(-1)[1]) < PB + 0.15) { fori.shift(); REP.foriSaltati = (REP.foriSaltati ?? 0) + 1; } const oltre = (P.at(-1)[1] - s0) * v > CAPO_OLTRE; if (daColonna && !oltre && (fori.length || Math.abs(s1 - P.at(-1)[1]) >= PB + 0.15)) REP.giriObliqui++; else { if (daColonna) metti([n.x, s0]); else mettiCorti([n.x, s0]); REP.giriAlCapo++; }
    for (const y of fori) metti([n.x, y]); metti([n.x, s1]); REP.colonne++; } };
  const fatte = new Set(), vicine = (n, s) => [...new Set([...n.pred, ...n.succ].map((m) => di.get(m)).filter((t) => t !== s))];
  const attacco = (t, n) => ([...n.pred, ...n.succ].includes(t.nodi[0]) ? t.nodi[0] : t.nodi.at(-1));
  const vaiA = (ord, i, nodo) => { const d = meta(nodo); if (!dentroTratto(P.at(-1), d)) obliquo(ord, i, d); };
  const cuci = (s, entra, padre, fine) => { fatte.add(s); const ord = entra === s.nodi[0] ? s.nodi : [...s.nodi].reverse(), e = ord[0], o = ord.at(-1), n1 = ord.length - 1;
    // prima le strisce attaccate all'entrata: si entra e si torna, prima di andare avanti
    for (const t of vicine(e, s)) if (t !== padre && !fatte.has(t)) { const en = attacco(t, e); vaiA(ord, 0, en); cuci(t, en, s, undefined); }
    strada(ord);
    const figli = vicine(o, s).filter((t) => !fatte.has(t)); REP.rami += Math.max(0, figli.length - 1);
    const giuPrimo = fine === undefined ? undefined : fine === (n1 % 2 === 0);
    figli.forEach((t, idx) => { if (fatte.has(t)) return; const en = attacco(t, o); vaiA(ord, n1, en); cuci(t, en, s, idx === figli.length - 1 && giuPrimo !== undefined ? !giuPrimo : undefined); });
    raso(ord, fine); };
  P.push([...q.in]);
  if (IMB > 0) { // l'imbastitura come Stilista: un giro del contorno a IMB mm dentro, punti da LIMB; niente dove la lingua è stretta, niente sul taglio
    const R = []; for (let h = 0; h < Q.length; h++) { const a = Q[h], b = Q[(h + 1) % Q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 0.3)); for (let w = 0; w < m; w++) R.push([a[0] + (b[0] - a[0]) * w / m, a[1] + (b[1] - a[1]) * w / m]); }
    const segQ = []; for (let h = 0; h < Q.length; h++) segQ.push([Q[h], Q[(h + 1) % Q.length]]);
    const dSeg = (p, [a, b]) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, u = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0; return Math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy); };
    const dBordo = (p) => { let b = 9; for (const s of segQ) { if (Math.abs(s[0][0] - p[0]) > 3 && Math.abs(s[1][0] - p[0]) > 3) continue; b = Math.min(b, dSeg(p, s)); } return b; };
    const largo = (p) => { for (const [a, b] of interseca(Q, p[0])) if (p[1] >= a && p[1] <= b) return b - a; return 0; };
    const taglio = lato === 'S' ? XL : XR, vicinoTaglio = (p) => (lato === 'S' ? p[0] > taglio - 0.6 : p[0] < taglio + 0.6);
    const O = R.map((p, h) => { const a = R[(h - 3 + R.length) % R.length], b = R[(h + 3) % R.length], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; let nx = -ty / l, ny = tx / l; let o = [p[0] + nx * IMB, p[1] + ny * IMB]; if (!inPol(Q, o[0], o[1])) o = [p[0] - nx * IMB, p[1] - ny * IMB]; const ok = inPol(Q, o[0], o[1]) && !vicinoTaglio(p) && !vicinoTaglio(o) && dBordo(o) >= IMB - 0.12 && largo(o) >= 2 * IMB + 1.0; return ok ? o : null; });
    // da dove si comincia: il punto del contorno più vicino all'ingresso, e il verso che si allontana dal taglio
    let h0 = 0, bd = 1e9; R.forEach((p, h) => { const d = Math.hypot(p[0] - q.in[0], p[1] - q.in[1]); if (d < bd) { bd = d; h0 = h; } });
    const avanti = (() => { let s = 0; for (let w = 1; w < 40; w++) s += Math.abs(R[(h0 + w) % R.length][0] - taglio) - Math.abs(R[(h0 - w + R.length) % R.length][0] - taglio); return s >= 0 ? 1 : -1; })();
    let acc = LIMB, prima = P.length, ultimoValido = null; const l0 = P.length;
    for (let w = 0; w < R.length; w++) { const h = (h0 + avanti * w + R.length * 4) % R.length, o = O[h]; if (!o) { ultimoValido = null; continue; }
      const u = P.at(-1), d = Math.hypot(o[0] - u[0], o[1] - u[1]); if (ultimoValido === null) { if (d > 0.05 && dentroTratto(u, o)) mettiCorti(o, LIMB); else if (d > 0.05) { REP.imbSalti = (REP.imbSalti ?? 0) + 1; mettiCorti(o, LIMB); } acc = 0; ultimoValido = o; continue; }
      acc += Math.hypot(o[0] - ultimoValido[0], o[1] - ultimoValido[1]); ultimoValido = o; if (acc >= LIMB) { metti(o); acc = 0; } }
    let l = 0; for (let h = l0; h < P.length; h++) l += Math.hypot(P[h][0] - P[h - 1][0], P[h][1] - P[h - 1][1]); REP.imbastituraMm += l; void prima; }
  const radici = strisce.filter((s) => s.nodi[0].ci === 0 && s.nodi[0].pred.length === 0), dista = (s, y) => Math.max(0, s.nodi[0].a - y, y - s.nodi[0].b);
  const prima = [...radici].sort((p, t) => dista(p, q.out[1]) - dista(t, q.out[1]))[0];
  // le isole che dalla radice non si raggiungono: le minuscole si tolgono come i becchi, le altre si cuciono prima, appena entrati
  { const visti = new Set([prima]), coda = [prima]; while (coda.length) { const s = coda.pop(); for (const n of [s.nodi[0], s.nodi.at(-1)]) for (const t2 of vicine(n, s)) if (!visti.has(t2)) { visti.add(t2); coda.push(t2); } }
    for (const s of strisce) { if (visti.has(s)) continue; const area = s.nodi.reduce((m, n) => m + (n.b - n.a) * PASSO, 0); if (area < 1) { fatte.add(s); REP.becchi++; REP.beccoMm2 += area; REP.isoleTolte = (REP.isoleTolte ?? 0) + 1; continue; } const n = s.nodi[0]; vaiA(s.nodi, 0, n); cuci(s, n, null); REP.isolePrima = (REP.isolePrima ?? 0) + 1; } }
  cuci(prima, prima.nodi[0], null, q.out[1] > (prima.nodi[0].a + prima.nodi[0].b) / 2);
  for (const s of strisce) if (!fatte.has(s)) { REP.isole = (REP.isole ?? 0) + 1; REP.isoleDove = (REP.isoleDove ?? '') + q.nome + ' x ' + s.nodi[0].x.toFixed(1) + ' | '; cuci(s, s.nodi[0], null); }
  REP.lingue++;
  return P;
}
const salti = (P) => { let n = 0; for (let h = 1; h < P.length; h++) { const dx = Math.abs(P[h][0] - P[h - 1][0]), dy = Math.abs(P[h][1] - P[h - 1][1]); if (Math.abs(dx - PASSO) < 0.03 && dy > 5) n++; } return n; };
const migliore = (q) => { const R0 = JSON.stringify(REP); const a = lingua(q, 1), sa = salti(a); if (!sa) return a; const RA = JSON.stringify(REP); Object.assign(REP, JSON.parse(R0)); const b = lingua(q, 2), sb = salti(b); if (sb < sa) { REP.dueLivelli = (REP.dueLivelli ?? 0) + 1; return b; } Object.assign(REP, JSON.parse(RA)); return a; };
const out = piano.map((q, i) => (q.tipo === 'lingua' ? { indice: i + 1, ago: 1, tipo: 'lingua', nome: q.nome, punti: migliore(q).map((p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]) } : { indice: i + 1, ago: 1, tipo: q.tipo, nome: q.nome, punti: q.punti.map((p) => [Math.round(p[0] * 1000), Math.round(p[1] * 1000), 0]) }));
writeFileSync(usc, JSON.stringify({ ok: true, oggetti: out }));
console.log(JSON.stringify({ ...REP, stradeMm: Math.round(REP.stradeMm), beccoMm2: +REP.beccoMm2.toFixed(1) }));
