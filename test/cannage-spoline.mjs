// CANNAGE RAFIA — GLI STOP DIVISI PER IL CAMBIO SPOLINA (Lorenzo, 2026-12-15): «dividere i vari blocchi filo in base al
// numero di punti per il cambio spolina … cercando sempre di finire l'oggetto, quindi lo stop si interrompe sempre ai lati
// del pannello, mai dentro e mai in mezzo». Spento, il programma è quello di prima (le impronte le guarda cannage-vuoti.mjs).
// smoke.mjs lo chiama col suo bundle (`rg`) e il suo `check`.
import { readFileSync } from 'node:fs';

export function proveCannageSpoline(rg, check) {
  console.log('\ncannage-rafia — gli stop divisi per il cambio spolina: si interrompono solo a fine riga');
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

  // ---- come si raggruppano le righe
  check('raggruppaRighe: meno pezzi possibile, e a parità i più simili', rg.raggruppaRighe([10, 10, 10, 10], [0, 0, 0], 30), [[0, 1], [2, 3]]);
  check('...contano anche i passaggi fra una riga e l’altra', rg.raggruppaRighe([10, 10], [1], 20), [[0, 0], [1, 1]]);
  check('...una riga più lunga del massimo resta intera e da sola', rg.raggruppaRighe([5, 40, 5, 5], [0, 0, 0], 20), [[0, 0], [1, 1], [2, 3]]);

  // ---- il davanti vero: 25.000 punti (la misura di Lorenzo), e 20.000, dove una fila della base 2 da sola non ci sta
  const davanti = carica('cannage-rafia-m3641-davanti.svg'), [X0, X1] = lati(davanti);
  const intero = rg.crProgramma(davanti, params());
  check('spento di serie: sei stop interi', [rg.crProgrammaValori.dividiSpolina, rg.crProgrammaValori.puntiSpolina, intero.stop.length, intero.stop.some((s) => s.parte)], [false, 25000, 6, false]);
  const serie = rg.crProgramma(davanti, params({ dividiSpolina: true }));
  check('acceso coi 25.000 di serie: 21 stop, nessuno sopra i 27.500 (il 10%) e nessuna riga troppo lunga',
    [[1, 2, 3, 4, 5, 6].map((n) => di(serie.stop, n).length), Math.max(...serie.stop.map((s) => s.punti)) <= 27500, serie.avvisi.length], [[1, 1, 6, 7, 3, 3], true, intero.avvisi.length]);
  const diviso = rg.crProgramma(davanti, params({ dividiSpolina: true, puntiSpolina: 20000 })), D = diviso.stop;
  check('acceso, 20.000 punti: quanti pezzi per stop (contorno e griglia restano interi)', [1, 2, 3, 4, 5, 6].map((n) => di(D, n).length), [1, 1, 6, 7, 4, 5]);
  check('nessun pezzo supera i 22.000 (20.000 e il 10%), tranne le righe della base 2 che da sole sono più lunghe',
    D.filter((s) => s.punti > 22000).map((s) => [s.numero, s.parte.indice]), [[4, 2], [4, 3], [4, 4], [4, 5], [4, 6]]);
  check('...e lo dice', diviso.avvisi.some((a) => a.includes('lasciate intere') && a.includes('stop 4') && !a.includes('stop 3')), true);
  const aDestra = (s) => fine(s).x > X1 - 1, aSinistra = (s) => fine(s).x < X0 + 1;
  check('le basi si fermano sempre sul lato destro', [...di(D, 3), ...di(D, 4)].every(aDestra), true);
  check('...e ogni pezzo ricomincia da sinistra', [...di(D, 3), ...di(D, 4)].every((s) => s.blocchi[0][0].x < X0 + 2), true);
  check('le linee si fermano sul lato sinistro (l’ultimo pezzo finisce dove finiva lo stop)', di(D, 5).map(aSinistra), [true, true, true, false]);
  // la cornice va a serpentina: l'ultimo uncino di una riga sta a meno di un rombo dal lato
  check('la cornice si ferma a destra o a sinistra, mai in mezzo', di(D, 6).every((s) => Math.min(fine(s).x - X0, X1 - fine(s).x) < 21), true);

  // ---- non si perde ricamo: manca solo il filo dei passaggi fra un pezzo e l'altro
  const dalLato = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y); };
  const latiRombi = davanti.zone.flatMap((z) => z.points.map((a, i) => [a, z.points[(i + 1) % z.points.length]]));
  const suiLati = (k) => k.split(' ').every((z) => { const [x, y] = z.split(',').map(Number); return latiRombi.some(([a, b]) => dalLato({ x, y }, a, b) < 0.5); });
  for (const n of [3, 4, 5, 6]) {
    const pezzi = di(D, n), prima = chiavi(di(intero.stop, n)), dopo = chiavi(pezzi), tagli = pezzi.length - 1;
    const cambiati = [...new Set([...prima.keys(), ...dopo.keys()])].filter((k) => (prima.get(k) ?? 0) !== (dopo.get(k) ?? 0));
    const menoFilo = lungo(di(intero.stop, n)[0]) - pezzi.reduce((t, s) => t + lungo(s), 0);
    // nelle basi i passaggi camminano sui lati dei rombi (al più un punto per taglio si sposta col punto minimo); linee e cornice cambiano solo nei pochi punti fra una riga e l'altra
    check(`stop ${n}: cambia solo il filo dei passaggi, e in meno al massimo un ritorno per taglio`,
      [n < 5 ? cambiati.filter((k) => !suiLati(k)).length <= tagli : cambiati.length <= 14 * tagli, menoFilo > 0 && menoFilo < tagli * 800], [true, true]);
  }

  // ---- il DST: un cambio per pezzo, nell'ordine
  const strati = rg.stratiProgramma(D);
  check('ogni pezzo è uno strato suo, in ordine, col colore del suo stop', [strati.length, strati.slice(2, 9).map((l) => l.id), new Set(strati.slice(2, 8).map((l) => l.color)).size],
    [24, ['stop-3-1', 'stop-3-2', 'stop-3-3', 'stop-3-4', 'stop-3-5', 'stop-3-6', 'stop-4-1'], 1]);
  check('...e il DST ha 23 cambi', rg.readDst(rg.dstFromExportLayers(strati, { label: 'SPOLINE' })).colorChanges, 23);

  // ---- la tolleranza, e una spolina che basta
  const largo = rg.crProgramma(davanti, params({ dividiSpolina: true, puntiSpolina: 200000 }));
  check('se i punti bastano non si divide niente, e il filo è quello di prima', [largo.stop.length, JSON.stringify(largo.stop.map((s) => s.blocchi)) === JSON.stringify(intero.stop.map((s) => s.blocchi)), largo.avvisi.length], [6, true, intero.avvisi.length]);
  const stretto = rg.crProgramma(davanti, params({ dividiSpolina: true, puntiSpolina: 20000, tolleranzaSpolina: 0 })).stop;
  check('senza tolleranza due gruppi di linee (20.449 punti) non stanno più insieme', di(stretto, 5).length, 6);

  // ---- il cartamodello curvo: le file di rombi sono quelle vere, non fasce d'altezza
  const curvo = carica('cannage-rafia-curvo.svg');
  const C = rg.crProgramma(curvo, params({ dividiSpolina: true })).stop;
  const piuADestra = (s) => Math.max(...s.blocchi.flat().map((p) => p.x));
  check('sul curvo le basi si dividono per file di rombi e ogni pezzo finisce nel suo punto più a destra', [3, 4].map((n) => [di(C, n).length, di(C, n).slice(0, -1).every((s) => piuADestra(s) - fine(s).x < 5)]), [[3, true], [4, true]]);

  // ---- con un'area vuota: dentro resta vuoto anche coi pezzi
  const tondo = Array.from({ length: 72 }, (_, k) => ({ x: 160 + 40 * Math.cos((k / 36) * Math.PI), y: 110 + 40 * Math.sin((k / 36) * Math.PI) }));
  const V = rg.crProgramma(carica('cannage-rafia-m3641-davanti.svg', [tondo]), params({ dividiSpolina: true })).stop;
  const dentro = V.reduce((t, s) => t + s.blocchi.reduce((u, b) => u + b.filter((p, i) => [p, i ? { x: (p.x + b[i - 1].x) / 2, y: (p.y + b[i - 1].y) / 2 } : p].some((q) => dist(q, { x: 160, y: 110 }) < 39.7)).length, 0), 0);
  check('con un’area vuota: divisi, e dentro l’area nemmeno un punto', [V.length > 15, dentro], [true, 0]);

  // ---- la bordatura: un pezzo per linea, mai a metà di una
  const bordato = carica('cannage-rafia-m3641-davanti.svg');
  bordato.latiScelti = rg.crLati(bordato).filter((_, i) => i % 2 === 0).map((l) => ({ ...l.chiave, passaggio: 'singola' }));
  const tutti = rg.crProgramma(bordato, params()).stop, B = rg.crProgramma(bordato, params({ dividiSpolina: true, puntiSpolina: 1000 })).stop;
  check('la bordatura si interrompe solo fra una linea e l’altra', [di(B, 8).length > 1, JSON.stringify(di(B, 8).flatMap((s) => s.blocchi)) === JSON.stringify(di(tutti, 8)[0].blocchi)], [true, true]);
}
