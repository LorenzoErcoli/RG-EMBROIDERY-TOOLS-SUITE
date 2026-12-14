// IL PUNTO LINO (Lorenzo, 2026-12-02): una griglia di impunture orizzontali e verticali, a più colori, in sequenza non
// lineare. Le misure dell'esempio sono in sapere/tool/punto-lino.md. Dati costruiti qui. smoke.mjs lo chiama con il suo
// bundle (`rg`) e il suo `check`.
export function provePuntoLino(rg, check) {
  console.log('\nPunto lino — la griglia si divide fra le passate, un filo continuo, aree vuote, punto minimo');
  const P = rg.PL_PARAMETRI, FILI = rg.PL_FILI;
  const M = '#000000', V = '#ff0000', RUOLI = { [M]: 'MASTER_OUTLINE', [V]: 'EXCLUSION' };
  const rett = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
  const tondo = (x, y, r, n = 72) => Array.from({ length: n }, (_, k) => ({ x: x + r * Math.cos((k / n) * 2 * Math.PI), y: y + r * Math.sin((k / n) * 2 * Math.PI) }));
  const c = (points, color) => ({ points, color, closed: true });
  // le prove della griglia guardano il filo sul contorno: le corsie del bordo (di serie accese) hanno le loro prove sotto
  const fai = (contorni, p = {}, fili = FILI, ruoli = RUOLI, rapporto = undefined) => rg.plCostruisci(contorni, ruoli, fili, { ...P, borderLimit: 0, ...p }, rapporto);
  const dst = (e) => rg.dstFromExportLayers(rg.plStratiPerDst(e.strati), { center: false });
  const referto = (e, sogliaMm = 1) => rg.misuraDst(dst(e), { sogliaMm });
  // le linee cucite da una parte all'altra di un pannello: quota → in quali strati
  const linee = (e, verso, lunga) => {
    const out = new Map();
    const q = verso === 'riga' ? 'y' : 'x', l = verso === 'riga' ? 'x' : 'y';
    e.strati.forEach((s, is) => s.polylines.forEach((pl) => {
      let i = 0;
      while (i < pl.length - 1) {
        let j = i;
        while (j + 1 < pl.length && Math.abs(pl[j + 1][q] - pl[i][q]) < 1e-9 && (j === i || Math.sign(pl[j + 1][l] - pl[j][l]) === Math.sign(pl[i + 1][l] - pl[i][l]))) j++;
        if (j > i && Math.abs(pl[j][l] - pl[i][l]) > lunga - 0.2) { const k = pl[i][q].toFixed(1); out.set(k, [...(out.get(k) ?? []), is]); }
        i = Math.max(j, i + 1);
      }
    }));
    return out;
  };
  // un punto cucito dentro il pannello (non sul bordo)
  const dentroPannello = (w, h) => (p) => p.x > 1 && p.x < w - 1 && p.y > 1 && p.y < h - 1;

  const base = fai([], { panelWidthMm: 60, panelHeightMm: 40 });
  const r0 = linee(base, 'riga', 60), c0 = linee(base, 'colonna', 40);
  check('pannello 60 × 40 a passo 1: 41 righe e 61 colonne, una riga proprio sul bordo in alto e una in basso, tutte da parte a parte',
    [base.righe, base.colonne, r0.size, c0.size, [...r0.keys()].includes('0.0') && [...r0.keys()].includes('40.0')], [41, 61, 41, 61, true]);
  check('...le linee in mezzo hanno un passaggio solo', [...r0, ...c0].filter(([k, v]) => v.length !== 1 && !['0.0', '40.0', '60.0'].includes(k)), []);
  check('...un filo solo per colore: nessun salto, e il secondo colore comincia dove finisce il primo',
    [base.strati.map((s) => s.polylines.length), referto(base).saltiStessoAgo, referto(base).saltoPiuLungoMm < 2], [[1, 1], 0, true]);
  check('il passo si allarga di poco perché la griglia chiuda pari (46,6 mm → 47 colonne ogni 1,013)',
    (() => { const e = fai([], { panelWidthMm: 46.6, panelHeightMm: 20 }); return [e.colonne, Math.abs(e.passoColonne - 46.6 / 46) < 1e-9, e.righe]; })(), [47, true, 21]);
  check('la densità della griglia è il passo, uno per verso', (() => { const e = fai([], { panelWidthMm: 60, panelHeightMm: 40, rowSpacingMm: 2, columnSpacingMm: 3 }); return [e.righe, e.colonne]; })(), [21, 21]);

  // i colori
  const tre = fai([], { panelWidthMm: 60, panelHeightMm: 60, colorCount: 3, repeats: 2, alternations: 1 });
  check('3 colori ×2: sei passate nell\'ordine A B C A B C, e la griglia è divisa fra loro (le linee sono sempre 61 + 61, ognuna una volta)',
    [tre.strati.map((s) => FILI.findIndex((f) => f.colore === s.color)), tre.lineePerStrato.reduce((a, b) => a + b, 0), linee(tre, 'riga', 60).size, [...linee(tre, 'riga', 60), ...linee(tre, 'colonna', 60)].every(([k, v]) => v.length === 1 || ['0.0', '60.0'].includes(k))],
    [[0, 1, 2, 0, 1, 2], 122, 61, true]);
  check('...×2 non aggiunge filo alla griglia: 61 + 61 linee con qualunque ripetizione',
    [1, 2, 4].map((repeats) => fai([], { panelWidthMm: 60, panelHeightMm: 60, colorCount: 3, repeats }).lineePerStrato.reduce((a, b) => a + b, 0)), [122, 122, 122]);
  const q70 = [{ colore: '#111111', quota: 70 }, { colore: '#222222', quota: 30 }];
  const stesso = (a, b) => JSON.stringify(a.strati) === JSON.stringify(b.strati);
  check('la quota divide le linee: 70 e 30 danno 142 e 60 linee su 202; conta la proporzione (7 e 3 sono uguali)',
    [fai([], {}, q70).lineePerStrato, stesso(fai([], {}, q70), fai([], {}, q70.map((f) => ({ ...f, quota: f.quota / 10 }))))], [[142, 60], true]);
  check('un colore solo è un ago solo: le ripetizioni diventano altre alternanze', fai([], { colorCount: 1, repeats: 3 }).strati.length, 1);
  const zero = fai([], {}, [{ colore: '#111111', quota: 100 }, { colore: '#222222', quota: 0 }]);
  check('un colore con quota 0 non si cuce, e si dice', [zero.strati.length, zero.avvisi.some((a) => /non si cuce/.test(a))], [1, true]);

  // l'intreccio
  const dentro60 = dentroPannello(60, 60);
  const verso = (p) => fai([], { panelWidthMm: 60, panelHeightMm: 60, ...p }).strati.map((s) => s.polylines[0].reduce((t, b, i, pl) => {
    if (!i) return t;
    const a = pl[i - 1], d = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 'R' : 'C';
    return dentro60({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) && t[t.length - 1] !== d ? t + d : t;
  }, ''));
  check('come nell\'esempio: righe, colonne, righe, colonne dentro ogni colore; le alternanze e il verso si scelgono',
    [verso({}), verso({ alternations: 1 }), verso({ order: 'colonne', alternations: 1 })], [['RCRC', 'RCRC'], ['RC', 'RC'], ['CR', 'CR']]);
  const strisce = (p) => [...linee(fai([], { panelWidthMm: 60, panelHeightMm: 29, alternations: 1, ...p }), 'riga', 60)].filter(([k]) => !['0.0', '29.0'].includes(k)).sort((a, b) => a[0] - b[0]).map(([, v]) => v[0]).join('');
  check('casualità 0: le righe si alternano regolari; 100: no, ma ogni colore ha lo stesso numero di linee (30 + 61 divise in due)',
    [strisce({ randomnessPct: 0 }), strisce({}) !== strisce({ randomnessPct: 0 }), fai([], { panelWidthMm: 60, panelHeightMm: 29, alternations: 1 }).lineePerStrato], ['10'.repeat(14), true, [46, 45]]);
  check('stessa variante, stesso ricamo identico; variante diversa, ricamo diverso', [stesso(fai([], { seed: 7 }), fai([], { seed: 7 })), stesso(fai([], { seed: 7 }), fai([], { seed: 8 }))], [true, false]);

  // il punto
  const uguali = fai([], { panelWidthMm: 60, panelHeightMm: 60, stitchVariationMm: 0, alternations: 1, ties: false });
  const lunghi = uguali.strati.flatMap((s) => s.polylines[0].flatMap((p, i, pl) => (i && dentro60(p) && dentro60(pl[i - 1]) ? [Math.hypot(p.x - pl[i - 1].x, p.y - pl[i - 1].y)] : [])));
  check('ogni linea si divide in punti uguali vicini al passo: 60 mm in 19 punti da 3,16', [lunghi.length > 1000, Math.min(...lunghi) > 3.05, Math.max(...lunghi) < 3.25], [true, true, true]);
  check('quanti punti: vicino al passo, mai sotto il minimo, mai molto più lunghi del passo', [rg.plQuantiPunti(46.6, 3.2, 1), rg.plQuantiPunti(5.5, 3.7, 1), rg.plQuantiPunti(1, 3.2, 1), rg.plQuantiPunti(1.8, 0.9, 1), rg.plQuantiPunti(0.4, 3, 1)], [15, 2, 1, 1, 1]);
  const pl0 = base.strati[0].polylines[0], plF = fai([], { panelWidthMm: 60, panelHeightMm: 40, ties: false }).strati[0].polylines[0];
  check('la fermatura: tre punti di 1 mm avanti e indietro all\'inizio e alla fine, e si può togliere',
    [[1, 2, 3].map((i) => Math.round(Math.hypot(pl0[i].x - pl0[i - 1].x, pl0[i].y - pl0[i - 1].y) * 10)), pl0.length - plF.length, JSON.stringify(pl0.slice(3, -3)) === JSON.stringify(plF)], [[10, 10, 10], 6, true]);

  // le forme
  const stella = Array.from({ length: 10 }, (_, i) => ({ x: 60 + (i % 2 ? 24 : 60) * Math.sin((i * Math.PI) / 5), y: 60 - (i % 2 ? 24 : 60) * Math.cos((i * Math.PI) / 5) }));
  const buco = [c(rett(0, 0, 100, 80), M), c(tondo(50, 40, 18), V)];
  const forme = {
    'un buco tondo': buco,
    'due buchi': [c(rett(0, 0, 100, 80), M), c(tondo(28, 40, 14), V), c(rett(60, 20, 25, 30), V)],
    'un vuoto che sporge dal bordo': [c(rett(0, 0, 100, 80), M), c(tondo(100, 40, 18), V)],
    'due vuoti accavallati': [c(rett(0, 0, 100, 80), M), c(tondo(42, 40, 15), V), c(tondo(58, 44, 15), V)],
    'un vuoto col lato sul bordo': [c(rett(0, 0, 100, 80), M), c(rett(40, 0, 20, 30), V)],
    'una stella con un buco': [c(stella, M), c(tondo(60, 60, 10), V)],
    'una U': [c([[0, 0], [100, 0], [100, 90], [70, 90], [70, 25], [30, 25], [30, 90], [0, 90]].map(([x, y]) => ({ x, y })), M)],
  };
  const fuoriDi = (e, contorni) => {
    const per = contorni.filter((x) => x.color === M).map((x) => x.points), vuo = contorni.filter((x) => x.color === V).map((x) => x.points);
    let peggio = 0;
    for (const s of e.strati) for (const pl of s.polylines) for (let i = 1; i < pl.length; i++) for (let t = 0; t <= 1.0001; t += 0.1) {
      const q = { x: pl[i - 1].x + (pl[i].x - pl[i - 1].x) * t, y: pl[i - 1].y + (pl[i].y - pl[i - 1].y) * t };
      for (const a of per) if (!rg.pointInPolygon(q, a)) peggio = Math.max(peggio, rg.distanceToBoundary(q, a));
      for (const a of vuo) if (rg.pointInPolygon(q, a)) peggio = Math.max(peggio, rg.distanceToBoundary(q, a));
    }
    return peggio;
  };
  // gli incroci della griglia dentro la forma dove manca il filo della riga o della colonna. Non si guarda a meno di un punto dal
  // bordo: lì l'ultimo punto di una linea può storcersi, meno di 1 mm, per finire su uno spigolo (8 incroci sulla stella)
  const scoperti = (e, contorni) => {
    const tratti = { x: new Map(), y: new Map() }; // quota in decimi → tratti cuciti [da, a]
    for (const s of e.strati) for (const pl of s.polylines) for (let i = 1; i < pl.length; i++) for (const [q, l] of [['y', 'x'], ['x', 'y']]) {
      if (Math.abs(pl[i][q] - pl[i - 1][q]) > 1e-9) continue;
      const k = Math.round(pl[i][q] * 10), v = [Math.min(pl[i][l], pl[i - 1][l]), Math.max(pl[i][l], pl[i - 1][l])];
      tratti[q].set(k, [...(tratti[q].get(k) ?? []), v]);
    }
    const quota = (da, a, n, k) => da + 0.01 + (k * (a - da - 0.02)) / (n - 1), B = e.riquadro;
    const cucito = (q, v, l) => (tratti[q].get(Math.round(v * 10)) ?? []).some(([da, a]) => l >= da - 0.1 && l <= a + 0.1);
    let mancano = 0, provati = 0;
    for (let i = 0; i < e.righe; i++) for (let j = 0; j < e.colonne; j++) {
      const p = { x: quota(B.minX, B.maxX, e.colonne, j), y: quota(B.minY, B.maxY, e.righe, i) };
      if (!contorni.every((k) => rg.pointInPolygon(p, k.points) === (k.color === M) && rg.distanceToBoundary(p, k.points) > 4)) continue;
      provati++;
      if (!cucito('y', p.y, p.x) || !cucito('x', p.x, p.y)) mancano++;
    }
    return provati > 500 ? mancano : 'pochi incroci';
  };
  for (const [nome, contorni] of Object.entries(forme)) {
    const e = fai(contorni, { colorCount: 3, repeats: 2 }), r = referto(e), f = fuoriDi(e, contorni);
    check(`${nome}: un filo solo per passata senza salti, nessun punto sotto 1 mm nel DST, e il filo resta nella forma (al più 0,2 mm fuori o nel vuoto)`,
      [e.strati.map((s) => s.polylines.length), r.saltiStessoAgo, r.sottoSoglia.punti, f <= 0.2 ? 'dentro' : f], [Array(6).fill(1), 0, 0, 'dentro']);
    check('...e a ogni incrocio della griglia ci sono la riga e la colonna: nessun tratto resta indietro', scoperti(e, contorni), 0);
  }
  const taglio = [c(rett(0, 0, 100, 80), M), c(rett(40, -5, 12, 90), V)], tagliata = fai(taglio);
  check('un vuoto che taglia il pezzo in due: due fili per colore, uno per parte, e niente filo dentro', [tagliata.strati.map((s) => s.polylines.length), tagliata.aree.length, fuoriDi(tagliata, taglio) <= 0.2], [[2, 2], 2, true]);
  const dueAnelli = [c(rett(0, 0, 60, 60), M), c(rett(20, 20, 20, 20), M)], anelli = fai(dueAnelli);
  check('un contorno dello stesso colore dentro il perimetro è un buco (R12)', [anelli.aree[0].anelli.length, fuoriDi(anelli, [dueAnelli[0], { ...dueAnelli[1], color: V }]) <= 0.2], [2, true]);
  const soloVuoto = [c(tondo(200, 300, 15), V)], solo = fai(soloVuoto, { panelWidthMm: 80, panelHeightMm: 60 });
  check('un\'area vuota vale anche da sola: si riempie il pannello, centrato sul disegno, e il vuoto resta vuoto',
    [['minX', 'minY', 'maxX', 'maxY'].map((k) => Math.round(solo.riquadro[k])), solo.aree[0].anelli.length, fuoriDi(solo, soloVuoto) <= 0.2], [[160, 270, 240, 330], 2, true]);
  check('un contorno aperto non conta, e si dice', fai([{ points: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }], color: M, closed: false }]).avvisi.some((a) => /aperto/.test(a)), true);
  const coperto = fai([c(rett(0, 0, 50, 50), M), c(rett(-5, -5, 80, 80), V)]);
  check('un vuoto che copre tutto: niente ricamo, e si dice', [coperto.strati.length, coperto.avvisi.length > 0], [0, true]);

  // il punto minimo, anche con la griglia più fitta di lui
  for (const [rowSpacingMm, minStitchMm] of [[0.6, 1], [0.5, 1.5], [1, 0.5]]) {
    const e = fai([c(tondo(50, 50, 40), M)], { rowSpacingMm, columnSpacingMm: rowSpacingMm, minStitchMm, colorCount: 3 });
    check(`griglia a ${rowSpacingMm} mm col punto minimo a ${minStitchMm}: nel DST nessun punto sotto, e nessun salto`, [referto(e, minStitchMm).sottoSoglia.punti, referto(e).saltiStessoAgo], [0, 0]);
  }
  // le corsie del bordo (Lorenzo, 2026-12-10): dal terzo filo uno sopra l'altro il filo non scorre e si rompe; i passaggi in
  // più vanno un po' fuori dal contorno, ma di poco
  check('le corsie sono accese di serie: al più 2 fili uno sopra l\'altro, fino a 1 mm fuori', [P.borderLimit, P.borderShiftMm], [2, 1]);
  for (const [nome, contorni] of Object.entries(forme)) {
    const e = fai(contorni, { colorCount: 3, repeats: 2, borderLimit: 2, borderShiftMm: 1 }), r = referto(e), f = fuoriDi(e, contorni);
    check(`${nome}, con le corsie: un filo per passata senza salti, niente punti sotto 1 mm, fuori dal contorno (o nel vuoto) al più 1 mm, ogni incrocio cucito`,
      [e.strati.map((s) => s.polylines.length), r.saltiStessoAgo, r.sottoSoglia.punti, f <= 1.01 ? 'entro 1 mm' : f, f > 0.3, scoperti(e, contorni)], [Array(6).fill(1), 0, 0, 'entro 1 mm', true, 0]);
  }
  {
    const pannello = (p) => fai([], { panelWidthMm: 150, panelHeightMm: 100, colorCount: 3, repeats: 3, ...p });
    const senza = pannello({}), uno = pannello({ borderLimit: 2, borderShiftMm: 1 }), due = pannello({ borderLimit: 2, borderShiftMm: 2 }), poco = fai([], { borderLimit: 2 });
    check('le corsie: 3 colori ×3 sul contorno fanno 16 fili uno sopra l\'altro; con 1 mm di corsie al più 6 (e si avvisa), con 2 mm al più 3; con 2 colori bastano: 2, e niente avviso',
      [senza.bordoMassimo, senza.bordoSpostati, uno.bordoMassimo <= 6, uno.avvisi.some((a) => /corsie non bastano/.test(a)), due.bordoMassimo <= 3, poco.bordoMassimo, poco.bordoSpostati > 0, poco.avvisi.length],
      [16, 0, true, true, true, 2, true, 0]);
    check('...le corsie non cambiano la griglia: stesse linee per colore, e il filo sul bordo cammina quanto prima',
      [uno.lineePerStrato.join(), Math.abs(uno.bordoMm - senza.bordoMm) < 1e-6], [senza.lineePerStrato.join(), true]);
  }
  // il livello sopra (Lorenzo, 2026-12-10): un colore in più che prende a caso una parte di tutte le linee, al suo posto
  // nella sequenza; di serie sotto di lui la griglia resta vuota
  {
    const nomi = (e) => e.strati.map((x) => x.id).join(' ');
    const base = fai([]), ripassa = fai([], { overlayPct: 30, overlayEmptyUnder: false }), vuoto = fai([], { overlayPct: 30 });
    check('livello sopra: di serie non c\'è; al 30% prende 30 righe e 30 colonne su 101 e si cuce in fondo, col suo colore',
      [P.overlayPct, nomi(vuoto), ripassa.lineePerStrato.at(-1), ripassa.strati.at(-1).color], [0, 'colore-1 colore-2 livello-sopra', 60, P.overlayColor]);
    check('...se ripassa sopra, la griglia sotto resta quella di prima; se il sotto resta vuoto, ogni linea si cuce una volta sola',
      [JSON.stringify(ripassa.strati.slice(0, -1)) === JSON.stringify(base.strati), vuoto.lineePerStrato.reduce((a, b) => a + b, 0), base.lineePerStrato.reduce((a, b) => a + b, 0)], [true, 202, 202]);
    check('...si cuce dove si dice: per primo, dopo la prima passata, in fondo',
      [0, 1, 7].map((n) => nomi(fai([], { overlayPct: 20, overlayAfter: n }))), ['livello-sopra colore-1 colore-2', 'colore-1 livello-sopra colore-2', 'colore-1 colore-2 livello-sopra']);
    const conBuco = fai(buco, { overlayPct: 25, colorCount: 3, overlayAfter: 1 }), r = referto(conBuco);
    check('...in una forma col buco: un filo per passata, niente salti, niente punti sotto 1 mm, ogni incrocio cucito, e un ago in più',
      [conBuco.strati.map((x) => x.polylines.length), r.saltiStessoAgo, r.sottoSoglia.punti, scoperti(conBuco, buco), conBuco.strati.length], [[1, 1, 1, 1], 0, 0, 0, 4]);
  }
  check('...e se la griglia è più fitta del punto minimo si dice', fai([], { rowSpacingMm: 0.6 }).avvisi.some((a) => /sotto il punto minimo/.test(a)), true);
  // un pannello il cui centro cade a metà fra due decimi: centrandolo lì i punti si sposterebbero tutti
  const dispari = fai([], { panelWidthMm: 46.5, panelHeightMm: 30.3 }), blocchi = rg.readDst(dst(dispari)).blocks;
  const [ox, oy] = ['x', 'y'].map((q, i) => blocchi[0].points_mm[0][i] - dispari.strati[0].polylines[0][0][q]);
  check('il DST ha gli stessi punti dell\'anteprima, sugli stessi decimi, spostati tutti di un numero intero di decimi e centrati',
    [dispari.strati.every((x, k) => x.polylines[0].length === blocchi[k].points_mm.length && x.polylines[0].every((p, i) => Math.abs(p.x + ox - blocchi[k].points_mm[i][0]) < 1e-6 && Math.abs(p.y + oy - blocchi[k].points_mm[i][1]) < 1e-6)),
      [ox, oy].every((v) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-6) && Math.abs(ox + 23.25) < 0.06 && Math.abs(oy + 15.15) < 0.06, rg.plStratiPerDst(dispari.strati).every((l) => l.polylines.flat().every((p) => Math.abs(p.x * 10 - Math.round(p.x * 10)) < 1e-6))], [true, true, true]);
  const leggero = fai([], { alternations: 1 }), pesante = fai([], { colorCount: 4, repeats: 3 });
  check('il bordo: quante volte ci ripassa il filo si misura, cresce coi colori e le alternanze, e oltre 7 si avvisa',
    [leggero.passateBordo > 0.5 && leggero.passateBordo < 2.5, pesante.passateBordo > 7, leggero.avvisi.length, pesante.avvisi.some((x) => /ripassa/.test(x))], [true, true, 0, true]);

  // i file
  const dxf = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', '0', 'LWPOLYLINE', '8', '0', '62', '1', '90', '4', '70', '1', '10', '0', '20', '0', '10', '80', '20', '0', '10', '80', '20', '50', '10', '0', '20', '50', '0', 'ENDSEC', '0', 'EOF', ''].join('\n');
  const letto = rg.parseDxfToContours(dxf), daDxf = fai(letto.contours, {}, FILI, rg.plRuoliDiPartenza(letto.contours));
  check('un DXF si riempie: il contorno chiuso più grande è il perimetro', [letto.contours.length, daDxf.righe, daDxf.colonne, referto(daDxf).saltiStessoAgo], [1, 51, 81, 0]);
  const par42 = { ...P, seed: 42, colorCount: 3 }, e1 = rg.plCostruisci(buco, RUOLI, [...q70, FILI[2]], par42);
  const pr = rg.plProgetto({ params: par42, ruoli: RUOLI, fili: q70, sagoma: buco, rapporto: { righe: [{ colore: 1, linee: 4 }], colonne: [{ colore: 0, linee: 3 }, { colore: 2, linee: 5 }] } });
  const nelDst = rg.leggiProgetto(rg.dstFromExportLayers(rg.plStratiPerDst(e1.strati), { center: false, metadata: rg.conBusta(pr, { strati: e1.strati }) }));
  const di = rg.plLeggi({ rgProject: nelDst.tool, params: nelDst.params, ruoli: nelDst.ruoli, colori: nelDst.propri.colori, sagoma: nelDst.propri.sagoma, rapporto: nelDst.propri.rapporto });
  check('il progetto nel DST riporta parametri, colori, ruoli e disegno: rifatto è lo stesso ricamo',
    [nelDst.tool, di.params.seed, di.fili[0], stesso(rg.plCostruisci(di.sagoma, di.ruoli, di.fili, di.params), e1)], ['punto-lino', 42, { colore: '#111111', quota: 70 }, true]);
  check('...e le fasce del check', di.rapporto, { righe: [{ colore: 1, linee: 4 }], colonne: [{ colore: 0, linee: 3 }, { colore: 2, linee: 5 }] });
  const strano = rg.plLeggi({ rgProject: 'punto-lino', params: { colorCount: 99, minStitchMm: -3, repeats: 'due' } });
  check('un progetto di prima delle corsie si riapre con tutto sul contorno, uno nuovo con le sue corsie',
    [rg.plLeggi({ rgProject: 'punto-lino', params: { colorCount: 3 } }).params.borderLimit, rg.plLeggi({ rgProject: 'punto-lino', params: { borderLimit: 3, borderShiftMm: 0.8 } }).params.borderLimit], [0, 3]);
  check('un progetto d\'altri non si apre, e valori fuori misura tornano nei limiti', [rg.plLeggi({ rgProject: 'net-45' }), strano.params.colorCount, strano.params.minStitchMm, strano.params.repeats], [null, 12, 0.3, 1]);

  // il check: un rapporto di fasce, in numero di linee, che si ripete (Lorenzo, 2026-12-03: «sì i quadri, fasce in numero di linee»)
  const F = (...v) => v.map(([colore, linee]) => ({ colore, linee }));
  const quadri = (p = {}, righe = F([0, 10], [1, 10]), colonne = righe) => fai([], { panelWidthMm: 100, panelHeightMm: 80, design: 'check', colorCount: 2, alternations: 1, ...p }, FILI, RUOLI, { righe, colonne });
  // il colore di ogni riga o colonna cucita, in fila; le linee sul bordo possono avere sopra un passaggio: si tolgono
  const colori = (e, verso, lunga) => {
    const fili = e.strati.map((s) => FILI.findIndex((f) => f.colore === s.color));
    return [...linee(e, verso, lunga)].sort((a, b) => a[0] - b[0]).slice(1, -1).map(([, v]) => fili[v[0]]).join('');
  };
  const fila = (fasce, n, inizio) => rg.plColoriCheck(n, fasce, inizio).join('').slice(1, -1);
  const vichy = quadri();
  check('check 10 + 10: righe e colonne seguono il rapporto, linea per linea, col centro della prima fascia nel mezzo',
    [colori(vichy, 'riga', 100) === fila(F([0, 10], [1, 10]), 81, 5 - 40), colori(vichy, 'colonna', 80) === fila(F([0, 10], [1, 10]), 101, 5 - 50), colori(vichy, 'riga', 100).length], [true, true, 79]);
  check('...ogni linea una volta sola, nessun salto, nessun punto sotto 1 mm, un ago per colore',
    [vichy.lineePerStrato.reduce((a, b) => a + b, 0), referto(vichy).saltiStessoAgo, referto(vichy).sottoSoglia.punti, vichy.strati.length], [182, 0, 0, 2]);
  check('...e le quote non contano', stesso(vichy, rg.plCostruisci([], {}, FILI.map((f, i) => ({ ...f, quota: i ? 5 : 95 })), { ...P, borderLimit: 0, panelWidthMm: 100, panelHeightMm: 80, design: 'check', alternations: 1 }, { righe: F([0, 10], [1, 10]), colonne: F([0, 10], [1, 10]) })), true);
  const misto = quadri({ repeats: 2, alternations: 2 });
  check('ripetizioni e alternanze non cambiano i quadri: solo chi passa sopra', [colori(misto, 'riga', 100) === colori(vichy, 'riga', 100), colori(misto, 'colonna', 80) === colori(vichy, 'colonna', 80), misto.strati.length, stesso(misto, vichy)], [true, true, 4, false]);
  check('colonne diverse: il loro rapporto, e le righe restano le loro',
    (() => { const e = quadri({ sameColumns: false }, F([0, 10], [1, 10]), F([0, 3], [1, 1])); return [colori(e, 'riga', 100) === colori(vichy, 'riga', 100), colori(e, 'colonna', 80) === fila(F([0, 3], [1, 1]), 101, 1 - 50)]; })(), [true, true]);
  check('con «Colonne come le righe» il rapporto delle colonne non conta', stesso(quadri({}, F([0, 10], [1, 10]), F([1, 7])), vichy), true);
  check('a specchio il rapporto va e torna, senza ripetere la prima e l\'ultima fascia', [rg.plRapportoIntero(F([0, 8], [1, 4], [0, 2], [2, 2]), true), rg.plRapportoIntero(F([0, 8], [1, 4]), true)], [F([0, 8], [1, 4], [0, 2], [2, 2], [0, 2], [1, 4]), F([0, 8], [1, 4])]);
  const tartan = quadri({ colorCount: 3, mirror: true }, F([0, 8], [1, 4], [0, 2], [2, 2]));
  check('...e nel ricamo si legge uguale nei due versi: il centro della fascia di mezzo è un asse', (() => { const s = colori(tartan, 'riga', 100), m = fila(F([0, 8], [1, 4], [0, 2], [2, 2], [0, 2], [1, 4]), 81, 4 - 40); return [s === m, s.includes('00000000'), s.includes('1111002200' + '1111')]; })(), [true, true, true]);
  check('lo spostamento muove i quadri di linee intere (5 mm = 5 linee verso destra o in basso)',
    [colori(quadri({ checkOffsetYMm: 5 }), 'riga', 100) === fila(F([0, 10], [1, 10]), 81, 5 - 40 - 5), colori(quadri({ checkOffsetXMm: 5 }), 'colonna', 80) === fila(F([0, 10], [1, 10]), 101, 5 - 50 - 5), colori(quadri({ checkOffsetXMm: 20 }), 'colonna', 80) === colori(vichy, 'colonna', 80)], [true, true, true]);
  // quadri interi
  check('quadri interi: il numero di linee più vicino che finisce a fine fascia; mai un passo sotto il punto minimo',
    [rg.plLineeIntere(101, F([0, 10], [1, 10]), () => false), rg.plLineeIntere(106, F([0, 10], [1, 10]), () => false), rg.plLineeIntere(106, F([0, 10], [1, 10]), (n) => n > 106), rg.plLineeIntere(101, F([0, 18], [1, 2]), () => false), rg.plLineeIntere(5, F([0, 40], [1, 40]), () => true)], [100, 110, 100, 100, 40]);
  const interi = quadri({ wholeBands: true, checkOffsetXMm: 7 });
  check('...nel ricamo: 100 colonne e 80 righe, si comincia dalla prima fascia e si finisce con una fascia intera, lo spostamento non conta',
    [interi.colonne, interi.righe, Math.abs(interi.passoColonne - 100 / 99) < 1e-9, colori(interi, 'colonna', 80) === fila(F([0, 10], [1, 10]), 100, 0), referto(interi).sottoSoglia.punti], [100, 80, true, true, 0]);
  // il disturbo
  const mosso = quadri({ disturbPct: 20 });
  check('il disturbo scambia di colore una parte delle linee, senza cambiare quante ne ha ogni colore; a 0 i quadri sono esatti',
    (() => { const a = colori(vichy, 'colonna', 80), b = colori(mosso, 'colonna', 80), d = [...a].filter((x, i) => x !== b[i]).length; return [d > 3 && d < 25, Math.abs(mosso.lineePerStrato[0] - vichy.lineePerStrato[0])]; })(), [true, 0]);
  check('una fascia di un colore che non c\'è usa l\'ultimo; un colore senza fasce non si cuce, e si dice; un rapporto vuoto torna quello di serie',
    [stesso(quadri({}, F([0, 10], [7, 10])), vichy), (() => { const e = quadri({}, F([0, 10])); return [e.strati.length, e.avvisi.some((a) => /nessuna fascia/.test(a))]; })(), stesso(quadri({}, []), vichy), stesso(quadri({}, F([0, 0])), vichy), stesso(quadri({}, F([0, 10], [1, 10], [1, 0])), vichy)], [true, [1, true], true, true, true]);
  const conBuco = fai(buco, { design: 'check', colorCount: 3, mirror: true }, FILI, RUOLI, { righe: F([0, 8], [1, 4], [2, 2]), colonne: [] });
  check('un check in una forma col buco: niente salti, niente punti corti, filo dentro, e ogni tratto della griglia cucito',
    [conBuco.strati.map((s) => s.polylines.length), referto(conBuco).saltiStessoAgo, referto(conBuco).sottoSoglia.punti, fuoriDi(conBuco, buco) <= 0.2, scoperti(conBuco, buco)], [[1, 1, 1], 0, 0, true, 0]);
  check('«A caso» non guarda il rapporto: il lino è quello di prima', stesso(fai([], {}, FILI, RUOLI, { righe: F([1, 3]), colonne: F([0, 9]) }), fai([])), true);

  // andata e ritorno dei colori, e chi sta sopra e chi sotto (Lorenzo, 2026-12-03: «per rendere tutto più intreccio», «precisi e ordinati»)
  const sequenza = (p) => fai([], { panelWidthMm: 60, panelHeightMm: 60, alternations: 1, roundTrip: true, ...p }).strati.map((s) => FILI.findIndex((f) => f.colore === s.color)).join('');
  check('andata e ritorno: A B A, A B A B A, A B C B A, A B C B A B C B A; con un colore solo non c\'è niente da invertire',
    [sequenza({}), sequenza({ repeats: 2 }), sequenza({ colorCount: 3 }), sequenza({ colorCount: 3, repeats: 2 }), sequenza({ colorCount: 1 })], ['010', '01010', '01210', '012101210', '0']);
  const perColore = (e) => FILI.map((f) => e.strati.reduce((n, s, k) => n + (s.color === f.colore ? e.lineePerStrato[k] : 0), 0)).filter((n) => n);
  check('...le linee restano quelle, ogni colore ha la sua quota, e le due A dei capi hanno metà delle altre A',
    (() => { const e = fai([], { panelWidthMm: 119, panelHeightMm: 119, alternations: 1, roundTrip: true, repeats: 2 }); return [perColore(e), e.lineePerStrato]; })(), [[120, 120], [30, 60, 60, 60, 30]]);
  check('...e nel ritorno si invertono righe e colonne',
    fai([], { panelWidthMm: 60, panelHeightMm: 60, alternations: 1, roundTrip: true, repeats: 2 }).strati.map((s) => s.polylines[0].reduce((x, b, i, pl) => {
      if (!i) return x;
      const a = pl[i - 1], d = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 'R' : 'C';
      return dentro60({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) && x[x.length - 1] !== d ? x + d : x;
    }, '')), ['RC', 'RC', 'RC', 'CR', 'CR']);

  // quando si cuce ogni linea: la strada per sapere chi sta sopra, letta dai punti e non dai turni
  const tempi = (e, w, h) => {
    const R = new Map(), C = new Map();
    let t = 0;
    e.strati.forEach((s) => s.polylines.forEach((pl) => {
      for (let i = 0; i < pl.length - 1;) {
        let preso = false;
        for (const [q, l, M, lunga] of [['y', 'x', R, w], ['x', 'y', C, h]]) {
          let j = i;
          while (j + 1 < pl.length && Math.abs(pl[j + 1][q] - pl[i][q]) < 1e-9 && (j === i || Math.sign(pl[j + 1][l] - pl[j][l]) === Math.sign(pl[i + 1][l] - pl[i][l]))) j++;
          if (j === i || Math.abs(pl[j][l] - pl[i][l]) < lunga - 0.2) continue;
          if (!M.has(pl[i][q].toFixed(1))) M.set(pl[i][q].toFixed(1), { t: t++, c: FILI.findIndex((f) => f.colore === s.color) });
          i = j; preso = true;
          break;
        }
        if (!preso) i++;
      }
    }));
    const inFila = (M) => [...M].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    return { R: inFila(R), C: inFila(C) };
  };
  // quante volte il colore 1 sta sopra nei quadri misti, e quante volte le righe stanno sopra, sulle linee in mezzo
  const sopra = (e, w = 95, h = 95) => {
    const { R, C } = tempi(e, w, h);
    let misti = 0, primo = 0, righe = 0, tutti = 0;
    for (const r of R.slice(1, -1)) for (const c of C.slice(1, -1)) {
      tutti++;
      if (r.t > c.t) righe++;
      if (r.c === c.c) continue;
      misti++;
      if ((r.t > c.t ? r.c : c.c) === 0) primo++;
    }
    return { primo: (100 * primo) / misti, righe: (100 * righe) / tutti };
  };
  const C12 = F([0, 12], [1, 12]), quadro = (p) => quadri({ panelWidthMm: 95, panelHeightMm: 95, wholeBands: true, ...p }, C12);
  const un = sopra(quadro({})), bb = sopra(quadro({ roundTrip: true })), tre3 = sopra(quadro({ roundTrip: true, repeats: 3 }));
  check('senza ripetere, nei quadri misti sta sopra sempre il secondo colore; con l\'andata e ritorno sono alla pari (fra 45 e 55%), e anche righe e colonne',
    [un.primo, bb.primo > 45 && bb.primo < 55, tre3.primo > 45 && tre3.primo < 55, tre3.righe > 45 && tre3.righe < 55], [0, true, true, true]);

  // il motivo: la matrice sopra-sotto di un quadro misto (righe del colore 0, colonne del colore 1)
  const motivi = (e) => {
    const { R, C } = tempi(e, 95, 95), out = [];
    for (let i = 24; i < 72; i += 24) for (let j = 12; j < 72; j += 24) out.push(Array.from({ length: 12 }, (_, a) => Array.from({ length: 12 }, (_, b) => (R[i + a].t > C[j + b].t ? 1 : 0)).join('')));
    return out;
  };
  const ordinato = (weave, p = {}) => quadro({ roundTrip: true, repeats: 3, weave, ...p });
  const tuttiUguali = (m) => m.every((x) => JSON.stringify(x) === JSON.stringify(m[0]));
  check('a caso i quadri misti sono diversi fra loro; a scala, a spina e sparsa sono tutti uguali',
    ['caso', 'scala', 'spina', 'sparsa'].map((w) => tuttiUguali(motivi(ordinato(w)))), [false, true, true, true]);
  check('...e la variante non li cambia', JSON.stringify(motivi(ordinato('sparsa', { seed: 1 }))) === JSON.stringify(motivi(ordinato('sparsa', { seed: 99 }))), true);
  const scala = motivi(ordinato('scala'))[0], spina = motivi(ordinato('spina'))[0];
  check('la scala: il motivo è di 6 linee (A B A B A B A), e ogni riga sta sopra a più colonne della riga prima',
    [ordinato('scala').motivo, scala.slice(0, 6), scala.slice(6, 12).join() === scala.slice(0, 6).join()],
    [6, ['000000000000', '110000110000', '110000110000', '111100111100', '111100111100', '111111111111'], true]);
  check('la spina: va e torna, quindi il quadro è uguale allo specchio nei due versi e il motivo è di 12', [ordinato('spina').motivo, spina.join() === [...spina].reverse().join(), spina.every((r) => r === [...r].reverse().join(''))], [12, true, true]);
  // quante volte si passa da sopra a sotto in un motivo (righe del colore 0, colonne del colore 1), girando in tondo
  const cambi = (m, L) => { let n = 0; for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) n += (m[a][b] !== m[a][(b + 1) % L]) + (m[a][b] !== m[(a + 1) % L][b]); return n; };
  check('la sparsa: nel ricamo cambia fra sopra e sotto più spesso della scala, la metà di una tela vera (36 su 72 contro 20)',
    ['scala', 'sparsa'].map((w) => cambi(motivi(ordinato(w))[0], 6)), [20, 36]);
  const passata = (strato, peso = 2) => ({ turno: strato, strato, peso });
  const sparsa = (...p) => rg.plCellaSparsa(rg.plCella(p)).map((x) => x.strato).join('');
  check('...le stesse passate, prima e seconda metà alternate (anche dispari)', [sparsa(passata(0, 1), passata(2), passata(4), passata(6, 1)), sparsa(passata(1), passata(3), passata(5)), sparsa(passata(0, 1), passata(1, 1), passata(2, 1))], ['042426', '131535', '021']);
  // ogni fascia ricomincia il motivo: fasce da 9 e da 12 col motivo di 6, i quadri dello stesso tipo sono uguali
  const F9 = F([0, 9], [1, 12]), novePari = quadri({ panelWidthMm: 83, panelHeightMm: 83, wholeBands: true, roundTrip: true, repeats: 3, weave: 'scala' }, F9);
  check('il motivo ricomincia a ogni fascia, anche se una fascia non ne è multipla', (() => {
    const { R, C } = tempi(novePari, 83, 83), q = [];
    for (const i of [21, 42]) for (const j of [9, 30, 51]) q.push(Array.from({ length: 9 }, (_, a) => Array.from({ length: 12 }, (_, b) => (R[i + a].t > C[j + b].t ? 1 : 0)).join('')));
    return [novePari.righe, tuttiUguali(q), q[0][0], q[0][8]];
  })(), [84, true, '000000000000', '110000110000']);
  check('nel check a caso le due A dei capi prendono metà delle altre, come nel lino', quadro({ roundTrip: true, repeats: 3 }).lineePerStrato, [16, 32, 32, 32, 32, 32, 16]);
  check('ogni ordine cuce la stessa griglia: le linee di ogni colore e i quadri non cambiano, niente salti né punti corti',
    ['caso', 'scala', 'spina', 'sparsa'].map((w) => { const e = ordinato(w); return [perColore(e).join(), colori(e, 'riga', 95) === colori(ordinato('caso'), 'riga', 95), referto(e).saltiStessoAgo, referto(e).sottoSoglia.punti]; }), Array(4).fill(['96,96', true, 0, 0]));
  // gli avvisi
  const dice = (e, re) => e.avvisi.some((a) => re.test(a));
  check('le fasce non multiple del motivo si dicono, coi numeri vicini; quelle multiple no; senza niente da ordinare si dice; a caso non si dice niente',
    [dice(quadri({ roundTrip: true, repeats: 3, weave: 'sparsa' }), /10 → 6 o 12/), dice(ordinato('sparsa'), /motivo/), dice(quadri({ roundTrip: true, repeats: 3, weave: 'spina' }, C12.map((f) => ({ ...f, linee: 18 }))), /18 → 12 o 24/), dice(quadri({ weave: 'sparsa' }), /non c'è un sopra e sotto/), dice(quadri({ roundTrip: true, repeats: 3 }), /motivo/)],
    [true, false, true, true, false]);
  const senzaC = quadri({ colorCount: 3, roundTrip: true, repeats: 2 }), qZero = fai([], { colorCount: 3, roundTrip: true }, [FILI[0], FILI[1], { ...FILI[2], quota: 0 }]);
  check('un colore che non cuce niente non entra nel ciclo (mai due passate uguali di fila), e si dice una volta sola',
    [senzaC.strati.map((s) => FILI.findIndex((f) => f.colore === s.color)).join(''), senzaC.avvisi.filter((a) => /non si cuce/.test(a)).length, qZero.strati.map((s) => FILI.findIndex((f) => f.colore === s.color)).join('')], ['01010', 1, '010']);
  const t3 = quadri({ colorCount: 3, mirror: true, roundTrip: true, weave: 'sparsa' }, F([0, 8], [1, 4], [0, 2], [2, 2]));
  check('tre colori: A B C B A, motivo di 2 linee, e il tartan pronto non taglia nessuna fascia', [t3.strati.length, t3.motivo, dice(t3, /motivo/), referto(t3).saltiStessoAgo], [5, 2, false, 0]);
  check('il progetto riporta andata e ritorno e ordine; un ordine che non c\'è torna a caso',
    (() => { const l = (weave) => rg.plLeggi({ rgProject: 'punto-lino', params: { roundTrip: true, weave } }).params; return [l('spina').roundTrip, l('spina').weave, l('raso').weave]; })(), [true, 'spina', 'caso']);

  // la vista «Tessuto» (Lorenzo, 2026-12-03: «vedere un po' meglio come verrebbe, quindi ingrandire i tratti»): solo a schermo
  const daVedere = quadri({ roundTrip: true, repeats: 2, weave: 'spina' }), primaDiVedere = JSON.stringify(daVedere.strati), visti = rg.plVista(daVedere.strati, 0.8);
  check('la vista non tocca gli strati che si esportano', JSON.stringify(daVedere.strati) === primaDiVedere, true);
  check('i tratti: si cambia a ogni curva e a ogni ritorno, i punti doppi non fanno tratti',
    rg.plTratti([[0, 0], [3, 0], [6, 0], [6, 0], [6, 2], [6, 5], [6, 1], [8, -1]].map(([x, y]) => ({ x, y }))).map((t) => t.map((p) => `${p.x},${p.y}`).join(' ')), ['0,0 3,0 6,0', '6,0 6,2 6,5', '6,5 6,1', '6,1 8,-1']);
  // ogni tratto prima l'orlo (più scuro, largo quanto il filo chiesto) poi il filo del suo colore, più stretto
  const coppie = Array.from({ length: visti.length / 2 }, (_, i) => [visti[2 * i], visti[2 * i + 1]]);
  check('ogni tratto è l\'orlo scuro largo quanto il filo chiesto e sopra il filo del suo colore, più stretto, sullo stesso posto',
    coppie.every(([o, f]) => o.strokeMm === 0.8 && f.strokeMm < 0.8 && f.strokeMm > 0.4 && o.color < f.color && FILI.some((x) => x.colore === f.color) && JSON.stringify(o.polylines) === JSON.stringify(f.polylines)), true);
  check('...tutto il filo e nell\'ordine di cucitura, coi colori al loro posto: l\'ultimo tratto cucito copre',
    (() => {
      const fili = coppie.map(([, f]) => f), veri = daVedere.strati.flatMap((s) => s.polylines.flatMap((pl) => rg.plTratti(pl).map((t) => [s.color, t[0], t[t.length - 1]])));
      const lungo = (pl) => pl.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - pl[i].x, b.y - pl[i].y), 0);
      const cucito = daVedere.strati.flatMap((s) => s.polylines).reduce((n, pl) => n + lungo(pl), 0), visto = fili.reduce((n, f) => n + lungo(f.polylines[0]), 0);
      return [fili.length === veri.length && fili.every((f, i) => f.color === veri[i][0] && JSON.stringify(f.polylines[0]) === JSON.stringify(veri[i].slice(1))), Math.abs(cucito - visto) < 1e-6 * cucito, new Set(visti.map((l) => l.id)).size === visti.length];
    })(), [true, true, true]);
}
