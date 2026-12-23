// CANNAGE RAFIA — LE AREE VUOTE (Lorenzo, 2026-12-15): «va inserita la possibilità di gestire le aree vuote con i
// passaggi sul bordo delle aree». Dentro non si cuce e non si passa, in nessuno stop; il filo gira sul bordo dalla parte
// più corta; senza aree vuote il programma è quello di prima. smoke.mjs lo chiama col suo bundle (`rg`) e il suo `check`.
import { readFileSync } from 'node:fs';

export function proveCannageVuoti(rg, check) {
  console.log('\ncannage-rafia — le aree vuote: niente filo dentro, i passaggi sul loro bordo');
  const leggi = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const presets = JSON.parse(leggi('../apps/pattern-grammar/src/presets.shared.json'));
  const MAGENTA = '#ff00aa';
  const carica = (nome, aree = []) => {
    const zone = rg.zoneDaModello(rg.parseImportedBoundarySource(leggi(`fixtures/${nome}`), nome, { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' }));
    const ruoli = {};
    for (const c of new Set(zone.map((z) => z.color))) {
      const r = rg.crContaRombi(zone, c), presi = Object.values(ruoli);
      ruoli[c] = r > 0 && !presi.includes('pattern1') ? 'pattern1' : r > 0 && !presi.includes('pattern2') ? 'pattern2' : '';
    }
    for (const points of aree) zone.push({ color: MAGENTA, points });
    if (aree.length) ruoli[MAGENTA] = 'vuoto';
    return { zone, linee: [], ruoli, basi: { ...rg.crBasiPredefinite }, presets, latiScelti: [] };
  };
  const params = (programma = {}) => ({
    params: rg.crValoriDa(rg.PARAMETRI_DAVANTI), stop: { ...rg.PARAMETRI_STOP }, basiParams: { ...rg.crBasiValori },
    cornice: rg.crValoriCornice(rg.PARAMETRI_CORNICE), programma: { ...rg.crProgrammaValori, ...programma }, bordatura: { ...rg.PARAMETRI_BORDATURA },
  });
  const fai = (ing, par = params()) => rg.crProgramma(ing, par).stop;
  const tondo = (x, y, r, n = 72) => Array.from({ length: n }, (_, k) => ({ x: x + r * Math.cos((k / n) * 2 * Math.PI), y: y + r * Math.sin((k / n) * 2 * Math.PI) }));

  // ---- le misure sul filo
  const dentro = (p, r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i].y > p.y) !== (r[j].y > p.y) && p.x < ((r[j].x - r[i].x) * (p.y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) d = !d; return d; };
  const dalLato = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y); };
  const dalBordo = (p, r) => Math.min(...r.map((a, i) => dalLato(p, a, r[(i + 1) % r.length])));
  const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
  const segmenti = (s) => s.blocchi.flatMap((b) => b.slice(1).map((q, i) => [b[i], q]));
  const salti = (s) => s.blocchi.slice(1).map((b, i) => [s.blocchi[i][s.blocchi[i].length - 1], b[0]]);
  const lungo = (s) => segmenti(s).reduce((t, [p, q]) => t + dist(p, q), 0);
  // i campioni ogni decimo di mm lungo un pezzo di filo
  const campioni = ([p, q]) => { const n = Math.max(1, Math.ceil(dist(p, q) / 0.1)); return Array.from({ length: n + 1 }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n })); };
  const vicini = (pezzi, aree, aria = 3) => {
    const xs = aree.flat().map((p) => p.x), ys = aree.flat().map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs) - aria, Math.max(...xs) + aria, Math.min(...ys) - aria, Math.max(...ys) + aria];
    return pezzi.filter(([p, q]) => Math.max(p.x, q.x) >= x0 && Math.min(p.x, q.x) <= x1 && Math.max(p.y, q.y) >= y0 && Math.min(p.y, q.y) <= y1);
  };
  /** mm di filo dentro le aree, coi salti. Con la distanza a 0 il filo sta sul bordo: conta da 0,15 mm in dentro, meno di mezzo filo. */
  const filoDentro = (s, aree) => vicini([...segmenti(s), ...salti(s)], aree).reduce((t, pq) => t + campioni(pq).filter((p) => aree.some((r) => dentro(p, r) && dalBordo(p, r) > 0.15)).length * 0.1, 0);
  /** mm di filo che camminano SUL bordo: a meno di 0,25 mm dalla distanza scelta, e non di traverso. */
  const sulBordo = (s, aree, d = 0.1) => vicini(segmenti(s), aree).filter(([p, q]) => [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, q]
    .every((m) => Math.abs(Math.min(...aree.map((r) => dalBordo(m, r))) - d) < 0.25)).reduce((t, [p, q]) => t + dist(p, q), 0);
  /** I pezzi ripassati (cordoncini, uncini, barre: non i passaggi), ognuno una volta sola. */
  const ripassati = (s) => {
    const m = new Map();
    for (const [p, q] of segmenti(s)) {
      const k = [p, q].map((z) => `${z.x.toFixed(2)},${z.y.toFixed(2)}`).sort().join(' '), v = m.get(k);
      if (v) v.n++; else m.set(k, { pq: [p, q], n: 1 });
    }
    return [...m.values()].filter((v) => v.n >= 3).map((v) => v.pq);
  };
  /** IL VARCO: mm di pezzi ripassati che senza l'area vuota c'erano, fuori dall'area ed entro 8 mm dal suo bordo, e ora non ci sono più. */
  const varco = (prima, ora, aree) => {
    const nuovi = vicini(ripassati(ora), aree, 12);
    return vicini(ripassati(prima), aree, 8).flatMap(campioni)
      .filter((p) => !aree.some((r) => dentro(p, r)) && Math.abs(Math.min(...aree.map((r) => dalBordo(p, r))) - 4.05) < 3.95)
      .filter((p) => !nuovi.some(([a, b]) => dalLato(p, a, b) <= 0.6)).length * 0.1;
  };
  const corti = (s) => segmenti(s).filter(([p, q]) => dist(p, q) < 0.499).length;
  const massimo = (s) => segmenti(s).reduce((m, [p, q]) => Math.max(m, dist(p, q)), 0);
  // l'impronta di uno stop: quanti tratti, quanti punti, quanto filo e dove sta (la somma delle coordinate)
  const impronta = (s) => [s.blocchi.length, s.punti, Math.round(lungo(s)), Math.round(s.blocchi.flat().reduce((t, p) => t + p.x, 0) / 10), Math.round(s.blocchi.flat().reduce((t, p) => t + p.y, 0) / 10)].join(' ');

  // ---- senza aree vuote è quello di prima: impronte prese su master (9193aaf) prima di scrivere le aree vuote
  const M = 'cannage-rafia-m3641-zone.svg', CURVO = 'cannage-rafia-curvo.svg';
  const prima = { [M]: fai(carica(M)), [CURVO]: fai(carica(CURVO)) };
  check('senza aree vuote il cannage dritto è identico a prima, stop per stop', prima[M].map(impronta), IMPRONTE_DRITTO);
  check('...e anche quello curvo', prima[CURVO].map(impronta), IMPRONTE_CURVO);
  check('...e la distanza dalle aree vuote da sola non sposta niente', fai(carica(M), params({ distanzaVuoti: 3 })).map(impronta), IMPRONTE_DRITTO);

  // ---- in ogni stop, sul dritto e sul curvo: niente filo dentro, niente tratti in più, punto minimo e massimo come prima
  const C = [[60, 50], [130, 50], [130, 70], [80, 70], [80, 95], [130, 95], [130, 115], [60, 115]].map(([x, y]) => ({ x, y }));
  const casi = [
    ['un tondo in mezzo', M, [tondo(98, 82, 30)]],
    ['una C (concava)', M, [C]],
    ['a cavallo del bordo del pezzo', M, [tondo(4, 82, 25)]],
    ['due accavallate e una piccola', M, [tondo(85, 82, 20), tondo(112, 82, 20), tondo(50, 130, 9)]],
    ['una striscia larga 2,5 mm', M, [[{ x: 60, y: 80 }, { x: 140, y: 88 }, { x: 140, y: 90.5 }, { x: 60, y: 82.5 }]]],
    ['due piccole dentro i rombi', M, [tondo(98, 82, 2.5, 24), tondo(60, 60, 5, 24)]],
    ['un tondo sul cartamodello curvo', CURVO, [tondo(150, 95, 20)]],
    ['una C sul cartamodello curvo', CURVO, [C.map((p) => ({ x: p.x + 60, y: p.y + 10 }))]],
  ];
  const esiti = {};
  for (const [nome, file, aree] of casi) {
    const s = esiti[nome] = fai(carica(file, aree));
    const p0 = prima[file];
    check(`${nome}: filo dentro l'area, stop per stop (mm; prima ${p0.map((x) => Math.round(filoDentro(x, aree))).join(' · ')})`, s.map((x) => Math.round(filoDentro(x, aree) * 10) / 10), [0, 0, 0, 0, 0, 0]);
    check(`...nessuno stacco in più, nessun punto corto in più, nessun punto oltre i 10 mm che prima non c'era`,
      [s.map((x) => x.blocchi.length), s.filter((x, i) => corti(x) > corti(p0[i])).length, s.filter((x, i) => massimo(x) > Math.max(10, massimo(p0[i])) + 0.01).length], [p0.map((x) => x.blocchi.length), 0, 0]);
    // Lorenzo, 2026-12-15: «anche a zero la cornice dei rombi rimane davvero troppo distante»
    const v = [4, 5].map((i) => varco(p0[i], s[i], aree));
    check(`...linee e cornice arrivano al bordo dell'area (varco ${v.map((x) => x.toFixed(1)).join(' e ')} mm; prima della correzione ${VARCO_PRIMA[nome].join(' e ')})`, v.map((x) => x <= 3), [true, true]);
  }

  // sugli spigoli di un vuoto il punto corto non si può togliere (il filo taglierebbe l'angolo): si allunga. Su master, in
  // queste posizioni, ne restavano fino a 0,36 mm (2026-12-16)
  const angoli = [[50, 6], [54.6, 8.2], [56.9, 9.3], [59.2, 10.4], [75.3, 18.1]].flatMap(([dx, dy]) => {
    const area = C.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    return fai(carica(CURVO, [area])).map((x, i) => [corti(x) - corti(prima[CURVO][i]), filoDentro(x, [area]) > 0.5 ? 1 : 0]);
  });
  check('una C in cinque posti diversi: nessun punto sotto 0,5 mm sugli spigoli, e niente filo dentro', angoli.filter(([a, b]) => a > 0 || b).length, 0);

  // l'ultimo punto di una base restava sotto 0,5 mm, perché la pulizia tiene sempre gli estremi: si toglie il penultimo (2026-12-16)
  const fine = (ss, n) => ss.find((s) => s.numero === n).blocchi.flat().at(-1);
  const obliquo = fai(carica('cannage-zone.svg')), davanti = fai(carica('cannage-rafia-m3641-davanti.svg'));
  check('nessun punto sotto 0,5 mm in nessuno stop, nemmeno il primo o l’ultimo: quattro cartamodelli interi e le aree vuote di qui sopra',
    [obliquo, davanti, prima[M], prima[CURVO], ...Object.values(esiti)].flatMap((ss) => ss.filter((s) => corti(s))).length, 0);
  check('...e la base finisce dove finiva', [[fine(obliquo, 3), 366.62, 263.76], [fine(davanti, 4), 440.76, 234.81], [fine(prima[CURVO], 3), 308.01, 154.25]].map(([p, x, y]) => dist(p, { x, y }) < 0.01), [true, true, true]);

  // ---- il giro
  const T = [tondo(98, 82, 30)], giroT = 2 * Math.PI * 30.1;
  const t = esiti['un tondo in mezzo'];
  console.log(`   (filo sul bordo del tondo, giro intero ${giroT.toFixed(0)} mm: ${t.map((x) => `${x.numero}) ${sulBordo(x, T).toFixed(0)}`).join(' · ')})`);
  check('la griglia gira sul bordo, dalla parte più corta: 8 passaggi, mai mezzo giro', [sulBordo(t[1], T) > 150, sulBordo(t[1], T) < 8 * giroT / 2 * 0.6], [true, true]);
  check('le linee girano attorno al tondo due volte in tutto, non una per linea: quello che sta oltre si cuce insieme',
    [sulBordo(t[4], T) > giroT * 0.4, sulBordo(t[4], T) < giroT * 1.6], [true, true]);
  check('la cornice passa sul bordo dove le accorcia la strada, mai avanti e indietro a ogni uncino', sulBordo(t[5], T) < giroT * 0.5, true);

  // dove un braccio del vuoto finisce in mezzo a un rombo: quante volte il filo gli passa davanti alla punta
  // (un uncino ripassato avanti e indietro sullo stesso pezzo conta una volta: è ricamo, non un passaggio)
  const senzaRipassi = (s) => segmenti(s).filter(([p, q], i, t) => !(i && dist(p, t[i - 1][1]) < 0.01 && dist(q, t[i - 1][0]) < 0.01));
  const inPunta = (s, x, y) => senzaRipassi(s).filter(([p, q]) => (p.y < y) !== (q.y < y) && Math.abs(p.x + ((q.x - p.x) * (y - p.y)) / (q.y - p.y) - x) < 0.2).length;
  const punte = (nome, dx, dy) => esiti[nome].flatMap((s) => [inPunta(s, 130.1 + dx, 60 + dy), inPunta(s, 130.1 + dx, 105 + dy)]);
  const passate = [...punte('una C (concava)', 0, 0), ...punte('una C sul cartamodello curvo', 60, 10)];
  console.log(`   (passate davanti alle punte della C, stop per stop: ${passate.join(' ')}; con un giro per colonna la base ne faceva 24)`);
  check('attorno alla punta di un vuoto il filo passa poche volte anche nelle basi: prima una parte, poi un giro, poi l’altra', Math.max(...passate) <= 5, true);

  // ---- le basi restano in fase: lontano dal vuoto i punti sono gli stessi di prima
  const chiave = (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  const uguali = (a, b, aree, aria) => {
    const c = new Set(b.blocchi.flat().map(chiave));
    const qui = a.blocchi.flat().filter((p) => !aree.some((r) => dentro(p, r) || dalBordo(p, r) < aria));
    return qui.filter((p) => c.has(chiave(p))).length / qui.length;
  };
  check('le basi: a più di 4 mm dal vuoto oltre il 97% dei punti è dov’era (i rombi tagliati restano in fase coi vicini)',
    [2, 3].map((i) => uguali(prima[M][i], t[i], T, 4) > 0.97), [true, true]);

  // ---- la distanza dal bordo
  check('la distanza dalle aree vuote di serie è 0 (Lorenzo, 2026-12-15)', rg.crProgrammaValori.distanzaVuoti, 0);
  const vicinissimo = (s, aree) => Math.min(...vicini(segmenti(s), aree).flatMap(campioni).map((p) => Math.min(...aree.map((r) => (dentro(p, r) ? -1 : 1) * dalBordo(p, r)))));
  const conDistanza = (d) => fai(carica(M, T), params({ distanzaVuoti: d })).slice(1).map((s) => vicinissimo(s, T));
  check('distanza 2 mm: nessuno stop si avvicina più di 1,2 mm (una corda può tagliare la curva); 0 mm: si sta sul filo del bordo, mai dentro',
    [Math.min(...conDistanza(2)) > 1.2, Math.min(...conDistanza(0)) > -0.02, Math.min(...conDistanza(0)) < 0.3], [true, true, true]);

  // ---- i rombi colorati come area vuota, e un foro che nessuno ha segnato
  const rombi = (() => {
    const ing = carica(M);
    const centro = (z) => { const n = z.points.length - 1; return z.points.slice(0, n).reduce((s, p) => ({ x: s.x + p.x / n, y: s.y + p.y / n }), { x: 0, y: 0 }); };
    const tolte = ing.zone.filter((z) => dentro(centro(z), T[0]));
    const resto = ing.zone.filter((z) => !tolte.includes(z));
    return { aree: tolte.map((z) => z.points), vuoti: { ...ing, zone: [...resto, ...tolte.map((z) => ({ ...z, color: MAGENTA }))], ruoli: { ...ing.ruoli, [MAGENTA]: 'vuoto' } }, foro: { ...ing, zone: resto } };
  })();
  const r = fai(rombi.vuoti), f = fai(rombi.foro);
  check('quattro rombi colorati «Area vuota»: il pezzo resta uno, un tratto per stop, contorno come prima e niente filo dentro',
    [rombi.aree.length, r.map((s) => s.blocchi.length), impronta(r[0]), r.map((s) => Math.round(filoDentro(s, rombi.aree)))], [4, [1, 1, 1, 1, 1, 1], impronta(prima[M][0]), [0, 0, 0, 0, 0, 0]]);
  console.log(`   (gli stessi rombi solo tolti dal disegno, senza ruolo: filo dentro ${f.map((s) => filoDentro(s, rombi.aree).toFixed(0)).join(' · ')} mm)`);
  check('gli stessi quattro rombi solo tolti dal disegno, senza ruolo: come prima linee e cornice ci passano sopra (il ruolo serve)', f.slice(4).map((s) => filoDentro(s, rombi.aree) > 20), [true, true]);

  // ---- la bordatura e le termogarze: si fermano sul vuoto
  const B = [tondo(4, 82, 25)];
  const ing = carica(M, B);
  ing.latiScelti = rg.crLati(ing).map((l) => ({ ...l.chiave, passaggio: 'doppia' }));
  const conTg = params(); conTg.params.termogarze = true;
  const b = fai(ing, conTg);
  check('la bordatura (stop 7-10) e le termogarze con un vuoto sul bordo del pezzo: dieci stop, niente filo dentro', [b.length, b.map((s) => Math.round(filoDentro(s, B)))], [10, Array(10).fill(0)]);

  // ---- il taglio di un poligono (core): pezzi, buchi, niente
  const area = (p) => Math.abs(p.reduce((s, a, i) => { const q = p[(i + 1) % p.length]; return s + a.x * q.y - q.x * a.y; }, 0) / 2);
  const Q = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  const rett = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
  const pezzi = (c) => rg.polygonDifference(Q, c).map((p) => Math.round(area(p) * 100) / 100).sort((m, n) => m - n);
  check('polygonDifference: un morso, una striscia che taglia in due, un angolo, tutto coperto, un buco, lontano',
    [pezzi(rett(-1, 3, 4, 4)), pezzi(rett(4, -1, 2, 12)), pezzi(rett(7, 7, 9, 9)), pezzi(rett(-1, -1, 12, 12)), pezzi(rett(4, 4, 2, 2)), pezzi(rett(50, 50, 2, 2))], [[88], [40, 40], [91], [], [100], [100]]);
  check('...e il verso dei due contorni non conta', [rg.polygonDifference([...Q].reverse(), rett(4, -1, 2, 12)).map(area).sort(), rg.polygonDifference(Q, rett(4, -1, 2, 12).reverse()).map(area).sort()], [[40, 40], [40, 40]]);

  // ---- il pannello
  const tool = leggi('../apps/cannage-rafia/src/tool.ts');
  check('il ruolo si sceglie dalla tinta con lo stesso nome del Generatore, e i fori di Stilista lo prendono da soli',
    [tool.includes("['vuoto', 'Area vuota (non ricamare)']"), leggi('../apps/pattern-grammar/src/tool.ts').includes("['vuoto', 'Area vuota (non ricamare)']"), tool.includes("ruoli[fori] = 'vuoto'"), tool.includes("fori: 'esclusi'")], [true, true, true, false]);
}

// mm di linee e di cornice che mancavano vicino al bordo prima che il ricamo ci arrivasse (commit 3f88715, distanza 0)
const VARCO_PRIMA = {
  'un tondo in mezzo': [26, 61], 'una C (concava)': [69, 146], 'a cavallo del bordo del pezzo': [1, 81], 'due accavallate e una piccola': [4, 82],
  'una striscia larga 2,5 mm': [47, 38], 'due piccole dentro i rombi': [3, 25], 'un tondo sul cartamodello curvo': [6, 46], 'una C sul cartamodello curvo': [42, 99],
};
// per stop: tratti, punti, mm di filo, somma delle x e delle y dei punti (in cm)
const IMPRONTE_DRITTO = ['1 178 706 1758 1468', '1 796 2818 7470 6412', '1 30686 66745 302366 254201', '1 41519 105711 411099 342931', '1 18310 61612 180199 151375', '1 19316 66056 191203 159533'];
// stop 4 del curvo rifatto il 2026-12-23: un passaggio tirava dritto fuori dal pezzo, ora segue il bordo (passaggi-zone.mjs)
const IMPRONTE_CURVO = ['2 428 1165 6404 4389', '1 946 2960 14913 9235', '1 54551 119807 871329 489627', '1 60456 155747 972296 533871', '1 13116 67678 206410 121727', '1 11137 61211 178537 101310'];
