// CANNAGE RAFIA — GLI STOP DIVISI PER IL CAMBIO SPOLINA (Lorenzo, 2026-12-15): i punti assegnati sono un massimo, «il
// sistema deve poter tagliare le righe orizzontali ma sempre finire comunque l'unità oggetto, che sia il rombo, la cornice o
// una riga. Niente fermature ma scarichi». Spento, il programma è quello di prima (le impronte le guarda cannage-vuoti.mjs).
// smoke.mjs lo chiama col suo bundle (`rg`) e il suo `check`.
import { readFileSync } from 'node:fs';

export function proveCannageSpoline(rg, check) {
  console.log('\ncannage-rafia — gli stop divisi per il cambio spolina: sempre a oggetto finito, con gli scarichi');
  const leggi = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const presets = JSON.parse(leggi('../apps/pattern-grammar/src/presets.shared.json'));
  const carica = (nome, aree = []) => {
    const zone = rg.zoneDaModello(rg.parseImportedBoundarySource(leggi(`fixtures/${nome}`), nome, { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' }));
    const ruoli = {};
    for (const c of new Set(zone.map((z) => z.color))) {
      const r = rg.crContaRombi(zone, c), presi = Object.values(ruoli);
      ruoli[c] = r > 0 && !presi.includes('pattern1') ? 'pattern1' : r > 0 && !presi.includes('pattern2') ? 'pattern2' : '';
    }
    for (const points of aree) zone.push({ color: '#ff00aa', points });
    if (aree.length) ruoli['#ff00aa'] = 'vuoto';
    return { zone, linee: [], ruoli, basi: { ...rg.crBasiPredefinite }, presets, latiScelti: [] };
  };
  const params = (programma = {}) => ({
    params: rg.crValoriDa(rg.PARAMETRI_DAVANTI), stop: { ...rg.PARAMETRI_STOP }, basiParams: { ...rg.crBasiValori },
    cornice: rg.crValoriCornice(rg.PARAMETRI_CORNICE), programma: { ...rg.crProgrammaValori, ...programma }, bordatura: { ...rg.PARAMETRI_BORDATURA },
  });
  const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
  const lungo = (s) => s.blocchi.reduce((t, b) => t + b.slice(1).reduce((u, q, i) => u + dist(b[i], q), 0), 0);
  const fine = (s) => s.blocchi.at(-1).at(-1);
  const di = (stop, n) => stop.filter((s) => s.numero === n);
  const chiavi = (stop) => {
    const m = new Map();
    for (const s of stop) for (const b of s.blocchi) for (let i = 1; i < b.length; i++) {
      const k = [b[i - 1], b[i]].map((z) => `${z.x.toFixed(2)},${z.y.toFixed(2)}`).sort().join(' ');
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  };
  const lati = (ing) => { const xs = ing.zone.flatMap((z) => z.points.map((p) => p.x)); return [Math.min(...xs), Math.max(...xs)]; };

  const dalLato = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y); };
  const dalFilo = (p, blocchi) => Math.min(...blocchi.map((b) => b.reduce((m, q, i) => (i && Math.abs(q.x - p.x) < 15 && Math.abs(q.y - p.y) < 15 ? Math.min(m, dalLato(p, b[i - 1], q)) : m), 99)));
  const dalBordo = (z, p) => Math.min(...z.points.map((a, i) => dalLato(p, a, z.points[(i + 1) % z.points.length])));

  // ---- come si raggruppano gli oggetti
  check('raggruppaOggetti: meno pezzi possibile, e a parità i più simili', rg.raggruppaOggetti([10, 10, 10, 10], [0, 0, 0], 30), [[0, 1], [2, 3]]);
  check('...contano anche i passaggi fra un oggetto e l’altro', rg.raggruppaOggetti([10, 10], [1], 20), [[0, 0], [1, 1]]);
  check('...un oggetto più lungo del massimo resta intero e da solo', rg.raggruppaOggetti([5, 40, 5, 5], [0, 0, 0], 20), [[0, 0], [1, 1], [2, 3]]);
  check('...a parità di pezzi si ferma a fine riga', rg.raggruppaOggetti([10, 10, 10, 10], [0, 0, 0], 30, (i) => i === 0), [[0, 0], [1, 3]]);
  check('...ma non fa un pezzo in più per arrivarci', rg.raggruppaOggetti([10, 10, 10, 10], [0, 0, 0], 20, (i) => i === 0), [[0, 1], [2, 3]]);

  // ---- lo scarico sul bordo di un rombo: 1 cm a punti di 2 mm, dal verso dove conviene
  const rombo = [{ x: 0, y: -20 }, { x: 20, y: 0 }, { x: 0, y: 20 }, { x: -20, y: 0 }], punta = { x: 20, y: 0 };
  const giu = rg.crScarico(rombo, punta), su = rg.crScarico(rombo, punta, (p) => p.y > 0);
  check('scaricoSulBordo: 5 punti, 1 cm, sul lato del rombo', [giu.length, Math.round(dist(punta, giu.at(-1)) * 100) / 100, giu.every((p) => Math.abs(p.x + p.y - 20) < 1e-9)], [5, 10, true]);
  check('...e va dall’altra parte se lì non conviene (il bordo del pezzo, un’area vuota)', [giu.at(-1).y > 0, su.at(-1).y < 0, su.length], [true, true, 5]);

  // ---- il davanti vero coi 25.000 di serie: un massimo, non una media
  const davanti = carica('cannage-rafia-m3641-davanti.svg'), [X0, X1] = lati(davanti);
  const memoria = rg.crMemoria(); // le basi una volta sola per tutte le misure
  const intero = rg.crProgramma(davanti, params(), memoria);
  check('spento di serie: sei stop interi', [rg.crProgrammaValori.dividiSpolina, rg.crProgrammaValori.puntiSpolina, intero.stop.length, intero.stop.some((s) => s.parte)], [false, 25000, 6, false]);
  const curvo = carica('cannage-rafia-curvo.svg'), C = rg.crProgramma(curvo, params({ dividiSpolina: true })).stop;
  const diviso = rg.crProgramma(davanti, params({ dividiSpolina: true }), memoria), D = diviso.stop;
  check('acceso: 20 stop (contorno e griglia interi), nessun avviso in più', [[1, 2, 3, 4, 5, 6].map((n) => di(D, n).length), diviso.avvisi.length], [[1, 1, 5, 7, 3, 3], intero.avvisi.length]);
  for (const massimo of [25000, 20000, 8000]) {
    const r = massimo === 25000 ? diviso : rg.crProgramma(davanti, params({ dividiSpolina: true, puntiSpolina: massimo }), memoria);
    check(`${massimo} punti: nessuno stop li supera, scarichi compresi`, [r.stop.filter((s) => s.blocchi.reduce((t, b) => t + b.length - 1, 0) > massimo).length, r.avvisi.length], [0, intero.avvisi.length]);
  }
  const avanti = rg.crProgramma(davanti, params({ dividiSpolina: true, puntiSpolina: 2000 }), memoria);
  check('un oggetto che da solo non ci sta resta intero, e il programma lo dice', avanti.avvisi.some((a) => a.includes('lasciati interi') && a.includes('stop 4') && !a.includes('stop 3')), true);

  // ---- sempre a oggetto finito
  const inMezzo = (s) => Math.min(fine(s).x - X0, X1 - fine(s).x) > 25;
  check('basi e cornice si fermano anche in mezzo a una riga', [3, 4, 6].map((n) => di(D, n).slice(0, -1).some(inMezzo)), [true, true, true]);
  for (const n of [3, 4]) {
    // ogni rombo della tinta ha il suo ricamo in un pezzo solo: gli altri al più ne sfiorano il bordo
    const colore = Object.entries(davanti.ruoli).find(([, r]) => r === `pattern${n - 2}`)[0], rombi = davanti.zone.filter((z) => z.color === colore);
    const nelRombo = (z, p) => z.points.reduce((d, a, i) => { const b = z.points[(i + 1) % z.points.length]; return (a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !d : d; }, false) && dalBordo(z, p) > 0.6;
    const spezzati = rombi.filter((z) => di(D, n).filter((s) => s.blocchi.some((b) => b.some((p) => nelRombo(z, p)))).length > 1).length;
    check(`stop ${n}: nessun rombo è cucito a metà fra due stop`, [rombi.length > 70, spezzati], [true, 0]);
  }
  check('le linee si fermano sul bordo sinistro: ogni linea va e torna', di(D, 5).slice(0, -1).every((s) => fine(s).x < X0 + 1), true);
  // due stop vicini non hanno ricamo (ripassato) sulla stessa linea
  const cordoncini = (s) => { const m = new Map(); for (const b of s.blocchi) b.forEach((p, i) => { if (i && Math.abs(p.y - b[i - 1].y) < 0.01 && dist(p, b[i - 1]) > 2) m.set(p.y.toFixed(1), (m.get(p.y.toFixed(1)) ?? 0) + 1); }); return [...m].filter(([, n]) => n > 200).map(([y]) => y); };
  const righeLinee = di(D, 5).map(cordoncini);
  check('...e nessuna linea è cucita a metà fra due stop', [righeLinee.flat().length > 20, righeLinee.flat().length - new Set(righeLinee.flat()).size], [true, 0]);

  // ---- gli scarichi: 1 cm a impunture prima di fermarsi e alla ripartenza, dove il ricamo dopo li copre
  const mm = (b) => b.slice(1).reduce((t, q, i) => t + dist(b[i], q), 0);
  const stacco = (s) => s.blocchi.at(-1).slice(-6), attacco = (s) => s.blocchi[0].slice(0, 6);
  const impunture = (b) => b.slice(1).every((q, i) => dist(b[i], q) < 2.6);
  for (const n of [3, 4, 5, 6]) {
    const pezzi = di(D, n), tagli = pezzi.slice(0, -1).map((s, i) => [stacco(s), attacco(pezzi[i + 1])]);
    check(`stop ${n}: a ogni cambio uno scarico di 1 cm prima e uno dopo`, [tagli.length > 1, tagli.flat().every((b) => impunture(b) && mm(b) > 8.5 && mm(b) < 11)], [true, true]);
  }
  const sulBordo = (p) => Math.min(p.x - X0, X1 - p.x) < 2;
  const scoperti = (n, misura) => di(D, n).flatMap((s, i, pezzi) => {
    const k = D.indexOf(s), dopo = D.slice(k + 1).flatMap((q) => q.blocchi), qui = [s.blocchi[0].slice(7), ...s.blocchi.slice(1)];
    return [...attacco(s).map((p) => [p, [...qui, ...dopo]]), ...(n === 6 && i === pezzi.length - 1 ? [] : stacco(s).map((p) => [p, dopo]))];
  }).filter(([p, filo]) => !sulBordo(p) && dalFilo(p, filo) > misura).length;
  check('nelle basi e nella cornice il ricamo cucito dopo passa sopra ogni scarico (a meno di 1,6 mm da ogni suo punto)', [3, 4, 6].map((n) => scoperti(n, 1.6)), [0, 0, 0]);
  check('gli scarichi delle basi camminano sul bordo dei rombi', [3, 4].every((n) => di(D, n).every((s) => [...attacco(s), ...stacco(s)].every((p) => davanti.zone.some((z) => dalBordo(z, p) < 0.5)))), true);
  check('quelli delle linee stanno sul bordo del pezzo', di(D, 5).slice(0, -1).every((s) => stacco(s).slice(1).every((p) => Math.abs(p.x - X0) < 0.3)), true);

  // la fine della cornice: dopo non c'è più cornice, quindi lo scarico va sul bordo, e finché è dentro sta sul lato del rombo
  for (const [nome, ing, stop] of [['davanti', davanti, D], ['curvo', curvo, C]]) {
    const filo = di(stop, 6).at(-1).blocchi.at(-1), bordo = rg.crBordo(ing), lontano = (p) => Math.min(...ing.zone.map((z) => dalBordo(z, p)));
    const ultimi = filo.slice(-5), inizio = filo.length - 1 - filo.slice().reverse().findIndex((p) => bordo.distanza(p) > 0.3);
    check(`${nome}: la cornice finisce con 1 cm sul bordo del pezzo`, [ultimi.every((p) => Math.abs(bordo.distanza(p)) < 0.3), impunture(filo.slice(-6)), Math.abs(mm(filo.slice(-6)) - 9.5) < 1], [true, true, true]);
    check('...e ci arriva camminando sul lato del rombo', [filo.slice(inizio - 1, inizio + 1).every((p) => lontano(p) < 0.5), filo.length - inizio < 8], [true, true]);
  }

  // ---- non si perde ricamo: il ripassato c'è tutto, cambia solo il filo dei passaggi
  for (const n of [5, 6]) {
    const pezzi = di(D, n), prima = chiavi(di(intero.stop, n)), dopo = chiavi(pezzi), persi = [...prima].filter(([k, q]) => q > 2 && (dopo.get(k) ?? 0) < q - 1).length;
    check(`stop ${n}: il ricamo c’è tutto`, [persi, prima.size > 1000], [0, true]);
  }
  const latiRombi = davanti.zone.flatMap((z) => z.points.map((a, i) => [a, z.points[(i + 1) % z.points.length]]));
  const suiLati = (k) => k.split(' ').every((z) => { const [x, y] = z.split(',').map(Number); return latiRombi.some(([a, b]) => dalLato({ x, y }, a, b) < 0.5); });
  for (const n of [3, 4]) {
    const pezzi = di(D, n), prima = chiavi(di(intero.stop, n)), dopo = chiavi(pezzi), cambiati = [...new Set([...prima.keys(), ...dopo.keys()])].filter((k) => (prima.get(k) ?? 0) !== (dopo.get(k) ?? 0));
    check(`stop ${n}: il ricamo c’è tutto, cambia solo filo sui lati dei rombi`, cambiati.filter((k) => !suiLati(k)).length <= 2 * pezzi.length, true);
  }

  // ---- il DST: un cambio per pezzo, nell'ordine
  const strati = rg.stratiProgramma(D);
  check('ogni pezzo è uno strato suo, in ordine, col colore del suo stop', [strati.length, strati.slice(2, 8).map((l) => l.id), new Set(strati.slice(2, 7).map((l) => l.color)).size],
    [20, ['stop-3-1', 'stop-3-2', 'stop-3-3', 'stop-3-4', 'stop-3-5', 'stop-4-1'], 1]);
  check('...e il DST ha 19 cambi', rg.readDst(rg.dstFromExportLayers(strati, { label: 'SPOLINE' })).colorChanges, 19);

  // ---- una spolina che basta: gli stop restano interi, con gli scarichi ai capi
  const largo = rg.crProgramma(davanti, params({ dividiSpolina: true, puntiSpolina: 200000 }), memoria).stop;
  check('se i punti bastano non si divide niente: in più solo gli scarichi',
    largo.map((s, i) => [s.parte, Math.round((lungo(s) - lungo(intero.stop[i])) / 10)]), [[undefined, 0], [undefined, 0], [undefined, 2], [undefined, 2], [undefined, 2], [undefined, 2]]);

  // ---- il cartamodello curvo
  check('sul curvo: divisi, nessuno oltre i 25.000', [[3, 4].map((n) => di(C, n).length), C.filter((s) => s.punti > 25000).length], [[3, 3], 0]);
  const bordiCurvi = curvo.zone;
  check('...e anche lì gli scarichi delle basi camminano sul bordo dei rombi', [3, 4].every((n) => di(C, n).every((s) => [...attacco(s), ...stacco(s)].every((p) => bordiCurvi.some((z) => dalBordo(z, p) < 0.5)))), true);

  // ---- con un'area vuota: dentro resta vuoto anche coi pezzi
  const tondo = Array.from({ length: 72 }, (_, k) => ({ x: 160 + 40 * Math.cos((k / 36) * Math.PI), y: 110 + 40 * Math.sin((k / 36) * Math.PI) }));
  const V = rg.crProgramma(carica('cannage-rafia-m3641-davanti.svg', [tondo]), params({ dividiSpolina: true })).stop;
  const dentro = V.reduce((t, s) => t + s.blocchi.reduce((u, b) => u + b.filter((p, i) => [p, i ? { x: (p.x + b[i - 1].x) / 2, y: (p.y + b[i - 1].y) / 2 } : p].some((q) => dist(q, { x: 160, y: 110 }) < 39.7)).length, 0), 0);
  check('con un’area vuota: divisi, nessuno oltre i 25.000, e dentro l’area nemmeno un punto', [V.length > 15, V.filter((s) => s.punti > 25000).length, dentro], [true, 0, 0]);

  check('nemmeno gli stop divisi hanno punti sotto 0,5 mm, scarichi compresi', [...D, ...C, ...V].filter((s) => s.blocchi.some((b) => b.some((p, i) => i && dist(b[i - 1], p) < 0.499))).length, 0);

  // un'area che taglia un rombo in due pezzi: le basi uscivano VUOTE, con solo un avviso (2026-12-16)
  const areaC = [[60, 50], [130, 50], [130, 70], [80, 70], [80, 95], [130, 95], [130, 115], [60, 115]].map(([x, y]) => ({ x, y }));
  for (const [nome, file] of [['dritto', 'cannage-rafia-m3641-zone.svg'], ['curvo', 'cannage-rafia-curvo.svg']]) {
    const conC = carica(file, [areaC.map((p) => (nome === 'curvo' ? { x: p.x + 60, y: p.y + 10 } : p))]);
    const unito = rg.crProgramma(conC, params()).stop, r = rg.crProgramma(conC, params({ dividiSpolina: true, puntiSpolina: 8000 }));
    const filo = (ss) => ss.reduce((t, s) => t + s.blocchi.reduce((u, b) => u + b.slice(1).reduce((v, q, i) => v + dist(b[i], q), 0), 0), 0);
    check(`un’area a C che taglia i rombi, ${nome}: le basi divise hanno tutto il loro filo (entro il 2%), e nessun avviso`,
      [[3, 4].map((n) => di(r.stop, n).length > 2 && Math.abs(filo(di(r.stop, n)) / filo(di(unito, n)) - 1) < 0.02), r.avvisi.length], [[true, true], 0]);
  }

  // ---- la bordatura: un pezzo per linea, e gli scarichi dove passa lo stop dopo
  const bordato = carica('cannage-rafia-m3641-davanti.svg'), memoriaB = rg.crMemoria();
  const alterni = rg.crLati(bordato).filter((_, i) => i % 2 === 0).map((l, i) => ({ ...l.chiave, passaggio: i % 2 ? 'doppia' : 'singola' }));
  const giro = rg.crLati(bordato).map((l) => ({ ...l.chiave, passaggio: 'doppia' }));
  for (const [nome, lati, misura] of [['lati aperti, un pezzo per linea', alterni, 1000], ['tutto il giro', giro, 25000]]) {
    bordato.latiScelti = lati;
    const tutti = rg.crProgramma(bordato, params(), memoriaB).stop, B = rg.crProgramma(bordato, params({ dividiSpolina: true, puntiSpolina: misura }), memoriaB).stop;
    const senza = (s) => s.blocchi.map((b, k) => b.slice(k === 0 ? 5 : 0, k === s.blocchi.length - 1 ? (s.numero === 10 ? -4 : -5) : undefined));
    check(`bordatura, ${nome}: fra uno scarico e l’altro il ricamo è quello di prima, una linea non si spezza`,
      [7, 8, 9, 10].map((n) => JSON.stringify(di(B, n).flatMap(senza)) === JSON.stringify(di(tutti, n)[0].blocchi)), [true, true, true, true]);
    const scopertiB = [7, 8, 9, 10].flatMap((n) => di(B, n).flatMap((s) => {
      const dopo = B.slice(B.indexOf(s) + 1).flatMap((q) => q.blocchi), qui = [s.blocchi[0].slice(5), ...s.blocchi.slice(1)];
      return [...s.blocchi[0].slice(0, 5).map((p) => [p, n === 7 ? [...qui, ...dopo] : qui]), ...(n === 10 ? [] : s.blocchi.at(-1).slice(-5).map((p) => [p, dopo]))];
    })).filter(([p, filo]) => dalFilo(p, filo) > 0.4).length;
    check('...ogni scarico è attaccato al suo capo, a punti corti', di(B, 7).length > 0 && B.filter((s) => s.numero > 6).every((s) => [attacco(s), stacco(s)].every((b) => b.slice(1).every((q, i) => dist(b[i], q) < 4.6))), true);
    check('...ogni scarico è coperto da quello che si cuce dopo', scopertiB, 0);
    check('...e solo le linee dello stop 10, che non copre più niente, finiscono con una fermatura',
      [7, 8, 9, 10].map((n) => di(B, n).every((s) => { const b = s.blocchi.at(-1).slice(-5); return dist(b[0], b[4]) < 0.01 && Math.abs(mm(b) - 4) < 0.01; })), [false, false, false, true]);
  }
}
