// IL RIEMPIMENTO A PUNTO CROCE (Lorenzo, 2026-12-15): «un riempimento di punto croce con percentuale di colore». Una base
// che riempie tutto e sopra i colori in percentuale, sparsi o ad agglomerati, separati o sovrapposti. Le scelte sono in
// sapere/tool/riempimento-croce.md. Dati costruiti qui. smoke.mjs lo chiama con il suo bundle (`rg`) e il suo `check`.
export function proveRiempimentoCroce(rg, check) {
  console.log('\nRiempimento punto croce — quote esatte, separati o sovrapposti, agglomerati, ritocchi, passaggi');
  const P = rg.RCR_PARAMETRI;
  const col = (colore, quota, altro = {}) => ({ colore, quota, punto: 'cross', passate: 1, sopra: false, ...altro });
  const BASE = col('#eeeeee', 100), A = col('#111111', 30), B = col('#222222', 20), C = col('#333333', 10);
  const fai = (colori, p = {}, altro = {}) => rg.rcrCostruisci({ contorni: [], ruoli: {}, colori, base: 0, ritocchi: new Map(), params: { ...P, panelWidthMm: 120, panelHeightMm: 90, ...p }, ...altro });
  const rett = (x, y, w, h, color) => ({ color, closed: true, points: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }] });
  const lungo = (s) => s.polylines.reduce((n, pl) => n + pl.slice(1).reduce((m, p, k) => m + Math.hypot(p.x - pl[k].x, p.y - pl[k].y), 0), 0);
  const comuni = (a, b) => [...a.keys()].filter((k) => b.has(k)).length;

  const e0 = fai([BASE, A, B, C]);
  check('pannello 120 × 90 a riquadri di 3 mm: 40 × 30 = 1200 punti; 30, 20 e 10% sono 360, 240 e 120, esatti',
    [e0.celle, e0.strati.map((s) => s.size)], [1200, [0, 360, 240, 120]]);
  check('gli aghi nell\'ordine della lista, la base per prima', e0.tracce.map((s) => [s.id, s.color]), [['base', '#eeeeee'], ['colore-2', '#111111'], ['colore-3', '#222222'], ['colore-4', '#333333']]);

  // separati, sovrapposti, sopra a tutto
  check('sovrapposizione 0: nessun punto ha due colori', [comuni(e0.strati[1], e0.strati[2]), comuni(e0.strati[1], e0.strati[3]), comuni(e0.strati[2], e0.strati[3])], [0, 0, 0]);
  for (const clusterPct of [0, 50, 100]) {
    const e = fai([BASE, A, B], { colorOverlapPct: 25, clusterPct });
    check(`sovrapposizione 25% (agglomerati ${clusterPct}): un quarto del secondo colore sta sopra il primo, e le quote restano esatte`, [comuni(e.strati[1], e.strati[2]), e.strati[2].size], [60, 240]);
  }
  const sopra = fai([BASE, col('#111111', 50), col('#333333', 20, { sopra: true })], { clusterPct: 0 });
  const addosso = comuni(sopra.strati[1], sopra.strati[2]);
  check('«sopra tutto» non guarda cosa c\'è sotto: con metà pezzo già pieno, circa metà dei suoi punti ci va sopra', [sopra.strati[2].size, addosso > 80 && addosso < 160], [240, true]);
  const pieno = fai([BASE, col('#111111', 70), col('#222222', 60)]);
  check('se non c\'è posto si riempie quello che c\'è e si dice', [pieno.strati[2].size, pieno.avvisi.some((a) => /ci sta solo il 30%/.test(a))], [360, true]);

  // omogenei o ad agglomerati: quanti vicini dello stesso colore ha in media un punto
  const vicini = (e, i) => { const s = e.strati[i], n = e.campo.grid.cols; let v = 0; for (const k of s.keys()) for (const d of [1, -1, n, -n]) if (s.has(k + d)) v++; return v / s.size; };
  const sparsi = [0, 50, 100].map((clusterPct) => vicini(fai([BASE, C], { clusterPct }), 1));
  check('omogenei: al 10% nessun punto tocca di lato un altro del suo colore; agglomerati: in media più di 2,5 vicini su 4; misti in mezzo',
    [sparsi[0] < 0.02, sparsi[1] > sparsi[0] + 0.1 && sparsi[1] < sparsi[2], sparsi[2] > 2.5], [true, true, true]);
  const quadranti = (e, i) => { const { cols, rows } = e.campo.grid, q = [0, 0, 0, 0]; for (const k of e.strati[i].keys()) q[(k % cols >= cols / 2 ? 1 : 0) + (Math.floor(k / cols) >= rows / 2 ? 2 : 0)]++; return q; };
  check('...omogenei vuol dire dappertutto: ogni quarto del pannello ha la sua parte, entro il 15%', quadranti(fai([BASE, C], { clusterPct: 0 }), 1).every((v) => Math.abs(v - 30) <= 4.5), true);
  const isole = (clusterMm) => { const e = fai([BASE, B], { clusterPct: 100, clusterMm }), s = e.strati[1], n = e.campo.grid.cols, visti = new Set(); let q = 0; for (const k of s.keys()) { if (visti.has(k)) continue; q++; const coda = [k]; visti.add(k); while (coda.length) { const x = coda.pop(); for (const d of [1, -1, n, -n]) if (s.has(x + d) && !visti.has(x + d)) { visti.add(x + d); coda.push(x + d); } } } return q; };
  check('agglomerati più grandi = meno macchie', isole(8) > isole(40), true);

  const chiavi = (e, i) => JSON.stringify([...e.strati[i].keys()].sort((a, b) => a - b));
  check('stessa variante = stesso disegno, un\'altra variante no; cambiare un colore non muove quelli prima',
    [chiavi(fai([BASE, A, B, C]), 2) === chiavi(e0, 2), chiavi(fai([BASE, A, B, C], { seed: 2 }), 1) === chiavi(e0, 1), chiavi(fai([BASE, A, B, { ...C, quota: 25 }]), 1) === chiavi(e0, 1), chiavi(fai([BASE, A, B, { ...C, quota: 25 }]), 2) === chiavi(e0, 2)], [true, false, true, true]);

  // ogni punto chiesto è cucito davvero: le due diagonali di ogni croce, a un quarto e a tre quarti, hanno filo sopra
  const distanza = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
  const mancanti = (e, i, strato, punto) => {
    const g = e.campo.grid, passo = g.cellH * (1 - (g.overlapPct ?? 0) / 100), tratti = new Map();
    const metti = (a, b) => { const k = Math.floor((a.x + b.x) / 2 / 10) + ',' + Math.floor((a.y + b.y) / 2 / 10); tratti.set(k, [...(tratti.get(k) ?? []), [a, b]]); };
    for (const pl of strato.polylines) for (let k = 1; k < pl.length; k++) metti(pl[k - 1], pl[k]);
    const vicino = (p) => { const cx = Math.floor(p.x / 10), cy = Math.floor(p.y / 10); for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const [a, b] of tratti.get(x + ',' + y) ?? []) if (distanza(p, a, b) < 0.02) return true; return false; };
    const celle = i === 0 ? Array.from({ length: g.cols * g.rows }, (_, k) => k).filter((k) => !e.campo.mask || e.campo.mask[k]) : [...e.strati[i].keys()];
    let manca = 0;
    for (const k of celle) { const x = e.campo.x0 + (k % g.cols) * g.cellW, y = e.campo.y0 + Math.floor(k / g.cols) * passo; for (const [u, v] of punto === 'v' ? [[0.125, 0.25], [0.375, 0.75], [0.625, 0.75], [0.875, 0.25]] : [[0.25, 0.25], [0.75, 0.75], [0.25, 0.75], [0.75, 0.25]]) if (!vicino({ x: x + u * g.cellW, y: y + v * g.cellH })) manca++; }
    return manca;
  };
  for (const [nome, p] of [['di serie', {}], ['omogenei, sovrapposti, righe sormontate del 30%', { clusterPct: 0, colorOverlapPct: 40, rowOverlapPct: 30 }], ['mai passaggi in vista', { clusterPct: 0, noVisible: true }], ['V, righe sormontate del 30%', { punto: 'v', rowOverlapPct: 30 }]]) {
    const { punto = 'cross', ...q } = p, e = fai([BASE, A, B, C].map((c) => ({ ...c, punto })), { panelWidthMm: 60, panelHeightMm: 45, ...q });
    check(`tutti i punti sono cuciti interi, base compresa (${nome})`, e.tracce.map((s, i) => mancanti(e, i, s, punto)), [0, 0, 0, 0]);
  }

  // i passaggi
  const una = fai([BASE, A], { panelWidthMm: 30, panelHeightMm: 30 }, { colori: [BASE, col('#111111', 0)], ritocchi: new Map([[rg.rcrChiave(4, 5), [{ stitch: 'cross', color: 1 }]]]) });
  const X = una.tracce[1].polylines;
  check('una croce da sola è un filo solo: fra le due diagonali passa dal centro, sulle stanghette, senza salto e senza filo in vista',
    [X.length, X[0].length, X[0].every((p) => Math.abs(Math.abs(p.x - 16.5) - Math.abs(p.y - 13.5)) < 1e-6), una.salti, una.inVistaMm], [1, 5, true, 0, 0]);
  // (Lorenzo, 2026-12-16: «non stai gestendo i passaggi, sono tutti salti lunghi, deve muoversi sulle V ma ricamare per aree il più possibile»)
  const fuoriStrada = (e) => { const g = e.campo.grid; let mm = 0; for (const s of e.tracce) for (const pl of s.polylines) for (let k = 1; k < pl.length; k++) { const dx = Math.abs(pl[k].x - pl[k - 1].x) / g.cellW, dy = Math.abs(pl[k].y - pl[k - 1].y) / g.cellH; if (Math.abs(dx - dy) > 1e-6) mm += Math.hypot(dx * g.cellW, dy * g.cellH); } return Math.round(mm); };
  for (const clusterPct of [0, 50, 100]) {
    const e = fai([BASE, A, B, C], { clusterPct });
    check(`di serie nessun salto, e coi punti a croce tutto il filo dei colori sta sulle stanghette (agglomerati ${clusterPct})`, [e.salti, fuoriStrada({ ...e, tracce: e.tracce.slice(1) }), e.inVistaMm > 0], [0, 0, true]);
  }
  // (Lorenzo, 2026-12-16: «i passaggi sono orizzontali o verticali, evitiamoli se sono in vista, inseriamo delle V»)
  const dritti = (e) => { let mm = 0; for (const s of e.tracce) for (const pl of s.polylines) for (let k = 1; k < pl.length; k++) { const dx = Math.abs(pl[k].x - pl[k - 1].x), dy = Math.abs(pl[k].y - pl[k - 1].y); if (dx < 1e-6 || dy < 1e-6) mm += dx + dy; } return Math.round(mm); };
  for (const punto of ['v', 'lambda']) for (const rowOverlapPct of [0, 35]) for (const passate of [1, 2, 3]) {
    const e = fai([BASE, A, B, C].map((c) => ({ ...c, punto, passate })), { rowOverlapPct, cellHeightMm: 5 });
    check(`${punto === 'v' ? 'V' : 'Λ'}, righe sormontate del ${rowOverlapPct}%, ${passate} passate: nessun tratto orizzontale o verticale, nessun salto`, [dritti(e), e.salti], [0, 0]);
  }
  // due V nella stessa colonna, quattro righe più giù: in mezzo altre V, lì sotto o nella colonna accanto, con le passate del colore
  const pila = fai([BASE, col('#111111', 0, { passate: 3 })].map((c) => ({ ...c, punto: 'v' })), { cellHeightMm: 5, rowOverlapPct: 30 }, { ritocchi: new Map([3, 7].map((r) => [rg.rcrChiave(r, 10), [{ stitch: 'v', color: 1 }]])) });
  const inMezzo = pila.tracce[1].polylines[0].filter((q) => q.y > 3 * 3.5 + 5.1 && q.y < 7 * 3.5 - 0.1), lati = new Set(inMezzo.map((q) => Math.round(q.x * 10) / 10));
  check('da una V a quella quattro righe sotto: si scende con altre V, senza allontanarsi di più di una colonna, cucite 3 volte', [pila.tracce[1].polylines.length, [...lati].every((v) => v >= 26.9 && v <= 36.1), lati.size > 2, lungo(pila.tracce[1]) > 3 * pila.inVistaMm], [1, true, true, true]);
  const mai = fai([BASE, A, B, C], { noVisible: true });
  check('«mai passaggi in vista»: 0 mm in vista, e dove il filo non è coperto si salta', [mai.inVistaMm, mai.salti > 20], [0, true]);
  // la zona di lavoro (Lorenzo, 2026-12-18: «evitare che il ricamo torni su aree già ricamate troppe volte, ma finisca tutti
  // i punti vicini e poi si sposti»): quante volte l'ago rientra in un quadretto di 10 mm dopo aver cucito altrove 150 mm
  const ritorni = (e) => { let n = 0; for (const s of e.tracce.slice(1)) { const ultimo = new Map(); let filo = 0; for (const pl of s.polylines) pl.forEach((q, k) => { if (k) filo += Math.hypot(q.x - pl[k - 1].x, q.y - pl[k - 1].y); const t = Math.floor(q.x / 10) + ',' + Math.floor(q.y / 10), u = ultimo.get(t); if (u !== undefined && filo - u > 150) n++; ultimo.set(t, filo); }); } return n; };
  for (const [punto, ov, h] of [['v', 40, 5], ['cross', 0, 3]]) {
    const z = (zoneMm) => fai([BASE, col('#111111', 40, { punto }), col('#222222', 15, { punto })], { panelWidthMm: 150, panelHeightMm: 150, cellHeightMm: h, rowOverlapPct: ov, clusterPct: 0, zoneMm });
    const intere = z(0), zone = z(12);
    check(`zona di lavoro 12 mm (${punto}, punti sparsi): il filo torna dove ha già cucito almeno un terzo di volte in meno, senza salti e senza più filo`,
      [ritorni(zone) < ritorni(intere) * 0.67, zone.salti, lungo(zone.tracce[1]) <= lungo(intere.tracce[1]) * 1.02], [true, 0, true]);
  }
  check('«passaggio più lungo» a 0: si salta invece di farsi vedere', [fai([BASE, A, B, C], { maxTravelMm: 0 }).inVistaMm, fai([BASE, A, B, C], { maxTravelMm: 0 }).salti > 20], [0, true]);
  // quattro macchie di 4 × 4 ai quattro angoli: si finisce ognuna prima di andare alla vicina
  const macchie = new Map(), angoli = [[3, 3], [3, 33], [23, 3], [23, 33]];
  for (const [r, c] of angoli) for (let i = 0; i < 16; i++) macchie.set(rg.rcrChiave(r + (i >> 2), c + (i % 4)), [{ stitch: 'cross', color: 1 }]);
  const quattro = fai([BASE, col('#111111', 0)], {}, { ritocchi: macchie }), visite = [];
  for (const q of quattro.tracce[1].polylines[0]) { const m = angoli.findIndex(([r, c]) => q.x > c * 3 + 0.1 && q.x < (c + 4) * 3 - 0.1 && q.y > r * 3 + 0.1 && q.y < (r + 4) * 3 - 0.1); if (m >= 0 && visite[visite.length - 1] !== m) visite.push(m); }
  check('per aree: quattro macchie, quattro visite, un filo solo, e in vista solo la strada più corta fra vicine', [quattro.tracce[1].polylines.length, visite.length, quattro.inVistaMm < 1.1 * (16 + 26 + 16) * 3 * Math.SQRT2], [1, 4, true]);
  const giro = [rett(0, 0, 120, 90, '#000000'), rett(30, 15, 60, 75.5, '#ff0000')];
  const aggira = fai([BASE, col('#111111', 0)], { maxTravelMm: 300 }, { contorni: giro, ruoli: { '#000000': 'outline', '#ff0000': 'void' }, ritocchi: new Map([[rg.rcrChiave(25, 2), [{ stitch: 'cross', color: 1 }]], [rg.rcrChiave(25, 37), [{ stitch: 'cross', color: 1 }]]]) });
  check('un\'area vuota si aggira, non si attraversa', [aggira.tracce[1].polylines.length, aggira.tracce[1].polylines.flat().some((q) => q.x > 30.1 && q.x < 89.9 && q.y > 15.1)], [1, false]);
  check('la base a croci è un filo solo, dall\'alto in basso senza salti', fai([BASE]).tracce.map((s) => s.polylines.length), [1]);
  check('ogni salto porta il taglio', mai.tracce.every((s) => s.trims.length === s.polylines.length && s.trims.slice(1).every(Boolean)), true);
  const tre = fai([BASE, { ...A, passate: 3 }]);
  const soloCroci = 360 * 2 * Math.hypot(3, 3);
  check('le passate si scelgono per colore: con 3 passate ogni diagonale ha 3 fili (più i passaggi), e la base non cambia', [lungo(tre.tracce[1]) > 3 * soloCroci && lungo(tre.tracce[1]) < 5 * soloCroci, Math.abs(lungo(tre.tracce[0]) - lungo(fai([BASE, A]).tracce[0])) < 1e-6], [true, true]);
  check('un colore spento non si esporta, anche se è la base', [fai([BASE, { ...A, spento: true }, B]).tracce.map((s) => s.id), fai([{ ...BASE, spento: true }, A]).tracce.map((s) => s.id)], [['base', 'colore-3'], ['colore-2']]);

  // la forma
  const contorni = [rett(10, 20, 90, 60, '#000000'), rett(40, 35, 30, 30, '#ff0000'), rett(10, 65, 90, 15, '#0000ff')];
  const pezzo = fai([{ ...BASE, passate: 2 }, { ...A, passate: 2 }], {}, { contorni, ruoli: { '#000000': 'outline', '#ff0000': 'void', '#0000ff': 'relief' } });
  const punti = pezzo.tracce.flatMap((s) => s.polylines.flat());
  check('sul contorno: 600 riquadri meno i 100 dell\'area vuota, nelle coordinate del file, niente dentro il vuoto',
    [pezzo.celle, pezzo.strati[1].size, Math.min(...punti.map((p) => p.x)) >= 10 - 1e-6, Math.max(...punti.map((p) => p.y)) <= 80 + 1e-6, punti.some((p) => p.x > 41 && p.x < 69 && p.y > 36 && p.y < 64)], [500, 150, true, true, false]);
  const soloVuoto = fai([BASE], { panelWidthMm: 60, panelHeightMm: 60 }, { contorni: [contorni[1]], ruoli: { '#ff0000': 'void' } });
  check('senza perimetro: il pannello centrato sul disegno, meno l\'area vuota', [soloVuoto.celle, soloVuoto.campo.x0, soloVuoto.campo.y0], [300, 25, 20]);
  const aperto = { ...contorni[0], closed: false, points: [...contorni[0].points, contorni[0].points[0]] };
  check('un contorno che il DXF lascia «aperto» col capo sopra l\'inizio vale come chiuso', fai([BASE], {}, { contorni: [aperto], ruoli: { '#000000': 'outline' } }).celle, 600);

  // i ritocchi
  const g = e0.campo.grid, libera = [...Array(1200).keys()].find((k) => !e0.strati.some((s) => s.has(k))), presa = [...e0.strati[1].keys()][0];
  const k = (q) => rg.rcrChiave(Math.floor(q / g.cols), q % g.cols);
  const rit = new Map([[k(libera), [{ stitch: 'v', color: 2 }]], [k(presa), []]]);
  const conRit = fai([BASE, A, B, C], {}, { ritocchi: rit });
  check('pennello e gomma: il punto messo c\'è, quello tolto no, gli altri restano', [conRit.strati[2].get(libera), conRit.strati[1].has(presa), conRit.strati.map((s) => s.size)], [{ stitch: 'v', color: 2 }, false, [0, 359, 241, 120]]);
  const altra = fai([BASE, A, B, C], { seed: 9 }, { ritocchi: rit });
  check('...e restano anche con un\'altra variante', [altra.strati[2].has(libera), altra.strati.some((s) => s.has(presa))], [true, false]);
  const due = fai([BASE, A, B, C], {}, { ritocchi: new Map([[k(libera), [{ stitch: 'cross', color: 1 }, { stitch: 'v', color: 3 }]]]) });
  check('...«aggiungi sopra»: due colori nello stesso riquadro, ognuno nel suo ago', [due.strati[1].has(libera), due.strati[3].get(libera).stitch], [true, 'v']);
  const fine = rg.rcrCampo({ contorni: [], ruoli: {}, params: { ...P, panelWidthMm: 120, panelHeightMm: 90, cellWidthMm: 1.5, cellHeightMm: 1.5 } });
  const r5 = new Map([[rg.rcrChiave(4, 7), [{ stitch: 'cross', color: 1 }]]]);
  const portati = rg.rcrRiporta(e0.campo, fine, r5);
  check('riquadri a metà: un ritocco diventa i 4 riquadri che stanno nello stesso posto', [...portati.keys()].sort((a, b) => a - b), [rg.rcrChiave(8, 14), rg.rcrChiave(8, 15), rg.rcrChiave(9, 14), rg.rcrChiave(9, 15)]);
  check('tolto un colore, i suoi ritocchi lasciano la base e gli altri seguono il posto nuovo',
    [...rg.rcrRinumera(new Map([[1, [{ stitch: 'v', color: 1 }, { stitch: 'v', color: 2 }]], [2, [{ stitch: 'v', color: 1 }]]]), (i) => [0, -1, 1][i])], [[1, [{ stitch: 'v', color: 1 }]], [2, []]]);

  // i file
  const lavoro = { contorni, ruoli: { '#000000': 'outline', '#ff0000': 'void', '#0000ff': '' }, colori: [BASE, { ...A, spento: true }, { ...B, sopra: true, passate: 2 }], base: 0, ritocchi: rit, params: { ...P, clusterPct: 80, noVisible: true, cellWidthMm: 2.5 } };
  const e1 = rg.rcrCostruisci(lavoro);
  const letto = rg.rcrLeggi(rg.readDstMetadata(rg.dstFromExportLayers(e1.tracce, { metadata: rg.rcrProgetto(lavoro) })));
  check('un DST si riapre com\'era: colori, forma, ritocchi e lo stesso ricamo', [letto.colori, [...letto.ritocchi], letto.params, JSON.stringify(rg.rcrCostruisci(letto).tracce) === JSON.stringify(e1.tracce)], [lavoro.colori, [...rit], lavoro.params, true]);
  const strano = rg.rcrLeggi({ rgProject: 'riempimento-croce', params: { cellWidthMm: -4, clusterPct: 900, seed: 'tre' }, colori: [{ colore: 'rosso' }, { colore: '#ABCDEF', quota: 500, punto: 'boh', passate: 0 }], base: 7 });
  check('un progetto salvato prima delle zone di lavoro si riapre com\'era, ad aree intere; uno nuovo ha 12 mm', [rg.rcrLeggi({ rgProject: 'riempimento-croce', params: { seed: 3 }, colori: [] }).params.zoneMm, rg.rcrLeggi({ rgProject: 'riempimento-croce', colori: [] }).params.zoneMm], [0, 12]);
  check('un file strano si riporta nei limiti; quello di un altro tool non si apre', [strano.params.cellWidthMm, strano.params.clusterPct, strano.params.seed, strano.colori, strano.base, rg.rcrLeggi({ rgProject: 'cross-stitch' })],
    [0.8, 100, 1, [{ colore: '#abcdef', quota: 100, punto: 'cross', passate: 1, sopra: false }], 0, null]);
}
