// IL PUNTO CROCE A X VERE (Lorenzo, 2026-12-28): ogni X si chiude in una volta, e il filo si sposta solo per mezze gambe,
// passando dal centro, sotto le X ancora da chiudere. Metodo e misure in sapere/decisioni/punto-croce-x-vere.md. Dati
// costruiti qui. smoke.mjs lo chiama con il suo bundle (`rg`) e il suo `check`.
export function provePuntoCroceXVere(rg, check) {
  console.log('\nPunto croce — X vere: mezze gambe, una X alla volta, niente in vista');
  const X = (color = 0) => ({ stitch: 'cross', color });
  const disegno = (g, f) => { const m = new Map(); for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) { const v = f(r, c); if (v !== false && v !== undefined) m.set(r * g.cols + c, X(v === true ? 0 : v)); } return m; };
  const P = { ...rg.CS_DEFAULT_ROUTE, noVisible: true, shortJumps: true, realCross: true, repetitions: 5 };
  const vai = (g, cells, extra = {}) => rg.csRouteAll(g, cells, { ...P, ...extra });

  /**
   * Il percorso letto da fuori, solo dai mm: ogni tratto cade su una gamba o mezza gamba di una X del disegno? Quante volte è
   * passato su ogni metà, e quando si è chiusa ogni X. `sotto` = X con tutte e due le metà della gamba sotto.
   */
  const leggi = (g, cells, routes, topLeg = 'down') => {
    const p = g.cellH * (1 - (g.overlapPct ?? 0) / 100), o = { salti: 0, fuori: 0, tardi: 0, staccati: 0 }, st = new Map();
    for (const cr of routes) {
      let u = null;
      for (const s of cr.segs) {
        if (u !== null && s.from !== u) o.staccati++;
        u = s.to;
        if (s.kind === 'jump') { o.salti++; continue; }
        const [a, b] = rg.csSegmentPoints(g, s.from, s.to), n = Math.abs(b.x - a.x) > 0.75 * g.cellW ? 2 : 1;
        for (let q = 0; q < n; q++) {
          const mx = a.x + ((b.x - a.x) * (q + 0.5)) / n, my = a.y + ((b.y - a.y) * (q + 0.5)) / n, c = Math.floor(mx / g.cellW);
          const dx = Math.abs(b.x - a.x) / n, dy = Math.abs(b.y - a.y) / n;
          // la riga la dice l'altezza dei capi: a un quarto o a tre quarti della cella
          const r = [Math.floor(my / p), Math.floor(my / p) - 1].find((r) => [0.25, 0.75].some((h) => Math.abs(my - r * p - h * g.cellH) < 1e-3)) ?? -1;
          if (Math.abs(dx - g.cellW / 2) > 1e-3 || Math.abs(dy - g.cellH / 2) > 1e-3 || !cells.has(r * g.cols + c)) { o.fuori++; continue; }
          const k = r * g.cols + c, giu = (b.x - a.x) * (b.y - a.y) > 0 ? 'down' : 'up', lato = mx > (c + 0.5) * g.cellW ? 1 : 0;
          if (cells.get(k).color !== cr.color) continue;
          if (!st.has(k)) st.set(k, { sopra: [0, 0], sotto: [0, 0], chiusa: false });
          const w = st.get(k);
          if (giu === topLeg) { w.sopra[lato]++; if (n === 2) w.chiusa = true; } else { w.sotto[lato]++; if (w.chiusa) o.tardi++; }
        }
      }
    }
    return { ...o, intere: [...st.values()].filter((w) => w.chiusa && w.sotto[0] && w.sotto[1]).length, st };
  };
  const breve = (l) => [l.intere, l.salti, l.fuori, l.tardi, l.staccati];

  const g = { cols: 24, rows: 18, cellW: 3, cellH: 3 };
  const forme = {
    'blocco pieno': () => true,
    cerchio: (r, c) => Math.hypot(r - 9, c - 12) < 7,
    'anello (il giro si chiude su sé stesso)': (r, c) => { const d = Math.hypot(r - 9, c - 12); return d < 8.5 && d > 4; },
    'due spalle e il corpo': (r, c) => r > 8 || c < 8 || c > 15,
    'pettine': (r, c) => r === 17 || c % 3 === 0,
  };
  for (const [nome, f] of Object.entries(forme)) for (const topLeg of ['down', 'up']) {
    const d = disegno(g, (r, c) => f(r, c)), l = leggi(g, d, vai(g, d, { topLeg }).colors, topLeg);
    check(`${nome}, gamba sopra «${topLeg === 'down' ? '\\' : '/'}»: tutte le X intere, 0 salti, ogni tratto su una gamba o mezza gamba, niente sotto una X già chiusa`, breve(l), [d.size, 0, 0, 0, 0]);
  }
  const pieno = disegno(g, () => true), lp = leggi(g, pieno, vai(g, pieno).colors);
  const conta = (l, sopra, sotto) => [...l.st.values()].filter((w) => w.sopra.join() === sopra && w.sotto.join() === sotto).length;
  check('5 passate, come il programma di Lorenzo: più di 9 X su 10 hanno 6 passate su tutta la gamba sopra e 2 su tutta quella sotto', conta(lp, '6,6', '2,2') > 0.9 * pieno.size, true);
  check('2 passate: quasi tutte le X ne hanno 2 e 2', conta(leggi(g, pieno, vai(g, pieno, { repetitions: 2 }).colors), '2,2', '2,2') > 0.9 * pieno.size, true);
  // le X si chiudono in fila: mentre si cuce, quelle cominciate e non finite stanno nella riga in lavoro, non in giro per il pezzo
  const prima = vai(g, pieno).colors[0].segs, meta = leggi(g, pieno, [{ color: 0, segs: prima.slice(0, Math.floor(prima.length / 2)) }]);
  const righe = new Set([...meta.st].filter(([, w]) => !w.chiusa).map(([k]) => Math.floor(k / g.cols)));
  check('a metà lavoro le X aperte stanno in una riga sola o due, e quelle chiuse sono circa metà', [righe.size <= 2, Math.abs(meta.intere / pieno.size - 0.5) < 0.1], [true, true]);

  // decide il disegno (Lorenzo, 2026-12-28): «se è tutto pieno giusto che sia pieno, se ci sono i buchi giusto rimangano i
  // buchi». Anche col filo in vista permesso: un buco si aggira sotto le X, non si attraversa
  const buchi = { 'un buco solo': (r, c) => !(r === 9 && c === 12), 'un buco ogni 3 celle': (r, c) => !(r % 3 === 1 && c % 3 === 1), 'buchi di 3 × 3': (r, c) => !(r % 6 > 2 && c % 6 > 2) };
  check('i buchi del disegno restano vuoti e le X attorno intere: nessun tratto e nessun salto ci passa', Object.values(buchi).flatMap((f) => { const d = disegno(g, f); return [true, false].map((noVisible) => { const l = leggi(g, d, vai(g, d, { noVisible }).colors); return [l.intere === d.size, l.fuori, l.salti]; }); }), Array(6).fill([true, 0, 0]));

  // X che si toccano solo di spigolo: si passa dal centro, senza salti
  const scacchi = disegno(g, (r, c) => (r + c) % 2 === 0), ls = leggi(g, scacchi, vai(g, scacchi).colors);
  check('scacchiera di X: tutte intere e nessun salto (il motore di prima saltava fra una gamba e l\'altra)', [ls.intere, ls.salti, ls.fuori, vai(g, scacchi, { realCross: false }).metrics.jumps > 300], [scacchi.size, 0, 0, true]);
  const sorm = { ...g, overlapPct: 30 };
  check('col sormonto del 30% le mezze gambe restano sulla loro riga', breve(leggi(sorm, pieno, vai(sorm, pieno).colors)), [pieno.size, 0, 0, 0, 0]);

  // più fili: sotto un filo che viene dopo si passa nascosti, sopra uno già cucito mai
  const due = disegno(g, (r, c) => (c < 6 || c > 17 ? 0 : 1)), rd = vai(g, due);
  check('due pezzi dello stesso filo con un altro filo in mezzo, cucito dopo: si passa sotto, 0 salti e 0 mm in vista', [...breve(leggi(g, due, rd.colors)).slice(0, 2), rd.metrics.visibleMm], [due.size, 0, 0]);
  const dopo = disegno(g, (r, c) => (c < 6 || c > 17 ? 1 : 0)), rs = vai(g, dopo);
  check('...se quello in mezzo è già cucito, un salto e niente in vista', [rs.metrics.jumps, rs.metrics.visibleMm], [1, 0]);
  const corse = (segs) => { const o = []; for (let i = 0; i < segs.length; i++) if (segs[i].kind !== 'stitch') { let j = i; while (segs[j + 1] && segs[j + 1].kind !== 'stitch') j++; o.push([segs[i].from, segs[j].to, j - i + 1]); i = j; } return o; };
  const tutte = corse(rd.colors[0].segs), lunga = tutte.reduce((a, b) => (b[2] > a[2] ? b : a));
  const tagliato = vai(g, due, { cuts: [[lunga[0], lunga[1]]] }).colors;
  check('un salto a mano sul passaggio fra i due pezzi lo toglie, col taglio, e le X restano intere', [lunga[2] > 6, tagliato[0].segs.filter((s) => s.trim).length, leggi(g, due, tagliato).intere], [true, 1, due.size]);
  // la mezza gamba sotto è un punto, non un passaggio: tagliare tutto quello che si può tagliare non toglie niente alle X
  check('...anche tagliando ogni passaggio del filo', leggi(g, due, vai(g, due, { cuts: tutte.map(([a, b]) => [a, b]) }).colors).intere, due.size);

  // la base a croci, le strisce, i blocchi, il modulo ripetuto
  const base = { color: 0, stitch: 'cross' }, sopra = disegno(g, (r, c) => (Math.hypot(r - 9, c - 12) < 5 ? 1 : false));
  const rb = vai(g, sopra, { base });
  check('base a croci: un filo solo su tutto il pezzo, tutte X intere, poi il disegno sopra', [rb.colors.map((c) => c.color), breve(leggi(g, pieno, [rb.colors[0]])), leggi(g, sopra, [rb.colors[1]]).intere], [[0, 1], [pieno.size, 0, 0, 0, 0], sopra.size]);
  for (const [nome, extra] of [['a strisce di 6 righe', { strips: { rows: 6 } }], ['a blocchi', { areas: [{ x: 0, y: 0, w: 36, h: 54 }] }]])
    check(`${nome}: ogni X è intera`, leggi(g, due, vai(g, due, extra).colors).intere, due.size);
  const marks = Array.from({ length: 48 }, (_, i) => { const r = Math.floor(i / 8), c = i % 8; return Math.abs(r - 2.5) + Math.abs(c - 3.5) < 3.5 ? X(0) : null; }), mp = { cols: 8, rows: 6, marks };
  const ripetuto = disegno(g, (r, c) => (marks[(r % 6) * 8 + (c % 8)] ? 0 : false));
  check('modulo ripetuto: ogni X di ogni copia è intera', leggi(g, ripetuto, vai(g, ripetuto, { modulePath: { ...mp, entryRow: rg.csEntryRows(mp) } }).colors).intere, ripetuto.size);
  const relief = new Uint8Array(g.rows * g.cols); for (let r = 0; r < 18; r++) for (let c = 0; c < 8; c++) relief[r * 24 + c] = 1;
  const lr = leggi(g, pieno, vai(g, pieno, { relief }).colors);
  check('area di scarico: lì una passata intera sola, fuori 5; le X restano intere', [lr.intere, [...lr.st].filter(([k]) => k % 24 < 7).every(([, w]) => w.sopra.every((n) => n <= 3)), [...lr.st].filter(([k]) => k % 24 > 8).every(([, w]) => w.sopra.every((n) => n >= 5))], [pieno.size, true, true]);

  // il tool lo usa: il DST del motore
  const strati = rg.csStratiCross({ grid: g, cells: pieno, threads: [{ hex: '#aa3333', passes: 5 }], route: { ...rg.CS_DEFAULT_ROUTE, noVisible: true }, stitch: rg.CS_DEFAULT_STITCH, area: null, cuts: [], forced: [], module: null, shape: null });
  const corti = strati[0].polylines[0].slice(1).filter((q, i) => { const a = strati[0].polylines[0][i]; return Math.abs(q.x - a.x) < 1e-6 || Math.abs(q.y - a.y) < 1e-6; });
  check('nel ricamo esportato: un filo solo, nessun punto orizzontale o verticale', [strati[0].polylines.length, corti.length], [1, 0]);
  // V e croci nello stesso filo: resta il motore di sempre
  const misto = new Map(pieno); misto.set(0, { stitch: 'v', color: 0 });
  check('un filo con V e croci insieme si cuce come prima', JSON.stringify(vai(g, misto)) === JSON.stringify(vai(g, misto, { realCross: false })), true);
}
