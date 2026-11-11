// Il controllo che viene prima dei numeri: il disegno è ancora quello? Contro il contorno vero, non contro il taglio delle aree.
// Punti fuori dal contorno: campioni ogni 0,2 mm, per tipo di pezzo. Disegno scoperto: griglia da 0,25 mm dentro il contorno, coperta se c'è filo entro 0,5 mm.
/** Il filo dentro i vuoti dell'originale: niente di cucito deve passarci. */
export function nelVuoto(fori, oggetti) { const dentro = (pol, x, y) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }; const per = fori.map(() => ({ mm: 0, punti: 0 })); for (const o of oggetti) for (let i = 1; i < o.punti.length; i++) { const a = o.punti[i - 1], b = o.punti[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000; if (l >= 12) continue; const n = Math.max(1, Math.ceil(l / 0.2)); for (let q = 0; q < n; q++) { const x = (a[0] + (b[0] - a[0]) * (q + 0.5) / n) / 1000, y = (a[1] + (b[1] - a[1]) * (q + 0.5) / n) / 1000; fori.forEach((f, k) => { if (x >= f.box[0] && x <= f.box[1] && y >= f.box[2] && y <= f.box[3] && dentro(f.punti, x, y)) per[k].mm += l / n; }); } } return per; }
export function controllo(ring, oggetti, spostamentoMm = 12) {
  const secchi = new Map();
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const lo = Math.floor(Math.min(ring[i][1], ring[j][1])), hi = Math.floor(Math.max(ring[i][1], ring[j][1])); for (let k = lo; k <= hi; k++) { let e = secchi.get(k); if (!e) secchi.set(k, (e = [])); e.push([ring[i], ring[j]]); } }
  const dentro = (x, y) => { let c = false; const e = secchi.get(Math.floor(y)); if (!e) return false; for (const [[xi, yi], [xj, yj]] of e) if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; return c; };
  const distBordo = (x, y) => { let m = Infinity; for (let k = Math.floor(y) - 2; k <= Math.floor(y) + 2; k++) for (const [a, b] of secchi.get(k) ?? []) { const vx = b[0] - a[0], vy = b[1] - a[1], q = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / q)); m = Math.min(m, Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t)); } return m; };
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, P = 0.25;
  const W = Math.ceil((Math.max(...xs) - x0 + 1) / P), H = Math.ceil((Math.max(...ys) - y0 + 1) / P), cop = new Uint8Array(W * H);
  const R = 2, timbro = []; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (a * a + b * b <= R * R) timbro.push([a, b]);
  const fuori = {};
  for (const o of oggetti) { const t = o.tipo ?? 'tutto'; fuori[t] = fuori[t] ?? { mm: 0, oltre05: 0, max: 0 };
    for (let i = 1; i < o.punti.length; i++) { const a = o.punti[i - 1], b = o.punti[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000; if (l >= spostamentoMm) continue; const n = Math.max(1, Math.ceil(l / 0.2));
      for (let q = 0; q <= n; q++) { const x = (a[0] + (b[0] - a[0]) * q / n) / 1000, y = (a[1] + (b[1] - a[1]) * q / n) / 1000, cx = Math.floor((x - x0) / P), cy = Math.floor((y - y0) / P);
        for (const [u, v] of timbro) { const X = cx + u, Y = cy + v; if (X >= 0 && Y >= 0 && X < W && Y < H) cop[Y * W + X] = 1; }
        if (q < n && !dentro(x, y)) { const d = distBordo(x, y); fuori[t].mm += l / n; fuori[t].max = Math.max(fuori[t].max, d); if (d > 0.5) fuori[t].oltre05 += l / n; } } } }
  let area = 0, scoperta = 0; const macchie = [];
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const x = x0 + (X + 0.5) * P, y = y0 + (Y + 0.5) * P; if (!dentro(x, y)) continue; area += P * P; if (!cop[Y * W + X]) { scoperta += P * P; macchie.push([x, y]); } }
  const zone = {}; for (const [x, y] of macchie) { const k = (x < 209 ? 'lingue sx' : x > 220 ? 'lingue dx' : 'corpo'); zone[k] = (zone[k] ?? 0) + P * P; }
  return { areaMm2: area, scopertaMm2: scoperta, zone, fuori };
}
export const scrivi = (nome, c) => { console.log(`${nome}: area ${c.areaMm2.toFixed(0)} mm2, scoperta ${c.scopertaMm2.toFixed(1)} mm2 ${JSON.stringify(Object.fromEntries(Object.entries(c.zone).map(([k, v]) => [k, +v.toFixed(1)])))}`); for (const [t, f] of Object.entries(c.fuori)) console.log(`   fuori dal contorno, ${t}: ${f.mm.toFixed(0)} mm, oltre 0,5 mm ${f.oltre05.toFixed(0)} mm, al massimo ${f.max.toFixed(2)} mm`); };
