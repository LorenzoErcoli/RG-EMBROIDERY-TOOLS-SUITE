// CANNAGE RAFIA — I PATTERN DELLE BASI (Lorenzo, 2026-12-16): «poter caricare preset pattern creati su generatore di pattern …
// o dare una percentuale di allargamento in proporzione». I preset del Generatore arrivano nei menu, viaggiano nel progetto,
// e ogni base ha il suo ingrandimento. smoke.mjs lo chiama col suo bundle (`rg`) e il suo `check`.
import { readFileSync } from 'node:fs';

export function proveCannagePatternBasi(rg, check) {
  console.log('\ncannage-rafia — i pattern delle basi: preset del Generatore e ingrandimento');
  const leggi = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const condivisi = JSON.parse(leggi('../apps/pattern-grammar/src/presets.shared.json'));
  const LEGGERO = condivisi['CANNAGE BASE — LEGGERO'], PIENA = condivisi['CANNAGE BASE — PIENA'];
  const chiaveIn = (f) => leggi(f).match(/'(pattern-grammar[\w-]*presets)'/)?.[1];
  check('la chiave dei preset Locali è quella del Generatore pattern', [chiaveIn('../apps/pattern-grammar/src/tool.ts'), chiaveIn('../apps/cannage-rafia/src/pattern-basi.ts')], [rg.cbChiave, rg.cbChiave]);

  // ---- leggere i preset
  const delPannello = { ...LEGGERO, totalWidth: 120, totalHeight: 160, shapeType: 'imported', importedBoundary: { paths: [1, 2, 3] }, voidStitchMm: 3 };
  const letti = rg.cbLeggi(JSON.stringify({ mio: delPannello, elenco: [1], altro: { colori: 3 }, vuoto: null }));
  check('leggiPreset: tiene i pattern e salta il resto', Object.keys(letti), ['mio']);
  check('...del preset resta il pattern, non il pezzo (formato e sagoma)', ['totalWidth', 'totalHeight', 'shapeType', 'importedBoundary'].some((k) => k in letti.mio), false);
  check('...un testo che non è un elenco di preset non dà niente', [rg.cbLeggi(null), rg.cbLeggi('non json'), rg.cbLeggi('[1]'), rg.cbLeggi('"x"')], [{}, {}, {}, {}]);

  // ---- l'ingrandimento
  check('patternBase: 100 lascia il pattern com’è, e si moltiplica con la percentuale del preset',
    [rg.cbPattern(LEGGERO, 100).parameterScalePercent, rg.cbPattern({ ...LEGGERO, parameterScalePercent: 120 }, 150).parameterScalePercent, rg.cbPattern({ horizontalZigzagWidth: 2 }, 80).parameterScalePercent], [100, 180, 80]);
  check('...un numero impossibile vale 100, e sotto la metà non si scende', [NaN, 0, -5, 10].map((n) => rg.cbPattern(LEGGERO, n).parameterScalePercent), [100, 100, 100, 50]);
  check('...l’impuntura nelle aree vuote del Generatore qui è spenta', rg.cbPattern(delPannello, 100).voidStitchMm, 0);

  // ---- il progetto
  const locali = { mio: letti.mio };
  const libreria = { ...condivisi, [`${rg.cbLocale}mio`]: letti.mio };
  const salvato = JSON.parse(JSON.stringify(rg.cbSalva({ p1: `${rg.cbLocale}mio`, p2: 'CANNAGE BASE — PIENA' }, libreria, condivisi)));
  check('il progetto porta per intero il pattern che non è nella libreria condivisa, e solo quello', [salvato.basi, Object.keys(salvato.basiPattern), salvato.basiPattern.p1], [{ p1: 'mio', p2: 'CANNAGE BASE — PIENA' }, ['p1'], letti.mio]);
  check('...coi soli condivisi il progetto è quello di prima', rg.cbSalva({ ...rg.crBasiPredefinite }, libreria, condivisi), { basi: { ...rg.crBasiPredefinite } });
  const attuali = { ...rg.crBasiPredefinite };
  const altrove = rg.cbRiapri(salvato, attuali, condivisi, {});
  check('riaperto su un altro computer il pattern c’è lo stesso', [altrove.basi.p2, altrove.aggiunti[altrove.basi.p1]], ['CANNAGE BASE — PIENA', letti.mio]);
  check('...riaperto qui è quello dei Locali', rg.cbRiapri(salvato, attuali, condivisi, locali), { basi: { p1: `${rg.cbLocale}mio`, p2: 'CANNAGE BASE — PIENA' }, aggiunti: {} });
  const cambiato = rg.cbRiapri(salvato, attuali, condivisi, { mio: { ...letti.mio, stepX: 9 } });
  check('...e se nel frattempo il Locale è cambiato, vale quello del progetto', cambiato.aggiunti[cambiato.basi.p1], letti.mio);
  const omonimi = rg.cbRiapri({ basi: { p1: 'A', p2: 'A' }, basiPattern: { p1: LEGGERO, p2: PIENA } }, attuali, condivisi, {});
  check('...due basi con due pattern dallo stesso nome restano due', [omonimi.aggiunti[omonimi.basi.p1] === LEGGERO, omonimi.aggiunti[omonimi.basi.p2] === PIENA], [true, true]);
  const omonimo = rg.cbSalva({ p1: `${rg.cbLocale}Base rete`, p2: 'Base rete' }, { ...condivisi, [`${rg.cbLocale}Base rete`]: letti.mio }, condivisi);
  check('...un preset mio col nome di uno condiviso non si confonde con lui', rg.cbRiapri(omonimo, attuali, condivisi, {}).basi, { p1: `${rg.cbAggiunto}Base rete`, p2: 'Base rete' });
  check('...un progetto di prima, coi soli nomi, si riapre come prima', rg.cbRiapri({ basi: { p1: 'Base rete', p2: 'non c’è più' } }, attuali, condivisi, {}), { basi: { p1: 'Base rete', p2: attuali.p2 }, aggiunti: {} });

  // ---- il ricamo, sul campione vero
  const zone = rg.zoneDaModello(rg.parseImportedBoundarySource(leggi('fixtures/cannage-zone.svg'), 'z.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' }));
  const ruoli = {};
  for (const c of new Set(zone.map((z) => z.color))) {
    const presi = Object.values(ruoli), r = rg.crContaRombi(zone, c);
    ruoli[c] = r > 0 && !presi.includes('pattern1') ? 'pattern1' : r > 0 && !presi.includes('pattern2') ? 'pattern2' : '';
  }
  const memoria = rg.crMemoria();
  const cuci = (basiParams = {}, basi = rg.crBasiPredefinite, presets = condivisi) => rg.crProgramma({ zone, linee: [], ruoli, basi, presets, latiScelti: [] }, {
    params: rg.crValoriDa(rg.PARAMETRI_DAVANTI), stop: { ...rg.PARAMETRI_STOP }, basiParams: { reliefPercent: 50, ...basiParams },
    cornice: rg.crValoriCornice(rg.PARAMETRI_CORNICE), programma: { ...rg.crProgrammaValori }, bordatura: { ...rg.PARAMETRI_BORDATURA },
  }, memoria).stop;
  const testo = (stop, n) => JSON.stringify(stop.find((s) => s.numero === n).blocchi);
  const prima = cuci(), dopo = cuci({ ingrandimento1: 150, ingrandimento2: 100 });
  check('di serie 100 e 100, e un progetto senza ingrandimenti si cuce uguale', [rg.crBasiValori.ingrandimento1, rg.crBasiValori.ingrandimento2, JSON.stringify(cuci({ ...rg.crBasiValori })) === JSON.stringify(prima)], [100, 100, true]);
  check('la base 1 al 150% ha meno punti, e nessun altro stop cambia', [[1, 2, 3, 4, 5, 6].filter((n) => testo(prima, n) !== testo(dopo, n)), dopo.find((s) => s.numero === 3).punti < 0.85 * prima.find((s) => s.numero === 3).punti], [[3], true]);
  check('la base 2 da sola idem', [1, 2, 3, 4, 5, 6].filter((n) => testo(prima, n) !== testo(cuci({ ingrandimento2: 150 }), n)), [4]);
  const chiaveMia = `${rg.cbLocale}mio`, conMio = cuci({}, { p1: chiaveMia, p2: rg.crBasiPredefinite.p2 }, libreria);
  check('un preset Locale uguale a uno condiviso si cuce uguale, anche con la sagoma del Generatore dentro', testo(conMio, 3) === testo(prima, 3), true);
  const modificato = cuci({}, { p1: chiaveMia, p2: rg.crBasiPredefinite.p2 }, { ...libreria, [chiaveMia]: PIENA });
  check('...e se cambia tenendo il nome, la base si rifà', testo(modificato, 3) === testo(prima, 3), false);
  const corti = (stop) => stop.filter((s) => s.numero === 3 || s.numero === 4).flatMap((s) => s.blocchi).reduce((t, b) => t + b.filter((p, i) => i && Math.hypot(p.x - b[i - 1].x, p.y - b[i - 1].y) < 0.499).length, 0);
  check('nessun punto sotto 0,5 mm a 50, 125 e 300%', [50, 125, 300].map((n) => corti(cuci({ ingrandimento1: n, ingrandimento2: n }))), [0, 0, 0]);
}
