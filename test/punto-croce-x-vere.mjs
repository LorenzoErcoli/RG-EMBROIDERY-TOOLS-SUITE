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
          if (!st.has(k)) st.set(k, { sopra: [0, 0], sotto: [0, 0], interi: [0, 0], mezze: 0, dopo: 0, mai: true, chiusa: false });
          const w = st.get(k);
          if (n === 1) w.mezze++; else if (q) w.interi[giu === topLeg ? 0 : 1]++;
          // si chiude con una gamba sopra intera sopra tutte e due le metà di quella sotto; una sotto dopo l'ultima è «tardi»
          if (giu === topLeg) { w.sopra[lato]++; if (n === 2 && s.kind === 'stitch') { w.mai = false; w.dopo = 0; w.chiusa ||= w.sotto[0] > 0 && w.sotto[1] > 0; } } else { w.sotto[lato]++; w.dopo++; }
        }
      }
    }
    for (const w of st.values()) if (!w.mai) o.tardi += w.dopo;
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
  // LE PASSATE (Lorenzo, 2026-12-29: «se io chiedo 2 passate è due sopra e due sotto, se chiedo 3 tre sopra e tre sotto»).
  // E «limitare le mezze gambe solo dove necessario»: due per X, per cambiare gamba al centro, più due dove le gambe intere
  // non arrivano (al massimo una volta per cambio di riga).
  for (const n of [2, 3, 4, 5, 6]) {
    const l = leggi(g, pieno, vai(g, pieno, { repetitions: n }).colors), st = [...l.st.values()];
    check(`${n} passate: ogni X ha ${n} gambe intere sopra e ${n} sotto, e le mezze gambe sono solo quelle che servono`,
      [st.filter((w) => w.interi.join() !== `${n},${n}`).length, st.every((w) => w.mezze >= 2), st.reduce((t, w) => t + w.mezze, 0) <= 2 * 432 + 2 * 17], [0, true, true]);
  }
  const l1 = [...leggi(g, pieno, vai(g, pieno, { repetitions: 1 }).colors).st.values()];
  check('1 passata: una sotto e una sopra; dove il filo è passato prima sulla gamba sopra ce n\'è una in più', [l1.every((w) => w.interi[1] === 1 && w.interi[0] >= 1 && w.interi[0] <= 2)], [true]);
  // L'ORDINE (Lorenzo, 2026-12-29, sul suo programma): righe intere, una dopo l'altra, tutte nello stesso verso, e una X
  // chiusa non si tocca più. Letto dai mm: dove si cuce l'ultima gamba sopra intera di ogni X.
  const ordine = (gr, d, topLeg = 'down') => {
    const giri = new Map(), ultima = new Map(); let riprese = 0;
    vai(gr, d, { topLeg }).colors[0].segs.forEach((s, i) => {
      const [a, b] = rg.csSegmentPoints(gr, s.from, s.to), k = Math.floor((a.y + b.y) / 2 / gr.cellH) * gr.cols + Math.floor((a.x + b.x) / 2 / gr.cellW);
      giri.set(k, i);
      if (Math.abs(b.x - a.x) > 0.75 * gr.cellW && ((b.x - a.x) * (b.y - a.y) > 0) === (topLeg === 'down')) ultima.set(k, i);
    });
    for (const [k, i] of giri) if (ultima.get(k) !== i) riprese++;
    const chiuse = new Map([...ultima].sort((a, b) => a[1] - b[1]));
    const righe = [], versi = new Set(); let u = null;
    for (const k of chiuse.keys()) { const r = Math.floor(k / gr.cols); if (u !== null && Math.floor(u / gr.cols) === r) versi.add(k - u); else righe.push(r); u = k; }
    return { spezzate: righe.length - new Set(righe).size, versi: versi.size, passo: [...versi].every((v) => Math.abs(v) === 1), riprese };
  };
  const inFila = { spezzate: 0, versi: 1, passo: true, riprese: 0 };
  const scala = (r, c) => c >= Math.floor(r / 2) && c < 12 + Math.floor(r / 2), rombo = (r, c) => Math.abs(r - 9) + Math.abs(c - 12) < 8;
  for (const [nome, f] of Object.entries({ 'blocco pieno': () => true, 'scala': scala, 'scala al contrario': (r, c) => scala(r, 23 - c), rombo }))
    check(`${nome}: righe intere, una dopo l'altra, tutte nello stesso verso, e una X chiusa non si tocca più`, ['down', 'up'].map((t) => ordine(g, disegno(g, f), t)), [inFila, inFila]);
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
  check('area di scarico: lì una passata sola (due dove si è passati prima), fuori 5 e 5; le X restano intere', [lr.intere, [...lr.st].filter(([k]) => k % 24 < 7).every(([, w]) => w.interi.every((n) => n <= 2)), [...lr.st].filter(([k]) => k % 24 > 8).every(([, w]) => w.interi.every((n) => n === 5))], [pieno.size, true, true]);

  // il tool lo usa: il DST del motore
  const strati = rg.csStratiCross({ grid: g, cells: pieno, threads: [{ hex: '#aa3333', passes: 5 }], route: { ...rg.CS_DEFAULT_ROUTE, noVisible: true }, stitch: rg.CS_DEFAULT_STITCH, area: null, cuts: [], forced: [], module: null, shape: null });
  const corti = strati[0].polylines[0].slice(1).filter((q, i) => { const a = strati[0].polylines[0][i]; return Math.abs(q.x - a.x) < 1e-6 || Math.abs(q.y - a.y) < 1e-6; });
  check('nel ricamo esportato: un filo solo, nessun punto orizzontale o verticale', [strati[0].polylines.length, corti.length], [1, 0]);
  // V E CROCI NELLO STESSO FILO (Lorenzo, 2026-12-29): prima bastava una V e tutto il filo tornava al motore di prima
  const caso = (seme, quota, colore = () => 0) => { let x = seme; return disegno2(g, (r, c) => { x = (x * 1103515245 + 12345) & 0x7fffffff; return [x / 0x7fffffff < quota ? 'v' : 'cross', colore(r, c)]; }); };
  function disegno2(gr, f) { const m = new Map(); for (let r = 0; r < gr.rows; r++) for (let c = 0; c < gr.cols; c++) { const v = f(r, c); if (v) m.set(r * gr.cols + c, { stitch: v[0], color: v[1] ?? 0 }); } return m; }
  /** Quante X sono intere, quante sotto-gambe cucite tardi, quanti altri punti cuciti giusto `passate` volte, i salti; e se ne manca qualcuno. */
  const misto = (gr, d, routes, passate) => {
    const croci = new Map([...d].filter(([, m]) => m.stitch === 'cross')), l = leggi(gr, croci, routes), volte = new Map();
    for (const cr of routes) for (const s of cr.segs) if (s.kind === 'stitch') { const k = cr.color + ':' + Math.min(s.from, s.to) + '_' + Math.max(s.from, s.to); volte.set(k, (volte.get(k) ?? 0) + 1); }
    const altri = [...d].filter(([, m]) => m.stitch !== 'cross');
    const giusti = altri.filter(([k, m]) => rg.csStitchLegs(gr, Math.floor(k / gr.cols), k % gr.cols, m.stitch, 'down').every((q) => volte.get(m.color + ':' + Math.min(q.a, q.b) + '_' + Math.max(q.a, q.b)) === passate)).length;
    return { manca: croci.size - l.intere + altri.length - giusti, tardi: l.tardi, salti: l.salti, staccati: l.staccati };
  };
  const ok = { manca: 0, tardi: 0, salti: 0, staccati: 0 };
  const unaV = new Map(pieno); unaV.set(9 * 24 + 12, { stitch: 'v', color: 0 });
  check('una V sola in un pieno di croci: le altre 431 restano X vere, la V ha le sue 5 passate, nessun salto', misto(g, unaV, vai(g, unaV).colors, 5), ok);
  check('...e il motore di prima, che ora non si usa più, lì cuciva le gambe sotto dopo quelle sopra', leggi(g, new Map([...unaV].filter(([, m]) => m.stitch === 'cross')), vai(g, unaV, { realCross: false }).colors).tardi > 100, true);
  check('una V ogni dieci, a caso: tutto intero e nessun salto', [1, 2, 5].map((p) => misto(g, caso(7, 0.1), vai(g, caso(7, 0.1), { repetitions: p }).colors, p)), [ok, ok, ok]);
  const mezzo = disegno2(g, (_, c) => [c < 12 ? 'v' : 'cross']), sm = vai(g, mezzo).colors[0].segs;
  const colV = (s) => Math.min(s.from % 49, s.to % 49) < 23.9;
  check('metà V e metà croci: prima tutte le V, poi le croci', [misto(g, mezzo, [{ color: 0, segs: sm }], 5).manca, sm.findLastIndex((s) => s.kind === 'stitch' && colV(s)) < sm.findIndex((s) => s.kind === 'stitch' && !colV(s))], [0, true]);
  const dueMisti = caso(7, 0.2, (_, c) => (c % 8 < 4 ? 0 : 1)), dm = misto(g, dueMisti, vai(g, dueMisti).colors, 5);
  check('due fili, tutti e due misti: niente manca, e non ci sono più salti di prima', [dm.manca, dm.staccati, dm.salti <= vai(g, dueMisti, { realCross: false }).metrics.jumps], [0, 0, true]);
  const pezzi = disegno2(g, (r, c) => (r % 6 < 4 && c % 8 < 6 ? [r % 6 === 1 && c % 8 === 2 ? 'v' : 'cross'] : null)), pz = misto(g, pezzi, vai(g, pezzi).colors, 5);
  check('9 pezzi staccati con V e croci: un pezzo alla volta, 8 salti e non due giri', [pz.manca, pz.salti], [0, 8]);
  const gruppi = [{ x: 0, y: 0, w: 72, h: 27 }, { x: 0, y: 27, w: 72, h: 27 }], sg = vai(g, caso(3, 0.15), { groups: gruppi }).colors[0].segs, riga = (s) => Math.min(Math.floor(s.from / 49), Math.floor(s.to / 49));
  check('coi gruppi: il primo gruppo si finisce, V e croci, prima del secondo', sg.findLastIndex((s) => s.kind === 'stitch' && Number.isInteger(s.from) && Number.isInteger(s.to) && riga(s) < 9) < sg.findIndex((s) => s.kind === 'stitch' && Number.isInteger(s.from) && Number.isInteger(s.to) && riga(s) >= 9), true);
  const conTagli = caso(7, 0.1), tagli = corse(vai(g, conTagli).colors[0].segs).map(([a, b]) => [a, b]);
  check('salti a mano su tutti i passaggi di un filo misto: niente manca', misto(g, conTagli, vai(g, conTagli, { cuts: tagli }).colors, 5).manca, 0);
  const sullaBase = disegno2(g, (r, c) => (Math.hypot(r - 9, c - 12) < 5 ? ['cross', 0] : null));
  const fuoriBase = [true, false].map((baseWhole) => { const l = leggi(g, sullaBase, vai(g, sullaBase, { base: { color: 0, stitch: 'v' }, baseWhole, strips: { rows: 9 } }).colors); return [l.intere, l.tardi]; });
  check('croci col filo della base sopra la base a V, base intera o a strisce: X vere', fuoriBase, [[sullaBase.size, 0], [sullaBase.size, 0]]);
  const largo = { cols: 200, rows: 150, cellW: 2, cellH: 2 }, tanti = disegno2(largo, (r, c) => [(r * 7 + c * 3) % 41 === 0 ? 'v' : 'cross']);
  check('30.000 punti misti: si calcola, senza salti', vai(largo, tanti).metrics.jumps, 0);

  // il pennello segue il punto scelto, e in un progetto riaperto quello più usato
  check('il pennello che mette ogni punto', ['v', 'lambda', 'cross', 'down', 'up', 'vL', 'lambdaR'].map(rg.csBrushFor), ['v', 'lambda', 'cross', 'diag', 'diag', 'v', 'lambda']);
  check('il punto più usato nel disegno; vuoto = nessuno', [rg.csPrevailingStitch(unaV), rg.csPrevailingStitch(caso(7, 0.9)), rg.csPrevailingStitch(new Map())], ['cross', 'v', null]);
}
