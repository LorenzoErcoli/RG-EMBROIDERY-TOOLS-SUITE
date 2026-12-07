// LA BASE RIGA PER RIGA del Punto croce (Lorenzo, 2026-11-30, sul DST del dietro: «la base ha intere linee di passaggi
// aggiuntivi sulle V. Sulla base questo non può mai accadere: il numero di volte in cui la V si ripete deve essere
// quella indicata, mai una di più… se proprio deve fare un passaggio lo fa in orizzontale al centro delle V»). Un blocco
// di prove che smoke.mjs chiama con il suo bundle (`rg`) e il suo `check`.
export function proveBase(rg, check) {
  console.log('\nPunto croce — la base riga per riga, mai una V in più');
  const g = { cols: 10, rows: 6, cellW: 2.5, cellH: 3, overlapPct: 30 };
  const W = 2 * g.cols + 1;
  // una forma che cambia larghezza: una riga più larga a sinistra, una che arriva al bordo destro, due al bordo
  // sinistro (dove prima la base ripassava tutta la riga), l'ultima più stretta
  const rows = [[3, 8], [2, 8], [2, 9], [0, 9], [0, 9], [4, 7]];
  const mask = new Uint8Array(g.rows * g.cols);
  rows.forEach(([a, b], r) => { for (let c = a; c <= b; c++) mask[r * g.cols + c] = 1; });
  const cells = new Map([[3 * g.cols + 5, { stitch: 'v', color: 1 }], [4 * g.cols + 5, { stitch: 'v', color: 1 }]]);
  const legsOf = (r, c) => [[r * W + 2 * c, (r + 1) * W + 2 * c + 1], [(r + 1) * W + 2 * c + 1, r * W + 2 * c + 2]];
  const key = (a, b) => (a < b ? a + ':' + b : b + ':' + a);
  const conta = (passes) => {
    const res = rg.csRouteAll(g, cells, { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, noVisible: true, strips: { rows: 3 }, mask, passesByColor: { 0: passes, 1: 1 } });
    const n = new Map();
    let ripassi = 0;
    for (const cr of res.colors) if (cr.color === 0) for (const sg of cr.segs) {
      if (sg.kind === 'retrace') ripassi++;
      if (sg.kind === 'stitch' || sg.kind === 'retrace') n.set(key(sg.from, sg.to), (n.get(key(sg.from, sg.to)) ?? 0) + 1);
    }
    const attese = new Set();
    rows.forEach(([a, b], r) => { for (let c = a; c <= b; c++) for (const [p, q] of legsOf(r, c)) attese.add(key(p, q)); });
    const giuste = [...attese].every((k) => n.get(k) === passes);
    const fuori = [...n.keys()].filter((k) => !attese.has(k)).length;
    return [giuste, fuori, ripassi];
  };
  check('base, 1 passata: ogni V della forma cucita una volta sola, nessuna gamba fuori, nessun ripasso', conta(1), [true, 0, 0]);
  check('base, 3 passate: ogni V cucita proprio 3 volte (avanti, indietro, avanti), mai una di più', conta(3), [true, 0, 0]);
  check('base, 2 passate: ogni V cucita 2 volte', conta(2), [true, 0, 0]);

  // OGNI GAMBA HA IL SUO PUNTO (Lorenzo, 2026-11-30: «in alcune parti mancano parti delle V come se non sono state
  // riportate su Stilista, ma sul tool ci sono»): togliendo le passate in più una gamba poteva restare solo «ripasso», e
  // le tracce da cucire la toglievano. Su disegni a caso, liberi e a modulo, ogni gamba di ogni V ha un «stitch».
  {
    let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const senza = { libero: 0, modulo: 0 };
    for (let t = 0; t < 40; t++) {
      const Cm = 6 + Math.floor(rn() * 6), Rm = 5 + Math.floor(rn() * 6);
      const mk = [];
      for (let i = 0; i < Cm * Rm; i++) { const x = rn(); mk.push(x < 0.3 ? { stitch: 'v', color: 1 } : x < 0.5 ? { stitch: 'v', color: 2 } : x < 0.6 ? { stitch: 'v', color: 3 } : null); }
      const gr = { cols: Cm * 3, rows: Rm, cellW: 2.5, cellH: 3, overlapPct: 30 };
      const Wg = 2 * gr.cols + 1;
      const cl = new Map();
      for (let r = 0; r < gr.rows; r++) for (let c = 0; c < gr.cols; c++) { const m = mk[r * Cm + (c % Cm)]; if (m) cl.set(r * gr.cols + c, m); }
      for (const mod of [false, true]) {
        const res = rg.csRouteAll(gr, cl, { ...rg.CS_DEFAULT_ROUTE, noVisible: true, shortJumps: true, jumpMm: 30, ...(mod ? { modulePath: { cols: Cm, rows: Rm, marks: mk, entryRow: {} } } : {}) });
        const st = new Set();
        for (const cr of res.colors) for (const sg of cr.segs) if (sg.kind === 'stitch') st.add(cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to));
        for (const [k, m] of cl) {
          const r = Math.floor(k / gr.cols), c = k % gr.cols;
          for (const [a, b] of [[r * Wg + 2 * c, (r + 1) * Wg + 2 * c + 1], [(r + 1) * Wg + 2 * c + 1, r * Wg + 2 * c + 2]]) if (!st.has(m.color + ':' + Math.min(a, b) + ':' + Math.max(a, b))) senza[mod ? 'modulo' : 'libero']++;
        }
      }
    }
    check('ogni gamba di ogni V ha il suo punto (40 disegni a caso, liberi e a modulo): mai solo ripassi', senza, { libero: 0, modulo: 0 });
  }

  // PRIMA LE DUE PARTI DI SOPRA, POI IL CORPO (Lorenzo, 2026-12-07: «prima facesse le due parti sopra e poi il blocco del
  // corpo centrale, ma sempre tutto dall'alto al basso»). Una forma con due parti in cima (la destra comincia più in
  // alto), che scendono ognuna con un pezzetto di lato che le raggiunge (le spalle) e si uniscono nel corpo. Ricamo
  // libero, senza strisce: prima la base la cuciva il motore, e una parte veniva dopo il corpo, dal basso in alto.
  {
    const gf = { cols: 14, rows: 10, cellW: 2.5, cellH: 3, overlapPct: 30 };
    const Wf = 2 * gf.cols + 1;
    const rf = [[[8, 11]], [[8, 11]], [[2, 5], [8, 11]], [[2, 5], [8, 11]], [[2, 5], [8, 11]], [[0, 0], [2, 5], [8, 11], [13, 13]],
      [[0, 5], [8, 13]], [[0, 5], [8, 13]], [[0, 13]], [[0, 13]]];
    const mf = new Uint8Array(gf.rows * gf.cols);
    rf.forEach((runs, r) => { for (const [a, b] of runs) for (let c = a; c <= b; c++) mf[r * gf.cols + c] = 1; });
    const cf = new Map([[8 * gf.cols + 6, { stitch: 'v', color: 1 }]]);
    const ordine = (passes) => {
      const res = rg.csRouteAll(gf, cf, { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, baseWhole: false, noVisible: true, mask: mf, passesByColor: { 0: passes, 1: 1 } });
      const seq = [], n = new Map();
      for (const cr of res.colors) if (cr.color === 0) for (const sg of cr.segs) {
        if (sg.kind === 'stitch' || sg.kind === 'retrace') n.set(key(sg.from, sg.to), (n.get(key(sg.from, sg.to)) ?? 0) + 1);
        if (sg.kind !== 'stitch') continue;
        const r = Math.min(Math.floor(sg.from / Wf), Math.floor(sg.to / Wf)), c = Math.floor(Math.min(sg.from % Wf, sg.to % Wf) / 2);
        const parte = r >= 8 ? 'corpo' : c >= 7 ? 'destra' : 'sinistra';
        const last = seq[seq.length - 1];
        if (!last || last.parte !== parte) seq.push({ parte, righe: [r] }); else if (last.righe[last.righe.length - 1] !== r) last.righe.push(r);
      }
      const legsF = (r, c) => [[r * Wf + 2 * c, (r + 1) * Wf + 2 * c + 1], [(r + 1) * Wf + 2 * c + 1, r * Wf + 2 * c + 2]];
      const giuste = [...mf.keys()].filter((i) => mf[i]).every((i) => legsF(Math.floor(i / gf.cols), i % gf.cols).every(([p, q]) => n.get(key(p, q)) === passes))
        && [...n.keys()].every((k) => { const [a, b] = k.split(':').map(Number); const r = Math.min(Math.floor(a / Wf), Math.floor(b / Wf)); return mf[r * gf.cols + Math.floor(Math.min(a % Wf, b % Wf) / 2)] === 1; });
      return [seq.map((s) => s.parte).join(' '), seq.every((s) => s.righe.every((r, k) => k === 0 || r > s.righe[k - 1])), giuste];
    };
    check('base su due parti in cima: tutta la destra (fino alla spalla), tutta la sinistra, poi il corpo, ognuna dall\'alto in basso, ogni V una volta', ordine(1), ['destra sinistra corpo', true, true]);
    check('…e con 2 passate lo stesso ordine, ogni V due volte', ordine(2), ['destra sinistra corpo', true, true]);
  }
}
