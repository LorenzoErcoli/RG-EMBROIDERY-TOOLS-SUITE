// I RITOCCHI FUORI DAL MODULO del Punto croce (Lorenzo, 2026-11-27: «fuori dal modulo… delle modifiche precise per
// ottimizzare magari alcuni punti, ma che non vadano a influire sul modulo stesso… se poi premo ripristina mi
// ripristina all'originale»). Nel motore: una copia ritoccata si rifà da sola, le altre restano il modulo ripetuto (prima
// una V ritoccata faceva lasciare a tutto il ricamo il percorso del modulo). Un blocco di prove che smoke.mjs chiama con
// il suo bundle (`rg`) e il suo `check`.
export function proveRitocchi(rg, check) {
  console.log('\nPunto croce — i ritocchi fuori dal modulo');
  const C = 6, R = 4;
  const V = (color) => ({ stitch: 'v', color });
  // il modulo: base (filo 0) ovunque, una diagonale del filo 1, due V del filo 2
  const marks = Array.from({ length: C * R }, () => V(0));
  for (const [r, c] of [[0, 1], [1, 2], [2, 3], [3, 4]]) marks[r * C + c] = V(1);
  for (const [r, c] of [[1, 4], [2, 1]]) marks[r * C + c] = V(2);
  const mod = { cols: C, rows: R, marks, guide: null, drawn: true };
  const g = { cols: 4 * C, rows: 2 * R, cellW: 2.5, cellH: 3, overlapPct: 30 };
  const W = 2 * g.cols + 1;
  const tiled = rg.csTileModule(g, mod);
  const par = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, noVisible: true, modulePath: rg.csModulePathOf(mod) };
  // il ritocco: nella terza copia della prima striscia una V del filo 1 in più e una in meno
  const rit = new Map([...tiled].map(([k, m]) => [k, { ...m }]));
  const k0 = 2 * C;
  rit.set(0 * g.cols + k0 + 3, V(1)); // accanto alla diagonale
  rit.set(2 * g.cols + k0 + 3, V(0)); // tolta: torna la base
  const res0 = rg.csRouteAll(g, tiled, par), res1 = rg.csRouteAll(g, rit, par);
  const cellOf = (sg) => { const i1 = Math.floor(sg.from / W), i2 = Math.floor(sg.to / W); return Math.min(i1, i2) * g.cols + Math.floor(Math.min(sg.from % W, sg.to % W) / 2); };
  const sewn = (res, color) => [...new Set(res.colors.filter((cr) => cr.color === color).flatMap((cr) => cr.segs.filter((sg) => sg.kind === 'stitch').map(cellOf)))].sort((a, b) => a - b);
  const want = (cells, color) => [...cells].filter(([, m]) => m.color === color).map(([k]) => k).sort((a, b) => a - b);
  check('ritocco su una copia: si cuciono proprio le V ritoccate (quella in più sì, quella tolta no), filo per filo',
    [1, 2].map((c) => JSON.stringify(sewn(res1, c)) === JSON.stringify(want(rit, c))), [true, true]);
  // le copie non ritoccate: gli stessi tratti di prima (il percorso del modulo)
  const inClean = (v) => { const i = Math.floor(v / W), j = v % W; return !(i <= R && j >= 2 * k0 && j <= 2 * (k0 + C)); };
  const tratti = (res, color) => res.colors.filter((cr) => cr.color === color).flatMap((cr) => cr.segs.filter((sg) => sg.kind !== 'jump' && inClean(sg.from) && inClean(sg.to)).map((sg) => sg.kind + ':' + sg.from + '>' + sg.to)).sort();
  check('ritocco su una copia: le altre copie restano il modulo ripetuto (stessi tratti di prima)',
    [1, 2].map((c) => JSON.stringify(tratti(res1, c)) === JSON.stringify(tratti(res0, c))), [true, true]);
  // un filo che il modulo non ha, solo nella copia ritoccata: si cuce lo stesso
  const nuovo = new Map([...rit].map(([k, m]) => [k, { ...m }]));
  nuovo.set(1 * g.cols + k0 + 0, V(3));
  check('ritocco con un filo che il modulo non ha: si cuce (solo lì)', JSON.stringify(sewn(rg.csRouteAll(g, nuovo, par), 3)), JSON.stringify([1 * g.cols + k0]));
  // pochi ritocchi: il ricamo resta il modulo; tutto ridisegnato: non lo è più
  const tutto = new Map([...tiled].map(([k, m]) => [k, m.color === 0 && k % 3 === 0 ? V(2) : m]));
  check('i passaggi del modulo valgono con pochi ritocchi, non con un ricamo ridisegnato',
    [rg.csDesignIsModule({ grid: g, cells: rit, module: mod }), rg.csDesignIsModule({ grid: g, cells: tutto, module: mod })], [true, false]);
  check('le celle ritoccate: quelle due, con la V che c\'è',
    rg.csTileDiff(g, rit, mod).map((e) => [e.r, e.c, e.mark.color]), [[0, k0 + 3, 1], [2, k0 + 3, 0]]);
}
