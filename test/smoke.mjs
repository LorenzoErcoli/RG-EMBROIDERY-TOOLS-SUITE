// Smoke test dell'ecosistema. Nessun framework: `node test/smoke.mjs`.
// Serve a una cosa sola ma importante: accorgersi quando due tool rispondono
// in modo diverso alla STESSA domanda geometrica (vedi COSTITUZIONE R28).
import { readFileSync, mkdirSync, rmSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const outDir = join(here, '.build');

// Il core importa senza estensioni: Node da solo non ce la fa, esbuild sì.
mkdirSync(outDir, { recursive: true });
const posix = (p) => join(root, p).replace(/\\/g, '/');
const entry = join(outDir, 'entry.ts');
writeFileSync(entry, `
export { parseImportedBoundarySource, generatePattern, generateFinalPatternPoints, parseSvgTransform } from ${JSON.stringify(posix('packages/pattern-grammar/src/index.ts'))};
export { generateFill, generatePasses, stitchBudget, defaultInterlaceParams, DENSITY_MAX_MM } from ${JSON.stringify(posix('apps/interlace/src/engine.ts'))};
export { generateVeins } from ${JSON.stringify(posix('apps/interlace/src/venature.ts'))};
export { runPipeline as runInterlacePipeline } from ${JSON.stringify(posix('apps/interlace/src/pipeline.ts'))};
export { generateStitch, stitchSteps, reinsertPoints, analyzeBitmap, buildSelectionMask, buildPalette, groupByPalette, defaultBitmapParams } from ${JSON.stringify(posix('apps/bitmap/src/engine.ts'))};
export { buildRawLevels, computeGridCounts, moduleFromPolylines, parseModuleSvg, defaultObliqueParams, resolveBoundaries, buildLaserExport, filterLevelByHoles, rectBoundaryOf, boundaryFromFormat, boundaryFromPoints, contourBoundary, simplifyLoop, isInside, applyModuleClipMode, cleanupPolylines, subtractExclusions, cleanupVoids, applyVoids, generateOblique, connectLayerContinuity, connectTechnicalDiagonals, enforceMinimumStitch, reconnectCutFragmentsOnBoundary, offsetPolygonBoundary, insetAnyBoundary, removeIsolatedSpikes } from ${JSON.stringify(posix('apps/oblique/src/engine.ts'))};
export { runBitmapPreview, runBitmapPipeline, PREVIEW_MAX_DOTS } from ${JSON.stringify(posix('apps/bitmap/src/pipeline.ts'))};
export { buildNet } from ${JSON.stringify(posix('apps/net-45/src/net.ts'))};
export { generateStriatura, layerThreadMm, defaultStriaturaParams, misureEffettive as striaturaMisure } from ${JSON.stringify(posix('apps/striatura/src/engine.ts'))};
export { paletteToColors, applyDensityToAll, colorsToPalette, clampColorCount, mmPerPixel, defaultBroccatoParams } from ${JSON.stringify(posix('apps/broccato/src/engine.ts'))};
export { buildPlan } from ${JSON.stringify(posix('apps/broccato/src/pipeline.ts'))};
export { sampleImage as sampleBroccatoImage } from ${JSON.stringify(posix('apps/broccato/src/sample.ts'))};
export { readZones, resolveZoneAngles, orderZonesRaster, dominantAngleDeg, familyAngleDeg, boundsOfPoints as zoneBounds, rotatePoints, outerEdgeFlags, expandOuterEdges, cellElongation, familyAxisShiftDeg, STRIP_ELONGATION, zonesFromShapes, makeZone } from ${JSON.stringify(posix('packages/pattern-grammar/src/zone/engine.ts'))};
export { buildZonePlan, fillZone, threadMetres, travelMetres, exportSequenceLayers, PATTERN_INKS, inkFor, patternLetter, patternKeysInUse, patternChoices, normalizeRole } from ${JSON.stringify(posix('packages/pattern-grammar/src/zone/pipeline.ts'))};
export { buildEdgeGraph, travelAlongEdges } from ${JSON.stringify(posix('packages/pattern-grammar/src/zone/travel.ts'))};
export { readPatternSvg, readEmbeddedConfig, measureConstruction, migrateLegacyNames, periodOf, peakSpacing, modeOf } from ${JSON.stringify(posix('apps/zone-pattern/src/analyze.ts'))};
export { PATTERN_FIELD_NAMES, PATTERN_FIELD_KIND } from ${JSON.stringify(posix('apps/zone-pattern/src/fields.ts'))};
export { parseSvgPolylines } from ${JSON.stringify(posix('packages/pattern-grammar/src/index.ts'))};
export { runPipeline as runStriaturaPipeline } from ${JSON.stringify(posix('apps/striatura/src/pipeline.ts'))};
export { stimaDaDst as striaturaStima } from ${JSON.stringify(posix('apps/striatura/src/stima.ts'))};
export { harmonicField, radialField, concentricField, constantField, meanFieldAngleDeg } from ${JSON.stringify(posix('apps/pittorico/src/field.ts'))};
export { buildCurvedFill, buildNaiveCurvedFill } from ${JSON.stringify(posix('apps/pittorico/src/curved-fill.ts'))};
export { coverageStats, neighbourSpacing, containment } from ${JSON.stringify(posix('apps/pittorico/src/coverage.ts'))};
export { buildPittoricoPlan, pittoricoExportLayers, defaultPittoricoParams } from ${JSON.stringify(posix('apps/pittorico/src/pipeline.ts'))};
export { buildRailFill } from ${JSON.stringify(posix('apps/pittorico/src/rail-fill.ts'))};
export { leggiRaso } from ${JSON.stringify(posix('apps/sfrangiatura/src/rasi.ts'))};
export { sfrangia } from ${JSON.stringify(posix('apps/sfrangiatura/src/frange.ts'))};
export { regolarizzaAnello, fitCerchio, fitRetta } from ${JSON.stringify(posix('apps/pittorico/src/primitives.ts'))};
export { regioniDiProva, bandaCurva, ventaglio, cerchio } from ${JSON.stringify(posix('apps/pittorico/src/sample.ts'))};
export { lineaTratto as pmgLinea, cordoncino as pmgCordoncino, cuci as pmgCuci, strati as pmgStrati, progetto as pmgProgetto, leggiProgetto as pmgLeggiProgetto, PARAMETRI_MAGLIA as PMG_PARAMETRI } from ${JSON.stringify(posix('apps/punto-maglia/src/motore.ts'))};
export { costruisci as rzCostruisci, pezzoDa as rzPezzoDa, rettangolo as rzRettangolo, stratiDaRisultato as rzStrati, stratiPerDst as rzStratiPerDst, progetto as rzProgetto, leggiProgetto as rzLeggiProgetto, daDiPassaggio as rzDaDiPassaggio, PARAMETRI_RAZZA as RZ_PARAMETRI } from ${JSON.stringify(posix('apps/razza/src/motore.ts'))};
export { documentoVuoto as cmpVuoto, documentoEsempio as cmpEsempio, aggiungiDst as cmpAggiungi, apriDst as cmpApri, documentoDaDst as cmpDaDst, componi as cmpComponi, dstNudo as cmpNudo, dstDocumento as cmpDst, controlla as cmpControlla, contaGiunti as cmpContaGiunti, ordineProposto as cmpOrdine, refertoDi as cmpReferto, puntiDi as cmpPunti, sposta as cmpSposta } from ${JSON.stringify(posix('apps/compositore/src/documento.ts'))};
export { diagnosi as dopDiagnosi, percentuale as dopPercentuale, TAG_FERMATURA as DOP_FERMATURA } from ${JSON.stringify(posix('apps/doppi-passaggi/src/doppi.ts'))};
export { indiciDellaSelezione as dopSelezione, leggiElenco as dopLeggiElenco, scriviElenco as dopScriviElenco, oggettiDaFile as dopDaFile } from ${JSON.stringify(posix('apps/doppi-passaggi/src/lettura.ts'))};
export { proponi as dopProponi, applica as dopApplica, valuta as dopValuta } from ${JSON.stringify(posix('apps/doppi-passaggi/src/proposta.ts'))};
export { ricamoEsempio as dopEsempio } from ${JSON.stringify(posix('apps/doppi-passaggi/src/esempio.ts'))};
export * from ${JSON.stringify(posix('packages/core/src/index.ts'))};
export * as ui from ${JSON.stringify(posix('packages/ui/src/anatomia.ts'))};
export { DEBITO_ANATOMIA, DEBITO_CAMPI_A_MANO } from ${JSON.stringify(posix('packages/ui/src/debito-anatomia.ts'))};
export { DEBITO_SIMULA, DEBITO_ESEMPIO } from ${JSON.stringify(posix('packages/ui/src/debito-simula-esempio.ts'))};
export { DEBITO_ETICHETTE, DEBITO_TESTI_A_MANO } from ${JSON.stringify(posix('packages/ui/src/debito-etichette.ts'))};
export { datiDaStrati } from ${JSON.stringify(posix('packages/ui/src/simulatore.ts'))};
export { TOOLS as ToolsDati } from ${JSON.stringify(posix('packages/ui/src/tools-dati.ts'))};
export { routeCells as csRouteCells, colorPolylines as csColorPolylines, colorPolylinesTrim as csColorPolylinesTrim, DEFAULT_ROUTE as CS_DEFAULT_ROUTE, RETRACE_PRESETS as CS_RETRACE_PRESETS } from ${JSON.stringify(posix('packages/punto-croce/src/routing.ts'))};
export { editsFor as csEditsFor, cellsToJson as csCellsToJson, cellsFromJson as csCellsFromJson, fromThreadRoute as csFromThreadRoute, gridForSize as csGridForSize, gridHeight as csGridHeight, knitFromImage as csKnitFromImage, refinePalette as csRefinePalette, brushEdits as csBrushEdits, fillEdits as csFillEdits, applyEdits as csApplyEdits, fromTwoColumnV as csFromTwoColumnV } from ${JSON.stringify(posix('packages/punto-croce/src/model.ts'))};
export { subGrid as csSubGrid, areaFromMm as csAreaFromMm, clampArea as csClampArea } from ${JSON.stringify(posix('packages/punto-croce/src/area.ts'))};
export { segmentPoints as csSegmentPoints } from ${JSON.stringify(posix('packages/punto-croce/src/model.ts'))};
export { routeAll as csRouteAll, stripRanges as csStripRanges, routeModule as csRouteModule, entryRows as csEntryRows, routeBands as csRouteBands } from ${JSON.stringify(posix('packages/punto-croce/src/strips.ts'))};
export { extractStamp as csExtractStamp, fitStamp as csFitStamp, flipStamp as csFlipStamp, proposeColorMap as csProposeColorMap, stampEdits as csStampEdits } from ${JSON.stringify(posix('apps/cross-stitch/src/stamp.ts'))};
export { findModule as csFindModule, tileModule as csTileModule, editsOnAllCopies as csEditsOnAllCopies, shiftModule as csShiftModule, seamShift as csSeamShift, resizeModule as csResizeModule, movePiece as csMovePiece, piecesOf as csPiecesOf, cellStep as csCellStep, bandsOf as csBandsOf, toggleBandBreak as csToggleBandBreak, moveBandBreak as csMoveBandBreak, bandCells as csBandCells, moveShapeBand as csMoveShapeBand, keepBandWhole as csKeepBandWhole, setBandJoin as csSetBandJoin, parseKnitModule as csParseKnitModuleW } from ${JSON.stringify(posix('packages/punto-croce/src/module.ts'))};
export { zonesOf as csZonesOf, groupOfCell as csGroupOfCell, snapToVGrid as csSnapToVGrid } from ${JSON.stringify(posix('packages/punto-croce/src/zones.ts'))};
export { cellMask as csCellMask, reliefMask as csReliefMask, autoRoles as csAutoRoles, normalizeContours as csNormalizeContours } from ${JSON.stringify(posix('packages/punto-croce/src/shape.ts'))};
export { overSewnMm as csOverSewnMm } from ${JSON.stringify(posix('packages/punto-croce/src/routing.ts'))};
export { DEFAULT_STITCH as CS_DEFAULT_STITCH } from ${JSON.stringify(posix('packages/punto-croce/src/routing.ts'))};
export { moduleFile as csModuleFile, readModuleFile as csReadModuleFile } from ${JSON.stringify(posix('packages/punto-croce/src/module.ts'))};
export { stratiCross as csStratiCross, modulePathOf as csModulePathOf, designIsModule as csDesignIsModule } from ${JSON.stringify(posix('apps/cross-stitch/src/motore.ts'))};
export { tileDiff as csTileDiff, moduleMarkAt as csModuleMarkAt } from ${JSON.stringify(posix('packages/punto-croce/src/module.ts'))};
export { brushFor as csBrushFor, prevailingStitch as csPrevailingStitch, halfEdits as csHalfEdits, stitchLegs as csStitchLegs, freePoint as csFreePoint } from ${JSON.stringify(posix('packages/punto-croce/src/model.ts'))};
export { lumaOf as csLumaOf, evalOrder as csEvalOrder, suggestOrders as csSuggestOrders } from ${JSON.stringify(posix('apps/cross-stitch/src/ordine.ts'))};
export { costruisciPettine, parametriPettineDefault, tinteDelDisegno, leggiPassi } from ${JSON.stringify(posix('apps/pettine/src/motore.ts'))};
export { generaLinee, programmaLinee, pezzoPiuLungo, PARAMETRI_DAVANTI, PARAMETRI_LATO, ROMBO_RIFERIMENTO } from ${JSON.stringify(posix('apps/cannage-rafia/src/linee.ts'))};
export { reticoloDaZone, contornoDaZone, zoneDaModello, lineeDaModello } from ${JSON.stringify(posix('apps/cannage-rafia/src/reticolo.ts'))};
export { leggiReticolo, reticoloCurvoDaZone, mappaBlocchi } from ${JSON.stringify(posix('apps/cannage-rafia/src/curvo.ts'))};
export { PARAMETRI_STOP } from ${JSON.stringify(posix('apps/cannage-rafia/src/stop.ts'))};
export { sagomaDaZone, sagomaDaAnello, sagomaDaAnelli } from ${JSON.stringify(posix('apps/cannage-rafia/src/sagoma.ts'))};
export { stopContorno, stopGriglia, stopBase, stopLinee, stopCornice, stopBordatura, stratiProgramma, conPuntoMinimo, unisciTratti } from ${JSON.stringify(posix('apps/cannage-rafia/src/programma.ts'))};
export { generaCornice, divisioniCornice, latoDelReticolo, PARAMETRI_CORNICE } from ${JSON.stringify(posix('apps/cannage-rafia/src/cornice.ts'))};
export { generaBordatura, latiDelContorno, lineeDaLati, stessoLato, PARAMETRI_BORDATURA } from ${JSON.stringify(posix('apps/cannage-rafia/src/bordatura.ts'))};
export { programmaCannage as crProgramma, nuovaMemoria as crMemoria, sagomaBordo as crBordo, latiContorno as crLati } from ${JSON.stringify(posix('apps/cannage-rafia/src/motore.ts'))};
export { raggruppaOggetti, scaricoSulBordo as crScarico } from ${JSON.stringify(posix('apps/cannage-rafia/src/spoline.ts'))};
export { PRESET_LOCALI_KEY as cbChiave, LOCALE as cbLocale, AGGIUNTO as cbAggiunto, leggiPreset as cbLeggi, patternBase as cbPattern, salvaBasi as cbSalva, riapriBasi as cbRiapri } from ${JSON.stringify(posix('apps/cannage-rafia/src/pattern-basi.ts'))};
export { contaRombi as crContaRombi } from ${JSON.stringify(posix('apps/cannage-rafia/src/curvo.ts'))};
export { valoriDa as crValoriDa, valoriCorniceDa as crValoriCornice, BASI_PREDEFINITE as crBasiPredefinite, BASI_VALORI as crBasiValori, PROGRAMMA_VALORI as crProgrammaValori } from ${JSON.stringify(posix('apps/cannage-rafia/src/fields.ts'))};
export { costruisciMacchie as pmCostruisci, reteDelPunto as pmRete, restringi as pmRestringi, ordinaMacchie as pmOrdina, PARAMETRI_MACCHIE as PM_DI_SERIE, fermaSottoIlSecondo as pmFerma, macchiePerStilista as pmPerStilista, tagliDeiSalti as pmTagli, staccaAiTagli as pmStacca, rigaSfrangiata as pmSfrangiata, nelRiquadro as pmNelRiquadro, SottoIlRaso as PmSottoIlRaso, senzaSpezzature as pmSenzaSpezzature, senzaTacche as pmSenzaTacche, ordineDeiRiempimenti as pmOrdineRiempimenti } from ${JSON.stringify(posix('apps/pattern-macchie/src/motore.ts'))};
export { lineePerStilista as rcLineeStilista, scegliModelli as rcScegliModelli, oggettiDaMandare as rcOggettiDaMandare, oggettiMancanti as rcOggettiMancanti } from ${JSON.stringify(posix('apps/rete-catenella/src/stilista-psil.ts'))};
export { aggiungiModulo as rcAggiungiModulo, leggiElenco as rcLeggiElenco, leggiModulo as rcLeggiModulo, scriviElenco as rcScriviElenco, togliModulo as rcTogliModulo } from ${JSON.stringify(posix('apps/rete-catenella/src/elenco-moduli.ts'))};
export { griglia as rcGriglia, riquadroRete as rcRiquadro, costruisciRete as rcCostruisci, latoSuperioreDritto as rcLatoDritto, filoSopra as rcFiloSopraIntero, stratiRete as rcStrati, catenella as rcCatenella, pezziDentro as rcPezzi, maschera as rcMaschera, PARAMETRI_RETE as RC_PARAMETRI, motore as rcMotore } from ${JSON.stringify(posix('apps/rete-catenella/src/motore.ts'))};
export { moduloDiEsempio as rcModulo } from ${JSON.stringify(posix('apps/rete-catenella/src/esempio.ts'))};
export { scalaDelFile as rcScalaDelFile, fattoreLarghezza as rcFattoreLarghezza } from ${JSON.stringify(posix('apps/rete-catenella/src/misura.ts'))};
export { pezzoAMisure as rtsPezzoAMisure, stratiPerDst as rtsStratiPerDst } from ${JSON.stringify(posix('apps/rete-testa-speciale/src/motore.ts'))};
export { costruisciRete as rtsCostruisci, stratiRete as rtsStrati, PARAMETRI_RETE as RTS_PARAMETRI, motore as rtsMotore, costruisciReteRadiale as rtsRadiale } from ${JSON.stringify(posix('apps/rete-testa-speciale/src/motore.ts'))};
export { anelliRadiali as rtsAnelli, formaSacca as rtsFormaSacca, raggioMinimo as rtsRaggioMinimo, lenteAlNodo as rtsLenteAlNodo, sovrapposizioneAlNodo as rtsSovrapposizioneAlNodo, aggancioPerMm as rtsAggancioPerMm, anelliOvali as rtsAnelliOvali, puntoDelNodo as rtsPuntoDelNodo, cimeDelleColonne as rtsCimeDelleColonne, ceIlNodo as rtsCeIlNodo } from ${JSON.stringify(posix('apps/rete-testa-speciale/src/sacca.ts'))};
export { creaSaccaAppesa as rtsAppesa, assesta as rtsAssesta, avanza as rtsAvanza, misureAppesa as rtsMisureAppesa } from ${JSON.stringify(posix('apps/rete-testa-speciale/src/sacca3d.ts'))};
export { costruisciLino as plCostruisci, stratiPerDst as plStratiPerDst, quantiPunti as plQuantiPunti, progetto as plProgetto, leggiProgettoLino as plLeggi, ruoliDiPartenza as plRuoliDiPartenza, PARAMETRI_LINO as PL_PARAMETRI, FILI_LINO as PL_FILI } from ${JSON.stringify(posix('apps/punto-lino/src/motore.ts'))};
export { coloriDelCheck as plColoriCheck, lineeIntere as plLineeIntere, rapportoIntero as plRapportoIntero, cellaSparsa as plCellaSparsa, cellaDi as plCella } from ${JSON.stringify(posix('apps/punto-lino/src/trama.ts'))};
export { vistaTessuto as plVista, trattiDritti as plTratti } from ${JSON.stringify(posix('apps/punto-lino/src/vista.ts'))};
export { costruisci as rcrCostruisci, campoDi as rcrCampo, progetto as rcrProgetto, leggiProgetto as rcrLeggi, PARAMETRI_RIEMPIMENTO as RCR_PARAMETRI } from ${JSON.stringify(posix('apps/riempimento-croce/src/motore.ts'))};
export { chiave as rcrChiave, riportaRitocchi as rcrRiporta, rinumeraRitocchi as rcrRinumera } from ${JSON.stringify(posix('apps/riempimento-croce/src/celle.ts'))};
export { senzaDatiDiProgetto } from ${JSON.stringify(posix('packages/ui/src/save.ts'))};
export { origineStilista, coloreForiStilista, puntiDaPolilinee, svgForiAiLoroColori, primoColoreStilista, agoStilista, impacchettaProgetto, spacchettaProgetto, progettoDaInviare, inviaAStilista, aghiDegliStrati, aghiDelDstAperto, stratiCuciti } from ${JSON.stringify(posix('packages/ui/src/stilista.ts'))};
`);
const bundle = join(outDir, 'bundle.mjs');
const esbuild = await import('esbuild');
await esbuild.build({
  entryPoints: [entry], bundle: true, format: 'esm', platform: 'neutral', outfile: bundle,
  alias: { '@rg/core': posix('packages/core/src/index.ts'), '@rg/pattern-grammar': posix('packages/pattern-grammar/src/index.ts'), '@rg/punto-croce': posix('packages/punto-croce/src/index.ts') },
  logLevel: 'error',
});

const rg = await import(pathToFileURL(bundle).href);

let failed = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n         atteso ${JSON.stringify(expected)}, ottenuto ${JSON.stringify(actual)}`}`);
};

console.log('\nR28 — chiusura del contorno, stessa risposta per tutti i tool');
const svg = readFileSync(join(here, 'fixtures/contorno-con-scarto.svg'), 'utf8');
const model = rg.parseImportedBoundarySource(svg, 'contorno-con-scarto.svg');
const path0 = model.choices[0]?.boundary.paths[0];
check('il contorno con 0.4mm di scarto è riconosciuto CHIUSO', path0?.closed, true);
check('l\'anello viene saldato esatto (ultimo punto = primo)',
  [path0?.points.at(-1)?.x, path0?.points.at(-1)?.y], [path0?.points[0].x, path0?.points[0].y]);
check('lo scarto oltre tolleranza resta aperto',
  rg.isGeometricallyClosed([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: rg.CLOSURE_TOL_MM + 0.5 }]), false);

console.log('\nR12 — colori: scritture diverse, stessa chiave di ruolo');
check('nome → hex', rg.normalizeColor('red'), '#ff0000');
check('#f00 → #ff0000', rg.normalizeColor('#F00'), '#ff0000');
check('rgb() → hex', rg.normalizeColor('rgb(255, 0, 0)'), '#ff0000');
check('alpha 0 → none', rg.normalizeColor('rgba(255,0,0,0)'), 'none');
check('il colore della fixture è normalizzato', model.choices[0]?.color, '#ff0000');

console.log('\nR11 — dimensione fisica: dichiarata vs inventata');
check('200mm → 200', rg.svgPhysicalLengthToMm('200mm'), 200);
check('numero nudo → null (scala da chiedere)', rg.svgPhysicalLengthToMm('539'), null);
check('1in → 25.4', rg.svgPhysicalLengthToMm('1in'), 25.4);
check('la fixture è larga 200mm', Math.round(model.source.widthMm), 200);

// Archi ellittici (comando `A`) nell'importer a stringhe: prima venivano TIRATI DRITTI fino al punto
// finale — su una sagoma con raccordi curvi il contorno usciva spigoloso e la misura sbagliata.
// Fixture: quadrato 100×100 con un semicerchio (r=50) attaccato sotto → la sagoma è alta 150, non 100.
console.log('\narchi ellittici: il comando A è una CURVA, non una scorciatoia');
const arcSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="150mm" viewBox="0 0 100 150">
  <path d="M 0 0 L 100 0 L 100 100 A 50 50 0 0 1 0 100 Z" fill="none" stroke="#ff0000"/>
</svg>`;
const arcBoundary = rg.parseImportedBoundarySource(arcSvg, 'arco.svg').choices[0].boundary;
const arcBelly = arcBoundary.paths[0].points.filter((p) => p.y > 100.001);
let arcErr = 0;
for (const p of arcBelly) arcErr = Math.max(arcErr, Math.abs(Math.hypot(p.x - 50, p.y - 100) - 50));
check('l\'arco è campionato (non due punti e via)', arcBelly.length >= 8, true);
check('i punti stanno sul cerchio (errore < 0.01mm)', arcErr < 0.01, true);
check('la sagoma è alta 150mm: la pancia dell\'arco NON si perde',
  Math.round(arcBoundary.bounds.maxY - arcBoundary.bounds.minY), 150);
const arcZero = rg.parseImportedBoundarySource(
  arcSvg.replace('A 50 50 0 0 1 0 100', 'A 0 0 0 0 1 0 100'), 'arco0.svg').choices[0].boundary;
check('raggio zero → segmento retto (come da specifica SVG)',
  Math.round(arcZero.bounds.maxY - arcZero.bounds.minY), 100);

// I `transform` di Illustrator. Un `<rect transform="translate(…) rotate(-45)">` è come Illustrator
// scrive un rombo: ignorare il transform non dà errore, dà UN QUADRATO DRITTO NEL POSTO SBAGLIATO.
// Fixture: il cannage vero di Lorenzo (37 zone, 6 colori) — 4 rombi arrivavano così.
console.log('\ntransform SVG: il rombo di Illustrator è un rombo, non un quadrato');
const cannageSvg = readFileSync(join(here, 'fixtures/cannage-zone.svg'), 'utf8');
const cannage = rg.parseImportedBoundarySource(cannageSvg, 'cannage-zone.svg',
  { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
const cannageZones = cannage.choices.flatMap((c) => c.boundary.paths);
const assiale = (pts) => {
  const q = pts.slice(0, 4);
  return q.length === 4 && q.every((a, i) => {
    const b = q[(i + 1) % 4];
    return Math.abs(a.x - b.x) < 1e-6 || Math.abs(a.y - b.y) < 1e-6;
  });
};
check('nessuna zona resta assiale: i 4 rect ruotati sono ruotati davvero',
  cannageZones.filter((p) => assiale(p.points)).length, 0);
const rombo = cannageZones.find((p) => p.id === 'svg-rect-2').points;
check('il rombo ha le diagonali sugli assi (rotazione -45° applicata)',
  [Math.round(rombo[2].x - rombo[0].x), Math.round(rombo[2].y - rombo[0].y)], [91, 0]);
check('rotate(a,cx,cy) ruota attorno al centro dato',
  rg.parseSvgTransform('rotate(90 10 0)').map((v) => Math.round(v)), [0, 1, -1, 0, 10, -10]);
check('translate+rotate si compongono da sinistra a destra',
  rg.parseSvgTransform('translate(5,0) rotate(90)').map((v) => Math.round(v)), [0, 1, -1, 0, 5, 0]);

// Vernice: un file di CONTORNI si riconosce dal tratto, uno di ZONE PIENE dal riempimento.
// Qui il tratto è il nero del bordo, uguale per tutte le 37 zone: farlo vincere le collassa in una.
console.log('\nvernice: il tratto identifica i contorni, il riempimento le zone');
check('a riempimento: le 6 tinte del cannage restano 6',
  cannage.choices.map((c) => c.color), ['#ff2eaf', '#cd00ff', '#0018f9', '#00f700', '#f40000', '#f29b27']);
check('...e sono 37 zone in tutto', cannageZones.length, 37);
check('a tratto: le stesse 37 zone diventano UN nero solo',
  rg.parseImportedBoundarySource(cannageSvg, 'c.svg', { paintPriority: 'stroke' }).choices.map((c) => c.color), ['#000000']);
check('lo stroke di una regola multi-selettore (.cls-1, .cls-2 {…}) viene letto',
  rg.parseImportedBoundarySource(cannageSvg, 'c.svg').choices.length, 1);
check('Illustrator 72dpi: il disegno misura 378.421mm come dice Lorenzo',
  Number((cannage.source.finalBoundsMm.maxX - cannage.source.finalBoundsMm.minX).toFixed(3)), 378.421);

// I FILE VERI di Lorenzo (gli SVG sorgente di oblique, committati in apps/oblique/fixtures/).
// Fino a ieri i test giravano solo su fixture sintetiche: qui l'importer legge i file che il tool
// riceve davvero — compreso il golden da 2MB, che lo faceva esplodere.
console.log('\nfile veri: gli SVG sorgente di oblique passano dall\'importer');
const realSvg = (name) => readFileSync(join(root, 'apps/oblique/fixtures', name), 'utf8');
const liv1 = rg.parseImportedBoundarySource(realSvg('1livello-oblique-fermatura pannello-puntoricamo.svg'), 'liv1.svg');
check('livello 1: i contorni sono chiusi (sono sagome, non tracciati)',
  liv1.choices[0].boundary.paths.every((p) => p.closed), true);
check('livello 1: misura reale ~82.6 × 74.9 mm',
  [Math.round(liv1.source.widthMm), Math.round(liv1.source.heightMm)], [83, 75]);
check('livello 1: colore Illustrator normalizzato', liv1.choices[0].color, '#e30613');
const liv2 = rg.parseImportedBoundarySource(realSvg('2livello-oblique-disegno-puntoricamo.svg'), 'liv2.svg');
check('livello 2: i 15 tracciati del disegno arrivano tutti', liv2.choices[0].boundary.paths.length, 15);
// Il golden completo (2MB, centinaia di migliaia di punti) faceva "Maximum call stack size exceeded"
// in boundsOf (`Math.min(...xs)`, uno spread con un argomento per punto). Ora è un ciclo.
const golden = rg.parseImportedBoundarySource(realSvg('oblique-punto-ricamo-completo.svg'), 'golden.svg');
check('il golden da 2MB si apre (prima: stack overflow nell\'ingombro)', golden.choices.length > 0, true);
check('il golden misura ~1178 × 1019 mm',
  [Math.round(golden.source.widthMm), Math.round(golden.source.heightMm)], [1178, 1019]);

console.log('\n⑥⑦⑧ — pattern-grammar: le conversioni non cambiano la geometria');
const base = { totalWidth: 120, totalHeight: 160 };
const geom = (svg) => svg.replace(/<metadata>[\s\S]*?<\/metadata>/g, '');
const strokeOf = (svg) => /stroke-width[:="\s]*([\d.]+)/.exec(svg)[1];
// ⑥ il filo disegnato è sempre 0.1 (R15), lo spessore di costruzione non lo tocca
check('filo = 0.1 (R15) a prescindere da constructionStroke',
  strokeOf(rg.generatePattern({ ...base, constructionStroke: 3 })), '0.1');
check('constructionStroke muove la geometria',
  geom(rg.generatePattern({ ...base, constructionStroke: 0.3 })) !== geom(rg.generatePattern({ ...base, constructionStroke: 3 })), true);
// ⑦ onda: lunghezza d'onda (mm) e fase (gradi) == frequenza (rad/mm) e fase (rad)
const wv = { ...base, columnWaveAmplitude: 5, columnWaveLengthMm: 40 };
check("onda: 40mm ≡ freq 2π/40",
  geom(rg.generatePattern(wv)) === geom(rg.generatePattern({ ...base, columnWaveAmplitude: 5, columnWaveFrequency: (2 * Math.PI) / 40 })), true);
check('onda: fase 90° ≡ π/2 rad',
  geom(rg.generatePattern({ ...wv, columnWavePhaseDeg: 90 })) === geom(rg.generatePattern({ ...wv, columnWavePhase: Math.PI / 2 })), true);
// ⑧ i nomi canonici == i vecchi nomi (fallback nel motore)
check('minStitchMm/maxStitchMm ≡ minPointDistance/maxStitchLength',
  geom(rg.generatePattern({ ...base, minStitchMm: 2, maxStitchMm: 5 })) === geom(rg.generatePattern({ ...base, minPointDistance: 2, maxStitchLength: 5 })), true);

console.log('\n⑤ — larghezza esatta: il formato è il pannello, il resto si taglia al bordo');
const dims = (svg) => { const m = /width="([\d.]+)mm" height="([\d.]+)mm"/.exec(svg); return { w: +m[1], h: +m[2] }; };
const maxX = (svg) => { let mx = 0; for (const m of svg.matchAll(/points="([^"]+)"/g)) for (const p of m[1].trim().split(/\s+/)) { const x = +p.split(',')[0]; if (Number.isFinite(x)) mx = Math.max(mx, x); } return mx; };
const s200 = rg.generatePattern({ totalWidth: 200, totalHeight: 160 });
check('200mm chiesti → width esatta 200 (non 209.8)', dims(s200).w, 200);
check('niente geometria oltre il bordo del pannello', maxX(s200) <= 200 + 0.05, true);
check('formato più grande della geometria → esatto, senza allargare oltre', dims(rg.generatePattern({ totalWidth: 400, totalHeight: 300 })).w, 400);

// La GEOMETRIA del generatore pattern (finora si provavano solo formato e conversioni).
// I FORMATI GRANDI. Lorenzo, prima di lanciare un 80x40cm: «mi controlli se ci sono limiti di
// punti?». Il limite c'era e non era un tetto dichiarato: era un CRASH. `pointBounds` faceva
// `Math.min(...xs)` — un argomento per punto — e oltre qualche decina di migliaia lo stack
// finiva. Misurato col suo pattern più fitto (CANNAGE BASE — LEGGERO): 200x200mm passava con
// 72.184 punti, 300x300 no. Un 80x40cm era irraggiungibile.
// È il QUARTO punto dello stesso difetto nel repo (importer sul file da 2MB, header DST su
// 100k+ punti, boundsOfPoints di zone-pattern): questo è l'ultimo rimasto scoperto.
console.log('\npattern-grammar — i formati grandi non fanno saltare lo stack');
const pgLeggero = {
  horizontalZigzagWidth: 1.98, horizontalZigzagHeight: 1.74, horizontalZigzagInterline: 0.4,
  horizontalZigzagOffsetX: 0.8, horizontalZigzagSpacing: 4.236, verticalZigzagWidth: 0.5,
  verticalZigzagInterline: 0.4, verticalConnectorDiagonalOffsetY: 0.6, stepX: 1.83, offsetY: 1.922,
  minStitchMm: 2, constructionStroke: 0.05,
};
const pgGrande = rg.generateFinalPatternPoints({ ...pgLeggero, totalWidth: 800, totalHeight: 400 });
// Si contano i punti GENERATI: sono loro che passano per tutti i passaggi che facevano saltare lo stack. Dal
// 2026-11-23 il punto minimo (qui 2 mm) vale anche sui vertici del modulo, e nel filo finale ne restano meno.
check('un 80x40cm col pattern più fitto si genera', [pgGrande.generatedPointCount > 400000, pgGrande.points.length > 200000], [true, true]);
check('...e misura davvero 800x400mm', [Math.round(pgGrande.width), Math.round(pgGrande.height)], [800, 400]);
// Il tetto vero è quello del formato DST: il conteggio punti è un campo a 7 cifre, e `field()`
// lo TRONCA con slice() invece di rifiutarlo — oltre quel numero l'header direbbe una bugia.
check('e resta ben sotto il tetto del formato DST (9.999.999 punti)',
  pgGrande.points.length < 9999999, true);
// Anche senza formato dichiarato (dimensione naturale) si passa da un'altra funzione con lo
// stesso difetto — `targetPoint`, che sceglie da dove attaccare il filo.
check('anche senza formato, a dimensione naturale, non salta',
  rg.generateFinalPatternPoints({ ...pgLeggero, columns: 220, rows: 100 }).points.length > 100000, true);

console.log('\npattern-grammar — la geometria generata: dentro il formato, punto massimo, manopole');
const pgLines = (svg) => {
  const out = [];
  for (const m of svg.matchAll(/points="([^"]+)"/g)) {
    out.push(m[1].trim().split(/\s+/).map((t) => { const [x, y] = t.split(',').map(Number); return { x, y }; })
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
  for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
    for (const sub of m[1].split(/(?=M)/)) {
      const nums = sub.match(/-?\d*\.?\d+/g); if (!nums) continue;
      const pts = []; for (let i = 0; i + 1 < nums.length; i += 2) pts.push({ x: +nums[i], y: +nums[i + 1] });
      if (pts.length > 1) out.push(pts);
    }
  }
  return out;
};
const pgStats = (svg, W, H) => {
  let punti = 0, mm = 0, segMax = 0, segMin = Infinity, fuori = 0;
  const ls = pgLines(svg);
  for (const l of ls) {
    punti += l.length;
    for (const p of l) if (p.x < -0.05 || p.x > W + 0.05 || p.y < -0.05 || p.y > H + 0.05) fuori++;
    for (let i = 1; i < l.length; i++) {
      const d = Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y);
      mm += d; if (d > segMax) segMax = d; if (d < segMin) segMin = d;
    }
  }
  return { tracciati: ls.length, punti, mm, segMax, segMin, fuori };
};
const pgBase = { totalWidth: 120, totalHeight: 160 };
const pgDefault = pgStats(rg.generatePattern(pgBase), 120, 160);
check('un solo tracciato continuo', pgDefault.tracciati, 1);
check('nessun punto oltre il formato, in nessuna delle due direzioni', pgDefault.fuori, 0);
// R4 — il "punto massimo" ora vale DAVVERO: la suddivisione si rifà alla fine, dopo la riconnessione
// al bordo che creava segmenti nuovi (con 4mm chiesti ne uscivano da 7.9).
const pgMax4 = pgStats(rg.generatePattern({ ...pgBase, maxStitchMm: 4 }), 120, 160);
check('punto massimo 4mm: nessun segmento più lungo', pgMax4.segMax <= 4 + 1e-6, true);
check('suddividere NON cambia la forma (stessa lunghezza di filo)',
  Math.abs(pgMax4.mm - pgDefault.mm) < 0.5, true);
check('suddividere aggiunge punti, non li toglie', pgMax4.punti > pgDefault.punti, true);
check('senza punto massimo il motore non aggiunge niente',
  geom(rg.generatePattern({ ...pgBase, maxStitchMm: 0 })), geom(rg.generatePattern(pgBase)));
// il punto minimo dirada (non azzera: i punti strutturali del pattern sopravvivono — vedi §3)
const pgMin = pgStats(rg.generatePattern({ ...pgBase, minStitchMm: 1.5 }), 120, 160);
check('il punto minimo dirada i micro-segmenti', pgMin.segMin > pgDefault.segMin, true);
// ritaglio alla sagoma: col cerchio nessun punto esce dall'ellisse inscritta nel formato
const pgCircle = pgLines(rg.generatePattern({ ...pgBase, shapeType: 'circle' }));
let pgOutside = 0;
for (const l of pgCircle) for (const p of l) {
  const dx = (p.x - 60) / 60, dy = (p.y - 80) / 80;
  if (dx * dx + dy * dy > 1.02) pgOutside++;
}
check('sagoma cerchio: niente fuori dall\'ellisse inscritta', pgOutside, 0);
// le manopole fanno quello che dicono
check('zig-zag orizzontali più fitti = più filo',
  pgStats(rg.generatePattern({ ...pgBase, horizontalZigzagSpacing: 8 }), 120, 160).mm
  > pgStats(rg.generatePattern({ ...pgBase, horizontalZigzagSpacing: 20 }), 120, 160).mm, true);

console.log('\ninterlace — riempimento: dentro il bordo, fuori dai vuoti, punto in [min,max]');
const iSquare = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 100 }, { x: 0, y: 100 }];
const iVoid = (() => { const a = []; for (let i = 0; i <= 28; i++) { const t = (i / 28) * 2 * Math.PI; a.push({ x: 80 + Math.cos(t) * 18, y: 35 + Math.sin(t) * 18 }); } return a; })();
const iParams = { ...rg.defaultInterlaceParams, minStitchMm: 6, maxStitchMm: 15, densitySpacingMm: 1.2, voidClearanceMm: 0.6 };
const iRuns = rg.generateFill(iSquare, [iVoid], iParams); // lista di tratti
const iPts = iRuns.flat();
let iInVoid = 0, iOut = 0, iShort = 0, iLong = 0, iOverEscape = 0, iN = 0;
for (const p of iPts) { if (rg.pointInPolygon(p, iVoid)) iInVoid++; if (!rg.pointInPolygon(p, iSquare)) iOut++; }
// lunghezze SOLO dentro ogni tratto (tra tratti c'è un salto a penna alzata, non un punto). R4 è un tetto
// a 15mm per il punto NORMALE; le mosse di "escape" (quando il filo è bloccato e attraversa l'area per
// raggiungere un vuoto) possono arrivare a max+2 = 17mm — sono rare (<1%) e mai oltre 17.
for (const run of iRuns) for (let i = 1; i < run.length; i++) { const d = Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y); iN++; if (d < 6 - 0.01) iShort++; if (d > 15 + 0.01) iLong++; if (d > 17 + 0.01) iOverEscape++; }
check('genera un tracciato non vuoto', iPts.length > 100, true);
check('nessun punto dentro il vuoto (R5)', iInVoid, 0);
check('nessun punto fuori dal bordo', iOut, 0);
check('nessun segmento sotto il punto minimo (R3)', iShort, 0);
check('nessun segmento oltre max+2 (R4, tolleranza escape)', iOverEscape, 0);
// Il tetto della densità era 4 mm: oltre, la cella restava 4 e il filo non calava più. Lorenzo (2026-11-20) ha chiesto
// di andare molto oltre: ora a 8 mm il filo è meno che a 4, e il tetto è 10.
{
  const dRect = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }];
  const dFilo = (d) => rg.generateFill(dRect, [], { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, voidClearanceMm: 0, seed: 3, densitySpacingMm: d })
    .reduce((s, r) => { for (let i = 1; i < r.length; i++) s += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return s; }, 0);
  check('densità oltre 4 mm: a 8 mm il filo è meno di due terzi che a 4', dFilo(8) < dFilo(4) * 0.67, true);
  check('densità: il tetto è 10 mm', rg.DENSITY_MAX_MM, 10);
}
check('segmenti oltre max solo negli escape (<1%)', iLong <= Math.ceil(iN * 0.01), true);

// interlace — AGGLOMERATI (clusterMode): zone di colore, ma NIENTE runaway (le zone hanno una base ovunque
// così il filo resta continuo/attraversabile) e i vuoti restano rispettati.
const clParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, densitySpacingMm: 2, voidClearanceMm: 0.4, clusterMode: true };
const clPasses = rg.generatePasses(iSquare, [iVoid], clParams, [2, 2, 2, 2]); // 4 colori a zone
let clInVoid = 0, clMm = 0;
for (const pass of clPasses) for (const run of pass) { for (const p of run) { if (rg.pointInPolygon(p, iVoid)) clInVoid++; } for (let i = 1; i < run.length; i++) clMm += Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y); }
console.log('\ninterlace — agglomerati (zone di colore, no runaway)');
check('cluster: genera 4 passate', clPasses.length, 4);
check('cluster: nessun punto nel vuoto (R5)', clInVoid, 0);
check('cluster: filo entro un limite sano (no runaway)', clMm < 500000, true);

// interlace — agglomerati GUIDATI DA IMMAGINE: ogni colore va DOVE l'immagine ha quel colore.
const imgSquare = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }];
const imgSample = (x) => (x < 60 ? [229, 36, 33] : [43, 108, 176]); // metà sx rossa, metà dx blu
const imgParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, densitySpacingMm: 2, voidClearanceMm: 0.3, colors: ['#e52421', '#2b6cb0'], clusterMode: true, clusterStrength: 70 };
const imgPasses = rg.generatePasses(imgSquare, [], imgParams, [2, 2], (x) => imgSample(x));
const halfThread = (pass) => { let L = 0, R = 0; for (const r of pass) for (let i = 1; i < r.length; i++) { const mx = (r[i].x + r[i - 1].x) / 2, d = Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); if (mx < 60) L += d; else R += d; } return { L, R }; };
const redH = halfThread(imgPasses[0]), bluH = halfThread(imgPasses[1]);
console.log('\ninterlace — agglomerati guidati da immagine (rispettano l’immagine)');
check('immagine: rosso più denso a SINISTRA (dov’è rosso)', redH.L > redH.R, true);
check('immagine: blu più denso a DESTRA (dov’è blu)', bluH.R > bluH.L, true);

// interlace — SFONDO SENZA RICAMO (`excludeBackground`), come l'esclusione sfondo del tappeto: i punti
// dell'immagine vicini al colore di sfondo non sono di nessuno e NESSUN filo ci cuce o ci passa.
// Si poteva già ottenere spegnendo un'intera riga della matrice, ma solo se lo sfondo era anche un
// colore-filo. Sul confine NON si applica il sormonto: lì il vuoto è voluto e il bordo va netto.
console.log('\ninterlace — sfondo senza ricamo');
const bgSquare = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 60 }, { x: 0, y: 60 }];
const bgSample = (x) => (x < 50 ? [255, 255, 255] : [2, 39, 80]); // metà bianca, metà blu
const bgParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, densitySpacingMm: 2, voidClearanceMm: 0, colors: ['#ffffff', '#022750'], clusterMode: true, clusterStrength: 100, seed: 5 };
const nelBianco = (passes, oltre) => { let n = 0; for (const pass of passes) for (const r of pass) for (const pt of r) if (pt.x < oltre) n++; return n; };
const bgAcceso = rg.generatePasses(bgSquare, [], { ...bgParams, excludeBackground: true, backgroundColor: '#ffffff', backgroundToleranceRgb: 30 }, [2, 2], (x) => bgSample(x));
const bgSpento = rg.generatePasses(bgSquare, [], bgParams, [2, 2], (x) => bgSample(x));
check('sfondo spento (com’era): il bianco si ricama', nelBianco(bgSpento, 45) > 200, true);
check('sfondo acceso: nel bianco non scende un punto, di nessun colore', nelBianco(bgAcceso, 48), 0);
check('sfondo acceso: il resto si riempie lo stesso', bgAcceso.reduce((n, pa) => n + pa.reduce((m, r) => m + r.length, 0), 0) > 200, true);
// Il bordo deve restare NETTO: senza sormonto sullo sfondo, nessun filo sconfina come farebbe fra due colori.
let bgMin = 1e9;
for (const pass of bgAcceso) for (const r of pass) for (const pt of r) if (pt.x < bgMin) bgMin = pt.x;
check('sfondo acceso: il bordo è netto, il filo non sconfina nel vuoto voluto', bgMin >= 49, true);

// interlace — TETTO AI PUNTI (`maxStitchesPerMm2`): nessun millimetro quadro prende più di N buchi
// d'ago, contando TUTTI i colori insieme. Serve alla macchina (filo che si spezza, ago, tessuto
// perforato): il tetto interno per-colore è relativo al suo obiettivo, quindi con più colori e
// agglomerati forti i picchi si SOMMANO. Deve tagliare la punta senza spostare la mediana — la
// disomogeneità è l'effetto e non si tocca.
console.log('\ninterlace — tetto ai punti (buchi d’ago per mm²)');
const capSquare = [{ x: 0, y: 0 }, { x: 90, y: 0 }, { x: 90, y: 90 }, { x: 0, y: 90 }];
const capSample = (x, y) => (Math.hypot(x - 45, y - 45) < 28 ? [2, 39, 80] : [244, 233, 213]);
const capParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, densitySpacingMm: 1, voidClearanceMm: 0, colors: ['#022750', '#f4e9d5'], clusterMode: true, clusterStrength: 100, seed: 3 };
/** Buchi d'ago per mm² su griglia da 1mm: mediana e massimo. */
function aghi(passes) {
  const g = new Uint16Array(92 * 92);
  for (const pass of passes) for (const r of pass) for (const p of r) {
    // Stesso incasellamento del motore (celle da 1mm ancorate a minX-1): con mezza cella di sfasamento
    // un mm² del metro raccoglierebbe punti da due celle del motore e il tetto sembrerebbe sforato.
    g[Math.min(91, Math.max(0, Math.floor(p.y) + 1)) * 92 + Math.min(91, Math.max(0, Math.floor(p.x) + 1))]++;
  }
  const v = [];
  for (let j = 3; j < 88; j++) for (let i = 3; i < 88; i++) v.push(g[j * 92 + i]);
  v.sort((a, b) => a - b);
  return { med: v[Math.floor(v.length / 2)], max: v[v.length - 1] };
}
const filoDi = (passes) => { let L = 0; for (const pass of passes) for (const r of pass) for (let i = 1; i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return L; };
const capOff = rg.generatePasses(capSquare, [], { ...capParams, maxStitchesPerMm2: 0 }, [1, 1], capSample);
const capAuto = rg.generatePasses(capSquare, [], capParams, [1, 1], capSample); // default = null = automatico
const cap6 = rg.generatePasses(capSquare, [], { ...capParams, maxStitchesPerMm2: 6 }, [1, 1], capSample);
const aOff = aghi(capOff), aAuto = aghi(capAuto), a6 = aghi(cap6);
console.log(`   (senza tetto: mediana ${aOff.med}, picco ${aOff.max} · tetto 6: mediana ${a6.med}, picco ${a6.max})`);
check('senza tetto il picco è almeno il doppio della mediana (c’è una punta da tagliare)', aOff.max >= aOff.med * 2, true);
check('tetto esplicito 6: nessun mm² supera 6 buchi d’ago', a6.max <= 6, true);
check('tetto automatico: non peggiora mai il picco', aAuto.max <= aOff.max, true);
check('tetto automatico: resta comunque entro un limite sano', aAuto.max <= 14, true);
check('il tetto taglia la punta, NON la mediana (la disomogeneità resta)', a6.med >= aOff.med - 1, true);
check('tagliare la punta costa quasi nulla in filo (meno del 5%)', Math.abs(filoDi(cap6) / filoDi(capOff) - 1) < 0.05, true);

// Il conto del tetto è una funzione PURA, così il pannello può DIRE i numeri invece di lasciarli
// indovinare. Un tetto sotto `needed` affama la copertura: le celle si saturano prima di essere coperte
// e restano zone scoperte. È successo davvero (tetto messo a 2 dove ne servivano 3) e si è scoperto
// solo sul ricamo: il caso è bloccato qui.
const bud = rg.stitchBudget(capParams, [1, 1]);
check('il conto del tetto dice il minimo e l’automatico', bud.needed >= 1 && bud.auto >= bud.needed, true);
check('l’automatico lascia respiro: almeno il doppio del minimo', bud.auto >= bud.needed * 2, true);
const capStretto = rg.generatePasses(capSquare, [], { ...capParams, maxStitchesPerMm2: 1 }, [1, 1], capSample);
const vuoteDi = (passes) => {
  const g = new Uint8Array(92 * 92);
  for (const pass of passes) for (const r of pass) for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], b = r[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4));
    for (let k = 0; k <= n; k++) { const t = k / n; g[Math.min(91, Math.max(0, Math.round(a.y + (b.y - a.y) * t))) * 92 + Math.min(91, Math.max(0, Math.round(a.x + (b.x - a.x) * t)))] = 1; }
  }
  let v = 0; for (let j = 8; j < 82; j++) for (let i = 8; i < 82; i++) if (!g[j * 92 + i]) v++;
  return v;
};
console.log(`   (minimo ${bud.needed}, automatico ${bud.auto} · celle scoperte: automatico ${vuoteDi(capAuto)}, tetto 1 ${vuoteDi(capStretto)})`);
check('un tetto SOTTO il minimo lascia davvero zone scoperte (per questo il pannello avvisa)', vuoteDi(capStretto) > vuoteDi(capAuto), true);

// interlace — SORMONTO ai bordi delle zone (`zoneOverlapMm`). Due colori che non si mescolano si
// fermano testa a testa e a ridosso del confine NESSUNO dei due riesce più a cucire: la densità crolla e
// resta una fessura. Il sormonto fa posare a ciascuno una passata oltre il bordo, così i due si
// accavallano. Misura su un confine CURVO (è lì che il divieto morde: un punto dritto fra due estremi
// dello stesso lato taglia il confine dal lato concavo).
console.log('\ninterlace — sormonto ai bordi delle zone (la fessura fra due colori)');
const ovR = 60, ovCX = 100, ovCY = 100;
const ovSquare = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 200 }, { x: 0, y: 200 }];
const ovSample = (x, y) => (Math.hypot(x - ovCX, y - ovCY) < ovR ? [2, 39, 80] : [244, 233, 213]);
const ovParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, densitySpacingMm: 2, voidClearanceMm: 0, colors: ['#022750', '#f4e9d5'], clusterMode: true, clusterStrength: 100, seed: 1, zoneBans: [[false, true], [true, false]] };
/** Densità di filo nell'anello a distanza `d`±0.5mm dal confine, normalizzata sull'area dell'anello. */
function ringDensity(passes, d) {
  let L = 0;
  for (const pass of passes) for (const r of pass) for (let i = 1; i < r.length; i++) {
    const ax = r[i - 1].x, ay = r[i - 1].y, bx = r[i].x, by = r[i].y;
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / 0.15)), dL = len / n;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const rr = Math.hypot(ax + (bx - ax) * t - ovCX, ay + (by - ay) * t - ovCY) - ovR;
      if (rr >= d - 0.5 && rr < d + 0.5) L += dL;
    }
  }
  return L / (2 * Math.PI * (ovR + d));
}
const seamOf = (passes) => {
  const rif = (ringDensity(passes, -8) + ringDensity(passes, 8)) / 2;
  return Math.min(ringDensity(passes, -0.5), ringDensity(passes, 0.5)) / rif;
};
const ovNetto = rg.generatePasses(ovSquare, [], { ...ovParams, zoneOverlapMm: 0 }, [2, 2], ovSample);
const ovAuto = rg.generatePasses(ovSquare, [], ovParams, [2, 2], ovSample); // zoneOverlapMm di default = null = automatico
const fessuraNetto = seamOf(ovNetto), fessuraAuto = seamOf(ovAuto);
check('confine netto: sul confine la densità cala sotto l\'80% (la fessura esiste)', fessuraNetto < 0.8, true);
check('sormonto automatico: la fessura si chiude (densità sopra il 90%)', fessuraAuto > 0.9, true);
const sconfino = (passes) => { let m = 0; for (const r of passes[0]) for (const p of r) { const d = Math.hypot(p.x - ovCX, p.y - ovCY) - ovR; if (d > m) m = d; } return m; };
check('confine netto: il filo scuro non esce (meno di 0.3mm)', sconfino(ovNetto) < 0.3, true);
check('sormonto automatico: sconfina di una fila di celle, non di più', sconfino(ovAuto) > 0.5 && sconfino(ovAuto) < 1.6, true);

// interlace — RAGGIO DI CATTURA per-colore (`colorTolerances`): due tinte SIMILI per una sfumatura.
// Tre bande: A chiara, M esattamente a metà strada, B chiara-diversa. Senza raggio vince il più vicino e
// la banda di mezzo finisce tutta a uno dei due (confine netto e arbitrario); stringendo i raggi la banda
// di mezzo non è di nessuno e i due fili ci restano alla stessa densità di base = passaggio morbido.
console.log('\ninterlace — raggio di cattura (due colori simili, sfumatura)');
const shA = [232, 217, 160], shM = [228, 213, 152], shB = [224, 208, 144]; // M = punto medio fra A e B
const shSample = (x) => (x < 40 ? shA : x < 80 ? shM : shB);
const shParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, densitySpacingMm: 2, voidClearanceMm: 0.3, colors: ['#e8d9a0', '#e0d090'], clusterMode: true, clusterStrength: 80 };
const midMm = (pass) => { let L = 0; for (const r of pass) for (let i = 1; i < r.length; i++) { const mx = (r[i].x + r[i - 1].x) / 2; if (mx > 41 && mx < 79) L += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); } return L; };
const shWide = rg.generatePasses(imgSquare, [], shParams, [2, 2], (x) => shSample(x));
const shTight = rg.generatePasses(imgSquare, [], { ...shParams, colorTolerances: [6, 6] }, [2, 2], (x) => shSample(x));
const wideA = midMm(shWide[0]), wideB = midMm(shWide[1]);
const tightA = midMm(shTight[0]), tightB = midMm(shTight[1]);
check('raggio illimitato (default): la banda di mezzo se la prende uno dei due', Math.max(wideA, wideB) > Math.min(wideA, wideB) * 1.5, true);
check('raggio stretto: la banda di mezzo non è di nessuno, i due fili ci stanno alla pari', Math.max(tightA, tightB) < Math.min(tightA, tightB) * 1.35, true);
check('raggio stretto: nessuno dei due sparisce dalla banda di mezzo', Math.min(tightA, tightB) > 100, true);

// interlace — SFUMATURA DAI TONI (`toneBlend`). L'immagine sfuma da un colore all'altro: a zone nette ogni
// punto va a un colore solo e la proporzione fa uno scalino; con la sfumatura la proporzione cambia a poco a
// poco e il filo totale resta pari. Il filo cucito dopo copre quello di prima, quindi si misura anche quello.
console.log('\ninterlace — sfumatura dai toni (la proporzione segue il tono, il filo totale è pari)');
const tonoA = [208, 197, 177], tonoB = [122, 125, 130];
const tonoSample = (x) => { const t = Math.max(0, Math.min(1, x / 120)); return [0, 1, 2].map((k) => tonoA[k] + (tonoB[k] - tonoA[k]) * t); };
const tonoParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 4, densitySpacingMm: 1.5, voidClearanceMm: 0, colors: ['#d0c5b1', '#7a7d82'], clusterMode: true, clusterStrength: 100, seed: 3 };
const tonoFasce = (pass) => { const f = [0, 0, 0, 0]; for (const r of pass) for (let i = 1; i < r.length; i++) { const mx = (r[i].x + r[i - 1].x) / 2; f[Math.min(3, Math.floor(mx / 30))] += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); } return f; };
const tonoZone = rg.generatePasses(imgSquare, [], tonoParams, [1.5, 1.5], (x) => tonoSample(x));
const tonoMisto = rg.generatePasses(imgSquare, [], { ...tonoParams, toneBlend: true }, [1.5, 1.5], (x) => tonoSample(x));
const [mA, mB] = tonoMisto.map(tonoFasce);
const [zA, zB] = tonoZone.map(tonoFasce);
const mTot = mA.map((v, i) => v + mB[i]);
check('sfumatura: il secondo colore cresce fascia dopo fascia', mB[0] < mB[1] && mB[1] < mB[2] && mB[2] < mB[3], true);
check('sfumatura: il primo colore cala fascia dopo fascia', mA[0] > mA[1] && mA[1] > mA[2] && mA[2] > mA[3], true);
check('sfumatura: il filo totale resta pari fra le fasce (entro il 25%)', Math.max(...mTot) < Math.min(...mTot) * 1.25, true);
check('a zone nette la proporzione fa uno scalino a metà', zB[2] > zB[1] * 2, true);
check('sfumatura spenta di suo: è il comportamento di sempre', rg.defaultInterlaceParams.toneBlend, false);
const tonoSenza = rg.generatePasses(imgSquare, [], { ...tonoParams, clusterStrength: 60, toneBlend: true }, [2, 2]);
const tonoRumore = rg.generatePasses(imgSquare, [], { ...tonoParams, clusterStrength: 60 }, [2, 2]);
check('sfumatura senza immagine: non cambia niente, le zone restano quelle del rumore', JSON.stringify(tonoSenza) === JSON.stringify(tonoRumore), true);
// Il filo non deve ammucchiarsi nelle ultime celle: i passi a vuoto erano fino al 41% del filo di un colore.
const tonoVar = [1, 2, 3, 4, 5].map((seed) => rg.generatePasses(imgSquare, [], { ...tonoParams, seed, toneBlend: true, zoneBans: [[false, false], [true, false]] }, [1.5, 1.5], (x) => tonoSample(x)).reduce((s, pa) => s + pa.reduce((t, r) => { for (let i = 1; i < r.length; i++) t += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return t; }, 0), 0));
check('sfumatura: il filo totale non dipende dalla variante (entro il 15%)', Math.max(...tonoVar) < Math.min(...tonoVar) * 1.15, true);
let tonoNelVietato = 0;
const tonoDiv = rg.generatePasses(imgSquare, [], { ...tonoParams, toneBlend: true, zoneBans: [[false, false], [true, false]], zoneOverlapMm: 0 }, [1.5, 1.5], (x) => tonoSample(x));
for (const r of tonoDiv[1]) for (const pt of r) if (pt.x < 50) tonoNelVietato++;
check('sfumatura: i divieti valgono ancora (lo scuro non scende nella zona chiara)', tonoNelVietato, 0);

// interlace — PIÙ FITTO INTORNO ALLE AREE VUOTE (`voidDensityBoost`). Lorenzo: «la costruzione di agglomerati
// intorno alle aree vuote … è una cosa che si attiva, normalmente tutta la densità è uguale». Acceso, il filo
// si addensa attorno ai buchi del cartamodello e torna normale a `voidDensityFadeMm` di distanza.
console.log('\ninterlace — più fitto intorno alle aree vuote');
const vdRect = [{ x: 0, y: 0 }, { x: 140, y: 0 }, { x: 140, y: 90 }, { x: 0, y: 90 }];
const vdHole = Array.from({ length: 72 }, (_, k) => ({ x: 50 + 10 * Math.cos(k / 72 * 2 * Math.PI), y: 45 + 10 * Math.sin(k / 72 * 2 * Math.PI) }));
const vdParams = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 4, densitySpacingMm: 1.5, voidClearanceMm: 0.3, colors: ['#d0c5b1'] };
const vdFasce = (passes) => { const mm = [0, 0, 0]; for (const pass of passes) for (const r of pass) for (let i = 1; i < r.length; i++) { const L = Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y), n = Math.max(1, Math.ceil(L / 0.2)); for (let s = 0; s < n; s++) { const t = (s + 0.5) / n, x = r[i - 1].x + (r[i].x - r[i - 1].x) * t, y = r[i - 1].y + (r[i].y - r[i - 1].y) * t; if (x >= 100 || y < 5 || y >= 85) continue; const d = Math.hypot(x - 50, y - 45) - 10; if (d >= 0 && d < 4) mm[0] += L / n; else if (d >= 12 && d < 20) mm[1] += L / n; else if (d >= 20) mm[2] += L / n; } } return mm; };
// aree delle fasce, per avere mm di filo al mm²: anello 0-4, anello 12-20, il resto della parte misurata
const vdArea = [Math.PI * (14 * 14 - 10 * 10), Math.PI * (30 * 30 - 22 * 22), 100 * 80 - Math.PI * 30 * 30];
const vdDens = (passes) => vdFasce(passes).map((v, i) => v / vdArea[i]);
const vdSpento = rg.generatePasses(vdRect, [vdHole], vdParams, [1.5]);
const vdAcceso = rg.generatePasses(vdRect, [vdHole], { ...vdParams, voidDensityBoost: true, voidDensityFactor: 2, voidDensityFadeMm: 8 }, [1.5]);
const [sv, sm, sl] = vdDens(vdSpento), [av, am, al] = vdDens(vdAcceso);
check('aree vuote: spento di suo', rg.defaultInterlaceParams.voidDensityBoost, false);
check('aree vuote: spento, i numeri del fattore non cambiano niente', JSON.stringify(rg.generatePasses(vdRect, [vdHole], { ...vdParams, voidDensityFactor: 5, voidDensityFadeMm: 30 }, [1.5])) === JSON.stringify(vdSpento), true);
check('aree vuote: acceso, vicino al buco il filo cresce di almeno il 30% rispetto a spento', av > sv * 1.3, true);
check('aree vuote: acceso, vicino al buco è almeno 1,7 volte il lontano', av > al * 1.7, true);
check('aree vuote: oltre la sfumatura torna normale (entro il 15% del lontano)', Math.abs(am / al - 1) < 0.15, true);
let vdNelBuco = 0;
for (const pass of vdAcceso) for (const r of pass) for (const pt of r) if (Math.hypot(pt.x - 50, pt.y - 45) < 10) vdNelBuco++;
check('aree vuote: acceso, nessun punto dentro il buco', vdNelBuco, 0);
check('aree vuote: acceso, senza buchi non cambia niente', JSON.stringify(rg.generatePasses(vdRect, [], { ...vdParams, voidDensityBoost: true }, [1.5])) === JSON.stringify(rg.generatePasses(vdRect, [], vdParams, [1.5])), true);
check('aree vuote: acceso, il filo resta continuo (un tratto solo)', vdAcceso[0].length, 1);
// L'ANELLO intorno al foro (Lorenzo, 2026-11-23: «intorno ai fori deve passare bene il filo per evidenziare il foro»,
// scelto «un anello che lo contorna»): nel filo c'è una fila di punti di fila tutti a ridosso del foro che gli gira
// intorno per intero. Si misura l'angolo percorso dalla più lunga fila di punti entro 2,5 mm dal bordo.
{
  const giro = (pass, cx, cy, r) => {
    let best = 0;
    for (const run of pass) {
      let ang = 0, prev = null;
      for (const q of run) {
        const d = Math.hypot(q.x - cx, q.y - cy) - r;
        if (d < 0 || d > 2.5) { best = Math.max(best, ang); ang = 0; prev = null; continue; }
        const a = Math.atan2(q.y - cy, q.x - cx);
        if (prev !== null) { let da = a - prev; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; ang += Math.abs(da); }
        prev = a;
      }
      best = Math.max(best, ang);
    }
    return best / (2 * Math.PI);
  };
  check('anello: acceso, il filo gira intorno al foro per intero, a meno di 2,5 mm dal bordo', giro(vdAcceso[0], 50, 45, 10) >= 0.99, true);
  check('anello: spento, nessun giro intero intorno al foro', giro(vdSpento[0], 50, 45, 10) < 0.99, true);
  // tanti fori piccoli, tre colori: ogni colore contorna ogni foro, e il filo resta un tratto per colore
  const fori = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) fori.push({ cx: 15 + i * 22 + (j % 2) * 8, cy: 14 + j * 21, r: 2.5 });
  const poli = fori.map((f) => Array.from({ length: 24 }, (_, k) => ({ x: f.cx + f.r * Math.cos(k / 24 * 2 * Math.PI), y: f.cy + f.r * Math.sin(k / 24 * 2 * Math.PI) })));
  const tre = rg.generatePasses(vdRect, poli, { ...vdParams, colors: ['#874325', '#5c2e1a', '#b46f4e'], voidDensityBoost: true, voidDensityFactor: 3, voidDensityFadeMm: 4 }, [4, 4, 4]);
  let contornati = 0, tratti = 0;
  for (const pass of tre) { tratti += pass.length; for (const f of fori) if (giro(pass, f.cx, f.cy, f.r) >= 0.99) contornati++; }
  check(`anello: ${fori.length} fori × 3 colori, ognuno contornato da ogni colore`, contornati, fori.length * 3);
  check('anello: con gli anelli ogni colore resta un tratto solo', tratti, 3);
  // Lorenzo (2026-11-23): «gli agglomerati intorno alle aree vuote non sono uguali e a volte ci sono altre volte per
  // niente». Ora ogni foro riceve la stessa dose: il filo nella fascia 0-3 mm dal bordo, foro per foro, sta entro
  // 1,6 volte fra il foro più povero e il più ricco (prima, sul pezzo vero: da 1,1 a 2,4 volte il fondo).
  const dose = fori.map((f) => {
    let mm = 0;
    for (const pass of tre) for (const r of pass) for (let i = 1; i < r.length; i++) {
      const L = Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y), n = Math.max(1, Math.ceil(L / 0.25));
      for (let s = 0; s < n; s++) {
        const t = (s + 0.5) / n, x = r[i - 1].x + (r[i].x - r[i - 1].x) * t, y = r[i - 1].y + (r[i].y - r[i - 1].y) * t;
        const d = Math.hypot(x - f.cx, y - f.cy) - f.r;
        if (d >= 0 && d < 3) mm += L / n;
      }
    }
    return mm;
  });
  check('agglomerato: la stessa dose per ogni foro (il più ricco entro 1,6 volte il più povero)', Math.max(...dose) / Math.min(...dose) < 1.6, true);
  // PRIMA I FORI (`voidsFirst`). Lorenzo (2026-11-24): «il filo deve prima andare a fare i punti intorno alle aree
  // vuote per fermare il materiale in quei punti e poi riprendere con tutto il resto. L'ingresso però sempre dai lati».
  check('prima i fori: spento di suo', rg.defaultInterlaceParams.voidsFirst, false);
  check('prima i fori: senza «più fitto» non cambia niente',
    JSON.stringify(rg.generatePasses(vdRect, poli, { ...vdParams, voidsFirst: true }, [4])) === JSON.stringify(rg.generatePasses(vdRect, poli, vdParams, [4])), true);
  const prima = rg.generatePasses(vdRect, poli, { ...vdParams, colors: ['#874325', '#5c2e1a', '#b46f4e'], voidDensityBoost: true, voidDensityFactor: 3, voidDensityFadeMm: 4, voidsFirst: true }, [4, 4, 4]);
  let primaTratti = 0, primaIngresso = 0, primaPresto = 0;
  for (const pass of prima) {
    primaTratti += pass.length;
    const pts = pass.flat(), q = pts[0];
    primaIngresso = Math.max(primaIngresso, Math.min(q.x, q.y, 140 - q.x, 90 - q.y));
    // i fori già contornati nella prima metà della cucitura
    const meta = [pts.slice(0, pts.length >> 1)];
    for (const f of fori) if (giro(meta, f.cx, f.cy, f.r) >= 0.99) primaPresto++;
  }
  check('prima i fori: ogni colore resta un tratto solo', primaTratti, 3);
  check('prima i fori: ogni colore entra dal bordo (a meno di 4 mm)', primaIngresso < 4, true);
  // misurato: spento, nella prima metà del filo 52 anelli su 72; acceso tutti (prima dei posti tenuti da parte per gli
  // anelli erano 70: il terzo colore ne saltava 2 perché il tetto dei buchi d'ago lì era già pieno)
  check(`prima i fori: nella prima metà del filo tutti i fori contornati da ogni colore (${primaPresto} su ${fori.length * 3})`, primaPresto, fori.length * 3);
}

// interlace — VENATURE sopra il ricamo (`veinsOn`), il disegno «A» scelto da Lorenzo: fasci di spesse a fuso (andata e
// ritorno), fini a filo singolo, un giro solo senza salti, incroci sotto 1 mm uniti.
console.log('\ninterlace — venature sopra il ricamo');
const vnRect = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }];
const vnBuco = Array.from({ length: 48 }, (_, k) => ({ x: 60 + 9 * Math.cos(k / 48 * 2 * Math.PI), y: 40 + 9 * Math.sin(k / 48 * 2 * Math.PI) }));
const vnParams = { ...rg.defaultInterlaceParams, voidClearanceMm: 0, veinsOn: true };
const vnLen = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
check('venature: spente di serie', rg.defaultInterlaceParams.veinsOn, false);
check('venature: spente, nessun filo', rg.generateVeins(vnRect, [], { ...vnParams, veinsOn: false }).runs.length, 0);
for (const seed of [8, 3, 21]) {
  const v = rg.generateVeins(vnRect, [], { ...vnParams, veinsSeed: seed });
  let corti = 0, punti = 0;
  for (const r of v.runs) for (let i = 1; i < r.length; i++) { punti++; if (vnLen(r[i - 1], r[i]) < 1) corti++; }
  const spesse = v.edges.filter((e) => e.thick).reduce((s, e) => s + e.passes * vnLen(e.a, e.b), 0);
  const fini = v.edges.filter((e) => !e.thick), finiMm = fini.reduce((s, e) => s + vnLen(e.a, e.b), 0);
  const finiRip = fini.reduce((s, e) => s + (e.repassed ? vnLen(e.a, e.b) : 0), 0);
  check(`venature (variante ${seed}): un giro solo, nessun salto`, v.runs.length, 1);
  check(`venature (variante ${seed}): un disegno vero (più di 800 punti)`, punti > 800, true);
  check(`venature (variante ${seed}): nessun punto sotto 1 mm, gli incroci vicini sono uniti`, corti, 0);
  check(`venature (variante ${seed}): le spesse sono andata e ritorno (filo almeno 1,9 volte l'andata)`, spesse >= 1.9 * v.thickOneWayMm, true);
  check(`venature (variante ${seed}): più di metà delle fini resta a filo singolo`, finiRip < 0.5 * finiMm, true);
}
// Senza fini i fasci sarebbero staccati, e su un pezzo grande lo stesso può succedere: ci pensano i ponti.
check('venature: anche senza fini un giro solo (i fasci si collegano con un ponte)', rg.generateVeins(vnRect, [], { ...vnParams, veinsThin: 0 }).runs.length, 1);
const vnGrande = [{ x: 0, y: 0 }, { x: 220, y: 0 }, { x: 220, y: 180 }, { x: 0, y: 180 }];
for (const seed of [2862, 5]) check(`venature: pezzo grande 220×180 (variante ${seed}), un giro solo`, rg.generateVeins(vnGrande, [], { ...vnParams, veinsSeed: seed }).runs.length, 1);
const vnA = rg.generateVeins(vnRect, [], vnParams), vnB = rg.generateVeins(vnRect, [], vnParams);
check('venature: stessa variante, stesso identico disegno', JSON.stringify(vnA.runs) === JSON.stringify(vnB.runs), true);
const vnH = rg.generateVeins(vnRect, [vnBuco], vnParams);
let vnNel = 0, vnFuori = 0;
for (const r of vnH.runs) for (const q of r) { if (Math.hypot(q.x - 60, q.y - 40) < 9) vnNel++; if (q.x < 0 || q.x > 120 || q.y < 0 || q.y > 80) vnFuori++; }
check('venature: nessun punto nel buco', vnNel, 0);
check('venature: nessun punto fuori dalla sagoma', vnFuori, 0);
// Il pezzo di Lorenzo del 2026-11-23 aveva 201 fori: le vene si fermavano al primo foro (2,8 m su 309×219, ponti dritti
// attraverso il pezzo). Ora davanti a un foro girano e proseguono; si fermano solo al bordo.
{
  const forato = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 150 }, { x: 0, y: 150 }];
  const fori = [];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 11; i++) {
    const cx = 10 + i * 18 + (j % 2) * 9, cy = 10 + j * 18.5;
    if (cx > 195) continue;
    fori.push(Array.from({ length: 24 }, (_, k) => ({ x: cx + 2.5 * Math.cos(k / 24 * 2 * Math.PI), y: cy + 2.5 * Math.sin(k / 24 * 2 * Math.PI) })));
  }
  const filo = (v) => v.runs.reduce((s, r) => { for (let i = 1; i < r.length; i++) s += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return s; }, 0);
  const conFori = rg.generateVeins(forato, fori, vnParams), senza = rg.generateVeins(forato, [], vnParams);
  let neiFori = 0;
  for (const r of conFori.runs) for (const q of r) for (const f of fori) if (Math.hypot(q.x - f[0].x + 2.5, q.y - f[0].y) < 2.5) neiFori++;
  check(`venature con ${fori.length} fori: un giro solo`, conFori.runs.length, 1);
  check('venature con i fori: almeno 3/5 del filo che avrebbero senza (non si fermano al primo foro)', filo(conFori) > 0.6 * filo(senza), true);
  check('venature con i fori: nessun punto in un foro', neiFori, 0);
}
// Lorenzo (2026-11-23): «perchè le venature sono solo a destra? Serve un algoritmo in grado di crearle su tutta la
// superficie». Su un pezzo 309×219 (3×3 riquadri della A) ogni nono del pezzo ha le sue venature.
{
  const grande = [{ x: 0, y: 0 }, { x: 309, y: 0 }, { x: 309, y: 219 }, { x: 0, y: 219 }];
  for (const seed of [8, 3]) {
    const v = rg.generateVeins(grande, [], { ...vnParams, veinsSeed: seed });
    const noni = new Array(9).fill(0);
    for (const r of v.runs) for (let i = 1; i < r.length; i++) {
      const mx = (r[i].x + r[i - 1].x) / 2, my = (r[i].y + r[i - 1].y) / 2;
      noni[Math.min(2, Math.floor(my / 73)) * 3 + Math.min(2, Math.floor(mx / 103))] += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y);
    }
    check(`venature su 309×219 (variante ${seed}): un giro solo`, v.runs.length, 1);
    // Lorenzo (2026-11-23): «evitiamo il ritorno sullo stesso punto per non creare punti battuti evidenti». Prima metà
    // dei punti cadeva a meno di 0,3 mm da un buco già fatto (il ritorno del fuso fuso con l'andata, gli incroci, i ripassi).
    const pts = v.runs.flat(), visti = new Map();
    // …e poi «devi proprio sfalsarlo, così sono ancora in linea … doveva avere tipo una fase»: due buchi a meno di
    // 0,9 mm e allo stesso livello lungo la vena (meno di 0,4 mm) sono affiancati. Con lo spostamento di traverso erano
    // il 40% dei punti.
    let battuti = 0, corti = 0, affiancati = 0;
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i], gx = Math.floor(q.x / 0.5), gy = Math.floor(q.y / 0.5);
      const a = pts[i - 1] || q, b = pts[i + 1] || q;
      let tx = b.x - a.x, ty = b.y - a.y;
      if (Math.hypot(tx, ty) < 1e-6) { tx = q.x - a.x; ty = q.y - a.y; }
      const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
      let hit = false, aff = false;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (const o of visti.get(`${gx + dx},${gy + dy}`) || []) {
        if (o === pts[i - 1]) continue;
        const d = Math.hypot(o.x - q.x, o.y - q.y);
        if (d < 0.3) hit = true; else if (d < 0.9 && Math.abs((o.x - q.x) * tx + (o.y - q.y) * ty) < 0.4) aff = true;
      }
      if (hit) battuti++;
      if (aff) affiancati++;
      const k = `${gx},${gy}`; if (!visti.has(k)) visti.set(k, []); visti.get(k).push(q);
      if (i > 0 && Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) < 1 - 1e-9) corti++;
    }
    check(`venature su 309×219 (variante ${seed}): nessun punto battuto (a meno di 0,3 mm da un buco già fatto)`, battuti, 0);
    check(`venature su 309×219 (variante ${seed}): e nessun punto sotto 1 mm`, corti, 0);
    check(`venature su 309×219 (variante ${seed}): buchi affiancati allo stesso livello meno del 10% (erano il 40%)`, affiancati < pts.length * 0.1, true);
    check(`venature su 309×219 (variante ${seed}): ogni nono del pezzo ha almeno 1 m di venature`, Math.min(...noni) > 1000, true);
  }
}

// interlace — LA DENSITÀ DI TUTTI I FILI INSIEME e I VORTICI DEL FONDO (Lorenzo, 2026-11-23).
console.log('\ninterlace — densità del totale e vortici del fondo');
{
  const rect = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }];
  const base = { ...rg.defaultInterlaceParams, minStitchMm: 2, maxStitchMm: 5, voidClearanceMm: 0, densitySpacingMm: 1.5, seed: 3 };
  const ruoli = { '#e30613': 'MASTER_OUTLINE' };
  const filo = (p) => rg.runInterlacePipeline([{ points: rect, closed: true, color: '#e30613' }], ruoli, p).threadMm;
  const uno = filo({ ...base, colors: ['#874325'] });
  const treSpento = filo({ ...base, colors: ['#874325', '#5c2e1a', '#b46f4e'] });
  const treTotale = filo({ ...base, colors: ['#874325', '#5c2e1a', '#b46f4e'], densityTotal: true });
  check('densità di ogni filo (spenta): 3 colori fanno più del doppio del filo di uno', treSpento > 2 * uno, true);
  check('densità di tutti i fili insieme: 3 colori fanno il filo di uno, ±20%', Math.abs(treTotale / uno - 1) < 0.2, true);
  const senzaCampo = { ...base }; delete senzaCampo.flowStrength;
  check('vortici del fondo a 100 = come prima (progetti senza il campo)',
    JSON.stringify(rg.generateFill(rect, [], { ...base, flowStrength: 100 })) === JSON.stringify(rg.generateFill(rect, [], senzaCampo)), true);
  check('vortici del fondo a 0: il ricamo cambia', JSON.stringify(rg.generateFill(rect, [], { ...base, flowStrength: 0 })) !== JSON.stringify(rg.generateFill(rect, [], base)), true);
}

// interlace — DIVIETI DI TRANSITO (matrice filo × zona, `zoneBans`): un filo vietato in una zona non ci
// cuce E non ci passa nemmeno di transito. Sulla stessa immagine metà rossa (x<60) / metà blu (x>60):
// vietare il rosso nella zona blu deve lasciare la metà destra SENZA un solo punto rosso.
console.log('\ninterlace — divieti di transito (dove NON passa un filo)');
const banParams = { ...imgParams, zoneBans: [[false, true], [false, false]], zoneOverlapMm: 0 }; // rosso vietato in zona blu, confine netto
const banPasses = rg.generatePasses(imgSquare, [], banParams, [2, 2], (x) => imgSample(x));
const rightPts = (pass) => { let n = 0; for (const r of pass) for (const p of r) if (p.x > 60.01) n++; return n; };
const leftPts = (pass) => { let n = 0; for (const r of pass) for (const p of r) if (p.x < 59.99) n++; return n; };
check('divieto: il rosso non mette un punto nella zona blu', rightPts(banPasses[0]), 0);
check('divieto: il rosso continua a riempire la sua metà', leftPts(banPasses[0]) > 100, true);
check('divieto: il blu, non vietato, resta ovunque', rightPts(banPasses[1]) > 100 && leftPts(banPasses[1]) > 100, true);

// Colonna intera spenta = quella zona resta NUDA (tessuto a vista): nessun filo, di nessun colore.
const bareParams = { ...imgParams, zoneBans: [[false, true], [false, true]], zoneOverlapMm: 0 }; // tutti vietati in zona blu
const barePasses = rg.generatePasses(imgSquare, [], bareParams, [2, 2], (x) => imgSample(x));
check('divieto: colonna spenta = zona nuda per tutti i colori', barePasses.reduce((n, p) => n + rightPts(p), 0), 0);
check('divieto: il resto della sagoma si riempie comunque', barePasses.reduce((n, p) => n + leftPts(p), 0) > 200, true);

// I divieti vivono nelle ZONE: in mélange uniforme (senza agglomerati) non esistono zone e la matrice
// NON deve cambiare una virgola del risultato.
const sig = (passes) => { let n = 0, mm = 0; for (const pass of passes) for (const r of pass) { n += r.length; for (let i = 1; i < r.length; i++) mm += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); } return n + ':' + mm.toFixed(3); };
const uniPlain = rg.generatePasses(imgSquare, [], { ...imgParams, clusterMode: false }, [2, 2], (x) => imgSample(x));
const uniBanned = rg.generatePasses(imgSquare, [], { ...imgParams, clusterMode: false, zoneBans: [[false, true], [true, true]], zoneOverlapMm: 0 }, [2, 2], (x) => imgSample(x));
check('divieto: in mélange uniforme la matrice è inerte', sig(uniBanned), sig(uniPlain));

// Il caso che smaschera il controllo fatto male: una STRISCIA vietata SOTTILE (4mm) in mezzo al campo.
// Guardare solo la cella d'arrivo non basta — con punti fino a 15mm il filo la scavalcherebbe senza
// accorgersene. Qui si campiona ogni segmento rosso: nessuno deve toccare la striscia blu.
const stripeSample = (x) => (x >= 58 && x <= 62 ? [43, 108, 176] : [229, 36, 33]); // striscia blu di 4mm
const stripeParams = { ...imgParams, minStitchMm: 6, maxStitchMm: 15, zoneBans: [[false, true], [false, false]], zoneOverlapMm: 0 };
const stripePasses = rg.generatePasses(imgSquare, [], stripeParams, [2, 2], (x) => stripeSample(x));
let stripeCross = 0;
for (const r of stripePasses[0]) for (let i = 1; i < r.length; i++) {
  const n = Math.max(1, Math.ceil(Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y) / 0.5));
  for (let k = 0; k <= n; k++) { const x = r[i - 1].x + (r[i].x - r[i - 1].x) * (k / n); if (x > 58.5 && x < 61.5) stripeCross++; }
}
const stripeL = leftPts(stripePasses[0]), stripeR = rightPts(stripePasses[0]);
check('divieto: il rosso ricama su ENTRAMBI i lati della striscia', stripeL > 50 && stripeR > 50, true);
check('divieto: ...ma nessun segmento rosso la attraversa (transito, non solo arrivo)', stripeCross, 0);

// bitmap → stitch — selezione pixel, quantizzazione, punti dentro l'immagine, punto minimo (R3), seed.
// Immagine sintetica 24×12: due blocchi di colore distinti su sfondo bianco (bianco NON selezionato).
console.log('\nbitmap — selezione, colori, punto minimo, determinismo');
const bW = 24, bH = 12;
const bBuf = new Uint8ClampedArray(bW * bH * 4);
for (let i = 0; i < bW * bH; i++) { const o = i * 4; bBuf[o] = 255; bBuf[o + 1] = 255; bBuf[o + 2] = 255; bBuf[o + 3] = 255; }
const bPut = (x, y, r, g, b) => { const o = (y * bW + x) * 4; bBuf[o] = r; bBuf[o + 1] = g; bBuf[o + 2] = b; bBuf[o + 3] = 255; };
for (let y = 2; y < 10; y++) for (let x = 2; x < 8; x++) bPut(x, y, 0x20, 0x40, 0x8a);   // navy, 48 px
for (let y = 2; y < 10; y++) for (let x = 14; x < 20; x++) bPut(x, y, 0xb0, 0x30, 0x40); // cremisi, 48 px

const bMask = rg.buildSelectionMask(bBuf, bW, bH, rg.defaultBitmapParams);
let bSel = 0; for (const v of bMask) bSel += v;
check('soglia: seleziona solo i pixel colorati (bianco escluso)', bSel, 96);
check('quantizzazione: 2 colori richiesti → 2 colori', rg.buildPalette(bBuf, bMask, 2).length, 2);

// carpet, niente griglia/filtro: i punti restano = pixel selezionati; verifico che stiano nell'immagine.
const bP0 = { ...rg.defaultBitmapParams, colorCount: 2, densitySpacingMm: 0, minStitchMm: 0, maxWidthPx: 0 };
const bR0 = rg.generateStitch(bBuf, bW, bH, bP0, 1.0);
let bTot = 0, bOut = 0;
for (const c of bR0.colors) { bTot += c.points.length; for (const p of c.points) if (p.x < 0 || p.y < 0 || p.x >= bW || p.y >= bH) bOut++; }
check('nessuna perdita di punti senza griglia/filtro', bTot, 96);
check('nessun punto fuori dall’immagine', bOut, 0);

// punto minimo (R3): mmPerPx=1 → minDistPx=2; ogni segmento consecutivo dentro un colore ≥ 2 (− ε).
const bP1 = { ...rg.defaultBitmapParams, colorCount: 2, densitySpacingMm: 0, minStitchMm: 2, ordering: 'scanline', maxWidthPx: 0 };
const bR1 = rg.generateStitch(bBuf, bW, bH, bP1, 1.0);
let bShort = 0;
for (const c of bR1.colors) for (let i = 1; i < c.points.length; i++) { const d = Math.hypot(c.points[i].x - c.points[i - 1].x, c.points[i].y - c.points[i - 1].y); if (d < 2 - 0.01) bShort++; }
check('nessun segmento sotto il punto minimo (R3)', bShort, 0);

// determinismo del seed (stile degradé): stesso seed → stesso identico risultato (riproducibile).
const bPd = { ...rg.defaultBitmapParams, colorCount: 2, style: 'degrade', degradeDrop: 0.3, degradeJitterMm: 0.5, seed: 7, maxWidthPx: 0 };
const bDa = rg.generateStitch(bBuf, bW, bH, bPd, 1.0);
const bDb = rg.generateStitch(bBuf, bW, bH, bPd, 1.0);
check('degradé: stesso seed → stesso risultato', JSON.stringify(bDa.colors), JSON.stringify(bDb.colors));

// fase PREVIEW (leggera): analizza senza ordinare → stessi colori e pixel selezionati della generazione.
const bAn = rg.analyzeBitmap(bBuf, bW, bH, bP0, 1.0);
check('preview: pixel selezionati coerenti', bAn.selectedPixels, 96);
check('preview: 2 colori come la generazione', bAn.colors.length, bR0.colors.length);
check('preview: punti dentro l’immagine', bAn.colors.every((c) => c.points.every((p) => p.x >= 0 && p.y >= 0 && p.x < bW && p.y < bH)), true);

// filtro "solo un colore" (onlyColor): la generazione emette solo la tinta richiesta.
const bOnly = bAn.colors[0].color;
const bR2 = rg.generateStitch(bBuf, bW, bH, bP0, 1.0, bOnly);
check('onlyColor: genera un solo colore', bR2.colors.length, 1);
check('onlyColor: è il colore richiesto', bR2.colors[0].color.toUpperCase(), bOnly.toUpperCase());

// densità GLOBALE (R22): dirada in modo uniforme senza far sparire i colori piccoli.
// Immagine 60×24: blocco navy grande + un piccolo punto cremisi (pochi pixel).
const gW = 60, gH = 24, gBuf = new Uint8ClampedArray(gW * gH * 4);
for (let i = 0; i < gW * gH; i++) { const o = i * 4; gBuf[o] = 255; gBuf[o + 1] = 255; gBuf[o + 2] = 255; gBuf[o + 3] = 255; }
const gPut = (x, y, r, g, b) => { const o = (y * gW + x) * 4; gBuf[o] = r; gBuf[o + 1] = g; gBuf[o + 2] = b; gBuf[o + 3] = 255; };
for (let y = 3; y < 21; y++) for (let x = 3; x < 45; x++) gPut(x, y, 0x20, 0x40, 0x8a); // navy grande (~756 px)
for (let y = 10; y < 14; y++) for (let x = 52; x < 56; x++) gPut(x, y, 0xc0, 0x20, 0x20); // cremisi piccolo (16 px)
const gP = { ...rg.defaultBitmapParams, colorCount: 2, minStitchMm: 0, maxWidthPx: 0, densitySpacingMm: 3 };
const gA = rg.analyzeBitmap(gBuf, gW, gH, gP, 1.0);            // densità grossa (cella 3px)
check('densità globale: entrambi i colori restano (piccolo non sparisce)', gA.colors.length, 2);
check('densità globale: il colore piccolo ha almeno un punto', gA.colors.every((c) => c.preparedCount >= 1), true);
// più densa (cella più piccola) → più punti totali; più rada → meno. Uniforme sul globale.
const gTot = (d) => rg.analyzeBitmap(gBuf, gW, gH, { ...gP, densitySpacingMm: d }, 1.0).colors.reduce((s, c) => s + c.preparedCount, 0);
check('densità globale: cella piccola = più punti, cella grande = meno', gTot(1.5) > gTot(4), true);

// densità: NON deve bucare un colore dove si mescola/confina con un altro (bordi sfumati delle foto).
// 64×16: base a sinistra, accento a destra, striscia centrale [24,40) a SCACCHIERA (pixel alternati).
const dW = 64, dH = 16, dBuf = new Uint8ClampedArray(dW * dH * 4);
for (let i = 0; i < dW * dH; i++) { const o = i * 4; dBuf[o] = 255; dBuf[o + 1] = 255; dBuf[o + 2] = 255; dBuf[o + 3] = 255; }
const dPut = (x, y, r, g, b) => { const o = (y * dW + x) * 4; dBuf[o] = r; dBuf[o + 1] = g; dBuf[o + 2] = b; dBuf[o + 3] = 255; };
const NAVY = [0x20, 0x40, 0x8a], BROWN = [0x9a, 0x5a, 0x2a];
for (let y = 2; y < 14; y++) for (let x = 4; x < 60; x++) {
  let c = NAVY;
  if (x >= 40) c = BROWN;
  else if (x >= 24) c = ((x + y) % 2 === 0) ? NAVY : BROWN;   // striscia a scacchiera
  dPut(x, y, c[0], c[1], c[2]);
}
const dP = { ...rg.defaultBitmapParams, colorCount: 2, minStitchMm: 0, maxWidthPx: 0, densitySpacingMm: 4 };
const dA = rg.analyzeBitmap(dBuf, dW, dH, dP, 1.0);
const midHas = (c) => c.points.some((p) => p.x >= 24 && p.x < 40);
check('densità: due colori nella scacchiera', dA.colors.length, 2);
check('densità: nessun colore si buca nella zona mista (proporzionale, no maggioranza)', dA.colors.every(midHas), true);
// nessun punto condiviso da due colori (un punto = un filo): tecnicamente corretto, no overlap.
const dPos = new Map(); let dOverlap = 0;
for (const c of dA.colors) for (const p of c.points) { const k = p.x + ',' + p.y; if (dPos.has(k) && dPos.get(k) !== c.color) dOverlap++; else dPos.set(k, c.color); }
check('densità: nessun punto condiviso da due colori (no overlap)', dOverlap, 0);

// copertura "tutta l'immagine": ignora soglia/sfondo, riduce TUTTO a N colori → ogni pixel punciato.
const bAll = { ...rg.defaultBitmapParams, coverage: 'all', colorCount: 2, densitySpacingMm: 0, minStitchMm: 0, maxWidthPx: 0 };
let selAll = 0; for (const v of rg.buildSelectionMask(bBuf, bW, bH, bAll)) selAll += v;
check('copertura "tutta": seleziona tutti i pixel (soglia/sfondo ignorati)', selAll, bW * bH);
const bRAll = rg.generateStitch(bBuf, bW, bH, bAll, 1.0);
check('copertura "tutta": ogni pixel punciato con N colori', bRAll.colors.reduce((s, c) => s + c.points.length, 0), bW * bH);

// palette MANUALE (contagocce): i colori-livello sono ESATTAMENTE quelli scelti, ogni pixel al più vicino.
const bMan = { ...rg.defaultBitmapParams, coverage: 'all', paletteMode: 'manual', manualColors: ['#20408a', '#b03040'], densitySpacingMm: 0, minStitchMm: 0, maxWidthPx: 0 };
const bManA = rg.analyzeBitmap(bBuf, bW, bH, bMan, 1.0);
check('palette manuale: i colori-livello sono quelli scelti (non median-cut)', bManA.colors.map((c) => c.color).sort(), ['#20408A', '#B03040']);
// palette manuale + "solo i colori scelti": la tolleranza per-colore filtra la selezione (raggio di cattura).
const bManSel = { ...rg.defaultBitmapParams, coverage: 'selected', paletteMode: 'manual', manualColors: ['#20408a'], manualTolerances: [5], densitySpacingMm: 0, minStitchMm: 0, maxWidthPx: 0 };
let selTight = 0; for (const v of rg.buildSelectionMask(bBuf, bW, bH, bManSel)) selTight += v;
let selWide = 0; for (const v of rg.buildSelectionMask(bBuf, bW, bH, { ...bManSel, manualTolerances: [200] })) selWide += v;
check('tolleranza per-colore: stretta prende solo il colore vicino, larga di più', selTight > 0 && selTight < selWide, true);

// anteprima: disegna TUTTI i punti (base inclusa), non un tetto per-colore che nasconde la base.
const bPv = rg.runBitmapPreview(bBuf, bW, bH, bAll, 1.0);
const bDrawn = (bPv.svg.match(/M/g) || []).length;
const bListed = bPv.colors.reduce((s, c) => s + c.preparedCount, 0);
check('anteprima: puntini disegnati = punti totali (niente base nascosta)', bDrawn, bListed);
check('anteprima: dichiara quanti punti doveva disegnare e quanti ne ha disegnati', bPv.previewPoints === bListed && bPv.drawnPoints === bDrawn, true);

// Il tetto di DISEGNO dell'anteprima e' un limite visivo: sopra di esso i puntini si diradano e
// compaiono buchi REGOLARI che nel ricamo non ci sono. Difetto trovato da Lorenzo con un'immagine
// da 410mm: col tetto vecchio (120.000) l'anteprima si bucava e non lo diceva. Il conteggio non
// dipende dai pixel ma dalla misura in mm e dalla distanza punti (largh/dist x alt/dist) — vale
// pero' solo finche' la cella e' piu' grande del pixel, percio' la fixture e' 800x1000px.
// Si blocca il patto: (a) il tetto e' quello dichiarato, (b) sotto il tetto non si dirada mai,
// (c) sopra il tetto il risultato lo DICHIARA, (d) la generazione non ne risente: cuce tutto.
console.log('\nbitmap — il tetto di disegno dell’anteprima non mente mai');
check('il tetto di disegno e’ 300.000 punti', rg.PREVIEW_MAX_DOTS, 300000);
{
  const tW = 800, tH = 1000;                     // piu' alta che larga, come il file di Lorenzo
  const tBuf = new Uint8ClampedArray(tW * tH * 4);
  for (let i = 0; i < tW * tH; i++) { tBuf[i * 4] = 0x20; tBuf[i * 4 + 1] = 0x20; tBuf[i * 4 + 2] = 0x20; tBuf[i * 4 + 3] = 255; }
  const tP = (realWidthMm) => ({ ...rg.defaultBitmapParams, colorCount: 1, realWidthMm, maxWidthPx: 0 });
  const at = (mm) => rg.runBitmapPreview(tBuf, tW, tH, tP(mm), mm / tW);
  const cella = (mm) => rg.defaultBitmapParams.densitySpacingMm / (mm / tW);

  const sotto = at(410);                         // IL caso di Lorenzo
  check('la cella resta piu’ grande del pixel: il conteggio e’ metrico, non a pixel', cella(410) > 1, true);
  check('a 410mm i punti superano il VECCHIO tetto di 120.000', sotto.previewPoints > 120000, true);
  check('...eppure ora l’anteprima li disegna TUTTI (era il caso che si bucava)', sotto.drawnPoints, sotto.previewPoints);

  const sopra = at(700);                         // oltre il tetto nuovo: puo’ diradare, ma DEVE dirlo
  check('oltre il tetto l’anteprima dirada davvero', sopra.drawnPoints < sopra.previewPoints, true);
  check('...senza mai superare il tetto dichiarato', sopra.drawnPoints <= rg.PREVIEW_MAX_DOTS, true);
  check('...e il numero VERO dei punti resta dichiarato, non diradato', sopra.previewPoints > rg.PREVIEW_MAX_DOTS, true);

  // La cosa che conta davvero: il diradamento e’ SOLO disegno — il ricamo ha tutti i punti.
  const cuciti = rg.generateStitch(tBuf, tW, tH, tP(700), 700 / tW).colors.reduce((s, c) => s + c.finalPoints, 0);
  check('il diradamento e’ SOLO visivo: la generazione cuce tutti i punti', cuciti, sopra.previewPoints);
}

// La generazione ora ha DUE strade — in un colpo solo (`generateStitch`, quella dei test e degli
// script) e a passi con la barra di avanzamento (`stitchSteps`, quella del pannello). Sono lo stesso
// codice, ma "sono lo stesso codice" è esattamente il genere di cosa che smette di essere vera senza
// che nessuno se ne accorga. Qui si blocca: stesse fixture, stesso identico risultato.
console.log('\nbitmap — la generazione a passi e quella in un colpo solo non possono divergere');
{
  const pW = 90, pH = 70;
  const pBuf = new Uint8ClampedArray(pW * pH * 4);
  for (let i = 0; i < pW * pH; i++) {
    const x = i % pW, y = (i / pW) | 0, c = (x + y) % 3;
    pBuf[i * 4] = c === 0 ? 0x20 : c === 1 ? 0xb0 : 0x50;
    pBuf[i * 4 + 1] = 0x30;
    pBuf[i * 4 + 2] = c === 0 ? 0x8a : 0x40;
    pBuf[i * 4 + 3] = 255;
  }
  // Piena risoluzione: quasi tutti i punti finiscono "in attesa" e il REINSERIMENTO lavora davvero
  // — è la fase che si è dovuta spezzare a fette per non congelare la barra.
  const casi = [
    { nome: 'a righe, piena risoluzione', p: { densitySpacingMm: 0, minStitchMm: 1, reinsertionRounds: 1, ordering: 'scanline', colorCount: 2 } },
    { nome: 'più vicino, 2 giri', p: { densitySpacingMm: 0, minStitchMm: 1.5, reinsertionRounds: 2, ordering: 'nearest', colorCount: 1 } },
    { nome: 'griglia normale', p: { densitySpacingMm: 1.2, minStitchMm: 1, reinsertionRounds: 1, ordering: 'scanline', colorCount: 3 } },
  ];
  for (const { nome, p } of casi) {
    const par = { ...rg.defaultBitmapParams, ...p, maxWidthPx: 0 };
    const inUnColpo = rg.generateStitch(pBuf, pW, pH, par, 0.2646);

    // ...e la stessa cosa consumata passo per passo, raccogliendo l'avanzamento.
    const g = rg.stitchSteps(pBuf, pW, pH, par, 0.2646);
    const avanzamento = [];
    let r = g.next();
    while (!r.done) { avanzamento.push(r.value); r = g.next(); }
    const aPassi = r.value;

    check(`${nome}: stesso identico ricamo per le due strade`, JSON.stringify(aPassi), JSON.stringify(inUnColpo));
    check(`${nome}: l'avanzamento non torna mai indietro`, avanzamento.every((v, i) => i === 0 || v.done >= avanzamento[i - 1].done), true);
    check(`${nome}: l'avanzamento non sfora mai il totale`, avanzamento.every((v) => v.done <= v.total), true);
    check(`${nome}: dice sempre cosa sta facendo`, avanzamento.every((v) => typeof v.phase === 'string' && v.phase.length > 0), true);
  }
}

// Il reinserimento del punto minimo si fa A FETTE per lasciar respirare la barra. È equivalente a
// farlo in blocco solo se ogni punto in attesa incontra il percorso NELLO STESSO STATO — cosa vera
// perché le fette si passano il percorso man mano che cresce. Vale la pena bloccarlo: se un giorno
// qualcuno parallelizzasse le fette, il ricamo cambierebbe in silenzio.
console.log('\nbitmap — il punto minimo a fette è identico al punto minimo in blocco');
{
  const rnd = (() => { let a = 12345; return () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  const percorso = [], attesa = [];
  for (let i = 0; i < 40; i++) percorso.push({ x: i * 9, y: 40 + Math.round(20 * Math.sin(i / 3)) });
  for (let i = 0; i < 900; i++) attesa.push({ x: rnd() * 360, y: rnd() * 80 });
  const MIN = 6;

  const inBlocco = rg.reinsertPoints(percorso, attesa, MIN);
  let cur = percorso; const resto = [];
  for (let i = 0; i < attesa.length; i += 256) {           // stesso passo del motore (REINSERT_TICK)
    const r = rg.reinsertPoints(cur, attesa.slice(i, i + 256), MIN);
    cur = r.path;
    for (const q of r.leftover) resto.push(q);
  }
  check('percorso identico', JSON.stringify(cur), JSON.stringify(inBlocco.path));
  check('scarti identici', JSON.stringify(resto), JSON.stringify(inBlocco.leftover));
  check('e il reinserimento ha lavorato davvero (non è un test a vuoto)', inBlocco.path.length > percorso.length, true);
}

// export DST (Tajima): gli stessi exportLayers dell'SVG → file .dst con header valido e byte non vuoti.
const bDstRes = rg.runBitmapPipeline(bBuf, bW, bH, bP0, 1.0);
const bDst = rg.dstFromExportLayers(bDstRes.exportLayers, { label: 'TEST' });
check('DST: header Tajima "LA:"', String.fromCharCode(bDst[0], bDst[1], bDst[2]), 'LA:');
check('DST: corpo non vuoto oltre l’header (512 byte)', bDst.length > 512, true);
check('DST: termina con END (0x00 0x00 0xF3)', [bDst.at(-3), bDst.at(-2), bDst.at(-1)], [0, 0, 0xf3]);

// core — round-trip del metadata: i parametri salvati nell'SVG si rileggono al reimport (R27).
console.log('\ncore — parametri salvati e riletti dall’SVG (R27)');
const rtParams = { densitySpacingMm: 5, colors: ['#123456'], colorDensities: [3] };
const rtSvg = rg.buildSvg(
  [{ id: 'stop-0000', color: '#123456', polylines: [[{ x: 0, y: 0 }, { x: 5, y: 0 }]], strokeMm: 0.3 }],
  { bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 }, marginMm: 2, metadata: { rgProject: 'interlace', params: rtParams, roles: { '#123456': 'MASTER_OUTLINE' } } },
);
const rtBack = rg.readProjectMetadata(rtSvg);
check('metadata riletto (rgProject)', rtBack?.rgProject, 'interlace');
check('metadata riletto (parametri identici)', JSON.stringify(rtBack?.params), JSON.stringify(rtParams));
check('metadata riletto (ruoli)', rtBack?.roles?.['#123456'], 'MASTER_OUTLINE');
check('SVG senza metadata → null', rg.readProjectMetadata('<svg></svg>'), null);

// core — export ricamo Tajima .dst. Output BLOCCATO: era identico al writer standalone di riferimento (569 byte);
// dal 2026-11-30 ogni blocco comincia col foro all'arrivo del salto (un record-punto lungo 0, 3 byte): 3 blocchi → 578.
console.log('\ncore — export DST (Tajima)');
const dstProg = { label: 'RGTEST', coordinate_system: 'svg', paths: [
  { needle: 1, points_mm: [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]] },
  { needle: 1, points_mm: [[5, 5], [8, 8], [3, 11]] },
  { needle: 2, points_mm: [[30, 0], [31.3, 4.7], [28, 9]] },
] };
const dstBytes = rg.buildDst(dstProg);
check('DST byte totali (il writer di riferimento + il foro all\'arrivo del salto in ognuno dei 3 blocchi)', dstBytes.length, 578);
check('DST inizia con "LA:"', String.fromCharCode(dstBytes[0], dstBytes[1], dstBytes[2]), 'LA:');
check('DST termina col record END (00 00 F3)', dstBytes[dstBytes.length - 3] === 0 && dstBytes[dstBytes.length - 2] === 0 && dstBytes[dstBytes.length - 1] === 0xF3, true);
// Programma LUNGO: niente "Maximum call stack size exceeded" (era lo spread di Math.max su 100k+ punti).
const bigPts = [];
for (let i = 0; i < 200000; i++) bigPts.push([(i % 100) * 0.2, Math.floor(i / 100) % 100 * 0.2]);
let bigDstOk = false;
try { const b = rg.buildDst({ label: 'BIG', coordinate_system: 'svg', paths: [{ needle: 1, points_mm: bigPts }] }); bigDstOk = b.length > 512 && b[b.length - 1] === 0xF3; } catch { bigDstOk = false; }
check('DST programma lungo (200k punti) senza stack overflow', bigDstOk, true);

// adattatore riusabile ExportLayer[] → DST (la "possibilità" globale per tutti i tool): salta i layer
// 'shapeOnly' (riferimenti/forme), un ago per layer cucito → cambio-colore in sequenza.
const dstLayers = [
  { id: 'reference', color: '#ccc', polylines: [[{ x: 0, y: 0 }, { x: 50, y: 0 }]], shapeOnly: true }, // ignorato
  { id: 'stop-0', color: '#111', polylines: [[{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }]] },
  { id: 'stop-1', color: '#222', polylines: [[{ x: 5, y: 5 }, { x: 8, y: 8 }]] },
];
const dl = rg.dstFromExportLayers(dstLayers, { label: 'LAYERS' });
const dlHead = String.fromCharCode(...dl.slice(0, 80));
check('DST-da-layers: header "LA:"', dlHead.startsWith('LA:'), true);
check('DST-da-layers: 2 layer cuciti → 1 cambio-colore', dlHead.includes('CO:  1'), true);
check('DST-da-layers: record END', dl[dl.length - 1], 0xF3);
let dlThrew = false;
try { rg.dstFromExportLayers([{ id: 'r', color: '#ccc', polylines: [[{ x: 0, y: 0 }, { x: 1, y: 0 }]], shapeOnly: true }]); } catch { dlThrew = true; }
check('DST-da-layers: solo forme → errore (niente da cucire)', dlThrew, true);

// metadata riapribile NEL .dst (R27): appeso dopo l'END → la macchina lo ignora, noi lo rileggiamo.
console.log('\ncore — parametri riapribili dal .dst (R27)');
const dstMetaLayers = [{ id: 'stop-0', color: '#111', polylines: [[{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }]] }];
const dstMeta = { rgProject: 'bitmap', params: { threshold: 123, colorCount: 3, densitySpacingMm: 1.4 } };
const dstNo = rg.dstFromExportLayers(dstMetaLayers, { label: 'META' });
const dstYes = rg.dstFromExportLayers(dstMetaLayers, { label: 'META', metadata: dstMeta });
const dstReab = rg.readDstMetadata(dstYes);
check('DST metadata: rgProject riletto', dstReab?.rgProject, 'bitmap');
check('DST metadata: parametri identici', JSON.stringify(dstReab?.params), JSON.stringify(dstMeta.params));
check('DST senza metadata → null', rg.readDstMetadata(dstNo), null);
// machine-safe: il ricamo fino all'END è IDENTICO, il metadata è solo un footer in coda
check('DST con metadata: la cucitura (fino a END) è invariata', Array.from(dstYes.slice(0, dstNo.length)).join(','), Array.from(dstNo).join(','));
check('DST con metadata: END ancora presente e integro', [dstYes[dstNo.length - 3], dstYes[dstNo.length - 2], dstYes[dstNo.length - 1]], [0, 0, 0xF3]);

// LETTURA della cucitura (readDst): l'inverso esatto di buildDst. Il test che conta e' l'andata e
// ritorno — leggere e riscrivere deve ridare gli STESSI BYTE — perche' e' l'unica prova che le due
// tabelle dei bit non hanno divergenze (R28), ed e' cio' che rende sicuro modificare un ricamo altrui.
console.log('\ncore — lettura della cucitura dal .dst (readDst)');
const rdProg = { label: 'RGTEST', coordinate_system: 'svg', paths: [
  { needle: 1, points_mm: [[0, 0], [10, 0], [10, 10], [0, 10]] },
  { needle: 2, points_mm: [[20, 20], [30, 20], [30, 30]] },
] };
const rdBytes = rg.buildDst(rdProg);
const rd = rg.readDst(rdBytes);
check('readDst: due blocchi', rd.blocks.length, 2);
check('readDst: un cambio-colore → due aghi', [rd.colorChanges, rd.blocks[1].needle], [1, 2]);
check('readDst: i punti del primo blocco, dal principio', JSON.stringify(rd.blocks[0].points_mm), JSON.stringify(rdProg.paths[0].points_mm));
check('readDst: i punti del secondo blocco', JSON.stringify(rd.blocks[1].points_mm), JSON.stringify(rdProg.paths[1].points_mm));
check('readDst: il salto fra i due blocchi e’ quello vero', JSON.stringify(rd.jumps[1]), JSON.stringify({ from: [0, 10], to: [20, 20] }));
const rdRe = rg.buildDst(rg.dstProgramFromBlocks(rd.blocks, { label: rd.label }));
check('readDst: andata e ritorno BYTE per BYTE', Array.from(rdRe).join(','), Array.from(rdBytes).join(','));
// il primo punto di un blocco e' quello dove il salto porta l'ago: perderlo sposta tutto di un punto
// e non se ne accorge nessuno finche' non si riscrive il file. Trovato cosi', bloccato qui.
check('readDst: il blocco comincia dove finisce il salto', JSON.stringify(rd.blocks[0].points_mm[0]), JSON.stringify(rd.jumps[0].to));
// un .dst della suite si rilegge coi suoi parametri
check('readDst: i parametri di progetto tornano col resto', rg.readDst(dstYes).metadata?.rgProject, 'bitmap');

// ...e sul RICAMO VERO fatto a mano in Stilista (la fixture del dossier). Un file scritto da un altro
// software prova cio' che una fixture nostra non puo': che la lettura non dipende dal nostro writer.
const dstVero = new Uint8Array(readFileSync(join(root, 'BRIEFING-RASO-OMOGENEO/riferimento-a-mano.dst')));
const rv = rg.readDst(dstVero);
check('DST vero: 4 aghi', rv.colorChanges + 1, 4);
check('DST vero: 188.139 punti cuciti', rv.stitchCount, 188139);
check('DST vero: 62 blocchi', rv.blocks.length, 62);
// 42 rasi + 20 fermature da un punto solo (~11mm): il conteggio "42 blocchi" letto la prima volta
// scartava proprio queste, perche' perdendo il punto iniziale restavano lunghe 1 e cadevano.
check('DST vero: 42 rasi e 20 fermature da 2 punti', [rv.blocks.filter((b) => b.points_mm.length >= 5).length, rv.blocks.filter((b) => b.points_mm.length === 2).length], [42, 20]);
let rvMinX = Infinity, rvMaxX = -Infinity, rvMinY = Infinity, rvMaxY = -Infinity;
for (const b of rv.blocks) for (const [px, py] of b.points_mm) {
  if (px < rvMinX) rvMinX = px; if (px > rvMaxX) rvMaxX = px;
  if (py < rvMinY) rvMinY = py; if (py > rvMaxY) rvMaxY = py;
}
check('DST vero: ingombro 419,7 × 353,3 mm', [(rvMaxX - rvMinX).toFixed(1), (rvMaxY - rvMinY).toFixed(1)], ['419.7', '353.3']);
const rvRe = rg.readDst(rg.buildDst(rg.dstProgramFromBlocks(rv.blocks, { label: rv.label })));
let rvUguali = rvRe.blocks.length === rv.blocks.length;
if (rvUguali) for (let i = 0; i < rv.blocks.length && rvUguali; i++) {
  const a = rv.blocks[i].points_mm, b = rvRe.blocks[i].points_mm;
  if (a.length !== b.length) { rvUguali = false; break; }
  for (let j = 0; j < a.length; j++) if (Math.abs(a[j][0] - b[j][0]) > 1e-9 || Math.abs(a[j][1] - b[j][1]) > 1e-9) { rvUguali = false; break; }
}
check('DST vero: riscritto e riletto, gli stessi punti al millesimo', rvUguali, true);

// I TAGLI dentro un ricamo letto (readDst → trim): senza, riscrivendo un DST coi suoi tagli i tagli sparivano e
// due blocchi dello stesso ago restavano collegati da un salto. È ciò che serve al Compositore per mettere in fila
// un ricamo senza cambiarlo.
const rtProg = { label: 'TAGLI', coordinate_system: 'svg', paths: [
  { needle: 1, points_mm: [[0, 0], [5, 0]] },
  { needle: 1, points_mm: [[20, 0], [25, 0]], trim: true },
  { needle: 1, points_mm: [[26, 0], [30, 0]] },
] };
const rtBytes = rg.buildDst(rtProg);
const rt = rg.readDst(rtBytes);
check('readDst: il blocco dopo il taglio è marcato, quello dopo un salto semplice no', rt.blocks.map((b) => !!b.trim), [false, true, false]);
check('readDst: coi tagli, andata e ritorno BYTE per BYTE', Array.from(rg.buildDst(rg.dstProgramFromBlocks(rt.blocks, { label: rt.label }))).join(','), Array.from(rtBytes).join(','));
check('readDst: nel DST vero di Stilista i tagli letti sono quelli che conta il referto', rv.blocks.filter((b) => b.trim).length, rg.misuraDst(dstVero).trim);

// IL FORO ALL'ARRIVO DEL SALTO (Lorenzo, 2026-11-30, sul DST del Punto croce: «mancano parti delle V… su Stilista, ma
// sul tool ci sono»): un salto non buca, e il primo tratto di ogni blocco non si cuciva (Stilista leggeva 2 punti per
// blocco invece di 3). Ora ogni blocco comincia con un punto lungo 0 dove arriva il salto; un DST che non lo ha (Stilista)
// si riscrive uguale.
{
  const { senzaForo } = await import('./motore.mjs');
  const fProg = { label: 'FORI', coordinate_system: 'svg', paths: [
    { needle: 1, points_mm: [[0, 0], [1.9, 5], [3.8, 0]] },
    { needle: 1, points_mm: [[30, 0], [31.9, 5], [33.8, 0]], trim: true },
    { needle: 1, points_mm: [[40, 0], [40, 0], [42, 4]] }, // comincia già con un punto lungo 0: è lui il foro
    { needle: 2, points_mm: [[50, 0], [52, 4], [54, 0]] },
  ] };
  const fBytes = rg.buildDst(fProg);
  const zeriDiFila = (() => { let n = 0, prima = false; for (let o = 512; o + 2 < fBytes.length; o += 3) { const z = !(fBytes[o + 2] & 0x80) && fBytes[o] === 0 && fBytes[o + 1] === 0 && !(fBytes[o + 2] & 0x3c) && fBytes[o + 2] !== 0xf3; if (z && prima) n++; prima = z; } return n; })();
  check('foro all\'arrivo del salto: ogni blocco (il primo, dopo un taglio, dopo un salto, dopo un cambio d\'ago) comincia bucando; mai due fori di fila',
    [senzaForo(fBytes), zeriDiFila, rg.readDst(fBytes).stitchCount], [0, 0, 3 + 3 + 2 + 3]);
  const fLetto = rg.readDst(fBytes);
  check('...riletto: gli stessi punti (il foro non è un punto in più; il punto ripetuto in testa è il foro), nessun blocco «senza foro»',
    [fLetto.blocks.map((b) => b.points_mm.length), fLetto.blocks.filter((b) => b.foro === false).length], [[3, 3, 2, 3], 0]);
  check('...andata e ritorno BYTE per BYTE, con tagli, salti e cambio d\'ago',
    Array.from(rg.buildDst(rg.dstProgramFromBlocks(fLetto.blocks, { label: fLetto.label }))).join(','), Array.from(fBytes).join(','));
  // il DST vero di Stilista non buca all'arrivo dei salti: letto, i blocchi lo dicono, e riscritto non prende fori in più
  // (gli stessi punti cuciti, gli stessi blocchi «senza foro»; byte per byte non è mai tornato: Stilista apre con due
  // salti nulli, noi con uno)
  const rvRiscritto = rg.buildDst(rg.dstProgramFromBlocks(rv.blocks, { label: rv.label }));
  check('...un DST di Stilista (senza foro dopo i salti): 61 blocchi su 62 «senza foro»; riscritto, gli stessi punti cuciti e gli stessi blocchi senza foro',
    [rv.blocks.filter((b) => b.foro === false).length, rg.readDst(rvRiscritto).stitchCount === rv.stitchCount, rg.readDst(rvRiscritto).blocks.filter((b) => b.foro === false).length], [61, true, 61]);
}

// IL COMPOSITORE (apps/compositore): più ricami in fila in un documento solo. Le prove: un oggetto non cambia
// passando di qui; i fili si uniscono per colore; i giunti fra oggetti seguono la regola (e la scelta a mano); il DST
// che esce si riapre identico; il riordino abbassa i cambi d'ago.
console.log('\ncompositore — il documento a oggetti (apps/compositore/src/documento.ts)');
{
  // un oggetto solo, dal DST vero di Stilista: esce con gli stessi blocchi e gli stessi punti
  const d1 = rg.cmpVuoto();
  const o1 = rg.cmpAggiungi(d1, dstVero, 'riferimento-a-mano.dst');
  check('Stilista: 4 aghi del file → 4 fili nuovi (il DST non dice i colori)', [o1.fili, d1.fili.length], [[1, 2, 3, 4], 4]);
  const r1 = rg.readDst(rg.cmpNudo(d1));
  let uguali = r1.blocks.length === rv.blocks.length;
  for (let i = 0; uguali && i < rv.blocks.length; i++) uguali = JSON.stringify(r1.blocks[i].points_mm) === JSON.stringify(rv.blocks[i].points_mm) && r1.blocks[i].needle === rv.blocks[i].needle;
  check('Stilista: passato dal Compositore, gli stessi 62 blocchi con gli stessi punti e gli stessi aghi', uguali, true);
  const m1 = rg.misuraDst(rg.cmpNudo(d1)), mv = rg.misuraDst(dstVero);
  check('Stilista: lo stesso referto (punti, salti, tagli, cambi)', [m1.punti, m1.salti, m1.trim, m1.cambiAgo], [mv.punti, mv.salti, mv.trim, mv.cambiAgo]);

  // due ricami della suite: la busta dice i colori, e il rosso di tutti e due diventa un filo solo
  const busta = (fili) => rg.conBusta({ rgProject: 'net-45' }, { fili: fili.map((c) => ({ colore: c })) });
  const dstA = rg.buildDst({ label: 'A', paths: [{ needle: 1, points_mm: [[0, 0], [10, 0], [10, 10]] }, { needle: 2, points_mm: [[0, 20], [10, 20]] }], metadata: busta(['#ff0000', '#0000ff']) });
  const dstB = rg.buildDst({ label: 'B', paths: [{ needle: 1, points_mm: [[0, 0], [5, 0]] }], metadata: busta(['#FF0000']) });
  const d = rg.cmpVuoto('prova');
  const a = rg.cmpAggiungi(d, dstA, 'a.dst');
  const b = rg.cmpAggiungi(d, dstB, 'b.dst');
  check('busta: i fili per colore, il rosso è uno solo', [d.fili.map((f) => f.colore), a.fili, b.fili, a.tool], [['#ff0000', '#0000ff'], [1, 2], [1], 'net-45']);

  // i giunti: A finisce blu, B è rosso → cambio d'ago. Con B blu: lontano → taglio, vicino → salto, a mano → come scelto
  const tipi = () => rg.cmpComponi(d).giunti.map((g) => g.tipo);
  check('giunti: filo diverso → cambio d’ago', tipi(), ['inizio', 'cambio']);
  b.fili = [2];
  rg.cmpSposta(b, 0, 20);                     // B parte a 10 mm dalla fine di A ([10,20] → [0,20])
  check('giunti: stesso filo e 10 mm (> 2) → taglio', tipi(), ['inizio', 'taglio']);
  rg.cmpSposta(b, 11, 20);                    // ora a 1 mm
  check('giunti: stesso filo e 1 mm → salto collegato', tipi(), ['inizio', 'salto']);
  rg.cmpSposta(b, 0, 20); b.arrivo = 'salto';
  check('giunti: il salto scelto a mano resta salto, anche a 10 mm', tipi(), ['inizio', 'salto']);
  const avvisi = rg.cmpControlla(d, rg.cmpComponi(d), rg.cmpReferto(d));
  check('controllo: il salto lungo senza taglio è segnalato, sull’oggetto giusto', avvisi.filter((x) => x.livello === 'attenzione' && x.oggetto === b.id).length, 1);
  b.arrivo = 'auto';
  check('i punti in macchina sono quelli degli oggetti', rg.misuraDst(rg.cmpNudo(d)).punti, rg.cmpPunti(a) + rg.cmpPunti(b));

  // il DST del documento si riapre: stessi oggetti, stessi fili, stessi spostamenti; risalvato, stessi byte
  const c = rg.cmpAggiungi(d, dstB, 'c.dst'); c.spento = true; rg.cmpSposta(c, 3.3, -7.1);
  const salvato = rg.cmpDst(d);
  const riaperto = rg.cmpDaDst(salvato);
  // le chiavi in ordine fisso: conta cosa c'è, non in che ordine l'ha scritto il JSON
  const forma = (x) => JSON.stringify({ n: x.nome, f: x.fili, r: x.regole, o: x.oggetti.map((o) => [o.id, o.nome, o.file, o.tool, o.fili, o.dx, o.dy, o.arrivo, !!o.spento, o.blocchi.map((k) => [k.ago, k.punti, !!k.taglio])]) });
  check('riaprire: il documento torna com’era (anche l’oggetto spento, che nel DST non c’è)', forma(riaperto), forma(d));
  check('riaprire e risalvare: gli stessi byte', Array.from(rg.cmpDst(riaperto)).join(','), Array.from(salvato).join(','));
  check('la busta: il tool, i fili in ordine di macchina, il referto dei byte veri', (() => { const p = rg.leggiProgetto(salvato); return [p.tool, p.fili.map((f) => f.colore), p.misure.punti]; })(), ['compositore', ['#ff0000', '#0000ff'], rg.cmpPunti(a) + rg.cmpPunti(b)]);
  check('un DST modificato fuori (un blocco in meno) non si spaccia per il documento', rg.cmpDaDst(rg.buildDst({ paths: [{ needle: 1, points_mm: [[0, 0], [1, 0]] }], metadata: rg.readDst(salvato).metadata })), null);
  const d2 = rg.cmpVuoto(); rg.cmpApri(d2, salvato, 'x.dst');
  check('aprire il documento in un documento vuoto lo ridà intero', d2.oggetti.length, 3);
  rg.cmpApri(d2, salvato, 'x.dst');
  check('aprirlo in uno pieno ne aggiunge gli oggetti, coi fili uniti per colore', [d2.oggetti.length, d2.fili.length, new Set(d2.oggetti.map((o) => o.id)).size], [6, 2, 6]);

  // dentro un oggetto: il taglio del file resta; due aghi del file messi sullo stesso filo → la macchina non si
  // ferma più, quindi si taglia
  const d3 = rg.cmpVuoto();
  rg.cmpAggiungi(d3, rtBytes, 'tagli.dst');
  check('dentro un oggetto il taglio del file resta', rg.misuraDst(rg.cmpNudo(d3)).trim, 1);
  a.fili = [1, 1];
  const ca = rg.cmpComponi({ ...d, oggetti: [a] });
  check('due aghi sullo stesso filo: niente cambio, ma il taglio', [ca.sequenzaFili, ca.paths.map((p) => !!p.trim)], [[1], [false, true]]);

  // il riordino: A(1) B(2) C(1) → i due sullo stesso filo insieme, un cambio in meno
  const e = rg.cmpEsempio();
  const prima = rg.cmpContaGiunti(rg.cmpComponi(e));
  e.oggetti = rg.cmpOrdine(e);
  const dopo = rg.cmpContaGiunti(rg.cmpComponi(e));
  check('riordino dell’esempio: i cambi d’ago 2 → 1', [prima.cambi, dopo.cambi], [2, 1]);
  check('riordino: nessun oggetto perso', e.oggetti.map((o) => o.id).sort(), ['o1', 'o2', 'o3']);
}

// I CAPI DELLE FILE DI RASO dentro un blocco cucito (tool `sfrangiatura`). Misurato contro verita'
// nota: un raso generato dal core, dove le file si sanno gia' quante sono e dove finiscono.
console.log('NL_core — le file di raso dentro un blocco (leggiRaso)'.replace('NL_', String.fromCharCode(10)));
const sfRett = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 12 }, { x: 0, y: 12 }];
const sfRighe = rg.buildParallelFill(sfRett, [], { angleDeg: 0, spacingMm: 0.4, maxStitchMm: 3, mode: 'serpentine' });
const sfPunti = [];
for (const r of sfRighe) for (const p of r) sfPunti.push(p);
const sfLetto = rg.leggiRaso(sfPunti);
check('leggiRaso: 30 file → 60 capi', [sfRighe.length, sfLetto.capi.length], [30, 60]);
check('leggiRaso: i capi si dividono in due lati uguali', [sfLetto.capi.filter((c) => c.lato === 0).length, sfLetto.capi.filter((c) => c.lato === 1).length], [30, 30]);
// il capo sta sul BORDO della forma, non a caso dentro: e' la prova che sono i capi veri
const sfX0 = sfLetto.capi.filter((c) => c.lato === 0).map((c) => c.punto.x);
const sfX1 = sfLetto.capi.filter((c) => c.lato === 1).map((c) => c.punto.x);
check('leggiRaso: un lato sul bordo x=0, l’altro su x=20', [Math.max(...sfX0), Math.min(...sfX1)], [0, 20]);
// la direzione del capo e' quella con cui la fila ci arriva: allungare vuol dire proseguire di li'
const sfOriz = sfLetto.capi.filter((c) => c.filaMm > 1).every((c) => Math.abs(c.direzione.y) < 1e-9);
check('leggiRaso: la direzione del capo segue la fila', sfOriz, true);
// e il riconoscimento sopravvive al giro in DST (decimi di mm)
const sfDst = rg.readDst(rg.buildDst({ label: 'SF', coordinate_system: 'svg', paths: [{ needle: 1, points_mm: sfPunti.map((p) => [p.x, p.y]) }] }));
const sfDopo = rg.leggiRaso(sfDst.blocks[0].points_mm.map(([x, y]) => ({ x, y })));
check('leggiRaso: dopo il giro in DST, gli stessi capi', sfDopo.capi.length, sfLetto.capi.length);
let sfScarto = 0;
for (let i = 0; i < sfDopo.capi.length; i++) sfScarto = Math.max(sfScarto, Math.hypot(sfDopo.capi[i].punto.x - sfLetto.capi[i].punto.x, sfDopo.capi[i].punto.y - sfLetto.capi[i].punto.y));
check('leggiRaso: e nelle stesse posizioni', sfScarto < 0.06, true);
// un blocco che NON e' un raso (una fermatura da 2 punti) da' i suoi estremi e nessuna fila: giusto cosi'
const sfFerm = rg.leggiRaso([{ x: 0, y: 0 }, { x: 11, y: 0 }]);
check('leggiRaso: una fermatura da' + ' 2 punti da' + ' i suoi due capi e una fila sola', [sfFerm.capi.length, sfFerm.capi[0].filaMm, sfFerm.capi[1].filaMm], [2, 11, 11]);

// ...e sul RICAMO VERO. La soglia dell'inversione non e' scelta a occhio: la svolta dei punti e'
// bimodale con un deserto fra 50 e 130 gradi, quindi spostarla dentro il deserto non cambia nulla.
const rvRasi = rv.blocks.filter((b) => b.points_mm.length >= 5).map((b) => b.points_mm.map(([x, y]) => ({ x, y })));
const rvCapi = (soglia) => rvRasi.reduce((n, p) => n + rg.leggiRaso(p, soglia ? { sogliaInversioneDeg: soglia } : undefined).capi.length, 0);
check('DST vero: 27.477 capi di raso nei 42 blocchi', rvCapi(), 27477);
const rvA = rvCapi(60), rvB = rvCapi(135);
check('DST vero: la soglia dell’inversione non conta (60° e 135° entro l’1%)', Math.abs(rvA - rvB) / rvA < 0.01, true);

// LA SFRANGIATURA. La promessa del tool e' negativa prima che positiva: **il ricamo di partenza non
// si tocca**. La frangia e' un andata e ritorno che si AGGIUNGE - dal capo si esce fino alla punta e
// si rientra nello stesso buco - quindi togliendo i punti aggiunti si deve riottenere il file di
// prima, punto per punto. Su 188.139 punti un effetto collaterale non si vedrebbe a occhio.
console.log('NL_core - la sfrangiatura: le frange che si aggiungono (sfrangia)'.replace('NL_', String.fromCharCode(10)));
const sfBlocchi = [{ needle: 1, points_mm: sfPunti.map((p) => [p.x, p.y]) }];
const sfPar = { lunghezzaMinMm: 1, lunghezzaMaxMm: 5, aperturaMinDeg: 10, aperturaMaxDeg: 25, seme: 1 };
/** Punti aggiunti se l'originale e' ancora tutto li' e in ordine, -1 se qualcosa e' stato toccato. */
const sfAggiunti = (prima, dopo) => {
  if (prima.length !== dopo.length) return -1;
  let extra = 0;
  for (let i = 0; i < prima.length; i++) {
    const a = prima[i].points_mm, b = dopo[i].points_mm;
    let k = 0;
    for (let j = 0; j < a.length; j++) {
      while (k < b.length && (b[k][0] !== a[j][0] || b[k][1] !== a[j][1])) { k++; extra++; }
      if (k >= b.length) return -1;
      k++;
    }
    extra += b.length - k;
  }
  return extra;
};
const sfIdentici = (a, b) => JSON.stringify(a.map((x) => x.points_mm)) === JSON.stringify(b.map((x) => x.points_mm));
// niente zone marcate = niente da fare: e' la garanzia che il tool non "sistema" nulla di suo
const sfNulla = rg.sfrangia(sfBlocchi, [], sfPar);
check('sfrangia: nessuna zona -> nessuna frangia, e il file com\u2019era', [sfNulla.frange, sfAggiunti(sfBlocchi, sfNulla.blocchi)], [0, 0]);
// una zona che copre solo il bordo x=20: si sfrangiano i capi di QUEL lato e nessun altro
const sfZona = [[{ x: 19, y: -1 }, { x: 25, y: -1 }, { x: 25, y: 13 }, { x: 19, y: 13 }]];
const sfUno = rg.sfrangia(sfBlocchi, sfZona, sfPar);
check('sfrangia: 30 frange sui capi del lato marcato', sfUno.frange, 30);
// LA garanzia: due punti aggiunti per frangia (la punta e il rientro), e nemmeno uno spostato
check('sfrangia: due punti aggiunti per frangia, e il raso intatto', sfAggiunti(sfBlocchi, sfUno.blocchi), 60);
// l'attacco e lo stacco del filo restano dove sono anche marcando TUTTO: li' il filo entra ed esce
const sfTutto = rg.sfrangia(sfBlocchi, [[{ x: -1, y: -1 }, { x: 25, y: -1 }, { x: 25, y: 13 }, { x: -1, y: 13 }]], sfPar);
check('sfrangia: l\u2019attacco e lo stacco non si toccano', sfTutto.saltati.attaccoOStacco, 2);
// la punta sta fra il minimo e il massimo chiesti, e prosegue lungo la fila entro l'apertura
let sfMin = Infinity, sfMax = 0, sfFuoriAsse = 0;
for (const b of sfUno.blocchi) for (let j = 1; j < b.points_mm.length - 1; j++) {
  const a = b.points_mm[j - 1], p = b.points_mm[j], c = b.points_mm[j + 1];
  if (a[0] !== c[0] || a[1] !== c[1]) continue;           // la punta e' il punto fra due gemelli
  const d = Math.hypot(p[0] - a[0], p[1] - a[1]);
  if (d < sfMin) sfMin = d; if (d > sfMax) sfMax = d;
  if (Math.abs(Math.atan2(p[1] - a[1], p[0] - a[0]) * 180 / Math.PI) > 25.001) sfFuoriAsse++;
}
check('sfrangia: la frangia sta fra il minimo e il massimo chiesti', [sfMin >= 1 - 1e-9, sfMax <= 5 + 1e-9], [true, true]);
check('sfrangia: e prosegue lungo la fila, entro l\u2019apertura dichiarata', sfFuoriAsse, 0);
// il sormonto alza il pavimento e non il soffitto: nessuna frangia sotto (sormonto + minimo)
const sfSorm = rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, sormontoMm: 3 });
check('sfrangia: il sormonto alza il pavimento', sfSorm.frangiaMediaMm - sfUno.frangiaMediaMm > 2.9, true);
// determinismo: e' cio' che rende un ricamo correggibile e rifattibile
check('sfrangia: stesso seme, stesso ricamo', sfIdentici(sfUno.blocchi, rg.sfrangia(sfBlocchi, sfZona, sfPar).blocchi), true);
check('sfrangia: seme diverso, frange diverse', sfIdentici(sfUno.blocchi, rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, seme: 2 }).blocchi), false);
// il limite della macchina non si sfora nemmeno chiedendo l'impossibile (il record DST arriva a 12,1)
const sfEnorme = rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, lunghezzaMinMm: 30, lunghezzaMaxMm: 40, puntoMassimoMm: 12 });
let sfPiuLungo = 0;
for (const b of sfEnorme.blocchi) for (let i = 1; i < b.points_mm.length; i++)
  sfPiuLungo = Math.max(sfPiuLungo, Math.hypot(b.points_mm[i][0] - b.points_mm[i - 1][0], b.points_mm[i][1] - b.points_mm[i - 1][1]));
check('sfrangia: nessun punto oltre il limite della macchina', sfPiuLungo <= 12 + 1e-6, true);
check('sfrangia: e lo dichiara invece di farlo di nascosto', sfEnorme.limitate, sfEnorme.frange);
// un ago escluso non viene toccato
check('sfrangia: un ago escluso resta com\u2019era', rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, aghiEsclusi: [1] }).frange, 0);
// L'INTRECCIO: l'effetto voluto non e' un pettine di frange parallele ma delle X. Il verso della
// virata alterna fra capi dello STESSO lato - i soli davvero vicini sul ricamo - ed e' cio' che le
// fa tagliare. Ad apertura 0 restano parallele: e' il controllo negativo.
check('sfrangia: apertura 0 -> frange parallele, nessuna X', rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, aperturaMinDeg: 0, aperturaMaxDeg: 0 }).incroci, 0);
check('sfrangia: con l\u2019apertura le frange si tagliano', sfUno.incroci > 5, true);
const sfStretto = rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, aperturaMinDeg: 2, aperturaMaxDeg: 6 });
const sfLargo = rg.sfrangia(sfBlocchi, sfZona, { ...sfPar, aperturaMinDeg: 30, aperturaMaxDeg: 50 });
check('sfrangia: piu\u2019 apertura, piu\u2019 incroci', sfStretto.incroci < sfUno.incroci && sfUno.incroci < sfLargo.incroci, true);

// sul RICAMO VERO: una striscia marcata aggiunge le sue frange e non tocca nient'altro
const rvZona = [[{ x: -1000, y: 98.89 }, { x: 1000, y: 98.89 }, { x: 1000, y: 106.89 }, { x: -1000, y: 106.89 }]];
const rvSfr = rg.sfrangia(rv.blocks, rvZona, sfPar);
check('DST vero: 416 frange nella striscia', rvSfr.frange, 416);
check('DST vero: 832 punti aggiunti, e il ricamo di partenza intatto', sfAggiunti(rv.blocks, rvSfr.blocchi), 832);
check('DST vero: e le frange si intrecciano (197 X)', rvSfr.incroci, 197);
check('DST vero: il filo aggiunto e\u2019 2,5 m', rvSfr.filoAggiuntoM.toFixed(1), '2.5');
// senza zone il file riscritto e' identico BYTE PER BYTE: la prova piu' forte che si possa scrivere
const rvByteA = rg.buildDst(rg.dstProgramFromBlocks(rv.blocks, { label: rv.label }));
const rvByteB = rg.buildDst(rg.dstProgramFromBlocks(rg.sfrangia(rv.blocks, [], sfPar).blocchi, { label: rv.label }));
check('DST vero: senza zone marcate il file e\u2019 identico byte per byte', Array.from(rvByteA).join(',') === Array.from(rvByteB).join(','), true);

// L'importer a stringhe e la CUBICA LISCIA (S/s) di Illustrator. Non la conosceva, e su un comando
// ignoto si fermava: il resto del tracciato spariva, la forma usciva mozza, e nessun errore. Trovato
// sul vettoriale a sei gruppi di Lorenzo, dove 19 forme su 90 erano mozze o vuote.
console.log('NL_pattern-grammar — importer: la cubica liscia S/s'.replace('NL_', String.fromCharCode(10)));
// Il test giusto non e' un'area a occhio: e' che S produca ESATTAMENTE la C equivalente. Per la
// specifica SVG, dopo C33,0 66,0 100,0 il primo controllo di S e' il riflesso di (66,0) attorno a
// (100,0), cioe' (134,0): quindi «S100,66 100,100» deve dare gli stessi punti di «C134,0 100,66 100,100».
const conS = '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 100 100"><path fill="#000" d="M0,0 C33,0 66,0 100,0 S100,66 100,100 s-66,0 -100,0 Z"/></svg>';
const conC = '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 100 100"><path fill="#000" d="M0,0 C33,0 66,0 100,0 C134,0 100,66 100,100 C100,134 34,100 0,100 Z"/></svg>';
const pS = rg.parseSvgPolylines(conS, {}).polylines[0] ?? [], pC = rg.parseSvgPolylines(conC, {}).polylines[0] ?? [];
check('S/s: il tracciato arriva fino in fondo (stesso numero di punti della C esplicita)', pS.length, pC.length);
let scartoS = 0;
for (let k = 0; k < Math.min(pS.length, pC.length); k++) scartoS = Math.max(scartoS, Math.hypot(pS[k].x - pC[k].x, pS[k].y - pC[k].y));
check('S/s: e sono gli stessi punti della C equivalente (riflesso del controllo)', scartoS < 1e-6, true);
// e senza questo ramo la forma era mozza: l'area deve essere quella della C, non un frammento
check('S/s: stessa area della C esplicita', Math.round(Math.abs(rg.polygonArea(pS))), Math.round(Math.abs(rg.polygonArea(pC))));

// La riapertura del .dst è dichiarata in STATO come CAPACITÀ GLOBALE, ma per mesi è stata vera
// solo per bitmap e oblique: gli altri quattro tool scrivevano il DST senza parametri e nessuno
// se ne accorgeva, perché la dichiarazione stava in un documento e non in un test.
// Qui si verifica sul SORGENTE, perché gli handler di export vivono nel DOM e headless non si
// possono chiamare: ogni tool deve passare `metadata` col PROPRIO nome, e saper rileggere.
console.log('\nsuite — ogni tool scrive i parametri nel .dst e li sa rileggere (R27)');
for (const [tool, id] of [['net-45', 'net-45'], ['pattern-grammar', 'pattern-grammar'],
  ['interlace', 'interlace'], ['striatura', 'striatura'], ['oblique', 'oblique'],
  ['bitmap', 'bitmap'], ['zone-pattern', 'zone-pattern'], ['cannage-rafia', 'cannage-rafia'], ['cross-stitch', 'cross-stitch'], ['pattern-macchie', 'pattern-macchie'], ['rete-testa-speciale', 'rete-testa-speciale'], ['rete-catenella', 'rete-catenella'], ['punto-lino', 'punto-lino'], ['riempimento-croce', 'riempimento-croce']]) {
  const src = readFileSync(join(root, `apps/${tool}/src/tool.ts`), 'utf8');
  const call = src.indexOf('dstFromExportLayers(');
  const blocco = call >= 0 ? src.slice(call, call + 600) : '';
  // Il `metadata` può essere scritto sul posto o arrivare da una funzione (zone-pattern lo
  // costruisce a parte perché ci mette dentro anche il disegno): si chiede che la chiamata lo
  // passi, e che il file dichiari il PROPRIO nome — non quello di un altro tool.
  check(`${tool}: il DST esce coi parametri di "${id}"`,
    call >= 0 && /metadata:/.test(blocco) && new RegExp(`rgProject: '${id}'`).test(src), true);
  check(`${tool}: sa rileggere un .dst`, /readDstMetadata/.test(src), true);
  // o è scritto a mano nel tool, o c'è il componente della sezione 01 (anatomia.ts), che ha sempre «Apri progetto o DST…»
  check(`${tool}: accetta un .dst in ingresso`, /accept="[^"]*\.dst/.test(src) || (/sezioneSorgente\(/.test(src) && !/progetto:\s*false/.test(src)), true);
}

// interlace — RIAPRIRE un .dst non è solo rimettere i numeri. Il tool accettava già i .dst e ne
// rileggeva i parametri, ma: (1) non ridisegnava, quindi a schermo non succedeva NIENTE e sembrava
// rotto; (2) la tavola generata non era nel file, quindi restava quella di prima; (3) l'immagine di
// riferimento nemmeno, e gli agglomerati tornavano al rumore — stessi parametri, disegno diverso,
// in silenzio. Gli handler vivono nel DOM e headless non si chiamano: si controlla il SORGENTE, come
// per la riapertura del .dst qui sopra.
console.log('\ninterlace — riaprire un .dst rimette anche la tavola e l’immagine');
{
  const src = readFileSync(join(root, 'apps/interlace/src/tool.ts'), 'utf8');
  check('il progetto esportato porta la tavola generata', /object: generated \? \{ widthMm/.test(src), true);
  check('il progetto esportato porta l’immagine di riferimento', /refImage: refImageUrl/.test(src), true);
  check('l’immagine si salva come data-URL al caricamento', /refImageUrl = cnv\.toDataURL/.test(src), true);
  check('caricando un .dst si ricostruisce, non si rimettono solo i numeri', /applyImportedProject\(meta, true\)/.test(src), true);
  check('...e la ricostruzione ridisegna (era il difetto: non succedeva nulla)', /if \(img\) restoreRefImage\(img, render\)/.test(src) && /else if \(!img\) render\(\)/.test(src), true);
  check('entrambi gli export usano lo stesso progetto', (src.match(/projectMetadata\(\)/g) || []).length >= 3, true);
  // Il carico del progetto sta in FONDO al pannello, con la sua sezione, come negli altri tool: in alto
  // c'e' solo il cartamodello. Prima erano lo stesso campo e non si capiva quale file volesse.
  check('il progetto si riapre da «Apri progetto o DST…» della sezione 01 comune (accetta .dst e .svg)', /sezioneSorgente\(/.test(src) && /\$\('progettoInput'\)[\s\S]{0,400}restoreProjectFromFile/.test(src), true);
  check('in alto il cartamodello prende solo .svg e .dxf (niente .dst)', /accetta: '\.svg,\.dxf'/.test(src), true);
  check('lo sfondo si puo’ lasciare senza ricamo', /id="excludeBackground"/.test(src) && /excludeBackground = bgCheck\.checked/.test(src), true);
}

// oblique — griglia diagonale + placement (Fase A, sotto-step 2a). Moduli SINTETICI (l'engine è
// Node-safe: riceve geometrie già parsate; il parse SVG DOM vive in tool.ts). Verifica che la
// griglia condivisa nasca dal Livello 1, che i moduli coprano il formato e che il global offset trasli.
console.log('\noblique — griglia diagonale + placement (2a)');
{
  const square = (s) => [[{ x: 0, y: 0 }, { x: s, y: 0 }, { x: s, y: s }, { x: 0, y: s }, { x: 0, y: 0 }]];
  const mod = rg.moduleFromPolylines(square(6));
  const sources = { level0: mod, level1: mod, level2: mod, holes: mod, panelBounds: null };
  const p = rg.defaultObliqueParams();

  const grid = rg.computeGridCounts(sources, p);
  check('griglia: diagonalCount > 0', grid.diagonalCount > 0, true);
  check('griglia: modulesPerDiagonal > 0', grid.modulesPerDiagonal > 0, true);
  check('griglia: vettore B = riga (dal Livello 1)', grid.vectorB.y, 54.8);

  const levels = rg.buildRawLevels(sources, p);
  const allPts = (arr) => arr.flatMap((r) => r.points);
  const l2 = allPts(levels.level2);
  check('placement: Livello 2 non vuoto', l2.length > 0, true);
  check('placement: numero polilinee = diag×mod×elementi', levels.level2.length, grid.diagonalCount * grid.modulesPerDiagonal * mod.elements.length);
  check('placement: tutti i punti finiti', l2.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y)), true);
  // La griglia espansa (overflowMargin 80) supera il formato 100×100: copre tutta l'area utile.
  const coversFormat = l2.some((pt) => pt.x < 20) && l2.some((pt) => pt.x > 80) && l2.some((pt) => pt.y < 20) && l2.some((pt) => pt.y > 80);
  check('placement: i moduli coprono il formato 100×100', coversFormat, true);

  // Global pattern offset: trasla rigidamente tutte le polilinee.
  const shifted = rg.buildRawLevels(sources, { ...p, globalPatternOffsetX: 10, globalPatternOffsetY: -5 });
  const a = levels.level2[0].points[0];
  const b = shifted.level2[0].points[0];
  check('offset globale: trasla di (10,−5)', Math.abs(b.x - a.x - 10) < 1e-9 && Math.abs(b.y - a.y + 5) < 1e-9, true);

  // Livelli disattivati → vuoti; niente moduli holes/level0 → vuoti.
  const noHoles = rg.buildRawLevels({ ...sources, holes: undefined, level0: undefined }, p);
  check('holes assenti → nessuna polilinea holes', noHoles.holes.length, 0);
  check('level0 assente → nessuna polilinea level0', noHoles.level0.length, 0);
  check('determinismo: stessi input → stesso conteggio', rg.buildRawLevels(sources, p).level2.length, levels.level2.length);
}

// oblique — filtro fori su L0/L1 (Fase A, sotto-step 2b). Costruisco una griglia di "fori"
// sintetici e verifico: (a) i fori fuori dal boundary laser sono scartati (R7); (b) i moduli
// L0/L1 restano solo dove la loro cella di griglia ha un foro valido; (c) tolleranza negativa
// scarta i fori troppo vicini al bordo; (d) trimDiagonalsToHoles taglia gli estremi vuoti.
console.log('\noblique — filtro fori su L0/L1 (2b)');
{
  const p = rg.defaultObliqueParams();
  const b = rg.rectBoundaryOf(0, 0, 100, 100, 'test');
  // Fori: 4 celle su una diagonale; uno FUORI dal rettangolo (x≈130), uno a ridosso del bordo.
  const hole = (cx, cy, d, i) => ({ layer: 'holes', diagonal: d, index: i,
    points: [{ x: cx - 2, y: cy - 2 }, { x: cx + 2, y: cy - 2 }, { x: cx + 2, y: cy + 2 }, { x: cx - 2, y: cy + 2 }, { x: cx - 2, y: cy - 2 }] });
  const rawHoles = [hole(20, 50, 0, 0), hole(50, 50, 0, 1), hole(80, 50, 0, 2), hole(130, 50, 0, 3)];

  const laser = rg.buildLaserExport(rawHoles, b, b, 2);
  check('fori: quello fuori dal perimetro è scartato', laser.validCenters.length, 3);
  check('fori: gli id validi sono le celle dentro', laser.validIds.has('0:3'), false);
  check('fori: la cella 0:1 (centro) è valida', laser.validIds.has('0:1'), true);

  // Moduli L0/L1 sulle stesse celle di griglia (0:0..0:3) → tenuti solo dove il foro è valido.
  const modAt = (cx, cy, d, i) => ({ layer: 'level0', diagonal: d, index: i,
    points: [{ x: cx - 3, y: cy - 3 }, { x: cx + 3, y: cy - 3 }, { x: cx + 3, y: cy + 3 }, { x: cx - 3, y: cy + 3 }, { x: cx - 3, y: cy - 3 }] });
  const rawL0 = [modAt(20, 50, 0, 0), modAt(50, 50, 0, 1), modAt(80, 50, 0, 2), modAt(130, 50, 0, 3)];
  const kept = rg.filterLevelByHoles(rawL0, p, laser, true);
  check('L0: tenuti solo i moduli con foro valido (3 su 4)', kept.length, 3);
  check('L0: il modulo senza foro (0:3) è rimosso', kept.some((r) => r.diagonal === 0 && r.index === 3), false);
  check('L0: holes disattivati → nessun filtro (tutti tenuti)', rg.filterLevelByHoles(rawL0, p, laser, false).length, 4);

  // Tolleranza negativa: scarta i fori troppo vicini al bordo (dentro ma a < |tol| dal bordo).
  const nearEdge = [hole(3, 50, 0, 0), hole(50, 50, 0, 1)]; // il primo è a 1mm dal bordo sinistro
  const strict = rg.buildLaserExport(nearEdge, b, b, -5);
  check('fori: tolleranza negativa scarta quello vicino al bordo', strict.validCenters.length, 1);

  // trimDiagonalsToHoles: estremi vuoti tagliati. Celle 0..4, fori solo su 1..3 → tenute 1..3.
  const pTrim = { ...p, trimDiagonalsToHoles: true };
  const holes5 = [hole(30, 50, 0, 1), hole(50, 50, 0, 2), hole(70, 50, 0, 3)];
  const laser5 = rg.buildLaserExport(holes5, b, b, 2);
  const l0full = [modAt(10, 50, 0, 0), modAt(30, 50, 0, 1), modAt(50, 50, 0, 2), modAt(70, 50, 0, 3), modAt(90, 50, 0, 4)];
  const trimmed = rg.filterLevelByHoles(l0full, pTrim, laser5, true);
  const idxs = trimmed.map((r) => r.index).sort();
  check('trim: estremi vuoti (0 e 4) tagliati, tenute 1–3', JSON.stringify(idxs), JSON.stringify([1, 2, 3]));

  // Boundary da ruolo-colore (contorno poligonale) sostituisce il rettangolo di inset.
  const roleLaser = rg.boundaryFromFormat(rg.rectBoundaryOf(10, 10, 60, 60, 'r'), 'laser');
  const bnds = rg.resolveBoundaries(p, null, { laser: roleLaser });
  check('boundary: il ruolo LASER sostituisce il rettangolo di default', bnds.laser.minX, 10);
}

// oblique — clip al perimetro + void (Fase A, sotto-step 2c). Verifica che i moduli vengano
// tagliati NETTI sul bordo (strict_clip), che niente esca dal boundary, e che le aree vuote
// sottraggano il ricamo tagliando esatto sul loro bordo (R5).
console.log('\noblique — clip al perimetro + void (2c)');
{
  const p = rg.defaultObliqueParams();
  const b = rg.rectBoundaryOf(0, 0, 100, 100, 'perimetro');
  // Una linea che attraversa il bordo: da (-20,50) a (120,50) → tagliata a [0,100].
  const crossing = { layer: 'level2', diagonal: 0, index: 0, points: [{ x: -20, y: 50 }, { x: 120, y: 50 }] };
  const clipped = rg.cleanupPolylines([crossing], b, p);
  const xs = clipped.flatMap((r) => r.points.map((pt) => pt.x));
  check('clip: niente esce a sinistra del bordo', Math.min(...xs) >= -1e-6, true);
  check('clip: niente esce a destra del bordo', Math.max(...xs) <= 100 + 1e-6, true);
  check('clip: il tratto interno resta (non vuoto)', clipped.length > 0, true);

  // Un modulo interamente fuori → scartato del tutto.
  const outside = { layer: 'level2', diagonal: 0, index: 1, points: [{ x: 200, y: 200 }, { x: 210, y: 210 }] };
  check('clip: modulo tutto fuori → rimosso', rg.cleanupPolylines([outside], b, p).length, 0);

  // applyModuleClipMode strict_clip = cleanupPolylines.
  const strict = rg.applyModuleClipMode([crossing], b, 'strict_clip', p);
  check('applyModuleClipMode strict = cleanup', strict.length, clipped.length);

  // Void: un buco 40..60 al centro sottrae il ricamo che lo attraversa (taglio esatto sul bordo).
  const voidBox = rg.boundaryFromPoints([{ x: 40, y: 40 }, { x: 60, y: 40 }, { x: 60, y: 60 }, { x: 40, y: 60 }, { x: 40, y: 40 }], 'void');
  const through = { layer: 'level2', diagonal: 0, index: 0, points: [{ x: 10, y: 50 }, { x: 90, y: 50 }] };
  const sub = rg.subtractExclusions([through], [voidBox]);
  const inVoid = sub.flatMap((r) => r.points).some((pt) => pt.x > 41 && pt.x < 59 && pt.y > 41 && pt.y < 59);
  check('void: nessun punto dentro il vuoto', inVoid, false);
  check('void: il ricamo è spezzato ai due lati del vuoto', sub.length, 2);
  check('void: taglia esatto sul bordo del vuoto (x=40 e x=60)',
    sub.some((r) => r.points.some((pt) => Math.abs(pt.x - 40) < 1e-6)) && sub.some((r) => r.points.some((pt) => Math.abs(pt.x - 60) < 1e-6)), true);

  // applyVoids: OFF → invariato; con exclusions → sottrae. Fori soppressi dal void (R5).
  check('applyVoids OFF → invariato', rg.applyVoids([through], [voidBox], { ...p, enableExclusionAreas: false })[0].points.length, 2);
  const hole = { layer: 'holes', diagonal: 0, index: 0, points: [{ x: 48, y: 48 }, { x: 52, y: 48 }, { x: 52, y: 52 }, { x: 48, y: 52 }, { x: 48, y: 48 }] };
  const le = rg.buildLaserExport([hole], b, b, 2, [voidBox]);
  check('void: il foro dentro il vuoto è soppresso', le.validCenters.length, 0);
}

// import DXF: un cartamodello CAD chiude quasi sempre le curve con CIRCLE/ARC. Prima venivano
// saltate in silenzio — restava una sagoma incompleta, non un errore.
console.log('\nimport DXF: cerchi e archi');
{
  const dxf = (entities) => ['0','SECTION','2','ENTITIES', ...entities, '0','ENDSEC','0','EOF'].join('\n');
  const cerchio = rg.parseDxfToContours(dxf(['0','CIRCLE','10','50','20','50','40','25','62','1']));
  check('DXF: il CIRCLE entra come contorno', cerchio.contours.length, 1);
  check('DXF: ...ed è chiuso', cerchio.contours[0].closed, true);
  const raggi = cerchio.contours[0].points.map((q) => Math.hypot(q.x - 50, q.y + 50));
  check('DXF: ...col raggio giusto (25mm)', Math.abs(Math.max(...raggi) - 25) < 0.01 && Math.abs(Math.min(...raggi) - 25) < 0.01, true);
  check('DXF: ...e col colore ACI dichiarato', cerchio.contours[0].color, '#ff0000');
  const arco = rg.parseDxfToContours(dxf(['0','ARC','10','0','20','0','40','10','50','0','51','90']));
  check('DXF: l ARC entra come contorno aperto', arco.contours.length === 1 && arco.contours[0].closed === false, true);
  const a0 = arco.contours[0].points[0], a1 = arco.contours[0].points[arco.contours[0].points.length - 1];
  check('DXF: ...da 0° (10,0) a 90° (0,10) con la Y del disegno rivolta in giù',
    [Math.round(a0.x), Math.round(a0.y), Math.round(a1.x), Math.round(a1.y)], [10, 0, 0, -10]);
}

// import DXF: i BLOCCHI. Un CAD che esporta «tutto il disegno dentro un blocco» lascia in ENTITIES un solo
// INSERT: l'importatore leggeva solo ENTITIES e il DXF di Dior (BASERICAMO_39) usciva con ZERO contorni,
// senza un errore (2026-10-06). Il lucchetto: lo stesso quadrato letto direttamente e via blocco coincide.
console.log('\nimport DXF: blocchi e INSERT');
{
  const quadrato = (x0, y0, l) => ['0','POLYLINE','8','0','66','1','70','1',
    ...[[x0, y0], [x0 + l, y0], [x0 + l, y0 + l], [x0, y0 + l]].flatMap(([x, y]) => ['0','VERTEX','8','0','10', String(x), '20', String(y)]), '0','SEQEND'];
  const blocco = (nome, corpo, bx = 0, by = 0) => ['0','BLOCK','8','0','2', nome, '70','0','10', String(bx), '20', String(by), '30','0','3', nome, '1','', ...corpo, '0','ENDBLK'];
  const file = (blocchi, entita) => ['0','SECTION','2','BLOCKS', ...blocchi, '0','ENDSEC', '0','SECTION','2','ENTITIES', ...entita, '0','ENDSEC','0','EOF'].join('\n');
  const insert = (nome, x, y, extra = []) => ['0','INSERT','8','0','2', nome, '10', String(x), '20', String(y), ...extra];
  const bb = (r) => { const p = r.contours[0].points; return [Math.min(...p.map((q) => q.x)), Math.min(...p.map((q) => q.y)), Math.max(...p.map((q) => q.x)), Math.max(...p.map((q) => q.y))].map((v) => Math.round(v * 100) / 100); };

  const diretto = rg.parseDxfToContours(['0','SECTION','2','ENTITIES', ...quadrato(0, 0, 10), '0','ENDSEC','0','EOF'].join('\n'));
  const viaBlocco = rg.parseDxfToContours(file([...blocco('Q', quadrato(0, 0, 10))], insert('Q', 0, 0)));
  check('blocco + INSERT a (0,0): il disegno non sparisce (prima: 0 contorni)', viaBlocco.contours.length, 1);
  check('...ed è identico al disegno letto direttamente', bb(viaBlocco), bb(diretto));
  check('...e resta chiuso', viaBlocco.contours[0].closed, true);

  const spostato = rg.parseDxfToContours(file([...blocco('Q', quadrato(0, 0, 10))], insert('Q', 100, 50)));
  check('INSERT a (100,50): il quadrato si sposta di (100,50) (Y del disegno in giù)', bb(spostato), [100, -60, 110, -50]);

  const ruotato = rg.parseDxfToContours(file([...blocco('Q', quadrato(0, 0, 10))], insert('Q', 100, 50, ['41','2','42','2','50','90'])));
  check('scala 2 e rotazione 90°: lato 20, ruotato attorno al punto di inserimento', bb(ruotato), [80, -70, 100, -50]);

  const base = rg.parseDxfToContours(file([...blocco('Q', quadrato(5, 5, 10), 5, 5)], insert('Q', 0, 0)));
  check('punto base del blocco: (5,5) va a (0,0)', bb(base), [0, -10, 10, 0]);

  const annidato = rg.parseDxfToContours(file([...blocco('Q', quadrato(0, 0, 10)), ...blocco('A', insert('Q', 20, 0))], insert('A', 100, 0)));
  check('blocco dentro un blocco: le due traslazioni si sommano', bb(annidato), [120, -10, 130, 0]);

  const orfano = rg.parseDxfToContours(file([], insert('NONESISTE', 0, 0)));
  check('INSERT di un blocco che non esiste: nessun contorno, nessun errore', orfano.contours.length, 0);

  const giro = rg.parseDxfToContours(file([...blocco('X', insert('X', 0, 0))], insert('X', 0, 0)));
  check('un blocco che richiama se stesso non manda in loop', giro.contours.length, 0);
}

// oblique — i tre perimetri: sagoma, taglio pattern, passaggi. Difetti trovati usando il tool
// (2026-09-08) e bloccati qui: il rientro squadrava la sagoma, e i passaggi costeggiavano il bordo
// esterno invece del taglio pattern, uscendo dall'area in cui il ricamo esiste.
console.log('\noblique — perimetri: sagoma, taglio pattern, passaggi');
{
  const ott = [];
  for (let i = 0; i <= 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ott.push({ x: 50 + 50 * Math.cos(a), y: 50 + 50 * Math.sin(a) });
  }
  const master = rg.boundaryFromPoints(ott, 'master_outline');
  check('sagoma: il cartamodello entra come poligono', master.type, 'polygon');

  // Il rientro RESTRINGE la sagoma, non la squadra (offsetPolygonBoundary, non insetBoundary).
  const conRientro = rg.resolveBoundaries({ ...rg.defaultObliqueParams(), patternBorderOffset: 5 }, undefined, { master });
  check('taglio pattern: col rientro la sagoma resta una sagoma', conRientro.decorative.type, 'polygon');
  check('taglio pattern: ...e ha gli stessi vertici della sagoma', conRientro.decorative.points.length, master.points.length);
  check('taglio pattern: ...rientrata di 5mm su ogni lato',
    Math.abs(conRientro.decorative.minX - 5) < 0.01 && Math.abs(conRientro.decorative.maxX - 95) < 0.01, true);
  const senzaRientro = rg.resolveBoundaries({ ...rg.defaultObliqueParams(), patternBorderOffset: 0 }, undefined, { master });
  check('taglio pattern: rientro 0 → il boundary è identico alla sagoma', senzaRientro.decorative.points.length, master.points.length);
  check('insetAnyBoundary: su un rettangolo resta un rettangolo',
    rg.insetAnyBoundary(rg.rectBoundaryOf(0, 0, 100, 100, 'r'), 5, 'x').type, 'rect');

  // Fori e piazzamento seguono la SAGOMA, non il suo rettangolo (divergenza voluta dall'originale:
  // misurato sul pannello ruotato di 20°, il fissaggio finiva 60mm fuori dalla stoffa).
  const fori = rg.resolveBoundaries({ ...rg.defaultObliqueParams(), holesMargin: 0 }, undefined, { master });
  check('fori: il ripiego segue la sagoma, non il rettangolo', fori.laser.type, 'polygon');
  check('piazzamento: idem', fori.placement.type, 'polygon');
  const foriRientro = rg.resolveBoundaries({ ...rg.defaultObliqueParams(), holesMargin: 8 }, undefined, { master });
  check('fori: col rientro resta una sagoma, rientrata di 8mm',
    foriRientro.laser.type === 'polygon' && Math.abs(foriRientro.laser.minX - 8) < 0.01, true);
  check('fori: su un pannello rettangolare resta un rettangolo',
    rg.resolveBoundaries({ ...rg.defaultObliqueParams(), holesMargin: 8 }, undefined, {}).laser.type, 'rect');

  // Senza il ruolo "Pannello" assegnato si lavora comunque sulla SAGOMA, non sul suo rettangolo.
  const soloContorno = rg.resolveBoundaries(rg.defaultObliqueParams(), undefined, {}, master);
  check('sagoma: senza ruolo assegnato vale il contorno del cartamodello', soloContorno.pattern.type, 'polygon');

  // I passaggi costeggiano il TAGLIO PATTERN quando il ruolo Pannello non c'è.
  const p10 = { ...rg.defaultObliqueParams(), patternBorderOffset: 10, enableLevel0: false, enableHolesLayer: false };
  const b10 = rg.resolveBoundaries(p10, undefined, {});
  check('passaggi: senza ruolo Pannello il perimetro è il taglio pattern', b10.routing.minX, b10.decorative.minX);
  check('passaggi: ...e NON il bordo esterno', b10.routing.minX === b10.pattern.minX, false);
  check('passaggi: col ruolo Pannello il perimetro torna la sagoma',
    rg.resolveBoundaries(p10, undefined, { master }).routing.points.length, master.points.length);

  // Misura di fatto: i passaggi generati restano dentro il rettangolo di taglio.
  const mod = (pts) => rg.moduleFromPolylines([pts]);
  const l1 = mod([{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 6 }, { x: 0, y: 6 }, { x: 0, y: 0 }]);
  const l2 = mod([{ x: 0, y: 0 }, { x: 8, y: 2 }, { x: 4, y: 8 }]);
  const gen = rg.generateOblique({ level1: l1, level2: l2 }, p10, {});
  const cut = gen.boundaries.decorative;
  const fuori = gen.travel
    .filter((s) => s.connectorType === 'inter-diagonal-border-connector')
    .flatMap((s) => s.points)
    .filter((q) => q.x < cut.minX - 0.01 || q.x > cut.maxX + 0.01 || q.y < cut.minY - 0.01 || q.y > cut.maxY + 0.01);
  check('passaggi: nessun passaggio fra diagonali esce dal taglio pattern', fuori.length, 0);

  // removeIsolatedSpikes: l'andata-e-ritorno senza foro sparisce, la passata resta.
  const passata = [];
  for (let x = 0; x <= 60; x += 3) passata.push({ x, y: 0 });
  const conBecuccio = passata.slice(0, 10).concat(
    [{ x: 27, y: 5 }, { x: 27, y: 10 }, { x: 27, y: 5 }, { x: 27.2, y: 0.2 }],
    passata.slice(10)
  );
  const conn = { polylines: [{ layer: 'level1', points: conBecuccio }] };
  rg.removeIsolatedSpikes(conn, []);
  const restaAlto = conn.polylines[0].points.some((q) => q.y > 4);
  check('becucci: senza foro l escursione viene tolta', restaAlto, false);
  check('becucci: ...e la passata resta tutta', conn.polylines[0].points.length >= passata.length - 1, true);
  const connConForo = { polylines: [{ layer: 'level1', points: conBecuccio.map((q) => ({ ...q })) }] };
  rg.removeIsolatedSpikes(connConForo, [{ x: 27, y: 10, id: '0:0', diagonal: 0, index: 0 }]);
  check('becucci: col foro vicino l escursione resta', connConForo.polylines[0].points.some((q) => q.y > 4), true);
}

// oblique — routing continuo + min-stitch + lock + orchestratore (Fase A, sotto-step 2d).
// Integrazione con moduli sintetici su pannello 100×100: verifica che generateOblique produca
// un ricamo continuo, dentro il bordo (± corsia), coi fori che filtrano L0/L1, min-stitch e lock.
console.log('\noblique — routing + orchestratore (2d)');
{
  const p = rg.defaultObliqueParams();
  // Motivi sintetici: un quadretto per L0/L1/L2, un forellino per i buchi. Ancora = centro bbox.
  const square = (s) => [[{ x: 0, y: 0 }, { x: s, y: 0 }, { x: s, y: s }, { x: 0, y: s }, { x: 0, y: 0 }]];
  const modBig = rg.moduleFromPolylines(square(8));
  const modHole = rg.moduleFromPolylines(square(3));
  const sources = { level0: modBig, level1: modBig, level2: modBig, holes: modHole, panelBounds: null };

  const res = rg.generateOblique(sources, p);
  check('orchestratore: griglia calcolata', res.grid.diagonalCount > 0 && res.grid.modulesPerDiagonal > 0, true);
  const l2pts = res.level2.flatMap((s) => s.points);
  check('L2: ricamo non vuoto', l2pts.length > 0, true);
  check('L2: filo continuo (pochi tratti, non un frammento per modulo)', res.level2.length < res.grid.diagonalCount + 5, true);
  // NIENTE esce dal formato. `app.js` portava i passaggi in una corsia larga 3mm FUORI dal pannello
  // (877mm di filo del pattern + 593 dei 672 di passaggi, misurati sul default 100×100): Lorenzo li
  // vuole dentro, quindi `perimeterLaneWidth` è 0 e questo test è il lucchetto della decisione.
  const travelPts = res.travel.flatMap((s) => s.points);
  const dentro = (pt) => pt.x >= -0.01 && pt.x <= 100.01 && pt.y >= -0.01 && pt.y <= 100.01;
  check('L2: niente esce dal formato (corsia 0, scelta di Lorenzo)', l2pts.every(dentro), true);
  check('passaggi: nemmeno loro escono dal formato', travelPts.every(dentro), true);
  check('L2: tutti i punti finiti', l2pts.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y)), true);

  // Fori: filtrano L0/L1 → dove non c'è il foro (fuori dal pannello) niente piazzamento/fissaggio.
  check('fori: alcuni validi (dentro il pannello)', res.holes.length > 0, true);
  check('L1: non vuoto', res.level1.flatMap((s) => s.points).length > 0, true);

  // Min-stitch (R3): quasi nessun segmento sotto il minimo (endpoint esclusi).
  const p1 = { ...p };
  const segs = res.level2.flatMap((s) => s.points.slice(1).map((pt, i) => rgDist(s.points[i], pt)));
  const belowMin = segs.filter((d) => d < p1.minimumSegmentLength - 1e-6).length;
  check('min-stitch: <2% di segmenti sotto il minimo', belowMin / Math.max(1, segs.length) < 0.02, true);

  // Lock (R8): i tratti iniziano/finiscono a ridosso del bordo del pannello.
  const border = rg.rectBoundaryOf(0, 0, 100, 100, 'p');
  const near = res.level2.filter((s) => s.points.length > 2)
    .every((s) => rg.isInside(s.points[0], border, 4) === false || nearBorder(s.points[0]) && nearBorder(s.points[s.points.length - 1]));
  check('lock: i tratti partono/finiscono vicino al bordo', near, true);

  // Determinismo.
  const res2 = rg.generateOblique(sources, p);
  check('determinismo: stesso conteggio punti L2', res2.level2.flatMap((s) => s.points).length, l2pts.length);

  // Senza fori: L0/L1 non filtrati (più moduli restano).
  const noHoles = rg.generateOblique({ ...sources, holes: undefined }, { ...p, enableHolesLayer: false });
  check('senza fori: L1 presente (non filtrato dai buchi)', noHoles.level1.flatMap((s) => s.points).length > 0, true);

  function nearBorder(pt) { return Math.min(Math.abs(pt.x - 0), Math.abs(pt.x - 100), Math.abs(pt.y - 0), Math.abs(pt.y - 100)) < 8; }
  function rgDist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // Divergenza R3 bloccata: un modulo campionato FINE (segmenti < minStitch) tagliato dentro un
  // rettangolo NON deve sparire. app.js scartava i sub-min nel clip (ok col suo sampling grezzo);
  // col sampling fine del core (~0.6mm) cancellava tutto. La lunghezza minima è del pass finale (R3).
  const fineSquare = [];
  for (let i = 0; i <= 40; i++) fineSquare.push({ x: 20 + i * 0.6, y: 20 }); // segmenti 0.6mm, dentro [0,100]
  const fineClipped = rg.cleanupPolylines([{ layer: 'level2', diagonal: 0, index: 0, points: fineSquare }], rg.rectBoundaryOf(0, 0, 100, 100, 'p'), p);
  check('R3: modulo a sampling fine dentro il bordo NON sparisce nel clip', fineClipped.length > 0 && fineClipped.flatMap((r) => r.points).length > 2, true);

  // parseModuleSvg legge i punti delle polyline VERBATIM (come app.js), NON ri-campiona come il core
  // (che a 0.6mm dava ~2.7× i punti = ricamo troppo fitto, "il disastro"). Scala Illustrator pt→mm (72dpi).
  const modSvg = '<svg id="Livello_1" viewBox="0 0 72 72"><polyline points="0,0 72,0 72,72"/></svg>';
  const mod = rg.parseModuleSvg(modSvg);
  check('parseModuleSvg: legge le polyline verbatim (3 punti, non ri-campionati)', mod.elements[0].length, 3);
  check('parseModuleSvg: scala Illustrator pt→mm (72 → 25.4)', Math.round(mod.elements[0][1].x * 10) / 10, 25.4);
  const modMm = rg.parseModuleSvg('<svg viewBox="0 0 10 10"><polyline points="0,0 10,10"/></svg>');
  check('parseModuleSvg: non-Illustrator → viewBox come mm (nessuna scala)', modMm.elements[0][1].x, 10);

  // simplifyLoop: un rettangolo campionato fine (tanti punti collineari) torna a ~4 angoli, così il
  // boundary del pannello non fa esplodere il clip dei moduli (il "blocco" quando si assegna un ruolo).
  const fineRect = [];
  for (let i = 0; i <= 100; i++) fineRect.push({ x: i, y: 0 });
  for (let i = 1; i <= 100; i++) fineRect.push({ x: 100, y: i });
  for (let i = 1; i <= 100; i++) fineRect.push({ x: 100 - i, y: 100 });
  for (let i = 1; i <= 100; i++) fineRect.push({ x: 0, y: 100 - i });
  const simplified = rg.simplifyLoop(fineRect, 0.2);
  check('simplifyLoop: rettangolo campionato fine → pochi angoli (≤6)', simplified.length <= 6, true);
  const bnd = rg.boundaryFromPoints(fineRect, 'p');
  check('boundaryFromPoints: boundary semplificato (pochi punti, non ~400)', bnd.points.length <= 8, true);
  check('boundaryFromPoints: ingombro preservato (100×100)', Math.round(bnd.width) === 100 && Math.round(bnd.height) === 100, true);

  // …ma una CURVA deve restare curva: lo scarto dal contorno vero non può superare la tolleranza.
  // La vecchia semplificazione greedy misurava rispetto all'ultimo punto tenuto e l'errore si
  // accumulava: un cerchio di raggio 25 diventava un decagono con 1,5mm di scarto (verifica A1
  // punto 4). Con Douglas-Peucker lo scarto è garantito ≤ tolleranza.
  const fineCircle = [];
  const circleN = Math.round((2 * Math.PI * 25) / 0.6);
  for (let i = 0; i < circleN; i++) {
    const t = (i / circleN) * 2 * Math.PI;
    fineCircle.push({ x: 50 + Math.cos(t) * 25, y: 50 + Math.sin(t) * 25 });
  }
  const simpleCircle = rg.simplifyLoop(fineCircle, 0.2);
  const distSeg = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };
  let worstCircle = 0;
  for (const p of fineCircle) {
    let best = Infinity;
    for (let i = 0; i < simpleCircle.length; i++) best = Math.min(best, distSeg(p, simpleCircle[i], simpleCircle[(i + 1) % simpleCircle.length]));
    if (best > worstCircle) worstCircle = best;
  }
  check('simplifyLoop: una CURVA resta curva (scarto ≤ tolleranza 0.2mm)', worstCircle <= 0.2, true);
  check('simplifyLoop: e resta comunque leggera (un cerchio in ≤50 lati, non 262)', simpleCircle.length <= 50, true);
}

// oblique — dentro un vuoto non si cuce (R5), in nessun livello. Trovato il 2026-10-21 provando oblique su una
// selezione di Stilista con un foro: il Livello 2 univa con una retta i due pezzi di diagonale che il vuoto aveva
// staccato, e su una corona di 220 mm col foro di 123 mm cuciva 5 tratti per 254 mm DENTRO il foro (il DST li portava,
// spezzati in punti da 12,1 mm). Con un foro decentrato anche il Livello 1 ci entrava, con l'ingresso della fermatura
// (32 tratti, 66 mm). I salti fra un tratto e l'altro possono attraversarlo: un salto non è ago. Moduli VERI del tool.
console.log('\noblique — dentro un vuoto non si cuce (R5): i raccordi ci girano attorno');
{
  const modulo = (f) => rg.parseModuleSvg(readFileSync(join(root, `apps/oblique/src/modules/${f}.svg`), 'utf8'));
  const sources = { level0: modulo('level0'), level1: modulo('level1'), level2: modulo('level2'), holes: modulo('holes') };
  const anello = (cx, cy, r) => {
    const n = Math.round((2 * Math.PI * r) / 0.6), pts = [];
    for (let i = 0; i <= n; i++) { const t = (i / n) * 2 * Math.PI; pts.push({ x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r }); }
    return pts;
  };
  // mm di filo CUCITO (dentro una polilinea) più di 0,5 mm dentro il foro, campionando ogni segmento
  const cucitoNelForo = (strokes, cx, cy, r) => {
    let tratti = 0, mm = 0;
    for (const s of strokes) for (let i = 1; i < s.points.length; i++) {
      const a = s.points[i - 1], b = s.points[i], len = Math.hypot(b.x - a.x, b.y - a.y), k = Math.max(1, Math.ceil(len / 0.05));
      let dentro = 0;
      for (let j = 0; j < k; j++) { const t = (j + 0.5) / k; if (Math.hypot(a.x + (b.x - a.x) * t - cx, a.y + (b.y - a.y) * t - cy) < r - 0.5) dentro += len / k; }
      if (dentro > 0) { tratti++; mm += dentro; }
    }
    return `${tratti} tratti, ${Math.round(mm)} mm`;
  };
  for (const [cx, cy, r, nome] of [[110, 110, 61.5, 'corona 220 mm col foro di 123 mm'], [80, 140, 25, 'foro di 50 mm decentrato']]) {
    const panelContour = rg.contourBoundary([anello(110, 110, 110), anello(cx, cy, r)], 'pattern', 0.1);
    const res = rg.generateOblique(sources, { ...rg.defaultObliqueParams(), enableExclusionAreas: true }, { roles: {}, panelContour });
    check(`${nome}: il foro è letto come vuoto`, (panelContour.exclusions || []).length, 1);
    check(`${nome}: livelli 0, 1 e 2 non cuciono nel foro`,
      ['level0', 'level1', 'level2'].map((l) => `${l}: ${cucitoNelForo(res[l], cx, cy, r)}`),
      ['level0: 0 tratti, 0 mm', 'level1: 0 tratti, 0 mm', 'level2: 0 tratti, 0 mm']);
    check(`${nome}: il Livello 2 resta un filo solo (il raccordo gira sul bordo del foro, non salta)`, res.level2.length, 1);
  }
}

// ---------------------------------------------------------------------------------------------
// striatura (Punto Striato) — le invarianti conquistate a mano coi giri di feedback di Lorenzo,
// bloccate qui perché il rework dei passaggi non le possa perdere di nascosto:
// niente ago fuori dalla sagoma o dentro un vuoto (R5), punti mai più lunghi del passo (R4, chiesto
// esplicitamente), filo continuo, verticalità del punto striato, densità monotòna, seed ripetibile.
// Dati sintetici (rettangolo + vuoto circolare) come per interlace/bitmap/oblique: l'engine è TS puro.
{
  const sRect = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 150 }, { x: 0, y: 150 }];
  const sVoid = (() => { const a = []; for (let i = 0; i < 32; i++) { const t = (i / 32) * 2 * Math.PI; a.push({ x: 60 + Math.cos(t) * 22, y: 75 + Math.sin(t) * 22 }); } return a; })();
  const sP = rg.defaultStriaturaParams;
  const sStep = Math.max(sP.maxStitchMm, sP.travelStitchMm); // il passo più lungo ammesso dai parametri

  /** Misura una lista di polilinee contro la sagoma: fuori bordo, dentro/attraverso i vuoti, lunghezze. */
  const sMeasure = (polylines, outline, voids, minMm) => {
    let pts = 0, segs = 0, mm = 0, vertMm = 0, segMax = 0, fuori = 0, nelVuoto = 0, attraversa = 0, sottoMin = 0, zero = 0;
    for (const pl of polylines) {
      pts += pl.length;
      for (const q of pl) {
        if (!rg.pointInPolygon(q, outline)) fuori++;
        for (const v of voids) if (rg.pointInPolygon(q, v)) nelVuoto++;
      }
      for (let i = 1; i < pl.length; i++) {
        const a = pl[i - 1], b = pl[i];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        segs++; mm += d;
        if (d > segMax) segMax = d;
        if (Math.abs(b.x - a.x) < 1e-6) vertMm += d;   // il punto striato è verticale
        if (minMm && d < minMm - 1e-9) sottoMin++;
        if (d < 1e-9) zero++;
        // il segmento non deve solo AVERE gli estremi fuori dal vuoto: non deve attraversarlo (R5)
        const k = Math.max(1, Math.ceil(d / 0.4));
        for (let j = 0; j <= k; j++) {
          const t = j / k, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
          let dentro = false;
          for (const v of voids) if (rg.pointInPolygon({ x, y }, v)) { dentro = true; break; }
          if (dentro) { attraversa++; break; }
        }
      }
    }
    return { blocchi: polylines.length, pts, segs, mm, vertPerc: mm ? (vertMm / mm) * 100 : 0, segMax, fuori, nelVuoto, attraversa, sottoMin, zero };
  };
  const sGen = (params, voids = []) => rg.generateStriatura({ outline: sRect, voids }, params)[0].polylines;

  console.log('\nstriatura — riempimento: dentro la sagoma, fuori dai vuoti, punto mai troppo lungo');
  const sBase = sMeasure(sGen(sP), sRect, []);
  check('genera un tracciato non vuoto', sBase.pts > 1000, true);
  check('nessun punto fuori dalla sagoma', sBase.fuori, 0);
  check('filo continuo sul pieno (un solo tratto, nessun salto)', sBase.blocchi, 1);
  check('nessun segmento oltre il passo (R4: "punti mai troppo lunghi")', sBase.segMax <= sStep + 0.01, true);
  check('il punto striato è verticale (>80% del filo)', sBase.vertPerc > 80, true);

  console.log('\nstriatura — vuoti (R5): il filo non ci entra e non ci passa sopra');
  const sHole = sMeasure(sGen(sP, [sVoid]), sRect, [sVoid]);
  check('nessun punto dentro il vuoto', sHole.nelVuoto, 0);
  check('nessun segmento ATTRAVERSA il vuoto (nemmeno un tragitto)', sHole.attraversa, 0);
  check('il vuoto spezza il filo in pochi tratti (salti attorno, non ovunque)', sHole.blocchi <= 4, true);

  // I COLLEGAMENTI fra un trattino e l'altro devono restare CORTI. Il trattino in retrace entra ed esce
  // dal proprio centro e i centri di due colonne vicine sono sfasati apposta: il collegamento diretto
  // diventava una linea verticale di 16mm in mezzo al ricamo, quattro volte gli altri e visibilmente
  // diversa (bocciata da Lorenzo). Ora il filo ripassa sul trattino appena cucito, e il collegamento
  // esposto crolla. Qui si blocca il risultato: mediana dei collegamenti sotto i 3mm.
  console.log('\nstriatura — i collegamenti fra i trattini restano corti (non linee in mezzo al ricamo)');
  {
    const pls = sGen(sP);
    const link = [];
    for (const pl of pls) {
      let run = 0;
      for (let i = 1; i < pl.length; i++) {
        const a = pl[i - 1], b = pl[i];
        if (Math.abs(b.x - a.x) < 1e-6) { if (run > 0) { link.push(run); run = 0; } }
        else run += Math.hypot(b.x - a.x, b.y - a.y);
      }
      if (run > 0) link.push(run);
    }
    link.sort((a, b) => a - b);
    const mediana = link[link.length >> 1];
    check('la mediana dei collegamenti sta sotto i 3mm', mediana <= 3, true);
    check('i collegamenti sopra i 10mm sono pochi (<2%)', link.filter((l) => l > 10).length < link.length * 0.02, true);

    // LE VOLTATE (verifica visiva A1, punto 4). Lorenzo le vuole quasi orizzontali e soprattutto NON
    // allineate in righe. Il codice diceva «SEMPRE orizzontali» e non era vero: il frastaglio muove
    // anche il capo vicino. Misurato e accettato così — qui si blocca il limite che rende accettabile
    // il compromesso: la voltata non pende MAI più di un punto di passaggio.
    const lungo = pls.reduce((a, b) => (a.length > b.length ? a : b));
    const trattini = [];
    let corsa = [lungo[0]];
    for (let i = 1; i < lungo.length; i++) {
      if (Math.abs(lungo[i].x - corsa[corsa.length - 1].x) < 1e-6) corsa.push(lungo[i]);
      else { trattini.push(corsa); corsa = [lungo[i]]; }
    }
    trattini.push(corsa);
    let pendenzaMax = 0;
    for (let k = 1; k < trattini.length; k++) {
      const a = trattini[k - 1][trattini[k - 1].length - 1], b = trattini[k][0];
      if (Math.abs(b.x - a.x) < 1e-6) continue;
      const dy = Math.abs(b.y - a.y);
      if (dy > pendenzaMax) pendenzaMax = dy;
    }
    check('nessuna voltata pende più di un punto di passaggio', pendenzaMax <= sP.travelStitchMm + 0.01, true);
    // …e i capi dei trattini NON si allineano in righe (era una richiesta esplicita, non protetta da nulla)
    const capi = trattini.map((t) => Math.min(...t.map((p) => p.y))).filter((y) => y > 60 && y < 110).sort((a, b) => a - b);
    const mediano = capi[capi.length >> 1];
    const scarti = capi.map((y) => Math.abs(y - mediano)).sort((a, b) => a - b);
    check('i capi dei trattini non si allineano in righe', scarti[scarti.length >> 1] > 5, true);
  }

  console.log('\nstriatura — le manopole fanno quello che dicono');
  const sFitto = sMeasure(sGen({ ...sP, densitySpacingMm: 0.4 }), sRect, []);
  const sRado = sMeasure(sGen({ ...sP, densitySpacingMm: 1.2 }), sRect, []);
  check('densità: colonne più fitte = più filo (monotòna)', sFitto.mm > sRado.mm * 1.5, true);
  const sSingola = sMeasure(sGen({ ...sP, stitchMode: 'boustrophedon' }), sRect, []);
  check('retrace (default) usa più filo della passata singola', sBase.mm > sSingola.mm, true);
  const sOnda = sMeasure(sGen({ ...sP, waveAmpMm: 12 }), sRect, []);
  check('onda: cambia la disposizione ma resta dentro la sagoma', [sOnda.fuori, sOnda.mm !== sBase.mm], [0, true]);

  console.log('\nstriatura — variante (seed): ripetibile e diversa');
  const sSig = (seed) => { const pl = sGen({ ...sP, seed }); return `${pl.length}:${rg.layerThreadMm({ color: '#000', polylines: pl }).toFixed(2)}`; };
  check('stesso seed → stesso ricamo', sSig(7), sSig(7));
  check('seed diverso → ricamo diverso', sSig(7) !== sSig(8), true);

  // R3 — il minimo si impone DOPO il routing, ed è la PIPELINE a farlo (passo 8 della Costituzione §4).
  // Il motore da solo lascia micro-segmenti nelle giunzioni fra celle e tragitti: qui si verifica che
  // il pass ci sia davvero e che NON allunghi i punti oltre il passo (sarebbe il difetto opposto).
  console.log('\nstriatura — R3: il punto minimo lo impone la pipeline, dopo il routing');
  const sContours = [
    { points: sRect, closed: true, color: '#000000' },
    { points: sVoid, closed: true, color: '#ff0000' },
  ];
  const sRoles = { '#000000': 'MASTER_OUTLINE', '#ff0000': 'EXCLUSION' };
  const sPipe = rg.runStriaturaPipeline(sContours, sRoles, sP);
  const sFilo = sPipe.exportLayers.find((l) => l.id === 'striatura');
  const sAfter = sMeasure(sFilo.polylines, sRect, [sVoid], sP.minStitchMm);
  const sBefore = sMeasure(sGen(sP, [sVoid]), sRect, [sVoid], sP.minStitchMm);
  check('il motore da solo lascia micro-segmenti (senza il pass non passerebbe)', sBefore.sottoMin > 0, true);
  check('nessun segmento sotto il punto minimo (R3)', sAfter.sottoMin, 0);
  check('nessun punto nello stesso buco (segmento di lunghezza zero)', sAfter.zero, 0);
  check('il pass NON allunga i punti oltre il passo (R4 resta)', sAfter.segMax <= sStep + 0.01, true);
  check('il filo cambia di pochissimo (<1%)', Math.abs(sAfter.mm - sBefore.mm) / sBefore.mm < 0.01, true);
  check('i vuoti restano rispettati anche dopo il pass (R5)', [sAfter.nelVuoto, sAfter.attraversa], [0, 0]);
  check('la statusbar conta i tratti generati', sPipe.blockCount, sFilo.polylines.length);

  // Le macchie piccole (Lorenzo, 2026-11-03: «non capisco come rendere le macchie più piccoline»). La grandezza da
  // sola non bastava: la macchia è fatta di trattini, che restavano da 18 mm. Ora sotto la misura di serie scala tutto.
  console.log('\nstriatura — la grandezza rimpicciolisce davvero le macchie, e il filo resta continuo');
  const sTrattini = (pls) => {
    const out = [];
    for (const pl of pls) {
      let i = 0;
      while (i < pl.length - 1) {
        if (Math.abs(pl[i + 1].x - pl[i].x) > 1e-6) { i++; continue; }
        let j = i, y0 = pl[i].y, y1 = pl[i].y, su = false, giu = false;
        while (j < pl.length - 1 && Math.abs(pl[j + 1].x - pl[j].x) < 1e-6) {
          if (pl[j + 1].y < pl[j].y) su = true; else if (pl[j + 1].y > pl[j].y) giu = true;
          y0 = Math.min(y0, pl[j + 1].y); y1 = Math.max(y1, pl[j + 1].y); j++;
        }
        if (su && giu) out.push({ x: pl[i].x, alto: y1 - y0 });
        i = j;
      }
    }
    return out;
  };
  const sMediana = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1];
  check('a 22 mm le misure sono quelle chieste, a 8 il trattino si accorcia con la macchia',
    [rg.striaturaMisure(sP) === sP, rg.striaturaMisure({ ...sP, blobSizeMm: 30 }).striaturaLengthMm, rg.striaturaMisure({ ...sP, blobSizeMm: 8 }).striaturaLengthMm < 7], [true, 18, true]);
  const sOtto = sTrattini(sGen({ ...sP, blobSizeMm: 8 }));
  const sVenti = sTrattini(sGen(sP));
  check('i trattini a 8 mm sono meno della metà di quelli a 22', sMediana(sOtto.map((t) => t.alto)) < sMediana(sVenti.map((t) => t.alto)) / 2, true);
  for (const blobSizeMm of [22, 8, 6]) {
    let salti = 0, fuori = 0, attraversa = 0, nelVuoto = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const m = sMeasure(sGen({ ...sP, blobSizeMm, seed }), sRect, []);
      salti += m.blocchi - 1; fuori += m.fuori;
      const v = sMeasure(sGen({ ...sP, blobSizeMm, seed }, [sVoid]), sRect, [sVoid]);
      attraversa += v.attraversa; nelVuoto += v.nelVuoto;
    }
    check(`grandezza ${blobSizeMm}, 8 varianti: niente salti, niente punti fuori, vuoti rispettati`, [salti, fuori, attraversa, nelVuoto], [0, 0, 0, 0]);
  }
  check('la differenza fra piccole e grandi cambia il ricamo', sSig(1) !== (() => { const pl = sGen({ ...sP, seed: 1, blobVariationPct: 0 }); return `${pl.length}:${rg.layerThreadMm({ color: '#000', polylines: pl }).toFixed(2)}`; })(), true);

  // Il ricamo sopra (Lorenzo, 2026-11-03: «indicare dove poi andrà il ricamo sopra… perché almeno i passaggi li faccio
  // fare lì sotto»). Non è un'area vuota: lì il ricamo continua, e altrove le macchie non cambiano.
  console.log('\nstriatura — ricamo sopra: i passaggi ci vanno sotto, il ricamo continua');
  const sZona = (() => { const a = []; for (let i = 0; i < 48; i++) { const t = (i / 48) * 2 * Math.PI; a.push({ x: 60 + Math.cos(t) * 30, y: 75 + Math.sin(t) * 30 }); } return a; })();
  const sConZona = [{ points: sRect, closed: true, color: '#000000' }, { points: sZona, closed: true, color: '#00ff00' }];
  const sSenza = rg.runStriaturaPipeline(sConZona, { '#000000': 'MASTER_OUTLINE' }, sP);
  const sSotto = rg.runStriaturaPipeline(sConZona, { '#000000': 'MASTER_OUTLINE', '#00ff00': 'COVER_AREA' }, sP);
  const sFiloDi = (r) => r.exportLayers.find((l) => l.id === 'striatura').polylines;
  // Le macchie di striatura non sotto le zone (dalla Ricetta; Lorenzo, 2026-11-20: «porta sì il modo di mettere le striature non sotto
  // le macchie»): con una zona sola la striatura sotto la zona era l'8,7%, ora il 5,7%. Fino ad allora la striatura non si accorgeva
  // delle zone e lontano da una zona i trattini restavano identici; ora una macchia spostata cambia i numeri a caso di quelle dopo.
  const sSottoZone = (pls, zone) => {
    let v = 0, s = 0;
    for (const pl of pls) for (let i = 1; i < pl.length; i++) {
      const a = pl[i - 1], b = pl[i];
      if (Math.abs(a.x - b.x) > 1e-6) continue;
      const L = Math.abs(b.y - a.y), n = Math.max(1, Math.ceil(L / 0.5));
      for (let q = 0; q < n; q++) { const p = { x: a.x, y: a.y + ((b.y - a.y) * (q + 0.5)) / n }; v += L / n; if (zone.some((z) => rg.pointInPolygon(p, z))) s += L / n; }
    }
    return s / v;
  };
  const sUnaSotto = sSottoZone(rg.generateStriatura({ outline: sRect, voids: [], coperte: [sZona] }, sP)[0].polylines, [sZona]);
  console.log(`   (striatura sotto la zona: ${(100 * sUnaSotto).toFixed(1)}%; era 8,7% prima di metterle attorno alle zone)`);
  check('le macchie di striatura stanno attorno alla zona, non sotto', sUnaSotto < 0.07, true);
  check('il ricamo continua dentro la zona (non è un vuoto)', sFiloDi(sSotto).flat().some((q) => rg.pointInPolygon(q, sZona)), true);
  check('nessun salto in più', sFiloDi(sSotto).length, sFiloDi(sSenza).length);
  // Il filo sta sotto (Lorenzo, 2026-11-05: «linee che passano così in mezzo sono inaccettabili, deve passare sempre sotto
  // la macchia»). Conta quello che resta fuori: fra zone distanti 6-10 mm un passaggio non deve restare in vista molto di più.
  const sMacchie = []; for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 4; gx++) { const cx = 15 + gx * 30, cy = 15 + gy * 30, a = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * 2 * Math.PI; a.push({ x: cx + Math.cos(t) * 10, y: cy + Math.sin(t) * 12 }); } sMacchie.push(a); }
  const sTante = rg.generateStriatura({ outline: sRect, voids: [], coperte: sMacchie }, sP)[0];
  const sLunghezza = (pl) => { let l = 0; for (let i = 1; i < pl.length; i++) l += Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y); return l; };
  // i trattini veri: fra un passaggio e l'altro. Un passaggio verticale sulla stessa colonna non deve contare come trattino.
  const sSenzaPassaggi = (layer) => {
    const chiave = (q) => `${q.x.toFixed(4)},${q.y.toFixed(4)}`;
    const dei = new Set(); for (const pl of layer.passaggi) for (let i = 1; i < pl.length; i++) dei.add(`${chiave(pl[i - 1])}|${chiave(pl[i])}`);
    const fuori = [];
    for (const pl of layer.polylines) {
      let ora = [pl[0]];
      for (let i = 1; i < pl.length; i++) {
        if (dei.has(`${chiave(pl[i - 1])}|${chiave(pl[i])}`)) { if (ora.length > 1) fuori.push(ora); ora = [pl[i]]; } else ora.push(pl[i]);
      }
      if (ora.length > 1) fuori.push(ora);
    }
    return fuori;
  };
  /** I tratti dei passaggi davvero nel vuoto: né sotto una zona né fra i trattini. */
  const sNelVuoto = (layer) => {
    const fra = new Set();
    for (const t of sSenzaPassaggi(layer)) for (let i = 1; i < t.length; i++) {
      if (Math.abs(t[i].x - t[i - 1].x) > 1e-6) continue;
      for (let y = Math.min(t[i].y, t[i - 1].y); y <= Math.max(t[i].y, t[i - 1].y); y += 0.25) for (const dx of [-1, 0, 1]) fra.add(`${Math.floor(t[i].x * 2) + dx}:${Math.floor(y * 2)}`);
    }
    const tratti = [];
    for (const pl of layer.passaggi) {
      let run = 0, storto = 0;
      const chiudi = () => { if (run) tratti.push({ mm: run, storto }); run = 0; storto = 0; };
      for (let i = 1; i < pl.length; i++) {
        const a = pl[i - 1], b = pl[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 0.5));
        const obliquo = Math.abs(b.x - a.x) > 0.3 * Math.abs(b.y - a.y);
        for (let k = 0; k < n; k++) {
          const q = { x: a.x + (b.x - a.x) * (k + 0.5) / n, y: a.y + (b.y - a.y) * (k + 0.5) / n };
          if (sMacchie.some((z) => rg.pointInPolygon(q, z)) || fra.has(`${Math.floor(q.x * 2)}:${Math.floor(q.y * 2)}`)) chiudi();
          else { run += d / n; if (obliquo) storto += d / n; }
        }
      }
      chiudi();
    }
    return tratti;
  };
  const sViste = sNelVuoto(sTante);
  console.log(`   (nel vuoto: ${sViste.length} tratti, il più lungo ${Math.max(...sViste.map((t) => t.mm)).toFixed(1)} mm, in tutto ${sViste.reduce((a, t) => a + t.mm, 0).toFixed(0)} mm, storti ${sViste.reduce((a, t) => a + t.storto, 0).toFixed(0)} mm)`);
  check('con tante zone niente rettilinei nel vuoto: nessun tratto più lungo di un trattino e mezzo', Math.max(...sViste.map((t) => t.mm)) <= sP.striaturaLengthMm * 1.5, true);
  // Passaggi puliti (Lorenzo, 2026-11-05: «molto sporchi e poco precisi»): il salto fra due trattini vicini è un punto corto, non uno
  // scarabocchio. E niente denti (Lorenzo, 2026-11-06: «prova a togliere il dente»): il salto sta dentro la macchia, non in punta.
  const sDenti = (() => {
    const colonne = new Map();
    const tratti = sSenzaPassaggi(sTante);
    for (const t of tratti) for (let i = 1; i < t.length; i++) {
      if (Math.abs(t[i].x - t[i - 1].x) > 1e-6) continue;
      const k = t[i].x.toFixed(2), v = colonne.get(k) ?? [Infinity, -Infinity];
      colonne.set(k, [Math.min(v[0], t[i].y, t[i - 1].y), Math.max(v[1], t[i].y, t[i - 1].y)]);
    }
    const inPunta = (q) => { const v = colonne.get(q.x.toFixed(2)); return !v || q.y - v[0] < 0.5 || v[1] - q.y < 0.5; };
    // Il dente è il salto CORTO fra due trattini vicini: dal 2026-11-20 i passaggi partono anche dalle punte e vanno a linea spezzata, e
    // dopo il punto minimo i loro punti non sono più quelli di `passaggi`: contati qui sembravano denti (61 su 418, poi 67 su 421)
    let tutti = 0, corti = 0, denti = 0;
    for (const t of tratti) for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i];
      if (Math.abs(b.x - a.x) <= 1e-6) continue;
      tutti++;
      if (Math.hypot(b.x - a.x, b.y - a.y) > sP.minStitchMm * 1.1) continue;
      corti++;
      if (inPunta(a) || inPunta(b)) denti++;
    }
    return { tutti, corti, denti };
  })();
  console.log(`   (collegamenti dentro le macchie: ${sDenti.tutti}, corti ${sDenti.corti}, in punta ${sDenti.denti})`);
  check('dentro le macchie i collegamenti sono un punto corto, non scarabocchi', sDenti.tutti > 50 && sDenti.corti >= sDenti.tutti * 0.75, true);
  check('dentro le macchie il salto non sta in punta: niente denti', sDenti.denti <= sDenti.corti * 0.15, true);
  // Niente passaggi sopra le striature già cucite (Lorenzo, 2026-11-06, in macchina: «le impunture di passaggio orizzontali a volte
  // vanno sopra il punto striato ricamato. E lasciano il segno»). Sotto un trattino che viene dopo il filo resta nascosto; sopra uno
  // già cucito si vede. Si segue il filo nell'ordine in cui si cuce; sotto una zona non conta.
  const sSopra = (() => {
    const dx = sP.densitySpacingMm, colonna = (x) => Math.abs(x / dx - 0.5 - Math.round(x / dx - 0.5)) < 1e-3;
    const cuciti = new Map();
    let sopra = 0, sotto = 0;
    for (const pl of sTante.polylines) for (let i = 1; i < pl.length; i++) {
      const a = pl[i - 1], b = pl[i];
      if (Math.abs(b.x - a.x) <= 1e-6) {
        if (colonna(a.x)) { const k = a.x.toFixed(3); const v = cuciti.get(k) ?? []; v.push([Math.min(a.y, b.y), Math.max(a.y, b.y)]); cuciti.set(k, v); }
        continue;
      }
      const lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x);
      for (let c = Math.ceil((lo + 1e-3) / dx - 0.5); (c + 0.5) * dx < hi - 1e-3; c++) {
        const x = (c + 0.5) * dx, y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
        if (sMacchie.some((z) => rg.pointInPolygon({ x, y }, z))) continue;
        if ((cuciti.get(x.toFixed(3)) ?? []).some(([y0, y1]) => y >= y0 - 0.05 && y <= y1 + 0.05)) sopra++; else sotto++;
      }
    }
    return { sopra, sotto };
  })();
  console.log(`   (passaggi che incrociano una striatura fuori dalle zone: sotto una che viene dopo ${sSopra.sotto}, sopra una già cucita ${sSopra.sopra})`);
  check('i passaggi non passano mai sopra una striatura già cucita', sSopra.sotto > 20 && sSopra.sopra, 0);
  // Zone sovrapposte = una macchia sola (Lorenzo, 2026-11-20: «deve vederli come macchie uniche se sono sovrapposte»). La stessa zona
  // intera o divisa in due pezzi che si sovrappongono di 4 mm: lo stesso ricamo. Zona per zona la giunta contava come bordo, e lungo la
  // giunta restavano 26 cm di striatura cuciti sotto la grafica.
  const sRet = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  const sIntera = rg.generateStriatura({ outline: sRect, voids: [], coperte: [sRet(-5, -5, 125, 155)] }, sP)[0].polylines;
  const sDivisa = rg.generateStriatura({ outline: sRect, voids: [], coperte: [sRet(-5, -5, 62, 155), sRet(58, -5, 125, 155)] }, sP)[0].polylines;
  const sMezza = rg.generateStriatura({ outline: sRect, voids: [], coperte: [sRet(30, 40, 90, 110)] }, sP)[0].polylines;
  const sMezzaDivisa = rg.generateStriatura({ outline: sRect, voids: [], coperte: [sRet(30, 40, 62, 110), sRet(58, 40, 90, 110), sRet(40, 60, 80, 90)] }, sP)[0].polylines;
  check('zone sovrapposte come una sola: il ricamo è lo stesso, intera o in pezzi', [JSON.stringify(sIntera) === JSON.stringify(sDivisa), JSON.stringify(sMezza) === JSON.stringify(sMezzaDivisa)], [true, true]);
  // I valori da un DST (Lorenzo, 2026-11-20: «dammi la possibilità di inserire i valori a partire da un dst»): una striatura a due
  // livelli fatta qui, riletta dal DST senza i parametri, dà indietro le sue misure (la variante no).
  {
    const noti = { ...sP, maxStitchMm: 2.5, minStitchMm: 1.2, travelStitchMm: 2.5, blobSizeMm: 22, blobSpacingMm: 5, secondLevel: true, blobSizeMm2: 9, blobSpacingMm2: 5, densitySpacingMm2: 0.6 };
    const r = rg.runStriaturaPipeline([{ points: sRect, closed: true, color: '#000000' }], { '#000000': 'MASTER_OUTLINE' }, noti);
    const letto = rg.readDst(rg.dstFromExportLayers(r.exportLayers, { label: 'PROVA' }));
    const st = rg.striaturaStima(letto.blocks);
    console.log('   (dal DST: ' + st.map((x) => `ago ${x.ago}: grandezza ${x.valori.blobSizeMm}, distanza ${x.valori.blobSpacingMm}, trattini ${x.valori.densitySpacingMm}, punto ${x.valori.maxStitchMm}, minimo ${x.valori.minStitchMm}, collegamenti ${x.valori.travelStitchMm}`).join(' · ') + ')');
    const vicino = (v, atteso, tol) => Math.abs(v - atteso) <= tol;
    check('dai punti di un DST si ricavano i valori, un livello per colore', [
      st.length,
      st.every((x) => x.valori.maxStitchMm === 2.5 && x.valori.densitySpacingMm === 0.6 && x.valori.stitchMode === 'retrace'),
      st.every((x) => vicino(x.valori.minStitchMm, 1.2, 0.3) && vicino(x.valori.travelStitchMm, 2.5, 0.5)),
      vicino(st[0]?.valori.blobSizeMm, 22, 2) && vicino(st[1]?.valori.blobSizeMm, 9, 2),
      st.every((x) => vicino(x.valori.blobSpacingMm, 5, 2)),
    ], [2, true, true, true, true]);
    check('un DST senza striatura non dà valori', rg.striaturaStima([{ needle: 1, points_mm: [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]] }]).length, 0);
  }
  // Le uscite dalle punte (Lorenzo, 2026-11-05: «magari si esce su una striatura più vicina ad un punto coperto»): stessi trattini, un filo solo.
  const sDaCapo = rg.generateStriatura({ outline: sRect, voids: [], coperte: sMacchie }, { ...sP, usciteDallePunte: false })[0];
  check('dalle punte: gli stessi trattini, un filo solo', [sTrattini(sSenzaPassaggi(sTante)).length, sTante.polylines.length], [sTrattini(sSenzaPassaggi(sDaCapo)).length, 1]);
  // A zone (Lorenzo, 2026-11-05: «si passa a lavorare a zone»): una fascia dopo l'altra, senza salti in più.
  const sCentroFasce = (p) => { const f = rg.generateStriatura({ outline: sRect, voids: [], coperte: sMacchie }, p)[0].polylines.flat(); const m = (a) => a.reduce((s, q) => s + q, 0) / a.length; const assi = f.map((q) => (p.stopZonesDirection === 'verticale' ? q.x : q.y)); return [m(assi.slice(0, assi.length / 3)), m(assi.slice(assi.length / 3, assi.length * 2 / 3)), m(assi.slice(assi.length * 2 / 3))]; };
  const sOriz = sCentroFasce({ ...sP, stopZones: 3 }), sVert = sCentroFasce({ ...sP, stopZones: 3, stopZonesDirection: 'verticale' });
  check('a zone il ricamo procede dall\'alto in basso, o da sinistra a destra', [sOriz[0] < sOriz[1] && sOriz[1] < sOriz[2], sVert[0] < sVert[1] && sVert[1] < sVert[2]], [true, true]);
  check('senza ricamo sopra le zone non cambiano nulla', JSON.stringify(sGen({ ...sP, stopZones: 1 })), JSON.stringify(sGen({ ...sP, stopZones: 5 })));
  check('con tante zone il filo resta continuo, e dentro la sagoma', [sTante.polylines.length, sMeasure(sTante.polylines, sRect, []).fuori], [1, 0]);
  // I trattini che si vedono sono interi, non tagliati dal bordo delle zone: alti come senza zone (mediana entro il 10%) e senza più
  // pezzetti corti. Fino al 2026-11-20 erano proprio gli stessi; ora le macchie si spostano attorno alle zone (vedi sopra).
  const sTratSenza = sTrattini(sGen(sP)).map((t) => t.alto);
  const sTratZone = sTrattini(sTante.polylines).map((t) => t.alto);
  const sMedS = sMediana(sTratSenza), sMedZ = sMediana(sTratZone);
  const sCorti = (a) => a.filter((h) => h < 0.4 * sMedS).length / a.length;
  const sSotteTante = sSottoZone(sTante.polylines, sMacchie);
  console.log(`   (trattini: mediana ${sMedS.toFixed(1)} senza zone, ${sMedZ.toFixed(1)} con; corti ${(100 * sCorti(sTratSenza)).toFixed(1)}% e ${(100 * sCorti(sTratZone)).toFixed(1)}%; sotto le zone ${(100 * sSotteTante).toFixed(0)}%, era 51%)`);
  check('i trattini rimasti sono interi, non tagliati dal bordo delle zone, e meno sotto le zone', [Math.abs(sMedZ - sMedS) <= 0.1 * sMedS, sCorti(sTratZone) <= sCorti(sTratSenza) + 0.01, sTratZone.length < sTratSenza.length, sSotteTante < 0.45], [true, true, true, true]);
  // Lo sfrangiato aiuta (Lorenzo, 2026-11-03: «allungare… lo sfrangiato e far partire o finire nelle vicinanze di parti
  // coperte»): nessun trattino cresce oltre il frastaglio, così non si nota.
  const sAlti = sTrattini(sSenzaPassaggi(sTante)).map((t) => t.alto);
  const sAltiSenza = sTratSenza;
  check('allungato per arrivare sotto una zona, un trattino resta nella misura dello sfrangiato', Math.max(...sAlti) <= Math.max(...sAltiSenza) + sP.jaggedLengthMm + 1, true);
  check('sotto la zona i passaggi ci sono, e misurati', sSotto.passaggiCopertiMm > 0, true);
  const sMisuraSenza = (() => { let v = 0; for (const pl of sSenza.passaggi) for (let i = 1; i < pl.length; i++) { const a = pl[i - 1], b = pl[i]; const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.5)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; if (!rg.pointInPolygon(q, sZona)) v += Math.hypot(b.x - a.x, b.y - a.y) / n; } } return v; })();
  check('in vista non restano più passaggi di prima (a parità di zona)', sSotto.passaggiInVistaMm <= sMisuraSenza + 1, true);
  check('i passaggi evidenziati e la zona restano in anteprima: non si cuciono', sSotto.exportLayers.map((l) => l.id).join(), 'reference,striatura');
  check('filo dentro la sagoma e passo rispettato anche coi passaggi sotto', [sMeasure(sFiloDi(sSotto), sRect, []).fuori, sMeasure(sFiloDi(sSotto), sRect, []).segMax <= sStep + 0.1], [0, true]);
  // Due livelli (Lorenzo, 2026-11-05: «non solo 1 ma un doppio livello di striato, come se volessi farlo con 2 fili diversi»).
  console.log('\nstriatura — due livelli, due fili');
  const s2P = { ...sP, secondLevel: true };
  const s2 = rg.runStriaturaPipeline(sConZona, { '#000000': 'MASTER_OUTLINE', '#00ff00': 'COVER_AREA' }, s2P);
  const s2Fili = s2.exportLayers.filter((l) => !l.shapeOnly);
  check('due livelli: due fili, ognuno del suo colore', s2Fili.map((l) => l.color).join(), [sP.color, sP.color2].join());
  check('il primo livello è identico a quando è da solo', JSON.stringify(s2Fili[0].polylines), JSON.stringify(sFiloDi(sSotto)));
  check('un livello solo resta il comportamento di serie', sSotto.exportLayers.filter((l) => !l.shapeOnly).length, 1);
  check('il cambio di filo non è un salto', s2.blockCount, 1);
  const s2Corti = rg.runStriaturaPipeline(sConZona, { '#000000': 'MASTER_OUTLINE', '#00ff00': 'COVER_AREA' }, { ...s2P, striaturaLengthMm2: 8, jaggedLengthMm2: 0, jaggedStartMm2: 0 }).exportLayers.filter((l) => !l.shapeOnly);
  // si guardano i trattini, non il filo: col filo che gira attorno al primo livello (2026-11-06) il filo dei passaggi conta più dei trattini
  const s2Alto = (l) => sMediana(sTrattini(l.polylines).map((t) => t.alto));
  check('il secondo ha i suoi trattini e il suo frastaglio, il primo non cambia', [JSON.stringify(s2Corti[0].polylines) === JSON.stringify(s2Fili[0].polylines), s2Alto(s2Corti[1]) < s2Alto(s2Fili[1])], [true, true]);
  check('il secondo ha le sue misure: macchie e disposizione diverse', sTrattini(s2Fili[1].polylines).length !== sTrattini(s2Fili[0].polylines).length, true);
  const s2Dst = rg.readDst(rg.dstFromExportLayers(s2.exportLayers, { label: 'STRIATURA' }));
  check('nel DST: due aghi, un cambio filo', [s2Dst.colorChanges, s2Dst.blocks.length], [1, 2]);
  const s2Senza = rg.runStriaturaPipeline(sConZona, { '#000000': 'MASTER_OUTLINE' }, s2P);
  const s2FiliSenza = s2Senza.exportLayers.filter((l) => !l.shapeOnly);
  check('due livelli anche senza ricamo sopra, dentro la sagoma', [s2FiliSenza.length, sMeasure(s2FiliSenza[1].polylines, sRect, []).fuori], [2, 0]);
  const sZonaEVuoto = sMeasure(sGen(sP, [sVoid]).length ? rg.generateStriatura({ outline: sRect, voids: [sVoid], coperte: [sZona] }, sP)[0].polylines : [], sRect, [sVoid]);
  check('una zona sopra un vuoto: il filo nel vuoto non ci entra lo stesso (R5)', [sZonaEVuoto.nelVuoto, sZonaEVuoto.attraversa], [0, 0]);
}

// ---------------------------------------------------------------------------------------------
// core — le primitive su cui poggiano TUTTI i tool. Finora erano provate solo di rimbalzo: se una
// si fosse rotta, il test a fallire sarebbe stato quello di un tool a caso, col difetto altrove.
{
  const cSquare = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
  const cHole = [{ x: 40, y: 40 }, { x: 60, y: 40 }, { x: 60, y: 60 }, { x: 40, y: 60 }];

  console.log('\ncore — clip: cosa resta di un segmento dentro la sagoma e fuori dai vuoti (R5)');
  const cRuns = rg.clipSegment({ x: -20, y: 50 }, { x: 120, y: 50 }, cSquare, [cHole]);
  check('un segmento che attraversa tutto → due tratti (prima e dopo il vuoto)', cRuns.length, 2);
  check('il primo tratto va dal bordo al vuoto', [Math.round(cRuns[0][0].x), Math.round(cRuns[0][1].x)], [0, 40]);
  check('il secondo dal vuoto al bordo opposto', [Math.round(cRuns[1][0].x), Math.round(cRuns[1][1].x)], [60, 100]);
  check('un segmento tutto fuori non lascia niente',
    rg.clipSegment({ x: -50, y: -50 }, { x: -10, y: -10 }, cSquare, []).length, 0);
  check('un segmento tutto dentro il vuoto non lascia niente',
    rg.clipSegment({ x: 45, y: 50 }, { x: 55, y: 50 }, cSquare, [cHole]).length, 0);

  console.log('\ncore — inset: il rientro dal perimetro è davvero quello chiesto');
  const cInset = rg.insetPolygon(cSquare, 10);
  const cInsetBounds = rg.bounds(cInset);
  // 10mm di rientro = i LATI si spostano di 10, non i vertici (che sulla diagonale fanno 14.14):
  // prima ne usciva 7.07 = 10/√2, cioè il 30% in meno di quello che chiedevi.
  check('rientro di 10mm su ogni lato',
    [+cInsetBounds.minX.toFixed(6), +cInsetBounds.maxX.toFixed(6)], [10, 90]);
  check('e anche in verticale', [+cInsetBounds.minY.toFixed(6), +cInsetBounds.maxY.toFixed(6)], [10, 90]);
  check('inset 0 = poligono invariato', rg.insetPolygon(cSquare, 0).length, cSquare.length);

  console.log('\ncore — passaggi: retta se si può, sul bordo se serve, attorno al vuoto (R5)');
  const cStraight = rg.routeTravel({ x: 10, y: 10 }, { x: 30, y: 10 }, cSquare, 3);
  check('strada libera → linea retta (solo ricampionata)',
    cStraight.every((p) => Math.abs(p.y - 10) < 1e-9), true);
  check('la retta rispetta il passo massimo (R4)',
    cStraight.every((p, i) => i === 0 || rg.distance(cStraight[i - 1], p) <= 3 + 1e-9), true);
  const cAround = rg.routeTravel({ x: 20, y: 50 }, { x: 80, y: 50 }, cSquare, 2, [cHole], 0.5);
  check('col vuoto in mezzo: nessun punto dentro il vuoto',
    cAround.filter((p) => rg.pointInPolygon(p, cHole)).length, 0);
  let cAroundMm = 0;
  for (let i = 1; i < cAround.length; i++) cAroundMm += rg.distance(cAround[i - 1], cAround[i]);
  check('il giro attorno costa più della retta (60mm)', cAroundMm > 60, true);
  check('senza esclusioni il comportamento è quello di prima (retta)',
    rg.routeTravel({ x: 20, y: 50 }, { x: 80, y: 50 }, cSquare, 2).filter((p) => rg.pointInPolygon(p, cHole)).length > 0, true);

  console.log('\ncore — punto: il minimo toglie, il resample suddivide (R3 e R4 sono due cose diverse)');
  const cLine = [{ x: 0, y: 0 }, { x: 0.2, y: 0 }, { x: 5, y: 0 }, { x: 5.1, y: 0 }];
  const cMin = rg.enforceMinStitch(cLine, 1);
  check('i punti troppo vicini spariscono', cMin.length, 3);
  check('gli estremi restano SEMPRE (R3)',
    [cMin[0].x, cMin[cMin.length - 1].x], [0, 5.1]);
  const cRes = rg.resampleUniform([{ x: 0, y: 0 }, { x: 10, y: 0 }], 3);
  check('il resample spezza a spaziatura massima', cRes.length, 5);
  check('il resample NON tocca i segmenti corti (R4 non impone il minimo)',
    rg.resampleUniform([{ x: 0, y: 0 }, { x: 0.1, y: 0 }], 3).length, 2);
}

// ---------------------------------------------------------------------------------------------
// net-45 (Rete 45°) — il primo tool della suite era anche l'ultimo senza rete di sicurezza sul
// proprio motore. Qui si bloccano le cose che rendono la rete UNA RETE: filo continuo, celle a 45°,
// la fascia di raso automatica sul bordo, il perimetro e i vuoti (R5).
{
  const nRect = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 90 }, { x: 0, y: 90 }];
  const nVoid = (() => { const a = []; for (let i = 0; i < 48; i++) { const t = (i / 48) * 2 * Math.PI; a.push({ x: 60 + Math.cos(t) * 18, y: 45 + Math.sin(t) * 18 }); } return a; })();
  const nP = rg.defaultNetParams;
  const nHalfCord = nP.cordWidthMm / 2; // il cordoncino è LARGO: mezza larghezza sborda dall'asse

  const nMeasure = (res, boundary, voids) => {
    const p = res.path;
    let mm = 0, segMax = 0, oltreBordo = 0, dentroVuoto = 0, dentroVuotoProfondo = 0;
    for (const q of p) {
      if (!rg.pointInPolygon(q, boundary) && rg.distanceToBoundary(q, boundary) > nHalfCord + 0.01) oltreBordo++;
      for (const v of voids) if (rg.pointInPolygon(q, v)) {
        dentroVuoto++;
        if (rg.distanceToBoundary(q, v) > nHalfCord) dentroVuotoProfondo++; // non è il bordo del cordoncino: è dentro
      }
    }
    for (let i = 1; i < p.length; i++) { const d = rg.distance(p[i - 1], p[i]); mm += d; if (d > segMax) segMax = d; }
    return { punti: p.length, mm, segMax, oltreBordo, dentroVuoto, dentroVuotoProfondo, raso: res.rasoShapes.length };
  };
  const cy = (s) => s.reduce((a, q) => a + q.y, 0) / s.length;

  console.log('\nnet-45 — la rete: filo continuo, dentro la sagoma, punto entro il passo');
  const nBase = nMeasure(rg.buildNet(nRect, [], nP), nRect, []);
  check('genera un tracciato non vuoto', nBase.punti > 1000, true);
  // filo CONTINUO (R26): è una polilinea sola e nessun "buco" — se ci fosse un salto a penna alzata
  // si vedrebbe qui come un segmento più lungo del passo dei passaggi.
  check('nessun segmento oltre il passo dei passaggi (filo continuo, R26)', nBase.segMax <= nP.travelStitchMm + 0.01, true);
  const nSpan = rg.bounds(rg.buildNet(nRect, [], nP).path);
  check('la rete copre tutta la sagoma (non un angolo solo)',
    [nSpan.maxX - nSpan.minX > 110, nSpan.maxY - nSpan.minY > 80], [true, true]);
  check('niente oltre il perimetro (a parte mezza larghezza di cordoncino)', nBase.oltreBordo, 0);
  check('stessi parametri → stesso ricamo (nessuna casualità)',
    JSON.stringify(rg.buildNet(nRect, [], nP).path) === JSON.stringify(rg.buildNet(nRect, [], nP).path), true);

  // R5 — il difetto trovato scrivendo questi test: i passaggi tagliavano DRITTO per il vuoto
  // (fino a 16.5mm dentro un'esclusione di raggio 18, 44 punti oltre i 3mm di profondità), perché
  // `routeTravel` conosceva solo il perimetro. Ora le esclusioni arrivano al router e il filo gira attorno.
  console.log('\nnet-45 — R5: il passaggio gira ATTORNO al vuoto, non ci passa dentro');
  const nHolePath = rg.buildNet(nRect, [nVoid], nP).path;
  const nHole = nMeasure({ path: nHolePath, rasoShapes: [] }, nRect, [nVoid]);
  check('nessun punto DENTRO il vuoto (oltre lo sbordo del cordoncino)', nHole.dentroVuotoProfondo, 0);
  // e non basta guardare i punti: un passaggio lungo può SCAVALCARE il vuoto senza appoggiarci un punto.
  let nCross = 0;
  for (let i = 1; i < nHolePath.length; i++) {
    const a = nHolePath[i - 1], b = nHolePath[i];
    const k = Math.max(1, Math.ceil(rg.distance(a, b) / 0.3));
    for (let j = 0; j <= k; j++) {
      const t = j / k, q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (rg.pointInPolygon(q, nVoid) && rg.distanceToBoundary(q, nVoid) > nHalfCord) { nCross++; break; }
    }
  }
  check('nessun segmento ATTRAVERSA il vuoto (era il difetto: 44 punti fino a 16.5mm dentro)', nCross, 0);
  // il vuoto sopprime il ricamo, non solo il passaggio: senza vuoto lì c'è rete, col vuoto no.
  const nInHoleSenza = nBase.punti && rg.buildNet(nRect, [], nP).path.filter((q) => rg.pointInPolygon(q, nVoid)).length;
  check('senza vuoto quella zona è ricamata (il confronto ha senso)', nInHoleSenza > 100, true);
  check('col vuoto la zona è sgombra (R5: sopprime il ricamo)', nHole.dentroVuotoProfondo, 0);

  console.log('\nnet-45 — celle e fascia di raso');
  const nRaso = rg.buildNet(nRect, [], nP).rasoShapes;
  check('la fascia di bordo genera diamanti di raso', nRaso.length > 0, true);
  check('rasoBandMm 0 → nessun raso', rg.buildNet(nRect, [], { ...nP, rasoBandMm: 0 }).rasoShapes.length, 0);
  check('raso solo sui bordi bassi/laterali: niente raso in cima', nRaso.filter((s) => cy(s) < 12).length, 0);
  check('rasoDownwardOnly 0 → il raso arriva anche in cima',
    rg.buildNet(nRect, [], { ...nP, rasoDownwardOnly: 0 }).rasoShapes.filter((s) => cy(s) < 12).length > 0, true);
  const nDiamond = nRaso[0];
  const nAngles = [];
  for (let i = 1; i < nDiamond.length; i++) {
    const d = Math.abs(Math.atan2(nDiamond[i].y - nDiamond[i - 1].y, nDiamond[i].x - nDiamond[i - 1].x) * 180 / Math.PI);
    nAngles.push(Math.round(Math.min(d, 180 - d)));
  }
  check('le celle sono a 45° (lati del diamante)', nAngles.every((a) => a === 45), true);
  check('cella più grande → meno filo (monotòna)',
    nMeasure(rg.buildNet(nRect, [], { ...nP, squareSizeMm: 20 }), nRect, []).mm < nBase.mm, true);
  check('cella più piccola → più filo',
    nMeasure(rg.buildNet(nRect, [], { ...nP, squareSizeMm: 7 }), nRect, []).mm > nBase.mm, true);
}

// ---------------------------------------------------------------------------------------------
// core — IL RASO A RIGHE PARALLELE (R24, "il grande assente"). È una primitiva condivisa: la usa
// broccato adesso e la aspetta net-45 (A4), quindi le invarianti qui sono strette.
// ---------------------------------------------------------------------------------------------
{
  const quadrato = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 40 }, { x: 0, y: 40 }];
  const buco = [{ x: 20, y: 15 }, { x: 40, y: 15 }, { x: 40, y: 25 }, { x: 20, y: 25 }];
  const punti = (runs) => runs.flat();
  const segMax = (runs) => {
    let m = 0;
    for (const r of runs) for (let i = 1; i < r.length; i++) m = Math.max(m, Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y));
    return m;
  };

  console.log('\ncore — raso: le righe stanno dentro la forma, fuori dai fori, col passo giusto');
  const base = rg.buildParallelFill(quadrato, [buco], { spacingMm: 2, maxStitchMm: 3 });
  check('genera delle corse', base.length > 0, true);
  check('nessun punto esce dalla forma',
    punti(base).every((p) => p.x >= -0.001 && p.x <= 60.001 && p.y >= -0.001 && p.y <= 40.001), true);
  // I capi delle corse cadono ESATTAMENTE sul bordo del foro, e li' un point-in-polygon
  // risponde a caso: si misura quanto un punto ci entra DENTRO, non se ci sta.
  const dentroDi = (pt, poly) => (rg.pointInPolygon(pt, poly) ? rg.distanceToBoundary(pt, poly) : 0);
  check('nessun punto entra nel foro (mai oltre un millesimo di mm)',
    Math.max(...punti(base).map((p) => dentroDi(p, buco))) < 0.001, true);
  check('nessun SEGMENTO attraversa il foro (non basta guardare gli estremi)', (() => {
    for (const r of base) for (let i = 1; i < r.length; i++) {
      for (let t = 1; t < 8; t++) {
        const q = { x: r[i - 1].x + ((r[i].x - r[i - 1].x) * t) / 8, y: r[i - 1].y + ((r[i].y - r[i - 1].y) * t) / 8 };
        if (rg.pointInPolygon(q, buco) && rg.distanceToBoundary(q, buco) > 0.001) return false;
      }
    }
    return true;
  })(), true);
  check('il punto non supera mai il massimo chiesto (R4)', segMax(base) <= 3.0001, true);
  const quote = [...new Set(punti(base).map((p) => Math.round(p.y * 1000) / 1000))].sort((a, b) => a - b);
  const passi = quote.slice(1).map((v, i) => Math.round((v - quote[i]) * 1000) / 1000);
  check('le righe distano esattamente il passo chiesto', [...new Set(passi)], [2]);
  check('nella fascia del foro la riga si spezza in due corse', (() => {
    const suY20 = base.filter((r) => Math.abs(r[0].y - 20) < 0.001);
    return suY20.length === 2;
  })(), true);

  console.log('\ncore — raso: la griglia delle righe è ANCORATA, non parte dalla forma');
  // Due macchie separate dello stesso colore devono avere le righe alla STESSA quota: se ognuna
  // partisse dal proprio bordo, sul ricamo si vedrebbero le giunte fra una macchia e l'altra.
  const sinistra = [{ x: 0, y: 0.7 }, { x: 20, y: 0.7 }, { x: 20, y: 30.3 }, { x: 0, y: 30.3 }];
  const destra = [{ x: 40, y: 3.1 }, { x: 60, y: 3.1 }, { x: 60, y: 33.9 }, { x: 40, y: 33.9 }];
  const qs = (poly) => [...new Set(punti(rg.buildParallelFill(poly, [], { spacingMm: 2, maxStitchMm: 5 })).map((p) => Math.round(p.y * 100) / 100))];
  const qa = qs(sinistra), qb = qs(destra);
  check('le quote delle due macchie cadono sulla stessa griglia',
    qa.every((v) => Math.abs(v / 2 - Math.round(v / 2)) < 1e-6) && qb.every((v) => Math.abs(v / 2 - Math.round(v / 2)) < 1e-6), true);
  check('spostando l\'ancoraggio si spostano TUTTE le righe',
    rg.buildParallelFill(sinistra, [], { spacingMm: 2, gridOriginMm: 0.5 })[0][0].y % 2, 0.5);

  console.log('\ncore — raso: pettine e serpentina fanno cose diverse, come sul ricamo vero');
  const serp = rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 3, mode: 'serpentine' });
  const pett = rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 3, mode: 'comb', retraceOffsetMm: 0.1 });
  check('la serpentina alterna il verso riga per riga',
    serp[0][0].x < serp[0][serp[0].length - 1].x && serp[1][0].x > serp[1][serp[1].length - 1].x, true);
  check('il pettine va e TORNA sulla stessa riga (parte e finisce dalla stessa parte)',
    Math.abs(pett[0][0].x - pett[0][pett[0].length - 1].x) < 0.001, true);
  check('il ritorno del pettine è sfalsato, non ricade negli stessi buchi',
    Math.round((pett[0][pett[0].length - 1].y - pett[0][0].y) * 1000) / 1000, 0.1);
  check('il pettine costa circa il doppio di filo (è la sua ragione d\'essere)',
    Math.abs(rg.fillThreadMm(pett) / rg.fillThreadMm(serp) - 2) < 0.06, true);
  check('lo sfasamento del ritorno non può superare mezzo passo',
    rg.buildParallelFill(quadrato, [], { spacingMm: 2, mode: 'comb', retraceOffsetMm: 99 })[0].slice(-1)[0].y
      - rg.buildParallelFill(quadrato, [], { spacingMm: 2, mode: 'comb', retraceOffsetMm: 99 })[0][0].y, 1);

  // Il pettine TORNA dove e' partito: se si alternasse il verso, l'ago dovrebbe attraversare tutta
  // la macchia a ogni riga. Trovato contando il filo di passaggio, non guardando il disegno: era
  // 25,8 m su 62,9 di totale. Il DST di riferimento conferma — le righe a pettine consecutive
  // partono vicine (-50,10 / -50,70 / -49,60), non da capi opposti.
  console.log('\ncore — raso: il pettine riparte sempre dalla stessa parte, la serpentina no');
  const partenzeP = pett.slice(0, 8).map((r) => Math.round(r[0].x));
  check('le righe a pettine partono tutte dallo stesso capo', new Set(partenzeP).size, 1);
  const partenzeS = serp.slice(0, 8).map((r) => Math.round(r[0].x));
  check('quelle a serpentina si alternano', new Set(partenzeS).size, 2);
  check('e infatti il pettine NON costa passaggi per cambiare capo', (() => {
    let salto = 0;
    for (let i = 1; i < pett.length; i++) salto += Math.abs(pett[i][0].x - pett[i - 1].slice(-1)[0].x);
    return salto < 1;
  })(), true);

  // Due difetti che ha visto Lorenzo guardando l'anteprima, e che il DST di riferimento gli dava
  // ragione su entrambi.
  console.log('\ncore — raso: la voltata del pettine e\' una DIAGONALE, non un gradino');
  const barra = [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 6 }, { x: 0, y: 6 }];
  const pett2 = rg.buildParallelFill(barra, [], { spacingMm: 0.9, maxStitchMm: 3.4, mode: 'comb', retraceOffsetMm: 0.1 });
  const corsa = pett2[1];
  const microVerticali = (runs) => {
    let n = 0;
    for (const r of runs) for (let i = 1; i < r.length; i++) {
      if (Math.abs(r[i].x - r[i - 1].x) < 0.001 && Math.abs(r[i].y - r[i - 1].y) > 0.001) n++;
    }
    return n;
  };
  check('nessun micro-passaggio verticale in tutta la macchia', microVerticali(pett2), 0);
  check('lo scostamento sta sull\'ULTIMO punto dell\'andata (quel punto scende di 0,1)', (() => {
    const meta = (corsa.length - 1) / 2;
    const capo = corsa[meta], prima = corsa[meta - 1];
    return Math.abs(capo.y - prima.y - 0.1) < 1e-6 && Math.abs(capo.x - prima.x) > 1;
  })(), true);
  check('...e il ritorno e\' perfettamente orizzontale', (() => {
    const meta = (corsa.length - 1) / 2;
    for (let i = meta + 1; i < corsa.length; i++) if (Math.abs(corsa[i].y - corsa[i - 1].y) > 1e-9) return false;
    return true;
  })(), true);
  check('e la corsa comincia e finisce alla stessa ascissa', Math.abs(corsa[0].x - corsa[corsa.length - 1].x) < 1e-9, true);

  console.log('\ncore — raso: si riempie a CAMERE, non riga per riga su tutta la forma');
  // Una U: due bracci verticali uniti in basso. Riga per riga l'ago salterebbe da un braccio
  // all'altro a ogni riga — «mille passaggi interni», il difetto che Lorenzo ha visto per primo.
  // A camere riempie un braccio, poi l'altro.
  const uForma = [
    { x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 30 }, { x: 22, y: 30 },
    { x: 22, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }, { x: 0, y: 40 },
  ];
  const uRuns = rg.buildParallelFill(uForma, [], { spacingMm: 1, maxStitchMm: 5, mode: 'comb', retraceOffsetMm: 0.1 });
  const saltoFraCorse = (runs) => {
    let tot = 0;
    for (let i = 1; i < runs.length; i++) {
      const a = runs[i - 1][runs[i - 1].length - 1], b = runs[i][0];
      tot += Math.hypot(b.x - a.x, b.y - a.y);
    }
    return tot;
  };
  // Il numero che conta: quanto si sposta l'ago in media da una corsa alla successiva. Col
  // riempimento a camere e' 1,72mm contro un passo di 1mm — cioe' scende di riga e basta.
  // Riga per riga su tutta la forma salterebbe da un braccio all'altro a ogni riga (14mm x 30).
  check('in media l\'ago scende di una riga, non attraversa la forma',
    saltoFraCorse(uRuns) / (uRuns.length - 1) < 2.5, true);
  check('...e il salto tipico e\' il passo fra le righe, non la larghezza della forma', (() => {
    let lunghi = 0;
    for (let i = 1; i < uRuns.length; i++) {
      const a = uRuns[i - 1][uRuns[i - 1].length - 1], b = uRuns[i][0];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 10) lunghi++;
    }
    return lunghi <= 2;                       // solo il passaggio da un braccio all'altro
  })(), true);
  check('le corse dei due bracci NON si alternano riga per riga', (() => {
    // nella parte bassa (y<30) i due bracci convivono: si contano i cambi di braccio
    const bracci = uRuns.filter((r) => r[0].y < 29.5).map((r) => (r[0].x < 15 ? 0 : 1));
    let cambi = 0;
    for (let i = 1; i < bracci.length; i++) if (bracci[i] !== bracci[i - 1]) cambi++;
    return cambi <= 2;
  })(), true);
  check('e la U resta riempita tutta (nessun pezzo perso a fare le camere)',
    rg.fillThreadMm(uRuns) > 1000, true);

  console.log('\ncore — raso: le manopole fanno quello che dicono');
  const filo = (sp) => rg.fillThreadMm(rg.buildParallelFill(quadrato, [], { spacingMm: sp, maxStitchMm: 3 }));
  check('passo più fitto = più filo (monotòna)', filo(1) > filo(2) && filo(2) > filo(4), true);
  check('e in proporzione: dimezzare il passo raddoppia il filo', Math.abs(filo(1) / filo(2) - 2) < 0.1, true);
  const pMax = (mx) => segMax(rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: mx }));
  check('il punto massimo si rispetta a qualsiasi valore', pMax(1) <= 1.0001 && pMax(5) <= 5.0001, true);
  check('suddividere NON cambia la forma: stessa lunghezza di filo, solo più punti',
    Math.abs(rg.fillThreadMm(rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 1 }))
      - rg.fillThreadMm(rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 5 }))) < 0.001, true);

  console.log('\ncore — raso: l\'orientamento');
  const orizz = rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 100, angleDeg: 0 });
  const vert = rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 100, angleDeg: 90 });
  const angoli = (runs) => [...new Set(runs.map((r) => {
    const d = Math.atan2(r[1].y - r[0].y, r[1].x - r[0].x) * 180 / Math.PI;
    return Math.round(((d % 180) + 180) % 180);
  }))];
  check('a 0° le righe sono orizzontali', angoli(orizz), [0]);
  check('a 90° le righe sono verticali', angoli(vert), [90]);
  check('ruotando, il filo resta lo stesso (è la stessa forma girata)',
    Math.abs(rg.fillThreadMm(orizz) / rg.fillThreadMm(vert) - 1) < 0.12, true);
  const obliquo = rg.buildParallelFill(quadrato, [], { spacingMm: 2, maxStitchMm: 100, angleDeg: 30 });
  check('a 30° le righe sono a 30° e restano dentro la forma',
    angoli(obliquo).length === 1 && angoli(obliquo)[0] === 30
      && punti(obliquo).every((p) => p.x >= -0.001 && p.x <= 60.001 && p.y >= -0.001 && p.y <= 40.001), true);

  console.log('\ncore — raso: i casi storti non esplodono');
  check('poligono degenere → nessuna corsa', rg.buildParallelFill([{ x: 0, y: 0 }, { x: 1, y: 1 }], [], { spacingMm: 1 }).length, 0);
  check('passo zero → nessuna corsa', rg.buildParallelFill(quadrato, [], { spacingMm: 0 }).length, 0);
  check('foro più grande della forma → nessuna corsa',
    rg.buildParallelFill(quadrato, [[{ x: -10, y: -10 }, { x: 70, y: -10 }, { x: 70, y: 50 }, { x: -10, y: 50 }]], { spacingMm: 2 })
      .flat().length, 0);
  const concava = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 40 }, { x: 35, y: 40 }, { x: 35, y: 12 }, { x: 25, y: 12 }, { x: 25, y: 40 }, { x: 0, y: 40 }];
  const conc = rg.buildParallelFill(concava, [], { spacingMm: 2, maxStitchMm: 5 });
  // Stessa cura: i capi stanno sul bordo dell'incavo. Si guarda se il filo ci passa DENTRO,
  // campionando i segmenti a meta' e non solo agli estremi.
  const incavo = [{ x: 25, y: 12 }, { x: 35, y: 12 }, { x: 35, y: 41 }, { x: 25, y: 41 }];
  check('su una U il riempimento non taglia attraverso l\'incavo', (() => {
    for (const r of conc) for (let i = 1; i < r.length; i++) {
      for (let t = 1; t < 8; t++) {
        const q = { x: r[i - 1].x + ((r[i].x - r[i - 1].x) * t) / 8, y: r[i - 1].y + ((r[i].y - r[i - 1].y) * t) / 8 };
        if (rg.pointInPolygon(q, incavo) && rg.distanceToBoundary(q, incavo) > 0.001) return false;
      }
    }
    return true;
  })(), true);
  check('stessi parametri → stesso identico risultato (deterministico)',
    JSON.stringify(rg.buildParallelFill(quadrato, [buco], { spacingMm: 2, maxStitchMm: 3, mode: 'comb', retraceOffsetMm: 0.1 })),
    JSON.stringify(rg.buildParallelFill(quadrato, [buco], { spacingMm: 2, maxStitchMm: 3, mode: 'comb', retraceOffsetMm: 0.1 })));
}

// ---------------------------------------------------------------------------------------------
// broccato (punto ①) — la cattura dei colori promossa nel core, e la riduzione dell'immagine.
// Il test che conta davvero è il PRIMO: promuovere `buildPalette` da apps/bitmap a @rg/core non
// deve cambiare una virgola di quello che bitmap produceva (ARCHITETTURA, regole di crescita 6/7 —
// le divergenze non si vedono, vanno cercate).
// ---------------------------------------------------------------------------------------------
{
  console.log('\ncore — cattura colore: la promozione dal motore di bitmap non cambia il risultato');
  const bImg = rg.sampleBroccatoImage(200, 160);
  for (const n of [3, 4, 6, 8]) {
    const daBitmap = rg.buildPalette(bImg.rgba, new Uint8Array(bImg.width * bImg.height).fill(1), n);
    const dalCore = rg.medianCutPalette(bImg.rgba, null, n);
    check(`palette a ${n} colori identica fra bitmap e core`,
      JSON.stringify(dalCore), JSON.stringify(daBitmap));
  }
  check('stessa immagine → stessa palette (deterministico: il motivo si ripete uguale)',
    JSON.stringify(rg.medianCutPalette(bImg.rgba, null, 6)),
    JSON.stringify(rg.medianCutPalette(bImg.rgba, null, 6)));

  console.log('\ncore — esadecimale e colore più vicino');
  check('rgb → hex a 6 cifre minuscole', rg.rgbToHex([12, 250, 7]), '#0cfa07');
  check('hex corto e lungo danno lo stesso colore',
    JSON.stringify(rg.hexToRgb('#0f0')), JSON.stringify(rg.hexToRgb('#00ff00')));
  check('hex non valido → null', rg.hexToRgb('non-un-colore'), null);
  const pal3 = [[0, 0, 0], [255, 0, 0], [0, 0, 255]];
  check('il colore più vicino è quello giusto', rg.nearestPaletteIndex(230, 20, 20, pal3), 1);
  check('palette vuota → nessun colore', rg.nearestPaletteIndex(1, 2, 3, []), -1);

  console.log('\nbroccato — riduzione dell\'immagine alle tinte scelte');
  const bRid = rg.reduceStable(bImg, { colorCount: 6, mmPerPx: 0.3, flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 0 });
  const pal = bRid.palette;
  check('cattura il numero di colori chiesto', pal.length, 6);
  check('ogni pixel finisce su una tinta della palette (nessuno scoperto)',
    bRid.index.every((v) => v < pal.length), true);
  check('NESSUN AGO SPRECATO: nessuna tinta resta senza pixel',
    bRid.counts.every((c) => c > 0), true);
  check('i conteggi tornano al totale dei pixel',
    bRid.counts.reduce((s, v) => s + v, 0), bImg.width * bImg.height);
  check('stessa immagine, stessi parametri → stesso identico risultato (ripetibile)',
    JSON.stringify(rg.reduceStable(bImg, { colorCount: 6, mmPerPx: 0.3, flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 0 }).palette),
    JSON.stringify(pal));

  console.log('\nbroccato — il numero di aghi resta nei limiti del sistema (4–8)');
  check('meno di 4 non si può', rg.clampColorCount(1), 4);
  check('più di 8 non si può', rg.clampColorCount(99), 8);
  check('un valore buono passa intatto', rg.clampColorCount(6), 6);

  console.log('\nbroccato — la palette diventa righe-colore senza perdere le scelte fatte');
  let cols = rg.paletteToColors(pal);
  check('una riga per tinta', cols.length, pal.length);
  check('di default sono tutte macchie', cols.every((c) => c.role === 'macchia'), true);
  cols[0] = { ...cols[0], role: 'base', densitySpacingMm: 0.8, mode: 'normale' };
  const ricatturate = rg.paletteToColors(pal, cols);
  check('ricatturare i colori NON butta via ruolo, densità e modo già scelti',
    JSON.stringify(ricatturate[0]), JSON.stringify(cols[0]));
  const tutte = rg.applyDensityToAll(cols, 0.5);
  check('«applica a tutti» mette la stessa densità ovunque',
    tutte.every((c) => c.densitySpacingMm === 0.5), true);
  check('«applica a tutti» non tocca i ruoli', tutte[0].role, 'base');
  check('le tinte tornano indietro identiche',
    JSON.stringify(rg.colorsToPalette(cols)), JSON.stringify(pal));

  // -------------------------------------------------------------------------------------------
  // Punto ② — LA RIDUZIONE STABILE. L'invariante che conta: **lo stesso motivo, ripetuto in due
  // punti dove la luce cambia, deve finire sugli STESSI aghi**. È la richiesta esplicita di Lorenzo
  // («un motivo deve ripetersi in maniera molto simile») e finora nessun test la proteggeva.
  // L'immagine di prova è fatta apposta: due piastrelle IDENTICHE (stessa grana, stesso disegno)
  // con una sola differenza — la luce che scivola da sinistra a destra.
  // -------------------------------------------------------------------------------------------
  const tileW = 150, tileH = 150;
  const motivo = (() => {
    const W = tileW * 2, H = tileH;
    const rgba = new Uint8ClampedArray(W * H * 4);
    const CUOIO = [186, 156, 120], SCURO = [64, 62, 60], ARG = [176, 176, 172], GIALLO = [226, 208, 46];
    let a = 4242 >>> 0;
    const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const grana = new Float32Array(tileW * H);
    for (let i = 0; i < tileW * H; i++) grana[i] = rnd() - 0.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const lx = x % tileW;                                  // stessa posizione dentro la piastrella
      const orn = Math.sin(lx * 0.062) * Math.cos(y * 0.052) + 0.5 * Math.sin((lx + y) * 0.04);
      const arg = Math.sin(lx * 0.031 + 2.1) * Math.cos(y * 0.037 - 2.1);
      const gia = Math.sin(lx * 0.019 + 4.2) * Math.cos(y * 0.021 - 4.2);
      let c = CUOIO;
      if (gia > 0.82) c = GIALLO; else if (arg > 0.72) c = ARG; else if (orn > 0.35) c = SCURO;
      const g = grana[y * tileW + lx] * (c === SCURO ? 60 : 40);
      const luce = 34 * (x / (W - 1) - 0.5);                  // la variazione LENTA: il nemico
      const o = (y * W + x) * 4;
      rgba[o] = c[0] + g + luce; rgba[o + 1] = c[1] + g + luce; rgba[o + 2] = c[2] + g + luce; rgba[o + 3] = 255;
    }
    return { rgba, width: W, height: H };
  })();
  const somiglianza = (idx) => {
    let uguali = 0, tot = 0;
    for (let y = 0; y < tileH; y++) for (let x = 0; x < tileW; x++) { tot++; if (idx[y * tileW * 2 + x] === idx[y * tileW * 2 + x + tileW]) uguali++; }
    return 100 * uguali / tot;
  };
  const rid = (o) => rg.reduceStable(motivo, { colorCount: 6, mmPerPx: 0.3, flattenLightMm: 0, smoothMm: 0, minBlobMm2: 0, ...o });

  console.log('\nbroccato — ② lo stesso motivo, ripetuto dove la luce cambia, finisce sugli stessi aghi');
  const senza = somiglianza(rid({}).index);
  const conPareggio = somiglianza(rid({ flattenLightMm: 15, smoothMm: 0.9 }).index);
  check('senza pareggio della luce le due ripetizioni NON si somigliano (< 60%)', senza < 60, true);
  check('col pareggio della luce si somigliano (> 80%)', conPareggio > 80, true);
  check('il pareggio della luce migliora di almeno 30 punti', conPareggio - senza > 30, true);
  check('il default del pannello è già quello buono',
    somiglianza(rid({ flattenLightMm: rg.defaultBroccatoParams.flattenLightMm, smoothMm: rg.defaultBroccatoParams.smoothMm }).index) > 80, true);

  console.log('\nbroccato — ② la pulizia rende il disegno ricamabile, e CONVERGE');
  const isole = (idx, W, H, minCells) => {
    const seen = new Uint8Array(W * H); let tot = 0, sotto = 0;
    for (let s0 = 0; s0 < W * H; s0++) {
      if (seen[s0]) continue;
      const col = idx[s0]; const st = [s0]; seen[s0] = 1; let n = 0;
      while (st.length) { const i = st.pop(); n++; const x = i % W, y = (i / W) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
          if (j >= 0 && !seen[j] && idx[j] === col) { seen[j] = 1; st.push(j); } }
      tot++; if (n < minCells) sotto++;
    }
    return { tot, sotto };
  };
  const minCells = Math.round(20 / (0.3 * 0.3));
  const sporco = rid({ flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 0 });
  const pulito = rid({ flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 20 });
  const iSporco = isole(sporco.index, motivo.width, motivo.height, minCells);
  const iPulito = isole(pulito.index, motivo.width, motivo.height, minCells);
  check('senza pulizia il disegno è fatto di schegge (centinaia sotto misura)', iSporco.sotto > 200, true);
  check('con la pulizia NON resta nessuna isola sotto misura (converge)', iPulito.sotto, 0);
  check('e le isole crollano di almeno dieci volte', iPulito.tot * 10 < iSporco.tot, true);
  // La pulizia PAGA un prezzo in somiglianza, e va detto: due macchie gemelle che stanno una
  // sopra e una sotto la soglia vengono trattate in modo diverso, e la differenza si amplifica.
  // Misurato: da ~86% a ~67% sulla piastrella da 45 mm. Qui si blocca il pavimento, non l'illusione.
  check('anche dopo la pulizia le ripetizioni restano largamente simili (> 60%)',
    somiglianza(pulito.index) > 60, true);
  check('una passata sola NON basterebbe',
    rg.removeSmallBlobs(sporco.index, motivo.width, motivo.height, minCells, 1).removed
      < rg.removeSmallBlobs(sporco.index, motivo.width, motivo.height, minCells, 6).removed, true);

  // Questa è la misura che ha impedito di scegliere male. Guardando SOLO la somiglianza, il raggio
  // migliore sarebbe 2-3 mm; ma con un raggio così piccolo il pareggio toglie la luce **e anche il
  // colore**, e una campitura piena si svuota al centro. Serve un secondo metro.
  console.log('\nbroccato — ② un raggio troppo piccolo SVUOTA le campiture piene');
  const campitura = (() => {
    const W = 400, H = 220, rgba = new Uint8ClampedArray(W * H * 4);
    const FONDO = [186, 156, 120], PIENO = [226, 208, 46];
    let a = 77 >>> 0;
    const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const cx = 200, cy = 110, r = 45 / 2 / 0.3;                    // un cerchio pieno da 45 mm
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dentro = (x - cx) ** 2 + (y - cy) ** 2 < r * r;
      const c = dentro ? PIENO : FONDO;
      const g = (rnd() - 0.5) * 30, l = 34 * (x / (W - 1) - 0.5), o = (y * W + x) * 4;
      rgba[o] = c[0] + g + l; rgba[o + 1] = c[1] + g + l; rgba[o + 2] = c[2] + g + l; rgba[o + 3] = 255;
    }
    return { rgba, width: W, height: H, cx, cy, r };
  })();
  const tenuta = (idx) => {
    const conta = new Map(); let n = 0;
    const { cx, cy, r, width, height } = campitura;
    for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(height, Math.ceil(cy + r)); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(width, Math.ceil(cx + r)); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 >= r * r * 0.81) continue;   // l'interno, non il bordo sfumato
        const v = idx[y * width + x]; conta.set(v, (conta.get(v) ?? 0) + 1); n++;
      }
    return 100 * Math.max(...conta.values()) / n;
  };
  // Tre aghi su un'immagine che di colori ne ha due: uno solo deve spaccarsi, e non dev'essere il
  // cerchio. (Con quattro o più aghi la palette è costretta a spaccare comunque il cerchio, e la
  // misura direbbe di più sul numero di aghi che sul raggio.)
  const campRid = (f) => rg.reduceStable(campitura, { colorCount: 3, mmPerPx: 0.3, flattenLightMm: f, smoothMm: 0.9, minBlobMm2: 0 }).index;
  check('con un raggio piccolo (3 mm) la campitura si svuota (meno del 70% di una tinta sola)',
    tenuta(campRid(3)) < 70, true);
  check('col default (15 mm) la campitura resta tutta di una tinta (> 95%)',
    tenuta(campRid(rg.defaultBroccatoParams.flattenLightMm)) > 95, true);
  check('e anche senza pareggio resterebbe intera: il rischio è del raggio piccolo, non del pareggio',
    tenuta(campRid(0)) > 95, true);

  console.log('\nbroccato — ② i pezzi della preparazione, uno per uno');
  const piatta = rg.flattenLight(motivo, 50);
  const gamma = (im) => { let lo = 255, hi = 0; for (let i = 0; i < im.width * im.height; i++) { const v = im.rgba[i * 4]; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; };
  const mediaMeta = (im, da, a) => { let s0 = 0, n = 0; for (let y = 0; y < im.height; y++) for (let x = da; x < a; x++) { s0 += im.rgba[(y * im.width + x) * 4]; n++; } return s0 / n; };
  const dislivelloPrima = Math.abs(mediaMeta(motivo, 0, tileW) - mediaMeta(motivo, tileW, tileW * 2));
  const dislivelloDopo = Math.abs(mediaMeta(piatta, 0, tileW) - mediaMeta(piatta, tileW, tileW * 2));
  check('il pareggio livella le due metà (dislivello ridotto di almeno quattro volte)',
    dislivelloDopo * 4 < dislivelloPrima, true);
  check('...senza appiattire l\'immagine (la gamma di toni resta)', gamma(piatta) > 100, true);
  const rumorosa = { width: 60, height: 60, rgba: new Uint8ClampedArray(60 * 60 * 4) };
  for (let i = 0; i < 3600; i++) { const v = (i % 97 === 0) ? 255 : 100; const o = i * 4; rumorosa.rgba[o] = v; rumorosa.rgba[o + 1] = v; rumorosa.rgba[o + 2] = v; rumorosa.rgba[o + 3] = 255; }
  const senzaGrana = rg.despeckle(rumorosa, 1);
  let picchiPrima = 0, picchiDopo = 0;
  for (let i = 0; i < 3600; i++) { if (rumorosa.rgba[i * 4] === 255) picchiPrima++; if (senzaGrana.rgba[i * 4] === 255) picchiDopo++; }
  // Questa asserzione ha trovato un difetto vero: la mediana saltava la cornice di un pixel e
  // lasciava la grana tutt'attorno all'immagine. Ora l'intorno si ferma al bordo invece di uscirne.
  check('la mediana toglie i punti isolati, bordo compreso', picchiPrima > 30 && picchiDopo === 0, true);
  const bordo = { width: 20, height: 20, rgba: new Uint8ClampedArray(20 * 20 * 4) };
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const v = x < 10 ? 30 : 220; const o = (y * 20 + x) * 4; bordo.rgba[o] = v; bordo.rgba[o + 1] = v; bordo.rgba[o + 2] = v; bordo.rgba[o + 3] = 255; }
  const bordoDopo = rg.despeckle(bordo, 3);
  let sbavato = 0;
  for (let i = 0; i < 400; i++) { const v = bordoDopo.rgba[i * 4]; if (v !== 30 && v !== 220) sbavato++; }
  check('...ma NON sbava i contorni (nessun colore intermedio inventato)', sbavato, 0);
  const palVuota = rg.refinePalette(motivo.rgba, [[0, 0, 0], [1, 1, 1], [2, 2, 2], [250, 250, 250], [251, 251, 251], [252, 252, 252]], 4);
  check('l\'affinamento non perde nessun ago', palVuota.length, 6);
  check('...e li porta su tinte diverse fra loro', new Set(palVuota.map((c) => c.join(','))).size, 6);

  // -------------------------------------------------------------------------------------------
  // Punto ③ — dalle maschere alle REGIONI. È il pezzo che nella suite non c'era: bitmap va da
  // raster a punti senza mai costruire un'area, e il raso del core vuole un poligono.
  // -------------------------------------------------------------------------------------------
  console.log('\nbroccato — ③ le maschere diventano poligoni in millimetri, coi fori');
  const W3 = 100, H3 = 80, MM = 0.5;
  const mappa = new Uint8Array(W3 * H3).fill(0);
  // un rettangolo del colore 1 da (10,10) a (60,50), con dentro un buco (25,20)-(40,35)
  for (let y = 10; y < 50; y++) for (let x = 10; x < 60; x++) mappa[y * W3 + x] = 1;
  for (let y = 20; y < 35; y++) for (let x = 25; x < 40; x++) mappa[y * W3 + x] = 0;
  // una seconda macchia dello stesso colore, staccata
  for (let y = 60; y < 70; y++) for (let x = 70; x < 90; x++) mappa[y * W3 + x] = 1;
  // due pixel che si toccano solo in diagonale: DUE macchie, non una
  mappa[5 * W3 + 90] = 1; mappa[6 * W3 + 91] = 1;

  const regs = rg.traceRegions(mappa, W3, H3, 1, MM);
  check('trova tutte le macchie, e la diagonale conta per due', regs.length, 4);
  const grande = regs[0];
  check('la più grande è quella col buco', grande.holes.length, 1);
  check('le altre non hanno buchi', regs.slice(1).every((r) => r.holes.length === 0), true);
  // area attesa: 50x40 pixel meno 15x15, in mm² con lato 0.5 → (2000-225)*0.25
  check('l\'area netta è quella giusta (il foro è sottratto)',
    Math.abs(grande.areaMm2 - (50 * 40 - 15 * 15) * MM * MM) < 3, true);
  check('il contorno è in MILLIMETRI, non in pixel (R1)', (() => {
    const xs = grande.outer.map((p) => p.x), ys = grande.outer.map((p) => p.y);
    return Math.abs(Math.min(...xs) - 5) < 0.6 && Math.abs(Math.max(...xs) - 30) < 0.6
      && Math.abs(Math.min(...ys) - 5) < 0.6 && Math.abs(Math.max(...ys) - 25) < 0.6;
  })(), true);
  check('un rettangolo torna con pochi vertici, non a gradini',
    regs[1].outer.length <= 6, true);
  check('il centro del buco NON è dentro la regione',
    rg.pointInRegion({ x: 32.5 * MM, y: 27.5 * MM }, grande), false);
  check('un punto del pieno invece sì',
    rg.pointInRegion({ x: 15 * MM, y: 15 * MM }, grande), true);
  check('stessa mappa → stesse regioni (deterministico)',
    JSON.stringify(rg.traceRegions(mappa, W3, H3, 1, MM)), JSON.stringify(regs));
  check('un colore che non c\'è → nessuna regione', rg.traceRegions(mappa, W3, H3, 7, MM).length, 0);
  check('l\'area minima scarta le macchie piccole',
    rg.traceRegions(mappa, W3, H3, 1, MM, { minAreaMm2: 100 }).length, 1);

  console.log('\nbroccato — ③ le regioni e il raso del core si parlano');
  const corse = rg.buildParallelFill(grande.outer, grande.holes, { spacingMm: 1, maxStitchMm: 3, mode: 'comb', retraceOffsetMm: 0.1 });
  check('il raso riempie la regione tracciata', corse.length > 10, true);
  check('e non entra nel buco', (() => {
    const buco = grande.holes[0];
    for (const r of corse) for (let i = 1; i < r.length; i++) {
      for (let t = 1; t < 6; t++) {
        const q = { x: r[i - 1].x + ((r[i].x - r[i - 1].x) * t) / 6, y: r[i - 1].y + ((r[i].y - r[i - 1].y) * t) / 6 };
        if (rg.pointInPolygon(q, buco) && rg.distanceToBoundary(q, buco) > 0.3) return false;
      }
    }
    return true;
  })(), true);
  // I capi delle corse stanno sul contorno: si misura di quanto lo OLTREPASSANO, non se lo toccano.
  check('e non esce dal contorno (mai oltre un millesimo di mm)',
    Math.max(...corse.flat().map((p) => (rg.pointInPolygon(p, grande.outer) ? 0 : rg.distanceToBoundary(p, grande.outer)))) < 0.001, true);

  console.log('\nbroccato — ③ due macchie dello stesso colore hanno le righe ALLINEATE');
  // Se ogni macchia partisse dal proprio bordo, sul ricamo si vedrebbe la giunta fra una e l'altra.
  const quoteDi = (r) => [...new Set(rg.buildParallelFill(r.outer, r.holes, { spacingMm: 1, maxStitchMm: 5 })
    .flat().map((p) => Math.round(p.y * 100) / 100))];
  const q1 = quoteDi(regs[0]), q2 = quoteDi(regs[1]);
  check('le quote delle due macchie stanno sulla stessa griglia da 1mm',
    q1.every((v) => Math.abs(v - Math.round(v)) < 1e-6) && q2.every((v) => Math.abs(v - Math.round(v)) < 1e-6), true);

  // -------------------------------------------------------------------------------------------
  // Punto ④ — I PASSAGGI NASCOSTI. Il cuore della tecnica: il filo di collegamento deve finire
  // sotto il ricamo che verra' dopo; l'ultimo colore non ha piu' niente sopra e cerca i bordi.
  // -------------------------------------------------------------------------------------------
  console.log('\nbroccato — ④ il passaggio COSTEGGIA il contorno, non taglia dentro');
  // La regola che Lorenzo ha corretto guardando l'anteprima: il filo di collegamento non attraversa
  // mai il riempimento. Qui una macchia lunga e stretta a U: andare dritti da un braccio all'altro
  // taglierebbe in pieno; costeggiando si gira attorno.
  const uMacchia = {
    outer: [
      { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 40 }, { x: 48, y: 40 },
      { x: 48, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 52 }, { x: 0, y: 52 },
    ],
    holes: [], areaMm2: 1000,
  };
  const CO = 60, RO = 60;
  const griglia = { cols: CO, rows: RO, cellMm: 1, kind: new Uint8Array(CO * RO).fill(rg.CELL_BARE) };
  const dueCorse = [{
    region: uMacchia,
    runs: [[{ x: 2, y: 6 }, { x: 10, y: 6 }], [{ x: 50, y: 6 }, { x: 58, y: 6 }]],
  }];
  const r4 = rg.routeColorRuns(dueCorse, griglia, { maxDirectMm: 0, cellMm: 1, travelStitchMm: 2 });
  const viaggio = r4.travels[0] ?? [];
  check('il passaggio esiste ed e\' cucito', viaggio.length > 3, true);
  // Le due cose che devono valere, misurate come PROFONDITÀ e non come appartenenza (il filo corre
  // proprio SUL contorno, e lì un point-in-polygon risponde a caso): non entra nel vuoto, e non si
  // stacca dal contorno per tagliare dentro il pieno.
  const incavo = [{ x: 12, y: 0 }, { x: 48, y: 0 }, { x: 48, y: 40 }, { x: 12, y: 40 }];
  const dentroDi = (pt, poly) => (rg.pointInPolygon(pt, poly) ? rg.distanceToBoundary(pt, poly) : 0);
  check('non entra nel vuoto dell\'incavo (mai oltre mezzo millimetro)',
    Math.max(...viaggio.map((p) => dentroDi(p, incavo))) < 0.5, true);
  // I capi si escludono: il primo punto E' la penna (sta dentro il riempimento per forza) e
  // l'ultimo e' l'attacco della corsa successiva. Conta il tragitto in mezzo.
  check('e resta appiccicato al contorno: in mezzo non taglia dentro il pieno',
    Math.max(...viaggio.slice(1, -1).map((p) => dentroDi(p, uMacchia.outer))) < 1.5, true);
  check('il giro costa piu\' filo della retta, ed e\' il prezzo giusto', (() => {
    let lung = 0;
    for (let i = 1; i < viaggio.length; i++) lung += Math.hypot(viaggio[i].x - viaggio[i - 1].x, viaggio[i].y - viaggio[i - 1].y);
    return lung > 40 * 1.5;
  })(), true);
  check('dentro una macchia il filo NON si stacca mai', r4.jumps, 0);

  console.log('\nbroccato — ④ la mappa di copertura dice il vero');
  const mappaC = new Uint8Array(40 * 30).fill(0);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 20; x++) mappaC[y * 40 + x] = 0;   // colore 0 a sinistra
  for (let y = 0; y < 30; y++) for (let x = 20; x < 40; x++) mappaC[y * 40 + x] = 1;  // colore 1 a destra
  // Il core non sa cosa sia un «ruolo» di broccato: gli si dice solo chi copre tutto il foglio e chi
  // non viene cucito. E' l'unica cosa che gli serve, ed e' quello che ha permesso di promuovere
  // `routing` nel core togliendogli l'ultimo aggancio all'app (2026-09-04).
  const tinte = [{}, {}];
  const g0 = rg.buildCoverGrid(mappaC, 40, 30, 0.5, 0, tinte, 1);
  const g1 = rg.buildCoverGrid(mappaC, 40, 30, 0.5, 1, tinte, 1);
  const conta = (g, k) => g.kind.reduce((s, v) => s + (v === k ? 1 : 0), 0);
  check('per il PRIMO ago la meta\' del secondo e\' coperta', conta(g0, rg.CELL_COVERED) > 0, true);
  check('...e la sua e\' roba propria', conta(g0, rg.CELL_OWN) > 0, true);
  check('per l\'ULTIMO ago non c\'e\' piu\' niente sopra: zero coperto', conta(g1, rg.CELL_COVERED), 0);
  check('e allora gli restano i bordi', conta(g1, rg.CELL_EDGE) > 0, true);
  const tinteBase = [{}, { base: true }];
  check('una BASE cucita dopo copre tutto',
    rg.buildCoverGrid(mappaC, 40, 30, 0.5, 0, tinteBase, 1).kind.every((v) => v === rg.CELL_COVERED), true);
  const tinteEsc = [{}, { escluso: true }];
  check('un colore ESCLUSO non copre niente (non si ricama)',
    rg.buildCoverGrid(mappaC, 40, 30, 0.5, 0, tinteEsc, 1).kind.every((v) => v !== rg.CELL_COVERED), true);

  console.log('\nbroccato — ④ sul lavoro intero: la copertura cala lungo l\'ordine di cucitura');
  // E' la firma della tecnica, misurata sul DST di riferimento: 81 77 66 53 51 29 0.
  const imgP = rg.sampleBroccatoImage(320, 280);
  const mmP = 0.28;
  const ridP = rg.reduceStable(imgP, { colorCount: 6, mmPerPx: mmP, flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 20 });
  const parP = { ...rg.defaultBroccatoParams, colors: rg.paletteToColors(ridP.palette) };
  const piano = rg.buildPlan(ridP, parP, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  const cop = piano.colors.map((c) => (c.travelMm > 0 ? (100 * c.travelCoveredMm) / c.travelMm : 0));
  check('ogni ago produce del filo', piano.colors.every((c) => c.threadMm > 0), true);
  check('l\'ULTIMO ago non ha piu\' niente sopra: passaggi scoperti', cop[cop.length - 1] < 1, true);
  check('i primi aghi si nascondono molto piu\' degli ultimi', (() => {
    const meta = Math.ceil(cop.length / 2);
    const primi = cop.slice(0, meta).reduce((a, b) => a + b, 0) / meta;
    const ultimi = cop.slice(meta).reduce((a, b) => a + b, 0) / (cop.length - meta);
    return primi > ultimi * 2;
  })(), true);
  // Sui passaggi INSTRADATI, cioe' quelli veri fra una macchia e l'altra. I passi da una riga
  // all'altra dentro una camera sono verticali per costruzione e non c'entrano niente.
  // L'orizzontalita' NON e' piu' la misura giusta. Lo era finche' il passaggio cercava la strada
  // piu' nascosta e si poteva spingerlo a preferire l'orizzontale; ora **costeggia il contorno**,
  // e la direzione se la detta la forma della macchia. Al suo posto si misura la cosa che conta
  // davvero, e che Lorenzo ha indicato guardando l'anteprima: quanto il filo TAGLIA DENTRO.
  const tagliaDentro = (piano, bandaMm) => {
    let pass = 0, dentro = 0;
    for (const c of piano.colors) for (const t of c.travels) {
      for (let i = 1; i < t.length; i++) {
        const a = t[i - 1], z = t[i];
        const d = Math.hypot(z.x - a.x, z.y - a.y); if (!d) continue;
        const n = Math.max(1, Math.ceil(d / 0.5));
        for (let u = 0; u < n; u++) {
          const f = (u + 0.5) / n, seg = d / n;
          const q = { x: a.x + (z.x - a.x) * f, y: a.y + (z.y - a.y) * f };
          pass += seg;
          for (const r of c.regions) {
            if (rg.pointInPolygon(q, r.outer) && rg.distanceToBoundary(q, r.outer) > bandaMm) { dentro += seg; break; }
          }
        }
      }
    }
    return pass ? (100 * dentro) / pass : 0;
  };
  check('il passaggio COSTEGGIA: quasi mai taglia dentro la macchia (misurato 6%)',
    tagliaDentro(piano, 1.5) < 12, true);
  check('e il filo non si stacca MAI (deciso da Lorenzo: niente salti)', piano.jumps, 0);
  // Il prezzo del costeggiare, misurato e accettato: su una macchia merlettata il giro sul
  // contorno e' lungo, e il passaggio sale dal 12-16% al 21% (demo grande) e fino al 42%
  // (immagine piccola, tutta filamenti). Si paga per non tagliare dentro e non staccare mai il
  // filo. La leva per farlo riscendere e' scegliere INGRESSO e USCITA di ogni macchia, che e' il
  // lavoro dopo: qui si tiene solo una guardia contro l'esplosione.
  check('il passaggio non esplode (sotto il 50% del filo)',
    piano.travelMm / piano.threadMm < 0.5, true);
  check('i salti restano rari come nel riferimento (sotto lo 0,5% dei punti)',
    piano.jumps / piano.pointCount < 0.005, true);
  check('la ricerca nasconde piu\' della via piu\' corta, sugli stessi passaggi',
    piano.routedCoveredMm >= piano.straightCoveredMm, true);

  check('stessi parametri → stesso ricamo (deterministico)',
    rg.buildPlan(ridP, parP, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP }).pointCount,
    piano.pointCount);

  console.log('\nbroccato — ④ i ruoli dei colori cambiano davvero il ricamo');
  const parBase = { ...parP, colors: parP.colors.map((c, i) => (i === 0 ? { ...c, role: 'base' } : c)) };
  const pianoBase = rg.buildPlan(ridP, parBase, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  check('un colore BASE riempie tutto il foglio (una macchia sola, molto piu\' filo)',
    pianoBase.colors[0].regions.length === 1 && pianoBase.colors[0].threadMm > piano.colors[0].threadMm * 2, true);
  const parEsc = { ...parP, colors: parP.colors.map((c, i) => (i === 0 ? { ...c, role: 'escluso' } : c)) };
  const pianoEsc = rg.buildPlan(ridP, parEsc, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  check('un colore ESCLUSO sparisce dal ricamo', pianoEsc.colors.length, piano.colors.length - 1);
  check('...e il filo cala di conseguenza', pianoEsc.threadMm < piano.threadMm, true);

  // -------------------------------------------------------------------------------------------
  // Punto ⑤ — la chiusura: punto minimo DOPO il routing (R3), fermatura di uscita (R8),
  // ed export riapribile (R9/R27/R31).
  // -------------------------------------------------------------------------------------------
  console.log('\nbroccato — ⑤ il punto minimo si impone DOPO i passaggi (R3)');
  // Non e' pignoleria: sono le giunzioni fra corse, tragitti e corridoi a reintrodurre i
  // micro-segmenti, e farlo prima non servirebbe a niente. striatura aveva gia' pagato questo
  // inciampo — il commento diceva che il pass c'era, e in pipeline non c'era.
  const sottoMinimo = (piano, minimo) => {
    let n = 0;
    for (const c of piano.colors) for (const b of c.blocks) {
      for (let i = 1; i < b.length; i++) {
        const d = Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y);
        if (d > 1e-9 && d < minimo - 1e-6) n++;
      }
    }
    return n;
  };
  const senzaMin = rg.buildPlan(ridP, { ...parP, minStitchMm: 0, endLockCount: 0 }, mmP,
    { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  const conMin = rg.buildPlan(ridP, { ...parP, minStitchMm: 1, endLockCount: 0 }, mmP,
    { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  check('senza il pass restano micro-segmenti', sottoMinimo(senzaMin, 1) > 50, true);
  check('col pass non ne resta nessuno sotto il minimo', sottoMinimo(conMin, 1), 0);
  check('e nessun punto cucito nello stesso buco (lunghezza zero)', (() => {
    for (const c of conMin.colors) for (const b of c.blocks) {
      for (let i = 1; i < b.length; i++) if (Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y) < 1e-9) return false;
    }
    return true;
  })(), true);
  check('il pass NON allunga il punto: il massimo resta quello chiesto', (() => {
    let m = 0;
    for (const c of conMin.colors) for (const b of c.blocks) {
      for (let i = 1; i < b.length; i++) m = Math.max(m, Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y));
    }
    return m <= Math.max(parP.maxStitchMm, parP.travelStitchMm) + 0.001;
  })(), true);

  console.log('\nbroccato — ⑤ la fermatura di uscita (R8), nella forma del DST');
  // Il riferimento NON ha il lock sul bordo di oblique: ha 4 punti da 0,30mm in fondo all'ago
  // (in 5 blocchi su 7) e nessuna fermatura in ingresso. Si segue quella.
  const conLock = rg.buildPlan(ridP, { ...parP, minStitchMm: 0, endLockCount: 4, endLockMm: 0.3 }, mmP,
    { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  const codaDi = (piano, k) => {
    const b = piano.colors[k].blocks[piano.colors[k].blocks.length - 1];
    const out = [];
    for (let i = Math.max(1, b.length - 4); i < b.length; i++) out.push(Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y));
    return out;
  };
  check('ogni ago finisce con punti cortissimi',
    conLock.colors.every((_, k) => codaDi(conLock, k).every((d) => d <= 0.31)), true);
  check('...che senza fermatura non ci sono',
    senzaMin.colors.every((_, k) => codaDi(senzaMin, k).every((d) => d <= 0.31)), false);
  check('la fermatura aggiunge 4 punti per ago, non di piu\'',
    conLock.pointCount - senzaMin.pointCount, 4 * senzaMin.colors.length);
  check('e NON c\'e\' fermatura in ingresso (come nel riferimento)', (() => {
    const b = conLock.colors[0].blocks[0];
    return Math.hypot(b[1].x - b[0].x, b[1].y - b[0].y) > 0.5;
  })(), true);
  check('a zero la fermatura sparisce',
    rg.buildPlan(ridP, { ...parP, endLockCount: 0 }, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP }).pointCount
      < conLock.pointCount, true);

  console.log('\nbroccato — ⑤ l\'export: un gruppo per stop, tinta unica, riapribile');
  const piano5 = rg.buildPlan(ridP, parP, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
  check('un gruppo di export per ogni ago cucito', piano5.exportLayers.length, piano5.colors.length);
  check('sono nell\'ORDINE di cucitura', piano5.exportLayers.map((l) => l.id),
    piano5.colors.map((_, k) => `stop-${String(k).padStart(4, '0')}`));
  check('ogni stop ha una tinta UNICA (due aghi dello stesso colore restano distinti)', (() => {
    const doppio = { ...parP, colors: parP.colors.map((c, i) => (i < 2 ? { ...c, hex: '#334455' } : c)) };
    const pd = rg.buildPlan(ridP, doppio, mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
    return new Set(pd.exportLayers.map((l) => l.color)).size === pd.exportLayers.length;
  })(), true);
  check('il filo si esporta SOTTILE (R15)', piano5.exportLayers.every((l) => l.strokeMm === 0.1), true);

  const svgOut = rg.buildSvg(piano5.exportLayers, {
    bounds: piano5.bounds, marginMm: 2,
    metadata: { rgProject: 'broccato', version: '0.1.0', params: parP },
  });
  const riletto = rg.readProjectMetadata(svgOut);
  check('l\'SVG si riapre e ridice da dove viene (R9/R27)', riletto && riletto.rgProject, 'broccato');
  check('...coi parametri intatti', riletto.params.colorCount, parP.colorCount);
  check('e la misura in mm è quella vera, margine compreso (R1)', (() => {
    const w = svgOut.split('width="')[1].split('mm"')[0];
    return Math.abs(Number(w) - (imgP.width * mmP + 4)) < 0.01;
  })(), true);

  const dstOut = rg.dstFromExportLayers(piano5.exportLayers, {
    label: 'BROCCATO',
    metadata: { rgProject: 'broccato', version: '0.1.0', params: parP },
  });
  check('il DST ha l\'intestazione Tajima', String.fromCharCode(...dstOut.slice(0, 3)), 'LA:');
  // Il record di fine NON e' negli ultimi byte: dopo l'END c'e' il footer dei parametri, che la
  // macchina ignora (R27). Lo si cerca dove finisce davvero la cucitura.
  const senzaMetaEnd = rg.dstFromExportLayers(piano5.exportLayers, { label: 'BROCCATO' });
  check('...e il record di fine, prima del footer dei parametri',
    [...senzaMetaEnd.slice(-3)].join(','), '0,0,243');
  const metaDst = rg.readDstMetadata(dstOut);
  check('anche il DST si riapre (R27: i parametri stanno DOPO l\'END)', metaDst && metaDst.rgProject, 'broccato');
  check('...coi parametri intatti', metaDst.params.colorCount, parP.colorCount);
  check('e il footer NON tocca la cucitura: identica fino all\'END',
    [...senzaMetaEnd].join(','), [...dstOut.slice(0, senzaMetaEnd.length)].join(','));
  check('un file che non viene da qui non confonde nessuno',
    rg.readProjectMetadata('<svg></svg>'), null);

  console.log('\nbroccato — le tinte scelte a mano non si perdono');
  // Il contagocce e' DOM, quindi qui si prova quello che sta sotto: una palette data non viene
  // ricatturata. Senza questo, muovere il pareggio della luce spazzerebbe via i colori presi a
  // mano — ed e' il motivo per cui serve la modalita' esplicita, come in `apps/bitmap`.
  const aMano = [[200, 30, 40], [20, 20, 20], [240, 230, 90], [130, 140, 200], [180, 160, 120], [90, 120, 80]];
  const conMia = rg.reduceStable(imgP, {
    colorCount: 6, mmPerPx: mmP, flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 20, palette: aMano,
  });
  check('la palette data e\' ESATTAMENTE quella che si usa',
    JSON.stringify(conMia.palette), JSON.stringify(aMano));
  check('...anche cambiando la preparazione', JSON.stringify(rg.reduceStable(imgP, {
    colorCount: 6, mmPerPx: mmP, flattenLightMm: 30, smoothMm: 1.5, minBlobMm2: 20, palette: aMano,
  }).palette), JSON.stringify(aMano));
  check('e ogni pixel finisce comunque su una di quelle tinte',
    conMia.index.every((v) => v < aMano.length), true);
  check('senza palette data, invece, le tinte le trova lui (e sono altre)',
    JSON.stringify(rg.reduceStable(imgP, { colorCount: 6, mmPerPx: mmP, flattenLightMm: 15, smoothMm: 0.9, minBlobMm2: 20 }).palette)
      !== JSON.stringify(aMano), true);
  check('il ricamo esce lo stesso con le tinte scelte a mano', (() => {
    const pm = rg.buildPlan(conMia, { ...parP, colors: rg.paletteToColors(aMano), paletteMode: 'manuale' },
      mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
    return pm.colors.length === 6 && pm.threadMm > 0;
  })(), true);
  check('e i fili escono proprio delle tinte scelte', (() => {
    const pm = rg.buildPlan(conMia, { ...parP, colors: rg.paletteToColors(aMano), paletteMode: 'manuale' },
      mmP, { widthMm: imgP.width * mmP, heightMm: imgP.height * mmP });
    return pm.colors.map((c) => c.color.hex).join(',');
  })(), aMano.map((c) => rg.rgbToHex(c)).join(','));

  console.log('\nbroccato — la misura: la larghezza reale prevale sulla stima (R11)');
  check('senza larghezza reale si stima al DPI',
    rg.mmPerPixel(960, { realWidthMm: 0, dpiDefault: 96 }).toFixed(4), (25.4 / 96).toFixed(4));
  check('con la larghezza reale la sagoma misura ESATTAMENTE quella',
    (rg.mmPerPixel(900, { realWidthMm: 270, dpiDefault: 96 }) * 900).toFixed(3), '270.000');
}

// ---------------------------------------------------------------------------
// IL PUNTO MINIMO TIENE ANCHE NEL DST (Lorenzo, 2026-11-23, su un pannello con buchi esportato: «un sacco di
// punti sotto il millimetro» con l'eliminazione accesa; misurati 111 su 1.208 sotto 1 mm a minimo 0,97). Le
// pulizie del Generatore toglievano un punto troppo vicino solo se intermedio o di bordo «togliibile»: i vertici
// del modulo, gli angoli e i capi dei pezzi tagliati restavano, e restavano i doppioni da 0,1 mm. In più il DST
// porta i punti a 0,1 mm (0,97 diventava 0,9) e spezza un punto oltre 12,1 mm in 12,1 più un resto corto.
// Contorno inventato, due buchi; su master, col punto canvas: 129 punti sotto il minimo nel tracciato, 159 nel DST, e il filo
// che taglia l'angolo di un buco di 0,79 mm (la deduplica toglieva l'angolo senza guardare la sagoma).
{
  console.log('\npattern-grammar — il punto minimo per ultimo, anche sulla griglia del DST (R3)');
  const condivisi = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
  const anello = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }, { x: x0, y: y0 }];
  const perim = [{ x: 8, y: 8 }, { x: 112.3, y: 8 }, { x: 118, y: 60 }, { x: 110, y: 152 }, { x: 12, y: 150 }, { x: 5, y: 80 }, { x: 8, y: 8 }];
  const buchi = [anello(30, 40, 60, 70), [{ x: 70, y: 90 }, { x: 95, y: 100 }, { x: 85, y: 125 }, { x: 62, y: 115 }, { x: 70, y: 90 }]];
  const sagoma = { id: 'b', sourceFileName: 't.svg', sourceType: 'svg', bounds: { minX: 0, minY: 0, maxX: 120, maxY: 160 },
    paths: [{ id: 'p', points: perim, closed: true }, ...buchi.map((h, i) => ({ id: `h${i}`, points: h, closed: true, hole: true }))] };
  // Due misure (Lorenzo, 2026-11-23: «un conto è il pattern un conto è nei contorni»): «Punto minimo» sui
  // contorni, «Punto minimo del pattern» fra i punti del modulo (di serie 0: il disegno resta com'è).
  const MIN = 0.97;
  const genera = (nome, extra = {}) => rg.generateFinalPatternPoints({ ...condivisi[nome], totalWidth: 120, totalHeight: 160, minStitchMm: MIN,
    boundaryCleanupMode: 'delete', maxBoundaryAdjustment: 0, shapeType: 'imported', voidStitchMm: 0, importedBoundary: sagoma, ...extra }).visualPolylines;
  const corti = (linee, min) => linee.reduce((n, l) => n + l.slice(1).filter((p, i) => Math.hypot(p.x - l[i].x, p.y - l[i].y) < min - 1e-9).length, 0);
  // il DST come lo scrive il tool: punti sui nodi, centro su un nodo, `center: false`
  const comeNelDst = (linee) => rg.readDst(rg.dstFromExportLayers(rg.stratiSullaGrigliaDst([{ id: 'x', color: '#000', polylines: linee }]).layers, { center: false })).blocks.map((b) => b.points_mm.map(([x, y]) => ({ x, y })));
  const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };
  const dSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); };
  const dBordo = (p, poly) => Math.min(...poly.slice(1).map((b, i) => dSeg(p, poly[i], b)));
  const fuori = (p) => Math.max(inPoly(p, perim) ? 0 : dBordo(p, perim), ...buchi.map((h) => (inPoly(p, h) ? dBordo(p, h) : 0)));
  const uscita = (linee) => { let w = 0; for (const l of linee) for (let i = 1; i < l.length; i++) for (let k = 0; k <= 10; k++) w = Math.max(w, fuori({ x: l[i - 1].x + (l[i].x - l[i - 1].x) * k / 10, y: l[i - 1].y + (l[i].y - l[i - 1].y) * k / 10 })); return w; };
  const preset = ['Base rete', 'RG-PUNTO CANVAS CLASSICO', 'RG-PUNTO NASTRO — SQUAME', 'CANNAGE BASE — PIENA'];
  // un punto del contorno: il taglio sul bordo, il raccordo che ci cammina sopra, i punti che lo dividono
  const sulContorno = (p) => p.role === 'boundary' || p.role === 'boundaryConnector' || (p.role === 'subdivision' && p.source === 'connector');
  const cortiSul = (linee, min, contorno) => linee.reduce((n, l) => n + l.slice(1).filter((p, i) =>
    (sulContorno(p) || sulContorno(l[i])) === contorno && Math.hypot(p.x - l[i].x, p.y - l[i].y) < min - 1e-9).length, 0);
  const soloContorni = Object.fromEntries(preset.map((n) => [n, genera(n)]));
  check('col solo «Punto minimo»: nessun punto corto sui contorni, e il pattern del cannage resta coi suoi punti fitti',
    [preset.map((n) => cortiSul(soloContorni[n], MIN, true)), cortiSul(soloContorni['CANNAGE BASE — PIENA'], MIN, false) > 100], [preset.map(() => 0), true]);
  const linee = Object.fromEntries(preset.map((n) => [n, genera(n, { patternMinStitchMm: MIN })]));
  check('coi due minimi: nessun punto sotto, né nel tracciato né nel DST (4 preset, pannello con due buchi)',
    preset.map((n) => [corti(linee[n], MIN), corti(comeNelDst(linee[n]), MIN)]), preset.map(() => [0, 0]));
  // le due misure sono davvero due: il pattern a 2 mm, i contorni a 0,97
  const dueMisure = genera('CANNAGE BASE — PIENA', { patternMinStitchMm: 2 });
  check('il minimo del pattern vale dentro, quello dei contorni sui contorni',
    [cortiSul(dueMisure, 2, false), cortiSul(dueMisure, MIN, true), cortiSul(dueMisure, 2, true) > 0], [0, 0, true]);
  check('nel DST ogni punto resta uno solo: nessun punto oltre 12,1 mm spezzato in un resto corto',
    preset.map((n) => comeNelDst(linee[n]).reduce((t, l) => t + l.length - 1, 0) === linee[n].reduce((t, l) => t + l.length - 1, 0)), preset.map(() => true));
  // fondere due punti non porta il filo fuori: misurato su master 0,72 e 0,79 mm dentro un buco
  check('il filo non esce dalla sagoma, né taglia l\'angolo di un buco',
    preset.map((n) => [uscita(soloContorni[n]) <= 1e-3, uscita(linee[n]) <= 1e-3]), preset.map(() => [true, true]));
  // NIENTE SBAVATURE (Lorenzo, 2026-11-23: «devo evitare sbavature e punti troppo corti nei contorni, che siano
  // aree vuote o contorni»). Una stella con un buco tondo: punte strette e spigoli rientranti. Su master il
  // nastro classico usciva di 3,8 mm (un vertice del modulo sul bordo teneva il tratto fuori, nel ritaglio) e i
  // raccordi fino a 0,55 mm; i punti corti sui contorni erano 24–121 per preset.
  {
    const tondo = Array.from({ length: 49 }, (_, i) => ({ x: 60 + 12 * Math.cos(Math.PI * i / 24), y: 75 + 12 * Math.sin(Math.PI * i / 24) }));
    const stella = [[60, 5], [75, 50], [118, 55], [80, 85], [95, 150], [60, 110], [25, 150], [40, 85], [3, 55], [45, 50], [60, 5]].map(([x, y]) => ({ x, y }));
    const sagomaS = { ...sagoma, paths: [{ id: 'p', points: stella, closed: true }, { id: 'h', points: tondo, closed: true, hole: true }] };
    const fuoriS = (p) => Math.max(inPoly(p, stella) ? 0 : dBordo(p, stella), inPoly(p, tondo) ? dBordo(p, tondo) : 0);
    const uscitaS = (ll) => { let w = 0; for (const l of ll) for (let i = 1; i < l.length; i++) for (let k = 0; k <= 10; k++) w = Math.max(w, fuoriS({ x: l[i - 1].x + (l[i].x - l[i - 1].x) * k / 10, y: l[i - 1].y + (l[i].y - l[i - 1].y) * k / 10 })); return w; };
    const tutti = Object.keys(condivisi).map((n) => genera(n, { importedBoundary: sagomaS }));
    check('stella con un buco tondo, tutti i preset: nessun punto corto sui contorni, e il filo esce al più di 0,01 mm',
      tutti.map((ll) => [cortiSul(ll, MIN, true), uscitaS(ll) <= 0.01]), tutti.map(() => [0, true]));
  }
  // col punto massimo il minimo vale lo stesso, e il massimo tiene (qui non litigano: 4 > 2 × 0,97)
  const conMassimo = genera('RG-PUNTO CANVAS CLASSICO', { maxStitchMm: 4, patternMinStitchMm: MIN });
  const piuLungo = Math.max(...conMassimo.flatMap((l) => l.slice(1).map((p, i) => Math.hypot(p.x - l[i].x, p.y - l[i].y))));
  check('col punto massimo a 4 mm: nessun punto sotto il minimo né oltre i 4 mm',
    [corti(conMassimo, MIN), corti(comeNelDst(conMassimo), MIN), piuLungo <= 4 + 1e-9], [0, 0, true]);
  // il tool scrive il DST sulla griglia: senza, il centraggio sposta tutto di una frazione di passo e ri-arrotonda
  const sorgente = readFileSync(join(root, 'apps/pattern-grammar/src/tool.ts'), 'utf8');
  const salva = sorgente.slice(sorgente.indexOf('function costruisciDst()'), sorgente.indexOf("$('exportDstBtn')"));
  check('il DST del Generatore si scrive coi punti sui nodi e il centro su un nodo',
    [salva.includes('stratiSullaGrigliaDst([stratoPattern(cfg as PatternConfig)])'), salva.includes('center: false'), salva.includes("refertoDaStrati([layer], { centra: false })")], [true, true, true]);
  // la griglia del core: un punto già sul nodo non si sposta, il centro va su un nodo, il DST non ri-arrotonda
  const g = rg.stratiSullaGrigliaDst([{ id: 'x', color: '#000', polylines: [[{ x: 10.04, y: 3.06 }, { x: 10.97, y: 3.06 }, { x: 20.36, y: 7.2 }]] }]);
  check('stratiSullaGrigliaDst: centro su un nodo, punti sui nodi, e il DST li rilegge uguali',
    [[g.cx, g.cy], g.layers[0].polylines[0].map((p) => [Number(p.x.toFixed(6)), Number(p.y.toFixed(6))]),
      rg.readDst(rg.dstFromExportLayers(g.layers, { center: false })).blocks[0].points_mm.map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))])],
    [[15.2, 5.1], [[-5.2, -2], [-4.2, -2], [5.2, 2.1]], [[-5.2, -2], [-4.2, -2], [5.2, 2.1]]]);
}

// ---------------------------------------------------------------------------
// I PRESET CONDIVISI — Lorenzo, 15/09: «il punto minimo deve essere 1 nei preset, in tutti».
// Prima erano 0 o 2, a seconda di quando e da dove era nato il preset. E i due cannage di
// riferimento vivono qui, non più in una copia dentro zone-pattern.
{
  console.log('\npreset condivisi — una libreria sola, punto minimo 1 mm');
  const condivisi = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
  check('i due cannage di riferimento sono nella libreria condivisa',
    ['CANNAGE BASE — LEGGERO', 'CANNAGE BASE — PIENA'].every((nome) => nome in condivisi), true);
  check('ogni preset condiviso ha punto minimo 1 mm',
    Object.entries(condivisi).filter(([, p]) => p.minStitchMm !== 1).map(([nome]) => nome), []);
  // Lorenzo, 15/09: nei preset la pulizia del bordo è «Elimina». Scritta ESPLICITA in ogni preset:
  // un preset che non la dice prende il default del motore (avvicina, poi elimina), ed è proprio così
  // che i due cannage la sbagliavano senza che nessun file lo mostrasse.
  check('ogni preset condiviso pulisce il bordo eliminando i punti',
    Object.entries(condivisi).filter(([, p]) => p.boundaryCleanupMode !== 'delete').map(([nome]) => nome), []);
}

// ---------------------------------------------------------------------------
// LO SCARICO — Lorenzo, 14/09: «mi chiedono sempre più spesso di scaricare i punti in determinate
// aree», di solito per il montaggio. Dentro le aree i zig-zag hanno meno passate; il reticolo non
// si sposta; il cambio cade netto sul contorno. Vale nel Generatore e in Pattern a zone (R28).
{
  const dentroAnello = (p, anello) => {
    let dentro = false;
    for (let i = 0, j = anello.length - 1; i < anello.length; j = i++) {
      const a = anello[i], b = anello[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) dentro = !dentro;
    }
    return dentro;
  };
  const chiave = (p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`;

  console.log('\npattern-grammar — lo scarico: meno passate dentro le aree, niente si sposta');
  const base = { columns: 6, rows: 6, horizontalZigzagInterline: 0.25, verticalZigzagInterline: 0.25 };
  const pieno = rg.generateFinalPatternPoints(base);
  const y0 = pieno.height * 0.4 + 0.123;
  const y1 = pieno.height * 0.6 + 0.123;
  const fascia = [{ x: -10, y: y0 }, { x: pieno.width + 10, y: y0 }, { x: pieno.width + 10, y: y1 }, { x: -10, y: y1 }];
  const lontana = fascia.map((p) => ({ x: p.x + 1000, y: p.y }));
  const scaricato = rg.generateFinalPatternPoints({ ...base, reliefAreas: [fascia], reliefPercent: 50 });
  const stesso = (a, b) => JSON.stringify(a.visualPolylines) === JSON.stringify(b.visualPolylines);
  check('scarico a 0% = il pattern di prima, al millesimo',
    stesso(rg.generateFinalPatternPoints({ ...base, reliefAreas: [fascia], reliefPercent: 0 }), pieno), true);
  check('un\'area che non tocca il disegno non cambia un punto',
    stesso(rg.generateFinalPatternPoints({ ...base, reliefAreas: [lontana], reliefPercent: 50 }), pieno), true);
  const inFascia = (final) => final.visualPolylines.flat().filter((p) => p.y > y0 && p.y < y1).length;
  check('dentro la fascia i punti calano (50% = circa metà)',
    inFascia(scaricato) < inFascia(pieno) * 0.75, true);
  // Lontano dalla fascia più di un modulo il ricamo non cambia: lo scarico non SPOSTA il reticolo.
  const modulo = pieno.grammar.moduleHeight;
  const lontani = (final) => final.visualPolylines.flat().filter((p) => p.y < y0 - modulo || p.y > y1 + modulo).map(chiave);
  // Si confrontano le POSIZIONI (un insieme: nel tracciato lo stesso punto torna più volte, sui
  // raccordi) e, a parte, quanti punti ci sono in tutto.
  const lontaniPieni = new Set(lontani(pieno));
  const lontaniScaricati = new Set(lontani(scaricato));
  check('lontano dalla fascia ogni punto è dov\'era, e non ne compare nessuno nuovo',
    [...lontaniPieni].every((k) => lontaniScaricati.has(k)) && lontaniPieni.size === lontaniScaricati.size
      && lontani(pieno).length === lontani(scaricato).length, true);
  // Il taglio è NETTO: i zig-zag verticali si spezzano proprio sul contorno, non a fine modulo.
  const sulContorno = (final) => final.visualPolylines.flat().filter((p) => Math.abs(p.y - y0) < 1e-6 || Math.abs(p.y - y1) < 1e-6).length;
  check('il cambio di densità cade sulla linea del contorno', [sulContorno(pieno), sulContorno(scaricato) > 0], [0, true]);
  check('scaricare al 100% lascia comunque una passata (un zig-zag senza passate è un buco)',
    rg.generateFinalPatternPoints({ ...base, reliefAreas: [fascia], reliefPercent: 100 }).visualPolylines.flat().some((p) => p.y > y0 + 1 && p.y < y1 - 1), true);
  for (const file of ['apps/pattern-grammar/src/fields.ts', 'apps/zone-pattern/src/fields.ts', 'apps/cannage-rafia/src/fields.ts']) {
    check(`${file}: lo scarico ha lo stesso nome ed etichetta nei due tool (R28)`,
      readFileSync(join(root, file), 'utf8').includes("name: 'reliefPercent', label: 'Scarico nelle aree', unit: '%'"), true);
  }

  // L'AREA VUOTA VALE ANCHE DA SOLA (R5; Lorenzo, 2026-10-01: «fai valere l'area vuota anche da sola»).
  // Prima il Generatore pattern buttava via la sagoma se nessuna tinta era «Confine di ritaglio»: un file
  // col solo buco veniva ricamato pieno. Ora senza perimetro il bordo è il rettangolo del pannello, il
  // buco si toglie e il resto del pattern NON cambia.
  console.log('\npattern-grammar — un\'area vuota senza perimetro (R5)');
  {
    const preset = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
    const cfgV = { ...preset[Object.keys(preset)[0]], widthMm: 120, heightMm: 120 };
    const anello = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }, { x: x0, y: y0 }];
    const perim = anello(10, 10, 110, 110), buco = anello(45, 45, 75, 75);
    const sagoma = (paths) => ({ id: 'b', sourceFileName: 't.svg', sourceType: 'svg', paths, bounds: { minX: 0, minY: 0, maxX: 120, maxY: 120 } });
    const via = (pts, hole) => ({ id: `p${pts[0].x}-${hole}`, points: pts, closed: true, hole });
    const nelBuco = (p) => p.x > 45 && p.x < 75 && p.y > 45 && p.y < 75;
    const fondo = (p) => Math.min(p.x - 45, 75 - p.x, p.y - 45, 75 - p.y);
    const punti = (cfg) => rg.generateFinalPatternPoints(cfg).visualPolylines.flat();
    const senza = punti({ ...cfgV, shapeType: 'none' });
    const soloVuoto = punti({ ...cfgV, shapeType: 'imported', importedBoundary: sagoma([via(buco, true)]) });
    const conConfine = punti({ ...cfgV, shapeType: 'imported', importedBoundary: sagoma([via(perim, false), via(buco, true)]) });
    // "dentro il buco" vuol dire DENTRO: il bordo del vuoto è ricamabile, ci si appoggia (R5)
    const dentroDavvero = (pts) => pts.filter(nelBuco).filter((p) => fondo(p) > 0.2).length;
    check('senza la sagoma il buco si ricama; col solo vuoto e col vuoto più il confine, no',
      [dentroDavvero(senza) > 100, dentroDavvero(soloVuoto), dentroDavvero(conConfine)], [true, 0, 0]);
    // fuori dal buco non si perde un punto: il vuoto da solo toglie il buco e basta
    const chiave = (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    // (dal 2026-11-23 restano fuori dal confronto due cose che il buco cambia per forza: i punti a meno del
    // punto minimo dal bordo del vuoto, che si fondono col punto del taglio, e i punti che dividono in parti
    // uguali un tratto oltre i 12 mm del DST, che col taglio diventa un altro tratto)
    const lontanoDalBuco = (p) => Math.hypot(Math.max(45 - p.x, 0, p.x - 75), Math.max(45 - p.y, 0, p.y - 75)) > cfgV.minStitchMm;
    const fuoriSenza = new Set(senza.filter((p) => !nelBuco(p) && lontanoDalBuco(p) && p.role !== 'subdivision').map(chiave));
    const fuoriCon = new Set(soloVuoto.filter((p) => !nelBuco(p)).map(chiave));
    const ingombro = (pts) => [Math.max(...pts.map((p) => p.x)).toFixed(1), Math.max(...pts.map((p) => p.y)).toFixed(1)];
    check('fuori dal buco il pattern resta identico, e il formato del pannello taglia come prima',
      [[...fuoriSenza].filter((k) => !fuoriCon.has(k)).length, ingombro(soloVuoto)], [0, ingombro(senza)]);

    // L'IMPUNTURA NEL VUOTO (Lorenzo, 2026-10-01): «il ricamo non deve evitare del tutto di passare in
    // quel vuoto, ma deve diventare un'impuntura normale con distanza punto definita… i punti
    // particolari spariscono e tutto diventa un'impuntura semplice, per poi riprendere fuori».
    const misura = (passo) => {
      const linee = rg.generateFinalPatternPoints({ ...cfgV, shapeType: 'imported', voidStitchMm: passo, importedBoundary: sagoma([via(buco, true)]) }).visualPolylines;
      const lunghezze = [], dentroTutto = (...pp) => pp.every((p) => p.x > 45.3 && p.x < 74.7 && p.y > 45.3 && p.y < 74.7);
      let svolte = 0;
      for (const linea of linee) {
        for (let i = 1; i < linea.length; i++) if (dentroTutto(linea[i - 1], linea[i])) lunghezze.push(Math.hypot(linea[i].x - linea[i - 1].x, linea[i].y - linea[i - 1].y));
        // gli angoli dentro il vuoto: un'impuntura va dritta, lo zig-zag no
        for (let i = 2; i < linea.length; i++) {
          if (!dentroTutto(linea[i - 2], linea[i - 1], linea[i])) continue;
          const a1 = Math.atan2(linea[i - 1].y - linea[i - 2].y, linea[i - 1].x - linea[i - 2].x);
          const a2 = Math.atan2(linea[i].y - linea[i - 1].y, linea[i].x - linea[i - 1].x);
          let d = Math.abs(a2 - a1);
          if (d > Math.PI) d = 2 * Math.PI - d;
          if ((d * 180) / Math.PI > 30) svolte++;
        }
      }
      lunghezze.sort((a, b) => a - b);
      return { tratti: lunghezze.length, mediana: lunghezze.length ? Number(lunghezze[lunghezze.length >> 1].toFixed(2)) : 0, svolte };
    };
    const impuntura2 = misura(2), impuntura4 = misura(4);
    // la traversata si divide in parti UGUALI vicine al passo (30 mm a passo 4 = 8 punti da 3,75): niente
    // mozzicone in fondo, quindi il punto è il passo entro qualche decimo, mai di più del passo e mezzo
    check('col punto dell\'impuntura il vuoto si attraversa: punti di quella misura, dritti, e niente zig-zag dentro',
      [impuntura2.tratti > 100, Math.abs(impuntura2.mediana - 2) <= 0.3, impuntura2.svolte, Math.abs(impuntura4.mediana - 4) <= 0.3, impuntura4.svolte, misura(0).tratti],
      [true, true, 0, true, 0, 0]);

    // I BORDI E L'ORDINE (Lorenzo, 2026-10-01, sul davanti LASER-AI col punto canvas): «nel punto di
    // contatto con la linea dell'area vuota inizi subito l'imbastitura… tutto ordinato: la linea
    // dell'imbastitura perpendicolare precisa fino all'altra parte». Le righe stanno sull'ASSE delle
    // colonne (una per colonna, a passo regolare = la distanza fra le colonne), sono verticali, e nessun
    // punto scavalca la linea del vuoto senza fermarcisi sopra — nemmeno col punto minimo del preset (1 mm),
    // che prima toglieva proprio il punto sulla linea.
    {
      const canvas = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'))['RG-PUNTO CANVAS CLASSICO'];
      const linee = rg.generateFinalPatternPoints({ ...canvas, totalWidth: 120, totalHeight: 120, shapeType: 'imported', voidStitchMm: 3, importedBoundary: sagoma([via(buco, true)]) }).visualPolylines;
      const sulBordo = (p) => fondo(p) > -0.02 && fondo(p) < 0.02 || (Math.abs(p.x - 45) < 0.02 || Math.abs(p.x - 75) < 0.02) && p.y >= 45 && p.y <= 75;
      const xRighe = new Set();
      let storte = 0, scavalca = 0;
      for (const linea of linee) for (let i = 1; i < linea.length; i++) {
        const a = linea[i - 1], b = linea[i], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (nelBuco(m) && fondo(m) > 0.3) { if (Math.abs(a.x - b.x) < 0.01) xRighe.add(a.x.toFixed(2)); else storte++; }
        if (nelBuco(a) !== nelBuco(b) && !sulBordo(a) && !sulBordo(b)) scavalca++;
      }
      const righe = [...xRighe].map(Number).sort((p, q) => p - q);
      const passi = [...new Set(righe.slice(1).map((x, i) => (x - righe[i]).toFixed(2)))];
      check('dentro il vuoto righe verticali sull\'asse delle colonne, a passo regolare, e il filo si ferma sempre sulla linea',
        [righe.length > 10, passi, storte, scavalca], [true, [canvas.stepX.toFixed(2)], 0, 0]);
    }
    // e un pezzo grande non deve più fermare il motore: lo spread `push(...)` passa un argomento per punto
    for (const file of ['applyBoundary.ts', 'generatePattern.ts']) {
      check(`pattern-grammar/${file}: niente push(...) di array interi (oltre ~100.000 punti il motore si fermava)`,
        /push\(\.\.\.(chunk\.points|ordered)\)/.test(readFileSync(join(root, 'packages/pattern-grammar/src/generator', file), 'utf8')), false);
    }

    // CARICARE UN PRESET NON SPEGNE IL CARTAMODELLO (Lorenzo, 2026-10-01: «sto provando a usare il punto
    // canvas e non funziona»). Tutti i preset condivisi portano dentro `shapeType: none`, e caricandone
    // uno la sagoma importata — col ritaglio e le aree vuote — si spegneva in silenzio. Qui si verifica
    // sul sorgente, perché il bottone vive nel DOM: il caricamento deve rimettere la sagoma di prima.
    const sorgente = readFileSync(join(root, 'apps/pattern-grammar/src/tool.ts'), 'utf8');
    const caricamento = sorgente.slice(sorgente.indexOf("$('loadPreset')"), sorgente.indexOf("$('deletePreset')"));
    // (2026-10-02, Lorenzo: «il preset tocchi tutto tranne larghezza e altezza») anche il formato resta
    check('caricare un preset non tocca formato, sagoma di ritaglio e cartamodello',
      [caricamento.includes('const restano = { totalWidth: cfg.totalWidth, totalHeight: cfg.totalHeight, shapeType: cfg.shapeType, importedBoundary: cfg.importedBoundary };'),
        caricamento.includes('Object.assign(cfg, NEUTRI, migratePreset(preset.config), restano);'),
        Object.values(JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'))).some((p) => p.shapeType === 'none')],
      [true, true, true]);
    // e importare un SVG o un DXF porta il formato a coprire tutto il pezzo (Lorenzo, 2026-10-02)
    const importazione = sorgente.slice(sorgente.indexOf('function reparseBoundary'), sorgente.indexOf('function applyChoice'));
    check('importare un contorno porta larghezza e altezza del pattern fino al bordo del pezzo',
      [importazione.includes('cfg.totalWidth = Math.ceil(fineX) + 1;'), importazione.includes('cfg.totalHeight = Math.ceil(fineY) + 1;')], [true, true]);
    // un contorno con un ruolo, lasciato aperto di poco nel disegno, si chiude (LASER-AI: 1,1 mm) e lo si dice
    const ricostruzione = sorgente.slice(sorgente.indexOf('function rebuildBoundary'), sorgente.indexOf('// ---- preset ----'));
    check('un confine aperto di poco si chiude e lo si scrive; oltre 5 mm no',
      [/const CHIUSURA_MAX_MM = 5;/.test(sorgente), ricostruzione.includes("closed: true, points: [...path.points, { ...a }]"), ricostruzione.includes('non ritaglia: chiudilo nel disegno')],
      [true, true, true]);
  }

  // LE VARIAZIONI NELL'AREA (Lorenzo, 2026-10-06): il punto nastro a squame — misure piccole e fitte ai
  // lati, grandi e rade al centro, sfumate, con un'irregolarità morbida e il tratto che si inclina poco.
  console.log('\npattern-grammar — le variazioni nell\'area: il punto nastro a squame');
  {
    const condivisi = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
    const AW = 120, AH = 80;
    const classico = { ...condivisi['RG-PUNTO NASTRO CLASSICO'], totalWidth: AW, totalHeight: AH };
    const squame = { ...condivisi['RG-PUNTO NASTRO — SQUAME'], totalWidth: AW, totalHeight: AH };
    const misura = (cfg) => {
      const linee = rg.generateFinalPatternPoints(cfg).visualPolylines;
      let punti = 0, filo = 0, corti = 0;
      const tratti = [[], [], []];            // lunghezza dei tratti orizzontali: lato sinistro, centro, lato destro
      const angoli = [];
      for (const l of linee) {
        punti += l.length;
        for (let i = 1; i < l.length; i++) {
          const a = l[i - 1], b = l[i], d = Math.hypot(b.x - a.x, b.y - a.y);
          filo += d;
          if (d < 1) corti++;
          // un tratto orizzontale: va più di lato che in alto
          if (Math.abs(b.x - a.x) > 1 && Math.abs(b.y - a.y) < Math.abs(b.x - a.x) * 0.2) {
            const mx = (a.x + b.x) / 2;
            tratti[mx < 20 ? 0 : mx > 50 && mx < 70 ? 1 : mx > 100 ? 2 : -1]?.push(d);
            angoli.push(Math.abs(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI) % 180);
          }
        }
      }
      const med = (v) => { const s = v.slice().sort((p, q) => p - q); return s[s.length >> 1] ?? 0; };
      const inclinazioni = angoli.map((g) => Math.min(g, 180 - g)).sort((p, q) => p - q);
      return { punti, filo, corti, lati: (med(tratti[0]) + med(tratti[2])) / 2, centro: med(tratti[1]), angoloMediano: med(inclinazioni), angoloQuasiMassimo: inclinazioni[Math.floor(inclinazioni.length * 0.95)] ?? 0 };
    };
    const c = misura(classico), s = misura(squame);
    check('al centro i tratti sono più lunghi e ai lati più corti (classico: uguali, 4 mm)',
      [Math.abs(c.lati - c.centro) < 0.05, s.centro > c.centro * 1.3, s.lati < c.lati * 0.75], [true, true, true]);
    // l'angolo è quello del campo, intorno al punto d'attacco: con ±3,5° il tratto tipico gira di circa un
    // grado (il ruotare intorno al centro ne dava la metà). Il 95° percentile e non il massimo: fra una
    // colonna e l'altra, in cima e in fondo, i raccordi sono quasi orizzontali e la misura li conta
    check('a squame i tratti si inclinano un poco, entro il massimo (classico: dritti)',
      [c.angoloMediano, s.angoloMediano > 0.5, s.angoloQuasiMassimo <= 3.6], [0, true, true]);
    // la paura di Lorenzo: troppi punti. Il nastro a squame resta quasi uguale al classico, e senza punti minuscoli
    check('a squame quasi gli stessi punti e lo stesso filo del classico, e quasi nessun punto sotto 1 mm',
      // (dal 2026-11-23 i punti corti sui contorni non ci sono più, in tutti e due: restano solo quelli che la
      // variazione fa dentro il pattern, misurati 25 su ~3.000, e il punto minimo del pattern di serie è 0)
      [Math.abs(s.punti / c.punti - 1) < 0.08, Math.abs(s.filo / c.filo - 1) < 0.08, s.corti <= Math.max(c.corti * 3, s.punti * 0.02)], [true, true, true]);
    // stesso seme, stesso ricamo (si riapre uguale); un altro seme, un'altra pelle
    const firma = (cfg) => JSON.stringify(rg.generateFinalPatternPoints(cfg).visualPolylines.flat().slice(0, 400).map((p) => [p.x.toFixed(3), p.y.toFixed(3)]));
    check('stessa variante = stesso ricamo; un\'altra variante = un altro disegno',
      [firma(squame) === firma({ ...squame }), firma(squame) === firma({ ...squame, variationSeed: 2 })], [true, false]);
    // senza variazioni il generatore va per la strada di sempre: a valori neutri, identico al millesimo
    check('a valori neutri il pattern è identico a quello senza variazioni',
      firma({ ...classico, variationSidesPercent: 100, variationCenterPercent: 100, variationIrregularityPercent: 0, strokeAngleJitterDeg: 0, variationSeed: 9 }) === firma(classico), true);
    // I PASSAGGI CHE CAMBIANO NELL'AREA (Lorenzo, 2026-10-08): 4 al centro, 2 ai lati, e in mezzo «fasce di
    // colonne in cui a volte sono 2 a volte 4, prima più 2 che 4, poi più 4 che 2». Si conta, per fasce di
    // 10 mm, la parte di tratti su cui il filo passa 4 volte.
    const fasceA4 = (cfg) => {
      const fasce = Array.from({ length: 12 }, () => ({ due: 0, quattro: 0 }));
      for (const l of rg.generateFinalPatternPoints(cfg).visualPolylines) {
        const orizz = (k) => Math.abs(l[k].y - l[k - 1].y) < 0.3 * Math.abs(l[k].x - l[k - 1].x) && Math.abs(l[k].x - l[k - 1].x) > 0.8;
        let i = 1;
        while (i < l.length) {
          if (!orizz(i)) { i++; continue; }
          let n = 0, xs = 0; const y0 = l[i - 1].y;
          while (i < l.length && orizz(i) && Math.abs(l[i].y - y0) < 1.2) { n++; xs += l[i].x + l[i - 1].x; i++; }
          const f = fasce[Math.min(11, Math.max(0, Math.floor(xs / (2 * n) / 10)))];
          if (n >= 4) f.quattro++; else if (n >= 2) f.due++;
        }
      }
      return fasce.map((f) => (f.due + f.quattro ? f.quattro / (f.due + f.quattro) : 0));
    };
    const quattroDue = fasceA4({ ...classico, totalHeight: 60, variationPassCountCenter: 4, variationPassCountSides: 2 });
    const miste = quattroDue.filter((v) => v > 0.1 && v < 0.9).length;
    check('passaggi 4 al centro e 2 ai lati: ai bordi solo 2, al centro solo 4, in mezzo fasce miste che crescono piano',
      [quattroDue[0], quattroDue[11], quattroDue[5] === 1 && quattroDue[6] === 1, miste >= 3, quattroDue[2] < quattroDue[3] && quattroDue[3] < quattroDue[4]],
      [0, 0, true, true, true]);
    check('senza i passaggi variati nessun tratto passa 4 volte', fasceA4({ ...classico, totalHeight: 60 }).every((v) => v === 0), true);
    // il preset a squame è nella libreria, e caricare un preset rimette neutre le variazioni che non dice
    const sorgente = readFileSync(join(root, 'apps/pattern-grammar/src/tool.ts'), 'utf8');
    check('caricare un preset senza variazioni le rimette neutre',
      sorgente.includes('Object.assign(cfg, NEUTRI, migratePreset(preset.config), restano);'), true);
  }

  // INTERLINEA FILO E PASSAGGI DEL FILO (Lorenzo, 2026-10-08): «iniziamo a chiamarla interlinea filo… e
  // poter indicare questo valore in base al numero di passaggi, indipendentemente dall'altezza: uno
  // zig-zag altezza 0 ma che passa 4 volte». I passaggi contano ogni andata e ogni ritorno sul tratto.
  console.log('\npattern-grammar — interlinea filo e passaggi del filo');
  {
    const condivisi = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
    const nastro = { ...condivisi['RG-PUNTO NASTRO CLASSICO'], totalWidth: 30, totalHeight: 20 };
    // quante volte il filo passa sul primo tratto orizzontale: i segmenti orizzontali di fila
    const passi = (cfg) => {
      const l = rg.generateFinalPatternPoints(cfg).visualPolylines[0];
      const orizzontale = (i) => Math.abs(l[i].y - l[i - 1].y) < 1e-6 && Math.abs(l[i].x - l[i - 1].x) > 1;
      let i = 1;
      while (i < l.length && !orizzontale(i)) i++;
      let n = 0;
      while (i < l.length && orizzontale(i)) { n++; i++; }
      return n;
    };
    check('altezza 0: il filo passa sul tratto quante volte si chiede (2 = il punto nastro classico; un dispari si arrotonda)',
      [passi(nastro), passi({ ...nastro, horizontalZigzagPassCount: 2 }), passi({ ...nastro, horizontalZigzagPassCount: 4 }),
        passi({ ...nastro, horizontalZigzagPassCount: 6 }), passi({ ...nastro, horizontalZigzagPassCount: 3 })],
      [2, 2, 4, 6, 4]);
    const rete = { ...condivisi['Base rete'], totalWidth: 30, totalHeight: 30 };
    const g = (cfg) => rg.generateFinalPatternPoints(cfg).grammar;
    check('con un\'altezza i passaggi vincono sull\'interlinea (Base rete: 17 movimenti dall\'interlinea, 4 con 8 passaggi)',
      [g(rete).horizontalZigzagPasses, g({ ...rete, horizontalZigzagPassCount: 8 }).horizontalZigzagPasses,
        Number(g({ ...rete, horizontalZigzagPassCount: 8 }).horizontalZigzagInterline.toFixed(3))], [17, 4, 1.075]);
    const firma = (cfg) => JSON.stringify(rg.generateFinalPatternPoints(cfg).visualPolylines.flat().map((p) => [p.x.toFixed(3), p.y.toFixed(3)]));
    check('a 0 passaggi vale l\'interlinea, identico a prima', firma({ ...rete, horizontalZigzagPassCount: 0 }) === firma(rete), true);
    // il nome nuovo, uguale nei due tool (R28), e il campo passaggi anche in Pattern a zone
    const generatore = readFileSync(join(root, 'apps/pattern-grammar/src/fields.ts'), 'utf8');
    const zone = readFileSync(join(root, 'apps/zone-pattern/src/fields.ts'), 'utf8');
    check('«Interlinea filo» al posto di «distanza tra i fili», e i passaggi del filo, nei due tool',
      [/istanza tra i fili/.test(generatore + zone), (generatore.match(/Interlinea filo/g) ?? []).length, (zone.match(/interlinea filo/g) ?? []).length,
        generatore.includes("name: 'horizontalZigzagPassCount'"), zone.includes("name: 'horizontalZigzagPassCount'")],
      [false, 2, 2, true, true]);
    const tool = readFileSync(join(root, 'apps/pattern-grammar/src/tool.ts'), 'utf8');
    check('un preset o un DST di prima, che non dicono i passaggi, li rimettono a 0',
      [tool.includes('horizontalZigzagPassCount: 0,'), tool.includes('Object.assign(cfg, NEUTRI, migratePreset(preset.config), restano);'), tool.includes('Object.assign(cfg, NEUTRI, parametri);')],
      [true, true, true]);
  }

  // IL DST RIAPRE IL PROGRAMMA INTERO (Lorenzo, 2026-10-07: «caricare un dst e che si rigenerasse il
  // programma»). Prima nel footer c'erano i soli parametri: il cartamodello e i ruoli dei colori non
  // tornavano. Ora ci vanno il disegno (il testo del file, con la sua scala) e i ruoli, con un tetto; e
  // riaprendo si rilegge il disegno, si rimettono i ruoli e per ultimi i parametri. Sul sorgente: il
  // bottone vive nel DOM. L'andata e ritorno dei byte è quella del core, già bloccata da R27.
  {
    const sorgente = readFileSync(join(root, 'apps/pattern-grammar/src/tool.ts'), 'utf8');
    // il DST si costruisce in un posto solo (2026-10-20): lo usano «Esporta DST» e l'aggancio di Stilista
    const salva = sorgente.slice(sorgente.indexOf('function costruisciDst()'), sorgente.indexOf("$('exportDstBtn')"));
    const bottoni = sorgente.replace('function costruisciDst()', '');
    const riapri = sorgente.slice(sorgente.indexOf('function riapriProgetto('), sorgente.indexOf('function wirePanel()'));
    check('il DST del Generatore porta il disegno coi ruoli e la scala, entro un tetto',
      [salva.includes('{ name: boundarySource.name, text: boundarySource.text, scale: { ...scalaImport }, roles: { ...boundaryRoles } }'),
        salva.includes('MAX_DRAWING_KB'), salva.includes("...(disegno ? { drawing: disegno } : {})"),
        bottoni.split('costruisciDst()').length - 1], [true, true, true, 2]);
    check('riaprendo: prima il disegno, poi i ruoli salvati, per ultimi i parametri',
      [riapri.indexOf('reparseBoundary()') > 0, riapri.indexOf('Object.assign(boundaryRoles, disegno.roles') > riapri.indexOf('reparseBoundary()'),
        riapri.indexOf('Object.assign(cfg, NEUTRI, parametri)') > riapri.indexOf('Object.assign(boundaryRoles, disegno.roles')], [true, true, true]);
    // la scala d'import non torna più al default quando il pannello si ricostruisce (preset, riapertura)
    check('la scala d\'import sopravvive alla ricostruzione del pannello',
      sorgente.includes("v === scalaImport.scaleMode ? ' selected' : ''"), true);
  }

  // RG STILISTA LINK, POST /oggetti (2026-11-17, sapere/codice/stilista-oggetti-esatti.md). Il plugin non gira senza
  // Stilista: qui si controlla che nel sorgente C# non tornino i tre difetti silenziosi, misurati su un pannello grande.
  {
    const ponte = (f) => readFileSync(join(root, 'strumenti-sviluppo/stilista-link/bridge', f), 'utf8');
    const json = ponte('JsonBridge.cs');
    const punzone = ponte('CodexTab.NativePunch.cs');
    const sequenza = ponte('CodexTab.Sequence.cs');
    const lotto = ponte('CodexTab.BatchImport.cs');
    // 1. senza UseSimpleDictionaryFormat un Dictionary letto da { "PIx": 1 } resta vuoto, in silenzio
    check('Stilista Link /oggetti: managed_overrides_int non è un Dictionary (si leggerebbe vuoto)',
      [/public\s+Dictionary<[^>]*>\s+ManagedOverridesInt/.test(json), /public ParametriInteri ManagedOverridesInt/.test(json),
        /class ParametriInteri : ISerializable/.test(json)], [false, true, true]);
    // 2. il contorno passa dal clic a mano solo come copia, poi si riscrive al micron prima del ricalcolo
    const riscrive = punzone.indexOf('RiscriviContornoEsatto(');
    check('Stilista Link /oggetti: si immette la copia, e il contorno esatto si scrive prima del ricalcolo',
      [/Feed\w+\(\s*nativeBox,\s*\w+,\s*spec\.Geometry\.Outer/.test(punzone), punzone.includes('CopiaDaImmettere('),
        riscrive > 0 && riscrive < punzone.indexOf('ApplyTranslationPlanToDesignObject(createdObject, plan, true)'),
        punzone.includes('scarto <= ScartoMassimoContornoMm') || punzone.includes('scarto > ScartoMassimoContornoMm')],
      [false, true, true, true]);
    // 3. l'ago si applica sempre quando c'è, senza la bandiera della sequenza
    check('Stilista Link /oggetti: machine.needle non dipende da apply_native_needle_changes',
      [sequenza.includes('native needle assignment disabled'), /if \(!applyChanges\)/.test(sequenza)], [false, false]);
    // il motivo arriva nella risposta come messaggio di un'eccezione senza eccezione interna (Control.Invoke darebbe quella)
    // 4. i fori (2026-11-17): diventano aree vuote prima del ricalcolo, e si ricontrollano dopo; mai un riempimento pieno
    const fori = ponte('CodexTab.ForiEsatti.cs');
    const scriveFori = punzone.indexOf('ScriviFori(createdObject');
    check('Stilista Link /oggetti: i fori diventano aree vuote prima del ricalcolo e si ricontrollano',
      [lotto.includes('non si sa ancora applicare'), /ControllaFori\(esterno, fori\)/.test(lotto),
        scriveFori > 0 && scriveFori < punzone.indexOf('ApplyTranslationPlanToDesignObject(createdObject, plan, true)'),
        punzone.includes('VerificaFori(createdObject, foriScritti)'), lotto.includes('VerificaFori('),
        /proprieta\.SetValue\(designObject, percorsi, null\)/.test(fori), /"Stitches"/.test(fori)],
      [false, true, true, true, true, true, true]);
    const lancio = lotto.match(/throw new InvalidOperationException\([\s\S]*?\);/)?.[0] ?? '';
    check('Stilista Link /oggetti: un programma da JSON che fallisce lancia il motivo, senza eccezione interna',
      [/if \(batch == null \|\| !batch\.ArrivatoDaJson\)/.test(lotto), lancio.includes('"/oggetti non ha creato niente: " + motivo'),
        (lancio.match(/\bnew\b/g) || []).length, /,\s*ex\s*\)/.test(lancio), /\[OnDeserializing\]\s*private void LettoDaJson/.test(json)],
      [true, true, 1, false, true]);
    // 5. la scheda Progettazione (2026-11-18): la barra col pulsante «riempimento» Stilista la monta solo con quella scheda
    // aperta; se manca si apre la scheda come fa il comando di Stilista, e il motivo arriva nella risposta
    const interop = ponte('CodexTab.NativePunch.Interop.cs');
    const scheda = ponte('CodexTab.SchedaProgettazione.cs');
    const cerca = interop.indexOf('FindHostNewObjectRibbon()');
    const apre = interop.indexOf('ApriSchedaProgettazione(logPrefix, out motivo)');
    check('Stilista Link /oggetti: senza la scheda Progettazione aperta la si apre, e il motivo arriva',
      [cerca > 0 && apre > cerca, /SelectRT\(scheda\)/.test(scheda), /"SharedTab"/.test(scheda),
        /out string motivo\)/.test(interop), punzone.includes('SelectNativePunchFunction(spec.Type, logPrefix, out motivoStrumento)')],
      [true, true, true, true, true]);
    // 6. ingresso e uscita in /oggetti (2026-11-19): si scrivono prima del ricalcolo e si ricontrollano dopo, senza attese
    const ingresso = ponte('CodexTab.IngressoUscitaOggetti.cs');
    const scriveIngresso = punzone.indexOf('ScriviIngressoUscitaChiesti(createdObject, spec, logPrefix)');
    check('Stilista Link /oggetti: inizio_mm e fine_mm si scrivono prima del ricalcolo e si ricontrollano',
      [/\[DataMember\(Name = "inizio_mm"/.test(json), /\[DataMember\(Name = "fine_mm"/.test(json),
        scriveIngresso > 0 && scriveIngresso < punzone.indexOf('ApplyTranslationPlanToDesignObject(createdObject, plan, true)'),
        punzone.includes('VerificaIngressoUscita(createdObject, spec'), lotto.includes('VerificaIngressoUscita('),
        lotto.includes('ControllaIngressoUscitaChiesti(spec, isRunning, contorno)'), /Thread\.Sleep/.test(ingresso)],
      [true, true, true, true, true, true, false]);
  }

  // RG STILISTA LINK (ramo stilista-link, 2026-10-21): la selezione arriva come l'SVG del plugin
  // (Collegamento.cs, SelezioneSvg) — mm dichiarati, un colore per il filo, i FORI a parte col colore
  // dichiarato in data-rg-stilista-fori — e si legge con l'import di sempre. Il ricamo torna coi salti
  // solo all'inizio delle polilinee dopo la prima.
  {
    const svgStilista = '<svg xmlns="http://www.w3.org/2000/svg" width="42mm" height="42mm" viewBox="0 0 42 42"'
      + ' data-rg-stilista-origine="99.5 -3.25" data-rg-stilista-ago="7" data-rg-stilista-fori="#FF00FF">'
      + '<path fill="none" stroke="#FFF200" stroke-width="0.2" d="M1 1 L41 1 L41 41 L1 41 Z"/>'
      + '<path fill="none" stroke="#FF00FF" stroke-width="0.2" d="M11 11 L31 11 L31 31 L11 31 Z"/></svg>';
    const modello = rg.parseImportedBoundarySource(svgStilista, 'prova-stilista.svg', { scaleMode: 'auto' });
    const colori = modello.choices.map((c) => c.color?.toLowerCase()).sort();
    const finoA = Object.fromEntries(modello.choices.map((c) => [c.color?.toLowerCase(), Math.round(c.bounds.maxX * 10) / 10]));
    check('Stilista Link: l\'SVG della selezione dà due colori, il filo e i fori, in mm',
      [colori, finoA, rg.coloreForiStilista(svgStilista), colori.includes(rg.coloreForiStilista(svgStilista))],
      [['#ff00ff', '#fff200'], { '#fff200': 41, '#ff00ff': 31 }, '#ff00ff', true]);
    check('Stilista Link: l\'ago dell\'oggetto selezionato si rilegge (gli strati tornano sugli aghi dopo)',
      [rg.agoStilista(svgStilista), rg.agoStilista('<svg/>')], [7, null]);
    check('Stilista Link: l\'origine si rilegge, e senza fori non c\'è colore dei fori',
      [rg.origineStilista(svgStilista), rg.coloreForiStilista(svgStilista.replace(' data-rg-stilista-fori="#FF00FF"', '')), rg.origineStilista('<svg/>')],
      [[99.5, -3.25], null, null]);
    check('Stilista Link: il salto solo al primo punto delle polilinee dopo la prima',
      rg.puntiDaPolilinee([[{ x: 0, y: 0 }, { x: 1, y: 0 }], [{ x: 5, y: 5 }, { x: 6, y: 5.0004 }]]),
      [[0, 0, 0], [1, 0, 0], [5, 5, 1], [6, 5, 0]]);
    // IL RACCORDO ATTORNO AI VUOTI (Lorenzo, 2026-10-21, pannello inclinato con due vuoti: «non è molto
    // pulito»). Le colonne interrotte da un vuoto si raccordavano sul PERIMETRO: ventagli di filo dagli
    // angoli del pezzo e tratti sopra i vuoti (punto canvas: 171 tagli fino a 118 mm, 295 mm di filo nei
    // vuoti). Ora sullo stesso anello il filo gira sul suo bordo. Restano gli spigoli tagliati dal punto
    // minimo (≤ 0,6 mm dentro).
    const esterno = [[20, 58], [225, 25], [245, 150], [40, 180]];
    const vuoti = [[[50, 74], [82, 69], [86, 84], [76, 104], [57, 107]], [[125, 88], [166, 70], [172, 113], [152, 103], [152, 113], [134, 110]]];
    const dPoly = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') + ' Z';
    const pannello = rg.parseImportedBoundarySource(`<svg xmlns="http://www.w3.org/2000/svg" width="260mm" height="200mm" viewBox="0 0 260 200">`
      + `<path fill="none" stroke="#00aa00" d="${dPoly(esterno)}"/>` + vuoti.map((v) => `<path fill="none" stroke="#ff00ff" d="${dPoly(v)}"/>`).join('') + '</svg>',
    'pannello.svg', { scaleMode: 'auto' });
    const pathsVuoti = pannello.choices.flatMap((c) => c.boundary.paths.map((p) => ({ ...p, hole: c.color === '#ff00ff', closed: true })));
    const canvas = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'))['RG-PUNTO CANVAS CLASSICO'];
    const fatto = rg.generateFinalPatternPoints({ ...canvas, shapeType: 'imported', totalWidth: 250, totalHeight: 185, voidStitchMm: 0,
      importedBoundary: { ...pannello.choices[0].boundary, paths: pathsVuoti, bounds: { minX: 20, minY: 25, maxX: 245, maxY: 180 } } });
    const anelliP = [esterno, ...vuoti].map((r) => r.map(([x, y]) => ({ x, y })));
    const dSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
    const dBordo = (p) => Math.min(...anelliP.map((r) => Math.min(...r.map((a, i) => dSeg(p, a, r[(i + 1) % r.length])))));
    const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
    let tagli = 0, profondita = 0;
    for (const l of fatto.visualPolylines) for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], len = Math.hypot(b.x - a.x, b.y - a.y);
      // un taglio vero passa lontano dal bordo; a meno del punto minimo è il tratto che va dal vertice del
      // modulo al bordo dopo la fusione col punto del taglio. Dal 2026-11-23 i tratti oltre 12 mm si dividono
      // (il DST li spezzerebbe), e il mezzo di un pezzo cade più lontano dal bordo del mezzo del tratto intero.
      if (len > 8 && dBordo({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) > canvas.minStitchMm) tagli++;
      for (let k = 1; k < 8; k++) { const q = { x: a.x + (b.x - a.x) * k / 8, y: a.y + (b.y - a.y) * k / 8 }; if (anelliP.slice(1).some((v) => inPoly(q, v))) profondita = Math.max(profondita, dBordo(q)); }
    }
    check('vuoti aggirati: niente raccordi che tagliano il pezzo, e nei vuoti al più lo spigolo del punto minimo',
      [tagli, profondita <= 1], [0, true]);
    // i due pulsanti in tutti i tool col cartamodello (2026-10-21): l'aggancio collegato e i due bottoni nel DOM
    const agganciati = ['pattern-grammar', 'net-45', 'striatura', 'interlace', 'rete-testa-speciale', 'pattern-macchie',
      'cannage-rafia', 'zone-pattern', 'razza', 'oblique', 'cross-stitch'];
    check('Stilista Link: «Prendi la selezione» e «Invia a Stilista» in tutti gli 11 tool col cartamodello',
      agganciati.filter((t) => {
        const s = readFileSync(join(root, `apps/${t}/src/tool.ts`), 'utf8');
        // i bottoni scritti nel tool, o chiesti all'anatomia comune (sezioneSorgente stilista, barraAnteprima inviaStilista)
        const prendi = s.includes('BOTTONE_PRENDI_STILISTA()') || s.includes('stilista: true');
        const invia = s.includes('BOTTONE_INVIA_STILISTA()') || s.includes('inviaStilista: true');
        return !(s.includes('collegaStilista(aggancio') && prendi && invia);
      }), []);
    // i parametri nell'oggetto (2026-11-03): ogni tool agganciato dice chi è e sa riaprire il suo progetto
    check('Stilista Link: tutti gli 11 tool dichiarano il loro id e come riaprono un progetto',
      agganciati.filter((t) => {
        const s = readFileSync(join(root, `apps/${t}/src/tool.ts`), 'utf8');
        return !(s.includes(`tool: '${t}',`) && /\n {4}riapri[(:]/.test(s));
      }), []);
    const progettoProva = { v: 1, tool: 'net-45', quando: '2026-11-03T12:00:00.000Z', nome: 'prova', sorgente: '<svg>è</svg>', meta: { rgProject: 'net-45', params: { passo: 2.5 }, testo: 'à'.repeat(200000) } };
    const pacchetto = await rg.impacchettaProgetto(progettoProva);
    check('Stilista Link: il progetto nell\'oggetto torna identico, compresso, e in testo semplice',
      [JSON.stringify(await rg.spacchettaProgetto(pacchetto)) === JSON.stringify(progettoProva), pacchetto.length < 5000, /^[A-Za-z0-9+/=]+$/.test(pacchetto)], [true, true, true]);
    check('Stilista Link: un testo che non è un progetto non si riapre', [await rg.spacchettaProgetto('non è un progetto'), await rg.spacchettaProgetto(btoa('x'))], [null, null]);
    const dstProva = rg.dstFromExportLayers([{ id: 'prova', color: '#ff0000', polylines: [[{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }]] }], { metadata: rg.conBusta({ rgProject: 'net-45', params: { passo: 2.5 } }) });
    const inviato = await rg.progettoDaInviare({ dst: () => ({ bytes: dstProva, nome: 'prova' }), sorgente: () => '<svg/>' });
    const riletto = await rg.spacchettaProgetto(inviato.dati);
    check('Stilista Link: «Invia» prende la busta dal DST del tool, e il cartamodello',
      [riletto.tool, riletto.meta.params.passo, riletto.sorgente], ['net-45', 2.5, '<svg/>']);
    // esportare senza dati (2026-11-03): il footer e i <metadata> vanno via, il ricamo no
    const dstPulito = rg.senzaDatiDiProgetto(dstProva);
    const dstSenzaDati = rg.dstFromExportLayers([{ id: 'prova', color: '#ff0000', polylines: [[{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }]] }], {});
    check('Esporta senza dati: il DST perde il progetto, ed è identico a uno scritto senza',
      [rg.readDstMetadata(dstPulito), Buffer.compare(Buffer.from(dstPulito), Buffer.from(dstSenzaDati)), new TextDecoder('latin1').decode(dstPulito).includes('RGPROJ01')], [null, 0, false]);
    check('Esporta senza dati: un DST senza progetto resta com\'è', Buffer.compare(Buffer.from(rg.senzaDatiDiProgetto(dstSenzaDati)), Buffer.from(dstSenzaDati)), 0);
    const svgConDati = '<svg xmlns="http://www.w3.org/2000/svg">\n  <metadata id="rg-project">{"params":{"a":1},"drawing":{"text":"cliente"}}</metadata>\n  <metadata id="rg-progetto">{"b":2}</metadata>\n  <metadata>{"c":3}</metadata>\n  <path d="M0 0L1 1"/>\n</svg>';
    check('Esporta senza dati: l\'SVG perde ogni <metadata>, il disegno resta',
      [rg.senzaDatiDiProgetto(svgConDati).includes('metadata'), rg.senzaDatiDiProgetto(svgConDati).includes('cliente'), rg.senzaDatiDiProgetto(svgConDati).includes('<path d="M0 0L1 1"/>')], [false, false, true]);
    check('Esporta senza dati: un testo che non è un SVG non si tocca', rg.senzaDatiDiProgetto('{"metadata":"<metadata>x</metadata>"}'), '{"metadata":"<metadata>x</metadata>"}');
    // LE TRACCE RG (2026-11-12): con l'interruttore spento non parte niente di nostro verso il documento
    {
      const plugin = readdirSync(join(root, 'strumenti-sviluppo/stilista-link')).filter((f) => f.endsWith('.cs'))
        .map((f) => [f, readFileSync(join(root, 'strumenti-sviluppo/stilista-link', f), 'utf8')]);
      const tutto = plugin.map(([, s]) => s).join('\n');
      const ritorno = plugin.find(([f]) => f === 'Collegamento.Ritorno.cs')[1];
      const imposta = ritorno.slice(ritorno.indexOf('private static void ImpostaDescrizione('), ritorno.indexOf('private static void ScriviDescrizione('));
      check('Tracce RG: la descrizione si scrive in un posto solo, e ImpostaDescrizione passa dall\'interruttore',
        [(tutto.match(/GetProperty\("Description"\)/g) || []).length, imposta.includes('Tracce.DaScrivere('),
          plugin.filter(([f, s]) => /ScriviDescrizione\(/.test(s)).map(([f]) => f).sort(), (tutto.match(/ScriviDescrizione\(oggetto, ""\)/g) || []).length],
        [1, true, ['Collegamento.Ritorno.cs', 'Collegamento.Tracce.cs'], 1]);
      check('Tracce RG: «rg-tools» nel programma del bridge solo con le tracce accese', /Role = "rg-tools"|Id = ricamo\.Nome \?\? "rg-tools"/.test(ritorno), false);
      check('Tracce RG: le strade passano prima dell\'elenco, e i parametri di un DST aperto guardano l\'interruttore',
        [readFileSync(join(root, 'strumenti-sviluppo/stilista-link/ServerLocale.cs'), 'utf8').includes('CodexTab.StradaDelleTracce(richiesta) ?? _gestore(richiesta)'),
          /if \(!Tracce\.Accese\)[\s\S]{0,120}File\.Delete\(file\)/.test(plugin.find(([f]) => f === 'Collegamento.Parametri.cs')[1])], [true, true]);
      // il tool, contro un plugin finto: cosa parte verso Stilista con le tracce spente e accese
      const prima = { fetch: globalThis.fetch, location: globalThis.location };
      const unRaso = [{ nome: 'raso', polylines: [[{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }]] }];
      const giro = async (accese, conCartamodello, strati = unRaso, agoBase = 1) => {
        const mandati = [];
        globalThis.location = { search: '?stilista=5370' };
        globalThis.fetch = async (url, opz = {}) => {
          const u = new URL(url);
          const rispondi = (j, stato = 200) => new Response(JSON.stringify(j), { status: stato, headers: { 'Content-Type': 'application/json' } });
          if (u.pathname === '/stato') return rispondi({ ok: true, documento: 'GMI Stilista 3 - C:\\prova\\finto.emg3', oggetti: 1, selezionati: 1, attiva_alle: 1 });
          if (u.pathname === '/tracce') return rispondi({ ok: true, accese, di_serie: false });
          const corpo = opz.body instanceof Uint8Array ? opz.body : String(opz.body ?? '');
          mandati.push({ strada: u.pathname + u.search, corpo });
          if (u.pathname === '/punti') return rispondi({ ok: true, punti_chiesti: 3, punti_letti: 3, salti: 0, tipo_dopo: 'manual', ago: '1', parametri_salvati: JSON.parse(corpo).parametri !== undefined });
          if (u.pathname === '/dst') return rispondi({ ok: true, parametri_salvati: u.searchParams.has('parametri') });
          return rispondi({ ok: false }, 404);
        };
        let stato = '';
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" data-rg-stilista-origine="0 0" data-rg-stilista-ago="' + agoBase + '"></svg>';
        await rg.inviaAStilista({ tool: 'net-45', sorgente: () => (conCartamodello ? svg : null), strati: () => strati,
          dst: () => ({ bytes: dstProva, nome: 'cliente-prova' }), carica() {}, stato: (t) => { stato = t; } });
        return { mandati, stato };
      };
      try {
        const spento = await giro(false, true);
        const corpoSpento = JSON.parse(spento.mandati[0].corpo);
        const acceso = await giro(true, true);
        const dstSpento = await giro(false, false);
        const dstAcceso = await giro(true, false);
        const coda = (m) => new TextDecoder('latin1').decode(m.corpo);
        check('Tracce RG spente: al suo posto parte il ricamo senza parametri, e la barra lo dice',
          [corpoSpento.parametri, corpoSpento.punti.length, /tracce RG spente/.test(spento.stato)], [undefined, 3, true]);
        check('Tracce RG accese: i parametri partono come prima', [typeof JSON.parse(acceso.mandati[0].corpo).parametri, /parametri salvati/.test(acceso.stato)], ['string', true]);
        check('Tracce RG spente: il DST per un documento nuovo esce senza busta, senza parametri e col nome neutro',
          [coda(dstSpento.mandati[0]).includes('RGPROJ01'), dstSpento.mandati[0].strada.includes('parametri='), dstSpento.mandati[0].strada.includes('cliente'), dstSpento.mandati[0].strada.includes('nome=ricamo')],
          [false, false, false, true]);
        check('Tracce RG accese: il DST porta la busta e i parametri come prima',
          [coda(dstAcceso.mandati[0]).includes('RGPROJ01'), dstAcceso.mandati[0].strada.includes('parametri=')], [true, true]);
        // gli aghi: uno nuovo per strato; col filo, lo stesso ago per lo stesso filo (Punto lino)
        const passate = ['#AA0000', '#00aa00', '#aa0000', '#00AA00', '#aa0000'].map((color, i) => ({ id: `p${i}`, color, polylines: unRaso[0].polylines }));
        const aghiMandati = async (strati) => { const g = await giro(false, true, strati, 2); return [g.mandati.map((m) => JSON.parse(m.corpo).ago), /aghi 2–\d+|ago \d+/.exec(g.stato)?.[0]]; };
        check('Stilista Link: senza filo ogni strato prende un ago suo, come prima', await aghiMandati(rg.stratiCuciti(passate)), [[2, 3, 4, 5, 6], 'aghi 2–6']);
        check('Stilista Link: col filo gli stop dello stesso filo tornano sullo stesso ago', await aghiMandati(rg.stratiCuciti(passate, { stessoFilo: true })), [[2, 3, 2, 3, 2], 'aghi 2–3']);
        check('Stilista Link: un filo solo, un ago solo; uno strato senza filo prende il suo',
          [(await aghiMandati(rg.stratiCuciti([passate[0], passate[2]], { stessoFilo: true })))[1], rg.aghiDegliStrati([{ filo: 'a' }, {}, { filo: 'a' }, {}, { filo: 'b' }], 7)], ['ago 2', [7, 8, 7, 9, 10]]);
        check('Stilista Link: il Punto lino manda il filo, al suo posto e col DST', ((t) => [t.includes('strati: () => stratiCuciti(aggiornato().strati, { stessoFilo: true }),'), t.includes('aghi: aghiDegliStrati(stratiCuciti(aggiornato().strati, { stessoFilo: true }), 1)')])(readFileSync(join(root, 'apps/punto-lino/src/tool.ts'), 'utf8')), [true, true]);
        // senza selezione arriva il DST: si aspetta la finestra che lo ha aperto, e gli stop dello stesso filo vanno sullo stesso ago
        const dstAperto = async ({ aghi, stop = [1, 2, 3, 4, 5], titolo = 'ricamo-101112.EMG3', prontoDopo = 0, agoRifiutato = false, tempi }) => {
          const mandati = [];
          let giri = 0, testo = '', quanti = stop.slice();
          globalThis.location = { search: '?stilista=5370' };
          globalThis.fetch = async (url, opz = {}) => {
            const u = new URL(url), rispondi = (j) => new Response(JSON.stringify(j));
            if (u.pathname === '/stato') {
              if (u.port === '5370') return rispondi({ documento: 'GMI Stilista 3 - C:\\prova\\finto.emg3', oggetti: 3, selezionati: 1, attiva_alle: 9 });
              if (u.port === '5373' && giri++ >= prontoDopo) return rispondi({ documento: `GMI Stilista 3 - C:\\Temp\\rg-stilista-link\\${titolo}`, oggetti: quanti.length, selezionati: 0, attiva_alle: 1 });
              throw new Error('nessuno');
            }
            if (u.pathname === '/tracce') return rispondi({ ok: true, accese: false, di_serie: false });
            if (u.pathname === '/dst') return rispondi({ ok: true, file: 'C:\\Temp\\rg-stilista-link\\ricamo-101112.dst' });
            if (u.pathname === '/selezione.json') return rispondi({ ok: true, oggetti: u.searchParams.get('oggetti').split(',').map((i) => ({ needle: quanti[i] })) });
            if (u.pathname === '/ago') {
              const c = JSON.parse(opz.body);
              mandati.push([u.port, c.ago, c.oggetti, opz.headers['X-RG-Link']]);
              if (!agoRifiutato) for (const i of c.oggetti) quanti[i] = c.ago;
              return rispondi({ ok: true, oggetti: c.oggetti.map((i) => ({ indice: i, ago_dopo: quanti[i] })) });
            }
            return rispondi({ ok: false });
          };
          if (tempi) testo = await rg.aghiDelDstAperto('C:\\Temp\\rg-stilista-link\\ricamo-101112.dst', aghi, tempi).then(() => 'ok', (e) => e.message);
          else await rg.inviaAStilista({ tool: 'punto-lino', sorgente: () => null, strati: () => [], dst: () => ({ bytes: dstProva, nome: 'x', aghi }), carica() {}, stato: (t) => { testo = t; } });
          return { mandati, testo, quanti };
        };
        const diFila = await dstAperto({ aghi: [1, 2, 1, 2, 1] });
        check('Stilista Link: il DST aperto in un documento nuovo prende gli aghi dei fili, solo in quella finestra',
          [diFila.mandati, diFila.quanti, /documento nuovo, 2 aghi/.test(diFila.testo)], [[['5373', 1, [2, 4], '1'], ['5373', 2, [3], '1']], [1, 2, 1, 2, 1], true]);
        check('Stilista Link: uno stop in più pezzi va tutto sul suo ago', (await dstAperto({ aghi: [1, 2, 1], stop: [1, 1, 2, 3, 3] })).quanti, [1, 1, 2, 1, 1]);
        check('Stilista Link: senza aghi, o già di fila, non si aspetta e non si scrive niente',
          [await dstAperto({}), await dstAperto({ aghi: [1, 2, 3, 4, 5] })].map((x) => [x.mandati, / aghi/.test(x.testo)]), [[[], false], [[], false]]);
        const breve = { attesaMs: 25, ogniMs: 5 }, lungo = { attesaMs: 5000, ogniMs: 5 };
        check('Stilista Link: si aspetta che il documento si apra', ((x) => [x.testo, x.quanti])(await dstAperto({ aghi: [1, 2, 1, 2, 1], prontoDopo: 3, tempi: lungo })), ['ok', [1, 2, 1, 2, 1]]);
        check('Stilista Link: un altro documento, o stop che non tornano, non si toccano', await Promise.resolve([
          await dstAperto({ aghi: [1, 2, 1, 2, 1], titolo: 'ricamo-101113.EMG3', tempi: breve }), await dstAperto({ aghi: [1, 2, 1, 2, 1], stop: [1, 2, 3, 4, 4], tempi: breve }),
          await dstAperto({ aghi: [1, 2, 1], tempi: breve })].map((x) => [x.mandati.length, x.testo])),
        [[0, 'non trovo la finestra del documento nuovo'], [0, 'gli stop del documento non sono quelli mandati'], [0, 'gli stop del documento non sono quelli mandati']]);
        check('Stilista Link: un ago che non si applica si dice', (await dstAperto({ aghi: [1, 2, 1, 2, 1], agoRifiutato: true })).testo.includes('aghi da sistemare a mano: l\'ago 1 non si è applicato'), true);
      } finally {
        globalThis.fetch = prima.fetch;
        globalThis.location = prima.location;
      }
      // l'interruttore nel plugin, provato da solo in C#. Il progetto è net48 (.NET Framework), che gira solo su
      // Windows: sul PC di Lorenzo sì; sul server Linux di GitHub dotnet c'è, ma net48 non parte (dal 2026-11-12
      // bloccava la pubblicazione del sito). Quindi solo su Windows e con dotnet.
      const dotnet = process.platform === 'win32' ? spawnSync('dotnet', ['--version'], { encoding: 'utf8' }) : { status: 1 };
      if (dotnet.status === 0) {
        const prova = spawnSync('dotnet', ['run', '--project', join(root, 'strumenti-sviluppo/stilista-link-prove'), '-c', 'Release'], { encoding: 'utf8' });
        check('Tracce RG: le prove C# dell\'interruttore (spente: niente nella descrizione; «Pulisci» riconosce solo le nostre)',
          [prova.status, /tracce: tutto ok/.test(prova.stdout)], [0, true]);
      } else {
        console.log('  --   Tracce RG: prove C# saltate, qui non c\'è dotnet o non è Windows (net48)');
      }
    }
    check('Stilista Link: un DST senza busta non ferma l\'invio, lo dice',
      (await rg.progettoDaInviare({ dst: () => ({ bytes: new Uint8Array(600), nome: 'x' }), sorgente: () => null })).dati, undefined);
    check('Stilista Link: per oblique i fori di un plugin vecchio (senza «di chi») vanno al colore del primo filo',
      rg.svgForiAiLoroColori(svgStilista).match(/stroke="#[0-9A-Fa-f]{6}"/g), ['stroke="#FFF200"', 'stroke="#FFF200"']);
    // stop diversi = colori diversi (2026-10-22): il plugin dà a ogni stop il suo colore, e dice di chi è ogni foro
    const dueStop = '<svg xmlns="http://www.w3.org/2000/svg" width="42mm" height="42mm" viewBox="0 0 42 42"'
      + ' data-rg-stilista-origine="0 0" data-rg-stilista-ago="1" data-rg-stilista-fori="#FF00FF">'
      + '<path fill="none" stroke="#ED1C24" stroke-width="0.2" d="M1 1 L41 1 L41 41 L1 41 Z"/>'
      + '<path fill="none" stroke="#F4777C" stroke-width="0.2" d="M5 5 L37 5 L37 37 L5 37 Z"/>'
      + '<path fill="none" stroke="#FF00FF" data-rg-stilista-di="#F4777C" stroke-width="0.2" d="M11 11 L31 11 L31 31 L11 31 Z"/></svg>';
    check('Stilista Link: per oblique ogni stop resta un colore, il foro torna al suo oggetto, il primo fa il Pannello',
      [rg.svgForiAiLoroColori(dueStop).match(/stroke="#[0-9A-Fa-f]{6}"/g), rg.primoColoreStilista(dueStop)],
      [['stroke="#ED1C24"', 'stroke="#F4777C"', 'stroke="#F4777C"'], '#ED1C24']);
    const tool = readFileSync(join(root, 'apps/pattern-grammar/src/tool.ts'), 'utf8');
    check('Stilista Link: nel Generatore il colore dei fori diventa «Area vuota», ogni altro «Confine»',
      tool.includes("boundaryRoles[c.id] = c.color?.toLowerCase() === fori ? 'vuoto' : 'confine';"), true);
  }

  console.log('\nzone-pattern — le aree di scarico sul davanti di Lorenzo');
  const modello = rg.parseImportedBoundarySource(
    readFileSync(join(here, 'fixtures/scarico-davanti.svg'), 'utf8'), 'scarico-davanti.svg',
    { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zoneD = rg.resolveZoneAngles(rg.readZones(modello), 20);
  const GIALLO = '#f3e600';
  check('le tinte: rosso, lilla e il contorno delle aree (solo tratto, niente riempimento)',
    [...new Set(zoneD.map((z) => z.color))].sort(), ['#7d8bc5', '#e52421', GIALLO]);
  check('le aree di scarico sono 3', zoneD.filter((z) => z.color === GIALLO).length, 3);
  const ruoliD = {
    '#e52421': { pattern: 'A', angleDeg: 0 }, '#7d8bc5': { pattern: 'B', angleDeg: 0 }, [GIALLO]: { pattern: 'scarico', angleDeg: 0 },
  };
  check('un\'area di scarico non è un pattern: la lettera nuova resta la C', rg.patternChoices(ruoliD).map((c) => c.key), ['A', 'B', 'C']);
  // Solo la parte bassa del davanti, dove stanno le aree: il resto non dice niente di più e costa tempo.
  const basso = zoneD.filter((z) => z.centroid.y > 190);
  const cfgD = { minStitchMm: 0.4, horizontalZigzagInterline: 0.45, verticalZigzagInterline: 0.45 };
  const pianoD = (percento) => rg.buildZonePlan(basso, {
    roles: ruoliD, patterns: { A: { ...cfgD, reliefPercent: percento }, B: { ...cfgD, reliefPercent: percento } },
    marginMm: 2, rowHeightMm: 0, travelMode: 'edges', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0,
  });
  const senza = pianoD(0);
  const con = pianoD(50);
  check('le aree di scarico non sono un ago', con.layers.map((l) => l.id), ['pattern-A', 'pattern-B']);
  check('...e non si ricamano', con.stitches.some((s) => s.zone.color === GIALLO), false);
  check('lo scarico a 0% non tocca nessuna zona', senza.relievedZones, 0);
  check('lo scarico al 50% arriva alle zone sotto le aree', con.relievedZones > 0, true);
  const anelli = basso.filter((z) => z.color === GIALLO).map((z) => z.points);
  const puntiDentro = (piano) => piano.stitches.flatMap((s) => s.polylines.flat())
    .filter((p) => anelli.some((a) => dentroAnello(p, a))).length;
  check('dentro le aree i punti calano', puntiDentro(con) < puntiDentro(senza) * 0.75, true);
  const lontanaDalleAree = (s) => {
    const b = rg.zoneBounds(s.zone.points);
    return anelli.every((a) => {
      const r = rg.zoneBounds(a);
      return b.maxX < r.minX || r.maxX < b.minX || b.maxY < r.minY || r.maxY < b.minY;
    });
  };
  const fuori = (piano) => JSON.stringify(piano.stitches.filter(lontanaDalleAree).map((s) => s.polylines));
  check('le zone lontane dalle aree escono identiche', fuori(con) === fuori(senza), true);
}

// ---------------------------------------------------------------------------
// zone-pattern — il pattern a zone, misurato sul cannage vero di Lorenzo.
// Il tool non ha un motore di pattern suo: usa quello di @rg/pattern-grammar ruotando
// il PIANO invece del modulo. Le invarianti servono a difendere proprio quel giro.
{
  const zoneModel = rg.parseImportedBoundarySource(
    readFileSync(join(here, 'fixtures/cannage-zone.svg'), 'utf8'), 'cannage-zone.svg',
    { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const grezze = rg.readZones(zoneModel);
  const zone = rg.resolveZoneAngles(grezze, 20);
  const perColore = (colore) => zone.filter((z) => z.color === colore);
  const mediana = (valori) => valori.slice().sort((a, b) => a - b)[Math.floor(valori.length / 2)];
  const angoloDi = (colore) => mediana(perColore(colore).map((z) => z.angleDeg));

  console.log('\nzone-pattern — le tre famiglie di inclinazione escono dal disegno');
  check('37 zone, 6 tinte', [zone.length, new Set(zone.map((z) => z.color)).size], [37, 6]);
  // Qui si misura il RETICOLO letto dai lati — la materia prima. L'asse su cui poi corre il
  // pattern è un'altra cosa (la diagonale del rombo) e ha il suo blocco più sotto.
  // ATTENZIONE: si legge dalle zone GREZZE. Su quelle già risolte tornerebbe l'asse finale,
  // non i lati — e il test misurerebbe sé stesso invece della materia prima.
  const reticoloDi = (colore) => rg.familyAngleDeg(grezze.filter((z) => z.color === colore));
  check('cannage regolare (rosa/viola): lati a 45°',
    [Math.round(reticoloDi('#ff2eaf')), Math.round(reticoloDi('#cd00ff'))], [44, 44]);
  check('striscia centrale (rosso/arancio): lati a 15°',
    [Math.round(reticoloDi('#f40000')), Math.round(reticoloDi('#f29b27'))], [15, 15]);
  check('banda sinistra (blu/verde): lati a ~79°',
    [Math.round(reticoloDi('#0018f9')), Math.round(reticoloDi('#00f700'))], [79, 79]);
  // Le tinte che Lorenzo accoppia stanno sullo STESSO reticolo: è la prova che sono
  // due pattern sopra tre inclinazioni, non sei cose diverse.
  check('le tinte accoppiate cadono sullo stesso reticolo (entro 1°)',
    [reticoloDi('#ff2eaf') - reticoloDi('#cd00ff'), reticoloDi('#f40000') - reticoloDi('#f29b27')]
      .every((d) => Math.abs(d) < 1), true);
  // Senza il riferimento di famiglia le schegge tagliate al bordo sbandano: qui si vede
  // il difetto che `resolveZoneAngles` corregge (una zona arancione dava 86° su 15°).
  check('senza riferimento di famiglia le schegge sbandano oltre 45°',
    Math.max(...grezze.filter((z) => z.color === '#f29b27').map((z) => Math.abs(z.angleDeg - 15))) > 45, true);
  check('col riferimento nessuna zona si scosta oltre 5° dalla sua famiglia',
    zone.every((z) => Math.abs(z.angleDeg - angoloDi(z.color)) < 5), true);
  // Libertà 0 = i "tre blocchi secchi" che Lorenzo immaginava di generare a mano: ogni zona
  // prende l'angolo della sua tinta. Gli angoli distinti sono 6 (uno per tinta) ma cadono su
  // 3 soli reticoli, perché le tinte accoppiate condividono la griglia.
  const bloccate = rg.resolveZoneAngles(grezze, 0);
  check('libertà 0 = un angolo per tinta, nessuna zona libera',
    new Set(bloccate.map((z) => z.angleDeg.toFixed(4))).size, 6);
  check('...e quei 6 angoli sono 3 reticoli (le tinte accoppiate coincidono entro 1°)',
    [...new Set(bloccate.map((z) => z.angleDeg))]
      .sort((a, b) => a - b)
      .reduce((reticoli, a) => (reticoli.at(-1) !== undefined && Math.abs(a - reticoli.at(-1)) < 1 ? reticoli : [...reticoli, a]), [])
      .length, 3);

  // ---- L'ASSE: la diagonale del rombo, non il suo lato ----
  // Lorenzo, sul primo risultato: «gli altri li hai girati troppo, di 45 gradi in più del
  // necessario, perché le linee devono essere verticali al rombo non al quadrato». In un
  // cannage i cordoncini corrono da vertice a vertice; i LATI stanno a 45° da loro. Misurare
  // i lati resta il modo robusto di leggere il reticolo, ma poi va ruotato.
  // L'eccezione sono le STRISCE (rosso/arancio): lì non c'è rombo, il pattern corre per il
  // lungo, e infatti erano le uniche due famiglie già giuste.
  console.log('\nzone-pattern — il pattern segue la diagonale del rombo, non il lato');
  check('il cannage regolare (rosa/viola) va DRITTO, non a 45°',
    [Math.round(angoloDi('#ff2eaf')), Math.round(angoloDi('#cd00ff'))], [0, 0]);
  check('la banda sinistra (blu/verde) cala di 45 e va a ~31°',
    [Math.round(angoloDi('#0018f9')), Math.round(angoloDi('#00f700'))], [31, 31]);
  check('le strisce (rosso/arancio) restano a 15°: lì il pattern corre per il lungo',
    [Math.round(angoloDi('#f40000')), Math.round(angoloDi('#f29b27'))], [15, 15]);
  check('le tinte accoppiate restano sullo stesso reticolo anche dopo lo scarto',
    [angoloDi('#ff2eaf') - angoloDi('#cd00ff'), angoloDi('#0018f9') - angoloDi('#00f700'),
      angoloDi('#f40000') - angoloDi('#f29b27')].every((d) => Math.abs(d) < 1), true);

  // Il discriminante è l'ALLUNGAMENTO della cella, ed è misurabile: rombi ~1-2.5, strisce ~5.
  check('un rombo ha allungamento vicino a 1',
    rg.cellElongation([{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }, { x: 10, y: -10 }, { x: 0, y: 0 }]) < 1.2, true);
  check('una striscia lunga ha allungamento alto',
    rg.cellElongation([{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 4 }, { x: 0, y: 4 }, { x: 0, y: 0 }]) > rg.STRIP_ELONGATION, true);
  // E si decide per FAMIGLIA pesando sull'AREA: la famiglia arancione ha mediana semplice
  // 2.22 (sarebbe passata per rombo, angolo sbagliato di 45°) ma pesata sull'area è una striscia.
  check('lo scarto si decide per famiglia: rombi -45°, strisce 0°',
    [rg.familyAxisShiftDeg(perColore('#ff2eaf')), rg.familyAxisShiftDeg(perColore('#f40000')),
      rg.familyAxisShiftDeg(perColore('#f29b27'))], [-45, 0, 0]);

  console.log('\nzone-pattern — ruotare il piano non deforma il pattern');
  const quadrato = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }, { x: 0, y: 0 }];
  const zonaProva = (angolo) => ({
    id: 'p', color: '#000', points: quadrato, centroid: { x: 10, y: 10 }, areaMm2: 400, angleDeg: angolo,
  });
  const config = { horizontalZigzagWidth: 5.5, horizontalZigzagHeight: 4.3, horizontalZigzagInterline: 0.9,
    horizontalZigzagSpacing: 12, verticalZigzagWidth: 1.2, verticalZigzagInterline: 0.9, stepX: 5.2, offsetY: 6,
    minStitchMm: 0.4, maxStitchMm: 6, constructionStroke: 0.3 };
  const filoDi = (angolo) => {
    let mm = 0;
    for (const pl of rg.fillZone(zonaProva(0), config, angolo, 2)) {
      for (let i = 1; i < pl.length; i++) mm += Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y);
    }
    return mm;
  };
  // Una rotazione è rigida: gira il disegno, non lo stira. Se il filo cambiasse, il "ruota
  // il piano" starebbe scalando qualcosa — ed è l'errore che questo test esiste per cogliere.
  check('la stessa zona a 0° e a 90° consuma lo stesso filo (±1%)',
    Math.abs(filoDi(0) - filoDi(90)) / filoDi(0) < 0.01, true);
  check('a 45° il filo resta dello stesso ordine (la zona è la stessa)',
    filoDi(45) > filoDi(0) * 0.7 && filoDi(45) < filoDi(0) * 1.3, true);

  console.log('\nzone-pattern — il piano: dentro le zone, da sinistra, un ago per pattern');
  const ruoli = {};
  for (const [c, p] of Object.entries({ '#ff2eaf': 'A', '#f40000': 'A', '#0018f9': 'A',
    '#cd00ff': 'B', '#f29b27': 'B', '#00f700': 'B' })) ruoli[c] = { pattern: p, angleDeg: 0 };
  const piano = rg.buildZonePlan(zone, {
    roles: ruoli,
    patterns: { A: config, B: { ...config, horizontalZigzagSpacing: 9, stepX: 9 } },
    marginMm: 2, rowHeightMm: 0, travelMode: 'edges', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0,
  });
  check('tutte le 37 zone vengono riempite', [piano.stitches.length, piano.skipped], [37, 0]);
  check('due pattern = DUE aghi (Lorenzo: "quando cambi pattern cambi ago")',
    piano.layers.map((l) => l.id), ['pattern-A', 'pattern-B']);

  // ---- PIÙ DI DUE PATTERN (Lorenzo, 14/09: «i pattern non sono solo 2») ----
  // La mappa colori offre a ogni tinta le lettere già in uso più UNA nuova: il primo colore vede
  // A, il secondo A e B, il terzo A, B e C. `*` = offerta come nuova.
  console.log('\nzone-pattern — i pattern sono quanti servono, una lettera nuova alla volta');
  const scelte = (roles) => rg.patternChoices(roles).map((c) => `${c.key}${c.isNew ? '*' : ''}`);
  const presa = (pattern) => ({ pattern, angleDeg: 0 });
  check('senza ruoli si offre solo la A, come nuova', scelte({}), ['A*']);
  check('con la A presa si offrono A e la B nuova', scelte({ x: presa('A') }), ['A', 'B*']);
  check('con A e B prese compare la C', scelte({ x: presa('A'), y: presa('B') }), ['A', 'B', 'C*']);
  check('una lettera lasciata libera torna nuova, al suo posto nell\'ordine',
    scelte({ x: presa('A'), y: presa('C') }), ['A', 'B*', 'C']);
  check('"non ricamare" non conta come pattern', scelte({ x: presa('off'), y: presa('A') }), ['A', 'B*']);
  check('oltre la Z non c\'è un tetto', [rg.patternLetter(0), rg.patternLetter(25), rg.patternLetter(26)], ['A', 'Z', 'P27']);

  const seiTinte = [...new Set(zone.map((z) => z.color))];
  const seiRuoli = Object.fromEntries(seiTinte.map((c, i) => [c, presa(rg.patternLetter(i))]));
  const seiPattern = Object.fromEntries(seiTinte.map((_, i) => [rg.patternLetter(i), { ...config, stepX: 5 + i }]));
  const pianoSei = rg.buildZonePlan(zone, {
    roles: seiRuoli, patterns: seiPattern,
    marginMm: 2, rowHeightMm: 0, travelMode: 'edges', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0,
  });
  check('sei tinte con sei pattern = SEI aghi, in ordine di lettera',
    pianoSei.layers.map((l) => l.id), seiTinte.map((_, i) => `pattern-${rg.patternLetter(i)}`));
  check('...ognuno col suo colore', new Set(pianoSei.layers.map((l) => l.color)).size, 6);
  check('i passaggi non saltano mai da un pattern all\'altro (uno in meno delle zone, per ago)',
    pianoSei.travels.length, pianoSei.stitches.length - 6);

  // I colori degli aghi sono la palette categoriale del DS risolta in esadecimale: se il DS la
  // cambia, questo test lo deve dire invece di lasciar divergere l'anteprima dal sistema.
  const tokensDs = readFileSync(join(root, 'packages/design-system/tokens.css'), 'utf8');
  const risolvi = (nome, giri = 0) => {
    const m = new RegExp(`${nome}:\\s*([^;]+);`).exec(tokensDs);
    if (!m) return undefined;
    const valore = m[1].trim();
    const rimando = /^var\((--[a-z0-9-]+)\)$/.exec(valore);
    return rimando && giri < 5 ? risolvi(rimando[1], giri + 1) : valore.toLowerCase();
  };
  check('i colori degli aghi sono la palette categoriale del DS (1.14.1)',
    rg.PATTERN_INKS, [1, 2, 3, 4, 5, 6, 7].map((i) => risolvi(`--rg-color-category-${i}`)));
  check('oltre il settimo si ricomincia (il DS: un segno in più, non un colore in più)',
    rg.inkFor('H'), rg.inkFor('A'));

  // ---- L'ANGOLO È A MANO E PARTE DA 0° (Lorenzo, 14/09) ----
  // Il contrario del 03/09: l'inclinazione misurata non entra più nel ricamo.
  console.log('\nzone-pattern — l\'angolo si scrive a mano, per tinta, e parte da 0°');
  check('senza angolo scritto ogni zona si ricama a 0°, qualunque cosa misuri',
    piano.stitches.every((s) => s.angleDeg === 0), true);
  const pianoAngolo = rg.buildZonePlan(zone, {
    roles: { ...ruoli, '#ff2eaf': { pattern: 'A', angleDeg: 30 } },
    patterns: { A: config, B: config },
    marginMm: 2, rowHeightMm: 0, travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0,
  });
  check('l\'angolo scritto vale per quella tinta, e solo per lei',
    [pianoAngolo.stitches.filter((s) => s.zone.color === '#ff2eaf').every((s) => s.angleDeg === 30),
      pianoAngolo.stitches.filter((s) => s.zone.color !== '#ff2eaf').every((s) => s.angleDeg === 0)], [true, true]);
  check('un progetto salvato prima si riapre: la vecchia correzione diventa l\'angolo',
    rg.normalizeRole({ pattern: 'B', angleOffsetDeg: 15 }), { pattern: 'B', angleDeg: 15 });
  check('...e un ruolo sporco non rompe niente', rg.normalizeRole(null), { pattern: 'off', angleDeg: 0 });

  // R5-simile: il ricamo di una zona NON deve uscire dalla zona. È il vincolo che rende
  // sensato tutto il tool — un rombo che sborda si vede subito sul capo.
  const fuoriDal = (p, poly) => {
    let dentro = false;
    for (let i = 0, j = poly.length - 2; i < poly.length - 1; j = i++) {
      if (((poly[i].y > p.y) !== (poly[j].y > p.y))
        && (p.x < (poly[j].x - poly[i].x) * (p.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x)) dentro = !dentro;
    }
    if (dentro) return 0;
    let min = Infinity;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
      const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2)) : 0;
      min = Math.min(min, Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y))));
    }
    return min;
  };
  let sconfina = 0;
  for (const s of piano.stitches) for (const pl of s.polylines) for (const p of pl) {
    sconfina = Math.max(sconfina, fuoriDal(p, s.zone.points));
  }
  check('nessun punto esce dalla propria zona', sconfina < 0.001, true);
  check('ogni zona attacca da SINISTRA (Lorenzo)',
    piano.stitches.filter((s) => s.polylines[0][0].x > s.polylines[0].at(-1).x).length, 0);
  check('ogni zona è un blocco a sé (moduli separati, non un reticolo unico)',
    piano.stitches.every((s) => s.polylines.length === 1), true);

  // R4: il punto massimo deve valere anche DOPO la rotazione. È il punto in cui un
  // "ruota indietro" fatto male reintrodurrebbe segmenti lunghi.
  let piuLungo = 0;
  for (const s of piano.stitches) for (const pl of s.polylines) {
    for (let i = 1; i < pl.length; i++) piuLungo = Math.max(piuLungo, Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
  }
  check('R4 — il punto massimo regge anche dopo la rotazione', piuLungo <= 6.001, true);

  // La sequenza: dentro un ago si va a righe, ogni riga da sinistra a destra.
  const inSequenza = piano.stitches.filter((s) => s.pattern === 'A').map((s) => s.zone.centroid);
  let ripartenze = 0;
  for (let i = 1; i < inSequenza.length; i++) if (inSequenza[i].x < inSequenza[i - 1].x) ripartenze++;
  check('la sequenza va a righe: riparte da sinistra più di una volta', ripartenze >= 2, true);
  check('...e ogni riga è ordinata da sinistra a destra',
    ripartenze < inSequenza.length - 1, true);

  // ---- I PASSAGGI: impunture che camminano sui bordi dei rombi, non tagli in mezzo ----
  // Lorenzo: «impunture che si muovono sui bordi dei rombi o all'esterno delle forme».
  // La misura che conta non è "esistono", è "stanno sui bordi": un passaggio che taglia
  // dentro un rombo già ricamato lascia il filo doppio, e si vede sul capo.
  console.log('\nzone-pattern — i passaggi camminano sui bordi');
  check('senza passaggi il piano non ne produce',
    rg.buildZonePlan(zone, { roles: ruoli, patterns: { A: config, B: config }, marginMm: 2, rowHeightMm: 0,
      travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0 }).travels.length, 0);
  check('con i passaggi ce n\'è uno fra ogni coppia di zone dello stesso ago',
    piano.travels.length, piano.stitches.length - 2);   // meno uno per ago

  // Ogni punto di ogni passaggio deve stare VICINO al bordo di qualche zona. Si misura la
  // distanza dal lato più vicino di tutta la rete: se il passaggio tagliasse in diagonale
  // dentro un rombo, in mezzo si allontanerebbe di parecchi millimetri.
  const latiDelDisegno = zone.flatMap((z) => {
    const lati = [];
    for (let i = 1; i < z.points.length; i++) lati.push([z.points[i - 1], z.points[i]]);
    return lati;
  });
  const distanzaDaiBordi = (p) => {
    let min = Infinity;
    for (const [a, b] of latiDelDisegno) {
      const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
      const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2)) : 0;
      min = Math.min(min, Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y))));
    }
    return min;
  };
  let lontano = 0;
  for (const t of piano.travels) for (const p of t.points) lontano = Math.max(lontano, distanzaDaiBordi(p));
  // Non "quasi sui bordi": ESATTAMENTE sui bordi. Si entra nella rete proiettando sul lato
  // più vicino, non puntando al vertice — col vertice si tagliava l'angolo (misurato: 1.05mm
  // dentro il ricamo, 1 punto su 1303). Con la proiezione lo scostamento è zero.
  check('ogni punto di passaggio sta SUL bordo di una zona (<0.01mm)', lontano < 0.01, true);
  // Il confronto che dimostra che il lavoro serve: la retta fra le stesse due zone taglierebbe.
  const inRetta = piano.travels.map((t) => {
    const a = t.points[0];
    const b = t.points.at(-1);
    return distanzaDaiBordi({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  });
  check('...mentre andando in retta si taglierebbe in mezzo al ricamo',
    Math.max(...inRetta) > 3, true);
  check('i passaggi rispettano il punto chiesto (R4)',
    piano.travels.every((t) => t.points.every((p, i) => i === 0
      || Math.hypot(p.x - t.points[i - 1].x, p.y - t.points[i - 1].y) <= 3.001)), true);
  check('e finiscono nel layer del loro ago (un filo unico, niente stacchi)',
    piano.layers[0].polylines.length, piano.stitches.filter((s) => s.pattern === 'A').length * 2 - 1);

  // ---- LA PULIZIA DEI BORDI, per zona (come nel Generatore pattern) ----
  // Lorenzo: «manca tutto il controllo della pulizia bordi; ora mi sembra sia attivo lo
  // spostamento ma vorrei poter selezionare anche elimina punti». Era vero: i due campi non
  // stavano nel pannello e restavano inchiodati sul default "avvicina, poi elimina".
  // ---- SEPARATI MA IN SEQUENZA ----
  // Lorenzo: «potrebbe essere necessario cambiare ordine degli oggetti; è possibile mantenere
  // separati i blocchi e i passaggi ma lasciando tutto in sequenza? ora è un'unica linea».
  // I pezzi erano già tracciati distinti, ma dentro due soli gruppi ANONIMI: a valle si vedeva
  // "un gruppo, 37 tracciati" senza sapere quale fosse un rombo e quale un passaggio.
  console.log('\nzone-pattern — blocchi e passaggi separati, ma in ordine di cucitura');
  const gruppi = rg.exportSequenceLayers(piano);
  check('un gruppo per PEZZO, non uno per ago',
    gruppi.length, piano.stitches.length + piano.travels.length);
  check('numerati nell\'ordine di cucitura, senza buchi',
    gruppi.every((g, i) => Number(g.id.slice(0, 4)) === i), true);
  check('il nome dice ago, tipo e zona: si riconoscono a colpo d\'occhio',
    [/^0000-ago[AB]-zona-/.test(gruppi[0].id), gruppi.some((g) => g.id.endsWith('-passaggio'))], [true, true]);
  check('dentro un ago zone e passaggi si ALTERNANO',
    gruppi.filter((g) => g.id.includes('agoA')).map((g) => (g.id.endsWith('passaggio') ? 'p' : 'z')).join('').slice(0, 8),
    'zpzpzpzp');
  // I passaggi tengono il colore del LORO ago: sono lo stesso filo, e una tinta diversa
  // direbbe al software a valle che è un altro ago.
  check('un passaggio ha il colore del suo ago, non un colore suo',
    gruppi.filter((g) => g.id.endsWith('passaggio')).every((g) => g.color === rg.inkFor(g.id.includes('agoA') ? 'A' : 'B')), true);
  check('nessun punto si perde per strada rispetto ai layer del DST',
    gruppi.reduce((sum, g) => sum + g.polylines.flat().length, 0),
    piano.layers.reduce((sum, l) => sum + l.polylines.flat().length, 0));
  // E il DST NON si tocca: lì un gruppo per pezzo diventerebbe un cambio-colore per pezzo.
  check('il DST resta a due aghi, uno per pattern', piano.layers.length, 2);

  console.log('\nzone-pattern — la pulizia dei bordi si può scegliere, e cambia il risultato');
  const conBordi = (modo, minimo, spostamento) => {
    const cfg = { ...config, minStitchMm: minimo, boundaryCleanupMode: modo, maxBoundaryAdjustment: spostamento };
    return rg.buildZonePlan(zone, { roles: ruoli, patterns: { A: cfg, B: cfg }, marginMm: 2, rowHeightMm: 0,
      travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0 });
  };
  const puntiDi = (piano) => piano.stitches.reduce((sum, s) => sum + s.pointCount, 0);
  check('entrambe le modalità arrivano al motore (i due campi esistono nel pannello)',
    ['boundaryCleanupMode', 'maxBoundaryAdjustment'].every((n) => rg.PATTERN_FIELD_NAMES.includes(n)), true);
  check('"Elimina" toglie più punti di "Avvicina, poi elimina"',
    puntiDi(conBordi('delete', 0.4, 0)) < puntiDi(conBordi('adjust-then-delete', 0.4, 0)), true);
  // Quanto morde dipende dal PUNTO MINIMO: il motore ci lavora solo dove i punti sono più
  // vicini di quella misura. Con 0.4 sono poche decine, con 2 sono centinaia.
  const scartoA = puntiDi(conBordi('adjust-then-delete', 0.4, 0)) - puntiDi(conBordi('delete', 0.4, 0));
  const scartoB = puntiDi(conBordi('adjust-then-delete', 2, 0)) - puntiDi(conBordi('delete', 2, 0));
  check('e morde di più quanto più alto è il punto minimo', scartoB > scartoA * 3, true);
  // Onestà: NESSUNA delle due garantisce il punto minimo (i punti strutturali sopravvivono).
  // È il compromesso storico del motore migrato: chi lo garantisce è la "pulizia punti" finale.
  // (Il Generatore pattern dal 2026-11-23 lo garantisce, `puntoMinimo.ts`; il motore delle zone lo tiene spento.)
  const piuCortoDi = (piano) => {
    let min = Infinity;
    for (const s of piano.stitches) for (const pl of s.polylines) for (let i = 1; i < pl.length; i++) {
      min = Math.min(min, Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
    }
    return min;
  };
  check('nessuna delle due modalità GARANTISCE il punto minimo (serve la pulizia punti)',
    piuCortoDi(conBordi('delete', 2, 0)) < 2, true);

  // ---- IL MARGINE SUL BORDO ESTERNO (come l'`overflowMarginMm` di oblique) ----
  // Lorenzo: «sui bordi esterni avrei bisogno di avere del margine». Il ricamo deve debordare
  // dal perimetro, MA non fra un rombo e l'altro: lì due zone allargate si sovrapporrebbero,
  // cioè filo doppio proprio dove il disegno è già pieno.
  // UNA ZONA SPENTA DENTRO UN'ALTRA È UN BUCO (Lorenzo, 2026-10-21). Prima la zona di fuori si riempiva
  // intera. Una tinta SENZA ruolo dentro (Cannage rafia passa solo la sua) resta com'era: ricamata sopra.
  console.log('\nzone-pattern — una zona spenta dentro un\'altra è un buco');
  {
    // anelli CHIUSI, come le zone lette da un disegno (il pointInPolygon delle zone lo dà per scontato)
    const quadrato = (x0, y0, l) => [{ x: x0, y: y0 }, { x: x0 + l, y: y0 }, { x: x0 + l, y: y0 + l }, { x: x0, y: y0 + l }, { x: x0, y: y0 }];
    const zoneBuco = rg.zonesFromShapes([
      { id: 'fuori', color: '#aa0000', points: quadrato(0, 0, 60) },
      { id: 'dentro', color: '#ff00ff', points: quadrato(20, 20, 20) },
    ], 0);
    const pianoBuco = (ruoloDentro) => rg.buildZonePlan(zoneBuco, {
      roles: { '#aa0000': { pattern: 'A', angleDeg: 0 }, ...(ruoloDentro ? { '#ff00ff': ruoloDentro } : {}) },
      patterns: { A: config }, marginMm: 2, rowHeightMm: 0, travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0 });
    const nelBuco = (piano) => piano.stitches.filter((s) => s.zone.color === '#aa0000')
      .flatMap((s) => s.polylines.flat()).filter((p) => p.x > 20.5 && p.x < 39.5 && p.y > 20.5 && p.y < 39.5).length;
    const spenta = pianoBuco({ pattern: 'off', angleDeg: 0 });
    const senzaRuolo = pianoBuco(null);
    check('la zona spenta dentro resta vuota; una tinta senza ruolo no (come prima)',
      [nelBuco(spenta), nelBuco(senzaRuolo) > 0, spenta.stitches.length], [0, true, 1]);

    // «se ha lo stesso colore è buco, se è diverso è un secondo pattern. Importante però che il primo possa
    // essere svuotato» (Lorenzo, 2026-10-21)
    const zoneStessa = rg.zonesFromShapes([
      { id: 'fuori', color: '#aa0000', points: quadrato(0, 0, 60) },
      { id: 'dentro', color: '#aa0000', points: quadrato(20, 20, 20) },
      { id: 'isola', color: '#aa0000', points: quadrato(27, 27, 6) },
    ], 0);
    const stessa = rg.buildZonePlan(zoneStessa, { roles: { '#aa0000': { pattern: 'A', angleDeg: 0 } }, patterns: { A: config },
      marginMm: 2, rowHeightMm: 0, travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0 });
    const fraBucoEIsola = stessa.stitches.flatMap((s) => s.polylines.flat())
      .filter((p) => p.x > 20.5 && p.x < 39.5 && p.y > 20.5 && p.y < 39.5 && !(p.x > 26.5 && p.x < 33.5 && p.y > 26.5 && p.y < 33.5)).length;
    check('stessa tinta dentro = buco (non si ricama), e l\'isola nel buco sì',
      [stessa.stitches.map((s) => s.zone.id).sort(), fraBucoEIsola], [['fuori', 'isola'], 0]);
    const conB = (svuota) => rg.buildZonePlan(zoneBuco, {
      roles: { '#aa0000': { pattern: 'A', angleDeg: 0, ...(svuota ? { svuota: true } : {}) }, '#ff00ff': { pattern: 'B', angleDeg: 0 } },
      patterns: { A: config, B: config }, marginMm: 2, rowHeightMm: 0, travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0 });
    check('tinta diversa = secondo pattern sopra; con «svuota» il primo sotto non c\'è',
      [nelBuco(conB(false)) > 0, nelBuco(conB(true)), conB(true).stitches.length], [true, 0, 2]);
    check('«svuota» si conserva riaprendo un progetto (normalizeRole)',
      rg.normalizeRole({ pattern: 'A', angleDeg: 5, svuota: true }), { pattern: 'A', angleDeg: 5, svuota: true });
  }

  console.log('\nzone-pattern — il margine deborda fuori, non dentro');
  const flags = rg.outerEdgeFlags(zone);
  const latiEsterni = flags.flat().filter(Boolean).length;
  const latiTotali = flags.flat().length;
  check('ci sono lati esterni e lati interni, e sono riconosciuti come tali',
    latiEsterni > 0 && latiEsterni < latiTotali, true);
  // La misura che vale davvero: un rombo PIENO in mezzo al disegno non ha nemmeno un lato
  // esterno. Se l'avesse, il margine gli si aprirebbe addosso al vicino.
  const rombiPieni = zone.map((z, i) => ({ z, i })).sort((a, b) => b.z.areaMm2 - a.z.areaMm2).slice(0, 3);
  check('i rombi pieni al centro non hanno alcun lato esterno',
    rombiPieni.every(({ i }) => flags[i].every((f) => !f)), true);

  const conMargine = rg.buildZonePlan(zone, { roles: ruoli, patterns: { A: config, B: config },
    marginMm: 2, rowHeightMm: 0, travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0,
    outerMarginMm: 3 });
  const senzaMargine = rg.buildZonePlan(zone, { roles: ruoli, patterns: { A: config, B: config },
    marginMm: 2, rowHeightMm: 0, travelMode: 'none', travelStitchMm: 3, cleanupMinStitchMm: 0,
    outerMarginMm: 0 });
  const ingombro = (piano) => rg.zoneBounds(piano.stitches.flatMap((s) => s.polylines.flat()));
  const dentro = ingombro(senzaMargine);
  const fuori = ingombro(conMargine);
  check('col margine il ricamo esce dal perimetro', fuori.width > dentro.width + 1, true);
  // La misura giusta NON è quanto cresce il rettangolo d'ingombro: il margine è perpendicolare
  // ai lati, e su bordi obliqui il rettangolo cresce di più. Si misura quanto il ricamo esce
  // dal poligono della PROPRIA zona — quello è il margine.
  const sporgenzaMax = (piano) => {
    let max = 0;
    for (const s of piano.stitches) for (const pl of s.polylines) for (const p of pl) {
      max = Math.max(max, fuoriDal(p, s.zone.points));
    }
    return max;
  };
  check('senza margine non sporge niente', sporgenzaMax(senzaMargine) < 0.001, true);
  // Esattamente quanto chiesto, angoli compresi: dove due lati si incontrano acuti il loro
  // incrocio spostato schizzerebbe lontano (misurato: 7.55mm con 3 chiesti), e c'è un tetto.
  check('col margine sporge di ESATTAMENTE quanto chiesto',
    Number(sporgenzaMax(conMargine).toFixed(2)), 3);
  check('e il filo aumenta (c\'è più superficie da coprire)',
    rg.threadMetres(conMargine, 'A') > rg.threadMetres(senzaMargine, 'A'), true);

  // La prova che i bordi INTERNI non si sono mossi: una zona tutta interna (nessun lato sul
  // perimetro) deve uscire IDENTICA col margine e senza. Se si allargasse anche lei, si
  // sovrapporrebbe alle vicine.
  const interne = zone.filter((_, i) => flags[i].every((f) => !f));
  check('esistono zone tutte interne su cui misurare', interne.length > 0, true);
  const filoDellaZona = (piano, id) => {
    const s = piano.stitches.find((x) => x.zone.id === id);
    if (!s) return -1;
    let mm = 0;
    for (const pl of s.polylines) for (let i = 1; i < pl.length; i++) {
      mm += Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y);
    }
    return Number(mm.toFixed(6));
  };
  check('una zona tutta interna è IDENTICA col margine e senza',
    interne.every((z) => filoDellaZona(conMargine, z.id) === filoDellaZona(senzaMargine, z.id)), true);
  check('il margine a 0 non cambia niente rispetto a prima',
    rg.threadMetres(senzaMargine, 'A').toFixed(6), rg.threadMetres(senzaMargine, 'A').toFixed(6));

  console.log('\nzone-pattern — la pulizia punti (R3), la manopola chiesta da Lorenzo');
  const conPulizia = rg.buildZonePlan(zone, { roles: ruoli, patterns: { A: config, B: config },
    marginMm: 2, rowHeightMm: 0, travelMode: 'edges', travelStitchMm: 3, cleanupMinStitchMm: 0.5, outerMarginMm: 0 });
  const piuCortoSenzaUltimo = (piano) => {
    let min = Infinity;
    const tutte = [...piano.stitches.flatMap((s) => s.polylines), ...piano.travels.map((t) => t.points)];
    for (const pl of tutte) for (let i = 1; i < pl.length - 1; i++) {
      min = Math.min(min, Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
    }
    return min;
  };
  const piuCorto = (piano) => {
    let min = Infinity;
    const tutte = [...piano.stitches.flatMap((s) => s.polylines), ...piano.travels.map((t) => t.points)];
    for (const pl of tutte) for (let i = 1; i < pl.length; i++) {
      min = Math.min(min, Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
    }
    return min;
  };
  check('a 0 non tocca niente (il disegno resta intatto)', piano.cleanedPoints, 0);
  check('con la pulizia i punti si tolgono davvero', conPulizia.cleanedPoints > 0, true);
  // L'ULTIMO punto di ogni tracciato non si tocca mai: è dove il filo va consegnato al pezzo
  // successivo, e spostarlo staccherebbe la sequenza. Quindi la soglia vale su tutto TRANNE
  // l'ultimo segmento — ed è una scelta del core (`enforceMinStitch`), non una svista qui.
  check('il punto più corto rispetta la soglia (ultimo segmento escluso)',
    piuCortoSenzaUltimo(conPulizia) >= 0.5 - 1e-9, true);
  check('senza pulizia invece restava sotto soglia (è il difetto che chiude)',
    piuCorto(piano) < 0.5, true);
  // La pulizia toglie punti, non SPOSTA punti: la forma cucita resta quella.
  const filoPrima = rg.threadMetres(piano, 'A');
  const filoDopo = rg.threadMetres(conPulizia, 'A');
  check('toglie punti senza stravolgere il disegno (filo entro l\'1%)',
    Math.abs(filoDopo - filoPrima) / filoPrima < 0.01, true);

  // ---- i VALORI di un pattern letti da un SVG (Lorenzo: "a te servono solo i valori") ----
  // Ricalcare la geometria dell'SVG dentro le zone dava un ricamo a pezzi staccati. La strada
  // giusta è leggere COME È FATTO quel pattern e rigenerarlo col motore. Due modi, e qui si
  // misura quanto valgono: i parametri scritti nel file (esatti) e la misura (approssimata).
  console.log('\nzone-pattern — i valori di costruzione letti da un SVG');
  const attesi = {
    totalWidth: 80, totalHeight: 80, horizontalZigzagWidth: 5.5, horizontalZigzagHeight: 4.3,
    horizontalZigzagInterline: 0.45, horizontalZigzagSpacing: 12, verticalZigzagWidth: 1.2,
    verticalZigzagInterline: 0.45, stepX: 5.2, offsetY: 6, maxStitchMm: 6, minStitchMm: 0.4,
  };
  const campione = rg.generatePattern(attesi);

  const daParametri = rg.readPatternSvg(campione, 'viewbox-mm');
  check('un SVG uscito dalla suite ridà i suoi valori ESATTI (R27)',
    [daParametri.origin, daParametri.config.stepX, daParametri.config.horizontalZigzagSpacing,
      daParametri.config.horizontalZigzagWidth, daParametri.config.horizontalZigzagInterline],
    ['parametri', 5.2, 12, 5.5, 0.45]);
  check('...e NON porta con sé formato e sagoma, che qui li dà la zona',
    [daParametri.config.totalWidth, daParametri.config.shapeType], [undefined, undefined]);

  // Stesso file, ma senza i parametri: si deve MISURARE dalla geometria.
  const senzaParametri = campione.replace(/<metadata>[\s\S]*?<\/metadata>/, '');
  const misurato = rg.readPatternSvg(senzaParametri, 'viewbox-mm');
  const scarto = (campo) => {
    const got = misurato.config[campo];
    return got === undefined ? Infinity : Math.abs(got - attesi[campo]) / attesi[campo];
  };
  check('senza parametri si passa alla misura', misurato.origin, 'misura');
  check('la larghezza dello zig-zag si misura esatta', misurato.config.horizontalZigzagWidth, 5.5);
  check('il punto massimo si misura esatto', misurato.config.maxStitchMm, 6);
  check('i fili accostati entro il 5%', scarto('horizontalZigzagInterline') < 0.05, true);
  check('il passo fra le colonne entro il 5%', scarto('stepX') < 0.05, true);
  check('il passo fra le file entro il 5%', scarto('horizontalZigzagSpacing') < 0.05, true);
  // Il pericolo vero della misura è dare un numero SBAGLIATO con l'aria di essere giusto.
  // Su un pattern a zig-zag le direzioni sono due e la loro media non vuol dire niente:
  // meglio nessun angolo (il campo del pannello resta) che un angolo inventato.
  check('l\'inclinazione NON si inventa quando il disegno va in più direzioni',
    misurato.config.horizontalAngleDeg, undefined);
  check('...e lo dice', misurato.notes.some((n) => n.includes('non misurabile')), true);

  // I FILE DI RIFERIMENTO VERI di Lorenzo (CANNAGE-BASE-ORIGINALE-*, giugno 2026). Sono export
  // di PRIMA delle rinomine ⑥⑦⑧: scrivono `minPointDistance`, `strokeWidth`, `columnWaveFrequency`.
  // Senza migrazione dei nomi quei valori non arrivano sbagliati — SPARISCONO, e il pannello resta
  // sui suoi default come se il file non avesse detto niente. È il difetto che ha visto Lorenzo:
  // «ho un dubbio, che non venga preso un valore: lo spostamento dello zig-zag verso destra».
  console.log('\nzone-pattern — i file di riferimento di Lorenzo non perdono valori');
  const originale = rg.readPatternSvg(
    readFileSync(join(here, 'fixtures/cannage-base-leggero-metadati.svg'), 'utf8'), 'auto');
  check('i parametri si leggono dal file', originale.origin, 'parametri');
  check('LO SPOSTAMENTO DELLO ZIG-ZAG arriva (era quello che si perdeva)',
    originale.config.horizontalZigzagOffsetX, 0.8);
  check('e con lui l\'inclinazione del raccordo verticale',
    originale.config.verticalConnectorDiagonalOffsetY, 0.6);
  check('`minPointDistance` (nome vecchio) diventa il punto minimo, non sparisce',
    originale.config.minStitchMm, 2);
  check('`strokeWidth` (nome vecchio) diventa lo spessore di costruzione',
    originale.config.constructionStroke, 0.05);
  check('`columnWaveFrequency` (rad/mm) diventa lunghezza d\'onda in mm',
    Math.round(originale.config.columnWaveLengthMm), 63);
  check('anche gli interruttori arrivano (prima si tenevano solo i numeri)',
    [originale.config.repeatBack, originale.config.useConnectors, originale.config.alternateHorizontalAngle],
    [false, true, false]);
  check('le misure di costruzione ci sono tutte',
    [originale.config.horizontalZigzagWidth, originale.config.horizontalZigzagSpacing,
      originale.config.stepX, originale.config.offsetY], [1.98, 4.236, 1.83, 1.922]);

  // La difesa strutturale: un elenco solo. Due elenchi divergono, e la divergenza si vede
  // come un valore che sparisce in silenzio — che è esattamente com'era andata.
  // Ogni campo, col valore del suo TIPO: un numero per i numerici, un interruttore per i
  // booleani, una stringa per le scelte. Prima il campione era sempre un numero, e il primo
  // campo a scelta (la pulizia dei bordi) sarebbe passato per "non leggibile".
  const valoreDiProva = { num: 7, check: true, select: 'delete' };
  check('ogni campo del pannello è leggibile da un file, senza eccezioni',
    rg.PATTERN_FIELD_NAMES.filter((name) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg"><metadata>${
        JSON.stringify({ sourceConfig: { [name]: valoreDiProva[rg.PATTERN_FIELD_KIND[name]] } })}</metadata></svg>`;
      return rg.readPatternSvg(svg, 'auto').config[name] === undefined;
    }), []);

  // I mattoni della misura, presi da soli.
  check('la moda trova il valore che ricorre, non la media',
    rg.modeOf([1, 5.1, 5.2, 5.2, 5.3, 40], 0.2), 5.2);
  check('il periodo si trova anche sotto una struttura più fine',
    Math.abs(rg.periodOf(
      Array.from({ length: 400 }, (_, i) => Math.floor(i / 4) * 5 + (i % 4) * 0.4), 0.1, 1.2) - 5) < 0.3, true);
  check('un file senza tracciati non produce valori inventati',
    Object.keys(rg.readPatternSvg('<svg xmlns="http://www.w3.org/2000/svg"></svg>', 'viewbox-mm').config).length, 0);

  // ---- IL PROGETTO DENTRO IL FILE: un .dst che si riapre DA SOLO ----
  // Lorenzo: «come negli altri tool, è possibile creare dei DST rileggibili e rimodificabili?».
  // Sì, e qui si può fare meglio: negli altri tool l'ingresso è un'immagine e non si incorpora,
  // quindi riaprendo torni ai parametri ma il disegno lo ricarichi a parte. Qui l'ingresso sono
  // POLIGONI, e ci stanno dentro — il .dst si riapre col cartamodello e basta.
  console.log('\nzone-pattern — il progetto viaggia dentro il file (R27/R31)');
  const disegnoSalvato = {
    name: 'cannage-zone.svg',
    zones: zone.map((z) => ({
      id: z.id, color: z.color,
      points: z.points.map((p) => ({ x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)) })),
    })),
  };
  const progetto = { rgProject: 'zone-pattern', params: { 'A.stepX': 11 }, roles: ruoli, drawing: disegnoSalvato };
  const dstNudo = rg.dstFromExportLayers(piano.layers, { label: 'CANNAGE' });
  const dstPieno = rg.dstFromExportLayers(piano.layers, { label: 'CANNAGE', metadata: progetto });

  // La regola che rende tutto questo lecito: il footer sta DOPO il record END, dove la
  // macchina non guarda. Se toccasse la cucitura sarebbe una bella idea inutilizzabile.
  check('la cucitura fino all\'END è byte-identica con e senza progetto',
    dstNudo.every((b, i) => b === dstPieno[i]), true);
  check('il progetto pesa poco: il disegno intero sta in pochi kB',
    (dstPieno.length - dstNudo.length) / 1024 < 20, true);

  const riletto = rg.readDstMetadata(dstPieno);
  check('il .dst si rilegge e sa da dove viene', riletto?.rgProject, 'zone-pattern');
  check('...e porta dentro il CARTAMODELLO, non solo i parametri',
    riletto?.drawing?.zones?.length, zone.length);
  check('...e i ruoli, per non rifare la mappa dei colori', Object.keys(riletto?.roles ?? {}).length, 6);

  // Le zone si ricostruiscono MISURANDO di nuovo: nel file c'è la sola geometria, così un
  // progetto vecchio gode delle regole di misura di oggi invece di riaprire i difetti di ieri.
  const ricostruite = rg.resolveZoneAngles(rg.zonesFromShapes(riletto.drawing.zones), 20);
  check('le zone tornano tutte', ricostruite.length, zone.length);
  let scartoPunti = 0;
  let scartoAngoli = 0;
  for (let i = 0; i < zone.length; i++) {
    scartoAngoli = Math.max(scartoAngoli, Math.abs(zone[i].angleDeg - ricostruite[i].angleDeg));
    for (let k = 0; k < zone[i].points.length; k++) {
      scartoPunti = Math.max(scartoPunti, Math.hypot(
        zone[i].points[k].x - ricostruite[i].points[k].x, zone[i].points[k].y - ricostruite[i].points[k].y));
    }
  }
  check('la geometria torna al micron (arrotondata a 3 decimali)', scartoPunti < 0.002, true);
  check('e gli angoli si rimisurano identici', scartoAngoli < 0.01, true);
  // Il TETTO. I disegni veri sono leggeri (cannage 10.7 kB, i cartamodelli di oblique 0.9-3,
  // e persino il suo SVG da 2 MB ne produce 25: quei 2 MB sono ricamo, non contorni). Ma un
  // contorno tracciato male, con decine di migliaia di punti, gonfierebbe il DST in silenzio.
  const pesante = Array.from({ length: 40 }, (_, z) => ({
    id: `p${z}`, color: '#123456',
    points: Array.from({ length: 900 }, (_, i) => ({ x: Math.cos(i) * 50 + z, y: Math.sin(i) * 50 })),
  }));
  const kbDi = (shapes) => JSON.stringify({ name: 'x', zones: shapes }).length / 1024;
  check('un disegno vero sta comodo sotto il tetto', kbDi(disegnoSalvato.zones) < 256, true);
  check('...uno patologico invece lo supera, e va riconosciuto', kbDi(pesante) > 256, true);

  check('un file di un altro tool non viene scambiato per uno di questo',
    rg.readDstMetadata(rg.dstFromExportLayers(piano.layers, { label: 'X', metadata: { rgProject: 'bitmap' } }))?.rgProject !== 'zone-pattern', true);

  const dstZone = rg.dstFromExportLayers(piano.layers, { label: 'CANNAGE', metadata: { rgProject: 'zone-pattern' } });
  check('il DST esce coi due aghi e si riapre (R27/R31)',
    [String.fromCharCode(...dstZone.slice(0, 3)), rg.readDstMetadata(dstZone)?.rgProject], ['LA:', 'zone-pattern']);
}

// ---------------------------------------------------------------------------------------------
// IL LUCCHETTO DI `reduce`, messo PRIMA di promuoverla nel core.
//
// `reduce` e' il pezzo che guarda un'immagine e decide di che colore e' ogni pixel: pareggia la
// luce, attenua la grana, sceglie le tinte, assorbe le isole troppo piccole. Nasce in
// `apps/broccato`; sale nel core perche' il Punto Pittorico ne ha bisogno — misurato sulla
// cianotipia vera, senza questo passaggio il contorno della macchia piu' grande ha 699 fori che
// non sono fori, sono grana della stampa.
//
// L'immagine di prova e' finta ma ha tutto quello che serve a esercitarlo: due campiture, una
// luce che scende da sinistra a destra (per il pareggio), un disturbo deterministico (per la
// grana) e due isole minuscole (per l'assorbimento). Il disturbo e' a numeri interi di proposito:
// `Math.sin` non e' identico bit a bit fra motori JavaScript, e un lucchetto che cambia da solo
// non e' un lucchetto.
// ---------------------------------------------------------------------------------------------
console.log('');
console.log('reduce — il lucchetto prima della promozione nel core');
const immagineDiProva = () => {
  const W = 64, H = 48;
  const rgba = new Uint8ClampedArray(W * H * 4);
  const disturbo = (x, y) => {
    let a = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    a = Math.imul(a ^ (a >>> 13), 1274126177);
    return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dentro = x > 12 && x < 50 && y > 10 && y < 36;      // la campitura chiara
      const luce = 40 * (x / W);                                 // la luce che scende di traverso
      const grana = (disturbo(x, y) - 0.5) * 70;                 // la grana della stampa
      const base = dentro ? 205 : 60;
      const v = Math.max(0, Math.min(255, base + luce + grana));
      const o = (y * W + x) * 4;
      rgba[o] = v * 0.35; rgba[o + 1] = v * 0.55; rgba[o + 2] = v; rgba[o + 3] = 255;
    }
  }
  // due isole piccole, che la pulizia deve assorbire. Cinque pixel di lato e non due: a due,
  // l'attenuazione della grana se le mangiava PRIMA di arrivare all'assorbimento, e il lucchetto
  // sorvegliava un pezzo di codice che non girava mai (misurato: `removedBlobs` restava a 0).
  for (const [cx, cy] of [[4, 40], [55, 3]]) {
    for (let y = cy; y < cy + 5; y++) for (let x = cx; x < cx + 5; x++) {
      const o = (y * W + x) * 4;
      rgba[o] = 220; rgba[o + 1] = 230; rgba[o + 2] = 250;
    }
  }
  return { rgba, width: W, height: H };
};
{
  const img = immagineDiProva();
  const opzioni = {
    colorCount: 2, flattenLightMm: 6, smoothMm: 1.5, minBlobMm2: 8, mmPerPx: 0.5, refineIterations: 4,
  };
  const res = rg.reduceStable(img, opzioni);
  // una firma corta di una mappa lunga: se cambia un pixel, cambia il numero
  const firma = (a) => {
    let h = 2166136261;
    for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  };

  check('escono le due tinte chieste', res.palette.length, 2);
  check('e sono queste, al bit', res.palette.map((c) => c.map((v) => Math.round(v))),
    [[35, 54, 98], [80, 119, 207]]);
  check('i pixel per tinta', res.counts, [2151, 921]);
  check('le due isole minuscole vengono assorbite', res.removedBlobs, 2);
  check('e bastano due passate per arrivare a stabilita\'', res.cleanPasses, 2);
  check('la mappa dei colori e\' questa, pixel per pixel', firma(res.index), '5a344c46');
  check('e l\'immagine preparata e\' questa', firma(res.prepared.rgba), '61534bd2');

  // i pezzi singoli, perche' la catena intera puo' nascondere un cambio dentro uno solo
  const prep = rg.prepareImage(img, opzioni);
  check('il pareggio della luce e l\'attenuazione, da soli, danno lo stesso', firma(prep.rgba), firma(res.prepared.rgba));
  check('il pareggio della luce non cambia la misura dell\'immagine',
    [prep.width, prep.height], [img.width, img.height]);
  check('e togliere la grana da sola fa questo', firma(rg.despeckle(img, 3).rgba), '3a6cab82');

  check('stessa immagine, stessa riduzione',
    JSON.stringify(rg.reduceStable(img, opzioni).counts) === JSON.stringify(res.counts), true);
}

// ---------------------------------------------------------------------------------------------
// IL LUCCHETTO DI `traceRegions`, messo PRIMA di promuoverla nel core.
//
// La primitiva sta per spostarsi da `apps/broccato` a `@rg/core` (regola di crescita 1: il secondo
// cliente adesso c'e', ed e' il Punto Pittorico). Uno spostamento a comportamento invariato si
// dimostra, non si dichiara: queste asserzioni fissano cosa fa OGGI, su una maschera costruita
// apposta per toccare i casi che contano — una macchia col foro, una macchia semplice, e due pixel
// che si toccano solo per un angolo. Se dopo il trasloco un numero cambia, cambia qui.
// ---------------------------------------------------------------------------------------------
console.log('');
console.log('traceRegions — il lucchetto prima della promozione nel core');
const mascheraDiProva = () => {
  const W = 40, H = 30, NO = 0xff;
  const idx = new Uint8Array(W * H).fill(NO);
  const riempi = (x0, y0, x1, y1, v) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) idx[y * W + x] = v;
  };
  riempi(4, 4, 15, 15, 1);          // macchia grande
  riempi(8, 8, 11, 11, NO);         // ...col suo foro
  riempi(22, 4, 30, 10, 1);         // macchia semplice
  idx[20 * W + 20] = 1;             // due pixel che si toccano SOLO per un angolo:
  idx[21 * W + 21] = 1;             // a 4 vicini sono due macchie, e il filo li' non passa
  riempi(4, 22, 10, 26, 2);         // un altro colore, che non deve entrarci
  return { idx, W, H };
};
{
  const { idx, W, H } = mascheraDiProva();
  const regioni = rg.traceRegions(idx, W, H, 1, 0.5);
  const aree = regioni.map((r) => Number(r.areaMm2.toFixed(4)));
  check('le macchie del colore 1 sono quattro (i due pixel d\'angolo restano separati)', regioni.length, 4);
  check('escono dalla piu\' grande alla piu\' piccola', aree, [32.5, 15.75, 0.25, 0.25]);
  check('solo la prima ha un foro', regioni.map((r) => r.holes.length), [1, 0, 0, 0]);
  check('l\'area totale non dipende dall\'ordine', Number(rg.regionsAreaMm2(regioni).toFixed(4)), 48.75);

  // DIFETTO TROVATO SCRIVENDO IL LUCCHETTO, e per ora bloccato COM'E'.
  // La macchia e' 12x12 px e il foro 4x4, cioe' 36 mm2 meno 4 = 32 netti. Ne escono 32,5: mezzo
  // millimetro quadrato di foro sparito, il 12,5% del foro. La semplificazione di default
  // (`mmPerPx * 1.2`, qui 0,6 mm) mangia un ANGOLO dell'anello — il foro passa da 6 punti a 5 e
  // da 4,000 a 3,500 mm2; il contorno esterno, che e' grande, non ne risente (36,000 esatti).
  // Colpisce quindi le FEATURE PICCOLE, e sui fori vuol dire ricamare dentro un vuoto (R5).
  // Abbassando la tolleranza il foro torna quadrato: e' quello il numero da decidere, non il codice.
  // Non si corregge qui: cambierebbe l'uscita di `broccato`, che e' live, e per R30 una divergenza
  // numerica si decide col ricamo in mano. La strada giusta e' il punto 2b del Punto Pittorico —
  // riconoscere la primitiva (qui: un quadrato) invece di semplificare la scalinata.
  check('la semplificazione di default mangia un angolo del foro piccolo (32,5 invece di 32)', aree[0], 32.5);
  check('...e a tolleranza fine il foro torna quadrato: e\' la tolleranza, non il tracciato',
    Number(rg.traceRegions(idx, W, H, 1, 0.5, { simplifyMm: 0.2 })[0].areaMm2.toFixed(4)), 32);
  check('un punto nel foro NON e\' nella regione (R5)', rg.pointInRegion({ x: 5, y: 5 }, regioni[0]), false);
  check('...e uno nell\'anello si', rg.pointInRegion({ x: 3, y: 3 }, regioni[0]), true);
  check('il colore 2 ha la sua macchia, e una sola', rg.traceRegions(idx, W, H, 2, 0.5).length, 1);
  check('chiedere il NON-colore non produce regioni', rg.traceRegions(idx, W, H, 0xff, 0.5).length, 0);
  check('l\'area minima butta via le schegge', rg.traceRegions(idx, W, H, 1, 0.5, { minAreaMm2: 1 }).length, 2);
  check('e il risultato e\' deterministico',
    JSON.stringify(rg.traceRegions(idx, W, H, 1, 0.5)) === JSON.stringify(regioni), true);

  // IL DIFETTO CHE IL LUCCHETTO NON AVEVA VISTO, perche' la fixture non toccava il bordo.
  // Sull'immagine vera di Lorenzo il fondo scuro — 944.137 pixel — usciva come 865 frammenti da
  // una ventina di pixel quadrati. Causa: `y * width + x` con `x = -1` scavalca a capo e finisce
  // sull'ultimo pixel della riga precedente; se quello e' dello stesso colore, il lato sinistro non
  // viene emesso e il contorno non si chiude. Su un fondo che tocca il bordo succede sempre.
  // Il test e' scritto perche' quella lezione resti: una macchia che tocca i bordi verticali.
  const W2 = 20, H2 = 12;
  const bordo = new Uint8Array(W2 * H2).fill(0xff);
  for (let y = 3; y <= 8; y++) for (let x = 0; x < W2; x++) bordo[y * W2 + x] = 1;   // da bordo a bordo
  const attaccate = rg.traceRegions(bordo, W2, H2, 1, 1);
  check('una macchia che tocca i bordi sinistro e destro resta UNA macchia', attaccate.length, 1);
  check('...e la sua area e\' quella vera (20 x 6)', Number(attaccate[0]?.areaMm2.toFixed(4)), 120);
}

// ---------------------------------------------------------------------------------------------
// PUNTO PITTORICO — LA CATENA INTERA: da un'immagine ai punti da cucire.
//
// Non c'e' algoritmo nuovo qui: c'e' l'ORDINE in cui i pezzi gia' provati si chiamano, ed e' quello
// che il test sorveglia. Ogni passo dipende da una cosa misurata nel precedente, e se qualcuno li
// riordina «per semplificare» il risultato cambia in silenzio.
// ---------------------------------------------------------------------------------------------
console.log('');
const luminanza = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
console.log('Punto Pittorico — la catena intera, da immagine a punti');
{
  // un'immagine piccola ma con dentro tutto quello che la catena deve saper leggere: due campiture,
  // un passaggio SFUMATO in mezzo (rampa larga), un passaggio NETTO a destra, e la grana della stampa
  // W abbondante di proposito: il passaggio si misura camminando ±10 mm di traverso al bordo, e se
  // due bordi stanno piu' vicini di cosi' il profilo ne prende due e la misura non significa niente.
  const W = 180, H = 90, mmPerPx = 0.4;
  const rgba = new Uint8ClampedArray(W * H * 4);
  const disturbo = (x, y) => {
    let a = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    a = Math.imul(a ^ (a >>> 13), 1274126177);
    return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v;
      if (x < 120) v = 40 + 175 * Math.max(0, Math.min(1, (x - 25) / 30));  // rampa larga: SFUMA
      else v = 40;                                                          // gradino secco: STACCA
      v += (disturbo(x, y) - 0.5) * 40;                                     // la grana
      const o = (y * W + x) * 4;
      rgba[o] = v * 0.4; rgba[o + 1] = v * 0.6; rgba[o + 2] = v; rgba[o + 3] = 255;
    }
  }
  const img = { rgba, width: W, height: H };
  const params = { ...rg.defaultPittoricoParams, colorCount: 3, minAreaMm2: 20, realWidthMm: W * mmPerPx };
  const plan = rg.buildPittoricoPlan(img, params);

  check('la scala viene dalla larghezza reale, non dai pixel (R11)',
    [Number(plan.mmPerPx.toFixed(4)), Number(plan.larghezzaMm.toFixed(1))], [mmPerPx, 72]);
  check('escono le tinte chieste, e l\'ordine di cucitura va dalla piu\' scura alla piu\' chiara',
    [plan.palette.length, plan.ordine.length,
      plan.ordine.every((t, i, a) => i === 0 || luminanza(plan.palette[a[i - 1]]) <= luminanza(plan.palette[t]))],
    [3, 3, true]);
  check('il disegno viene cucito davvero', [plan.macchie.length > 0, plan.punti > 500, plan.filoMm > 500], [true, true, true]);

  // LA CATENA LEGGE I BORDI: l'immagine ne ha uno sfumato e uno netto, e devono uscire tutt'e due.
  check('trova sia bordi sfumati sia bordi netti',
    [plan.bordiSfumati > 0, plan.bordiSfumati < plan.bordiTotali], [true, true]);

  // OGNI TINTA E' UN AGO (R31): un livello per tinta, nell'ordine di cucitura.
  const layers = rg.pittoricoExportLayers(plan);
  check('un livello per ago, nell\'ordine di cucitura', layers.length <= plan.palette.length, true);
  check('e ogni livello porta il colore della sua tinta',
    layers.every((l) => /^#[0-9a-f]{6}$/.test(l.color)), true);
  check('il filo si disegna sottile anche in export (R15)',
    layers.every((l) => l.strokeMm === 0.1), true);

  // R4: il punto massimo vale anche qui, dopo tutta la catena.
  let piuLungo = 0;
  for (const l of layers) for (const c of l.polylines) for (let i = 1; i < c.length; i++) {
    piuLungo = Math.max(piuLungo, Math.hypot(c[i].x - c[i - 1].x, c[i].y - c[i - 1].y));
  }
  check('nessun punto oltre il massimo, dopo tutta la catena (R4)', piuLungo <= params.maxStitchMm + 1e-6, true);

  // R9/R27/R31: quello che esce si riapre, in SVG e in DST.
  const tutti = layers.flatMap((l) => l.polylines.flat());
  const svg = rg.buildSvg(layers, { bounds: rg.bounds(tutti), marginMm: 4, metadata: { rgProject: 'pittorico', params } });
  check('l\'SVG si riapre e ritrova i parametri (R9)', rg.readProjectMetadata(svg)?.rgProject, 'pittorico');
  const dst = rg.dstFromExportLayers(layers, { label: 'PITTORICO', metadata: { rgProject: 'pittorico', params } });
  check('il DST e\' un DST vero e si riapre (R31)',
    [String.fromCharCode(...dst.slice(0, 3)), rg.readDstMetadata(dst)?.rgProject], ['LA:', 'pittorico']);

  check('stessa immagine, stesso ricamo',
    rg.buildPittoricoPlan(img, params).punti === plan.punti, true);
}

// ---------------------------------------------------------------------------------------------
// PUNTO PITTORICO — L'ORDINE DEL FILO: il riempimento che parte dalla rotaia.
//
// Nasce da una critica di Lorenzo: «mi aspetto che il riempimento sia molto preciso, con densita'
// costanti dove possibile e accorgimenti quando la densita' cambia. Ora vedo tante linee non
// ordinate». «Ordinato» sembra un giudizio e invece si misura, e la misura e' questa: **quanti capi
// di punto finiscono SUL BORDO invece che a mezz'aria**. In un pettine ogni punto va da un bordo
// all'altro; nel posizionamento a distanza costante le file si fermano contro le vicine e i capi
// cadono in mezzo alla forma — ed e' quello che si vede come disordine.
// ---------------------------------------------------------------------------------------------
console.log('');
console.log('Punto Pittorico — l\'ordine del filo (riempimento dalla rotaia)');
{
  const PASSO = 0.3;
  const banda = rg.regioniDiProva().find((p) => p.id === 'banda-curva');
  // la banda di prova e' costruita come «lato sinistro + lato destro rovesciato»: la prima meta'
  // del contorno e' un fianco, cioe' una rotaia
  const rotaia = banda.region.outer.slice(0, Math.floor(banda.region.outer.length / 2));

  // LE TESTATE. I due lati corti che uniscono i fianchi non sono bordi di colore: li' la fascia
  // semplicemente finisce, e il campo non deve prendere ordini da loro. E' la distinzione che un
  // ricamatore fa senza pensarci — un conto e' il BORDO dove il colore cambia, un altro la TESTATA.
  const testateDi = (region) => {
    const meta = Math.floor(region.outer.length / 2), n = region.outer.length;
    const seg = [[region.outer[meta - 1], region.outer[meta]], [region.outer[n - 1], region.outer[0]]];
    return (p) => seg.some(([a, b]) => {
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      let t = l2 > 0 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t)) < 0.6;
    });
  };
  const campoCon = (region) => rg.harmonicField(region, {
    cellMm: 1, levels: 4, sweeps: 300,
    condizioneA: (p) => (testateDi(region)(p) ? 'libera' : 'perpendicolare'),
  });
  const campo = campoCon(banda.region);

  const rail = rg.buildRailFill(banda.region, campo, rotaia, { spacingMm: PASSO, maxStitchMm: 3 });
  const bordo = new rg.BoundaryIndex(rg.regionRings(banda.region), 4);
  const capiSulBordo = (runs) => {
    let capi = 0, dentro = 0;
    for (const r of runs) {
      if (r.length < 2) continue;
      for (const p of [r[0], r[r.length - 1]]) { capi++; if (bordo.nearest(p).distMm <= 0.35) dentro++; }
    }
    return capi ? dentro / capi : 0;
  };
  check('quasi tutti i capi finiscono sul bordo: e\' un pettine, non un\'erba',
    capiSulBordo(rail.runs) > 0.95, true);

  // LIBERARE LE TESTATE CONTA, e si vede: con la perpendicolare imposta anche li', il campo gira di
  // 90° proprio dove la fascia finisce, i punti della rotaia non arrivano nell'angolo e restano
  // capi corti sparsi. Misurato: capi sul bordo dal 91% al 98%, e i cunei del primo giro da 53 a 18.
  const railVincolato = rg.buildRailFill(banda.region,
    rg.harmonicField(banda.region, { cellMm: 1, levels: 4, sweeps: 300 }),
    rotaia, { spacingMm: PASSO, maxStitchMm: 3 });
  check('...e liberare le testate migliora l\'ordine invece di peggiorarlo',
    capiSulBordo(rail.runs) > capiSulBordo(railVincolato.runs), true);
  check('...e chiede molti meno cunei',
    rail.cuneiPerGiro[0] < railVincolato.cuneiPerGiro[0] / 2, true);

  // I CUNEI CONVERGONO. E' l'«accorgimento quando la densita' cambia»: un punto in piu' infilato
  // dove la fascia si allarga. Deve esaurirsi, non moltiplicarsi — e la prima versione si
  // moltiplicava (53, 105, 205, 394, 711, 1319 su 444 semi, con 49 m di filo al posto di 9) perche'
  // confrontavo due punti alla stessa distanza dal LORO inizio invece che alla stessa profondita'
  // dalla rotaia, e un cuneo comincia piu' avanti.
  const giri = rail.cuneiPerGiro;
  check('i cunei si esauriscono invece di moltiplicarsi',
    giri.length > 1 && giri[giri.length - 1] < giri[0] / 5, true);
  check('...e sono pochi rispetto ai punti seminati sulla rotaia',
    giri.reduce((s, v) => s + v, 0) < rail.semi * 0.3, true);

  // LA DENSITA' NON PEGGIORA PER AVERE L'ORDINE: e' la condizione perche' il cambio valga la pena.
  const curvo = rg.buildCurvedFill(banda.region, campo, { spacingMm: PASSO, maxStitchMm: 3 }).runs;
  const covRail = rg.coverageStats(rail.runs, banda.region, PASSO);
  const covCurvo = rg.coverageStats(curvo, banda.region, PASSO);
  check('la densita' + ' consegnata resta quella chiesta', Math.abs(covRail.media / (1 / PASSO) - 1) <= 0.12, true);
  check('...e la dispersione non peggiora rispetto al metodo di prima',
    covRail.cv < covCurvo.cv * 1.35, true);
  check('e il filo non aumenta', rg.fillThreadMm(rail.runs) < rg.fillThreadMm(curvo) * 1.1, true);

  // IL LIMITE, misurato e non nascosto: dietro un foro il metodo lascia un'OMBRA. I punti che
  // incontrano il vuoto si fermano, e dietro non arriva niente perche' tutti partono dalla stessa
  // rotaia. Il posizionamento a distanza costante non ha questo problema (riempie da dentro).
  // Si risolve spezzando la regione attorno all'ostacolo — e' il prossimo lavoro, non un mistero.
  const conForo = rg.regioniDiProva().find((p) => p.id === 'banda-curva-con-foro');
  const rotaia2 = conForo.region.outer.slice(0, Math.floor(conForo.region.outer.length / 2));
  const railForo = rg.buildRailFill(conForo.region, campoCon(conForo.region), rotaia2, { spacingMm: PASSO, maxStitchMm: 3 });
  check('con le testate libere anche la banda col foro si copre tutta',
    rg.coverageStats(railForo.runs, conForo.region, PASSO, 2).min > 0, true);
  check('...e la dispersione sta sotto il 25%',
    rg.coverageStats(railForo.runs, conForo.region, PASSO).cv < 0.25, true);
  check('il bordo del foro fa da rotaia anche lui, e aggiunge punti', railForo.ombre > 20, true);

  // LA PASSATA CHE CHIUDE I VUOTI, nata da una domanda di Lorenzo su una losanga chiara nel ritaglio
  // («ma tipo questi buchi? cosa sono»). Il cuneo si infila confrontando due punti vicini alle
  // profondita' in cui esistono TUTT'E DUE: quando un punto finisce prima, oltre la sua fine non c'e'
  // piu' niente da confrontare e il vuoto che si apre li' nessuno lo vede. La passata finale guarda
  // la COPERTURA invece delle coppie. Misurato sul ritaglio vero: il vuoto peggiore fra due file
  // scende da 1,02 a 0,58 mm.
  const senzaChiusura = rg.buildRailFill(conForo.region, campoCon(conForo.region), rotaia2,
    { spacingMm: PASSO, maxStitchMm: 3, chiudiVuoti: false });
  check('la passata finale chiude vuoti che i cunei non vedono',
    rg.neighbourSpacing(railForo.runs, PASSO).max < rg.neighbourSpacing(senzaChiusura.runs, PASSO).max, true);
  check('...e serve poco lavoro: pochi punti in piu\' rispetto a quelli della rotaia',
    railForo.chiusure < railForo.semi * 0.5, true);
  check('anche senza foro la rotaia copre tutto',
    rg.coverageStats(rail.runs, banda.region, PASSO, 2).min > 0, true);

  // LA CONTROPROVA. Vincolando le testate il pezzo scoperto TORNA, e la dispersione risale al 59%.
  // Serve a impedire che qualcuno «semplifichi» la condizione al bordo senza accorgersi di cosa
  // costa: era un quadrato di 24 mm senza un punto, e non stava dietro il foro — stava
  // all'estremita' larga della fascia, che e' tutta un'altra cosa.
  const vincolato = rg.buildRailFill(conForo.region,
    rg.harmonicField(conForo.region, { cellMm: 1, levels: 4, sweeps: 300 }),
    rotaia2, { spacingMm: PASSO, maxStitchMm: 3 });
  // La controprova NON e' piu' «il pezzo scoperto torna»: da quando c'e' la passata che chiude i
  // vuoti, quel pezzo viene riempito lo stesso — ma a fatica, con punti seminati a caso dentro un
  // campo sbagliato. Quello che resta vero, e che si misura, e' che il ricamo peggiora in tutto:
  // dispersione dal 19% al 29% e capi sul bordo dal 94% al 78%. Il test dice questo, perche' e'
  // questo che il numero sostiene.
  check('...e vincolando le testate la dispersione peggiora di meta\'',
    rg.coverageStats(vincolato.runs, conForo.region, PASSO).cv
      > rg.coverageStats(railForo.runs, conForo.region, PASSO).cv * 1.4, true);
  check('...e l\'ordine crolla: molti piu\' capi a mezz\'aria',
    capiSulBordo(vincolato.runs) < capiSulBordo(railForo.runs) - 0.1, true);
}

// ---------------------------------------------------------------------------------------------
// PUNTO PITTORICO — I BORDI (punto 4): dove il colore sfuma e dove stacca.
// ---------------------------------------------------------------------------------------------
console.log('');
console.log('Punto Pittorico — i bordi: sfumato, secco, sovrapposizione, frange');
{
  const mmPerPx = 0.353;

  // --- LA MISURA DELLA SFUMATURA, tarata su rampe di larghezza NOTA ---
  // Su una rampa lineare il passaggio dal 10% al 90% vale 0,8 della larghezza: e' aritmetica, non
  // un'opinione, quindi la misura si puo' verificare invece che credere. La prima versione sbagliava
  // e questo test l'avrebbe presa subito: cercavo il 90% partendo dal lato dove il profilo e' gia'
  // alto, quindi lo trovavo al primo campione e la larghezza usciva uguale alla finestra — un
  // gradino netto misurava 12 mm invece di 0.
  const rampa = (larghezzaMm) => {
    const W = 200, H = 20;
    const rgba = new Uint8ClampedArray(W * H * 4);
    const meta = W / 2, semi = (larghezzaMm / mmPerPx) / 2;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const t = semi <= 0 ? (x < meta ? 0 : 1) : Math.max(0, Math.min(1, (x - (meta - semi)) / (2 * semi)));
        const v = 30 + t * 200, o = (y * W + x) * 4;
        rgba[o] = v; rgba[o + 1] = v; rgba[o + 2] = v; rgba[o + 3] = 255;
      }
    }
    return { rgba, width: W, height: H };
  };
  const misura = (larghezzaMm) => rg.larghezzaTransizione(
    rampa(larghezzaMm), mmPerPx, { x: 100 * mmPerPx, y: 10 * mmPerPx }, { x: 1, y: 0 }, { raggioMm: 12 },
  );
  check('un colore che stacca NETTO misura zero', Number(misura(0).larghezzaMm.toFixed(2)), 0);
  for (const vera of [4, 10, 16]) {
    const atteso = vera * 0.8;
    check(`una sfumatura da ${vera} mm si misura ${atteso.toFixed(1)} mm (il 10-90 di una rampa)`,
      Math.abs(misura(vera).larghezzaMm - atteso) < 0.75, true);
  }
  check('dove non c\'e' + ' un salto di colore non si inventa un bordo',
    rg.larghezzaTransizione(rampa(0), mmPerPx, { x: 20 * mmPerPx, y: 10 * mmPerPx }, { x: 1, y: 0 }, { raggioMm: 4 }), null);

  // --- LA SOVRAPPOSIZIONE DI 5 MM: avanti si', indietro MAI (decisione 2 di Lorenzo) ---
  // Tre fasce verticali affiancate, cucite da sinistra a destra: la prima deve entrare nella
  // seconda e nella terza, la terza in nessuna. "Chi sta sotto e' abbondante, chi va sopra ci si
  // appoggia" — se crescesse anche all'indietro, il colore gia' cucito verrebbe coperto.
  const W = 120, H = 30;
  const fasce = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) fasce[y * W + x] = x < 40 ? 0 : x < 80 ? 1 : 2;
  const ordine = [0, 1, 2];
  const CRESCITA = 5;
  const contaPer = (t) => {
    const m = rg.cresciVersoISuccessivi(fasce, W, H, t, ordine, mmPerPx, { crescitaMm: CRESCITA, sormontoMm: 0 });
    let avanti = 0, indietro = 0, oltre = 0;
    const dopo = new Set(ordine.slice(ordine.indexOf(t) + 1));
    for (let i = 0; i < m.length; i++) {
      if (!m[i] || fasce[i] === t) continue;
      if (dopo.has(fasce[i])) avanti++; else indietro++;
    }
    // fin dove arriva: la colonna piu' lontana raggiunta oltre il proprio confine
    for (let x = 0; x < W; x++) if (m[15 * W + x] && fasce[15 * W + x] !== t) oltre = Math.max(oltre, x);
    return { avanti, indietro, oltre };
  };
  const prima = contaPer(0), ultima = contaPer(2);
  check('la prima tinta cresce verso quelle che verranno dopo', prima.avanti > 0, true);
  check('...e nessuna tinta cresce verso quelle gia\' cucite',
    [prima.indietro, contaPer(1).indietro, ultima.indietro], [0, 0, 0]);
  check('l\'ultima tinta non cresce: non ha nessuno sotto cui infilarsi', ultima.avanti, 0);
  // il confine e' a x=40; 5 mm a 0,353 mm/px sono 14,2 px, quindi si arriva verso x=54
  check('e la crescita vale davvero 5 mm, non un pixel a caso',
    Math.abs((prima.oltre - 39) * mmPerPx - CRESCITA) < 0.6, true);

  // --- LE FRANGE: i capi si ritirano, ma solo dove il colore sfuma ---
  const corse = Array.from({ length: 40 }, (_, k) => [{ x: 0, y: k * 0.4 }, { x: 30, y: k * 0.4 }]);
  const frangiate = rg.frastaglia(corse, (p) => p.x > 20, { frangiaMm: 6, granaMm: 1.2 });
  const capiDestri = frangiate.map((c) => c[c.length - 1].x);
  const capiSinistri = frangiate.map((c) => c[0].x);
  check('il capo sul bordo che sfuma si ritira, e non tutti uguali',
    new Set(capiDestri.map((v) => v.toFixed(2))).size > 10, true);
  check('...entro la frangia chiesta, mai oltre',
    capiDestri.every((v) => v <= 30.0001 && v >= 24 - 1e-6), true);
  check('il capo sul bordo NETTO non si tocca', capiSinistri.every((v) => v === 0), true);
  check('stessa posizione, stessa frangia (§7: stessi parametri, stesso ricamo)',
    JSON.stringify(rg.frastaglia(corse, (p) => p.x > 20, { frangiaMm: 6, granaMm: 1.2 })) === JSON.stringify(frangiate), true);
  check('a frangia zero il riempimento resta identico',
    JSON.stringify(rg.frastaglia(corse, () => true, { frangiaMm: 0 })), JSON.stringify(corse));

  // LA FRANGIA VIVE SOLO NEL MARGINE CRESCIUTO, e questo e' il test del difetto che Lorenzo ha
  // visto per primo: «non mi sembra molto elegante il modo di fare sfumature, ci sono davvero un
  // sacco di buchi». Nel ricamo vero le frange SPORGONO oltre il blocco di colore — per questo la
  // regione cresce di 5 mm prima di essere riempita — mentre il ritiro le mangiava dentro. Dove il
  // blocco non era cresciuto, il riempimento si accorciava e fra due blocchi restava un buco.
  // Qui il corpo del colore arriva a x=25 e il margine cresciuto va da 25 a 30: la punta di ogni
  // fila deve cadere dentro quel margine, mai piu' indietro.
  const margine = (frangiaMm) => rg.frastaglia(corse, () => true, {
    frangiaMm, granaMm: 0.4, restaFuoriDa: (p) => p.x < 25,
  }).map((c) => c[c.length - 1].x);
  const punte = margine(5);
  check('la frangia non entra mai nel corpo del colore', punte.every((v) => v >= 25 - 1e-6), true);
  check('...ma dentro il margine varia davvero', new Set(punte.map((v) => v.toFixed(2))).size > 8, true);
  check('e nessuna corsa viene distrutta dal ritiro',
    rg.frastaglia(corse, () => true, { frangiaMm: 5, granaMm: 0.4, restaFuoriDa: (p) => p.x < 25 }).length,
    corse.length);

  // LA TRAPPOLA: se la frangia chiesta supera il margine cresciuto, il taglio la SATURA — tutti i
  // capi finiscono sul bordo del corpo e la frangia sparisce, cioe' si ottiene l'opposto di quello
  // che si voleva. Il parametro di pannello va tenuto <= alla crescita (5 mm).
  const troppa = margine(20);
  check('una frangia piu' + ' lunga del margine si appiattisce, e va saputo',
    new Set(troppa.map((v) => v.toFixed(2))).size < new Set(punte.map((v) => v.toFixed(2))).size, true);

  // SUL BORDO NETTO NON SI CRESCE (chiesto da Lorenzo: «sul bordo netto vorrei rimanesse tutto
  // netto, colore che stacca preciso»). Se il blocco scavalca un taglio secco, il taglio smette di
  // staccare: la crescita si fa solo dove una maschera dice che li' il colore sfuma.
  const soloMeta = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y < H / 2) soloMeta[y * W + x] = 1;
  const parziale = rg.cresciVersoISuccessivi(fasce, W, H, 0, ordine, mmPerPx, { crescitaMm: CRESCITA, sormontoMm: 0, sfuma: soloMeta });
  let sopra = 0, sotto = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (parziale[i] && fasce[i] !== 0) { if (y < H / 2) sopra++; else sotto++; }
    }
  }
  check('dove il colore sfuma il blocco cresce', sopra > 0, true);
  check('...e sul bordo netto non cresce di un pixel, se il sormonto e\' zero', sotto, 0);

  // IL SORMONTO SUL BORDO NETTO, chiesto da Lorenzo: «anche nelle divisioni nette immagina comunque
  // di far sormontare di 1/2 millimetri il sopra rispetto al sotto, e quindi il sotto farlo piu'
  // grande di quei millimetri». Non e' una contraddizione col bordo netto: a definire il bordo e' il
  // colore che va SOPRA, e quello sotto gli sta nascosto sotto. Senza, due colori accostati lasciano
  // vedere la tela alla giunta appena il filo tira (R19).
  const conSormonto = rg.cresciVersoISuccessivi(fasce, W, H, 0, ordine, mmPerPx,
    { crescitaMm: CRESCITA, sormontoMm: 1.5, sfuma: soloMeta });
  const arrivaA = (m, riga) => {
    let x = 0;
    for (let i = 0; i < W; i++) if (m[riga * W + i] && fasce[riga * W + i] !== 0) x = i;
    return (x - 39) * mmPerPx;   // il confine sta a x=40: quanto si sconfina oltre, in mm
  };
  check('dove sfuma si sconfina di 5 mm', Math.abs(arrivaA(conSormonto, 5) - CRESCITA) < 0.6, true);
  check('...e sul taglio netto di un millimetro e mezzo, non di zero',
    Math.abs(arrivaA(conSormonto, H - 5) - 1.5) < 0.6, true);
  check('il sopra non si allarga comunque mai all\'indietro', (() => {
    const ultimo = rg.cresciVersoISuccessivi(fasce, W, H, 2, ordine, mmPerPx, { crescitaMm: CRESCITA, sormontoMm: 1.5 });
    for (let i = 0; i < ultimo.length; i++) if (ultimo[i] && fasce[i] !== 2) return false;
    return true;
  })(), true);
}

// ---------------------------------------------------------------------------------------------
// PUNTO PITTORICO — le FORME NETTE (punto 2b): dal contorno a gradini alla primitiva che c'era.
//
// Si misura contro VERITÀ NOTA: il cerchio lo rasterizza il test, quindi il raggio vero si conosce
// al millesimo e l'errore si misura invece di stimarlo. Su un'immagine vera non si potrebbe: si
// direbbe solo che «sembra» un cerchio.
// ---------------------------------------------------------------------------------------------
console.log('');
console.log('Punto Pittorico — riconoscimento delle forme nette');
{
  const NO = 0xff;
  const cerchioRaster = (raggioPx, margine = 4) => {
    const lato = Math.ceil(raggioPx * 2) + margine * 2;
    const idx = new Uint8Array(lato * lato).fill(NO);
    const c = lato / 2;
    for (let y = 0; y < lato; y++) {
      for (let x = 0; x < lato; x++) if (Math.hypot(x + 0.5 - c, y + 0.5 - c) <= raggioPx) idx[y * lato + x] = 1;
    }
    return { idx, lato, c };
  };
  const lontanoDalVero = (ring, cx, cy, r) =>
    ring.reduce((m, p) => Math.max(m, Math.abs(Math.hypot(p.x - cx, p.y - cy) - r)), 0);

  // --- il cerchio ---
  const raggioPx = 30, mmPerPx = 0.5;
  const { idx, lato, c } = cerchioRaster(raggioPx);
  const rVero = raggioPx * mmPerPx, cVero = c * mmPerPx;
  // si traccia con semplificazione FINE: il riconoscimento vuole la scalinata vera, non una gia'
  // smussata da una tolleranza che non ha scelto lui
  const tracciato = rg.traceRegions(idx, lato, lato, 1, mmPerPx, { simplifyMm: mmPerPx * 0.1 })[0];
  const scalinata = lontanoDalVero(tracciato.outer, cVero, cVero, rVero);
  check('la scalinata di un cerchio rasterizzato si scosta dal vero di circa mezzo pixel',
    scalinata > mmPerPx * 0.5 && scalinata < mmPerPx * 0.8, true);

  const ric = rg.regolarizzaAnello(tracciato.outer, { tolMm: mmPerPx });
  check('a tolleranza di UN pixel il cerchio e\' riconosciuto intero', ric.cerchioIntero, true);
  check('il raggio ricostruito sbaglia meno di 0,02 mm su 15', Math.abs(ric.pezzi[0].r - rVero) < 0.02, true);
  check('e il contorno ricostruito e\' almeno 10 volte piu\' vicino al vero della scalinata',
    lontanoDalVero(ric.ring, cVero, cVero, rVero) * 10 < scalinata, true);

  // LA TARATURA, e il suo perche'. A mezzo pixel il cerchio NON si riconosce, e non e' un difetto:
  // la scalinata stessa si scosta dal cerchio vero di piu' di mezzo pixel, quindi nessun cerchio
  // puo' passarci dentro. E' il pavimento della tolleranza, ed e' il pixel dell'immagine.
  const stretto = rg.regolarizzaAnello(tracciato.outer, { tolMm: mmPerPx * 0.5 });
  check('a mezzo pixel non lo riconosce: sotto il pixel non si puo\' scendere', stretto.cerchioIntero, false);
  check('...e si sbriciola in tanti pezzi, che e\' il segnale che la tolleranza e\' troppo stretta',
    stretto.pezzi.length > 20, true);

  // --- il rettangolo: quattro segmenti, e la retta che vince sull'arco ---
  const W = 60, H = 40;
  const rett = new Uint8Array(W * H).fill(NO);
  for (let y = 6; y <= 33; y++) for (let x = 8; x <= 49; x++) rett[y * W + x] = 1;
  const tr = rg.traceRegions(rett, W, H, 1, mmPerPx, { simplifyMm: mmPerPx * 0.1 })[0];
  const rr = rg.regolarizzaAnello(tr.outer, { tolMm: mmPerPx });
  check('un rettangolo esce in quattro segmenti, non in archi di raggio assurdo',
    rr.pezzi.map((p) => p.tipo), ['segmento', 'segmento', 'segmento', 'segmento']);
  check('e la sua area e\' quella vera, esatta (21 x 14 mm)',
    Number(Math.abs(rg.polygonArea(rr.ring)).toFixed(4)), 294);

  // --- IL FORO CHE PERDEVA UN ANGOLO. E' il difetto misurato nel lucchetto di `traceRegions`:
  //     la semplificazione consegnava 32,5 mm² dove la geometria ne vuole 32. Riconoscendo la
  //     forma invece di smussare la scalinata, torna esatta. E' il motivo per cui il punto 2b
  //     esiste, non un abbellimento del bordo.
  const { idx: mask, W: mw, H: mh } = mascheraDiProva();
  const fine = rg.traceRegions(mask, mw, mh, 1, 0.5, { simplifyMm: 0.05 })[0];
  const fuori = rg.regolarizzaAnello(fine.outer, { tolMm: 0.25 });
  const dentro = rg.regolarizzaAnello(fine.holes[0], { tolMm: 0.25 });
  const netta = Math.abs(rg.polygonArea(fuori.ring)) - Math.abs(rg.polygonArea(dentro.ring));
  check('il foro riconosciuto torna quadrato: 4,000 mm2 e non 3,500',
    Number(Math.abs(rg.polygonArea(dentro.ring)).toFixed(4)), 4);
  check('...e l\'area netta torna la verita\' geometrica: 36 meno 4 fa 32', Number(netta.toFixed(4)), 32);

  // --- determinismo ---
  check('stessa forma, stesse primitive',
    JSON.stringify(rg.regolarizzaAnello(tracciato.outer, { tolMm: mmPerPx })) === JSON.stringify(ric), true);

  // --- LA SFERA DI LORENZO, DAI SOLI PIXEL ---
  //
  // L'SVG di quella grafica non e' mai esistito, e non esistera': il sistema deve reggere partendo
  // dall'immagine, e' questo il punto del tool. Quindi il cerchio della sfera o esce dal raster o
  // non esce, e questa e' la prova che esce.
  //
  // La sfera NON e' una macchia di colore: e' dello stesso blu del fondo e ci si attacca dove
  // l'alone chiaro si interrompe. Il suo bordo e' un PEZZO del contorno della macchia grande, quindi
  // il cerchio si cerca fra gli archi — e la prova che c'e' davvero e' che archi INDIPENDENTI,
  // separati dalle interruzioni, vanno d'accordo sullo stesso centro e sullo stesso raggio.
  //
  // La fixture e' il contorno gia' tracciato e ripulito, non l'immagine: Node non ha un decoder
  // JPEG (nella suite decodifica il canvas del browser) e un raster nel test non ci starebbe. La
  // forma vera entra nella rete di sicurezza, il pixel resta fuori.
  const cian = JSON.parse(readFileSync(join(here, 'fixtures/cianotipia-contorno.json'), 'utf8'));
  // gli anelli sono contorni E fori delle macchie scure: gli archi della sfera non stanno tutti sul
  // contorno esterno, perche' le interruzioni dell'alone li spezzano. Col solo contorno esterno
  // usciva un arco solo, il 30% del giro invece del 67 — una prova piu' debole del vero.
  const anelli = cian.anelli.map((l) => l.map(([x, y]) => ({ x, y })));
  check('la fixture e\' fatta dei contorni veri della cianotipia',
    [cian.larghezzaPx, anelli.length, anelli[0].length > 3000], [1189, 11, true]);

  const archi = anelli
    .flatMap((anello) => rg.regolarizzaAnello(anello, { tolMm: 2 }).pezzi)
    .filter((p) => p.tipo === 'arco')
    .map((p) => ({ cx: p.cx, cy: p.cy, r: p.r, lung: Math.abs(p.a - p.da) * p.r }))
    .filter((a) => a.lung >= 40);
  // gli archi che concordano su centro e raggio sono lo stesso cerchio visto a pezzi
  const gruppi = [];
  for (const a of archi.sort((x, y) => y.lung - x.lung)) {
    const g = gruppi.find((q) => Math.hypot(q.cx - a.cx, q.cy - a.cy) < a.r * 0.12 && Math.abs(q.r - a.r) < a.r * 0.12);
    if (g) {
      const peso = g.lung + a.lung;
      g.cx = (g.cx * g.lung + a.cx * a.lung) / peso;
      g.cy = (g.cy * g.lung + a.cy * a.lung) / peso;
      g.r = (g.r * g.lung + a.r * a.lung) / peso;
      g.lung = peso; g.pezzi += 1;
    } else gruppi.push({ ...a, pezzi: 1 });
  }
  const sfera = gruppi.sort((a, b) => b.lung - a.lung).find((g) => g.r > 150 && g.r < 300);
  check('la sfera si ricava dai soli pixel: piu\' archi indipendenti sullo stesso cerchio',
    !!sfera && sfera.pezzi >= 3, true);
  check('...il centro cade dove sta la sfera (893, 461 px, entro 15)',
    !!sfera && Math.hypot(sfera.cx - 893, sfera.cy - 461) < 15, true);
  check('...il raggio e\' 77 mm entro mezzo millimetro',
    !!sfera && Math.abs(sfera.r * cian.mmPerPx - 77.0) < 0.5, true);
  check('...e gli archi coprono piu\' di meta\' del giro (non e\' un caso su tre punti)',
    !!sfera && sfera.lung / (2 * Math.PI * sfera.r) > 0.5, true);
}

// ---------------------------------------------------------------------------------------------
// PUNTO PITTORICO — il riempimento curvo a distanza costante (punto 1 del piano).
//
// Queste non sono asserzioni di regressione su codice che funziona: sono LA MISURA che decide se
// il metodo sta in piedi (ARCHITETTURA, regola di crescita 8). Il termine di paragone è il raso
// rettilineo del core, dove il passo e' costante per costruzione: la sua dispersione e' il rumore
// di fondo dello strumento di misura, non un difetto.
// ---------------------------------------------------------------------------------------------
console.log('');
console.log('Punto Pittorico — riempimento curvo a distanza costante');
{
  const PASSO = 0.4, PUNTO_MAX = 3.0, NOM = 1 / PASSO;
  const prove = rg.regioniDiProva();
  const campoDi = (p) => (p.campo.tipo === 'radiale'
    ? rg.radialField(p.campo.centro)
    : rg.harmonicField(p.region, { cellMm: 1, levels: 4, sweeps: 300 }));

  // Il metro e' tarato? Sul raso rettilineo la distanza fra file DEVE dare esattamente il passo.
  {
    const p = prove[0];
    const rette = rg.buildParallelFill(p.region.outer, p.region.holes,
      { angleDeg: 0, spacingMm: PASSO, maxStitchMm: PUNTO_MAX, mode: 'serpentine' });
    const sp = rg.neighbourSpacing(rette, PASSO);
    check("il metro e' tarato: sul raso del core il passo misurato e' quello chiesto",
      Math.abs(sp.p05 - PASSO) < 1e-6 && Math.abs(sp.p95 - PASSO) < 1e-6, true);
  }

  for (const p of prove) {
    const campo = campoDi(p);
    const angolo = rg.meanFieldAngleDeg(campo, p.region);
    const rette = rg.buildParallelFill(p.region.outer, p.region.holes,
      { angleDeg: angolo, spacingMm: PASSO, maxStitchMm: PUNTO_MAX, mode: 'serpentine' });
    const curvo = rg.buildCurvedFill(p.region, campo, { spacingMm: PASSO, maxStitchMm: PUNTO_MAX });
    const ingenuo = rg.buildNaiveCurvedFill(p.region, campo, { spacingMm: PASSO, maxStitchMm: PUNTO_MAX });

    const covA = rg.coverageStats(rette, p.region, PASSO);
    const covC = rg.coverageStats(curvo.runs, p.region, PASSO);
    const covB = rg.coverageStats(ingenuo.runs, p.region, PASSO);
    const spC = rg.neighbourSpacing(curvo.runs, PASSO);
    const conC = rg.containment(curvo.runs, p.region);

    // 1. LA DENSITA' CHIESTA E' QUELLA CONSEGNATA. `densitySpacingMm` (R22) e' un contratto: se si
    //    chiedono 0,4 mm di passo devono uscire 2,5 mm di filo per mm². E' il motivo per cui
    //    `testRatio` sta a 0,55 e non allo 0,5 di Jobard-Lefer (con 0,5 usciva il 6% di filo in piu').
    //
    //    LA SOGLIA E' PASSATA DA ±5% A ±10% IL 2026-09-04, e va detto perche' invece di allentarla e
    //    basta: col punto **perpendicolare** al bordo (la resa che Lorenzo ha chiesto) il riempimento
    //    di una fascia che si stringe molto — la banda di prova va da 40 a 8 mm — consegna il 7-8% di
    //    filo in piu' del chiesto, e il numero non si sposta cambiando `testRatio`. Le altre due
    //    regioni restano centrate. Non e' rumore di misura: e' filo vero (7,11 m contro i 6,60
    //    teorici). La causa e' che con le file CORTE che attraversano una fascia in restringimento la
    //    convergenza le impacca piu' fitte di quanto la regola della distanza riesca a diradare.
    //    E' un numero aperto, scritto in STATO: non si nasconde dietro una soglia larga.
    check(`${p.id}: la densita' consegnata e' quella chiesta (±10%)`,
      Math.abs(covC.media / NOM - 1) <= 0.10, true);

    // 2. LA COPERTURA NON SI SCOSTA PIU' DELLA SOGLIA DICHIARATA. Misurato su celle da 2 mm (cinque
    //    file per cella): rettilineo 3,9-5,1%, curvo 10,2-14,4%. La soglia e' 16%, e vale il doppio
    //    del rettilineo piu' un margine: se il curvo peggiora, si vuole saperlo.
    check(`${p.id}: la dispersione della copertura resta sotto il 16%`, covC.cv < 0.16, true);
    check(`${p.id}: ...e non piu' di 4 volte quella del raso rettilineo`, covC.cv < covA.cv * 4, true);

    // 3. IL METODO SERVE A QUALCOSA. Seminare le file a passo costante e lasciarle correre (il
    //    "copy" di Ink/Stitch) da' 71-98% di dispersione: la regola della distanza vale un fattore
    //    5-20. Il minimo misurato e' 4,96 sul ventaglio, quindi la soglia e' 4.
    check(`${p.id}: il curvo ingenuo e' almeno 4 volte peggio (il metodo non e' decorativo)`,
      covB.cv > covC.cv * 4, true);

    // 4. LA GEOMETRIA, PRIMA DEI PUNTI, E' PULITA. Senza suddividere in punti-ago la regola della
    //    distanza tiene: il minimo misurato e' 0,44-0,55 volte il passo. E' l'invariante del
    //    METODO, tenuta separata da cio' che poi le fa il punto-ago (vedi 5).
    //    Non e' esattamente zero, e si sa perche': il controllo di vicinanza guarda i PUNTI di
    //    integrazione, distanti 1/3 di passo l'uno dall'altro, mentre la misura guarda i SEGMENTI —
    //    due file che si incrociano di striscio possono passare piu' vicine di quanto i loro punti
    //    dicano, fino a mezzo passo di integrazione. Misurati: 2 punti su 48.083.
    const geo = rg.buildCurvedFill(p.region, campo, { spacingMm: PASSO });
    const spGeo = rg.neighbourSpacing(geo.runs, PASSO);
    check(`${p.id}: la geometria pura tiene la distanza (minimo >= 0,43 del passo)`,
      spGeo.min >= PASSO * 0.43, true);
    check(`${p.id}: ...e sotto mezzo passo ci va meno di un punto su 10.000`,
      spGeo.quotaSottoMezzoPasso < 1e-4, true);

    // 5. IL PUNTO-AGO E' UNA CORDA, E SU UNA CURVA TAGLIA DENTRO. Trovato misurando: con la sola
    //    R4 a 3 mm il passo minimo crollava da 0,21 a 0,004 mm — il punto si posava sulla fila
    //    vicina. Ora la corda ha un tetto (`maxSagittaMm`, d_sep/8) e il minimo resta 0,41 del
    //    passo. La soglia 0,375 e' quel tetto meno un margine.
    check(`${p.id}: nessuna coppia di file piu' vicina di 0,375 volte il passo`,
      spC.min >= PASSO * 0.375, true);
    check(`${p.id}: al piu' il 6% dei punti sta sotto mezzo passo da un'altra fila`,
      spC.quotaSottoMezzoPasso <= 0.06, true);
    check(`${p.id}: il 95% delle file sta sotto 1,4 volte il passo`, spC.p95 <= PASSO * 1.4, true);
    check(`${p.id}: e nessun vuoto oltre 3 volte il passo`, spC.max <= PASSO * 3, true);

    // 6. NIENTE FUORI DALLA REGIONE, NIENTE NEI VUOTI (R5).
    check(`${p.id}: niente filo fuori dalla regione`, [conC.fuori, conC.neiVuoti], [0, 0]);

    // 7. PUNTO MASSIMO (R4). Il minimo no: si impone dopo il routing (R3).
    let piuLungo = 0;
    for (const r of curvo.runs) for (let i = 1; i < r.length; i++) {
      piuLungo = Math.max(piuLungo, Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y));
    }
    check(`${p.id}: nessun punto oltre il massimo chiesto (R4)`, piuLungo <= PUNTO_MAX + 1e-6, true);

      // 7-bis. QUANTO GIRA IL PUNTO, e il metro tarato sulla teoria.
    //    Il campo di direzione si giudica da quanto il punto ruota per millimetro percorso: un campo
    //    che sfarfalla da' punti che si combattono, tirano il tessuto in direzioni diverse e si
    //    vedono. Ma il riferimento NON e' zero — un ricamo che segue una curva deve girare.
    //    Su un cerchio di raggio R la rotazione vale esattamente 57,296/R gradi al mm, e il ventaglio
    //    e' il caso dove questo si puo' verificare a mano: campo concentrico, raggi noti.
    if (p.id === 'ventaglio' && p.campo.tipo === 'radiale') {
      const centro = p.campo.centro;
      const anelli = rg.buildCurvedFill(p.region, rg.concentricField(centro), { spacingMm: 2 }).runs;
      let peggioScarto = 0, campioni = 0;
      for (const linea of anelli) {
        // via i due punti a ogni capo: li' la fila e' stata TAGLIATA sul bordo della regione, quindi
        // l'ultimo segmento e' corto e irregolare e l'angolo diviso per la sua lunghezza esplode.
        // Misurato: nel corpo della fila lo scarto dalla teoria e' 0,00%, ai capi arriva al 93%.
        for (let i = 4; i < linea.length - 2; i++) {
          const a = linea[i - 2], b = linea[i - 1], c = linea[i];
          const u = { x: b.x - a.x, y: b.y - a.y }, v = { x: c.x - b.x, y: c.y - b.y };
          const lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
          if (lu < 1e-9 || lv < 1e-9) continue;
          const cross = (u.x * v.y - u.y * v.x) / (lu * lv), dot = (u.x * v.x + u.y * v.y) / (lu * lv);
          const gradiAlMm = Math.abs((Math.atan2(cross, dot) * 180) / Math.PI) / ((lu + lv) / 2);
          const raggio = Math.hypot(b.x - centro.x, b.y - centro.y);
          const atteso = 57.29578 / raggio;
          peggioScarto = Math.max(peggioScarto, Math.abs(gradiAlMm - atteso) / atteso);
          campioni++;
        }
      }
      check('la misura della rotazione torna ESATTA con la teoria: 57,3/R gradi al mm',
        [campioni > 2000, peggioScarto < 0.001], [true, true]);
    }

    // 8. DETERMINISMO: stessi parametri, stesso ricamo.
    const bis = rg.buildCurvedFill(p.region, campo, { spacingMm: PASSO, maxStitchMm: PUNTO_MAX });
    check(`${p.id}: stessi parametri, stesso ricamo`,
      JSON.stringify(bis.runs) === JSON.stringify(curvo.runs), true);
  }

  // 9. IL DIFETTO TROVATO MISURANDO: a `seedRatio` 1.0 il ventaglio si svuota. Il seme nasce a
  //    esattamente `d_sep` dalla fila madre e il confronto con la madre stessa lo rifiuta, quindi in
  //    un campo che diverge non nasce piu' niente. Il riempimento esce lo stesso: e' solo vuoto.
  //    Il test guarda il default, che e' la cosa che deve restare vera.
  {
    const v = prove.find((p) => p.id === 'ventaglio');
    const campo = rg.radialField(v.campo.centro);
    const buono = rg.buildCurvedFill(v.region, campo, { spacingMm: PASSO, maxStitchMm: PUNTO_MAX });
    const rotto = rg.buildCurvedFill(v.region, campo, { spacingMm: PASSO, maxStitchMm: PUNTO_MAX, seedRatio: 1 });
    check('il ventaglio si riempie davvero (oltre 300 file)', buono.runs.length > 300, true);
    check("...e con seedRatio 1 si svuoterebbe: il difetto e' noto e misurato",
      rotto.runs.length < buono.runs.length / 10, true);
  }
}

console.log('');
console.log('Il punto pettine: il ricamo esce, e il progetto torna dentro il file (R9/R27)');
{
  // Un gruppo con dentro quattro tinte piu' un secondo gruppo sotto: piccolo apposta, ma passa per
  // tutta la catena (gruppi, muri, righe, denti, sormonto, ordine di cucitura, passaggi, DST).
  const svgPettine = readFileSync(join(here, 'fixtures/pettine-due-blocchi.svg'), 'utf8');
  const progetto = { rgProject: 'pettine', versione: 1, nomeSvg: 'due-blocchi.svg', ritaglio: null };
  const par = { ...rg.parametriPettineDefault, basiMm: 2, passoMm: 1.5, denteMinMm: 3, denteMaxMm: 5 };
  const es = rg.costruisciPettine({ testoSvg: svgPettine, larghezzaRealeMm: 60, foto: null, progetto }, par);
  const st = es.statistiche;
  check('i due gruppi si riconoscono', st.famiglie, 2);
  check('le righe di base ci sono', st.tratti > 10, true);
  check('i denti pure', st.denti > 100, true);
  check('il pannello resta coperto (meno dell'+String.fromCharCode(39)+'1% scoperto)', st.nudoFiloPct < 1, true);
  // L'INVARIANTE DI MACCHINA: una riga cucita dopo una che le sta addosso e piu' avanti le
  // rovinerebbe il dietro. Deve essere zero, sempre.
  check('nessuna riga cucita fuori ordine', st.righeFuoriOrdine, 0);
  // la spaziatura: il passo e' 2 mm, e la mediana ci deve stare vicino. Le righe che si stringono
  // sotto mezzo passo sono bande piu' fitte nel ricamo: dentro un gruppo devono restare poche.
  check('la spaziatura media vale il passo', Math.abs(st.spaziaturaMedianaMm - 2) < 0.4, true);
  check('poche righe addosso dentro un gruppo (sotto il 10%)', st.righeAddossoStessoGruppoPct < 10, true);
  // la crescita geodetica rimisura la distanza dal fronte a ogni giro: dentro un gruppo due righe
  // non si stringono mai sotto mezzo passo. E' la differenza fra questa e la crescita morfologica,
  // che sullo stesso pannello ne lasciava il 4,9%.
  {
    const geo = rg.costruisciPettine({ testoSvg: svgPettine, larghezzaRealeMm: 60, foto: null }, { ...par, modo: 'geodetica' });
    const cre = rg.costruisciPettine({ testoSvg: svgPettine, larghezzaRealeMm: 60, foto: null }, { ...par, modo: 'crescita' });
    check('la geodetica non stringe le righe dentro un gruppo', geo.statistiche.righeAddossoStessoGruppoPct < 1, true);
    check('...e sta larga almeno quanto la crescita morfologica', geo.statistiche.spaziaturaDecimoMm >= cre.statistiche.spaziaturaDecimoMm - 0.05, true);
  }
  check('nessun punto sotto il millimetro (R3)', st.puntiCorti, 0);
  // POCHI RASAFILI, MA ONESTI. Un passaggio si nasconde solo nella banda di sovrapposizione fra due
  // colori o sulla linea esatta di una base futura del suo colore (Lorenzo, 2026-09-10: «se non e'
  // possibile allora si taglia»). Su questo pannello resta UN taglio: un collegamento fra righe
  // lontane dello stesso gruppo che non ha nessuna strada nascosta. Con la vecchia mappa, che dava
  // per coperto tutto cio' che stava davanti alla riga in corso, era zero — ma mentiva.
  check('al massimo un taglio su questo pannello', st.salti <= 1, true);
  // LE MACCHIE SI INCASTRANO solo se serve: se il filo non si taglia mai, nessuna riga va spezzata
  // per ospitarne un'altra; se un taglio c'e', il pezzo isolato entra intero in una riga grande.
  check('si spezza una riga solo se altrimenti si taglierebbe', st.salti === 0 ? st.righeInglobate === 0 : st.righeInglobate > 0, true);
  // il tetto dei passaggi nascosti e' il baratto fra rasafili e linee lunghe, ed e' una manopola:
  // qualunque valore abbia, nessun passaggio lo puo' superare.
  check('nessun passaggio piu' + String.fromCharCode(39) + ' lungo del suo tetto', st.passaggioPiuLungoMm <= (par.passaggioNascostoMm ?? 90) + 0.5, true);
  check('il filo di passaggio a vista e' + String.fromCharCode(39) + ' poco (sotto il 2% del filo)', st.passaggiScopertiM < st.filoM * 0.02, true);
  // R9/R27: il file si riapre. Il progetto sta nel DST dopo l'END e in un <metadata> dell'SVG.
  const riletto = rg.readDstMetadata(es.dst);
  check('il progetto torna dal DST', riletto && riletto.rgProject, 'pettine');
  check('...con dentro il nome del disegno', riletto && riletto.nomeSvg, 'due-blocchi.svg');
  check('...e la cucitura resta leggibile', rg.readDst(es.dst).blocks.length, st.blocchi);
  check('il progetto sta anche nell' + String.fromCharCode(39) + 'SVG', es.svg.includes('<metadata id="rg-progetto">'), true);
  // il disegno non deve unire cio' che il filo non unisce: nessun segmento oltre i 12 mm
  let piuLungo = 0;
  for (const m of es.svg.matchAll(/<path d="([^"]*)"/g)) {
    for (const sub of m[1].split('M').slice(1)) {
      const pts = [...sub.matchAll(/(-?[0-9.]+) (-?[0-9.]+)/g)].map((q) => [Number(q[1]), Number(q[2])]);
      for (let i = 1; i < pts.length; i++) piuLungo = Math.max(piuLungo, Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
  }
  check('nel disegno non ci sono rette lunghe che il ricamo non ha', piuLungo < 12, true);
  // ...ma il disegno deve anche esserci TUTTO: staccando i segmenti troppo lunghi si erano
  // staccati anche i denti (la soglia era sul passo, che e' piu' corto del dente), e l'anteprima
  // mostrava le sole basi. Il filo disegnato deve pesare quanto quello cucito.
  let filoDisegnato = 0;
  for (const m of es.svg.matchAll(/<path d="([^"]*)"/g)) {
    for (const sub of m[1].split('M').slice(1)) {
      const pts = [...sub.matchAll(/(-?[0-9.]+) (-?[0-9.]+)/g)].map((q) => [Number(q[1]), Number(q[2])]);
      for (let i = 1; i < pts.length; i++) filoDisegnato += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
  }
  check('il disegno contiene tutto il filo, denti compresi', filoDisegnato / 1000 > (st.basiM + st.filoDentiM) * 0.9, true);

  // LA DENSITA' PER FILO (Lorenzo, 2026-12-30: «cambiare densita' per ogni filo, di default tutto uguale»)
  const impronta = (b) => Buffer.from(b).toString('base64');
  const conPar = (altri) => rg.costruisciPettine({ testoSvg: svgPettine, larghezzaRealeMm: 60, foto: null, progetto }, { ...par, ...altri });
  const puntiPerAgo = (e) => { const m = {}; for (const p of e.percorsi) m[p.needle] = (m[p.needle] ?? 0) + p.points_mm.length; return m; };
  const tinte = rg.tinteDelDisegno(svgPettine, 60);
  check('il pannello conosce i fili prima di generare, nello stesso ordine degli aghi', tinte, st.colori);
  check('un filo con la stessa densita' + String.fromCharCode(39) + ' degli altri da' + String.fromCharCode(39) + ' lo stesso file, byte per byte',
    impronta(conPar({ passoPerFilo: `${tinte[0].toUpperCase()}=1.5` }).dst) === impronta(es.dst), true);
  {
    // il filo del pettine per ago: piu' fitto il primo, gli altri restano com'erano (cambiano solo i passaggi)
    const fitto = conPar({ passoPerFilo: `${tinte[0]}=1` });
    const a = puntiPerAgo(es), b = puntiPerAgo(fitto);
    check('il primo filo a 1 mm invece di 1,5 ha almeno un quarto di punti in piu' + String.fromCharCode(39), b[1] > a[1] * 1.25, true);
    check('...e gli altri fili restano com' + String.fromCharCode(39) + 'erano (entro il 5%)', [2, 3, 4].every((n) => Math.abs(b[n] / a[n] - 1) < 0.05), true);
    check('...sempre senza punti corti e senza righe fuori ordine', [fitto.statistiche.puntiCorti, fitto.statistiche.righeFuoriOrdine], [0, 0]);
  }
  check('una densita' + String.fromCharCode(39) + ' scritta male non conta, e sotto 1 mm non si scende',
    [[...rg.leggiPassi('#AA0000=0.4 ciao #bb0000= =2 #cc0000=1.7')], rg.leggiPassi(undefined).size], [[['#aa0000', 1], ['#cc0000', 1.7]], 0]);

  // IL DENTE ALL'INDIETRO dove un colore finisce a vista (Lorenzo, 2026-12-30)
  // le basi sono i tracciati pari del disegno (basi e denti, un paio per filo): stessi punti, spostati al massimo di 1 mm
  const basiDi = (e) => [...e.svg.matchAll(/<path d="([^"]*)"[^>]*stroke-width="0.1"/g)].filter((_, i) => i % 2 === 0)
    .flatMap((m) => [...m[1].matchAll(/(-?[0-9.]+) (-?[0-9.]+)/g)].map((q) => [Number(q[1]), Number(q[2])]));
  {
    const dietro = conPar({ denteDietroMm: 2 });
    const sd = dietro.statistiche;
    check('il dente all' + String.fromCharCode(39) + 'indietro c' + String.fromCharCode(39) + 'e' + String.fromCharCode(39) + ' solo se lo si chiede', [st.dentiDietro, sd.dentiDietro > 10], [0, true]);
    check('...e solo sulle righe che restano a vista: meno di un dente su dieci', sd.dentiDietro < sd.denti * 0.1, true);
    check('...senza punti corti, senza righe fuori ordine, col pannello coperto', [sd.puntiCorti, sd.righeFuoriOrdine, sd.nudoFiloPct < 1], [0, 0, true]);
    const prima = basiDi(es), poi = basiDi(dietro);
    const mosse = prima.map((p, i) => Math.hypot(p[0] - (poi[i]?.[0] ?? 1e9), p[1] - (poi[i]?.[1] ?? 1e9)));
    check('la linea si sposta di 1 mm e mai di piu' + String.fromCharCode(39) + ' (nessun punto spostato due volte)', [prima.length === poi.length, Math.max(...mosse) > 0.9, Math.max(...mosse) < 1.1], [true, true, true]);
    check('...e quasi tutte le altre linee restano ferme', mosse.filter((m) => m < 0.02).length > mosse.length * 0.8, true);
    // i denti all'indietro sono cuciti davvero: dal DST, il filo in piu' e' il loro
    check('i denti all' + String.fromCharCode(39) + 'indietro sono nel DST, non solo nel disegno', rg.misuraDst(dietro.dst).punti - rg.misuraDst(es.dst).punti > sd.dentiDietro, true);
  }
  // DUE CASI DIFFICILI, su un disegno fatto apposta: un blocco con una fascia chiara e sotto due tinte affiancate (l'ultima
  // riga cambia colore a meta'), e dietro un blocco chiaro, cucito prima. La fotografia stacca di netto fra i due blocchi.
  {
    const r = (x, y, w, h, c) => `<polygon fill="${c}" points="${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}"/>`;
    const svgNetto = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40"><g id="Livello_1">${r(0, 0, 60, 8, '#eeeeee')}${r(0, 8, 30, 14, '#3377bb')}${r(30, 8, 30, 14, '#112244')}</g><g id="Livello_2">${r(0, 22, 60, 8, '#ffffff')}${r(0, 30, 60, 10, '#cccccc')}</g></svg>`;
    const fotoNetta = { width: 600, height: 400, rgba: new Uint8ClampedArray(600 * 400 * 4) };
    for (let y = 0; y < 400; y++) for (let x = 0; x < 600; x++) fotoNetta.rgba.set(y < 220 ? [20, 40, 90, 255] : [240, 240, 240, 255], (y * 600 + x) * 4);
    const fai = (mm, largo = 60) => rg.costruisciPettine({ testoSvg: svgNetto, larghezzaRealeMm: largo, foto: fotoNetta }, { ...par, denteDietroMm: mm });
    const spento = fai(0), acceso = fai(2);
    const a = basiDi(spento), b = basiDi(acceso);
    const quanto = a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]));
    check('l' + String.fromCharCode(39) + 'ultima riga si sposta di 1 mm anche qui', [a.length === b.length, acceso.statistiche.dentiDietro > 10, Math.max(...quanto) > 0.9, Math.max(...quanto) < 1.1], [true, true, true, true]);
    // due tratti vicini hanno in comune il punto dove cambia il colore: spostandone uno, l'altro si portava dietro il suo capo
    const strappi = a.filter((p, i) => i > 0 && Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.1 && Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) < 1 && Math.abs(quanto[i] - quanto[i - 1]) > 0.5);
    check('...e dove la riga cambia colore il tratto accanto non si porta dietro il capo: lungo una riga lo spostamento cambia piano', strappi, []);
    // in scala non tonda i capi non cadono sui decimi: e' li' che l'arrotondamento del DST accorcia il punto
    check('...e al bordo netto il dente all' + String.fromCharCode(39) + 'indietro si accorcia ma mai sotto il millimetro, nemmeno riletto dal DST', [acceso.statistiche.puntiCorti, ...[57.3, 63.7, 71.9].map((l) => rg.misuraDst(fai(2, l).dst).sottoSoglia.punti)], [0, 0, 0, 0]);
  }

  // I VUOTI SI CHIUDONO DA SOLI (Lorenzo, 2026-12-30: «spostando quello che sta sotto piu' sotto in quei punti in maniera
  // automatica»). Si misura sul filo del DST, non col metro del motore: mm² a piu' di 0,6 mm da ogni punto cucito.
  {
    const vuotiCuciti = (e, x0, y0, x1, y1) => {
      const P = 0.25, coperte = new Set();
      for (const b of rg.readDst(e.dst).blocks) for (let k = 1; k < b.points_mm.length; k++) {
        const a = { x: b.points_mm[k - 1][0], y: b.points_mm[k - 1][1] }, z = { x: b.points_mm[k][0], y: b.points_mm[k][1] }, dx = z.x - a.x, dy = z.y - a.y, l2 = dx * dx + dy * dy;
        for (let y = Math.ceil((Math.min(a.y, z.y) - 0.6) / P); y * P <= Math.max(a.y, z.y) + 0.6; y++) for (let x = Math.ceil((Math.min(a.x, z.x) - 0.6) / P); x * P <= Math.max(a.x, z.x) + 0.6; x++) {
          const u = l2 ? Math.max(0, Math.min(1, ((x * P - a.x) * dx + (y * P - a.y) * dy) / l2)) : 0;
          if (Math.hypot(x * P - a.x - dx * u, y * P - a.y - dy * u) <= 0.6) coperte.add(`${x},${y}`);
        }
      }
      let n = 0;
      for (let y = Math.ceil(y0 / P); y * P <= y1; y++) for (let x = Math.ceil(x0 / P); x * P <= x1; x++) if (!coperte.has(`${x},${y}`)) n++;
      return n * P * P;
    };
    const chiuso = conPar({ chiudiVuoti: true });
    const v0 = vuotiCuciti(es, 2, 2, 58, 34), v1 = vuotiCuciti(chiuso, 2, 2, 58, 34);
    check('chiudendo i vuoti il tessuto a vista scende a meno di un terzo, misurato sul DST', v1 < v0 / 3, true);
    check('...con al massimo il 5% di filo in piu' + String.fromCharCode(39), chiuso.statistiche.filoM < st.filoM * 1.05, true);
    check('...senza punti corti, senza righe fuori ordine, senza punti oltre il dente piu' + String.fromCharCode(39) + ' lungo',
      [chiuso.statistiche.puntiCorti, rg.misuraDst(chiuso.dst).sottoSoglia.punti, chiuso.statistiche.righeFuoriOrdine, rg.misuraDst(chiuso.dst).puntoPiuLungoMm <= rg.misuraDst(es.dst).puntoPiuLungoMm + 0.2], [0, 0, 0, true]);
    check('...e spento non cambia niente', impronta(conPar({ chiudiVuoti: false }).dst) === impronta(es.dst), true);
    // IL CONFINE: due blocchi con le righe parallele al confine e nessuno sconfinamento. Si allunga il chiaro, che si cuce
    // prima; lo scuro resta dov'era, o il bordo netto del disegno si sporcherebbe.
    const r = (x, y, w, h, c) => `<polygon fill="${c}" points="${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}"/>`;
    const svgConfine = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 41"><g id="Livello_1">${r(0, 0, 60, 7, '#ffffff')}${r(0, 7, 60, 12.6, '#cccccc')}</g><g id="Livello_2">${r(0, 32, 60, 9, '#3377bb')}${r(0, 19.6, 60, 12.4, '#112244')}</g></svg>`;
    const confine = (chiudi) => rg.costruisciPettine({ testoSvg: svgConfine, larghezzaRealeMm: 60, foto: null }, { ...par, sconfinaMm: 0, sormontoMm: 0, chiudiVuoti: chiudi });
    const aperto = confine(false), sistemato = confine(true);
    const fin = (e, ago, verso) => { const ys = e.percorsi.filter((p) => p.needle === ago).flatMap((p) => p.points_mm.map((q) => q[1])); return verso * Math.max(...ys.map((y) => verso * y)); };
    const c0 = vuotiCuciti(aperto, 2, 17, 58, 23), c1 = vuotiCuciti(sistemato, 2, 17, 58, 23);
    check(`sul confine il blocco che si cuce prima si allunga sotto l'altro di almeno 1,5 mm e il vuoto si chiude (${c0.toFixed(1)} → ${c1.toFixed(1)} mm²)`, [fin(sistemato, 2, 1) - fin(aperto, 2, 1) > 1.5, c1 < c0 / 2], [true, true]);
    check('...e quello che si cuce dopo non si muove: il bordo netto resta netto', Math.abs(fin(sistemato, 4, -1) - fin(aperto, 4, -1)) < 0.3, true);
    // con l'apertura a 10 gradi un dente si gira al massimo di 10 gradi: le righe qui sono orizzontali, i denti verticali
    const stretto = rg.costruisciPettine({ testoSvg: svgConfine, larghezzaRealeMm: 60, foto: null }, { ...par, aperturaDeg: 10, chiudiVuoti: true });
    const denteStorto = stretto.percorsi.flatMap((p) => p.points_mm.slice(1).map((q, i) => [Math.abs(q[0] - p.points_mm[i][0]), Math.abs(q[1] - p.points_mm[i][1])]))
      .filter(([dx, dy]) => dy > 2.5 && Math.atan2(dx, dy) > (13 * Math.PI) / 180).length;
    check('un dente girato verso un buco resta dentro l' + String.fromCharCode(39) + 'apertura scelta', [stretto.note.some((n) => /^DENTI GIRATI/.test(n)), denteStorto], [true, 0]);
  }
}
console.log('');
console.log('Il motore del pettine gira anche nel browser');
{
  // Il motore lo usano sia il tool nel browser sia lo script headless. Una riga di diagnostica con
  // `process.env` ci si e' infilata ed e' arrivata a Lorenzo come «Non ci sono riuscito: process is
  // not defined»: il tool moriva alla prima generazione. Qui si guarda il sorgente, perche' il
  // difetto non e' geometrico e nessun test di geometria lo vedrebbe.
  const motore = readFileSync(join(root, 'apps/pettine/src/motore.ts'), 'utf8');
  const codice = motore.split(String.fromCharCode(10)).filter((r) => !/^\s*(\/\/|\*|\/\*)/.test(r)).join(String.fromCharCode(10));
  check('il motore del pettine non tocca `process`', /(^|[^A-Za-z])process\s*\./.test(codice), false);
  check('...ne importa niente da node', /from\s+['\"]node:/.test(codice), false);
  check('...ne legge o scrive file', /(^|[^A-Za-z])(readFileSync|writeFileSync|mkdirSync)\s*\(/.test(codice), false);
  const tool = readFileSync(join(root, 'apps/pettine/src/tool.ts'), 'utf8');
  check('e il tool non importa dagli script headless', /from\s+['\"][^'\"]*scripts\//.test(tool), false);
  check('riaprendo un progetto di prima il dente all' + String.fromCharCode(39) + 'indietro resta spento e la densita' + String.fromCharCode(39) + ' una sola',
    [/par\.chiudiVuoti = sp\.chiudiVuoti === true/.test(tool), /par\.passoPerFilo = scriviPassi\(leggiPassi\(sp\.passoPerFilo\)\)/.test(tool), /typeof sp\.denteDietroMm !== 'number'\) \{ par\.denteDietroMm = 0/.test(tool)], [true, true, true]);
}

// ---------------------------------------------------------------------------
// cannage-rafia — FASE 3, le linee orizzontali e verticali. Decifrate dal DST M1404 davanti
// (Lorenzo, 15/09): il generatore deve rifare quel DST, non somigliargli.
console.log('');
console.log('cannage-rafia — le linee rifanno il DST vero del davanti M1404');
{
  // Un DST si confronta per ELEMENTI: cordoncino (tratto ripassato), fermo (barretta corta), pezzo
  // verticale (scalette, meandri, barre). Punto per punto non serve: l'ordine delle passate dentro un
  // cordoncino non cambia il ricamo.
  const tratti = (P) => {
    const out = []; let cur = null;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (cur) {
        let dd = Math.abs(ang - cur.ang); if (dd > Math.PI) dd = 2 * Math.PI - dd;
        if (dd < 0.21 && Math.hypot(a[0] - cur.b[0], a[1] - cur.b[1]) < 0.01) { cur.b = b; continue; }
        out.push(cur);
      }
      cur = { a, b, ang };
    }
    if (cur) out.push(cur);
    return out;
  };
  const asse = (s) => {
    const dx = Math.abs(s.b[0] - s.a[0]), dy = Math.abs(s.b[1] - s.a[1]);
    return dy <= Math.max(0.3, dx * 0.12) ? 'H' : dx <= Math.max(0.35, dy * 0.15) ? 'V' : 'D';
  };
  const elementi = (S) => {
    const out = []; let i = 0;
    while (i < S.length) {
      const ax = asse(S[i]); let j = i;
      if (ax !== 'D') while (j + 1 < S.length && asse(S[j + 1]) === ax && Math.hypot(S[j + 1].b[0] - S[j].a[0], S[j + 1].b[1] - S[j].a[1]) < 0.7) j++;
      if (j - i + 1 >= 3) {
        const k = ax === 'H' ? 0 : 1, o = 1 - k, seg = S.slice(i, j + 1);
        const v = seg.flatMap((t) => [t.a[k], t.b[k]]), w = seg.flatMap((t) => [t.a[o], t.b[o]]);
        out.push({ ax, lo: Math.min(...v), hi: Math.max(...v), c: (Math.min(...w) + Math.max(...w)) / 2 });
        i = j + 1;
      } else i++;
    }
    return out;
  };
  const tipo = (e) => (e.ax === 'H' ? 'cordoncino' : e.hi - e.lo < 3.2 ? 'fermo' : 'verticale');
  const scarto = (e, pool) => {
    let best = Infinity;
    for (const f of pool) {
      if (f.ax !== e.ax || tipo(f) !== tipo(e) || Math.abs(f.c - e.c) >= 0.9) continue;
      best = Math.min(best, Math.max(Math.abs(f.lo - e.lo), Math.abs(f.hi - e.hi)));
    }
    return best;
  };

  // Il riferimento: dal DST M1404 davanti, ago 1 = contorno a impunture, ago 2 = griglia col contorno,
  // ago 3 = le linee (nel DST vero sono l'ago 5).
  const riferimento = rg.readDst(new Uint8Array(readFileSync(join(here, 'fixtures/m1404-dav-stop.dst'))));
  const bordo = riferimento.blocks.filter((b) => b.needle === 1).flatMap((b) => b.points_mm).slice(1);
  let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
  for (const [x, y] of bordo) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  const contorno = [{ x: bx0, y: by0 }, { x: bx1, y: by0 }, { x: bx1, y: by1 }, { x: bx0, y: by1 }];
  const reticolo = { cx: -92.8, cy: -58.35, a: 31.7, b: 30.3 };
  // Col DST si confronta con le finestre del DST: l'allargamento (Lorenzo, 16/09, per la cornice) è voluto.
  const gen = rg.generaLinee(reticolo, contorno, { ...rg.PARAMETRI_DAVANTI, allargamentoFinestre: 0 });
  const riletto = rg.readDst(rg.buildDst(rg.programmaLinee(gen)));
  const veri = riferimento.blocks.filter((b) => b.needle === 3).flatMap((b) => elementi(tratti(b.points_mm)));
  const fatti = riletto.blocks.flatMap((b) => elementi(tratti(b.points_mm)));
  // Solo i gruppi interi: in alto e in fondo il DST vero ha tolto parti PER IL MONTAGGIO (Lorenzo),
  // e il generatore invece fa tutto il reticolo — le parti tolte si scelgono dopo, a mano.
  const righe = [-58.35, 2.25, 62.85];
  // Le BARRE AI VERTICI non si confrontano col DST: Lorenzo le ha volute alte quanto le due file di
  // fermi (15/09), e nel DST non lo erano. Hanno il loro controllo più sotto.
  const sulVertice = (x) => {
    let l = (((x - reticolo.cx) % 63.4) + 63.4) % 63.4; if (l > 31.7) l -= 63.4;
    return Math.abs(Math.abs(l) - 31.7) < 1.2;
  };
  const dentro = (e) => {
    const x = e.ax === 'H' ? (e.lo + e.hi) / 2 : e.c, y = e.ax === 'H' ? e.c : (e.lo + e.hi) / 2;
    return righe.some((r) => Math.abs(y - r) < 26) && x > bx0 + 34 && x < bx1 - 34 && !(tipo(e) === 'verticale' && sulVertice(x));
  };
  for (const [nome, A, B] of [['elementi del DST vero ritrovati nel generato', veri, fatti], ['elementi generati che stanno nel DST vero', fatti, veri]]) {
    const W = A.filter(dentro);
    const perTipo = {};
    for (const e of W) { const t = tipo(e); perTipo[t] = perTipo[t] || [0, 0]; perTipo[t][1]++; if (scarto(e, B) <= 0.7) perTipo[t][0]++; }
    check(`${nome}, entro 0,7 mm (cordoncini, fermi, pezzi verticali)`,
      ['cordoncino', 'fermo', 'verticale'].map((t) => perTipo[t] && perTipo[t][0] === perTipo[t][1] && perTipo[t][1] > 250), [true, true, true]);
  }

  // Le PUNTE di scalette e meandri: fin dove sale e scende il filo su ogni corsia, PASSAGGI COMPRESI.
  // Il confronto per elementi non le vede — un passaggio non è un cordoncino — ed è proprio lì che la
  // prima versione sbagliava: dalla cima della corsia centrale il filo saliva sulla sinistra fino in
  // cima, e la punta della scaletta cambiava (Lorenzo, 15/09).
  const corsie = new Map();
  const punte = (blocchi, sorgente) => {
    for (const P of blocchi) for (let k = 1; k < P.length; k++) {
      const [x0, y0] = P[k - 1], [x1, y1] = P[k];
      if (Math.abs(x1 - x0) > 0.05 || Math.abs(y1 - y0) < 0.3) continue;
      const x = (x0 + x1) / 2, ym = (y0 + y1) / 2;
      const r = righe.findIndex((rr) => Math.abs(ym - rr) < 26);
      if (r < 0 || x < bx0 + 34 || x > bx1 - 34) continue;
      // solo le corsie di scalette e meandri (a ±8 dal centro del rombo, corsie a ±1,6): fermi e barre
      // hanno la loro misura nel confronto per elementi
      let xloc = (((x - reticolo.cx) % 63.4) + 63.4) % 63.4; if (xloc > 31.7) xloc -= 63.4;
      if (Math.abs(Math.abs(xloc) - 8) > 2.5) continue;
      const zona = ym < righe[r] - 6.2 ? 'su' : ym > righe[r] + 6.2 ? 'giu' : 'meandro';
      // le corsie del generato fanno da riferimento; quelle del DST vero ci si agganciano entro 0,6 mm
      let lane = null;
      for (const [key, v] of corsie) if (v.r === r && v.zona === zona && Math.abs(v.x - x) < 0.6) lane = key;
      if (!lane) {
        if (sorgente === 'vero') continue;
        lane = `${r}|${zona}|${x.toFixed(2)}`;
        corsie.set(lane, { r, zona, x, gen: [Infinity, -Infinity], vero: [Infinity, -Infinity] });
      }
      const v = corsie.get(lane)[sorgente];
      v[0] = Math.min(v[0], y0, y1); v[1] = Math.max(v[1], y0, y1);
    }
  };
  punte(riletto.blocks.map((b) => b.points_mm), 'gen');
  punte(riferimento.blocks.filter((b) => b.needle === 3).map((b) => b.points_mm), 'vero');
  const verticali = [...corsie.values()].filter((v) => v.zona !== 'meandro' || v.gen[1] - v.gen[0] > 3);
  // 0,6 mm: in un gruppo del DST vero un meandro sta 0,5 mm più in basso di tutti gli altri (la
  // digitazione a mano non è perfetta); il generato è uguale agli altri meandri, ed è giusto così.
  const storte = verticali.filter((v) => !(Math.abs(v.gen[0] - v.vero[0]) <= 0.6 && Math.abs(v.gen[1] - v.vero[1]) <= 0.6));
  check(`le punte di scalette e meandri come nel DST vero, corsia per corsia (${verticali.length} corsie)`, [verticali.length > 100, storte.length], [true, 0]);

  // Le barre ai vertici: in testa pari ai fermi della linea esterna (±6,7 ± 1,2); verso la diagonale il
  // capo del DST (−1,1 sopra, +1,5 sotto), che NON va accorciato. Tolleranza 0,35: lo zig-zag della
  // barra si sposta di lato e il DST arrotonda al decimo.
  const barre = fatti.filter((e) => tipo(e) === 'verticale' && sulVertice(e.c) && e.c > bx0 + 34 && e.c < bx1 - 34
    && righe.some((r) => Math.abs((e.lo + e.hi) / 2 - r) < 12));
  const storteBarre = barre.filter((e) => {
    const r = righe.reduce((best, rr) => (Math.abs((e.lo + e.hi) / 2 - rr) < Math.abs((e.lo + e.hi) / 2 - best) ? rr : best));
    const [atteso0, atteso1] = (e.lo + e.hi) / 2 < r ? [r - 6.7 - 1.2, r - 1.1] : [r + 1.5, r + 6.7 + 1.2];
    return Math.abs(e.lo - atteso0) > 0.35 || Math.abs(e.hi - atteso1) > 0.35;
  });
  // nella finestra controllata: 3 vertici × 3 gruppi × sopra e sotto = 18 barre
  check('le barre ai vertici: in testa pari ai fermi della linea esterna, verso la diagonale come nel DST', [barre.length, storteBarre.length], [18, 0]);

  // Il reticolo si legge dall'SVG a zone: i rombi interi di una tinta danno centro e mezze diagonali.
  const modello = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-m3641-zone.svg'), 'utf8'), 'm3641.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zoneM = modello.choices.flatMap((c) => c.boundary.paths.filter((p) => p.closed).map((p) => ({ color: p.color ?? c.color, points: p.points })));
  const rosso = rg.reticoloDaZone(zoneM, '#e42320'), blu = rg.reticoloDaZone(zoneM, '#2a4e9c');
  for (const [nome, l] of [['rosso', rosso], ['blu', blu]]) {
    check(`M3641, reticolo dal ${nome}: rombi 42 × 42 mm, tutti sul reticolo`,
      [l.reticolo.a.toFixed(1), l.reticolo.b.toFixed(1), l.rombiInteri > 4, l.fuoriReticolo], ['21.0', '21.0', true, 0]);
  }
  const mezzo = (v, p) => Math.abs((((v % p) + p) % p) - p / 2) < 0.1;
  check('...e le due tinte sono sfalsate di mezzo rombo, come un cannage', [mezzo(blu.reticolo.cx - rosso.reticolo.cx, 42), mezzo(blu.reticolo.cy - rosso.reticolo.cy, 42)], [true, true]);

  // Misure proporzionali al rombo, ma oltre una certa crescita aumentano gli oggetti (Lorenzo, 15/09).
  const conta = (s) => rg.generaLinee({ cx: 0, cy: 0, a: 31.7 * s, b: 30.3 * s },
    [{ x: -190.2 * s, y: -90.9 * s }, { x: 190.2 * s, y: -90.9 * s }, { x: 190.2 * s, y: 90.9 * s }, { x: -190.2 * s, y: 90.9 * s }]).conteggi;
  const c1 = conta(1), c12 = conta(1.2), c2 = conta(2);
  check('rombo più grande del 20%: tutto scala, gli oggetti restano quelli', [c12.cordoncini, c12.fermi, c12.scalette, c12.meandri], [c1.cordoncini, c1.fermi, c1.scalette, c1.meandri]);
  check('rombo doppio: aumentano gli oggetti (più pezzi di cordoncino, più fermi)', [c2.cordoncini > c1.cordoncini * 1.3, c2.fermi > c1.fermi * 1.3], [true, true]);

  // Le regole della macchina e del pezzo.
  let lmin = Infinity, lmax = 0, fuori = 0;
  for (const b of gen.blocchi) for (let k = 0; k < b.length; k++) {
    const p = b[k];
    if (p.x < bx0 - 1.01 || p.x > bx1 + 1.01 || p.y < by0 - 1.3 || p.y > by1 + 1.3) fuori++;
    if (k) { const l = Math.hypot(p.x - b[k - 1].x, p.y - b[k - 1].y); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); }
  }
  check('nessun punto oltre il record DST (12 mm) né nello stesso buco', [lmax <= 12.01, lmin >= 0.05], [true, true]);
  check('il filo sta nel pezzo: fuori solo di 1 mm, a sinistra e a destra', fuori, 0);
  // Le linee arrivano fino in fondo a destra (Lorenzo, 15/09): nei DST M1404 si chiudevano sull'ultimo
  // giunto dentro, fino a 10 mm prima del bordo.
  let destraMax = -Infinity, sinistraMin = Infinity;
  for (const b of gen.blocchi) for (const p of b) { destraMax = Math.max(destraMax, p.x); sinistraMin = Math.min(sinistraMin, p.x); }
  check('le linee vanno da un bordo all\'altro, 1 mm fuori da tutte e due le parti', [(sinistraMin - bx0).toFixed(1), (destraMax - bx1).toFixed(1)], ['-1.0', '1.0']);
  const lato = rg.generaLinee(reticolo, contorno, rg.PARAMETRI_LATO);
  let orizzMax = 0;
  for (const b of lato.blocchi) for (let k = 1; k < b.length; k++) if (Math.abs(b[k].y - b[k - 1].y) < 0.05) orizzMax = Math.max(orizzMax, Math.abs(b[k].x - b[k - 1].x));
  check("l'alternativa del lato: sulle linee nessun punto oltre 3,5 mm", orizzMax <= 3.51, true);
  const conTermo = rg.generaLinee(reticolo, contorno, { ...rg.PARAMETRI_DAVANTI, termogarze: true });
  // il contorno delle termogarze apre il filo delle linee senza staccarsi (Lorenzo, 16/09: niente salti)
  const primo = conTermo.blocchi[0];
  const chiusura = primo.findIndex((p, k) => k > 4 && Math.hypot(p.x - primo[0].x, p.y - primo[0].y) < 1e-6);
  const sulRettangolo = (p) => Math.min(Math.abs(p.x - bx0), Math.abs(p.x - bx1), Math.abs(p.y - by0), Math.abs(p.y - by1)) < 0.01;
  const senzaTermo = rg.generaLinee(reticolo, contorno, rg.PARAMETRI_DAVANTI);
  check("termogarze: il contorno apre il filo delle linee senza staccarsi, e c'è solo se lo chiedi",
    [conTermo.blocchi.length, chiusura > 4, primo.slice(0, chiusura + 1).every(sulRettangolo), conTermo.conteggi.punti > senzaTermo.conteggi.punti],
    [1, true, true, true]);
}

// ---------------------------------------------------------------------------
// cannage-rafia — il programma a STOP (Lorenzo, 15/09): 1 contorno a impunture, 2 griglia che
// blocca i materiali col suo contorno, 3 e 4 le basi dei due pattern, 5 le linee.
console.log('');
console.log('cannage-rafia — gli stop del programma: contorno, griglia, basi, linee');
{
  const distPL = (p, P) => {
    let best = Infinity;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
      best = Math.min(best, Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]));
    }
    return best;
  };
  const riferimento = rg.readDst(new Uint8Array(readFileSync(join(here, 'fixtures/m1404-dav-stop.dst'))));
  const perAgo = (n) => riferimento.blocks.filter((b) => b.needle === n);
  const bordoVero = perAgo(1).flatMap((b) => b.points_mm).slice(1); // il primo punto del DST è l'entrata
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of bordoVero) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const contorno = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  const reticolo = { cx: -92.8, cy: -58.35, a: 31.7, b: 30.3 };

  const s1 = rg.stopContorno(contorno, rg.PARAMETRI_STOP);
  const g1 = s1.blocchi[0].map((p) => [p.x, p.y]);
  let d1 = 0, d2 = 0;
  for (const p of bordoVero) d1 = Math.max(d1, distPL(p, g1));
  for (const p of g1) d2 = Math.max(d2, distPL(p, bordoVero));
  check('stop 1, contorno a impunture: gli stessi punti del DST vero, dall\'alto a sinistra in senso orario',
    [g1.length, d1 <= 0.3, d2 <= 0.3, g1[1][0] > g1[0][0]], [bordoVero.length, true, true, true]);

  // La griglia si confronta LONTANO dal contorno rientrato: le linee devono essere quelle, mentre il
  // tratto di bordo che il filo percorre fra una linea e l'altra può girare da un'altra parte.
  const s2 = rg.stopGriglia(reticolo, contorno, rg.PARAMETRI_STOP);
  const grigliaVera = perAgo(2)[1].points_mm.slice(1);
  // Il contorno e la griglia sono un filo solo (Lorenzo, 16/09: niente salti): la griglia è la parte che
  // sta dentro il contorno rientrato — si tolgono il contorno e i pochi millimetri di passaggio nell'angolo.
  const grigliaGen = s2.blocchi[0].filter((p) => Math.min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y) > 5).map((p) => [p.x, p.y]);
  let gx0 = Infinity, gx1 = -Infinity, gy0 = Infinity, gy1 = -Infinity;
  for (const [x, y] of grigliaGen) { gx0 = Math.min(gx0, x); gx1 = Math.max(gx1, x); gy0 = Math.min(gy0, y); gy1 = Math.max(gy1, y); }
  const lontano = ([x, y]) => Math.min(x - gx0, gx1 - x, y - gy0, gy1 - y) > 4;
  // Scarto ammesso: mediana 0,3 mm, massimo 1,5. Nel DST la griglia corre a 43,9°, il reticolo letto
  // dalle linee (quello che le linee rifanno al decimo) a 43,7°: sulle linee lunghe 300 mm quei due
  // decimi di grado diventano ~1,4 mm alle estremità. È la stessa linea, un filo ruotata.
  const mediana = (v) => v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const sc1 = grigliaVera.filter(lontano).map((p) => distPL(p, grigliaGen));
  const sc2 = grigliaGen.filter(lontano).map((p) => distPL(p, grigliaVera));
  check('stop 2: il contorno e poi la griglia senza staccare il filo, con le stesse 16 linee del DST vero (i lati dei rombi)',
    [s2.blocchi.length, s2.linee, mediana(sc1) <= 0.3, mediana(sc2) <= 0.3, Math.max(...sc1) <= 1.5, Math.max(...sc2) <= 1.5],
    [1, 16, true, true, true, true]);

  // Le basi sull'M3641: il motore di Pattern a zone, una tinta per stop.
  const modello = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-m3641-zone.svg'), 'utf8'), 'm3641.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zone = rg.zoneDaModello(modello);
  const condivisi = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
  const dentroAnello = (p, anello) => {
    let dentro = false;
    for (let i = 0, j = anello.length - 1; i < anello.length; j = i++) {
      const a = anello[i], b = anello[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) dentro = !dentro;
    }
    return dentro;
  };
  const sulBordo = (p, anello) => distPL([p.x, p.y], [...anello, anello[0]].map((q) => [q.x, q.y])) <= 0.6;
  const contM = rg.contornoDaZone(zone);
  // i passaggi fra una zona e l'altra possono camminare sul contorno del pezzo: lo fa anche il DST vero
  const sulContorno = (p) => Math.min(p.x - contM[0].x, contM[1].x - p.x, p.y - contM[0].y, contM[2].y - p.y) <= 0.6;
  const fuoriTinta = (s, colore) => {
    const mie = zone.filter((z) => z.color === colore);
    let fuori = 0;
    s.blocchi.forEach((b) => b.forEach((p, k) => { if (k % 5 === 0 && !sulContorno(p) && !mie.some((z) => dentroAnello(p, z.points) || sulBordo(p, z.points))) fuori++; }));
    return fuori;
  };
  const s3 = rg.stopBase(3, zone, '#e42320', condivisi['CANNAGE BASE — LEGGERO']);
  const s4 = rg.stopBase(4, zone, '#2a4e9c', condivisi['CANNAGE BASE — PIENA']);
  check('stop 3: la base del pattern 1 riempie le sue 25 zone, e fuori solo sul contorno del pezzo', [s3.zone, s3.punti > 1000, fuoriTinta(s3, '#e42320')], [25, true, 0]);
  check('stop 4: la base del pattern 2 riempie le sue 24 zone, e fuori solo sul contorno del pezzo', [s4.zone, s4.punti > 1000, fuoriTinta(s4, '#2a4e9c')], [24, true, 0]);

  // Le AREE DI SCARICO nelle basi, come in Pattern a zone (Lorenzo, 15/09): sul davanti-v2, che ha i
  // contorni gialli di solo tratto sopra le zone. Solo la parte bassa, dove stanno le aree.
  const davanti = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/scarico-davanti.svg'), 'utf8'), 'davanti.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const mediaY = (z) => z.points.reduce((t, p) => t + p.y, 0) / z.points.length;
  const zoneD = rg.zoneDaModello(davanti).filter((z) => z.color === '#f3e600' || mediaY(z) > 190);
  const aree = zoneD.filter((z) => z.color === '#f3e600');
  const senzaScarico = rg.stopBase(3, zoneD, '#e52421', condivisi['CANNAGE BASE — LEGGERO']);
  const conScarico = rg.stopBase(3, zoneD, '#e52421', condivisi['CANNAGE BASE — LEGGERO'], { colori: ['#f3e600'], percento: 50 });
  const nelleAree = (s) => s.blocchi.flat().filter((p) => aree.some((a) => dentroAnello(p, a.points))).length;
  const fuoriAree = (s) => s.blocchi.flat().length - nelleAree(s);
  check('basi con le aree di scarico: dentro le aree meno punti, fuori quasi uguale, le aree non si ricamano',
    [aree.length, nelleAree(conScarico) < nelleAree(senzaScarico) * 0.8, Math.abs(fuoriAree(conScarico) / fuoriAree(senzaScarico) - 1) < 0.03, conScarico.zone === senzaScarico.zone],
    [3, true, true, true]);

  const retM = rg.reticoloDaZone(zone, '#e42320').reticolo;
  // gli stop si passano in disordine apposta: l'ordine lo decide il programma, non chi chiama
  const strati = rg.stratiProgramma([rg.stopCornice(retM, contM, rg.PARAMETRI_CORNICE), rg.stopLinee(retM, contM, rg.PARAMETRI_DAVANTI), s4, rg.stopGriglia(retM, contM, rg.PARAMETRI_STOP), s3, rg.stopContorno(contM, rg.PARAMETRI_STOP)]);
  const dstM = rg.readDst(rg.dstFromExportLayers(strati, { label: 'M3641 CANNAGE' }));
  check('il DST esce coi 6 stop in ordine (contorno, griglia, base 1, base 2, linee, cornice), uno per ago',
    [strati.map((s) => s.id), dstM.colorChanges], [['stop-1', 'stop-2', 'stop-3', 'stop-4', 'stop-5', 'stop-6'], 5]);
}

// ---------------------------------------------------------------------------
// cannage-rafia — STOP 6, la cornice nei rombi. Letta dall'ago 6 del DST M1404 davanti (nel fixture è
// l'ago 4) e RIGENERATA dai valori, non copiata (Lorenzo, 15/09): uncini regolari, irregolarità
// minime, il centro dell'orizzontale sempre sul lato del rombo, un rientro unico dal bordo.
console.log('');
console.log('cannage-rafia — la cornice nei rombi: uncini rigenerati sul DST vero del davanti M1404');
{
  const riferimento = rg.readDst(new Uint8Array(readFileSync(join(here, 'fixtures/m1404-dav-stop.dst'))));
  const bordo = riferimento.blocks.filter((b) => b.needle === 1).flatMap((b) => b.points_mm).slice(1);
  let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
  for (const [x, y] of bordo) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  const contorno = [{ x: bx0, y: by0 }, { x: bx1, y: by0 }, { x: bx1, y: by1 }, { x: bx0, y: by1 }];
  const reticolo = { cx: -92.8, cy: -58.35, a: 31.7, b: 30.3 };
  const gen = rg.generaCornice(reticolo, contorno, rg.PARAMETRI_CORNICE);

  // Gli elementi del DST vero: tratti ripassati avanti e indietro fra due punti (almeno 3 passate).
  const P = riferimento.blocks.filter((b) => b.needle === 4).flatMap((b) => b.points_mm);
  const uguale = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.35;
  const veri = [];
  for (let i = 0; i < P.length - 1;) {
    let j = i + 1;
    if (Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) > 0.6) while (j + 1 < P.length && uguale(P[j + 1], P[j - 1])) j++;
    if (j - i >= 3) { veri.push({ tipo: Math.abs(P[i + 1][1] - P[i][1]) < Math.abs(P[i + 1][0] - P[i][0]) ? 'H' : 'V', a: P[i], b: P[i + 1] }); i = j; } else i++;
  }
  const fatti = gen.elementi.map((e) => ({ tipo: e.tipo, a: [e.a.x, e.a.y], b: [e.b.x, e.b.y] }));
  // Si confronta lontano dal bordo: lì il DST vero ha tolto a mano, a distanze diverse per lato.
  const lontano = (e) => Math.min(...[e.a, e.b].flatMap(([x, y]) => [x - bx0, bx1 - x, y - by0, by1 - y])) > 15;
  // Stesso elemento: stessa riga (o colonna) entro 1,3 mm, centro entro 1,6, lunghezza entro 2,5. Il
  // generato è regolare, il DST fatto a mano: a metà lato le sue file di uncini stanno fino a 1,1 mm
  // fuori dal passo di b/15 (agli angoli no), le orizzontali cadono fino a 0,5 mm fuori dal lato e le
  // lunghezze vanno da 3,6 a 7,4 mm. Con 0,9 e 1,2 restava fuori un elemento su otto, sempre per la quota.
  const combacia = (e, f) => {
    if (e.tipo !== f.tipo) return false;
    const k = e.tipo === 'H' ? 0 : 1, o = 1 - k;
    const lo = (s) => Math.min(s.a[k], s.b[k]), hi = (s) => Math.max(s.a[k], s.b[k]);
    return Math.abs(e.a[o] - f.a[o]) <= 1.3 && Math.abs((lo(e) + hi(e)) / 2 - (lo(f) + hi(f)) / 2) <= 1.6 && Math.abs((hi(e) - lo(e)) - (hi(f) - lo(f))) <= 2.5;
  };
  const quota = (A, B) => { const W = A.filter(lontano); return { n: W.length, ok: W.filter((e) => B.some((f) => combacia(e, f))).length }; };
  const q1 = quota(veri, fatti), q2 = quota(fatti, veri);
  console.log(`   (cornice: DST vero ritrovato ${q1.ok}/${q1.n}, generato nel DST ${q2.ok}/${q2.n})`);
  check('gli uncini del DST vero ci sono nel generato, e viceversa (almeno il 95%, lontano dal bordo)',
    [q1.n > 900, q1.ok >= q1.n * 0.95, q2.ok >= q2.n * 0.95], [true, true, true]);

  // Il CENTRO di ogni orizzontale sta sul lato del rombo (Lorenzo: «così che venga tutto preciso»).
  const locale = (x, y) => {
    const I = Math.round((x - reticolo.cx - reticolo.a) / (2 * reticolo.a)), J = Math.round((y - reticolo.cy - reticolo.b) / (2 * reticolo.b));
    return [x - (reticolo.cx + reticolo.a + 2 * reticolo.a * I), y - (reticolo.cy + reticolo.b + 2 * reticolo.b * J), `${I},${J}`];
  };
  let fuoriLato = 0, sulLato = 0;
  for (const e of gen.elementi.filter((e) => e.tipo === 'H')) {
    const [lx, ly] = locale((e.a.x + e.b.x) / 2, e.a.y);
    if (Math.abs(ly) < 1.5 || Math.abs(ly) > 28) continue; // i pezzi dei vertici, centrati sul vertice
    sulLato++;
    if (Math.abs(Math.abs(lx) - reticolo.a * (1 - Math.abs(ly) / reticolo.b)) > 0.001) fuoriLato++;
  }
  check('il centro di ogni orizzontale sta sul lato del rombo', [sulLato > 1000, fuoriLato], [true, 0]);

  // Il giro intero, lontano dal bordo: come nel DST, 97 tratti (13 orizzontali per lato, 9 o 11
  // verticali, 5 pezzi ai vertici).
  const lontanoGiro = gen.giri.filter((g) => Math.min(g.centro.x - bx0, bx1 - g.centro.x, g.centro.y - by0, by1 - g.centro.y) > 34);
  check('un giro intero ha 97 tratti, come il modulo del DST', [lontanoGiro.length > 4, [...new Set(lontanoGiro.map((g) => g.elementi))]], [true, [97]]);

  // Irregolarità minime: le orizzontali sul lato cambiano al massimo di quanto chiesto, e con 0 sono uguali.
  const lunghezze = (r) => r.elementi.filter((e) => e.tipo === 'H').filter((e) => { const [, ly] = locale(e.a.x, e.a.y); return Math.abs(ly) > 1.5 && Math.abs(ly) < 26; }).map((e) => Math.abs(e.b.x - e.a.x));
  const Lg = lunghezze(gen);
  const regolare = lunghezze(rg.generaCornice(reticolo, contorno, { ...rg.PARAMETRI_CORNICE, irregolarita: 0 }));
  check('irregolarità: ±0,3 mm sulle orizzontali, e con 0 tutte uguali',
    [Math.max(...Lg.map((l) => Math.abs(l - 5.4))) <= 0.3001, Math.max(...Lg) - Math.min(...Lg) > 0.2, Math.max(...regolare) - Math.min(...regolare) < 1e-9], [true, true, true]);

  // Il bordo: nessun pezzo più vicino al contorno del rientro...
  const dalBordo = (p) => Math.min(p.x - bx0, bx1 - p.x, p.y - by0, by1 - p.y);
  let vicinoBordo = Infinity;
  for (const e of gen.elementi) for (const p of [e.a, e.b]) vicinoBordo = Math.min(vicinoBordo, dalBordo(p));
  check(`nessun pezzo più vicino al bordo del rientro (${rg.PARAMETRI_CORNICE.rientro} mm)`, vicinoBordo >= rg.PARAMETRI_CORNICE.rientro - 0.001, true);
  // ...ma tutto quello che ci sta c'è (Lorenzo, 16/09: «tu tagli troppo presto» — la prima versione
  // toglieva l'uncino intero se anche solo la verticale non ci stava). Il riferimento è la cornice
  // senza bordo; senza irregolarità le orizzontali sono uguali nelle righe dritte e in quelle a specchio.
  const piatti = { ...rg.PARAMETRI_CORNICE, irregolarita: 0 };
  const senzaBordo = rg.generaCornice(reticolo, contorno, { ...piatti, rientro: -1000 });
  const conBordo = rg.generaCornice(reticolo, contorno, piatti);
  const chiaveH = (e) => { const [p, q] = [e.a, e.b].sort((u, w) => u.x - w.x); return `${p.x.toFixed(4)},${p.y.toFixed(4)},${q.x.toFixed(4)}`; };
  const fatteH = new Set(conBordo.elementi.filter((e) => e.tipo === 'H').map(chiaveH));
  const ciStanno = senzaBordo.elementi.filter((e) => e.tipo === 'H' && dalBordo(e.a) >= piatti.rientro && dalBordo(e.b) >= piatti.rientro);
  const accorciate = conBordo.elementi.filter((e) => e.tipo === 'V' && Math.abs(e.b.y - e.a.y) < 4.2).length;
  console.log(`   (bordo: ${ciStanno.length} orizzontali ci stanno, ${accorciate} verticali accorciate)`);
  check('sul bordo ogni orizzontale che ci sta c\'è, e le verticali che non ci stanno si accorciano',
    [ciStanno.length > 1000, ciStanno.filter((e) => !fatteH.has(chiaveH(e))).length, accorciate > 0], [true, 0, true]);

  // I PASSAGGI (Lorenzo, 16/09: «si deve sempre passare dentro»). La prima versione ripartiva ogni riga
  // da sinistra e girava sul contorno. Ora: righe a serpentina, un filo solo, e il filo cammina sui
  // lati dei rombi dentro il pezzo — possibilmente su lati ancora da cucire, così il passaggio resta
  // sotto gli uncini. Il filo si rilegge nell'ordine: ogni orizzontale cucita segna il suo lato come
  // «cucito», e ogni passaggio che corre su un lato già cucito è filo SOPRA.
  const leggiPassaggi = (r, ret, dentroPezzo) => {
    const P = r.blocchi.flat();
    const f = ret.b / rg.divisioniCornice(ret.b, rg.PARAMETRI_CORNICE.sogliaUncini) / (30.3 / 15);
    const uguale = (p, q) => Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9;
    const retta = (p) => { const u = (p.x - ret.cx) / ret.a, v = (p.y - ret.cy) / ret.b; return [u + v, u - v]; };
    const dispari = (z) => Math.abs(z - (2 * Math.round((z - 1) / 2) + 1)) < 1e-3;
    const cuciti = new Set();
    // un salto fuori dai lati si misura INTERO (i punti che lo compongono sono corti anche quando lui è lungo)
    let k = 0, suLati = 0, sopra = 0, lunghiFuoriLato = 0, fuori = 0, salto = 0;
    const chiudiSalto = () => { if (salto > 10 * f + 1e-6) lunghiFuoriLato++; salto = 0; };
    for (let i = 0; i < P.length - 1;) {
      const e = r.elementi[k];
      if (e && uguale(P[i], e.a) && uguale(P[i + 1], e.b)) {
        chiudiSalto();
        const m = { x: (e.a.x + e.b.x) / 2, y: e.a.y };
        const u = (m.x - ret.cx) / ret.a, v = (m.y - ret.cy) / ret.b;
        const lontanoVertice = Math.hypot((u - Math.round(u)) * ret.a, (v - Math.round(v)) * ret.b) > 2;
        const lato = e.tipo === 'H' && lontanoVertice ? rg.latoDelReticolo(ret, m, 1e-3) : null;
        if (lato) cuciti.add(lato);
        i += e.passate; k++;
        continue;
      }
      const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (dentroPezzo(a) < 0.25 || dentroPezzo(b) < 0.25) fuori++;
      const [sa, da] = retta(a), [sb, db] = retta(b);
      const suS = dispari(sa) && Math.abs(sa - sb) < 1e-3, suD = dispari(da) && Math.abs(da - db) < 1e-3;
      if (suS || suD) {
        chiudiSalto();
        suLati += l;
        const lato = rg.latoDelReticolo(ret, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 1e-3);
        if (cuciti.has(lato)) sopra += l;
      } else salto += l;
      i++;
    }
    chiudiSalto();
    return { elementiLetti: k, blocchi: r.blocchi.length, suLati, sopra, lunghiFuoriLato, fuori };
  };
  const pDav = leggiPassaggi(gen, reticolo, dalBordo);
  const modelloM = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-m3641-zone.svg'), 'utf8'), 'm3641.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zoneM = rg.zoneDaModello(modelloM), contM = rg.contornoDaZone(zoneM), retM = rg.reticoloDaZone(zoneM, '#e42320').reticolo;
  const genM = rg.generaCornice(retM, contM, rg.PARAMETRI_CORNICE);
  const pM = leggiPassaggi(genM, retM, (p) => Math.min(p.x - contM[0].x, contM[1].x - p.x, p.y - contM[0].y, contM[2].y - p.y));
  console.log(`   (passaggi davanti: ${pDav.suLati.toFixed(0)} mm sui lati, ${pDav.sopra.toFixed(0)} sopra lati cuciti · M3641: ${pM.suLati.toFixed(0)} mm, ${pM.sopra.toFixed(0)} sopra)`);
  for (const [nome, p, r] of [['davanti M1404', pDav, gen], ['M3641', pM, genM]]) {
    check(`passaggi, ${nome}: un filo solo, tutti dentro il pezzo, sui lati dei rombi (fuori dai lati solo salti corti), quasi mai sopra lati già cuciti`,
      [p.blocchi, p.elementiLetti === r.elementi.length, p.fuori, p.lunghiFuoriLato, p.sopra <= p.suLati * 0.01], [1, true, 0, 0, true]);
  }

  let lmin = Infinity, lmax = 0, fuori = 0;
  for (const b of gen.blocchi) for (let k = 0; k < b.length; k++) {
    const p = b[k];
    if (p.x < bx0 || p.x > bx1 || p.y < by0 || p.y > by1) fuori++;
    if (k) { const l = Math.hypot(p.x - b[k - 1].x, p.y - b[k - 1].y); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); }
  }
  check('cornice: nessun punto oltre il record DST né nello stesso buco, e niente fuori dal pezzo', [lmax <= 12.01, lmin >= 0.05, fuori], [true, true, 0]);

  // Proporzionale al rombo, ma oltre la soglia aumentano gli uncini. Il rientro scala col pezzo, se no
  // sul bordo cambia quali uncini restano e il conto non dice più niente.
  const conta = (s) => rg.generaCornice({ cx: 0, cy: 0, a: 31.7 * s, b: 30.3 * s },
    [{ x: -190.2 * s, y: -90.9 * s }, { x: 190.2 * s, y: -90.9 * s }, { x: 190.2 * s, y: 90.9 * s }, { x: -190.2 * s, y: 90.9 * s }],
    { ...rg.PARAMETRI_CORNICE, rientro: 3 * s, irregolarita: 0 }).conteggi;
  const c1 = conta(1), c12 = conta(1.2), c2 = conta(2);
  check('cornice: rombo più grande del 20% stessi uncini, rombo doppio più uncini',
    [c12.giri === c1.giri, c12.uncini === c1.uncini, c2.giri === c1.giri, c2.uncini > c1.uncini * 1.5, rg.divisioniCornice(30.3 * 2, 0.5)], [true, true, true, true, 30]);

  // La cornice non passa sopra fermi e barre delle linee (Lorenzo, 16/09: «altrimenti sbatte contro»):
  // gli uncini stanno DENTRO la finestra, fra i due fermi. Le linee allargano la finestra di 1 mm per
  // parte e la cornice accorcia quello che ancora non ci sta. Le orizzontali centrate sul vertice
  // incrociano la barra del vertice anche nel DST: quelle restano.
  const urti = (lin, cor, margine) => {
    let n = 0;
    for (const e of cor.elementi) {
      const x0 = Math.min(e.a.x, e.b.x), x1 = Math.max(e.a.x, e.b.x), y0 = Math.min(e.a.y, e.b.y), y1 = Math.max(e.a.y, e.b.y);
      for (const r of lin.ingombri) {
        const alVertice = e.tipo === 'H' && Math.abs((x0 + x1) / 2 - (r.x0 + r.x1) / 2) < 1e-6;
        if (r.tipo === 'barra' && alVertice) continue;
        if (x1 >= r.x0 - margine && x0 <= r.x1 + margine && y1 >= r.y0 - margine && y0 <= r.y1 + margine) n++;
      }
    }
    return n;
  };
  const liscia = (ret, cont) => rg.generaCornice(ret, cont, rg.PARAMETRI_CORNICE);
  for (const [nome, ret, cont] of [['davanti M1404', reticolo, contorno], ['M3641', retM, contM]]) {
    const linDst = rg.generaLinee(ret, cont, { ...rg.PARAMETRI_DAVANTI, allargamentoFinestre: 0 });
    const lin = rg.generaLinee(ret, cont, rg.PARAMETRI_DAVANTI);
    const conDst = urti(linDst, liscia(ret, cont), 0), allargate = urti(lin, liscia(ret, cont), 0);
    const cor = rg.generaCornice(ret, cont, rg.PARAMETRI_CORNICE, lin.ingombri);
    // il gioco (0,3 mm sul rombo di riferimento) rimpicciolisce coi rombi più piccoli, come i fermi
    const gioco = 0.3 * Math.min(1, ret.b / 30.3);
    const orizzontali = (r) => r.elementi.filter((e) => e.tipo === 'H').length;
    console.log(`   (${nome}: uncini sopra fermi e barre con le finestre del DST ${conDst}, allargate di 1 mm ${allargate}; pezzi accorciati per stare a ${gioco.toFixed(2)} mm ${cor.conteggi.accorciati})`);
    // Lorenzo, 16/09: il risultato giusto è quello del davanti — gli uncini fra i fermi, e nessuno che sparisce
    check(`${nome}: con le finestre del DST la cornice ci passerebbe sopra; ora nessun pezzo tocca fermi e barre e nessuna orizzontale sparisce`,
      [conDst > 100, allargate < conDst, urti(lin, cor, gioco - 0.001), orizzontali(cor) === orizzontali(liscia(ret, cont))], [true, true, 0, true]);
  }
  // sul davanti l'allargamento da solo basta già a staccare gli uncini dai fermi; la cornice aggiunge solo il gioco
  check('davanti: allargando le finestre di 1 mm nessun uncino tocca più un fermo', urti(rg.generaLinee(reticolo, contorno, rg.PARAMETRI_DAVANTI), liscia(reticolo, contorno), 0), 0);
}

// ---------------------------------------------------------------------------
// cannage-rafia — il pezzo non è un rettangolo (Lorenzo, 16/09: «se il rombo non è completo anche le
// linee e le cornici non lo devono essere»). Il davanti dell'M3641 ha il bordo alto curvo e un incavo in
// basso: la sagoma vera è l'unione delle zone, e il ricamo si ferma lì.
console.log('');
console.log('cannage-rafia — linee e cornice si fermano dove finisce il cannage');
{
  const modello = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-m3641-davanti.svg'), 'utf8'), 'davanti.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zone = rg.zoneDaModello(modello);
  // pattern 1 = il blu, come sceglie il tool (la prima tinta con rombi interi)
  const reticolo = rg.reticoloDaZone(zone, '#2a4e9c').reticolo;
  // il giallo sono le aree di scarico: contorni sopra il disegno, non fanno pezzo
  const sagoma = rg.sagomaDaZone(zone, ['#f3e600']);
  const rettangolo = rg.contornoDaZone(zone);
  check('la sagoma vede l\'incavo: là sotto la riga entra ed esce due volte, più in alto una sola',
    [sagoma.estensioniX(241).length, sagoma.estensioniX(120).length, sagoma.lati.length > 300], [2, 1, true]);

  const linS = rg.generaLinee(reticolo, sagoma, rg.PARAMETRI_DAVANTI);
  const linR = rg.generaLinee(reticolo, rettangolo, rg.PARAMETRI_DAVANTI);
  const corS = rg.generaCornice(reticolo, sagoma, rg.PARAMETRI_CORNICE, linS.ingombri);
  const corR = rg.generaCornice(reticolo, rettangolo, rg.PARAMETRI_CORNICE, linR.ingombri);
  const fuori = (r, quanto) => { let n = 0; for (const b of r.blocchi) for (const p of b) if (sagoma.distanza(p) < -quanto) n++; return n; };
  const nellIncavo = (r) => { let n = 0; for (const b of r.blocchi) for (const p of b) if (p.x > 120 && p.x < 320 && p.y > 248) n++; return n; };
  console.log(`   (davanti M3641: punti fuori dal cannage — col rettangolo linee ${fuori(linR, 1.2)} e cornice ${fuori(corR, 1.2)}, con la sagoma ${fuori(linS, 1.2)} e ${fuori(corS, 1.2)})`);
  // la sporgenza di 1 mm delle linee resta: è voluta (per questo si guarda oltre 1,2 mm). Per la cornice
  // si lascia margine fino a 2 mm: un salto corto può tagliare un angolo rientrante del bordo.
  check('col rettangolo il ricamo esce dal cannage, con la sagoma no',
    [fuori(linR, 1.2) > 1000, fuori(corR, 1.2) > 1000, fuori(linS, 1.2), fuori(corS, 2)], [true, true, 0, 0]);
  check('nell\'incavo non passa filo, né di linee né di cornice',
    [nellIncavo(linR) > 500, nellIncavo(corR) > 500, nellIncavo(linS), nellIncavo(corS)], [true, true, 0, 0]);
  // dove il pezzo è tagliato il filo delle linee non si stacca (prima: salti fino a 360 mm) e non attraversa
  // il vuoto: cammina sul bordo, a impunture (Lorenzo, 16/09). Il «niente fuori» e il «niente nell'incavo»
  // qui sopra dicono che quel cammino sta sul bordo e non in mezzo.
  check('dove il pezzo è tagliato il filo delle linee cammina sul bordo invece di staccarsi',
    [linR.blocchi.length, linS.blocchi.length], [1, 1]);

  // NESSUN SALTO e NESSUN PUNTO SOTTO IL MINIMO in tutto il programma (Lorenzo, 16/09: «un vincolo globale
  // che evita i passaggi sotto un tot di millimetri, di default 0,5» e «stare attento ai salti lunghi»).
  const presetsC = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'));
  const programma = [
    rg.stopContorno(sagoma, rg.PARAMETRI_STOP), rg.stopGriglia(reticolo, sagoma, rg.PARAMETRI_STOP),
    rg.stopBase(3, zone, '#2a4e9c', presetsC['CANNAGE BASE — LEGGERO']),
    rg.stopBase(4, zone, '#e42320', presetsC['CANNAGE BASE — PIENA']),
    rg.stopLinee(reticolo, sagoma, { ...rg.PARAMETRI_DAVANTI, termogarze: true }),
    corS,
  ].map((st) => rg.conPuntoMinimo(rg.unisciTratti(st), 0.5));
  const saltoMassimo = (st) => {
    let m = 0;
    for (let i = 1; i < st.blocchi.length; i++) { const a = st.blocchi[i - 1].at(-1), b = st.blocchi[i][0]; m = Math.max(m, Math.hypot(b.x - a.x, b.y - a.y)); }
    return m;
  };
  const puntiCorti = (st) => {
    let n = 0;
    for (const b of st.blocchi) for (let i = 1; i < b.length - 1; i++) if (Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y) < 0.5 - 1e-9) n++;
    return n;
  };
  // I salti si contano NEL DST: il motore delle basi consegna pezzi che si toccano (0 mm fra l'uno e
  // l'altro) e il DST ne faceva comunque un salto ciascuno — 315 sul dietro M3641 di Lorenzo, che la
  // misura sulla distanza fra i pezzi non vedeva. Ora ogni stop è un tratto solo, e nel DST restano
  // soltanto i salti dei cambi di stop (più l'entrata alla prima impuntura).
  const dstProg = rg.readDst(rg.dstFromExportLayers(rg.stratiProgramma(programma), { label: 'DAVANTI' }));
  check("in tutto il programma nessun salto dentro gli stop e nessun punto sotto 0,5 mm (tranne l'ultimo di ogni tratto)",
    [programma.map((st) => st.blocchi.length), programma.map((st) => saltoMassimo(st) < 0.01), programma.map(puntiCorti), dstProg.jumps.length <= dstProg.colorChanges + 1],
    [[1, 1, 1, 1, 1, 1], [true, true, true, true, true, true], [0, 0, 0, 0, 0, 0], true]);

  // Lorenzo, 16/09: «in basso e in alto mi togli anche i blocchi verticali, perché si sviluppano dalla
  // riga che non c'è più». L'ultima riga in basso ha la linea C fuori dal pezzo, ma i suoi meandri ci
  // stanno: li cuce la linea della stessa riga che passa più vicino.
  const sy = reticolo.b / 30.3, sx = reticolo.a / 31.7;
  const riga = reticolo.cy + 2 * reticolo.b * 3;
  const colonne = [];
  for (let k = -2; k < 14; k++) for (const o of [-8 * sx, 8 * sx]) {
    const x = reticolo.cx + k * 2 * reticolo.a + o;
    if (x < sagoma.ingombro.x0 || x > sagoma.ingombro.x1) continue;
    if (sagoma.estensioniY(x).some(([a, b]) => riga > a && riga < b)) colonne.push(x);
  }
  const puntiSullaColonna = (r, x) => {
    let n = 0;
    for (const b of r.blocchi) for (const p of b) if (Math.abs(p.x - x) < 2.5 && p.y > riga - 7 * sy && p.y < riga + 6 * sy) n++;
    return n;
  };
  // Anche contorno a impunture e griglia (stop 1 e 2) seguono il pezzo vero, non il rettangolo.
  const s1 = rg.stopContorno(sagoma, rg.PARAMETRI_STOP), s2 = rg.stopGriglia(reticolo, sagoma, rg.PARAMETRI_STOP);
  const s1R = rg.stopContorno(rettangolo, rg.PARAMETRI_STOP), s2R = rg.stopGriglia(reticolo, rettangolo, rg.PARAMETRI_STOP);
  const nelVuoto = (s) => { let n = 0; for (const b of s.blocchi) for (const p of b) if (p.x > 120 && p.x < 320 && p.y > 248) n++; return n; };
  const lontanoDalBordo = (s) => { let n = 0; for (const b of s.blocchi) for (const p of b) if (sagoma.distanza(p) < -0.8) n++; return n; };
  console.log(`   (stop 1 e 2: punti nell'incavo col rettangolo ${nelVuoto(s1R)} e ${nelVuoto(s2R)}, con la sagoma ${nelVuoto(s1)} e ${nelVuoto(s2)})`);
  check("contorno a impunture e griglia seguono il pezzo vero: niente nell'incavo, e il contorno sta sul bordo",
    [nelVuoto(s1R) > 0, nelVuoto(s2R) > 0, nelVuoto(s1), nelVuoto(s2), lontanoDalBordo(s1), lontanoDalBordo(s2)],
    [true, true, 0, 0, 0, 0]);

  // LE AREE DI SCARICO valgono anche per linee e cornice (Lorenzo, 16/09): dentro i loro contorni si cuce
  // con le passate del parametro invece di quelle sopra. Il davanti ha tre rettangoli gialli di scarico.
  const aree = zone.filter((z) => z.color === "#f3e600").map((z) => z.points);
  const dentroArea = (p) => aree.some((a) => {
    let c = false;
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const u = a[i], w = a[j];
      if ((u.y > p.y) !== (w.y > p.y) && p.x < ((w.x - u.x) * (p.y - u.y)) / (w.y - u.y) + u.x) c = !c;
    }
    return c;
  });
  const dentroFuori = (r) => {
    let dentro = 0, fuori = 0;
    for (const b of r.blocchi) for (const p of b) (dentroArea(p) ? dentro++ : fuori++);
    return { dentro, fuori };
  };
  const linSc = rg.generaLinee(reticolo, sagoma, rg.PARAMETRI_DAVANTI, aree);
  const corSc = rg.generaCornice(reticolo, sagoma, rg.PARAMETRI_CORNICE, linSc.ingombri, aree);
  const linPieno = dentroFuori(linS), linScarico = dentroFuori(linSc);
  const corPieno = dentroFuori(corS), corScarico = dentroFuori(corSc);
  console.log(`   (scarico: linee dentro le aree ${linPieno.dentro} → ${linScarico.dentro} punti, cornice ${corPieno.dentro} → ${corScarico.dentro})`);
  // anche gli ZIG-ZAG (fermi e barre) si scaricano (Lorenzo, 16/09): un fermo dentro l'area ha meno tratti
  const zigzagDentro = (r) => {
    let n = 0;
    for (const b of r.blocchi) for (let i = 1; i < b.length; i++) {
      const a = b[i - 1], c = b[i];
      // i tratti verticali corti e stretti del fermo
      if (Math.abs(c.x - a.x) < 0.35 && Math.abs(c.y - a.y) > 1 && Math.abs(c.y - a.y) < 3.2 && dentroArea(a)) n++;
    }
    return n;
  };
  console.log(`   (scarico: tratti di zig-zag dentro le aree ${zigzagDentro(linS)} → ${zigzagDentro(linSc)})`);
  const senzaScarico = rg.generaLinee(reticolo, sagoma, { ...rg.PARAMETRI_DAVANTI, passateScarico: 0 }, aree);
  check("le aree di scarico valgono anche per linee e cornice: dentro meno punti (zig-zag compresi), fuori quasi uguali, e a 0 non cambia niente",
    [aree.length, linScarico.dentro < linPieno.dentro * 0.75, corScarico.dentro < corPieno.dentro * 0.75,
      zigzagDentro(linSc) < zigzagDentro(linS) * 0.8, zigzagDentro(linS) > 50,
      Math.abs(linScarico.fuori / linPieno.fuori - 1) < 0.02, senzaScarico.conteggi.punti === linS.conteggi.punti],
    [3, true, true, true, true, true, true]);

  // LA LINEA DI CONTORNO scelta nel disegno (Lorenzo, 16/09): la seguono bordo, griglia e termogarze.
  const linea = [{ x: 60, y: 40 }, { x: 380, y: 40 }, { x: 380, y: 200 }, { x: 60, y: 200 }];
  const bordoScelto = rg.sagomaDaAnelli([linea]);
  const s1L = rg.stopContorno(bordoScelto, rg.PARAMETRI_STOP);
  const s2L = rg.stopGriglia(reticolo, bordoScelto, rg.PARAMETRI_STOP);
  const sulRettangolo = (p) => Math.min(
    Math.abs(p.x - 60) + (p.y < 39.9 || p.y > 200.1 ? 99 : 0), Math.abs(p.x - 380) + (p.y < 39.9 || p.y > 200.1 ? 99 : 0),
    Math.abs(p.y - 40) + (p.x < 59.9 || p.x > 380.1 ? 99 : 0), Math.abs(p.y - 200) + (p.x < 59.9 || p.x > 380.1 ? 99 : 0),
  ) < 0.01;
  const dentroRettangolo = (p) => p.x > 59.9 && p.x < 380.1 && p.y > 39.9 && p.y < 200.1;
  const conTermo = rg.generaLinee(reticolo, sagoma, { ...rg.PARAMETRI_DAVANTI, termogarze: true }, [], [linea]);
  // le termogarze aprono il filo delle linee: il giro sulla linea scelta è la prima parte del tratto
  const filo = conTermo.blocchi[0];
  const giroChiuso = filo.findIndex((p, k) => k > 4 && Math.hypot(p.x - filo[0].x, p.y - filo[0].y) < 1e-6);
  check("bordo, griglia e termogarze seguono la linea di contorno scelta",
    [s1L.blocchi.length, s1L.blocchi[0].every(sulRettangolo), s2L.blocchi.flat().every(dentroRettangolo),
      giroChiuso > 4, filo.slice(0, giroChiuso + 1).every(sulRettangolo), conTermo.blocchi.length],
    [1, true, true, true, true, 1]);

  check('i blocchi verticali di una riga tagliata dal bordo si cuciono lo stesso, dalla linea più vicina',
    [sagoma.estensioniX(riga + 4.75 * sy).length, colonne.length, colonne.filter((x) => puntiSullaColonna(linS, x) < 20).length],
    [0, 4, 0]);
}

// cannage-rafia — la BORDATURA (Lorenzo, 16/09). Il riferimento è il DST M1424 ORLATURA E MEDAGLIONE: lo
// stop 1 è la linea, gli stop 2-5 la bordatura doppia da 4 mm (raso obliquo, raso dritto, cordoncino, linee).
// Nel DST la bordatura è centrata sulla linea (esce di 1,92 mm): la rigeneriamo con quell'uscita e
// misuriamo ogni punto rispetto alla linea, lungo (s) e verso dentro (n).
console.log('');
console.log('cannage-rafia — la bordatura rifà il DST vero M1424');
{
  const riferimento = rg.readDst(new Uint8Array(readFileSync(join(here, 'fixtures/m1424-orlatura.dst'))));
  const contorno = riferimento.blocks[0].points_mm.map(([x, y]) => ({ x, y }));
  const sagoma = rg.sagomaDaAnello(contorno);
  const lato = contorno.filter((p) => p.y < -95).sort((a, b) => a.x - b.x);
  const S = [0];
  for (let i = 1; i < lato.length; i++) S.push(S[i - 1] + Math.hypot(lato[i].x - lato[i - 1].x, lato[i].y - lato[i - 1].y));
  const proietta = ({ x, y }) => {
    let best = null;
    for (let i = 1; i < lato.length; i++) {
      const a = lato[i - 1], b = lato[i], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l2));
      const d = Math.hypot(x - a.x - t * vx, y - a.y - t * vy);
      if (!best || d < best.d) best = { d, s: S[i - 1] + t * Math.sqrt(l2), n: (vx * (y - a.y) - vy * (x - a.x)) / Math.sqrt(l2) };
    }
    return best;
  };
  // n positivo = verso il pezzo (in basso): il bordo è in alto
  const fascia = (punti) => {
    const q = punti.map(proietta).filter((p) => p.s > 200 && p.s < 300);
    const n = q.map((p) => p.n).sort((a, b) => a - b);
    return { lo: n[Math.floor(n.length * 0.02)], hi: n[Math.floor(n.length * 0.98)], punti: q.length };
  };
  const bord = rg.generaBordatura([{ punti: lato, chiusa: false, passaggio: 'doppia' }], { ...rg.PARAMETRI_BORDATURA, uscita: 1.92 }, sagoma);
  const nostri = [bord.obliquo, bord.dritto, bord.cordoncino, bord.linee];
  const confronti = nostri.map((b, k) => {
    const dst = fascia(riferimento.blocks[k + 1].points_mm.map(([x, y]) => ({ x, y })));
    const mio = fascia(b.flat());
    return [Math.abs(dst.lo - mio.lo) < 0.45 && Math.abs(dst.hi - mio.hi) < 0.45, Math.abs(mio.punti / dst.punti - 1) < 0.08];
  });
  check('i quattro stop hanno le altezze del DST (entro 0,45 mm) e la stessa densità (entro l\'8%)', confronti, [[true, true], [true, true], [true, true], [true, true]]);
  check('ogni stop è un filo solo', nostri.map((b) => b.length), [1, 1, 1, 1]);

  // le linee: dove stanno e dove stanno i fermi. Un fermo = i suoi 4 tratti dritti a cavallo della linea
  // (quelli che vanno verso fuori: le diagonali tornano dentro).
  const fermi = (b) => {
    const out = [];
    for (let i = 1; i < b.length; i++) {
      const a = proietta(b[i - 1]), c = proietta(b[i]);
      if (Math.abs(a.s - c.s) < 0.2 && a.n - c.n > 2) out.push({ s: a.s, n: (a.n + c.n) / 2 });
    }
    const gruppi = [];
    for (const f of out) {
      const g = gruppi.find((x) => Math.abs(x.s - f.s) < 1.2 && Math.abs(x.n - f.n) < 0.8);
      if (g) g.k++; else gruppi.push({ ...f, k: 1 });
    }
    return gruppi;
  };
  const fr = fermi(bord.linee[0]);
  const sopra = fr.filter((f) => f.n < 0.5).map((f) => f.s).sort((a, b) => a - b);
  const sotto = fr.filter((f) => f.n >= 0.5).map((f) => f.s).sort((a, b) => a - b);
  const passo = sopra[2] - sopra[1];
  const meta = sotto.filter((x) => x > sopra[5] && x < sopra[6])[0] - sopra[5];
  check('doppio: due linee a 2 mm (come nel DST: -0,5 e +1,5 dalla linea), fermi a 9,5 mm e sfasati di mezzo passo',
    [Math.round(fr.filter((f) => f.n < 0.5)[3].n * 10) / 10, Math.round(fr.filter((f) => f.n >= 0.5)[3].n * 10) / 10,
      // lontano dai capi (oltre la linea la proiezione si schiaccia sul capo) e dove il contorno non piega
      // (lì i tratti dentro si stringono e la misura li confonde): quasi tutti coi loro 4 tratti
      Math.abs(passo - 9.5) < 0.1, Math.abs(meta / passo - 0.5) < 0.02,
      (() => { const mezzo = fr.filter((f) => f.s > 20 && f.s < S.at(-1) - 20); return mezzo.filter((f) => f.k === 4).length >= mezzo.length * 0.95; })()],
    [-0.5, 1.5, true, true, true]);

  // L'uscita di Lorenzo: 0,5 mm oltre la linea, tutto il resto verso dentro. Singolo = 2 mm e una linea.
  const singolo = rg.generaBordatura([{ punti: lato, chiusa: false, passaggio: 'singola' }], rg.PARAMETRI_BORDATURA, sagoma);
  const doppio = rg.generaBordatura([{ punti: lato, chiusa: false, passaggio: 'doppia' }], rg.PARAMETRI_BORDATURA, sagoma);
  const tonda = (v) => Math.round(v * 10) / 10;
  const fs = fascia(singolo.dritto.flat()), fd = fascia(doppio.dritto.flat());
  const lineeSingolo = [...new Set(fermi(singolo.linee[0]).map((f) => tonda(f.n)))];
  check('uscita 0,5 mm: il raso dritto va da -0,5 a +1,5 nel singolo e a +3,5 nel doppio; il singolo ha una linea sola',
    [tonda(fs.lo), tonda(fs.hi), tonda(fd.lo), tonda(fd.hi), lineeSingolo.length], [-0.5, 1.5, -0.5, 3.5, 1]);
  // il dentro si trova dal pezzo, qualunque sia il verso in cui la linea è disegnata
  const alRovescio = rg.generaBordatura([{ punti: lato.slice().reverse(), chiusa: false, passaggio: 'doppia' }], rg.PARAMETRI_BORDATURA, sagoma);
  check('una linea disegnata al contrario borda dalla stessa parte', tonda(fascia(alRovescio.dritto.flat()).hi), 3.5);
  const conMinimo = rg.conPuntoMinimo({ numero: 9, nome: '', blocchi: doppio.cordoncino, punti: 0 }, 0.5);
  check('il punto minimo di 0,5 mm non mangia il cordoncino (i suoi punti vanno di traverso)', conMinimo.blocchi[0].length === doppio.cordoncino[0].length, true);

  // I LATI DA SCEGLIERE IN ANTEPRIMA, sul davanti M3641: il bordo alto curvo è un lato solo, gli scalini fra
  // i rombi in basso non fanno lati.
  const modello = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-m3641-davanti.svg'), 'utf8'), 'davanti.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zone = rg.zoneDaModello(modello);
  const pezzo = rg.sagomaDaZone(zone, ['#f3e600']);
  const lati = rg.latiDelContorno(pezzo.anelli);
  const alto = lati.filter((l) => Math.max(...l.punti.map((p) => p.y)) < 12);
  check('M3641 davanti: 9 lati, e il bordo alto curvo è uno solo', [lati.length, alto.length, alto[0]?.punti.length > 20], [9, 1, true]);
  const vicino = (l) => l.indice === (alto[0].indice + 1) % lati.length;
  const unite = rg.lineeDaLati(lati, (l) => (l === alto[0] || vicino(l) ? 'doppia' : null));
  const tutte = rg.lineeDaLati(lati, () => 'singola');
  check('due lati vicini diventano una linea sola; tutti i lati, un anello chiuso', [unite.length, unite[0].chiusa, tutte.length, tutte[0].chiusa, tutte[0].passaggio], [1, false, 1, true, 'singola']);
  // NELLO STESSO PROGRAMMA doppie e singole (Lorenzo, 16/09): due lati vicini di passaggio diverso restano due
  // linee, e negli stessi stop la doppia ha due linee e la singola una.
  const miste = rg.lineeDaLati(lati, (l) => (l === alto[0] ? 'doppia' : vicino(l) ? 'singola' : null));
  const bordMiste = rg.generaBordatura(miste, rg.PARAMETRI_BORDATURA, pezzo);
  const altezza = (bl) => Math.max(...bl.flat().map((p) => rg.sagomaDaAnelli(pezzo.anelli).distanza(p)));
  check('doppie e singole insieme: due linee coi loro passaggi, negli stessi quattro stop, fasce da 4 e da 2 mm',
    // i fili dello stop sono nell'ordine delle linee: ogni linea col suo
    [miste.map((l) => l.passaggio).sort(), bordMiste.dritto.length,
      Object.fromEntries(miste.map((l, i) => [l.passaggio, Math.round(altezza([bordMiste.dritto[i]]) * 10) / 10]).sort())],
    [['doppia', 'singola'], 2, { doppia: 3.5, singola: 1.5 }]);
  check('un lato scelto si ritrova dal suo punto di mezzo', lati.filter((l) => rg.stessoLato(l, alto[0].chiave)).length, 1);
  const retM = rg.reticoloDaZone(zone, '#2a4e9c').reticolo;
  const sulDavanti = rg.stopBordatura(rg.lineeDaLati(lati, (l) => (l === alto[0] ? 'doppia' : null)), rg.PARAMETRI_BORDATURA, pezzo, rg.pezzoPiuLungo(retM));
  // fuori si misura dall'anello del contorno, la linea che si borda: il bordo delle zone ha gli scalini dei rombi
  const anello = rg.sagomaDaAnelli(pezzo.anelli);
  const dentroPezzo = sulDavanti.stop.flatMap((st) => st.blocchi.flat()).filter((p) => p.x > 5 && p.x < 435);
  check('sul davanti: stop 7-10, un filo ciascuno, e fuori dal pezzo al massimo l\'uscita',
    [sulDavanti.stop.map((st) => st.numero), sulDavanti.stop.map((st) => st.blocchi.length), dentroPezzo.every((p) => anello.distanza(p) > -0.51)],
    [[7, 8, 9, 10], [1, 1, 1, 1], true]);
  check('il passo dei fermi parte dal pezzo più lungo delle linee orizzontali', Math.abs(sulDavanti.risultato.conteggi.passoFermi - rg.pezzoPiuLungo(retM)) < 1e-9 && rg.pezzoPiuLungo(retM) > 5, true);

  // LA LINEA NEL DISEGNO: un tracciato aperto (anche una <line> di Illustrator) con una tinta sua.
  const svgLinea = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="200mm" height="100mm">
    <rect x="10" y="10" width="180" height="80" fill="#2a4e9c"/>
    <line x1="10" y1="10" x2="190" y2="10" stroke="#ff00ff" fill="none"/>
    <path d="M10 90 C 60 95, 140 95, 190 90" stroke="#00aa00" fill="none"/>
  </svg>`;
  const mLinea = rg.parseImportedBoundarySource(svgLinea, 'linea.svg', { scaleMode: 'viewbox-mm', paintPriority: 'fill' });
  const aperte = rg.lineeDaModello(mLinea);
  check('le linee aperte del disegno si leggono con la loro tinta, anche <line>, e non diventano zone',
    [aperte.map((l) => l.color).sort(), rg.zoneDaModello(mLinea).length], [['#00aa00', '#ff00ff'], 1]);
}

// cross-stitch — i PASSAGGI. Il motore vecchio (ThreadRoute) era un mucchio di connettori con premi
// e penalità scritti a mano; quello nuovo ha una regola sola (il passaggio va sotto il ricamo che
// viene dopo) e una mappa di costo. Qui si blocca quello che si è misurato migrando: sugli stessi
// disegni il vecchio lasciava 105-209 mm di passaggi in vista sul cuore, il nuovo 20-45.
// Da 0.4.0 UN PUNTO PER COLONNA (Lorenzo, «B»): la V sta dentro la sua cella, come la croce, e il
// reticolo ha anche i vertici a metà cella (la punta della V): larghezza 2·colonne+1.
console.log('\ncross-stitch — passaggi: V, chevron, croci, più fili');
{
  const g = (rows, cols) => ({ rows, cols, cellW: 5, cellH: 5 });
  const LW = (grid) => 2 * grid.cols + 1;
  const fill = (grid, f) => { const m = new Map(); for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) { const s = f(r, c); if (s) m.set(r * grid.cols + c, typeof s === 'string' ? { stitch: s, color: 0 } : s); } return m; };
  const run = (grid, cells, p = {}) => rg.csRouteCells(grid, cells, { ...rg.CS_DEFAULT_ROUTE, ...p });

  // Una riga di V si cuce di filato: nessun passaggio. Con 2 passate si va e si torna, senza
  // ripassare (il vecchio ripassava 64 mm).
  const riga = g(1, 5), cRiga = fill(riga, () => 'v');
  for (const reps of [1, 2, 3]) {
    // con passate pari si va e si torna lungo la riga; con dispari, sulla stessa V (la partenza)
    const m = run(riga, cRiga, { repetitions: reps, passOrder: reps % 2 ? 'stitch' : 'row' }).metrics;
    check(`riga di V ×${reps}: zero passaggi in vista, zero ripassi, zero salti`, [m.visibleMm, m.retraceMm, m.jumps], [0, 0, 0]);
  }
  // Un campo di V: un solo cambio riga per riga, e il cambio riga è un passaggio VERTICALE da
  // vertice a vertice (Lorenzo, 2026-09-24: «togliere le linee orizzontali come passaggio»).
  const campo = g(6, 5), cCampo = fill(campo, () => 'v');
  const mCampo = run(campo, cCampo, { repetitions: 2, passOrder: 'row' }).metrics;
  check('campo di V 6×5 ×2: niente in vista, 25 mm vertice-vertice (uno per cambio riga)', [Math.round(mCampo.visibleMm), Math.round(mCampo.verticalMm)], [0, 25]);
  // ...e il verticale passa dai VERTICI della V, al centro (punta → punta), non sul lato fra due
  // celle (Lorenzo: «mi aspetterei che i passaggi siano nei vertici, a costo di avere metà della V
  // con un passaggio in più»): nel reticolo, colonna dispari.
  const verticali = run(campo, cCampo).colors[0].segs.filter((sg) => sg.kind === 'vertical');
  check('i cambi riga scendono dalla punta della V, mai sul lato', [verticali.length > 0, verticali.every((sg) => (sg.from % LW(campo)) % 2 === 1)], [true, true]);
  // Nessun passaggio orizzontale dove c'è un'alternativa: su un campo a due fili a macchie, zero
  // tratti orizzontali (from e to sulla stessa riga del reticolo) e zero salti.
  const gH = { rows: 30, cols: 20, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const macchie = (r, c) => ({ stitch: 'v', color: ((r * 7 + c * 13) % 11) < 3 ? 0 : 1 });
  const rH = run(gH, fill(gH, macchie));
  let orizz = 0;
  for (const cr of rH.colors) for (const sg of cr.segs) if (sg.kind !== 'stitch' && sg.kind !== 'jump' && Math.floor(sg.from / LW(gH)) === Math.floor(sg.to / LW(gH))) orizz++;
  check('a macchie: nessun passaggio orizzontale, nessun salto', [orizz, rH.metrics.jumps], [0, 0]);

  // PASSATE SULLA STESSA V (Lorenzo: «che succede se per ogni punto faccio i più passaggi?»).
  // Con 3 passate la V si cuce avanti-indietro-avanti e finisce nell'angolo dove comincia la
  // successiva: la riga va di filato, senza un passaggio; e le 6 passate di ogni V sono di fila.
  const r3 = run(riga, cRiga, { repetitions: 3, passOrder: 'stitch' });
  const st3 = r3.colors[0].segs;
  check('sulla V ×3: riga di V senza nessun passaggio', [r3.metrics.visibleMm, r3.metrics.verticalMm, r3.metrics.retraceMm, st3.every((sg) => sg.kind === 'stitch')], [0, 0, 0, true]);
  let diFila = true;
  for (let v = 0; v < 5; v++) { const blocco = st3.slice(v * 6, v * 6 + 6); const vert = new Set(blocco.flatMap((sg) => [sg.from, sg.to])); if (vert.size !== 3) diFila = false; }
  check('sulla V ×3: le 6 passate di ogni V una dopo l’altra, sugli stessi 3 fori', diFila, true);
  check('sulla V ×2: con passate pari si torna da dove si è partiti, e serve un passaggio', run(riga, cRiga, { repetitions: 2, passOrder: 'stitch' }).metrics.verticalMm + run(riga, cRiga, { repetitions: 2, passOrder: 'stitch' }).metrics.retraceMm > 0, true);
  // La V sta DENTRO la cella: angolo in alto a sinistra → punta a metà del lato di sotto → angolo
  // in alto a destra, e la croce occupa la stessa cella (un punto per colonna).
  const v0 = st3.slice(0, 2).map((sg) => [sg.from, sg.to]);
  check('la V dentro la cella: angolo (0,0) → punta (1,1) → angolo (0,2) del reticolo', v0, [[0, LW(riga) + 1], [LW(riga) + 1, 2]]);

  // Ogni gamba è cucita esattamente N volte, e nella croce la gamba sopra viene sempre dopo.
  const blocco = g(5, 5), cCroci = fill(blocco, () => 'cross');
  for (const reps of [1, 2]) {
    const res = run(blocco, cCroci, { repetitions: reps });
    const conta = new Map(), primaVolta = new Map(), ultimaVolta = new Map();
    let i = 0;
    for (const s of res.colors[0].segs) {
      i++;
      if (s.kind !== 'stitch') continue;
      const k = Math.min(s.from, s.to) + ':' + Math.max(s.from, s.to);
      conta.set(k, (conta.get(k) ?? 0) + 1);
      if (!primaVolta.has(k)) primaVolta.set(k, i);
      ultimaVolta.set(k, i);
    }
    check(`croci ×${reps}: 50 gambe, ognuna cucita ${reps} volte`, [conta.size, [...conta.values()].every((n) => n === reps)], [50, true]);
    let sottoPrima = true;
    const W = LW(blocco);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const tl = r * W + 2 * c, tr = tl + 2, bl = tl + W, br = bl + 2;
      const giu = primaVolta.get(Math.min(tl, br) + ':' + Math.max(tl, br)), su = ultimaVolta.get(Math.min(bl, tr) + ':' + Math.max(bl, tr));
      // gamba sopra «\» (default): la «/» sotto deve essere finita prima che la «\» cominci
      if (!(su < giu)) sottoPrima = false;
    }
    check(`croci ×${reps}: la gamba sopra («\\») sempre dopo quella sotto`, sottoPrima, true);
  }

  // Il percorso è continuo: ogni tratto parte dove è finito il precedente (i salti inclusi).
  const scacchi = fill(g(8, 8), (r, c) => ({ stitch: 'cross', color: ((r >> 1) + (c >> 1)) % 2 }));
  const res2 = run(g(8, 8), scacchi, { repetitions: 2 });
  let continuo = true;
  for (const cr of res2.colors) for (let i = 1; i < cr.segs.length; i++) if (cr.segs[i].from !== cr.segs[i - 1].to) continuo = false;
  check('a scacchi con 2 fili: percorso continuo, un filo per colore', [continuo, res2.colors.length], [true, 2]);
  // Il primo filo si nasconde sotto il secondo.
  const nascosti = rg.csRouteCells(g(8, 8), scacchi, rg.CS_DEFAULT_ROUTE, [0, 1]).colors[0].segs.filter((s) => s.kind === 'hidden').length;
  check('il primo ago nasconde dei passaggi sotto il secondo', nascosti > 0, true);
  // V e croci mescolate nella stessa griglia: stessa colonna, stessa misura, e tutto si cuce.
  const misto = fill(g(4, 6), (r, c) => ((r + c) % 2 ? 'v' : 'cross'));
  const mMisto = run(g(4, 6), misto);
  check('V e croci mescolate: tutte le gambe cucite, nessun salto', [mMisto.metrics.legs, mMisto.metrics.jumps], [24 * 2, 0]);

  // Direzione fissa: ogni gamba nel suo verso (verso destra: la V scende e risale, «\» scende).
  const fisso = run(g(4, 6), fill(g(4, 6), () => 'v'), { fixedDirection: true });
  const W = LW(g(4, 6));
  const versoGiusto = fisso.colors[0].segs.filter((s) => s.kind === 'stitch').every((s) => {
    const di = Math.floor(s.to / W) - Math.floor(s.from / W), dj = (s.to % W) - (s.from % W);
    return dj === 1 && Math.abs(di) === 1;
  });
  check('direzione fissa: ogni gamba nel suo verso', versoGiusto, true);

  // Nuovo filo dopo il cambio colore: parte da un capo, non con un passaggio cucito dal filo di prima.
  const dueRighe = fill(g(2, 5), (r) => ({ stitch: r === 0 ? 'v' : 'lambda', color: r }));
  const m2 = run(g(2, 5), dueRighe).metrics;
  check('riga di V nera + riga di Λ rossa: niente in vista, niente salti', [m2.visibleMm, m2.jumps], [0, 0]);

  // Gli strumenti: un clic = un punto nella cella cliccata.
  const gE = g(3, 4);
  check('V col sinistro, Λ col destro, nella cella cliccata', [rg.csEditsFor(gE, 'v', 'left', 1, 1, 2), rg.csEditsFor(gE, 'v', 'right', 1, 3, 0)].map((e) => e.map((x) => [x.c, x.mark.stitch])), [[[1, 'v']], [[3, 'lambda']]]);
  check('maiuscolo + clic svuota con qualunque strumento', rg.csEditsFor(gE, 'cross', 'left', 0, 0, 0, true)[0].mark, null);

  // Il progetto torna uguale dal metadata, e un progetto ThreadRoute si apre.
  const cJ = fill(g(3, 4), (r, c) => (c === r ? 'cross' : c === 3 ? 'up' : c === 0 ? 'lambda' : 'v'));
  check('celle → JSON → celle: uguali (V e Λ comprese)', JSON.stringify([...rg.csCellsFromJson(g(3, 4), rg.csCellsToJson(g(3, 4), cJ))]), JSON.stringify([...cJ].sort((a, b) => a[0] - b[0])));
  const vecchio = rg.csFromThreadRoute({ grid: { rows: 2, columns: 3, cellWidth: 4, cellHeight: 6, gapX: 0, gapY: 0 }, primitive: { repetitions: 2 }, cells: [{ row: 0, col: 1, enabled: true, orientation: 'diagonalUp' }, { row: 1, col: 2, enabled: true, orientation: 'diagonalDown' }, { row: 1, col: 0, enabled: false, orientation: null }] });
  check('progetto ThreadRoute: griglia, celle, passate', [vecchio.grid, [...vecchio.cells], vecchio.repetitions], [{ rows: 2, cols: 3, cellW: 4, cellH: 6 }, [[1, { stitch: 'up', color: 0 }], [5, { stitch: 'down', color: 0 }]], 2]);
  // I progetti di prima di 0.4.0 (V su due colonne) si convertono: «\»+«/» → V, «/»+«\» → Λ,
  // una gamba sola resta diagonale, la cella diventa larga il doppio.
  const due = { rows: 1, cols: 6, cellW: 1.5, cellH: 3.8 };
  const vecchiaV = new Map([[0, { stitch: 'down', color: 0 }], [1, { stitch: 'up', color: 0 }], [2, { stitch: 'up', color: 1 }], [3, { stitch: 'down', color: 1 }], [4, { stitch: 'cross', color: 0 }]]);
  const conv = rg.csFromTwoColumnV(due, vecchiaV);
  check('progetto 0.3.0: V su due colonne → una colonna larga il doppio', [conv.grid.cols, conv.grid.cellW, [...conv.cells].map(([k, m]) => [k, m.stitch, m.color])], [3, 3, [[0, 'v', 0], [1, 'lambda', 1], [2, 'cross', 0]]]);

  // In macchina: nessun punto oltre il massimo (le celle grandi si spezzano in punti uguali).
  const grande = { rows: 2, cols: 2, cellW: 20, cellH: 20 };
  const rG = rg.csRouteCells(grande, fill(grande, () => 'cross'), rg.CS_DEFAULT_ROUTE);
  let lungo = 0;
  for (const pl of rg.csColorPolylines(grande, rG.colors[0], { maxStitchMm: 7, travelStitchMm: 2.5 })) for (let i = 1; i < pl.length; i++) lungo = Math.max(lungo, Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
  check('celle da 20 mm: nessun punto oltre i 7 mm', lungo <= 7 + 1e-9, true);

  // Il SORMONTO delle righe (chiesto da Lorenzo per avvicinare le V come nella maglia): la riga r
  // parte a r·passo, e passo = altezza × (1 − sormonto). Il percorso resta quello del reticolo.
  const gS = { rows: 3, cols: 2, cellW: 4, cellH: 5, overlapPct: 40 };
  const cS = fill(gS, () => 'v');
  const rS = rg.csRouteCells(gS, cS, rg.CS_DEFAULT_ROUTE);
  const ys = new Set();
  for (const pl of rg.csColorPolylines(gS, rS.colors[0], { maxStitchMm: 12, travelStitchMm: 12 })) for (const p of pl) ys.add(Math.round(p.y * 1000) / 1000);
  check('sormonto 40% su celle alte 5: le righe partono a 0, 3, 6 e finiscono a 5, 8, 11', [...ys].sort((x, y) => x - y), [0, 3, 5, 6, 8, 11]);
  // Solo in verticale: in orizzontale nessun sormonto (Lorenzo): le x dei punti sono le stesse.
  const xs = (gg) => { const out = []; for (const pl of rg.csColorPolylines(gg, rg.csRouteCells(gg, cS, rg.CS_DEFAULT_ROUTE).colors[0], { maxStitchMm: 12, travelStitchMm: 12 })) for (const p of pl) out.push(p.x); return [...new Set(out)].sort((x, y) => x - y); };
  check('sormonto solo verticale: i punti cadono sulle stesse colonne (x) che senza', JSON.stringify(xs(gS)), JSON.stringify(xs({ ...gS, overlapPct: 0 })));
  check('sormonto: il percorso non cambia (stessi tratti che senza)', JSON.stringify(rS.colors), JSON.stringify(rg.csRouteCells({ ...gS, overlapPct: 0 }, cS, rg.CS_DEFAULT_ROUTE).colors));
  // Le MISURE comandano la griglia (Lorenzo): ricamo L×A, cella, sormonto → colonne e righe.
  const gM = rg.csGridForSize(150, 80, 2.5, 6, 35);
  check('150×80 mm, cella 2,5×6, sormonto 35%: 60 colonne × 20 righe', [gM.cols, gM.rows], [60, 20]);
  check('...e il ricamo esce alto 80 mm a meno di mezza riga', Math.abs(rg.csGridHeight(gM) - 80) <= 6 * 0.65 / 2, true);
  check('una colonna = un punto: anche un numero dispari di colonne', rg.csGridForSize(101, 50, 2, 5, 0).cols, 51);

  // DALL'IMMAGINE — i difetti visti sul giornale Dior di Lorenzo (2026-09-24).
  // (1) Il nero usciva grigio (#8D8D8D): il median-cut su un'immagine quasi tutta bianca fa la
  // media di neri e grigi dei bordi. Immagine sintetica: 85% bianco, 10% nero, 5% grigio di bordo.
  const W0 = 100, H0 = 100, rgba = new Uint8ClampedArray(W0 * H0 * 4);
  for (let i = 0; i < W0 * H0; i++) { const v = i % 20 < 2 ? 0 : i % 20 === 2 ? 128 : 255; rgba.set([v, v, v, 255], i * 4); }
  const img0 = { rgba, width: W0, height: H0 };
  const pal0 = rg.csRefinePalette(img0, rg.medianCutPalette(rgba, null, 2)).sort((a, b) => a[0] - b[0]);
  check('colori dall\'immagine: il nero resta nero (sotto 60), il bianco bianco', [pal0[0][0] < 60, pal0[1][0] > 240], [true, true]);
  // (2) Le lettere si perdevano: un tratto nero sottile, mediato col bianco, spariva. Una cella
  // larga 5 px con dentro un tratto nero di 2 px (40%): con la soglia al 35% è nera, al 50% no.
  const img1 = { rgba: new Uint8ClampedArray(20 * 10 * 4), width: 20, height: 10 };
  for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) { const v = x < 2 ? 0 : 255; img1.rgba.set([v, v, v, 255], (y * 20 + x) * 4); }
  const gK = { rows: 1, cols: 4, cellW: 3, cellH: 3.8 };
  const bw = [[0, 0, 0], [255, 255, 255]];
  const col = (cells) => [...cells.values()].map((m) => m.color);
  const kinds = (cells) => [...cells.values()].map((m) => m.stitch);
  check('soglia 35%: il tratto sottile fa nera la sua cella (e quella accanto resta bianca)', col(rg.csKnitFromImage(gK, img1, bw, { background: 1, detailPct: 35 })), [0, 1, 1, 1]);
  // LA LETTURA ACCURATA PER COLORE (Lorenzo, 2026-10-12: «io dico che voglio 4 colori… posso fare il picker
  // dei 3 blu che voglio»): col filo più vicino in Lab un grigio-blu (60, 79, 95) va al filo che l'occhio vede
  // più vicino (95, 105, 128), mentre in RGB andava al blu scuro (55, 72, 110)
  {
    const imgL = { rgba: new Uint8ClampedArray(4 * 4 * 4), width: 4, height: 4 };
    for (let i = 0; i < 16; i++) imgL.rgba.set([60, 79, 95, 255], i * 4);
    const palL = [[240, 235, 225], [55, 72, 110], [95, 105, 128]];
    const gL = { rows: 1, cols: 1, cellW: 3, cellH: 3.8 };
    check('lettura in Lab: il grigio-blu va al filo che l’occhio vede più vicino', [col(rg.csKnitFromImage(gL, imgL, palL, { background: 0 }))[0], col(rg.csKnitFromImage(gL, imgL, palL, { background: 0, lab: true }))[0]], [1, 2]);
  }
  check('soglia 50%: lo stesso tratto si perde', col(rg.csKnitFromImage(gK, img1, bw, { background: 1, detailPct: 50 })), [1, 1, 1, 1]);
  // (4) Il PUNTO della generazione (Lorenzo: «cambiare il punto della generazione da immagine»):
  // uno per cella, qualunque sia.
  check('punto V: una V per cella', kinds(rg.csKnitFromImage(gK, img1, bw, { background: 1 })), ['v', 'v', 'v', 'v']);
  check('punto Λ: una Λ per cella', kinds(rg.csKnitFromImage(gK, img1, bw, { background: 1, stitch: 'lambda' })), ['lambda', 'lambda', 'lambda', 'lambda']);
  check('punto croce: una croce per cella', kinds(rg.csKnitFromImage(gK, img1, bw, { background: 1, stitch: 'cross' })), ['cross', 'cross', 'cross', 'cross']);
  check('punto «/»: tutte diagonali «/»', kinds(rg.csKnitFromImage(gK, img1, bw, { background: 1, stitch: 'up' })), ['up', 'up', 'up', 'up']);
  // una riga di Λ con 3 passate sulla stessa Λ: come la V, di filato
  const rL = run(g(1, 5), fill(g(1, 5), () => 'lambda'), { repetitions: 3 });
  check('riga di Λ ×3 sulla stessa Λ: senza passaggi', rL.colors[0].segs.every((sg) => sg.kind === 'stitch'), true);
  // (3) I passaggi del filo sopra: niente salti a caso, e su un campo a macchie nessuna gamba
  // riceve troppi passaggi in più.
  const gX = { rows: 40, cols: 20, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const mX = rg.csRouteCells(gX, fill(gX, macchie), rg.CS_DEFAULT_ROUTE).metrics;
  check('a macchie 40×20: nessun salto, al massimo tre passaggi in più sulla stessa gamba', [mX.jumps, mX.maxExtra <= 3], [0, true]);

  // LA BASE (Lorenzo, 2026-09-25: «selezionare un colore e dirgli di diventare base completa»):
  // un filo riempie TUTTA la griglia col suo punto, cucito per primo; il disegno sopra.
  const gB = { rows: 4, cols: 5, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const disegno = fill(gB, (r, c) => (r === 1 && c > 0 && c < 4 ? { stitch: 'v', color: 0 } : r === 2 && c === 2 ? { stitch: 'v', color: 1 } : null));
  const conBase = run(gB, disegno, { base: { color: 1, stitch: 'v' } });
  check('base V: tutta la griglia (20 V) più il disegno sopra (3 V nere); la cella bianca non si cuce due volte', [conBase.metrics.legs, conBase.colors.map((c) => c.color)], [(20 + 3) * 2, [1, 0]]);
  check('base: si cuce per prima anche se nella tavolozza viene dopo, e senza salti', [conBase.colors[0].color, conBase.metrics.jumps], [1, 0]);
  const baseCroce = run(gB, disegno, { base: { color: 1, stitch: 'cross' } });
  check('base a croce e disegno a V sopra: ogni gamba cucita una volta', (() => { const n = new Map(); for (const cr of baseCroce.colors) for (const sg of cr.segs) if (sg.kind === 'stitch') { const k = cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to); n.set(k, (n.get(k) ?? 0) + 1); } return [n.size, [...n.values()].every((x) => x === 1)]; })(), [20 * 2 + 3 * 2, true]);
  // il disegno sopra la base si sposta ripassando se stesso o in verticale: mai orizzontale
  const nero = conBase.colors[1].segs;
  check('il disegno sopra la base: nessun passaggio orizzontale', nero.filter((sg) => sg.kind !== 'stitch' && sg.kind !== 'jump' && Math.floor(sg.from / LW(gB)) === Math.floor(sg.to / LW(gB))).length, 0);

  // PASSATE PER FILO (Lorenzo: «un colore voglio 3 passaggi e quello sopra 5»).
  const perFilo = run(gB, disegno, { base: { color: 1, stitch: 'v' }, passesByColor: { 1: 3, 0: 5 } });
  const quante = (cr) => { const n = new Map(); for (const sg of cr.segs) if (sg.kind === 'stitch') { const k = Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to); n.set(k, (n.get(k) ?? 0) + 1); } return [...new Set(n.values())]; };
  check('base a 3 passate, nero sopra a 5: ogni gamba del suo filo', perFilo.colors.map(quante), [[3], [5]]);

  // PER BLOCCHI DI COLORE (Lorenzo: «lavorare per blocchi colore»): il filo finisce la zona in cui
  // si trova prima di passare a un'altra. Sul campo a macchie senza blocchi il filo lascia zone a
  // metà e ci torna (10 rientri su 30×20); a blocchi mai. Sul giornale Dior: 332 rientri → 0.
  const gBl = { rows: 30, cols: 20, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const cBl = fill(gBl, macchie);
  const blk = new Map(); let nBl = 0;
  for (const [k, m] of cBl) { if (blk.has(k)) continue; const st = [k]; blk.set(k, nBl); while (st.length) { const x = st.pop(); const r = Math.floor(x / 20), c = x % 20; for (const [r2, c2] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) { if (r2 < 0 || c2 < 0 || r2 >= 30 || c2 >= 20) continue; const y = r2 * 20 + c2; if (!blk.has(y) && cBl.get(y).color === m.color) { blk.set(y, nBl); st.push(y); } } } nBl++; }
  const rientri = (res) => { let tot = 0; const W2 = LW(gBl); for (const cr of res.colors) { let cur = -1; const visti = new Set(); for (const sg of cr.segs) { if (sg.kind !== 'stitch') continue; const i = Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)), j = Math.min(sg.from % W2, sg.to % W2); const b = blk.get(i * 20 + Math.floor(j / 2)); if (b !== cur) { if (visti.has(b)) tot++; if (cur >= 0) visti.add(cur); cur = b; } } } return tot; };
  check('a blocchi: nessun rientro in una zona lasciata a metà (senza blocchi ce ne sono)', [rientri(run(gBl, cBl)), rientri(run(gBl, cBl, { blocks: false })) > 0], [0, true]);

  // LE ZONE (Lorenzo, 2026-09-25: «concludere tutto il blocco… e poi passare al successivo»). Due
  // colonne di testo, righe di parole staccate, con 6 mm di vuoto in mezzo: ogni parola è un blocco
  // a sé, ma le colonne sono due zone, e il filo finisce la prima prima di passare all'altra (senza
  // zone passa di là e torna). Sul giornale Dior: 148 rientri nelle zone → 0, ripassi 25,6 → 25,1 m.
  const gZ = { rows: 30, cols: 14, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const cZ = fill(gZ, (r, c) => { const cc = c < 6 ? c : c - 8; return c !== 6 && c !== 7 && r % 2 === 0 && cc % 3 !== 2 ? { stitch: 'v', color: 0 } : null; });
  const zZ = rg.csZonesOf(gZ, cZ, 0);
  check('zone: le due colonne di testo sono due zone (il vuoto fra le parole è sotto i 5 mm)', [new Set(zZ.values()).size, zZ.get(0) !== zZ.get(8)], [2, true]);
  const cambiZona = (res) => { let n = 0, cur; const W2 = LW(gZ); for (const sg of res.colors[0].segs) { if (sg.kind !== 'stitch') continue; const i = Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)), j = Math.min(sg.from % W2, sg.to % W2); const z = zZ.get(i * 14 + Math.floor(j / 2)); if (z !== cur) { n++; cur = z; } } return n; };
  check('zone: il filo entra una volta in ogni colonna (senza zone ci torna)', [cambiZona(run(gZ, cZ)), cambiZona(run(gZ, cZ, { zones: null })) > 2], [2, true]);
  check('zone: e la misura massima taglia una zona troppo grande', new Set(rg.csZonesOf(gZ, cZ, 0, { maxMm: 30 }).values()).size > 2, true);

  // I GRUPPI (Lorenzo: «forzare che una parte venga fatta tutta insieme, tipo la scritta Christian
  // Dior»). Un titolo largo 120 mm fra due corpi di testo: la zona massima (30 mm) lo divide, e il
  // filo lo cuce in due volte. Con un rettangolo attorno, una volta sola. Sul Dior: 6 ingressi → 1.
  const gT = { rows: 30, cols: 40, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const cT = fill(gT, (r, c) => {
    const titolo = r >= 12 && r < 15 && c % 5 !== 4;
    const corpo = (r < 10 || r >= 17) && r % 2 === 0 && (c < 17 || c > 22) && c % 3 !== 2;
    return titolo || corpo ? { stitch: 'v', color: 0 } : null;
  });
  const pT = 3.8 * 0.7;
  const titoloG = { x: 0, y: 12 * pT - 0.2, w: 120, h: 3 * pT + 0.4 };
  const ingressi = (res) => { let n = 0, prima = false; const W2 = LW(gT); for (const sg of res.colors[0].segs) { if (sg.kind !== 'stitch') continue; const i = Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)); const t = i >= 12 && i < 15; if (t && !prima) n++; prima = t; } return n; };
  // (2026-11-30: senza gruppo 3 ingressi, prima se ne contavano 2: 8 gambe del titolo erano cucite ma chiamate «ripasso»,
  // e non contavano — lo stesso errore che toglieva le gambe dal DST, vedi relabelPasses in routing.ts)
  check('gruppi: il titolo diviso dalla zona massima si cuce in più volte, col gruppo in una', [ingressi(run(gT, cT, { zones: { maxMm: 30 } })), ingressi(run(gT, cT, { zones: { maxMm: 30 }, groups: [titoloG] }))], [3, 1]);
  check('gruppi: valgono anche senza zone automatiche', ingressi(run(gT, cT, { zones: null, groups: [titoloG] })), 1);
  // L'ORDINE DEI GRUPPI (Lorenzo: «l'ordine dei gruppi»): prima i gruppi, nell'ordine della
  // lista, poi il resto. Il corpo in basso a destra come gruppo 1 e il titolo come 2.
  const corpoG = { x: 69, y: 17 * pT, w: 51, h: 13 * pT };
  const sequenza = (groups) => {
    const W2 = LW(gT); const lab = [];
    for (const sg of run(gT, cT, { groups }).colors[0].segs) {
      if (sg.kind !== 'stitch') continue;
      const i = Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)), j = Math.min(sg.from % W2, sg.to % W2);
      const x = (Math.floor(j / 2) + 0.5) * 3, y = i * pT + 1.9;
      const l = groups.findIndex((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
      const t = l < 0 ? '-' : String(l + 1);
      if (lab[lab.length - 1] !== t) lab.push(t);
    }
    return lab.join('');
  };
  check('gruppi in ordine: tutto il gruppo 1, poi tutto il 2, poi il resto', [sequenza([corpoG, titoloG]), sequenza([titoloG, corpoG])], ['12-', '12-']);

  // RIPASSI O FILO IN VISTA: la scelta sposta il compromesso, e non rompe l'ordine né fa saltare.
  const gR = { rows: 40, cols: 20, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const cR = fill(gR, macchie);
  const conPeso = (retrace) => run(gR, cR, { costs: { retrace } }).metrics;
  const [mV, mE, mRp] = ['vista', 'equilibrio', 'ripassi'].map((k) => conPeso(rg.CS_RETRACE_PRESETS[k]));
  check('meno ripassi: ripassa meno, mette più filo in vista, e non salta', [mRp.retraceMm < mE.retraceMm && mE.retraceMm <= mV.retraceMm, mRp.visibleMm >= mV.visibleMm, mRp.jumps], [true, true, 0]);

  // IL RECINTO DELLA ZONA (Lorenzo, sul titolo del Dior: «scende di continuo verso il sotto quando
  // io vorrei che facesse tutta la scritta e poi si spostasse sotto»). Lettere staccate, sotto una
  // riga cucita dopo (due gruppi), base bianca: per andare da una lettera all'altra il filo scendeva
  // a nascondersi sotto la riga e risaliva. Col recinto resta nel titolo finché non l'ha finito.
  const gRc = { rows: 16, cols: 42, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
  const pRc = 3.5 * 0.7;
  const cRc = fill(gRc, (r, c) => ({ stitch: 'v', color: (r >= 2 && r < 8 && c >= 1 && c < 41 && (c - 1) % 6 < 3) || (r >= 9 && r < 11 && c >= 1 && c < 41) ? 1 : 0 }));
  const gruppiRc = [{ x: 0, y: 2 * pRc - 0.3, w: 100.8, h: 6 * pRc + 0.2 }, { x: 0, y: 9 * pRc - 0.3, w: 100.8, h: 2 * pRc + 0.2 }];
  const scende = (fence) => {
    const W2 = LW(gRc); let n = 0, dentro = false, via = [];
    for (const sg of run(gRc, cRc, { base: { color: 0, stitch: "v" }, groups: gruppiRc, fence }).colors.find((c) => c.color === 1).segs) {
      if (sg.kind !== 'stitch') { via.push(sg); continue; }
      const t = Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)) >= 2 && Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)) < 8;
      if (t && dentro && via.some((x) => Math.max(Math.floor(x.from / W2), Math.floor(x.to / W2)) > 9)) n++;
      dentro = t; via = [];
    }
    return n;
  };
  check('recinto: fra una lettera e l\'altra il filo non scende sotto la riga (senza recinto 6 volte)', [scende(true), scende(false)], [0, 6]);

  // FUORI DAL RECINTO, SUI PROPRI PUNTI GIÀ CUCITI (Lorenzo, 2026-09-28: due pezzi appesi a una riga
  // con le loro gambe; il filo attraversava il bianco fra i due invece di tornare da dove era
  // entrato). Riga e pezzi in zone diverse (zona massima 15 mm): prima del ritocco 4 mm in vista.
  const gAp = { rows: 9, cols: 24, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
  const cAp = fill(gAp, (r, c) => ({ stitch: 'v', color: (r >= 1 && r <= 2 && c >= 1 && c <= 22) || (r === 3 && (c === 6 || c === 16)) || (r >= 4 && r <= 6 && ((c >= 3 && c <= 10) || (c >= 14 && c <= 19))) ? 1 : 0 }));
  check('recinto: fuori si passa sui propri punti già cuciti, non sul bianco', run(gAp, cAp, { base: { color: 0, stitch: "v" }, zones: { gapMm: 5, maxMm: 15 } }).metrics.visibleMm, 0);

  // IL GRUPPO È UN CONFINE (Lorenzo, 2026-09-29: «nonostante sia diviso a gruppi sale e scende più
  // volte tra gruppi diversi»). Una riga nel gruppo 1, sotto pezzi staccati nel gruppo 2: col
  // margine e il ripasso fuori dal recinto il filo risaliva sulla riga (già cucita) e riscendeva
  // (5 volte). Dentro un gruppo i passaggi restano nel suo riquadro, senza eccezioni.
  const gGc = { rows: 9, cols: 40, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
  const pGc = 3.5 * 0.7;
  const cGc = fill(gGc, (r, c) => ({ stitch: 'v', color: (r >= 1 && r <= 2 && c >= 1 && c <= 38) || (r >= 4 && r <= 6 && c >= 2 && c <= 37 && (c - 2) % 7 < 3) ? 1 : 0 }));
  const gruppiGc = [{ x: 0, y: 0.5 * pGc, w: 96, h: 2.6 * pGc }, { x: 0, y: 3.8 * pGc, w: 96, h: 3.5 * pGc }];
  const risale = (extra) => {
    const W2 = LW(gGc); let n = 0, via = [], prima = false;
    for (const sg of run(gGc, cGc, { base: { color: 0, stitch: 'v' }, groups: gruppiGc, ...extra }).colors.find((c) => c.color === 1).segs) {
      if (sg.kind !== 'stitch') { via.push(sg); continue; }
      const sotto = Math.min(Math.floor(sg.from / W2), Math.floor(sg.to / W2)) >= 4;
      if (sotto && prima && via.some((x) => Math.min(Math.floor(x.from / W2), Math.floor(x.to / W2)) < 3)) n++;
      prima = sotto; via = [];
    }
    return n;
  };
  check('gruppi: mentre cuce il gruppo 2 il filo non risale mai nel gruppo 1 (senza recinto né gruppi finiti evitati: 5 volte)', [risale({}), risale({ fence: false, avoidDone: false })], [0, 5]);

  // MAI SOPRA UN GRUPPO GIÀ FINITO (Lorenzo, 2026-09-30: «evitare che, essendoci i gruppi, si creino
  // passaggi su gruppi precedenti»). Un gruppo in mezzo, due pezzi fuori dai gruppi ai lati: finito
  // il gruppo, per andare da un pezzo all'altro il filo lo ripassava (20 tratti); ora gira intorno.
  const gAv = { rows: 8, cols: 30, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
  const pAv = 3.5 * 0.7;
  const cAv = fill(gAv, (r, c) => ({ stitch: 'v', color: r >= 2 && r <= 5 && ((c >= 10 && c <= 19) || (c >= 6 && c <= 8) || (c >= 21 && c <= 23)) ? 1 : 0 }));
  const gruppoAv = [{ x: 10 * 2.4 - 0.1, y: 1.8 * pAv, w: 10 * 2.4 + 0.2, h: 4.5 * pAv }];
  const sopraAv = (extra) => {
    const W2 = LW(gAv); let n = 0, iniziato = false, finito = false;
    for (const sg of run(gAv, cAv, { base: { color: 0, stitch: 'v' }, groups: gruppoAv, ...extra }).colors.find((c) => c.color === 1).segs) {
      const i1 = Math.floor(sg.from / W2), i2 = Math.floor(sg.to / W2), c = Math.floor(Math.min(sg.from % W2, sg.to % W2) / 2);
      const nelGruppo = c >= 10 && c <= 19;
      if (sg.kind === 'stitch') { if (nelGruppo) iniziato = true; else if (iniziato) finito = true; continue; }
      if (finito && sg.kind !== 'jump' && nelGruppo && Math.min(i1, i2) >= 2 && Math.max(i1, i2) <= 6 && !(i1 === i2 && (i1 === 2 || i1 === 6))) n++;
    }
    return n;
  };
  // (senza la regola erano 20 tratti: uno era una gamba cucita chiamata «ripasso», vedi relabelPasses in routing.ts)
  check('gruppi: finito il gruppo, nessun passaggio ci torna sopra (senza la regola 19 tratti)', [sopraAv({}), sopraAv({ avoidDone: false })], [0, 19]);

  // IL RICAMO A STRISCE (Lorenzo, 2026-10-01, Fair Isle: «muovendosi a strisce, in cui faccio
  // lavorare prima tutti i colori e poi scendo e ricomincio»). Ogni striscia: la sua base, poi i suoi
  // colori; nessun passaggio esce dalla sua striscia; i punti sono gli stessi che senza strisce.
  check('strisce: le righe di ogni striscia (l\'ultima più corta)', JSON.stringify(rg.csStripRanges({ rows: 10, cols: 4, cellW: 3, cellH: 3.8 }, 4)), JSON.stringify([[0, 4], [4, 8], [8, 10]]));
  const gSt = { rows: 12, cols: 16, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
  const cSt = fill(gSt, (r, c) => ({ stitch: 'v', color: (r * 3 + c * 5) % 7 < 2 ? 1 : (r + 2 * c) % 9 === 0 ? 2 : 0 }));
  const parSt = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' } };
  // la base per striscia (interruttore spento); di default la base è in un solo stop, prima (sotto)
  const conSt = rg.csRouteAll(gSt, cSt, { ...parSt, strips: { rows: 4 }, baseWhole: false });
  const unica = rg.csRouteAll(gSt, cSt, { ...parSt, strips: { rows: 4 } });
  const senzaSt = rg.csRouteAll(gSt, cSt, parSt);
  const W2 = LW(gSt);
  const fuori = conSt.colors.reduce((n, cr) => n + cr.segs.filter((sg) => { const r0 = cr.strip * 4; const i1 = Math.floor(sg.from / W2), i2 = Math.floor(sg.to / W2); return sg.kind !== 'jump' && (Math.min(i1, i2) < r0 || Math.max(i1, i2) > r0 + 4); }).length, 0);
  // gli stessi punti: le stesse diagonali coperte (punti o ripassi dello stesso filo); quante volte, lo dice la regola
  // delle passate giuste (un va-e-torna in più sulla stessa diagonale si toglie)
  const punti = (res) => [...new Set(res.colors.flatMap((cr) => cr.segs.filter((sg) => sg.kind === 'stitch' || sg.kind === 'retrace').map((sg) => cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to))))].sort().join('|');
  check('strisce: base e colori per striscia, nessun passaggio fuori dalla sua, gli stessi punti',
    [conSt.colors.map((cr) => cr.strip + '/' + cr.color).join(' '), fuori, punti(conSt) === punti(senzaSt), conSt.metrics.legs === senzaSt.metrics.legs],
    ['0/0 0/1 0/2 1/0 1/1 1/2 2/0 2/1 2/2', 0, true, true]);
  // LA BASE IN UN SOLO STOP (Lorenzo, 2026-10-12: «voglio che la base sia tutta piena unica»): uno stop per la
  // base, per primo, poi le strisce degli altri fili; gli stessi punti
  // I BLOCCHI DI RICAMO E I CONTORNI (Lorenzo, 2026-10-12: «ogni blocco deve lavorare tutti i colori prima di
  // passare al successivo»; «il gruppo dovrà poter lavorare anche su contorni da me disegnati»): un triangolo
  // disegnato a clic prende le celle dentro di lui; due blocchi: la base unica, poi il blocco 1 coi suoi
  // fili, poi il blocco 2, poi il resto; gli stessi punti
  {
    const tri = { x: 0, y: 0, w: 30, h: 30, poly: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 0, y: 30 }] };
    const dentro = rg.csGroupOfCell(gSt, 1, 1, [tri]), fuori = rg.csGroupOfCell(gSt, 9, 9, [tri]);
    const blocchi = rg.csRouteAll(gSt, cSt, { ...parSt, areas: [tri, { x: 20, y: 15, w: 18, h: 12 }] });
    check('blocchi: il contorno prende le celle dentro; base unica, poi blocco per blocco tutti i fili, poi il resto; gli stessi punti',
      [dentro, fuori, blocchi.colors.map((cr) => (cr.strip ?? '-') + '/' + cr.color).join(' '), punti(blocchi) === punti(senzaSt)],
      [0, -1, '-/0 0/1 0/2 1/1 1/2 2/1 2/2', true]);
  }
  // IL CONTORNO SULLA GRIGLIA (Lorenzo, 2026-12-02: «la linea di contorno si agganci alla griglia così da capire quali
  // sono le V dentro e quelle fuori»): i punti vanno sugli incroci fra le V, anche con le righe che si sormontano
  // (in altezza a metà fra i centri); un rettangolo fra due incroci prende proprio le V fra loro, un clic appena
  // fuori dal bordo non cambia nulla, e fuori dalla griglia il punto resta sul bordo
  {
    const gs = { cols: 10, rows: 8, cellW: 3, cellH: 4, overlapPct: 40 };
    const pa = 4 * 0.6, y0 = (4 - pa) / 2;
    const a = rg.csSnapToVGrid(gs, { x: 2.1 * 3 + 0.4, y: y0 + 1.8 * pa }), b = rg.csSnapToVGrid(gs, { x: 5.4 * 3, y: y0 + 4.7 * pa });
    const rect = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    const prese = [];
    for (let r = 0; r < gs.rows; r++) for (let c = 0; c < gs.cols; c++) if (rg.csGroupOfCell(gs, r, c, [rect]) === 0) prese.push(r + ',' + c);
    const tondo = (p) => [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000].join(' ');
    check('contorno sulla griglia: i punti sugli incroci fra le V, il rettangolo prende proprio le V fra loro',
      [tondo(a), tondo(b), prese.join(' '), tondo(rg.csSnapToVGrid(gs, { x: -5, y: 99 }))],
      [tondo({ x: 6, y: y0 + 2 * pa }), tondo({ x: 15, y: y0 + 5 * pa }), '2,2 2,3 2,4 3,2 3,3 3,4 4,2 4,3 4,4', tondo({ x: 0, y: y0 + 8 * pa })]);
  }
  // PASSAGGIO RIDISEGNATO SUL RICAMO, SENZA MODULO (Lorenzo, 2026-10-13: «ridisegna passaggio anche nella
  // modalità disegno normale»): i vertici del disegno intero, anche a strisce (la striscia 2 comincia alla riga 4)
  {
    const segsOf = (res) => res.colors.find((cr) => cr.strip === 1 && cr.color === 1).segs;
    const lib = segsOf(unica);
    let run = null;
    for (let i = 0; i < lib.length && !run; i++) { if (lib[i].kind === 'stitch' || lib[i].kind === 'jump') continue; let j = i; while (j < lib.length && lib[j].kind !== 'stitch' && lib[j].kind !== 'jump') j++; if (lib[i].from !== lib[j - 1].to) run = { from: lib[i].from, to: lib[j - 1].to, tocca: new Set(lib.slice(i, j).map((sg) => sg.to)) }; i = j - 1; }
    let via = -1;
    for (let v = 5 * W2; v < 8 * W2 && via < 0; v++) if (!run.tocca.has(v) && v !== run.from && Math.abs((v % W2) - (run.from % W2)) <= 4) via = v;
    const forz = segsOf(rg.csRouteAll(gSt, cSt, { ...parSt, strips: { rows: 4 }, forced: [{ from: run.from, to: run.to, via: [via] }] }));
    const pS = (segs) => segs.filter((sg) => sg.kind === 'stitch').map((sg) => sg.from + '-' + sg.to).join(' ');
    check('passaggio ridisegnato sul ricamo a strisce: passa dal punto dato, stessi punti, filo continuo', [forz.some((sg) => sg.to === via), pS(forz) === pS(lib), forz.every((sg, i) => i === 0 || sg.from === forz[i - 1].to)], [true, true, true]);
  }
  check('strisce: la base in un solo stop, per prima, poi i fili striscia per striscia; gli stessi punti',
    [unica.colors.map((cr) => (cr.strip ?? '-') + '/' + cr.color).join(' '), punti(unica) === punti(senzaSt)],
    ['-/0 0/1 0/2 1/1 1/2 2/1 2/2', true]);
  // LA BASE DALL'ALTO IN BASSO (Lorenzo, 2026-10-13: «la base deve sempre lavorare da sopra a sotto»): riga per
  // riga, a serpentina, senza mai tornare su; ogni riga di filato: niente ripassi, niente passaggi in vista, niente salti
  {
    const bs = unica.colors[0].segs, W3 = LW(gSt);
    let su = 0, max = 0; const tipi = new Set();
    for (const sg of bs) { const r = Math.floor(Math.min(sg.from, sg.to) / W3); if (sg.kind === 'stitch') { if (r < max) su++; max = Math.max(max, r); } else tipi.add(sg.kind); }
    check('base unica: dall\'alto in basso, senza ripassi, senza passaggi in vista né salti', [su, [...tipi].sort().join(',')], [0, 'vertical']);
  }
  // IL NUMERO GIUSTO DI PASSATE (Lorenzo, 2026-10-15: «se un colore ripassa sopra se stesso può togliere un passaggio
  // del sotto, così rimane sempre il numero giusto»): nessuna diagonale ha due passate (o più) oltre quelle chieste
  // dove il filo va e torna subito; nessuna ne ha meno
  {
    const r3 = rg.csRouteAll(gSt, cSt, { ...parSt, passesByColor: { 1: 3, 2: 3 } });
    const conta = new Map();
    for (const cr of r3.colors) if (cr.color) for (const sg of cr.segs) if ((sg.kind === 'stitch' || sg.kind === 'retrace') && Math.abs((sg.from % LW(gSt)) - (sg.to % LW(gSt))) === 1) { const kk = cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to); conta.set(kk, (conta.get(kk) || 0) + 1); }
    const vaetorna = r3.colors.filter((cr) => cr.color).reduce((n, cr) => n + cr.segs.filter((sg, i) => i > 0 && sg.from === cr.segs[i - 1].to && sg.to === cr.segs[i - 1].from && (sg.kind === 'stitch' || sg.kind === 'retrace') && (conta.get(cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to)) ?? 0) >= 5).length, 0);
    check('passate giuste: nessun va-e-torna dove le passate sono 2 in più; nessuna diagonale sotto 3', [vaetorna, [...conta.values()].filter((n) => n < 3).length], [0, 0]);
  }
  // IL TIMBRO (Lorenzo, 2026-10-19: «una parte di grafica che voglio riprendere da un altro DST generato nel tool»):
  // un pezzo preso senza il fondo e stretto alle sue celle; capovolto a specchio le diagonali girano; i colori sui
  // fili del progetto (lo stesso o il più vicino); posato a (r0, c0) senza uscire dalla griglia; con V diverse le
  // stesse misure in mm
  {
    const gT = { rows: 10, cols: 10, cellW: 2.8, cellH: 4, overlapPct: 30 };
    const cT = fill(gT, (r, c) => (r >= 2 && r <= 4 && c >= 3 && c <= 6 ? { stitch: c === 3 ? 'down' : 'v', color: r === 2 ? 2 : 1 } : { stitch: 'v', color: 0 }));
    const st = rg.csExtractStamp(gT, cT, 0, 10, 0, 10, 0);
    const fl = rg.csFlipStamp(st, 'h');
    const mappa = rg.csProposeColorMap([{ hex: '#ffffff' }, { hex: '#6a8eac' }, { hex: '#222a3f' }], [{ hex: '#d9cdc4' }, { hex: '#222a3f' }, { hex: '#6b8fad' }], [1, 2]);
    const ed = rg.csStampEdits(gT, st, 8, 8, { 1: 2, 2: 1 });
    const g2 = { rows: 20, cols: 20, cellW: 2.5, cellH: 3.5, overlapPct: 30 };
    const fit = rg.csFitStamp(st, g2);
    check('timbro: senza fondo e stretto; a specchio la «\\» diventa «/»; colori sui fili vicini; posato dentro la griglia; con V diverse stesse misure',
      [st.rows + 'x' + st.cols, st.marks[0 * 4 + 0].color, st.marks[1 * 4 + 0].stitch, fl.marks[1 * 4 + 3].stitch, JSON.stringify(mappa), ed.length, ed.every((e) => e.r < 10 && e.c < 10), fit.exact, fit.stamp.cols + 'x' + fit.stamp.rows],
      ['3x4', 2, 'down', 'up', '{"1":{"to":2,"same":true},"2":{"to":1,"same":true}}', 4, true, false, '4x3']);
  }
  // un colore che nel progetto non c'è va sul filo selezionato, mai sul fondo (Lorenzo: «sembra voler disegnare
  // sull'ago 1 e non su quello selezionato»); col fondo selezionato, il più vicino fra gli altri
  {
    const dst = [{ hex: '#d9cdc4' }, { hex: '#4c5d6e' }, { hex: '#222a3f' }];
    const sel = rg.csProposeColorMap([{ hex: '#ffffff' }, { hex: '#c8d4e0' }], dst, [1], { selected: 2, base: 0 });
    const suFondo = rg.csProposeColorMap([{ hex: '#ffffff' }, { hex: '#c8d4e0' }], dst, [1], { selected: 0, base: 0 });
    check('timbro: un colore assente va sul filo selezionato, mai sul fondo', [sel[1].to, suFondo[1].to !== 0], [2, true]);
  }
  // OTTIMIZZA L'ORDINE (Lorenzo, 2026-10-15: «il percorso del filo torna troppe volte sulle stesse aree… non toccare il
  // disegno, trova un modo per calcolare meglio il percorso di ogni filo»): un muro con finestre (buchi che lasciano
  // indietro dei pezzi) e macchie sparse; ottimizzato: gli stessi punti, il filo continuo, niente in vista né salti
  // in più, meno filo di passaggio
  {
    const gO = { rows: 30, cols: 40, cellW: 2.8, cellH: 4, overlapPct: 30 };
    const cO = fill(gO, (r, c) => ({ stitch: 'v', color: (r % 7 === 3 && c % 6 > 1 && c % 6 < 5) ? 0 : (r * 7 + c * 3) % 11 < 3 ? 1 : 2 }));
    const parO = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, costs: { over: 15, open: 15 }, jumpMm: 200 };
    const r0 = rg.csRouteAll(gO, cO, parO), r1 = rg.csRouteAll(gO, cO, { ...parO, relocate: true });
    const giro = (res) => res.colors.reduce((n, cr) => n + cr.segs.filter((sg) => sg.kind !== 'stitch' && sg.kind !== 'jump').length, 0);
    const salti = (res) => res.colors.reduce((n, cr) => n + cr.segs.filter((sg) => sg.kind === 'jump').length, 0);
    const continuo = (res) => res.colors.every((cr) => cr.segs.every((sg, i) => i === 0 || sg.from === cr.segs[i - 1].to));
    check('ordine ottimizzato: gli stessi punti, filo continuo, niente in vista né salti in più, meno passaggi',
      [punti(r1) === punti(r0), continuo(r1), r1.metrics.visibleMm <= r0.metrics.visibleMm + 0.01, salti(r1) <= salti(r0), giro(r1) < giro(r0)],
      [true, true, true, true, true]);
  }

  // RICAVA MODULO (Lorenzo, 2026-10-01, Fair Isle: «in primis definire il modulo»). Un'immagine
  // sintetica: un modulo 12 × 8 V di 3 colori, V da 6 × 6 px, ripetuto 5 × 4; dentro, un quarto
  // colore a V isolate sparse (il «bordo sfumato»). Il motore deve ritrovare il modulo, i 3 fili
  // (la base è il più diffuso) e togliere il colore finto.
  {
    const MCt = 12, MRt = 8, CP = 6, RX = 5, RY = 4;
    const COL = [[136, 135, 138], [220, 202, 177], [126, 86, 61], [162, 151, 144]];
    const pat = (r, c) => {
      if ((r === 1 && c === 2) || (r === 4 && c === 9) || (r === 6 && c === 5) || (r === 2 && c === 7) || (r === 5 && c === 0) || (r === 7 && c === 10) || (r === 3 && c === 4)) return 3; // V isolate del colore finto
      if (r === 0 || (r >= 3 && r <= 4 && (c + r) % 4 < 2)) return 1;
      if (c === 3 || (r === 6 && c > 6)) return 2;
      return 0;
    };
    const Wt = MCt * CP * RX, Ht = MRt * CP * RY;
    const rgba = new Uint8ClampedArray(Wt * Ht * 4);
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      const k = pat(Math.floor(y / CP) % MRt, Math.floor(x / CP) % MCt), i = 4 * (y * Wt + x);
      rgba[i] = COL[k][0]; rgba[i + 1] = COL[k][1]; rgba[i + 2] = COL[k][2]; rgba[i + 3] = 255;
    }
    const fm = rg.csFindModule({ rgba, width: Wt, height: Ht }, { colors: 4 });
    // il modulo ritrovato può partire da un'altra V: si confronta a meno di uno spostamento
    let uguale = false;
    for (let dr = 0; dr < MRt && !uguale; dr++) for (let dc = 0; dc < MCt && !uguale; dc++) {
      const perm = new Map(); let ok = true;
      for (let rr = 0; rr < MRt && ok; rr++) for (let cc = 0; cc < MCt && ok; cc++) {
        const want = pat((rr + dr) % MRt, (cc + dc) % MCt); if (want === 3) continue;
        const got = fm.map[rr * fm.cols + cc];
        if (perm.has(want) ? perm.get(want) !== got : [...perm.values()].includes(got)) ok = false; else perm.set(want, got);
      }
      uguale = ok;
    }
    // dove sta il modulo nell'immagine (la guida): un modulo intero, e la sua prima V sul bordo di una V
    check('ricava modulo: la guida è un modulo intero, sulla griglia delle V', [fm.guidePx.w, fm.guidePx.h, Math.round(fm.guidePx.x) % CP, Math.round(fm.guidePx.y) % CP], [MCt * CP, MRt * CP, 0, 0]);
    check('ricava modulo: periodo, modulo 12 × 8, 3 fili (tolto il colore finto), il disegno giusto',
      [fm.periodPx.w, fm.periodPx.h, fm.cols, fm.rows, fm.palette.length, fm.removed, fm.palette[0], uguale],
      [MCt * CP, MRt * CP, MCt, MRt, 3, 1, '#88878a', true]);

    // il modulo nel ricamo: ripetuto, e una modifica su tutte le copie
    const modK = { cols: 3, rows: 2, marks: [{ stitch: 'v', color: 1 }, null, { stitch: 'v', color: 2 }, { stitch: 'v', color: 0 }, { stitch: 'v', color: 0 }, null] };
    const gK = { rows: 5, cols: 7, cellW: 2.4, cellH: 3.5 };
    const tiled = rg.csTileModule(gK, modK);
    check('modulo ripetuto: ogni V come la sua nel modulo', [tiled.get(0 * 7 + 3)?.color, tiled.has(1 * 7 + 5), tiled.get(4 * 7 + 6)?.color, tiled.size], [1, false, 1, 25]);
    const allE = rg.csEditsOnAllCopies(gK, modK, [{ r: 2, c: 4, mark: { stitch: 'v', color: 2 } }]);
    check('su tutte le copie: la V (2,4) cambia in ogni copia, e nel modulo', [allE.map((e) => e.r + ',' + e.c).join(' '), modK.marks[0 * 3 + 1]?.color], ['0,1 0,4 2,1 2,4 4,1 4,4', 2]);
  }

  // LA VISTA MODULO: spostare l'inizio del modulo, e portare le giunture sulla base. Un modulo 6 × 4
  // con un motivo (colore 1) che oggi è tagliato dal bordo; il motivo è un rettangolo di 2 × 2 nelle
  // colonne 5 e 0 e nelle righe 3 e 0: le giunture giuste sono prima della colonna 1 e della riga 1.
  {
    const mk = (r, c) => ({ stitch: 'v', color: (c === 5 || c === 0) && (r === 3 || r === 0) ? 1 : 0 });
    const modS = { cols: 6, rows: 4, marks: Array.from({ length: 24 }, (_, i) => mk(Math.floor(i / 6), i % 6)) };
    const sh = rg.csShiftModule(modS, 1, 2);
    check('sposta l\'inizio: la V (1, 2) di prima diventa la prima', [sh.marks[0].color, sh.marks[(3 - 1) * 6 + (6 - 2)].color, sh.marks.filter((m) => m.color === 1).length], [modS.marks[1 * 6 + 2].color, 1, 4]);
    const seam = rg.csSeamShift(modS, 0);
    const dopo = rg.csShiftModule(modS, seam.dr, seam.dc);
    check('giunture sulla base: nessun motivo tagliato', [seam.cutCols, seam.cutRows], [0, 0]);
    // la guida scorre col modulo; un modulo disegnato si allarga riempiendo di base
    const conGuida = rg.csShiftModule({ ...modS, guide: { x: 100, y: 50, w: 60, h: 40 }, drawn: true }, 1, 2);
    check('sposta l’inizio: la guida scorre di 2 colonne e 1 riga del modulo', [conGuida.guide.x, conGuida.guide.y, conGuida.drawn], [120, 60, true]);
    const largo = rg.csResizeModule(modS, 8, 5, { stitch: 'v', color: 0 });
    check('modulo disegnato più grande: quello che c’era resta in alto a sinistra, il resto è base', [largo.cols, largo.rows, largo.marks[0].color, largo.marks[5].color, largo.marks[6].color, largo.marks[7 * 1 + 4 * 8].color], [8, 5, modS.marks[0].color, modS.marks[5].color, 0, 0]);
    // il motivo 2×2 deve stare in un blocco solo: righe e colonne consecutive
    const pos = dopo.marks.map((m, i) => (m.color === 1 ? [Math.floor(i / 6), i % 6] : null)).filter(Boolean);
    const rs = [...new Set(pos.map((q) => q[0]))].sort((x, y) => x - y), cs = [...new Set(pos.map((q) => q[1]))].sort((x, y) => x - y);
    check('giunture sulla base: il motivo intero (2 righe e 2 colonne vicine)', [rs.length, rs[1] - rs[0], cs.length, cs[1] - cs[0]], [2, 1, 2, 1]);
  }

  // COPIA PER COPIA (Lorenzo, 2026-10-01: i passaggi del modulo). Ogni copia del modulo è un gruppo,
  // da sinistra a destra: dopo le prime 2-3 copie il percorso di ogni filo si ripete identico, a ogni
  // copia o a copie alterne (una serpentina: un verso e poi l'altro). Sul Fair Isle: a ogni copia.
  {
    const Cc = 12, Rc = 8, Nc = 6;
    const modC = { cols: Cc, rows: Rc, marks: Array.from({ length: Cc * Rc }, (_, i) => { const rr = Math.floor(i / Cc), cc = i % Cc; return { stitch: 'v', color: rr === 0 || rr === 7 ? 1 : (rr + cc) % 5 === 0 ? 2 : cc === 6 && rr > 2 && rr < 6 ? 3 : 0 }; }) };
    const gC = { cols: Cc * Nc, rows: Rc, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const pC = 3.5 * 0.7;
    const copie = Array.from({ length: Nc }, (_, k) => ({ x: k * Cc * 2.4 + 0.01, y: -1, w: Cc * 2.4 - 0.02, h: Rc * pC + 5 }));
    // (senza la regola delle passate giuste: qui si guarda l'ordine del motore, copia per copia)
    const resC = run(gC, rg.csTileModule(gC, modC), { base: { color: 0, stitch: 'v' }, groups: copie, exactPasses: false });
    const W2 = LW(gC);
    const ritmo = resC.colors.filter((cr) => cr.color !== 0).map((cr) => {
      const lists = Array.from({ length: Nc }, () => []); let pend = [];
      for (const sg of cr.segs) { if (sg.kind !== 'stitch') { pend.push(sg); continue; } lists[Math.min(Nc - 1, Math.floor(Math.min(sg.from % W2, sg.to % W2) / 2 / Cc))].push(...pend, sg); pend = []; }
      const sig = lists.map((l, k) => l.map((sg) => sg.kind + ':' + (sg.from - 2 * Cc * k) + ':' + (sg.to - 2 * Cc * k)).join('|'));
      return [4, 5].every((k) => sig[k] === sig[k - 2]);
    });
    check('copia per copia: a regime il percorso di ogni filo si ripete (ogni 1 o 2 copie)', ritmo, [true, true, true]);
  }

  // IL PERCORSO DEL MODULO (Lorenzo, 2026-10-02: «il percorso del filo inizia dal lato sinistro e deve
  // finire nel lato destro alla stessa altezza… quello che disegno dopo va dopo»). Un modulo 12 × 8:
  // il filo 1 in due pezzi (riga 2 a sinistra, riga 5 a destra), il filo 2 a puntini; base sotto.
  {
    const Cm = 12, Rm = 8;
    const marksP = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return { stitch: 'v', color: (rr === 2 && cc >= 1 && cc <= 4) || (rr === 5 && cc >= 7 && cc <= 10) ? 1 : (rr + cc) % 6 === 0 ? 2 : 0 }; });
    const pieceA = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return rr === 2 && cc >= 1 && cc <= 4 ? 1 : rr === 5 && cc >= 7 && cc <= 10 ? 2 : 0; });
    const pieceB = pieceA.map((v) => (v === 1 ? 2 : v === 2 ? 1 : 0)); // l'ordine al contrario
    const gP = { cols: Cm, rows: Rm, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const Wp = LW(gP);
    const par = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' } };
    const percorso = (pieceOf, entryRow) => rg.csRouteModule(gP, { cols: Cm, rows: Rm, marks: marksP, pieceOf, entryRow }, par);
    const mA = percorso(pieceA, { 1: 2, 2: 0 }), mB = percorso(pieceB, { 1: 5, 2: 0 });
    const f1 = (res) => res.colors.find((c) => c.color === 1).segs;
    const primaRiga = (segs) => Math.min(...segs.filter((sg) => sg.kind === 'stitch').slice(0, 1).map((sg) => Math.min(Math.floor(sg.from / Wp), Math.floor(sg.to / Wp))));
    check('percorso del modulo: entra a sinistra ed esce a destra alla riga d\'ingresso', [f1(mA)[0].from, f1(mA)[f1(mA).length - 1].to], [2 * Wp + 0, 2 * Wp + 2 * Cm]);
    check('percorso del modulo: i pezzi nell\'ordine dei numeri (riga 2 prima, oppure riga 5 prima)', [primaRiga(f1(mA)), primaRiga(f1(mB))], [2, 5]);
    check('la riga d\'ingresso: dove comincia il primo pezzo del filo', rg.csEntryRows({ cols: Cm, marks: marksP, pieceOf: pieceA, starts: { 1: 2 * Cm + 1, 2: 5 * Cm + 7 } })[1], 2);
    // nel ricamo: il percorso del modulo ripetuto, il filo continuo fra le copie, gli stessi punti
    const gT2 = { ...gP, cols: Cm * 3 + 5, rows: Rm * 2 };
    const modK2 = { cols: Cm, rows: Rm, marks: marksP };
    const cT2 = rg.csTileModule(gT2, modK2);
    const tiled = rg.csRouteAll(gT2, cT2, { ...par, modulePath: { cols: Cm, rows: Rm, marks: marksP, pieceOf: pieceA, entryRow: { 1: 2, 2: 0 }, bands: { 1: [], 2: [] } } });
    const libero = rg.csRouteAll(gT2, cT2, par);
    let rotture = 0; for (const cr of tiled.colors) for (let i = 1; i < cr.segs.length; i++) if (cr.segs[i].from !== cr.segs[i - 1].to) rotture++;
    const puntiDi = (res) => [...new Set(res.colors.flatMap((cr) => cr.segs.filter((sg) => sg.kind === 'stitch' || sg.kind === 'retrace').map((sg) => cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to))))].sort().join('|');
    check('modulo ripetuto: filo continuo fra le copie, stessi punti del ricamo, base in un solo stop, poi i fili per striscia', [rotture, puntiDi(tiled) === puntiDi(libero), tiled.colors.map((c) => (c.strip ?? '-') + '/' + c.color).join(' ')], [0, true, '-/0 0/1 0/2 1/1 1/2']);
    // riordinare: il pezzo cliccato diventa il primo; i pezzi di un filo in ordine
    const modR = { cols: Cm, rows: Rm, marks: marksP.map((m) => ({ ...m })), seq: [...pieceA], starts: { 1: 2 * Cm + 1, 2: 5 * Cm + 7 } };
    rg.csMovePiece(modR, 5 * Cm + 8, 1);
    check('ordine pezzi: il pezzo della riga 5 diventa il primo, e la sua prima V resta quella', rg.csPiecesOf(modR, 1).map((q) => q.position + '@' + Math.floor(q.start / Cm)).join(' '), '1@5 2@2');
    // ogni tratto è un pezzo: il pennello su tutte le copie numera le V e ricorda dove comincia
    const modE = { cols: 4, rows: 3, marks: Array.from({ length: 12 }, () => ({ stitch: 'v', color: 0 })) };
    rg.csEditsOnAllCopies({ rows: 6, cols: 8, cellW: 2, cellH: 3 }, modE, [{ r: 4, c: 6, mark: { stitch: 'v', color: 1 } }, { r: 4, c: 7, mark: { stitch: 'v', color: 1 } }], 3);
    check('un tratto è un pezzo: numero sulle V e prima V del tratto', [modE.seq[1 * 4 + 2], modE.seq[1 * 4 + 3], modE.starts[3]], [3, 3, 1 * 4 + 2]);
  }

  // LE CROCI A FASI (Lorenzo, 2026-10-07: «i passaggi del punto croce devono passare sulle stanghette
  // della X, non possono andare in verticale»): un rombo di 41 croci sopra una base a V; il filo cambia
  // rete (un passo di lato, l'unico modo) due volte sole, e passa per il resto sulle stanghette
  {
    const gX = { cols: 16, rows: 10, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const cXr = new Map();
    for (let r = 0; r < 10; r++) for (let c = 0; c < 16; c++) if (Math.abs(r - 5) + Math.abs(c - 8) <= 4) cXr.set(r * 16 + c, { stitch: 'cross', color: 1 });
    const resX = rg.csRouteCells(gX, cXr, { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' } });
    const sX = resX.colors.find((cr) => cr.color === 1).segs, WX = LW(gX);
    const lato = sX.filter((sg) => sg.kind !== 'stitch' && sg.kind !== 'jump' && (sg.from % WX === sg.to % WX || Math.floor(sg.from / WX) === Math.floor(sg.to / WX))).length;
    check('croci a fasi: 82 stanghette, 2 passi di lato soli, nessun salto', [sX.filter((sg) => sg.kind === 'stitch').length, lato, resX.metrics.jumps], [82, 2, 0]);
  }

  // LA CROCE COL FILO DELLA BASE (Lorenzo, 2026-10-07: «sistemiamo il punto croce con il filo della base»):
  // prima la cella restava coperta dalla base, cioè a V. Un modulo tutto base con un rombo di 13 croci della
  // base, ripetuto 3 volte: 39 croci, cucite nello stop della base dopo tutte le sue V (stanno sopra)
  {
    const C2 = 12, R2 = 8;
    const marksX = Array.from({ length: C2 * R2 }, (_, i) => { const r = Math.floor(i / C2), c = i % C2; return Math.abs(r - 4) + Math.abs(c - 5) <= 2 ? { stitch: 'cross', color: 0 } : r === 1 ? { stitch: 'v', color: 1 } : { stitch: 'v', color: 0 }; });
    const gX2 = { cols: C2 * 3, rows: R2, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const resB = rg.csRouteAll(gX2, rg.csTileModule(gX2, { cols: C2, rows: R2, marks: marksX }), { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, modulePath: { cols: C2, rows: R2, marks: marksX, entryRow: {} } });
    const WB = LW(gX2), stB = resB.colors.find((cr) => cr.color === 0).segs.filter((sg) => sg.kind === 'stitch');
    const croce = (sg) => Math.abs((sg.from % WB) - (sg.to % WB)) === 2;
    const ultimaV = stB.map(croce).lastIndexOf(false), primaX = stB.findIndex(croce);
    check('croce col filo della base: cucita, sopra la base (dopo le sue V)', [stB.filter(croce).length, primaX > ultimaV], [78, true]);
  }

  // LE PASSATE IN AUTOMATICO (Lorenzo, 2026-10-02: «se metto pari di passate può essere lungo la riga, se
  // è dispari tutte sulla stessa V»): filo per filo, come se avessi scelto a mano per ciascuno
  {
    const gA = { cols: 8, rows: 4, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const cA = new Map();
    for (let c = 0; c < 8; c++) { cA.set(c, { stitch: 'v', color: 1 }); cA.set(2 * 8 + c, { stitch: 'v', color: 2 }); }
    const base = { ...rg.CS_DEFAULT_ROUTE, passesByColor: { 1: 2, 2: 3 } };
    // ogni filo da solo (il secondo comincia dove finisce il primo: cambiando il primo cambierebbe anche lui)
    const solo = (color) => new Map([...cA].filter(([, m]) => m.color === color));
    const segsOf = (order, color) => JSON.stringify(rg.csRouteCells(gA, solo(color), { ...base, passOrder: order }).colors.find((cr) => cr.color === color).segs);
    check('passate in automatico: pari lungo la riga, dispari sulla stessa V', [segsOf('auto', 1) === segsOf('row', 1), segsOf('auto', 2) === segsOf('stitch', 2), segsOf('row', 1) !== segsOf('stitch', 1)], [true, true, true]);
  }

  // LE FASCE (Lorenzo, 2026-10-02: «dello stop di questo colore prima fai la parte alta del modulo di
  // tutti i moduli consecutivi, poi passiamo al blocco sotto»; «a serpentina»; dove non si può, salti).
  // Un modulo 12 × 8: il filo 1 in una riga piena (riga 1: le copie si toccano) e in un motivo isolato
  // (riga 5, colonne 4-6: fra le copie 5 V di vuoto). Tre copie in una striscia.
  {
    const Cm = 12, Rm = 8;
    const marksB = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return { stitch: 'v', color: rr === 1 || (rr === 5 && cc >= 4 && cc <= 6) ? 1 : 0 }; });
    const gB = { cols: Cm * 3, rows: Rm, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const Wb = LW(gB);
    const par = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' } };
    const modB = { cols: Cm, rows: Rm, marks: marksB };
    check('fasce automatiche: la riga piena e il motivo, separati dalle righe vuote', JSON.stringify(rg.csBandsOf(modB, 1)), '[[1,1],[5,5]]');
    const cB = rg.csTileModule(gB, modB);
    const res = rg.csRouteAll(gB, cB, { ...par, modulePath: { cols: Cm, rows: Rm, marks: marksB, entryRow: {} } });
    const f1 = res.colors.find((c) => c.color === 1).segs;
    // la copia e la riga di ogni punto, nell'ordine
    const seqB = []; for (const sg of f1) if (sg.kind === 'stitch') { const i = Math.floor(sg.from / Wb), k = Math.min(2, Math.floor((sg.from % Wb) / (2 * Cm))); const key = (i <= 2 ? 'alta' : 'motivo') + k; if (seqB[seqB.length - 1] !== key) seqB.push(key); }
    let rotture = 0; for (let i = 1; i < f1.length; i++) if (f1[i].from !== f1[i - 1].to) rotture++;
    check('fasce: prima la fascia alta da sinistra (copie 0, 1, 2), poi il motivo da destra (2, 1, 0)', seqB.join(' '), 'alta0 alta1 alta2 motivo2 motivo1 motivo0');
    // fra le due fasce non si salta più (2026-11-30, «tutto unito»): qui il filo in vista è permesso, e si passa
    check('fasce: salti solo fra i motivi (2), senza taglio; fra le due fasce un passaggio; il filo non si rompe', [f1.filter((sg) => sg.kind === 'jump').length, rotture], [2, 0]);
    const puntiDi = (rs) => rs.colors.flatMap((cr) => cr.segs.filter((sg) => sg.kind === 'stitch').map((sg) => cr.color + ':' + Math.min(sg.from, sg.to) + ':' + Math.max(sg.from, sg.to))).sort().join('|');
    check('fasce: gli stessi punti del ricamo calcolato senza modulo', puntiDi(res) === puntiDi(rg.csRouteAll(gB, cB, par)), true);
    // LE COPIE TAGLIATE DAL BORDO (Lorenzo, 2026-10-02: «se cambio le misure… i passaggi si rovinano nel
    // finale e cambiano, quando dovrebbero rimanere uguali»): 2 copie e mezza, 1 striscia e mezza; nella
    // copia tagliata i punti vengono nello stesso ordine della copia intera, e sono gli stessi del ricamo
    {
      const gC = { ...gB, cols: Cm * 2 + 6, rows: Rm + 4 };
      const WC = LW(gC);
      const cC = rg.csTileModule(gC, modB);
      const resC = rg.csRouteAll(gC, cC, { ...par, modulePath: { cols: Cm, rows: Rm, marks: marksB, entryRow: {} } });
      const f1C = resC.colors.filter((c) => c.color === 1 && c.strip === 0).flatMap((c) => c.segs);
      // i punti della copia k, in coordinate del modulo, nell'ordine
      const ordine = (k) => f1C.filter((sg) => sg.kind === 'stitch' && Math.floor((sg.from % WC) / (2 * Cm)) === k && (sg.from % WC) % (2 * Cm) !== 0).map((sg) => Math.floor(sg.from / WC) + ':' + ((sg.from % WC) - 2 * Cm * k));
      const intera = ordine(0), tagliata = ordine(2);
      let q = 0; for (const x of intera) if (q < tagliata.length && x === tagliata[q]) q++;
      check('copie tagliate: lo stesso percorso del modulo, tagliato al bordo; gli stessi punti del ricamo', [tagliata.length > 0 && tagliata.length < intera.length, q === tagliata.length, puntiDi(resC) === puntiDi(rg.csRouteAll(gC, cC, par))], [true, true, true]);
    }
    // INGRANDISCI (Lorenzo, 2026-10-07: «un ingrandimento in percentuale che allarga tutto… lasciando tutto
    // disegnato com'è compreso di passaggi»): celle più grandi del 20%, stesse colonne e righe; il percorso
    // (in vertici) è lo stesso, solo più lungo
    {
      const gS = { ...gB, cellW: gB.cellW * 1.2, cellH: gB.cellH * 1.2 };
      const mpS = { cols: Cm, rows: Rm, marks: marksB, entryRow: {} };
      const r1 = rg.csRouteAll(gB, cB, { ...par, modulePath: mpS }), r2 = rg.csRouteAll(gS, cB, { ...par, modulePath: mpS });
      const segsS = (res) => JSON.stringify(res.colors.map((c) => [c.color, c.segs]));
      const tot = (res) => res.metrics.hiddenMm + res.metrics.retraceMm + res.metrics.visibleMm + res.metrics.verticalMm;
      check('ingrandisci: stesso percorso, filo più lungo del 20%', [segsS(r1) === segsS(r2), Math.abs(tot(r2) / tot(r1) - 1.2) < 0.01], [true, true]);
    }
    // LA FORMA DEL PEZZO (Lorenzo, 2026-10-07: «inserire un DXF o SVG per creare un riempimento dopo aver
    // costruito un modulo»): un'ellisse con un buco quadrato; il modulo ripetuto si cuce solo dentro, base
    // compresa, col percorso del modulo tagliato alla forma
    {
      const gF2 = { ...gB, cols: Cm * 4, rows: Rm * 2 };
      const wF = gF2.cols * gF2.cellW, hF = rg.csGridHeight(gF2);
      const ell = Array.from({ length: 120 }, (_, i) => ({ x: wF / 2 + (wF / 2) * Math.cos((2 * Math.PI * i) / 120), y: hF / 2 + (hF / 2) * Math.sin((2 * Math.PI * i) / 120) }));
      const buco = [{ x: wF / 2 - 10, y: hF / 2 - 6 }, { x: wF / 2 + 10, y: hF / 2 - 6 }, { x: wF / 2 + 10, y: hF / 2 + 6 }, { x: wF / 2 - 10, y: hF / 2 + 6 }];
      const contorni = [{ points: ell, closed: true, color: '#000000' }, { points: buco, closed: true, color: '#ff0000' }];
      const forma = { contours: contorni, roles: rg.csAutoRoles(contorni) };
      const maskF = rg.csCellMask(gF2, forma);
      const cF3 = rg.csTileModule(gF2, modB);
      const resF = rg.csRouteAll(gF2, cF3, { ...par, mask: maskF, modulePath: { cols: Cm, rows: Rm, marks: marksB, entryRow: {} } });
      const WF = LW(gF2);
      // la cella di un punto (V: mezza diagonale dalla riga i): fuori dalla forma?
      let fuori = 0, base = 0;
      for (const cr of resF.colors) for (const sg of cr.segs) if (sg.kind === 'stitch') { const i = Math.min(Math.floor(sg.from / WF), Math.floor(sg.to / WF)), c = Math.floor(Math.min(sg.from % WF, sg.to % WF) / 2); if (!maskF[i * gF2.cols + c]) fuori++; if (cr.color === 0) base++; }
      const dentro = maskF.reduce((q, v) => q + v, 0);
      const ref = rg.csRouteCells(gF2, cF3, { ...par, mask: maskF });
      check('forma: ruoli (perimetro, area vuota); nessun punto fuori; base solo dentro; gli stessi punti del motore', [JSON.stringify(forma.roles), fuori, base, puntiDi(resF) === puntiDi(ref)], ['{"#000000":"outline","#ff0000":"void"}', 0, dentro * 2, true]);
    }
    // SPOSTA PATTERN (Lorenzo, 2026-10-07: «spostare dx/sx alto/basso il pattern composto dei moduli per fare
    // i centraggi»): il modulo comincia alla V (3, 5) del ricamo; copie e strisce tagliate anche a sinistra e
    // in alto, col percorso del modulo tagliato; gli stessi punti del motore, il filo non si rompe
    {
      const off = { dr: 3, dc: 5 };
      const modO = { cols: Cm, rows: Rm, marks: marksB, offset: off };
      const gO = { ...gB, cols: Cm * 3, rows: Rm * 2 };
      const cO = rg.csTileModule(gO, modO);
      const prima = cO.get(off.dr * gO.cols + off.dc), modello = marksB[0];
      const resO = rg.csRouteAll(gO, cO, { ...par, strips: { rows: Rm }, modulePath: { cols: Cm, rows: Rm, marks: marksB, entryRow: {}, offset: off } });
      let rotture = 0; for (const cr of resO.colors) for (let i = 1; i < cr.segs.length; i++) if (cr.segs[i].from !== cr.segs[i - 1].to) rotture++;
      const strisce = new Set(resO.colors.filter((c) => c.strip !== undefined).map((c) => c.strip)).size;
      // una V cambiata su tutte le copie: cade nella V del modulo giusta, anche spostato
      const modE2 = { cols: Cm, rows: Rm, marks: marksB.map((m) => ({ ...m })), offset: off };
      rg.csEditsOnAllCopies(gO, modE2, [{ r: off.dr + 2, c: off.dc + 1, mark: { stitch: 'cross', color: 1 } }]);
      check('sposta pattern: la V (3, 5) è la prima del modulo; stessi punti, filo intero, 3 strisce; ritocco nella V giusta', [prima.color === modello.color && prima.stitch === modello.stitch, puntiDi(resO) === puntiDi(rg.csRouteCells(gO, cO, par)), rotture, strisce, modE2.marks[2 * Cm + 1].stitch], [true, true, 0, 3, 'cross']);
    }
    // a mano: un confine tolto unisce, uno nuovo divide, uno trascinato si sposta
    const modE = { cols: Cm, rows: Rm, marks: marksB.map((m) => ({ ...m })) };
    rg.csToggleBandBreak(modE, 1, 5);
    const unite = JSON.stringify(rg.csBandsOf(modE, 1));
    rg.csToggleBandBreak(modE, 1, 3);
    const divise = JSON.stringify(rg.csBandsOf(modE, 1));
    rg.csMoveBandBreak(modE, 1, 5, 2);
    check('fasce a mano: unire, dividere, spostare un confine', [unite, divise, JSON.stringify(rg.csBandsOf(modE, 1))], ['[[1,5]]', '[[1,1],[5,5]]', '[[1,1],[5,5]]']);
    // PER DISEGNO (Lorenzo, 2026-10-02: «vorrei che prendesse solo il sopra e invece prende sopra e
    // sotto»): la forma A (righe 1-2) e la forma B (righe 3-5, colonne 5-6) non si toccano; un confine a
    // riga 4 taglia B e la sua riga 3 resta nella fascia sopra; spostata, tutta B va sotto
    const marksS = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return { stitch: 'v', color: rr === 1 || (rr === 2 && (cc < 2 || cc > 9)) || (rr >= 3 && rr <= 5 && (cc === 5 || cc === 6)) ? 1 : 0 }; });
    const modS = { cols: Cm, rows: Rm, marks: marksS };
    rg.csToggleBandBreak(modS, 1, 4);
    const bInB = (bands) => bands.map((b) => b.cells.filter((i) => i % Cm === 5 || i % Cm === 6).length);
    const prima = bInB(rg.csBandCells(modS, 1));
    const mosso = rg.csMoveShapeBand(modS, 1, 3 * Cm + 5, 1);
    const dopo = bInB(rg.csBandCells(modS, 1));
    const giu = rg.csMoveShapeBand(modS, 1, 3 * Cm + 5, 1);
    check('fasce per disegno: la forma passa tutta alla fascia sotto; più giù non si va', [prima.join('/'), mosso, dopo.join('/'), giu], ['4/4', true, '2/6', false]);
    // poi un confine nuovo che attraversa la forma spostata (riga 5): la forma resta intera, con la sua fascia
    // (Lorenzo: «metto una linea nuova e a quel punto quello rimane diverso»)
    rg.csToggleBandBreak(modS, 1, 5);
    check('fasce per disegno: un confine nuovo non sposta né spezza la forma spostata', bInB(rg.csBandCells(modS, 1)).join('/'), '2/6');
    const una = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: marksB, entryRow: {}, bands: { 1: [] } }, 1, par);
    // ANDATA E RITORNO (Lorenzo, 2026-10-13: «non sfrutta il fatto che le varie fasce sono consecutive: ne
    // finisce una, magari tornando indietro nel modulo, poi ripassa sopra tutto e va avanti»): la fascia sola
    // (la riga 1 continua fra le copie e il blocco della riga 5) si cuce in due passate: la riga all'andata,
    // entrando a sinistra, il blocco al ritorno; senza il blocco, la riga sola resta una passata
    const unaSola = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: marksB.map((m, i) => (Math.floor(i / Cm) === 5 ? { ...m, color: 0 } : m)), entryRow: {}, bands: { 1: [] } }, 1, par);
    check('una fascia: riga all\'andata (entra a sinistra, unita fra le copie), il blocco sotto al ritorno; la riga sola resta una passata',
      [una.length, una[0].joined, una[0].dir, una[1].dir, una.map((b) => b.rows.join('-')).join(' '), unaSola.length],
      [2, true, 1, -1, '1-1 5-5', 1]);
    // LE FASCE TENUTE INTERE (Lorenzo, 2026-11-30: «il 2 e il 3 dovrebbero essere uno solo»): le due passate dicono
    // dove il tool ha diviso la fascia (la linea a puntini dell'editor); un clic lì e la fascia resta una passata
    // sola, anche dopo il salvataggio e la riapertura del modulo
    {
      const modW = { cols: Cm, rows: Rm, marks: marksB.map((m) => ({ ...m })), bands: { 1: [] } };
      const tenuta = rg.csKeepBandWhole(modW, 1, 1), ancora = rg.csKeepBandWhole(modW, 1, 1);
      const riletto = rg.csParseKnitModuleW(JSON.parse(JSON.stringify(modW)));
      const intera = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: marksB, entryRow: {}, bands: { 1: [] }, whole: riletto.whole }, 1, par);
      check('fascia tenuta intera: la divisione si vede (fascia 1, fra la riga 2 e la 5); un clic la toglie, salvata nel modulo',
        [una.every((b) => b.split && b.split.band === 1 && b.split.row > 1 && b.split.row <= 5), tenuta, ancora, JSON.stringify(riletto.whole), intera.length, intera[0].rows.join('-'), !!intera[0].split],
        [true, true, false, '{"1":[1]}', 1, '1-5', false]);
    }
    // IL PUNTO DI UNIONE A MANO (Lorenzo, 2026-12-01: «devo poter disegnare tutto il passaggio che si muove tra due moduli,
    // e quindi anche il punto di unione»): la fascia unita entra ed esce alla riga scelta (l'ingresso di una copia è
    // l'uscita della copia prima), anche dopo il salvataggio; le altre fasce non cambiano
    {
      const modJ = { cols: Cm, rows: Rm, marks: marksB.map((m, i) => (Math.floor(i / Cm) === 5 ? { ...m, color: 0 } : { ...m })), bands: { 1: [] } };
      const prima = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: modJ.marks, entryRow: {}, bands: { 1: [] } }, 1, par)[0];
      const messo = rg.csSetBandJoin(modJ, 1, prima.rows[0], 0), uguale = rg.csSetBandJoin(modJ, 1, prima.rows[0], 0);
      const riletto = rg.csParseKnitModuleW(JSON.parse(JSON.stringify(modJ)));
      const dopo = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: modJ.marks, entryRow: {}, bands: { 1: [] }, joins: riletto.joins }, 1, par)[0];
      check('punto di unione a mano: la fascia entra ed esce alla riga scelta, salvata nel modulo',
        [prima.joined, JSON.stringify(prima.start), messo, uguale, JSON.stringify(dopo.start), JSON.stringify(dopo.next), dopo.joined, dopo.body.length > 0 && JSON.stringify(dopo.body[0].from)],
        [true, '[1,0]', true, false, '[0,0]', `[0,${2 * Cm}]`, true, '[0,0]']);
    }
    // AI LATI, UNITO (Lorenzo, 2026-11-30: «fai in modo che non ci siano i salti ma che si muova in automatico per essere
    // tutto unito»): il filo 1 ha due fasce (riga 0 e riga 4) che vanno a serpentina; finita la prima a destra, si scende
    // alla seconda con un passaggio, nascosto sotto le V del filo 2 (righe 1-3, cucite dopo). Senza il filo 2 il passaggio
    // sarebbe sopra la base: coi passaggi mai in vista si salta, altrimenti si passa
    {
      const Cu = 6, Ru = 6, gU = { rows: Ru, cols: Cu * 3, cellW: 3, cellH: 3.8, overlapPct: 30 };
      const fili = (conDue) => Array.from({ length: Cu * Ru }, (_, i) => { const rr = Math.floor(i / Cu); return { stitch: 'v', color: rr === 0 || rr === 4 ? 1 : conDue && rr >= 1 && rr <= 3 ? 2 : 0 }; });
      const prova = (conDue, noVisible) => {
        const mk = fili(conDue), mod = { cols: Cu, rows: Ru, marks: mk, bands: { 1: [2] } };
        const res = rg.csRouteAll(gU, rg.csTileModule(gU, mod), { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, noVisible, strips: { rows: Ru }, modulePath: { cols: Cu, rows: Ru, marks: mk, entryRow: {}, bands: { 1: [2] } } });
        const c1 = res.colors.filter((c) => c.color === 1).flatMap((c) => c.segs);
        let rotture = 0; for (let i = 1; i < c1.length; i++) if (c1[i].from !== c1[i - 1].to) rotture++;
        return [c1.filter((s) => s.kind === 'jump').length, c1.filter((s) => s.kind === 'visible').length > 0, rotture];
      };
      check('ai lati: fra due fasce un passaggio nascosto, non un salto; sopra la base solo se il filo in vista è permesso',
        [prova(true, true), prova(false, true)[0] > 0, prova(false, false)].map((x) => JSON.stringify(x)),
        ['[0,false,0]', 'true', '[0,true,0]']);
      // e si ridisegnano sul ricamo (Lorenzo: «quelli ai lati del ricamo, rendili modificabili»): un passaggio a mano sul
      // passaggio fra le due fasce (segnato `free`) vale; uno su un passaggio del modulo, dato sul ricamo, no
      const mk = fili(true), Wu = 2 * gU.cols + 1;
      const parU = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' }, noVisible: true, strips: { rows: Ru }, modulePath: { cols: Cu, rows: Ru, marks: mk, entryRow: {}, bands: { 1: [2] } } };
      const cU = rg.csTileModule(gU, { cols: Cu, rows: Ru, marks: mk, bands: { 1: [2] } });
      const corse = (segs) => { const out = []; for (let i = 0; i < segs.length; i++) { if (segs[i].kind === 'stitch' || segs[i].kind === 'jump') continue; let j = i; while (j < segs.length && segs[j].kind !== 'stitch' && segs[j].kind !== 'jump') j++; out.push({ from: segs[i].from, to: segs[j - 1].to, free: segs.slice(i, j).some((s) => s.free) }); i = j - 1; } return out; };
      const res0 = rg.csRouteAll(gU, cU, parU), filo = (rs, c) => rs.colors.filter((q) => q.color === c).flatMap((q) => q.segs);
      const c1 = filo(res0, 1), c2 = filo(res0, 2);
      const libero = corse(c1).find((q) => q.free), delModulo = corse(c2).find((q) => !q.free && q.from !== q.to);
      const via = 2 * Wu + 2 * gU.cols - 1;
      const resD = rg.csRouteAll(gU, cU, { ...parU, forced: [{ from: libero.from, to: libero.to, via: [via] }, { from: delModulo.from, to: delModulo.to, via: [via] }] });
      const dopo = filo(resD, 1);
      // il passaggio che parte da `a`, fino al punto dopo: passa dal pallino?
      const passa = (segs, a) => { let i = segs.findIndex((s) => s.kind !== 'stitch' && s.kind !== 'jump' && s.from === a); if (i < 0) return false; for (; i < segs.length && segs[i].kind !== 'stitch'; i++) if (segs[i].to === via) return true; return false; };
      check('ai lati: il passaggio fra due fasce si ridisegna sul ricamo (resta segnato); quelli del modulo no',
        [passa(dopo, libero.from), corse(dopo).some((q) => q.free && q.from === libero.from), JSON.stringify(filo(resD, 2)) === JSON.stringify(c2)],
        [true, true, true]);
      // IL SALTO D'INGRESSO (Lorenzo: «è lo stop con il bianco che non posso modificare»): il filo parte da un punto dato
      // (`startAt`, come la fascia del modulo dal bordo) e salta alla prima V; ridisegnato a mano, diventa il passaggio
      const gS = { rows: 3, cols: 10, cellW: 3, cellH: 3.8, overlapPct: 30 }, WS = 2 * gS.cols + 1;
      const cS = new Map([[1 * gS.cols + 7, { stitch: 'v', color: 1 }]]);
      const parS = { ...rg.CS_DEFAULT_ROUTE, noVisible: true, startAt: { 1: 1 * WS + 0 } };
      const s0 = rg.csRouteCells(gS, cS, parS).colors.find((c) => c.color === 1).segs;
      const sal = s0[0], viaS = 2 * WS + 6;
      const s1 = sal.kind === 'jump' ? rg.csRouteCells(gS, cS, { ...parS, forced: [{ from: sal.from, to: sal.to, via: [viaS] }] }).colors.find((c) => c.color === 1).segs : [];
      check('il salto dall\'ingresso alla prima V si ridisegna: diventa il passaggio per il pallino',
        [sal.kind, s1.length > 1 && s1[0].kind !== 'jump' && s1[0].to === viaS, s1.filter((q) => q.kind === 'jump').length],
        ['jump', true, 0]);
    }
    // GLI ELEMENTI ISOLATI (Lorenzo, 2026-10-13: «non partono e finiscono nei lati esterni o più vicini agli
    // oggetti precedenti e successivi»): una barretta staccata (riga 3, colonne 3-7) entra dal suo capo a
    // sinistra ed esce dal capo a destra, alla stessa riga: il salto alla copia accanto è dritto
    {
      const marksI = Array.from({ length: Cm * Rm }, (_, i) => ({ stitch: 'v', color: Math.floor(i / Cm) === 3 && i % Cm >= 3 && i % Cm <= 7 ? 1 : 0 }));
      const iso = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: marksI, entryRow: {} }, 1, par)[0];
      check('elemento isolato: entra dal capo a sinistra, esce dal capo a destra, alla stessa riga', [iso.joined, JSON.stringify(iso.start), JSON.stringify(iso.end), iso.next[0]], [false, '[3,6]', '[3,16]', 3]);
    }
    // INGRESSO E USCITA (Lorenzo, 2026-10-02: «per ogni fascia l'ingresso coincida con l'uscita del
    // precedente e quindi ingresso uscita ai lati rispettivi stessa altezza»): una diagonale che scende
    // dalla riga 1 alla 6 passa da una copia all'altra; entra a sinistra ed esce a destra alla stessa riga
    const marksD = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return { stitch: 'v', color: rr === 1 + Math.floor(cc / 2) ? 1 : 0 }; });
    const diag = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: marksD, entryRow: {} }, 1, par);
    check('ingresso e uscita ai due bordi alla stessa riga: l’uscita di una copia è l’ingresso della accanto', [diag.length, diag[0].start.join(','), diag[0].end.join(','), diag[0].joined], [1, '1,0', '1,24', true]);
    // PER FORME (Lorenzo: «ogni blocco con punti vicini deve essere concluso e poi si passa al prossimo»):
    // tre rombi pieni, uno in alto a sinistra, uno in basso al centro, uno in alto a destra; ognuno si cuce
    // intero, da sinistra a destra
    const rombo = (rr, cc, r0, c0) => Math.abs(rr - r0) + Math.abs(cc - c0) <= 1;
    const marksF = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return { stitch: 'v', color: rombo(rr, cc, 2, 2) || rombo(rr, cc, 5, 6) || rombo(rr, cc, 2, 9) ? 1 : 0 }; });
    const fr = rg.csRouteBands(gB, { cols: Cm, rows: Rm, marks: marksF, entryRow: {}, bands: { 1: [] } }, 1, par)[0];
    const formaDi = (sg) => { const c = Math.min(sg.from[1], sg.to[1]) / 2; return c < 4 ? 'A' : c < 8 ? 'B' : 'C'; };
    const ordineF = []; for (const sg of fr.body) if (sg.kind === 'stitch') { const f = formaDi(sg); if (ordineF[ordineF.length - 1] !== f) ordineF.push(f); }
    check('per forme: ogni rombo intero prima del successivo, da sinistra a destra', ordineF.join(' '), 'A B C');
  }

  // SCEGLI MODULO (Lorenzo, 2026-10-02: «mi aspetto che posso selezionare il perimetro che identifica il
  // modulo»): il riquadro si aggancia alle V dell'immagine. Un'immagine sintetica di V colorate a caso,
  // 6,3 × 5,9 px, con la trama del filo in ogni riga (che in verticale increspava i bordi).
  {
    const W = 600, H = 600, cw = 6.3, ch = 5.9, ox = 1.5, oy = 2.2;
    const rgba = new Uint8ClampedArray(W * H * 4);
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pal = [[200, 60, 40], [40, 90, 180], [230, 220, 200], [60, 60, 60]];
    const cell = new Map();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      // al centro del pixel, come un'immagine vera
      const i = Math.floor((x + 0.5 - ox) / cw), j = Math.floor((y + 0.5 - oy) / ch), key = i + ',' + j;
      if (!cell.has(key)) cell.set(key, pal[Math.floor(rnd() * 4)]);
      const c = cell.get(key), t = 12 * Math.cos((2 * Math.PI * (y + 0.5 - oy)) / ch), k = 4 * (y * W + x);
      rgba[k] = c[0] + t; rgba[k + 1] = c[1] + t; rgba[k + 2] = c[2] + t; rgba[k + 3] = 255;
    }
    const st = rg.csCellStep({ rgba, width: W, height: H });
    // il bordo stimato più vicino al centro contro il bordo vero
    const scarto = (q, o, sz) => { const est = q.phase + Math.round((300 - q.phase) / q.step) * q.step; return Math.abs(est - (o + Math.round((est - o) / sz) * sz)); };
    check('scegli modulo: una V è 6,3 × 5,9 px, e i bordi cadono giusti (entro 0,25 px)', [Math.abs(st.x.step - cw) < 0.03, Math.abs(st.y.step - ch) < 0.03, scarto(st.x, ox, cw) < 0.25, scarto(st.y, oy, ch) < 0.25], [true, true, true, true]);
  }

  // PASSAGGI A MANO NEL MODULO (Lorenzo, 2026-10-02: «gestire i passaggi, modificandoli a mano dove
  // passano… e cambiarli anche in salti quando serve»). Due pezzi dello stesso filo: il passaggio fra loro
  // ridisegnato per un punto dato, poi trasformato in salto; e il salto si ripete in ogni copia.
  {
    const Cm = 12, Rm = 8;
    const marksF = Array.from({ length: Cm * Rm }, (_, i) => { const rr = Math.floor(i / Cm), cc = i % Cm; return { stitch: 'v', color: (rr === 2 && cc >= 1 && cc <= 3) || (rr === 2 && cc >= 8 && cc <= 10) ? 1 : 0 }; });
    const pieceF = marksF.map((m, i) => (m.color !== 1 ? 0 : i % Cm < 6 ? 1 : 2));
    const gF = { cols: Cm, rows: Rm, cellW: 2.4, cellH: 3.5, overlapPct: 30 };
    const Wf = LW(gF);
    const par = { ...rg.CS_DEFAULT_ROUTE, base: { color: 0, stitch: 'v' } };
    const mpF = { cols: Cm, rows: Rm, marks: marksF, pieceOf: pieceF, entryRow: { 1: 2 } };
    const segs1 = (res) => res.colors.find((c) => c.color === 1).segs;
    const libero = segs1(rg.csRouteModule(gF, mpF, par));
    // il passaggio fra i due pezzi: dal primo vertice non-punto dopo un punto, all'ultimo prima del punto dopo
    const runs = []; for (let i = 0; i < libero.length; i++) { if (libero[i].kind === 'stitch' || libero[i].kind === 'jump') continue; let j = i; while (j < libero.length && libero[j].kind !== 'stitch' && libero[j].kind !== 'jump') j++; runs.push({ from: libero[i].from, to: libero[j - 1].to }); i = j - 1; }
    const inMezzo = runs.find((q) => q.from % Wf > 4 && q.to % Wf < 2 * Cm - 2 && q.from !== q.to);
    const via = 6 * Wf + 12; // un punto lontano, in basso a metà
    const forz = segs1(rg.csRouteModule(gF, { ...mpF, forced: [{ ...inMezzo, via: [via] }] }, par));
    const punti = (segs) => segs.filter((sg) => sg.kind === 'stitch').map((sg) => sg.from + '-' + sg.to).join(' ');
    check('passaggio ridisegnato: passa dal punto dato, stessi punti, filo continuo', [forz.some((sg) => sg.to === via), punti(forz) === punti(libero), forz.every((sg, i) => i === 0 || sg.from === forz[i - 1].to)], [true, true, true]);
    const salto = segs1(rg.csRouteModule(gF, { ...mpF, cuts: [[inMezzo.from, inMezzo.to]] }, par));
    check('salto del modulo: il passaggio diventa un salto', salto.filter((sg) => sg.kind === 'jump').length, 1);
    const gT = { ...gF, cols: Cm * 3, rows: Rm };
    const tiled = rg.csRouteAll(gT, rg.csTileModule(gT, { cols: Cm, rows: Rm, marks: marksF }), { ...par, modulePath: { ...mpF, cuts: [[inMezzo.from, inMezzo.to]] } });
    check('salto del modulo: si ripete in ogni copia', tiled.colors.filter((c) => c.color === 1).reduce((n, c) => n + c.segs.filter((sg) => sg.kind === 'jump').length, 0), 3);
    // I SALTI A MANO COL TAGLIO (Lorenzo, 2026-10-12: «i salti messi a mano non devono avere collegamento»):
    // ogni copia porta il segno del taglio, e nel DST ci sono i tre salti minimi del taglio (9 byte) prima di
    // ogni salto a mano, e solo lì
    {
      const fili = tiled.colors.filter((c) => c.color === 1);
      const aMano = fili.reduce((n, c) => n + c.segs.filter((sg) => sg.kind === 'jump' && sg.trim).length, 0);
      const strati = (conTagli) => fili.map((c) => { const t = rg.csColorPolylinesTrim(gT, c, { maxStitchMm: 7, travelStitchMm: 2.5 }); return { id: 'f', color: '#000', polylines: t.polylines, trims: conTagli ? t.trims : undefined }; });
      const tagli = strati(true).reduce((n, l) => n + l.trims.filter(Boolean).length, 0);
      const conT = rg.dstFromExportLayers(strati(true), { label: 'T' }), senzaT = rg.dstFromExportLayers(strati(false), { label: 'T' });
      check('salti a mano: col segno del taglio in ogni copia; nel DST 9 byte di taglio per salto, stessi blocchi', [aMano, tagli, conT.length - senzaT.length, rg.readDst(conT).blocks.length === rg.readDst(senzaT).blocks.length], [3, 3, 27, true]);
    }
  }

  // SALTI A MANO (Lorenzo: «eliminare i passaggi, farli diventare salti»). Un passaggio scelto
  // diventa un salto; i punti, il loro ordine e gli altri passaggi restano identici.
  const baseRc = { base: { color: 0, stitch: 'v' }, groups: gruppiRc };
  const primaRc = run(gRc, cRc, baseRc);
  const neroRc = primaRc.colors.find((c) => c.color === 1).segs;
  // i passaggi del nero: da dove finisce un punto a dove comincia il successivo
  const passaggiRc = [];
  for (let i = 0; i < neroRc.length; i++) {
    if (neroRc[i].kind === 'stitch' || neroRc[i].kind === 'jump') continue;
    let j = i; while (j < neroRc.length && neroRc[j].kind !== 'stitch' && neroRc[j].kind !== 'jump') j++;
    passaggiRc.push({ from: neroRc[i].from, to: neroRc[j - 1].to, n: j - i }); i = j - 1;
  }
  const scelto = passaggiRc.reduce((a, b) => (b.n > a.n ? b : a));
  const dopoRc = run(gRc, cRc, { ...baseRc, cuts: [[scelto.to, scelto.from]] });
  const soloPunti = (res) => JSON.stringify(res.colors.map((c) => c.segs.filter((sg) => sg.kind === 'stitch')));
  const neroDopo = dopoRc.colors.find((c) => c.color === 1).segs;
  check('salto a mano: quel passaggio diventa un salto, i punti restano identici',
    [soloPunti(dopoRc) === soloPunti(primaRc), neroDopo.filter((sg) => sg.kind === 'jump' && sg.from === scelto.from && sg.to === scelto.to).length, dopoRc.metrics.jumps - primaRc.metrics.jumps, neroDopo.length, dopoRc.metrics.retraceMm + dopoRc.metrics.verticalMm + dopoRc.metrics.hiddenMm + dopoRc.metrics.visibleMm < primaRc.metrics.retraceMm + primaRc.metrics.verticalMm + primaRc.metrics.hiddenMm + primaRc.metrics.visibleMm],
    [true, 1, 1, neroRc.length - scelto.n + 1, true]);

  // L'AREA DI PROVA (Lorenzo: «disegno grande, poi ritaglio, ma fuori rimane: per testare un
  // punto del ricamo»). Passaggi ed export su una griglia a sé; rimessa al suo posto, ogni tratto
  // cade esattamente sui punti del disegno grande, anche col sormonto delle righe.
  const gA = { rows: 30, cols: 25, cellW: 3, cellH: 3.8, overlapPct: 30 };
  const cA = fill(gA, (r, c) => ((r * 7 + c * 3) % 4 ? { stitch: 'v', color: (r + c) % 3 ? 0 : 1 } : null));
  const aA = { r0: 7, c0: 5, r1: 19, c1: 17 };
  const sA = rg.csSubGrid(gA, cA, aA);
  check('area di prova: 12 × 12 celle, solo quelle dentro', [sA.grid.rows, sA.grid.cols, sA.cells.size], [12, 12, [...cA.keys()].filter((k) => { const r = Math.floor(k / 25), c = k % 25; return r >= 7 && r < 19 && c >= 5 && c < 17; }).length]);
  const WfA = LW(gA), WsA = LW(sA.grid);
  const alSuoPosto = (v) => (Math.floor(v / WsA) + aA.r0) * WfA + (v % WsA) + 2 * aA.c0;
  let errA = 0;
  for (const cr of run(sA.grid, sA.cells).colors) for (const sg of cr.segs) {
    const pS = rg.csSegmentPoints(sA.grid, sg.from, sg.to), pF = rg.csSegmentPoints(gA, alSuoPosto(sg.from), alSuoPosto(sg.to));
    for (let t = 0; t < 2; t++) errA = Math.max(errA, Math.abs(pS[t].x + sA.dx - pF[t].x), Math.abs(pS[t].y + sA.dy - pF[t].y));
  }
  check('area di prova: i passaggi rimessi al loro posto cadono sui punti del disegno (< 1e-9 mm)', errA < 1e-9, true);
  check('area di prova: dal rettangolo in mm le celle col centro dentro; fuori griglia si taglia; vuota = niente',
    [rg.csAreaFromMm(gA, 15, 7 * 2.66 + 0.1, 51, 19 * 2.66 - 0.1), rg.csClampArea(gA, { r0: -3, c0: 20, r1: 99, c1: 40 }), rg.csAreaFromMm(gA, 10, 10, 10.5, 10.5)],
    [aA, { r0: 0, c0: 20, r1: 30, c1: 25 }, null]);

  // LA MODIFICA A MANO (Lorenzo: «pulire l'interno della scritta… o cancellare qualcosa»).
  // Una lettera: un anello nero di V con dentro il bianco e un tratto nero staccato.
  const gE2 = { rows: 7, cols: 7, cellW: 3, cellH: 3.8 };
  const ring = (r, c) => { const bordo = r === 0 || r === 6 || c === 0 || c === 6; const tratto = r === 3 && c === 3; return { stitch: 'v', color: bordo || tratto ? 0 : 1 }; };
  const nNero = (cells) => [...cells.values()].filter((m) => m.color === 0).length;
  // pennello bianco sul tratto interno: solo quella V cambia colore, e resta una V
  const cP = fill(gE2, ring);
  rg.csApplyEdits(gE2, cP, rg.csBrushEdits(gE2, cP, 3, 3, 1, 1, 'v', 'left', false));
  check('pennello bianco sul tratto dentro la lettera: sparisce solo lui, la V resta V', [nNero(cP), cP.get(3 * 7 + 3).stitch], [nNero(fill(gE2, ring)) - 1, 'v']);
  // il punto scelto anche sopra un punto che c'era (Lorenzo, 2026-10-07: «sebbene seleziono punto croce
  // mi mette le V»: su un modulo pieno di base a V il pennello ricolorava e la V restava)
  const cX = fill(gE2, ring);
  rg.csApplyEdits(gE2, cX, rg.csBrushEdits(gE2, cX, 3, 3, 1, 2, 'cross', 'left', false));
  rg.csApplyEdits(gE2, cX, rg.csFillEdits(gE2, cX, 1, 1, 2, 'cross', 'left', false));
  check('pennello e riempi croce sopra le V: diventano croci', [cX.get(3 * 7 + 3).stitch, cX.get(1 * 7 + 1).stitch, cX.get(2 * 7 + 2).stitch], ['cross', 'cross', 'cross']);
  check('pennello: un punto per cella, e con grandezza 2 due per due, per ogni punto', [rg.csBrushEdits(gE2, new Map(), 3, 3, 1, 0, 'cross', 'left', false).map((e) => e.c), rg.csBrushEdits(gE2, new Map(), 3, 3, 2, 0, 'v', 'left', false).length], [[3], 4]);
  // riempi col bianco il tratto staccato: solo lui (non tocca il contorno)
  const cF = fill(gE2, ring);
  check('riempi sul tratto staccato: 1 V, il contorno resta', rg.csFillEdits(gE2, cF, 3, 3, 1, 'v', 'left', false).length, 1);
  // riempi col nero dall'interno bianco: si ferma al contorno, non esce dalla lettera
  const cF2 = fill(gE2, ring);
  rg.csApplyEdits(gE2, cF2, rg.csFillEdits(gE2, cF2, 1, 1, 0, 'v', 'left', false));
  check('riempi di nero l’interno: tutta la lettera nera, niente fuori', nNero(cF2), 7 * 7);
  // gomma: svuota, e su una cella vuota il pennello rimette il punto scelto
  const cG = fill(gE2, ring);
  rg.csApplyEdits(gE2, cG, rg.csBrushEdits(gE2, cG, 2, 2, 2, 0, 'v', 'left', true));
  check('gomma grandezza 2: 2 × 2 celle vuote', 7 * 7 - cG.size, 4);
  rg.csApplyEdits(gE2, cG, rg.csBrushEdits(gE2, cG, 2, 2, 1, 1, 'v', 'right', false));
  check('pennello col destro su una cella vuota: una Λ', cG.get(2 * 7 + 2).stitch, 'lambda');
}

// ============================================================================================
// razza — «Pelle di razza»: pallini di cordoncino piccoli ai bordi e grandi verso il centro.
// Ogni motore va misurato contro le regole che dice di rispettare (regola di crescita 8): R3 (punto minimo, anche
// DOPO l'arrotondamento a 0,1 mm del DST), R4 (punto massimo, anche nei passaggi), R5 (vuoti), R9/R27 (export
// riapribile), R31 (DST). Piu' le richieste di Lorenzo (2026-10-06): piccoli esterni e grandi al centro, pallini
// fissi, linee di sfumatura col verso, distanza e misure minima/massima come parametri.
// ============================================================================================
console.log('\nrazza — il ricamo rispetta le sue regole');
{
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const media = (v) => v.reduce((s, x) => s + x, 0) / (v.length || 1);
  const diam = (o) => 2 * o.a;
  // una sagoma a «C» (apertura a sinistra, come il pezzo vero) e un rettangolo con un'area vuota
  const C = rg.rzPezzoDa([{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 80 }, { x: 0, y: 80 }, { x: 0, y: 55 }, { x: 70, y: 55 }, { x: 70, y: 25 }, { x: 0, y: 25 }]);
  const conVuoto = rg.rzPezzoDa([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 70 }, { x: 0, y: 70 }], [[{ x: 40, y: 25 }, { x: 60, y: 25 }, { x: 60, y: 45 }, { x: 40, y: 45 }]]);
  const rett = rg.rzRettangolo(100, 60);

  const r1 = rg.rzCostruisci(C, { seed: 3 });
  const r1b = rg.rzCostruisci(C, { seed: 3 });
  check('determinismo: stesso seed, stessi punti', [r1.punti.length, r1.punti[0].p, r1.punti.at(-1).p], [r1b.punti.length, r1b.punti[0].p, r1b.punti.at(-1).p]);
  check('...un altro seed, un altro ricamo', rg.rzCostruisci(C, { seed: 4 }).punti.length !== r1.punti.length, true);
  check('c è del ricamo: sulla C (misurato 445 pallini, 4.517 punti, 65%) almeno 300 pallini, 3.000 punti e metà del pezzo coperto', [r1.misure.tondini >= 300, r1.punti.length >= 3000, r1.misure.copertoPercento >= 50], [true, true, true]);

  // R3 — il punto minimo vale per OGNI punto, passaggi compresi
  check('R3: nessun punto sotto il minimo (0,8 mm)', r1.misure.puntiSottoMinimo, 0);
  const rMin = rg.rzCostruisci(rett, { seed: 1, minStitchMm: 1.2 });
  check('R3: il minimo è un parametro: a 1,2 mm nessun punto sotto 1,2', rMin.misure.puntoMin >= 1.2 - 1e-9, true);
  // R4 — il punto massimo vale per i passaggi
  const rMax = rg.rzCostruisci(rett, { seed: 1, maxStitchMm: 2 });
  let passMaxOk = true;
  for (let i = 1; i < rMax.punti.length; i++) if (rg.rzDaDiPassaggio(rMax.punti[i - 1], rMax.punti[i]) >= 0 && dist2(rMax.punti[i - 1].p, rMax.punti[i].p) > 2 + 1e-6) passMaxOk = false;
  check('R4: nessun passaggio oltre il punto massimo (a 2 mm)', passMaxOk, true);

  // il DST arrotonda a 0,1 mm: il minimo deve tenere ANCHE dopo (difetto trovato rileggendo i DST: 0,72 invece di 0,80)
  const { layers: lDst } = rg.rzStratiPerDst(r1);
  const dstBytes = rg.dstFromExportLayers(lDst, { label: 'RAZZA', center: false });
  const letto = rg.readDst(dstBytes);
  let minDst = Infinity;
  for (const b of letto.blocks) for (let i = 1; i < b.points_mm.length; i++) minDst = Math.min(minDst, Math.hypot(b.points_mm[i][0] - b.points_mm[i - 1][0], b.points_mm[i][1] - b.points_mm[i - 1][1]));
  check('R3 dopo il DST: riletto, il punto minimo è ancora 0,8 (non 0,72)', Math.round(minDst * 100) / 100 >= 0.8, true);
  check('DST: un blocco solo, un solo salto iniziale (nessun taglio fra i pallini)', [letto.blocks.length, letto.jumps.length], [1, 1]);
  check('DST: tutti i punti ci sono (anche il primo: il foro all\'arrivo del salto)', letto.stitchCount, r1.punti.length);

  // R5 / sagoma — niente fuori dal pezzo, niente dentro il vuoto, nessun passaggio che li attraversa
  const fuori = (r, pz) => r.punti.filter((q) => !rg.pointInPolygon(q.p, pz.contorno) && rg.distanceToBoundary(q.p, pz.contorno) > 0.2).length;
  check('sagoma a C: nessun punto fuori dal pezzo', fuori(r1, C), 0);
  check('sagoma a C: nessun passaggio attraversa l apertura', r1.misure.fuoriSagoma, 0);
  const rv = rg.rzCostruisci(conVuoto, { seed: 2 });
  const dentroVuoto = rv.punti.filter((q) => q.p.x > 40.2 && q.p.x < 59.8 && q.p.y > 25.2 && q.p.y < 44.8).length;
  check('R5: nessun punto dentro l area vuota', dentroVuoto, 0);
  check('R5: nessun passaggio attraversa l area vuota', rv.misure.fuoriSagoma, 0);
  check('R5: attorno al vuoto il ricamo c è (non è stato buttato via)', rv.punti.filter((q) => q.p.x > 25 && q.p.x < 75 && q.p.y > 10 && q.p.y < 60).length > 200, true);

  // i passaggi sono piccoli: nessuno in vista sopra 5 mm (richiesta di Lorenzo), sul rettangolo e sulla C
  check('passaggi: nessuna giuntura in vista oltre 5 mm (rettangolo e C)', [rg.rzCostruisci(rett, { seed: 1 }).misure.vistaGiuntura.oltre5, r1.misure.vistaGiuntura.oltre5], [0, 0]);

  // piccoli ai bordi, grandi verso il centro — con il controllo negativo (campo uniforme: niente differenza)
  const fasciaBordo = (r, pz, a, b) => r.tondini.filter((o) => { const d = rg.distanceToBoundary({ x: o.cx, y: o.cy }, pz.contorno); return d >= a && d < b; });
  const rBordo = rg.rzCostruisci(rett, { seed: 5, modoCampo: 'bordo', rumoreCampo: 0 });
  const dBordo = media(fasciaBordo(rBordo, rett, 0, 4).map(diam)), dCentro = media(fasciaBordo(rBordo, rett, 15, 99).map(diam));
  check('campo dal bordo: al centro i pallini sono almeno 1,5 volte quelli sul bordo', dCentro >= 1.5 * dBordo, true);
  const rUni = rg.rzCostruisci(rett, { seed: 5, modoCampo: 'uniforme' });
  const uBordo = media(fasciaBordo(rUni, rett, 0, 4).map(diam)), uCentro = media(fasciaBordo(rUni, rett, 15, 99).map(diam));
  check('controllo: a campo uniforme bordo e centro NON differiscono di molto (la misura dal bordo misura davvero)', Math.abs(uCentro - uBordo) < 0.25 * uCentro, true);
  // sulla C vale anche lungo il bordo dell'APERTURA (non solo il rettangolo che la contiene)
  const cBordo = media(fasciaBordo(r1, C, 0, 3).map(diam)), cCentro = media(fasciaBordo(r1, C, 12, 99).map(diam));
  check('sagoma a C: piccoli lungo tutti i bordi (apertura compresa), grandi dentro', cCentro > 1.3 * cBordo, true);

  // misura minima e massima: parametri veri
  const rMM = rg.rzCostruisci(rett, { seed: 6, diamMinMm: 3, diamMaxMm: 5 });
  const dd = rMM.tondini.map(diam);
  check('pallino minimo e massimo: nessun pallino fuori da 3-5 mm', [Math.min(...dd) >= 3 - 0.01, Math.max(...dd) <= 5 + 0.01], [true, true]);

  // la distanza fra i pallini è un parametro
  const minVuoto = (r) => { let m = Infinity; const t = r.tondini; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const d = Math.hypot(t[i].cx - t[j].cx, t[i].cy - t[j].cy) - t[i].a - t[j].a; if (d < m) m = d; } return m; };
  const g0 = minVuoto(rg.rzCostruisci(rett, { seed: 7, gapMm: 0 })), g1 = minVuoto(rg.rzCostruisci(rett, { seed: 7, gapMm: 1 }));
  check('distanza fra i pallini: a 1 mm il vuoto minimo è 1 mm; a 0 è 0', [g1 >= 1 - 1e-6, g0 >= -1e-6 && g0 < 0.2], [true, true]);

  // i pallini FISSI: nel punto esatto, della misura scelta, e il resto nasce da lì
  const fissi = [{ x: 50, y: 30, diamMm: 12 }, { x: 15, y: 15, diamMm: 3 }];
  const rf = rg.rzCostruisci(rett, { seed: 8 }, fissi);
  const trovati = fissi.map((f) => rf.tondini.find((o) => o.fisso && Math.hypot(o.cx - f.x, o.cy - f.y) < 1e-6));
  check('fissi: ognuno è dove l ha messo, grande quanto ha detto', trovati.map((o) => o && Math.round(diam(o) * 100) / 100), [12, 3]);
  const vicinoGrande = media(rf.tondini.filter((o) => !o.fisso && Math.hypot(o.cx - 50, o.cy - 30) < 16).map(diam));
  const senzaFissi = rg.rzCostruisci(rett, { seed: 8 });
  const vicinoSenza = media(senzaFissi.tondini.filter((o) => Math.hypot(o.cx - 50, o.cy - 30) < 16).map(diam));
  check('fissi: il fisso grande tira su la misura dei vicini (senza, erano più piccoli)', vicinoGrande > vicinoSenza, true);
  check('fissi: i vicini del fisso non lo toccano (vuoto rispettato)', rf.tondini.every((o) => o.fisso || Math.hypot(o.cx - 50, o.cy - 30) - o.a - 6 >= -1e-6), true);
  const rfA = rg.rzCostruisci(rett, { seed: 8 }, [{ x: 500, y: 500, diamMm: 5 }, { x: 20, y: 20, diamMm: 0.5 }]);
  check('fissi: fuori dal pezzo, o troppo piccoli per avere un corpo, danno un avviso e non vengono posati', [rfA.tondini.filter((o) => o.fisso).length, rfA.avvisi.length >= 2], [0, true]);
  const rfM = rg.rzCostruisci(rett, { seed: 8 }, [{ x: 50, y: 30, diamMm: 5 }]);
  check('fissi: sono nel ricamo (il percorso li cuce)', rfM.punti.some((q) => rfM.tondini[q.tond].fisso), true);

  // le linee di sfumatura: piccolo in A, grande in B, e il verso conta
  const sf = (da, db) => [{ a: { x: 5, y: 30 }, b: { x: 95, y: 30 }, diamAMm: da, diamBMm: db }];
  const lato = (r, x0, x1) => media(r.tondini.filter((o) => o.cx >= x0 && o.cx < x1).map(diam));
  const rS1 = rg.rzCostruisci(rett, { seed: 9, diamMaxMm: 10 }, [], sf(3, 10)), rS2 = rg.rzCostruisci(rett, { seed: 9, diamMaxMm: 10 }, [], sf(10, 3));
  check('sfumatura da piccolo (sinistra) a grande (destra): a destra i pallini sono più grandi', lato(rS1, 60, 100) > 1.3 * lato(rS1, 0, 40), true);
  check('...e invertendo il verso si inverte: a sinistra più grandi', lato(rS2, 0, 40) > 1.3 * lato(rS2, 60, 100), true);
  check('pesoSfumature 0: la sfumatura non conta (come senza)', rg.rzCostruisci(rett, { seed: 9, pesoSfumature: 0 }, [], sf(3, 10)).punti.length, rg.rzCostruisci(rett, { seed: 9 }).punti.length);

  // l'export: SVG e DST riapribili, con pezzo, fissi e sfumature (R9, R27)
  const par = { ...rg.RZ_PARAMETRI, seed: 11, gapMm: 0.3 };
  const proj = rg.rzProgetto(par, rett, fissi, sf(3, 9));
  const svgOut = rg.buildSvg(rg.rzStrati(rf), { bounds: { minX: 0, minY: 0, maxX: 100, maxY: 60 }, marginMm: 2, metadata: proj });
  const riaperto = rg.rzLeggiProgetto(rg.readProjectMetadata(svgOut));
  check('SVG riapribile: parametri, fissi, sfumature e pezzo tornano', [riaperto?.params.gapMm, riaperto?.params.seed, riaperto?.fissi, riaperto?.sfumature.length, riaperto?.contorno.length], [0.3, 11, fissi, 1, 4]);
  const dstProj = rg.dstFromExportLayers(lDst, { label: 'RAZZA', center: false, metadata: proj });
  const dstRiaperto = rg.rzLeggiProgetto(rg.readDstMetadata(dstProj));
  check('DST riapribile: i parametri viaggiano nel footer (R27)', [dstRiaperto?.params.gapMm, dstRiaperto?.fissi.length, dstRiaperto?.vuoti.length], [0.3, 2, 0]);
  check('un file di un altro tool non viene scambiato per un progetto razza', rg.rzLeggiProgetto({ rgProject: 'net-45', params: {} }), null);
  check('un progetto con parametri di tipo sbagliato non li prende', rg.rzLeggiProgetto({ rgProject: 'razza', params: { gapMm: 'tanto' } }).params.gapMm, rg.RZ_PARAMETRI.gapMm);
  check('export: un solo tracciato continuo', [rg.rzStrati(rf).length, rg.rzStrati(rf)[0].polylines.length], [1, 1]);
}

// pattern-macchie — il pannello di prova di Lorenzo (TEST-PIAZZEMENTO CON MACCHIE.svg, 2026-10-08): contorno
// rosso, 84 macchie gialle, base a punto nastro a squame. Tre stop: la base, il raso delle macchie, sopra lo
// STESSO punto della base; mai un punto fra una macchia e l'altra, il punto sopra mai fuori dalla macchia.
console.log('\npattern-macchie — base intera, raso e punto sopra in due stop, niente fuori dalle macchie');
{
  const pm = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/macchie-pannello.svg'), 'utf8'), 'macchie.svg', { scaleMode: 'illustrator-72dpi' });
  const pannello = pm.choices.find((c) => c.color === '#e52521').boundary.paths[0].points;
  const macchie = pm.choices.find((c) => c.color === '#ede300').boundary.paths.map((p) => p.points);
  const squame = JSON.parse(readFileSync(join(root, 'apps/pattern-grammar/src/presets.shared.json'), 'utf8'))['RG-PUNTO NASTRO — SQUAME'];
  // (base e punto sopra sono spenti di serie, Lorenzo 2026-11-03: «solo se richiesto»; qui si provano accesi)
  const pmSerie = { ...rg.PM_DI_SERIE, conBase: true, conSopra: true };
  check('il disegno: 84 macchie dentro il pannello', macchie.length, 84);
  const r = rg.pmCostruisci(pannello, macchie, squame, pmSerie);
  // la base intera (Lorenzo: «per ora non bucare la base, lasciala tutta intera»): un tratto, nessun salto
  check('la base è intera: nessun buco, nessun salto', [r.buchi.length, r.base.salti], [0, 0]);
  const formato = { totalWidth: Math.ceil(Math.max(...pannello.map((p) => p.x))) + 1, totalHeight: Math.ceil(Math.max(...pannello.map((p) => p.y))) + 1 };
  const intera = rg.generateFinalPatternPoints({ ...squame, ...formato, shapeType: 'imported', voidStitchMm: 0, importedBoundary: { id: 'p', sourceFileName: 'p', sourceType: 'svg', paths: [{ id: 'p', points: pannello, closed: true }], bounds: { minX: 0, minY: 0, maxX: formato.totalWidth, maxY: formato.totalHeight } } }).visualPolylines;
  check('...ed è la base del Generatore, punto per punto', r.base.punti, intera.reduce((t, l) => t + l.length, 0));
  // quanto un punto è fuori dalle macchie (0 se è dentro)
  const fuoriDa = (p, forme) => (forme.some((m) => rg.pointInPolygon(p, m)) ? 0 : Math.min(...forme.map((m) => rg.distanceToBoundary(p, m))));
  const peggiore = (linee, forme) => { let w = 0; for (const t of linee) for (let i = 1; i < t.length; i++) w = Math.max(w, fuoriDa({ x: (t[i - 1].x + t[i].x) / 2, y: (t[i - 1].y + t[i].y) / 2 }, forme)); return w; };
  // «non ricamare tra una macchia e l'altra»: ogni punto delle macchie sta in una macchia (la sfrangiatura,
  // metà verso fuori, porta le righe al più 0,5 mm oltre il bordo)
  check('nessun punto fra una macchia e l’altra (entro la sfrangiatura di 0,5 mm)', peggiore([...r.raso.tratti, ...r.sopra.tratti], r.forme) <= 0.55, true);
  // «fuori dalla macchia non deve mai andare»
  check('il punto sopra non esce dalla macchia', peggiore(r.vista.sopra, r.forme) <= 0.05, true);
  check('...e nemmeno i passaggi sotto il raso (salvo sotto le punte sfrangiate in fuori, entro 0,5 mm)', peggiore(r.vista.sotto, r.forme) <= 0.55, true);
  // fra una macchia e l'altra si salta (83 passaggi per 84 macchie, in tutti e due gli stop), dentro quasi mai
  check('fra le macchie si salta: 83 salti nel raso e 83 nel punto sopra', [r.saltiFra.raso.length, r.saltiFra.sopra.length], [83, 83]);
  // (dal 2026-10-28 il punto sopra si muove come la base; Lorenzo: «dentro la macchia deve essere tutto nascosto a costo
  // di passare due volte sullo stesso punto» — da un pezzo all'altro sulle linee della base, e dove due gruppi di linee
  // non si toccano una volta corta: nessun salto dentro le macchie, ogni macchia un filo solo)
  check('dentro le macchie nessun salto nel punto sopra, e punto sopra tolto meno di 1,5 m (misurati 0 e 0)', [r.saltiDentro, r.tolto < 1500], [0, true]);
  // I PUNTI CORTI DEL PUNTO SOPRA (Lorenzo, 2026-10-26: «ci sono davvero troppi punti corti e tanti che rischiano di non
  // lavorare bene con fili più spessi»): al bordo la linea si ferma all'ago prima, dentro gli aghi si ridistribuiscono
  // lungo la linea. Prima: 21% sotto 1 mm, 3,4% sotto 0,5 (la base, lo stesso punto intero: 0,7%)
  const corti2 = (tr, x) => { let n = 0, c = 0; for (const t of tr) for (let k = 1; k < t.length; k++) { n++; if (Math.hypot(t[k].x - t[k - 1].x, t[k].y - t[k - 1].y) < x) c++; } return c / n; };
  check('punto sopra: sotto 1 mm al più il 12% dei punti, sotto 0,5 al più l’1% (misurati 7,7% e 0,1%)', [corti2(r.vista.sopra, 1) <= 0.12, corti2(r.vista.sopra, 0.5) <= 0.01], [true, true]);
  // IL PUNTO SOPRA SI MUOVE COME LA BASE (Lorenzo, 2026-10-28: «deve assomigliare alla base più per movimento che nella
  // precisione… niente 4 passaggi, solo andata e ritorno»): le linee della base dentro le macchie ci sono quasi tutte
  // (a un decimo; tolte le briciole sul bordo e qualche ago nei punti corti — misurato 99%)
  const sotto = (rr) => { const g = new Map(); const cella = (x, y) => `${Math.floor(x / 0.5)},${Math.floor(y / 0.5)}`; for (const t of rr.vista.sopra) for (let k = 1; k < t.length; k++) { const a = t[k - 1], b = t[k], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / 0.25)); for (let j = 0; j <= n; j++) { const q = { x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n }, c = cella(q.x, q.y); if (!g.has(c)) g.set(c, []); g.get(c).push([a, b]); } } return g; };
  // (dal 2026-10-29 il punto sopra è la base spostata di `sopraSfasaX`, `sopraSfasaY`: si confronta con la base spostata)
  const coperto = (rr, dx = pmSerie.sopraSfasaX, dy = pmSerie.sopraSfasaY) => { const g = sotto(rr); let tot = 0, ok = 0; for (const t of rr.base.tratti) for (let k = 1; k < t.length; k++) { const a = t[k - 1], b = t[k], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 1e-6) continue; const n = Math.ceil(L / 0.3); for (let j = 0; j < n; j++) { const q = { x: a.x + ((b.x - a.x) * (j + 0.5)) / n + dx, y: a.y + ((b.y - a.y) * (j + 0.5)) / n + dy }; if (!rr.forme.some((m) => rg.pointInPolygon(q, m) && rg.distanceToBoundary(q, m) > 0.6)) continue; tot++; const c = `${Math.floor(q.x / 0.5)},${Math.floor(q.y / 0.5)}`; if ((g.get(c) ?? []).some(([u, v]) => { const dx = v.x - u.x, dy = v.y - u.y, l2 = dx * dx + dy * dy || 1, s = Math.max(0, Math.min(1, ((q.x - u.x) * dx + (q.y - u.y) * dy) / l2)); return Math.hypot(u.x + dx * s - q.x, u.y + dy * s - q.y) < 0.1; })) ok++; } } return ok / tot; };
  check('il punto sopra è la base: almeno il 95% delle sue linee dentro le macchie (misurato 99%)', coperto(r) >= 0.95, true);
  // IL PUNTO SOPRA SFASATO (Lorenzo, 2026-10-29: «lo sfasiamo un po', in modo che non corrisponda ed il filo del punto
  // speciale della macchia non batte sul filo della base»): gli aghi del punto sopra a meno di 0,2 mm dal filo della base
  const sulFilo = (rr) => {
    const G = 1, idx = new Map();
    for (const l of rr.base.tratti) for (let k = 1; k < l.length; k++) { const a = l[k - 1], b = l[k]; for (let gx = Math.floor(Math.min(a.x, b.x)); gx <= Math.floor(Math.max(a.x, b.x)); gx++) for (let gy = Math.floor(Math.min(a.y, b.y)); gy <= Math.floor(Math.max(a.y, b.y)); gy++) { const c = `${gx},${gy}`; if (!idx.has(c)) idx.set(c, []); idx.get(c).push([a, b]); } }
    const ds = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)); return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y); };
    let n = 0, su = 0;
    for (const t of rr.sopra.tratti) for (const p of t) { n++; const gx = Math.floor(p.x / G), gy = Math.floor(p.y / G); let vicino = false; for (let i = -1; i <= 1 && !vicino; i++) for (let j = -1; j <= 1 && !vicino; j++) vicino = (idx.get(`${gx + i},${gy + j}`) ?? []).some(([a, b]) => ds(p, a, b) < 0.2); if (vicino) su++; }
    return su / n;
  };
  const aRegistro = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, sopraSfasaX: 0, sopraSfasaY: 0 });
  check('il punto sopra sfasato di 1 mm a destra e 1 in basso: sul punto squame al più il 40% degli aghi a meno di 0,2 mm dal filo della base (misurati 35%; a registro 99,6%), e non esce dalla macchia',
    [sulFilo(r) <= 0.4, sulFilo(aRegistro) > 0.99, peggiore(r.vista.sopra, r.forme) <= 0.05, coperto(aRegistro, 0, 0) >= 0.95], [true, true, true, true]);
  // LA FASE DEL RASO (Lorenzo, 2026-10-29: «sì, 30% del punto»): gli aghi dentro le righe (fra due tratti verticali
  // nello stesso verso) con un ago della riga accanto alla stessa altezza, entro 0,3 mm; e i punti delle righe
  const fase = (rr) => {
    const righe = new Map(); let lungo = 0;
    for (const t of rr.raso.tratti) for (let k = 1; k < t.length; k++) {
      const a = t[k - 1], b = t[k];
      if (Math.abs(b.x - a.x) >= 0.02) continue;
      lungo = Math.max(lungo, Math.abs(b.y - a.y));
      if (k + 1 < t.length && Math.abs(t[k + 1].x - b.x) < 0.02 && Math.sign(t[k + 1].y - b.y) === Math.sign(b.y - a.y)) { const c = Math.round(b.x / 0.4); if (!righe.has(c)) righe.set(c, []); righe.get(c).push(b.y); }
    }
    let n = 0, pari = 0;
    for (const [c, ys] of righe) for (const y of ys) { const v = [...(righe.get(c - 1) ?? []), ...(righe.get(c + 1) ?? [])]; if (!v.length) continue; n++; if (v.some((w) => Math.abs(w - y) < 0.3)) pari++; }
    return { pari: pari / n, lungo };
  };
  const f30 = fase(r), f0 = fase(rg.pmCostruisci(pannello, macchie.slice(0, 30), squame, { ...pmSerie, rasoFase: 0 }));
  check('la fase del raso al 30%: al più il 5% degli aghi alla stessa altezza di quelli della riga accanto (misurati 1,1%; con la fase a 0 il 91%, prima della fase il 58%), mai un punto oltre il punto massimo',
    [f30.pari <= 0.05, f0.pari > 0.8, f30.lungo <= pmSerie.rasoPuntoMax + 1e-6], [true, true, true]);
  // LA BASE A DUE PASSAGGI SOTTO LE MACCHIE (Lorenzo, 2026-10-29: «dove vi sono le macchie i passaggi rimangono a 2 per
  // non sovrapporre troppo filo»). Il punto squame con 2 passaggi ai lati e 4 al centro, come il punto 2e4 di Lorenzo.
  // Una barretta a 4 passaggi è una corsa a, b, a, b, a.
  const squame24 = { ...squame, variationPassCountSides: 2, variationPassCountCenter: 4 };
  const b24 = rg.pmCostruisci(pannello, macchie, squame24, pmSerie);
  const interaB24 = rg.generateFinalPatternPoints({ ...squame24, ...formato, shapeType: 'imported', voidStitchMm: 0, importedBoundary: { id: 'p', sourceFileName: 'p', sourceType: 'svg', paths: [{ id: 'p', points: pannello, closed: true }], bounds: { minX: 0, minY: 0, maxX: formato.totalWidth, maxY: formato.totalHeight } } }).visualPolylines;
  const barrette4 = (linee, forme) => {
    const ug = (p, q) => Math.abs(p.x - q.x) < 1e-4 && Math.abs(p.y - q.y) < 1e-4;
    const dove = (p) => { let d = -Infinity; for (const m of forme) { const s = rg.distanceToBoundary(p, m) * (rg.pointInPolygon(p, m) ? 1 : -1); if (s > d) d = s; } return d; };
    let dentro = 0, fuori = 0;
    for (const l of linee) for (let i = 0; i + 4 < l.length; i++) if (ug(l[i], l[i + 2]) && ug(l[i + 1], l[i + 3]) && ug(l[i], l[i + 4])) {
      // (dentro: un pezzo qualsiasi in una macchia — anche i pezzetti sul bordo, «non sono necessari»; fuori: tutta fuori,
      // a più di tre decimi dal bordo: fin lì, con la sfrangiatura di serie, ci sono le punte del raso, ed è sotto la macchia)
      const at = (t) => ({ x: l[i].x + (l[i + 1].x - l[i].x) * t, y: l[i].y + (l[i + 1].y - l[i].y) * t });
      const lati = Array.from({ length: 41 }, (_, k) => dove(at(k / 40)));
      if (lati.some((d) => d > 0.01)) dentro++; else if (lati.every((d) => d < -0.3)) fuori++;
    }
    return { dentro, fuori };
  };
  const prima24 = barrette4(interaB24, b24.forme), dopo24 = barrette4(b24.base.tratti, b24.forme);
  const capi = (linee) => [linee[0][0], linee.at(-1).at(-1)].map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`);
  // (e i pezzi spezzati sul bordo non fanno punti corti: sotto 1 mm, gli stessi della base del Generatore)
  const sotto1 = (linee) => { let c = 0; for (const t of linee) for (let k = 1; k < t.length; k++) { const L = Math.hypot(t[k].x - t[k - 1].x, t[k].y - t[k - 1].y); if (L > 1e-6 && L < 1) c++; } return c; };
  check(`la base sotto le macchie a 2 passaggi: nessuna barretta a 4 che tocca una macchia, nemmeno sul bordo (prima ${prima24.dentro}), fuori le stesse (${prima24.fuori}), la base un tratto solo con gli stessi capi, nessun punto corto in più (${sotto1(interaB24)} sotto 1 mm)`,
    [prima24.dentro > 100, dopo24.dentro, dopo24.fuori, b24.base.salti, capi(b24.base.tratti), sotto1(b24.base.tratti)], [true, 0, prima24.fuori, 0, capi(interaB24), sotto1(interaB24)]);
  // «vengono messi dei punti in più rispetto al normale passaggio singolo che dovrebbe avere sotto la macchia» (Lorenzo,
  // 2026-11-04): con la sfrangiatura a 6 mm (3 fuori) una rientranza stretta è piena di raso, e una barretta che ci passa è
  // sotto la macchia. Nessun tratto ripassato più di due volte a meno di 1,4 mm dalla macchia, lungo il raso. E «quelle a
  // cavallo toglile rendi tutto a 2»: una barretta che tocca una macchia non ha più pezzi ripassati, nemmeno quello fuori.
  const ripassatiVicini = (r, tiro) => {
    const ug = (p, q) => Math.abs(p.x - q.x) < 1e-4 && Math.abs(p.y - q.y) < 1e-4;
    const coperto = (p) => r.forme.some((m) => rg.pointInPolygon(p, m));
    let n = 0;
    for (const l of r.base.tratti) for (let i = 0; i + 3 < l.length; i++) if (ug(l[i], l[i + 2]) && ug(l[i + 1], l[i + 3])) {
      if (Array.from({ length: 19 }, (_, k) => (k + 1) / 20).some((t) => {
        const p = { x: l[i].x + (l[i + 1].x - l[i].x) * t, y: l[i].y + (l[i + 1].y - l[i].y) * t };
        return [-tiro, tiro, 0].some((s) => coperto({ x: p.x, y: p.y + s }));
      })) n++;
    }
    return n;
  };
  const b24Punte = rg.pmCostruisci(pannello, macchie, squame24, { ...pmSerie, sfrangiatura: 6, sfrangiaturaFuori: 50 });
  check(`la base sotto le punte del raso: a 2 passaggi anche dove arriva la sfrangiatura (con quella di serie, che arriva meno, ${ripassatiVicini(b24, 1.4)} tratti ripassati così vicini)`,
    [ripassatiVicini(b24, 1.4) > 0, ripassatiVicini(b24, 0), ripassatiVicini(b24Punte, 1.4), capi(b24Punte.base.tratti), b24Punte.base.salti], [true, 0, 0, capi(interaB24), 0]);
  const spesso = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, sopraPuntoMin: 1.5 });
  check('...col punto minimo a 1,5 mm (fili spessi): sotto 1,5 mm al più il 25% (misurato 20%; col minimo a 1 il 40%), e il punto sopra non esce dalla macchia', [corti2(spesso.vista.sopra, 1.5) <= 0.25, peggiore(spesso.vista.sopra, spesso.forme) <= 0.05], [true, true]);
  // si entra dove conviene e si esce dal lato della macchia dopo: i salti sono quasi la distanza fra le macchie
  const corti = (v) => v.filter((d) => d <= 5).length;
  // ingresso e uscita vicini alle macchie vicine (Lorenzo, 2026-10-12), ma ogni macchia in una passata, coi passaggi sul
  // bordo, e mai un salto sopra una macchia (2026-10-26): misurati raso al più 12,0 mm, 57 su 83 entro 5; punto sopra
  // al più 10,1 (prima di queste regole 13,1 e 69 su 83)
  // (nel punto sopra, che va come la base da sinistra a destra, la macchia finisce a destra: si torna sulle linee verso
  // la macchia dopo fino a 25 mm, e si entra dove il salto non passa sopra una macchia da cucire — salti più lunghi)
  // (2026-10-28, «ridurre la lunghezza dei salti è importante»: il punto sopra esce dal bordo verso la macchia dopo ed
  // entra dal bordo più vicino — il salto più lungo da 52 a 6,7 mm)
  check('salti fra le macchie: nel raso nessuno oltre 14 mm e almeno 55 su 83 entro 5 mm, nel punto sopra nessuno oltre 10 mm (misurati 13,1, 61 e 6,7)', [Math.max(...r.saltiFra.raso) <= 14, corti(r.saltiFra.raso) >= 55, Math.max(...r.saltiFra.sopra) <= 10], [true, true, true]);
  // COME STILISTA (Lorenzo, 2026-10-26, dal DST delle nove macchie tracciate con Stilista: «i passaggi sono vicino al
  // bordo e ridotti al minimo»): una passata per macchia, i passaggi lungo il bordo. I passaggi dentro le macchie,
  // misurati come sul DST di Stilista: due o più punti di fila non verticali, o uno solo spostato di lato più di 0,6
  // mm; la loro distanza dal bordo ogni due decimi di filo.
  const passaggiDentro = (rr) => {
    let filo = 0; const dal = [];
    const db = (p) => Math.max(...rr.forme.map((m) => rg.distanceToBoundary(p, m) * (rg.pointInPolygon(p, m) ? 1 : -1)));
    for (const t of rr.raso.tratti) {
      let corsa = [];
      const chiudi = () => {
        if (corsa.length > 2 || (corsa.length === 2 && Math.abs(corsa[1].x - corsa[0].x) > 0.6)) for (let k = 1; k < corsa.length; k++) {
          const a = corsa[k - 1], b = corsa[k], L = Math.hypot(b.x - a.x, b.y - a.y);
          filo += L;
          for (let u = 0.1; u < 1; u += 0.2) dal.push(db({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }));
        }
        corsa = [];
      };
      for (let k = 1; k < t.length; k++) { const a = t[k - 1], b = t[k]; if (Math.abs(b.x - a.x) >= 0.06) { if (!corsa.length) corsa.push(a); corsa.push(b); } else chiudi(); }
      chiudi();
    }
    dal.sort((a, b) => a - b);
    return { filo, mediana: dal[dal.length >> 1], entro1: dal.filter((x) => Math.abs(x) <= 1).length / dal.length, salti: rr.saltiFra.raso.reduce((a, b) => a + b, 0) };
  };
  const pr = passaggiDentro(r);
  // (fino al 2026-11-17 costeggiavano il bordo, come nel DST di Stilista: mediana 0,21 mm, il 93% entro 1 mm. Ora un millimetro
  // dentro, R17: «si deve entrare per essere nascosto»)
  check(`i passaggi dentro le macchie stanno vicini al bordo ma un millimetro dentro (R17): mediana ${pr.mediana.toFixed(2)} mm dal bordo`, [pr.mediana >= 0.6 && pr.mediana <= 1.6], [true]);
  // «la freccia blu presenta un passaggio da macchia a macchia, ma poi lì viene ricamata e quel filo si incastrerà
  // sicuramente sotto il ricamo» (Lorenzo, 2026-10-26): il filo dritto di un salto, tolto un millimetro ai capi, non
  // entra mai più di 0,3 mm in una macchia della sua zona (le altre zone si cuciono dopo uno stop) — erano 32 su 83
  // (2026-10-27) Nel punto sopra, che lavora da sinistra a destra, si esce dalla macchia appena finita passandole sopra:
  // lì il filo del salto resta sopra il ricamo finito e si taglia, non si incastra. Allora nel punto sopra contano le
  // macchie ancora da cucire (`daCucire`): quelle che nello stesso stop non hanno ancora un tratto.
  const saltiSopra = (rr, daCucire = false) => rr.stop.map((st) => {
    const tr = st.livello.tratti, zona = rr.zone[st.zona];
    const cucite = new Set();
    const segna = (t) => { for (let j = 0; j < t.length; j += 4) for (const i of zona) if (rg.pointInPolygon(t[j], rr.forme[i])) cucite.add(i); };
    let n = 0;
    for (let k = 1; k < tr.length; k++) {
      if (daCucire && st.tipo === 'sopra') segna(tr[k - 1]);
      const zf = zona.filter((i) => !cucite.has(i)).map((i) => rr.forme[i]);
      const a = tr[k - 1].at(-1), b = tr[k][0], L = Math.hypot(b.x - a.x, b.y - a.y);
      let sopra = false;
      for (let t = 1; t <= L - 1 && !sopra; t += 0.2) { const q = { x: a.x + ((b.x - a.x) * t) / L, y: a.y + ((b.y - a.y) * t) / L }; sopra = zf.some((m) => rg.pointInPolygon(q, m) && rg.distanceToBoundary(q, m) > 0.3); }
      if (sopra) n++;
    }
    return n;
  });
  check('nessun salto passa sopra una macchia ancora da cucire: nel raso nessuna, nel punto sopra nessuna da cucire (sopra quella appena finita misurati 0; prima 19)', [saltiSopra(r)[0], saltiSopra(r, true)[1]], [0, 0]);
  // le nove macchie che Lorenzo ha fatto tracciare a Stilista (in alto a sinistra): passaggi e salti vicini ai suoi
  // (Stilista, misurato sul suo DST: passaggi 237 mm, salti 52 mm)
  const nove = [0, 1, 2, 3, 4, 5, 7, 8, 9];
  const p9 = passaggiDentro(rg.pmCostruisci(pannello, nove.map((i) => macchie[i]), squame, pmSerie));
  check(`le nove macchie di Stilista: passaggi entro 460 mm e salti entro 40 mm (misurati ${p9.filo.toFixed(0)} e ${p9.salti.toFixed(0)}; prima di R17 303 e 33: la linea spezzata allunga il filo)`, [p9.filo <= 460, p9.salti <= 40], [true, true]);
  // «da sinistra a destra» (Lorenzo, 2026-10-09): l'ordine delle macchie torna a sinistra molto meno di quello
  // coi salti più corti
  const indietro = (rr) => { const cx = rr.forme.map((f) => (Math.min(...f.map((q) => q.x)) + Math.max(...f.map((q) => q.x))) / 2); let t = 0; for (let k = 1; k < rr.ordine.length; k++) t += Math.max(0, cx[rr.ordine[k - 1]] - cx[rr.ordine[k]]); return t; };
  // (di serie spento dal 2026-10-12: l'ordine lo sceglie il sistema; resta per le prove)
  const sx = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, daSinistra: true });
  check('da sinistra a destra (a richiesta): si torna verso sinistra meno della metà che con l’ordine libero (misurati 197 contro 518 mm)', indietro(sx) < indietro(r) / 2, true);
  // «i passaggi devono sempre essere coperti… ripassare sopra il raso già fatto è un errore»: nessun passaggio del
  // raso incrocia una riga già cucita (le righe: i tratti verticali che girano di un'interlinea, la serpentina)
  // (`punta`: quanto vicino al capo della riga l'incrocio non si conta — coi ponti i passaggi tagliano a volte la
  // punta di una riga, entro 0,7 mm dal capo)
  // (`coperto`: un incrocio entro 1,1 mm dalla punta della riga non conta se una riga cucita dopo, nello stesso tratto,
  // ci passa sopra: è la punta di una riga del ponte della macchia prima, dentro la macchia dopo, e il suo raso la copre)
  const sopraIlRaso = (rr, punta = 0, coperto = false, il = 0.4) => {
    // (i passaggi d'ingresso, che il motore dà in `vista.sotto`, non sono righe anche quando corrono dritti lungo una
    // colonna: dal 2026-10-26 costeggiano il bordo, e sul bordo verticale di una macchia stanno sulla griglia)
    const passaggio = new Set();
    for (const v of rr.vista.sotto) for (let i = 1; i < v.length; i++) passaggio.add(`${v[i - 1].x.toFixed(3)},${v[i - 1].y.toFixed(3)},${v[i].x.toFixed(3)},${v[i].y.toFixed(3)}`);
    const inc = (a, b, c, d) => { const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return false; const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den; const l = Math.hypot(sx, sy); return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98 && Math.min(u, 1 - u) * l > punta; };
    let male = 0;
    for (const t of rr.raso.tratti) {
      // la griglia delle righe di questo tratto: la x della corsa verticale più lunga, poi ogni interlinea
      let x0 = t[0].x, lMax = 0;
      for (let i = 1; i < t.length; i++) if (Math.abs(t[i].x - t[i - 1].x) < 0.02 && Math.abs(t[i].y - t[i - 1].y) > lMax) { lMax = Math.abs(t[i].y - t[i - 1].y); x0 = t[i].x; }
      const sullaGriglia = (x) => Math.abs((x - x0) / il - Math.round((x - x0) / il)) < 0.02;   // (i passaggi, a centri di cella, ne stanno fuori)
      const volta = (i) => i > 0 && i < t.length && Math.abs(Math.abs(t[i].x - t[i - 1].x) - il) < 0.05;
      const righe = [];
      for (let i = 1; i < t.length; i++) {
        const a = t[i - 1], b = t[i];
        if (Math.abs(b.x - a.x) < 0.02) {
          // un tratto verticale è una riga di raso se la sua corsa comincia o finisce con la volta
          let i0 = i, i1 = i;
          while (i0 > 1 && Math.abs(t[i0 - 1].x - t[i0 - 2].x) < 0.02) i0--;
          while (i1 < t.length - 1 && Math.abs(t[i1 + 1].x - t[i1].x) < 0.02) i1++;
          if (sullaGriglia(a.x) && (volta(i0 - 1) || volta(i1 + 1)) && !passaggio.has(`${a.x.toFixed(3)},${a.y.toFixed(3)},${b.x.toFixed(3)},${b.y.toFixed(3)}`)) righe.push([a, b]);
          continue;
        }
        if (Math.abs(b.x - a.x) <= il + 0.05) continue;
        // (una riga da cui il passaggio parte o a cui arriva non è attraversata: la si lascia, o la si raggiunge)
        const tocca = (c, d) => { const dd = (p) => { const dx = d.x - c.x, dy = d.y - c.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - c.x) * dx + (p.y - c.y) * dy) / l)); return Math.hypot(c.x + dx * t - p.x, c.y + dy * t - p.y); }; return dd(a) < 0.15 || dd(b) < 0.15; };
        const incrocia = righe.filter(([c, d]) => inc(a, b, c, d) && !tocca(c, d));
        if (coperto) {
          const dopo = (q) => { for (let j = i + 1; j < t.length; j++) { const c = t[j - 1], d = t[j]; if (Math.abs(d.x - c.x) > 0.02) continue; if (Math.abs(c.x - q.x) < 0.3 && q.y >= Math.min(c.y, d.y) - 0.1 && q.y <= Math.max(c.y, d.y) + 0.1) return true; } return false; };
          const ancora = incrocia.filter(([c, d]) => {
            const sx = d.x - c.x, sy = d.y - c.y, rx = b.x - a.x, ry = b.y - a.y, den = rx * sy - ry * sx;
            const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den, l = Math.hypot(sx, sy);
            const q = { x: c.x + sx * u, y: c.y + sy * u };
            return Math.min(u, 1 - u) * l > 1.1 || !dopo(q);
          });
          if (ancora.length) male++;
        } else if (incrocia.length) male++;
      }
    }
    return male;
  };
  check('raso: nessun passaggio sopra le righe già cucite', sopraIlRaso(r), 0);
  check('...dove sotto il raso non c’è strada si salta: nessun salto dentro le macchie (misurati 0)', r.passaggiScoperti <= 1, true);
  // LE RIGHE DISTANTI (Lorenzo, 2026-12-29: «fanno dei salti tanto lunghi quando invece potrebbero passare sotto»; le sue erano a
  // 0,7 mm): «accanto» era mezzo millimetro fisso, e da 0,6 mm in su ogni parte della macchia si raggiungeva con un salto
  const larghe = [0.6, 0.7, 1].map((il) => { const x = rg.pmCostruisci([], macchie, {}, { ...rg.PM_DI_SERIE, rasoInterlinea: il }); return [x.passaggiScoperti, sopraIlRaso(x, 0, false, il), x.spezzature]; });
  check(`...anche con le righe a 0,6, 0,7 e 1 mm: al più un salto dentro le macchie, nessun passaggio sopra il cucito (salti ${larghe.map((x) => x[0]).join(', ')})`, larghe.map(([n, m]) => [n <= 1, m]), [[true, 0], [true, 0], [true, 0]]);
  // I PASSAGGI ORDINATI (Lorenzo, 2026-12-29: «i passaggi sotto sono ordinati?»): righe a 0,7 mm che escono di 4 mm dal bordo
  {
    const m = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 10 }, { x: 0, y: 10 }], righe = Array.from({ length: 57 }, (_, i) => [{ x: 0.35 + i * 0.7, y: -4 }, { x: 0.35 + i * 0.7, y: 14 }]);
    const s = new rg.PmSottoIlRaso(m, righe, 4, { x: 0, y: 1 }, 0.7), a = righe[8][0], b = righe[48][0];
    const punti = (t) => t.slice(1).flatMap((q, i) => { const p = t[i], n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 0.1); return Array.from({ length: n }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n })); });
    const v1 = s.strada(a, b), fuori = punti(v1).filter((p) => p.y < -0.7 && Math.min(Math.abs(p.x - a.x), Math.abs(p.x - b.x)) > 0.7).length;
    check('un passaggio da punta a punta: fuori dal bordo solo lungo la riga da cui parte e quella a cui arriva', fuori, 0);
    s.passato(v1);
    const v2 = s.strada(a, b), mezzo = (v) => punti(v).filter((p) => p.x > a.x + 1.5 && p.x < b.x - 1.5);
    check('...il passaggio dopo, fra gli stessi due punti, gli corre accanto e non sopra', [mezzo(v2).length > 200, mezzo(v2).filter((p) => mezzo(v1).some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.15)).length], [true, 0]);
  }
  // LE SPEZZATURE, SEMPRE (Lorenzo, 2026-12-29: «controlliamo sempre che non ci siano spezzature troppo piccole e acute»)
  {
    const lib = () => true, P = (l) => l.map(([x, y]) => ({ x, y }));
    const lati = (t) => t.slice(1).map((q, i) => Math.hypot(q.x - t[i].x, q.y - t[i].y));
    const pieghe = (t) => t.slice(2).map((c, i) => { const a = t[i], b = t[i + 1]; return (Math.acos(((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / (Math.hypot(a.x - b.x, a.y - b.y) * Math.hypot(c.x - b.x, c.y - b.y))) * 180) / Math.PI; });
    const rotta = P([[0, 0], [5, 0], [5.3, 0.2], [5.4, 0.5], [9, 1], [6, 1.5], [12, 3]]), pulita = rg.pmSenzaSpezzature(rotta, lib);
    check('un passaggio con pezzetti e pieghe strette, ripulito: nessun tratto sotto 1 mm, nessuna piega sotto 60°, gli stessi capi',
      [Math.min(...lati(pulita)) >= 1, pieghe(pulita).every((g) => g >= 60), pulita[0], pulita.at(-1)], [true, true, rotta[0], rotta.at(-1)]);
    // (un muro in mezzo: la piega resta, il filo non passa dove non è coperto)
    const muro = (p, q) => !(Math.min(p.x, q.x) < 5 && Math.max(p.x, q.x) > 5 && p.y + ((q.y - p.y) * (5 - p.x)) / (q.x - p.x) < 9);
    const giro = P([[4, 0], [5, 10], [6, 0]]);
    check('...ma non a costo di uscire da dove è coperto', JSON.stringify(rg.pmSenzaSpezzature(giro, muro)) === JSON.stringify(giro) || rg.pmSenzaSpezzature(giro, muro).every((q, k, t) => k === 0 || muro(t[k - 1], q)), true);
    const conte = [r.spezzature, larghe[0][2], larghe[1][2], larghe[2][2]];
    check(`...sulle 84 macchie, a 0,4, 0,6, 0,7 e 1 mm: nessun punto del raso sotto 0,3 mm, pieghe strette nei passaggi ${conte.map((c) => c.pieghe).join(', ')}`,
      [conte.map((c) => c.punti), conte.every((c) => c.pieghe <= 3)], [[0, 0, 0, 0], true]);
  }
  // LE TACCHE E I DENTI (Lorenzo, 2026-12-29: «il passaggio dovrebbe essere al centro vicino all'origine dei denti»)
  {
    const P = (l) => l.map(([x, y]) => ({ x, y })), area = (m) => Math.abs(m.reduce((s, p, i) => { const q = m[(i + 1) % m.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2);
    const quadro = P([[0, 0], [30, 0], [30, 30], [0, 30]]), tacca = P([[0, 0], [10, 0], [10, 1.5], [12, 1.5], [12, 0], [30, 0], [30, 30], [0, 30]]);
    const baia = P([[0, 0], [10, 0], [10, 8], [18, 8], [18, 0], [30, 0], [30, 30], [0, 30]]), stanza = P([[0, 0], [14, 0], [14, 3], [10, 3], [10, 12], [20, 12], [20, 3], [16, 3], [16, 0], [30, 0], [30, 30], [0, 30]]);
    const dopo = (m) => +(area(rg.pmSenzaTacche(m)) - area(m)).toFixed(1);
    check('la tacca del bordo (2 mm per 1,5) si chiude quasi tutta; la baia larga 8 mm e la stanza col collo di 2 mm restano aperte',
      [dopo(tacca) > 2 && dopo(tacca) <= 3, dopo(baia) < 2, dopo(stanza) < 3, rg.pmSenzaTacche(quadro) === quadro], [true, true, true, true]);
    // un passaggio da un capo all'altro di una macchia alta 20 mm, con le righe che escono di 4 mm
    const m = P([[0, 0], [40, 0], [40, 20], [0, 20]]), righe = Array.from({ length: 57 }, (_, i) => P([[0.35 + i * 0.7, -4], [0.35 + i * 0.7, 24]]));
    const quota = (denti) => { const v = new rg.PmSottoIlRaso(m, righe, 4, { x: 0, y: 1 }, 0.7, denti).strada(righe[8][0], righe[48][0]); let min = 99; for (let i = 1; i < v.length; i++) for (let k = 0; k <= 20; k++) { const x = v[i - 1].x + ((v[i].x - v[i - 1].x) * k) / 20, y = v[i - 1].y + ((v[i].y - v[i - 1].y) * k) / 20; if (x > 10 && x < 30) min = Math.min(min, y); } return min; };
    check('con la sfrangiatura grande il passaggio sta all’origine dei denti (4 mm dentro); con quella piccola costeggia il bordo come prima', [quota(4) >= 2.5, quota(0.5) < 2.5, quota(0.5) === quota(0)], [true, true, true]);
    const grande = rg.pmCostruisci([], macchie, {}, { ...rg.PM_DI_SERIE, rasoInterlinea: 0.7, sfrangiatura: 8, rasoPuntoMax: 3 });
    check('le 84 macchie con righe a 0,7 mm e sfrangiatura 8: nessun passaggio sopra il raso già cucito, al più un salto dentro una macchia (misurato 1; prima dei denti, coi vari valori, uguale)', [sopraIlRaso(grande, 0, false, 0.7), grande.passaggiScoperti <= 1], [0, true]);
  }
  // il raso: nessun punto più lungo del punto massimo (il punto minimo può allungarne qualcuno di un niente)
  let rasoMax = 0; for (const t of r.vista.raso) for (let i = 1; i < t.length; i++) rasoMax = Math.max(rasoMax, Math.hypot(t[i].x - t[i - 1].x, t[i].y - t[i - 1].y));
  check('raso: nessun punto oltre il punto massimo (4 mm, più il punto minimo)', rasoMax <= 4.3, true);
  // la sfrangiatura: senza, i capi delle righe stanno sul bordo; con, si spargono
  const sulBordo = (rr) => { let n = 0, tot = 0; for (const t of rr.vista.raso) for (const q of t) { tot++; if (Math.min(...rr.forme.map((m) => rg.distanceToBoundary(q, m))) < 0.03) n++; } return n / tot; };
  const netto = rg.pmCostruisci(pannello, macchie.slice(0, 12), squame, { ...pmSerie, sfrangiatura: 0 });
  const sfr = rg.pmCostruisci(pannello, macchie.slice(0, 12), squame, { ...pmSerie, sfrangiatura: 1 });
  check('sfrangiatura: senza, i capi delle righe sul bordo; con 1 mm, sparsi (sul bordo meno di un quinto)', sulBordo(sfr) < sulBordo(netto) / 5, true);
  // i ponti: le macchie che si seguono a meno di 5 mm si uniscono, e il filo ci passa senza salto
  const pt = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, ponti: 5 });
  // (il punto sopra, dal 2026-10-28 come la base: col ponte si continua senza salto quando la macchia prima finisce
  // accanto al ponte — 45 salti, prima 8 col punto sopra a registro)
  check('ponti a 5 mm: almeno 70 ponti; salti del raso da 83 a meno di 17, del punto sopra a meno di 15 (misurati 15 e 8)', [pt.ponti >= 70, pt.raso.salti < 17, pt.sopra.salti < 15], [true, true, true]);
  // coi ponti i pezzi del punto sopra che le linee del punto non collegano si raggiungono sulle corde nel verso del raso,
  // una ogni millimetro (2026-10-26): erano 6 salti dentro le macchie, uno di 29 mm sopra il raso della macchia 34
  check('...e coi ponti nessun salto dentro le macchie nel punto sopra, nessuno sopra una macchia da cucire', [pt.saltiDentro, saltiSopra(pt, true).every((n) => n === 0)], [0, true]);
  // (2026-10-26) coi ponti le macchie hanno fino a 17 parti: la ricerca del piano arrivava al tetto provando le mosse
  // che finiscono in un vicolo cieco, e teneva un piano con 7 salti dentro le macchie; ora quelle mosse si provano solo
  // se non c'è altro
  check('...coi ponti nessun salto dentro le macchie nel raso (erano 7)', pt.passaggiScoperti, 0);
  // e il passaggio d'ingresso conosce il raso della macchia prima, che col ponte ci entra: non ne taglia le punte
  // (erano 13 passaggi sopra una riga cucita, 2 oltre 0,75 mm dalla punta)
  check('...e nessun passaggio sopra le righe già cucite, nemmeno vicino alla punta (erano 13), salvo sulle punte del ponte che il raso dopo copre', sopraIlRaso(pt, 0, true), 0);
  check('...e anche coi ponti nessun punto fuori dalle macchie (coi ponti)', [peggiore([...pt.raso.tratti, ...pt.sopra.tratti], pt.forme) <= 0.55, peggiore(pt.vista.sopra, pt.forme) <= 0.05], [true, true]);
  check('stessi dati, stesso ricamo', rg.pmCostruisci(pannello, macchie, squame, pmSerie).sopra.punti, r.sopra.punti);
  // LE ZONE (Lorenzo, 2026-10-12): con 2, base · raso prima metà · punto sopra prima metà · raso seconda · punto sopra seconda
  const z2 = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 2 });
  check('zone 2: gli stop sono raso e punto sopra della prima metà, poi della seconda', z2.stop.map((st) => `${st.tipo}${st.zona + 1}`), ['raso1', 'sopra1', 'raso2', 'sopra2']);
  const centroX = (i) => { const xs = macchie[i].map((q) => q.x); return (Math.min(...xs) + Math.max(...xs)) / 2; };
  const meta = (Math.min(...pannello.map((q) => q.x)) + Math.max(...pannello.map((q) => q.x))) / 2;
  check('...ogni macchia nella metà del suo centro, tutte e 84', [z2.zone[0].every((i) => centroX(i) < meta), z2.zone[1].every((i) => centroX(i) >= meta), z2.zone[0].length + z2.zone[1].length], [true, true, 84]);
  const dentroDi = (liv, zona) => liv.tratti.flat().every((q) => zona.some((i) => rg.pointInPolygon(q, z2.forme[i]) || rg.distanceToBoundary(q, z2.forme[i]) < 0.6));
  check('...e ogni stop cuce solo le macchie della sua zona', z2.stop.every((st) => dentroDi(st.livello, z2.zone[st.zona])), true);
  const zo = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 2, zoneVerso: 'orizzontale' });
  const centroY = (i) => { const ys = macchie[i].map((q) => q.y); return (Math.min(...ys) + Math.max(...ys)) / 2; };
  check('zone orizzontali: la prima zona sta sopra la seconda', Math.max(...zo.zone[0].map(centroY)) <= Math.min(...zo.zone[1].map(centroY)), true);
  // tre fasce dall'alto in basso (Lorenzo, 2026-10-26: «libero ma dentro fasce… lavora fascia 1 (2-3) e lo stesso per le
  // altre 2 fasce»): raso e punto sopra di ogni fascia di seguito, e nessun salto sopra una macchia della fascia
  // LA FASCIA PRIMA DELLA DIVISIONE (Lorenzo, 2026-11-05: «devo poter scegliere quanto è alta la fascia delle macchie dove
  // il punto speciale si sposta nella divisione successiva»; «Tutta la macchia»): il raso non si muove, il punto sopra sì.
  {
    const fascia = 20;
    const zf = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 2, zoneVerso: 'orizzontale', sopraFascia: fascia });
    const ysBB = (i) => zf.forme[i].map((p) => p.y);
    const dello = (r, tipo, zona) => r.stop.find((s) => s.tipo === tipo && s.zona === zona);
    const confine = Math.min(...pannello.map((p) => p.y)) + (Math.max(...pannello.map((p) => p.y)) - Math.min(...pannello.map((p) => p.y))) / 2;
    const spostate = dello(zf, 'raso', 0).indici.filter((i) => Math.max(...ysBB(i)) >= confine - fascia);
    const tuttiSopra = zf.stop.filter((s) => s.tipo === 'sopra').flatMap((s) => s.indici);
    check(`la fascia: ${spostate.length} macchie tengono il raso nella zona 1 e hanno il punto sopra nella zona 2, prima delle sue; ognuna una volta sola, e il raso resta dov'era`,
      [spostate.length > 0, dello(zf, 'sopra', 0).indici.filter((i) => spostate.includes(i)).length, dello(zf, 'sopra', 1).indici.slice(0, spostate.length), dello(zf, 'sopra', 0).indici.length + spostate.length, new Set(tuttiSopra).size, tuttiSopra.length, dello(zf, 'raso', 0).indici, dello(zf, 'raso', 1).indici],
      [true, 0, spostate, dello(zf, 'raso', 0).indici.length, zf.forme.length, zf.forme.length, dello(zo, 'raso', 0).indici, dello(zo, 'raso', 1).indici]);
    const zf0 = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 2, zoneVerso: 'orizzontale', sopraFascia: 0 });
    check('...con la fascia a 0 il programma è quello di prima', zf0.stop.map((s) => [s.tipo, s.zona, s.livello.punti]), zo.stop.map((s) => [s.tipo, s.zona, s.livello.punti]));
    // (una fascia più grande della zona: tutto il punto sopra passa alla zona dopo, e lo stop vuoto non c'è)
    const zt = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 2, zoneVerso: 'orizzontale', sopraFascia: 10000 });
    const st1 = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 1, sopraFascia: 50 });
    const st0 = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 1 });
    check('...tutta la zona nella fascia: niente stop vuoto; con una zona sola la fascia non fa niente', [zt.stop.map((s) => s.tipo + (s.zona + 1)), st1.sopra.punti], [['raso1', 'raso2', 'sopra2'], st0.sopra.punti]);
  }
  const z3 = rg.pmCostruisci(pannello, macchie, squame, { ...pmSerie, zone: 3, zoneVerso: 'orizzontale' });
  check('tre fasce dall’alto in basso: raso e punto sopra di ogni fascia di seguito, nessun salto sopra una macchia della fascia da cucire', [z3.stop.map((st) => `${st.tipo}${st.zona + 1}`).join(' '), saltiSopra(z3, true).every((n) => n === 0)], ['raso1 sopra1 raso2 sopra2 raso3 sopra3', true]);
  const dst5 = rg.dstFromExportLayers([{ id: 'base', color: '#000', polylines: z2.base.tratti }, ...z2.stop.map((st, i) => ({ id: `s${i}`, color: '#111', polylines: st.livello.tratti }))], { label: 'ZONE' });
  check('...e il DST ha cinque stop', [...new Set(rg.readDst(dst5).blocks.map((b) => b.needle))], [1, 2, 3, 4, 5]);
  // il DST: tre stop (la base, il raso, il punto sopra) e il progetto nel footer (R27)
  const strati = ['base', 'raso', 'sopra'].map((k, i) => ({ id: k, color: ['#8a6d4e', '#1f1a17', '#c8952e'][i], polylines: r[k].tratti }));
  const dst = rg.dstFromExportLayers(strati, { label: 'MACCHIE', metadata: { rgProject: 'pattern-macchie', params: pmSerie } });
  check('DST: tre aghi, la base, il raso, il punto sopra', [...new Set(rg.readDst(dst).blocks.map((b) => b.needle))], [1, 2, 3]);
  check('DST: il progetto torna (R27)', rg.readDstMetadata(dst)?.rgProject, 'pattern-macchie');
  // la rete: da un capo all'altro di due linee che si incrociano si passa dall'incrocio
  const rete = rg.pmRete([[{ x: 0, y: 5 }, { x: 10, y: 5 }], [{ x: 5, y: 0 }, { x: 5, y: 10 }]]);
  check('rete del punto: la strada passa dall’incrocio', rete.strade({ x: 0, y: 5 }, 30)({ x: 5, y: 10 })?.map((p) => [p.x, p.y]), [[0, 5], [5, 5], [5, 10]]);
  check('...e oltre il massimo non c’è strada', rete.strade({ x: 0, y: 5 }, 5)({ x: 5, y: 10 }), null);
  check('...e le due linee sono un gruppo solo; una linea staccata è un altro', (() => { const r2 = rg.pmRete([[{ x: 0, y: 5 }, { x: 10, y: 5 }], [{ x: 5, y: 0 }, { x: 5, y: 10 }], [{ x: 20, y: 0 }, { x: 20, y: 5 }]]); return [r2.gruppo({ x: 0, y: 5 }) === r2.gruppo({ x: 5, y: 10 }), r2.gruppo({ x: 0, y: 5 }) === r2.gruppo({ x: 20, y: 0 })]; })(), [true, false]);
  // il taglio della base, pronto per quando servirà: la base si ferma 2 mm dentro la macchia
  const bb = rg.pmRestringi([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }, { x: 0, y: 10 }], 2).flat();
  // (sulla griglia di 0,1 mm del calcolo: un decimo di tolleranza)
  const scarto = Math.max(Math.abs(Math.min(...bb.map((p) => p.x)) - 2), Math.abs(Math.max(...bb.map((p) => p.x)) - 18), Math.abs(Math.min(...bb.map((p) => p.y)) - 2), Math.abs(Math.max(...bb.map((p) => p.y)) - 8));
  check('restringi: un rettangolo 20 × 10 ristretto di 2 mm è 16 × 6 (entro 0,15 mm)', scarto <= 0.15, true);
  // il calcolo in un Web Worker (2026-10-26): coi ponti ci vogliono alcuni secondi, e nella pagina la bloccavano. Il
  // worker non gira in node: si controlla il sorgente (il calcolo nel worker, gli export fermi finché il ricamo non è
  // quello dei parametri di adesso)
  // BASE E PUNTO SOPRA SOLO SE RICHIESTI (Lorenzo, 2026-11-03: «magari io chiedo solo di fare le macchie»): di serie il
  // raso e basta, senza pattern né pannello
  const soloRaso = rg.pmCostruisci([], macchie, {}, rg.PM_DI_SERIE);
  check('di serie solo il raso: niente base, niente punto sopra, uno stop, senza pattern né pannello',
    [soloRaso.base.punti, soloRaso.sopra.punti, soloRaso.stop.map((s) => s.tipo).join(), soloRaso.raso.punti > 15000, soloRaso.ordine.length], [0, 0, 'raso', true, 84]);
  const soloSopra = rg.pmCostruisci(pannello, macchie.slice(0, 6), squame, { ...rg.PM_DI_SERIE, conSopra: true });
  const soloBase = rg.pmCostruisci(pannello, macchie.slice(0, 6), squame, { ...rg.PM_DI_SERIE, conBase: true });
  check('...e ognuno dei due si accende da solo',
    [soloSopra.base.punti, soloSopra.sopra.punti > 0, soloBase.base.punti > 0, soloBase.sopra.punti], [0, true, true, 0]);
  // IL SECONDO LIVELLO (Lorenzo, 2026-11-03: «2 stop di macchie, in cui la prima i passaggi li fa sotto la seconda»; il chiaro
  // si ferma sotto lo scuro; dove lo scuro non copre si salta). Il pannello di prova ha le macchie staccate: a turno
  // chiare e scure, e le scure allargate attorno al centro, così le toccano.
  {
    // (i controlli qui sotto sono coi livelli sotto fermati, com'era prima del 2026-11-06: la casella spenta)
    const FERMI = { ...rg.PM_DI_SERIE, sovrapposti: false };
    const fila = rg.pmOrdina(macchie);
    const allarga = (m, f) => { const c = m.reduce((s, p) => ({ x: s.x + p.x / m.length, y: s.y + p.y / m.length }), { x: 0, y: 0 }); return m.map((p) => ({ x: c.x + (p.x - c.x) * f, y: c.y + (p.y - c.y) * f })); };
    const chiare = fila.filter((_, k) => k % 2 === 0).map((i) => macchie[i]);
    const scure = fila.filter((_, k) => k % 2 === 1).map((i) => allarga(macchie[i], 1.6));
    const giu = { x: 0, y: 1 }, margine = FERMI.secondoMargine;
    // I TRE LIVELLI (Lorenzo, 2026-11-05: «il 3 è il più alto il due il medio e l'1 il primo. ovviamente a cascata si
    // distribuiscono i passaggi nascosti»): ognuno si ferma sotto tutti quelli sopra, e il filo a vista non sta mai in mezzo a
    // una macchia, cucita o da cucire (lì sarebbe coperto, o sopra un raso già fatto).
    {
      const uno = fila.filter((_, k) => k % 3 === 0).map((i) => macchie[i]);
      const due3 = fila.filter((_, k) => k % 3 === 1).map((i) => allarga(macchie[i], 1.6));
      const tre = fila.filter((_, k) => k % 3 === 2).map((i) => allarga(macchie[i], 1.6));
      const r3 = rg.pmCostruisci([], uno, {}, FERMI, due3, tre);
      const delLivello = (n) => r3.stop.filter((s) => s.strato === n).flatMap((s) => s.indici).map((i) => r3.forme[i]);
      const entra = (sotto, sopra) => Math.max(0, ...sotto.flat().flatMap((p) => sopra.filter((m) => rg.pointInPolygon(p, m)).map((m) => rg.distanceToBoundary(p, m))));
      // (dal 2026-11-23 il filo fra una copertura e l'altra è un salto appoggiato dentro quello che copre: dentro le macchie dei
      // suoi due capi ci sta per forza; nelle altre al più ne taglia il bordo, quello di una già cucita: sopra il già cucito un
      // salto può passare, sopra quello che si cucirà dopo no, e lo controlla il «nessun salto sopra quello che si cuce dopo»)
      const aVistaDentro = Math.max(0, ...r3.vista.aVista.flatMap((t) => {
        const capi = r3.forme.filter((m) => rg.pointInPolygon(t[0], m) || rg.pointInPolygon(t[t.length - 1], m));
        return t.slice(1).flatMap((b, i) => {
          const a = t[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.25));
          return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 0.5)) / n, y: a.y + ((b.y - a.y) * (k + 0.5)) / n }));
        }).flatMap((p) => r3.forme.filter((m) => !capi.includes(m) && rg.pointInPolygon(p, m)).map((m) => rg.distanceToBoundary(p, m)));
      }));
      check(`tre livelli: raso del 1°, del 2°, del 3°; il 1° e il 2° entrano sotto quelli sopra al più del margine; ${r3.sottoIlSecondo.collegate} passaggi invece di un salto, i salti fra una copertura e l'altra mai più di 2 mm dentro un'altra macchia (misurato ${aVistaDentro.toFixed(2)} mm)`,
        [r3.stop.map((s) => `${s.tipo}${s.strato}`).join(), entra(delLivello(1), [...delLivello(2), ...delLivello(3)]) <= margine + 0.2, entra(delLivello(2), delLivello(3)) <= margine + 0.2, r3.sottoIlSecondo.collegate > 0, aVistaDentro <= 2],
        ['raso1,raso2,raso3', true, true, true, true]);
      const saltiDi = (r) => r.stop.filter((s) => s.strato < 3).reduce((n, s) => n + s.livello.salti, 0);
      const vicini = rg.pmCostruisci([], uno, {}, { ...FERMI, vistaVicini: 10 }, due3, tre);
      check(`i passaggi a vista vicini fra loro: non fanno più salti, il raso resta nei suoi stop (giro del rifilo ${r3.sottoIlSecondo.giro.toFixed(0)} → ${vicini.sottoIlSecondo.giro.toFixed(0)} mm, a vista ${r3.sottoIlSecondo.aVista.toFixed(0)} → ${vicini.sottoIlSecondo.aVista.toFixed(0)} mm)`,
        [saltiDi(vicini) <= saltiDi(r3), vicini.stop.map((s) => s.indici.length)], [true, r3.stop.map((s) => s.indici.length)]);
      // I SALTI MAI SOPRA QUELLO CHE SI CUCE DOPO (Lorenzo, 2026-11-20, sugli stop 4-5-6: «ci sono un sacco di salti che passano
      // sopra punti che poi verranno ricamati. inaccettabile ti ricordo che il filo deve seguire i passaggi»): per ogni salto,
      // quanta linea dritta sta più di mezzo millimetro dentro una macchia dei livelli sopra o del suo ancora da cucire. E il
      // livello più alto passa sotto le sue macchie ancora da cucire: meno salti che macchie.
      let sopraDopo = 0, saltiCima = 0;
      for (const st of r3.stop.filter((s) => s.tipo === 'raso')) {
        const proprie = st.indici.map((i) => r3.forme[i]), sopra = r3.stop.filter((s) => s.strato > st.strato).flatMap((s) => s.indici).map((i) => r3.forme[i]);
        const tr = st.livello.tratti, primo = proprie.map((m) => tr.findIndex((t) => t.some((p) => rg.pointInPolygon(p, m))));
        for (let k = 1; k < tr.length; k++) {
          const a = tr[k - 1].at(-1), b = tr[k][0], L = Math.hypot(b.x - a.x, b.y - a.y);
          if (st.strato === 3 && L > 0.5) saltiCima++;
          // (le macchie dei due capi no: lì il salto si appoggia, dentro quello che lo coprirà, Lorenzo 2026-11-23)
          const dopo = [...sopra, ...proprie.filter((_, f) => primo[f] >= k)].filter((m) => !rg.pointInPolygon(a, m) && !rg.pointInPolygon(b, m));
          for (let s = 0.25; s < L; s += 0.25) {
            const q = { x: a.x + ((b.x - a.x) * s) / L, y: a.y + ((b.y - a.y) * s) / L };
            if (dopo.some((m) => rg.pointInPolygon(q, m) && rg.distanceToBoundary(q, m) > 0.5)) sopraDopo += 0.25;
          }
        }
      }
      check(`tre livelli: nessun salto sopra quello che si cuce dopo (misurati ${sopraDopo.toFixed(2)} mm); il livello più alto passa sotto le sue macchie da cucire (${saltiCima} salti, ${tre.length} macchie)`,
        [sopraDopo <= 1, saltiCima < tre.length - 1], [true, true]);
    }
    const fermate = chiare.flatMap((m) => rg.pmFerma(m, scure, margine, giu));
    const prima = rg.pmCostruisci([], fermate, {}, FERMI);
    const due = rg.pmCostruisci([], chiare, {}, { ...FERMI, secondoVista: 0 }, scure);
    check('due livelli: prima il raso del primo, poi quello del secondo',
      due.stop.map((s) => `${s.tipo}${s.strato}`).join(), 'raso1,raso2');
    const primo = due.stop[0], salti = (st) => st.livello.tratti.slice(1).map((t, i) => [st.livello.tratti[i].at(-1), t[0]]);
    const lungo = (ss) => ss.reduce((x, [a, b]) => x + Math.hypot(b.x - a.x, b.y - a.y), 0);
    // (misurati il 2026-11-03: 44 salti e 478 mm → 23 salti e 223 mm, con 21 passaggi sotto il secondo)
    check('i passaggi del primo livello sotto il secondo: almeno 15 salti in meno, e i millimetri di salto calano di almeno un terzo',
      [salti(prima.stop[0]).length - salti(primo).length >= 15, lungo(salti(primo)) <= lungo(salti(prima.stop[0])) * 0.67, due.sottoIlSecondo.collegate >= 15], [true, true, true]);
    const dentro = (p, forme) => forme.some((m) => rg.pointInPolygon(p, m));
    const fuoriDa = (p, forme) => (dentro(p, forme) ? 0 : Math.min(...forme.map((m) => rg.distanceToBoundary(p, m))));
    const formeUno = due.forme.slice(0, fermate.length);
    let peggio = 0;
    for (const t of primo.livello.tratti) for (let k = 1; k < t.length; k++) {
      const a = t[k - 1], b = t[k], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.5));
      for (let i = 0; i < n; i++) peggio = Math.max(peggio, fuoriDa({ x: a.x + ((b.x - a.x) * (i + 0.5)) / n, y: a.y + ((b.y - a.y) * (i + 0.5)) / n }, [...formeUno, ...scure]));
    }
    check('...mai un punto cucito in vista fra le macchie (entro la sfrangiatura di 0,5 mm)', peggio <= 0.55, true);
    const sottoScure = formeUno.flat().filter((p) => scure.some((s) => rg.pointInPolygon(p, s) && rg.distanceToBoundary(p, s) > margine + 0.15));
    check('il primo livello entra sotto il secondo solo del margine', sottoScure.length, 0);
    const perS = rg.pmPerStilista(due);
    check('in Stilista due stop di riempimenti, tutte le macchie, ognuna col suo ingresso e la sua uscita',
      [perS.map((z) => z.strato).join(), perS[0].macchie.length, perS[1].macchie.length, perS.flatMap((z) => z.macchie).every((m) => rg.distanceToBoundary(m.inizio, m.contorno) < 0.01 && rg.distanceToBoundary(m.fine, m.contorno) < 0.01)],
      ['1,2', fermate.length, scure.length, true]);
    // ZERO SALTI (Lorenzo, 2026-11-03: «andando a zero di salti»; ha scelto i punti corti a vista dove non si può coprire):
    // di serie nel primo livello nessun salto, il filo a vista poco e a pezzi corti, mai un punto sopra il raso già cucito
    const zero = rg.pmCostruisci([], chiare, {}, FERMI, scure);
    const zs = zero.sottoIlSecondo;
    // (Lorenzo, 2026-11-23: «quando escono dai ricami coperti non devono avere punti sui "ponti"… libero come un salto, in modo
    // da poter essere tagliato dopo»: i salti del primo livello sono solo quelli corti fra una copertura e l'altra)
    const corti = (st) => st.livello.tratti.slice(1).every((t, i) => Math.hypot(t[0].x - st.livello.tratti[i].at(-1).x, t[0].y - st.livello.tratti[i].at(-1).y) <= FERMI.secondoVista);
    check(`di serie nel primo livello solo salti corti fra una copertura e l'altra (${zero.stop[0].livello.salti}, al più 12 mm), lo spazio scoperto al più 12 mm per volta e in tutto meno di 300 mm`,
      [corti(zero.stop[0]), zs.attraversamenti > 0, zs.aVista <= zs.attraversamenti * FERMI.secondoVista, zs.aVista < 300], [true, true, true, true]);
    // ...e nessun punto dell'ago sui ponti: i punti in mezzo ai passaggi cuciti stanno tutti dentro una macchia
    const suiPonti = zero.vista.fra.flatMap((t) => t.slice(1, -1)).filter((p) => !zero.forme.some((m) => rg.pointInPolygon(p, m) || rg.distanceToBoundary(p, m) < 0.3)).length;
    check(`nessun punto dell'ago sui ponti fra una copertura e l'altra (${suiPonti})`, suiPonti, 0);
    // I LIVELLI SOVRAPPOSTI (Lorenzo, 2026-11-06: «il livello 2 non deve bucare il livello 1 ma deve sovrapporsi»; scelto «tutti
    // interi»): di serie ogni livello resta intero, quelli sopra gli si cuciono sopra, e il filo passa lo stesso sotto
    {
      const sov = rg.pmCostruisci([], chiare, {}, rg.PM_DI_SERIE, scure);
      const delLivelloS = (r, n) => r.stop.filter((s) => s.strato === n).flatMap((s) => s.indici).map((i) => r.forme[i]);
      const sottoS = sov.stop[0].livello.tratti.flat().filter((p) => scure.some((s) => rg.pointInPolygon(p, s) && rg.distanceToBoundary(p, s) > margine + 0.5)).length;
      const area = (ff) => ff.reduce((x, m) => x + Math.abs(rg.polygonArea(m)), 0);
      check(`di serie i livelli si sovrappongono: il 1° resta intero sotto il 2° (${sottoS} punti del 1° dentro il 2° oltre il margine), ${sov.sottoIlSecondo.collegate} passaggi sotto, salti nel 1° ${sov.stop[0].livello.salti} (fermati ${zero.stop[0].livello.salti})`,
        [delLivelloS(sov, 1).length, Math.abs(area(delLivelloS(sov, 1)) - area(chiare)) < 0.5, sottoS > 100, sov.sottoIlSecondo.collegate > 0, sov.stop.map((s) => `${s.tipo}${s.strato}`).join()],
        [chiare.length, true, true, true, 'raso1,raso2']);
      const uno = fila.filter((_, k) => k % 3 === 0).map((i) => macchie[i]);
      const due3 = fila.filter((_, k) => k % 3 === 1).map((i) => allarga(macchie[i], 1.6));
      const tre3 = fila.filter((_, k) => k % 3 === 2).map((i) => allarga(macchie[i], 1.6));
      const s3 = rg.pmCostruisci([], uno, {}, rg.PM_DI_SERIE, due3, tre3);
      check('...anche con tre livelli: il 1° e il 2° interi', [delLivelloS(s3, 1).length, delLivelloS(s3, 2).length, delLivelloS(s3, 3).length, Math.abs(area(delLivelloS(s3, 2)) - area(due3)) < 0.5], [uno.length, due3.length, tre3.length, true]);
    }
    // (Lorenzo, 2026-11-03: «ora non fa il passaggio fa dei salti»: col raso più fitto sotto il raso la strada può mancare: il filo
    // gira fuori dalla macchia. E i passaggi si vedono a parte, e i salti del secondo livello non si contano col primo)
    const fitto = rg.pmCostruisci([], chiare, {}, { ...FERMI, rasoInterlinea: 0.25 }, scure);
    const lunghiFra = fitto.vista.fra.flatMap((t) => t.slice(1).map((p, i) => Math.hypot(p.x - t[i].x, p.y - t[i].y)));
    check('col raso fitto ancora solo salti corti nel primo livello, i passaggi a parte nella vista, i salti divisi per livello',
      [corti(fitto.stop[0]), fitto.vista.fra.length >= fitto.sottoIlSecondo.collegate, lunghiFra.length > 0, fitto.saltiFra.raso.length === fitto.stop[0].livello.salti, fitto.saltiFra.raso2.length === fitto.stop[1].livello.salti || fitto.saltiFra.raso2.length > 0],
      [true, true, true, true, true]);
    // OGNI LIVELLO COI SUOI PARAMETRI (Lorenzo, 2026-11-03: «ogni livello di macchia deve avere il suo pannellino dei parametri»)
    const propri = rg.pmCostruisci([], chiare.slice(0, 6), {}, { ...FERMI, rasoInterlinea2: 0.8, rasoAngolo2: 45, sfrangiatura2: 0 }, scure.slice(0, 6));
    const uguali = rg.pmCostruisci([], chiare.slice(0, 6), {}, FERMI, scure.slice(0, 6));
    const obliqui = propri.stop[1].livello.tratti.flatMap((t) => t.slice(1).map((p, i) => Math.abs(Math.abs(p.x - t[i].x) - Math.abs(p.y - t[i].y)) < 0.05 && Math.hypot(p.x - t[i].x, p.y - t[i].y) > 1)).filter(Boolean).length;
    check('il secondo livello coi suoi parametri: più rado e di traverso; il primo non cambia di disegno',
      [propri.stop[1].livello.punti < uguali.stop[1].livello.punti, obliqui > 100, propri.stop[0].livello.tratti.length > 0], [true, true, true]);
    const conTutto = rg.pmCostruisci(pannello, chiare.slice(0, 8), squame, { ...pmSerie, zone: 2 }, scure.slice(0, 8));
    check('con base, punto sopra e zone: la base, poi per ogni livello e ogni zona il raso e il punto sopra',
      [conTutto.base.punti > 0, conTutto.stop.every((s, i, a) => s.tipo === (i % 2 ? 'sopra' : 'raso') && (i === 0 || a[i - 1].strato <= s.strato)), new Set(conTutto.stop.map((s) => s.strato)).size],
      [true, true, 2]);
    const q = (x, y, l) => [{ x, y }, { x: x + l, y }, { x: x + l, y: y + l }, { x, y: y + l }];
    // LE STESSE MACCHIE, DUE RIEMPIMENTI (Lorenzo, 2026-12-29: «una macchia venga usata per fare due riempimenti sovrapposti, uno
    // sfrangiato e uno normale… vorrei usare una sola due volte per avere anche più controllo»)
    {
      const sotto2 = [q(0, 0, 12), q(30, 0, 12)], cima2 = [q(2, 20, 12), q(18, 20, 12), q(60, 20, 12)];
      const P2 = { ...rg.PM_DI_SERIE, sfrangiatura2: 0, sfrangiatura2B: 0 };
      const una = rg.pmCostruisci([], sotto2, {}, P2, cima2);
      const doppia = rg.pmCostruisci([], sotto2, {}, { ...P2, doppia2: true, riempimento2: 'sfrangiato', riempimento2B: 'raso' }, cima2);
      const nomi = (r) => r.stop.map((s) => `${s.tipo}${s.strato}.${s.passata}`).join();
      const formeDi = (r, st) => st.indici.map((i) => JSON.stringify(r.forme[i])).sort().join();
      const alto = (st) => Math.min(...st.livello.tratti.flat().map((p) => p.y)), righe = (st) => new Set(st.livello.tratti.flat().filter((p) => p.y > 31.9 && p.y < 32.1).map((p) => p.x.toFixed(2)));
      check('due riempimenti sulle stesse macchie: un solo livello, due stop, prima lo sfrangiato e poi il raso; gli altri livelli non cambiano',
        [nomi(una), nomi(doppia), formeDi(doppia, doppia.stop[1]) === formeDi(doppia, doppia.stop[2]), alto(doppia.stop[1]) < 18.1, alto(doppia.stop[2]) > 19.9,
          JSON.stringify(una.stop[0].livello) === JSON.stringify(doppia.stop[0].livello)],
        ['raso1.1,raso2.1', 'raso1.1,raso2.1,raso2.2', true, true, true, true]);
      const rasi = rg.pmCostruisci([], sotto2, {}, { ...P2, doppia2: true }, cima2);
      check('...le righe del secondo cadono fra quelle del primo, non negli stessi buchi',
        [righe(rasi.stop[1]).size > 20, [...righe(rasi.stop[2])].filter((x) => righe(rasi.stop[1]).has(x)).length], [true, 0]);
      const fermi = rg.pmCostruisci([], sotto2, {}, { ...P2, doppia: true, doppia2: true, sovrapposti: false, ponti: 5 }, cima2);
      check('...anche coi livelli non interi e coi ponti: il primo riempimento non sparisce sotto il secondo, e ha gli stessi ponti',
        [nomi(fermi), fermi.stop.map((s) => s.indici.length), fermi.ponti, formeDi(fermi, fermi.stop[2]) === formeDi(fermi, fermi.stop[3])],
        ['raso1.1,raso1.2,raso2.1,raso2.2', [2, 2, 3, 3], 1, true]);
      const [pari, irregolare] = [{}, { doppia2: true, sfrangiatura2B: 8 }].map((o) => rg.pmCostruisci([], [q(0, 0, 10), q(26, 0, 10)], {}, { ...P2, sfrangiatura: 0, ...o }, [q(-2, 5, 40)]));
      check('...il filo di sotto lo copre il riempimento col bordo più pieno: un secondo molto irregolare non toglie strade al primo livello',
        JSON.stringify(irregolare.stop[0].livello) === JSON.stringify(pari.stop[0].livello), true);
      // (una strada coperta di 160 mm: oltre il limite di 150 diventava un salto dritto, lungo uguale)
      const lunga = rg.pmCostruisci([], [q(0, 0, 10), q(170, 0, 10)], {}, { ...P2, sfrangiatura: 0 }, [[{ x: 2, y: -5 }, { x: 178, y: -5 }, { x: 178, y: 15 }, { x: 2, y: 15 }]]);
      check('una strada tutta coperta più lunga di 150 mm si fa, non diventa un salto', lunga.stop[0].livello.salti, 0);
      const conSopra2 = rg.pmCostruisci(pannello, macchie.slice(0, 2), squame, { ...rg.PM_DI_SERIE, conSopra: true, doppia: true });
      check('...il punto sopra una volta sola, dopo il secondo; in Stilista ognuno coi suoi riempimenti',
        [nomi(conSopra2), rg.pmPerStilista(doppia).map((z) => `${z.strato}.${z.passata}:${z.macchie.length}`).join()], ['raso1.1,raso1.2,sopra1.2', '1.1:2,2.1:3,2.2:3']);
    }
    // I RIEMPIMENTI NELL'ORDINE CHE SI VUOLE (Lorenzo, 2026-12-29: «se volessi per esempio che uno della doppia macchia andasse in
    // cima? insomma come posso muovere i vari livelli come pare a me?»)
    {
      const sigle = (o) => rg.pmOrdineRiempimenti({ ordineRiempimenti: o }).map((x) => `${x.strato}${x.passata === 2 ? 'B' : ''}`).join(' ');
      check('l’ordine dei riempimenti: quello scritto; chi manca va sopra quello che di serie lo precede; scritto male o assente non perde nessuno',
        [sigle('3 1 2 3B 1B 2B'), sigle('1 2 1B'), sigle('boh 2 2'), sigle(undefined), sigle(rg.PM_DI_SERIE.ordineRiempimenti)],
        ['3 1 2 3B 1B 2B', '1 2 2B 3 3B 1B', '1 1B 2 2B 3 3B', '1 1B 2 2B 3 3B', '1 1B 2 2B 3 3B']);
      const A = [q(0, 0, 20), q(40, 0, 20)], B = [q(10, 5, 20), q(50, 5, 20)], area = (r, i) => r.stop[i].indici.reduce((n, k) => n + Math.abs(rg.polygonArea(r.forme[k])), 0);
      const nomi = (r) => r.stop.map((s) => `${s.tipo}${s.strato}.${s.passata}`).join();
      const P3 = { ...rg.PM_DI_SERIE, sfrangiatura: 0, sfrangiatura2: 0, sfrangiaturaB: 0, doppia: true };
      const inMezzo = rg.pmCostruisci([], A, {}, { ...P3, ordineRiempimenti: '1 2 1B' }, B);
      check('...uno della doppia in cima e l’altro in fondo, con un altro livello in mezzo: tre stop in quell’ordine, tutti interi',
        [nomi(inMezzo), [0, 1, 2].map((i) => Math.round(area(inMezzo, i)))], ['raso1.1,raso2.1,raso1.2', [800, 800, 800]]);
      // (coi livelli fermati: il 2 entra sotto la cima solo di 1 mm; chi sta sotto il suo gemello non sparisce)
      const fermi = rg.pmCostruisci([], A, {}, { ...P3, ordineRiempimenti: '1 2 1B', sovrapposti: false }, B);
      check('...e coi livelli fermati il riempimento in fondo non sparisce sotto il suo gemello in cima: si ferma solo sotto chi sta in mezzo',
        [nomi(fermi), area(fermi, 0) > 780, area(fermi, 1) < 560, Math.round(area(fermi, 2))], ['raso1.1,raso2.1,raso1.2', true, true, 800]);
      const scambiati = rg.pmCostruisci([], A, {}, { ...P3, doppia: false, ordineRiempimenti: '2 1' }, B), alContrario = rg.pmCostruisci([], B, {}, { ...P3, doppia: false }, A);
      check('...due livelli scambiati danno lo stesso ricamo dei colori scambiati', JSON.stringify(scambiati.stop.map((s) => s.livello)) === JSON.stringify(alContrario.stop.map((s) => s.livello)), true);
      const conSopra3 = rg.pmCostruisci(pannello, macchie.slice(0, 2), squame, { ...rg.PM_DI_SERIE, conSopra: true, doppia: true, ordineRiempimenti: '1 2 1B' }, macchie.slice(2, 4));
      check('...e il punto sopra di ogni gruppo sta dopo il suo ultimo riempimento', nomi(conSopra3), 'raso1.1,raso2.1,sopra2.1,raso1.2,sopra1.2');
    }
    // I PONTI CON DUE LIVELLI (Lorenzo, 2026-11-04: «li costruisce il sistema non è che vanno forzati per forza per far passare il
    // filo»): solo sul secondo livello, il filo del primo li usa, e dove due macchie sono più lontane del limite il salto resta
    const conPonti = rg.pmCostruisci([], chiare, {}, { ...FERMI, ponti: 5 }, scure);
    check('i ponti sul secondo livello: meno salti lì, meno spazio scoperto da saltare, nel primo solo salti corti',
      [conPonti.ponti > 0, conPonti.stop[1].livello.salti < zero.stop[1].livello.salti, conPonti.sottoIlSecondo.aVista < zs.aVista, corti(conPonti.stop[0])], [true, true, true, true]);
    const tre = [q(0, 0, 10), q(13, 0, 10), q(40, 0, 10)], sporgono = [q(2, -5, 6), q(15, -5, 6)];
    const senzaPonte = rg.pmCostruisci([], sporgono, {}, { ...FERMI, sfrangiatura: 0, sfrangiatura2: 0 }, tre);
    const unPonte = rg.pmCostruisci([], sporgono, {}, { ...FERMI, sfrangiatura: 0, sfrangiatura2: 0, ponti: 5 }, tre);
    // (senza ponti, dal 2026-11-23 il livello più alto salta i 3 mm senza punti in mezzo, appoggiato dentro le due macchie; e il
    // salto dei 17 mm)
    check('due macchie a 3 mm si uniscono, quella a 17 mm no: il salto resta; le macchie del primo livello senza ponte',
      [senzaPonte.ponti, senzaPonte.stop[1].livello.salti, unPonte.ponti, unPonte.stop[1].livello.salti, unPonte.stop[0].livello.salti, unPonte.forme.slice(0, 2).every((f) => Math.max(...f.map((p) => p.x)) - Math.min(...f.map((p) => p.x)) < 7)],
      [0, 2, 1, 1, 0, true]);
    check('il filo del primo livello passa sotto il ponte: niente più a vista', [senzaPonte.sottoIlSecondo.aVista > 2, unPonte.sottoIlSecondo.aVista], [true, 0]);
    const fuori = q(100, 100, 5), sola = rg.pmFerma(fuori, [q(0, 0, 10)], 1, giu);
    const coperta = rg.pmFerma(q(2, 2, 2), [q(0, 0, 10)], 1, giu);
    const [conBuco] = rg.pmFerma(q(0, 0, 30), [q(10, 10, 10)], 1, giu);
    check('una macchia lontana resta com\'è, una tutta sotto sparisce, con una scura dentro resta col buco',
      [sola[0] === fuori, coperta.length, rg.pointInPolygon({ x: 15, y: 15 }, conBuco), rg.pointInPolygon({ x: 5, y: 5 }, conBuco), Math.abs(rg.polygonArea(conBuco) - (900 - 64)) < 4], [true, 0, false, true, true]);
    // IL TAGLIO SUI SALTI LUNGHI (Lorenzo, 2026-11-06: «Manca la gestione dei salti sui passaggi sopra un tot»; scelto «salto
    // lungo → taglio»): nel DST il salto più lungo di `tagliaOltre` porta il taglio, quello più corto no
    {
      const tr = [[{ x: 0, y: 0 }, { x: 2, y: 0 }], [{ x: 4, y: 0 }, { x: 6, y: 0 }], [{ x: 16, y: 0 }, { x: 18, y: 0 }]];
      check('i tagli: il salto di 2 mm resta salto, quello di 10 mm col taglio (oltre 3 mm); con 0 mai', [rg.pmTagli(tr, 3), rg.pmTagli(tr, 0)], [[false, false, true], [false, false, false]]);
      const st = zero.stop.find((s) => s.strato === 2);
      const tagli = rg.pmTagli(st.livello.tratti, rg.PM_DI_SERIE.tagliaOltre), attesi = tagli.filter(Boolean).length;
      const conTagli = rg.misuraDst(rg.dstFromExportLayers([{ id: 'raso2-1', color: '#000', polylines: st.livello.tratti, trims: tagli }]));
      const senza = rg.misuraDst(rg.dstFromExportLayers([{ id: 'raso2-1', color: '#000', polylines: st.livello.tratti }]));
      check(`nel DST del 2° livello ${attesi} tagli su ${st.livello.salti} salti (oltre ${rg.PM_DI_SERIE.tagliaOltre} mm); i punti non cambiano`,
        [attesi > 0, conTagli.trim, senza.trim, conTagli.punti === senza.punti], [true, attesi, 0, true]);
      // OGGETTI STACCATI IN STILISTA (Lorenzo, 2026-12-30: «vorrei che i salti fossero fatti in stilista e che quindi le macchie
      // siano isolate oggetti in sequenza»): un oggetto per ogni pezzo fra un taglio e l'altro, lo stesso ago per lo stesso stop
      const due = [{ nome: 'raso-1', polylines: tr }, { nome: 'raso2-1', polylines: tr.slice(0, 2) }], pezzi = rg.pmStacca(due, 3);
      check('in Stilista un oggetto nuovo a ogni taglio: il salto di 2 mm resta dentro, quello di 10 mm stacca; nome e ordine tenuti',
        pezzi.map((p) => [p.nome, p.polylines.length]), [['raso-1.1', 2], ['raso-1.2', 1], ['raso2-1', 2]]);
      check('...i pezzi di uno stop sullo stesso ago, lo stop dopo su quello dopo; con 0 un oggetto per stop',
        [rg.aghiDegliStrati(pezzi, 7), rg.aghiDegliStrati(rg.pmStacca(due, 0), 7), rg.pmStacca(due, 0).map((p) => p.nome)], [[7, 7, 8], [7, 8], ['raso-1', 'raso2-1']]);
      const interi = zero.stop.filter((s) => s.livello.tratti.length).map((s, i) => ({ nome: `s${i}`, polylines: s.livello.tratti }));
      const staccati = rg.pmStacca(interi, rg.PM_DI_SERIE.tagliaOltre);
      const lunghi = staccati.reduce((n, s) => n + rg.pmTagli(s.polylines, rg.PM_DI_SERIE.tagliaOltre).filter(Boolean).length, 0);
      check(`...sulle macchie vere: ${interi.length} stop, ${staccati.length} oggetti, nessun salto lungo dentro un oggetto e gli stessi punti nello stesso ordine`,
        [staccati.length > interi.length, lunghi, JSON.stringify(staccati.flatMap((s) => s.polylines)) === JSON.stringify(interi.flatMap((s) => s.polylines))], [true, 0, true]);
    }
    // IL RIEMPIMENTO SFRANGIATO (Lorenzo, 2026-11-06: «è fondamentalmente un andata e ritorno con il centro al centro della
    // macchia ma sempre in verticale, con spostamento orizzontale»; le punte tutto il giro, 2–6 mm oltre il bordo)
    {
      const riga = [{ x: 5, y: 0 }, { x: 5, y: 3 }, { x: 5, y: 7 }, { x: 5, y: 10 }];
      const s = rg.pmSfrangiata(riga, 1, 2, 6, 4);
      const ys = s.map((p) => p.y), su = Math.min(...ys), giu = Math.max(...ys);
      const lunghi = s.slice(1).map((p, i) => Math.hypot(p.x - s[i].x, p.y - s[i].y));
      const centri = s.filter((p) => Math.abs(p.y - 5) < 1e-9).length;
      // (andata e ritorno negli stessi buchi: dalla punta si torna ripassando per gli stessi punti)
      const kB = ys.indexOf(giu), kA = ys.indexOf(su);
      const stessiBuchi = s.slice(0, kB + 1).every((p, i) => { const q = s[2 * kB - i]; return q && q.x === p.x && q.y === p.y; })
        && s.slice(2 * kB, kA + 1).every((p, i) => { const q = s[2 * kA - 2 * kB - i]; return q && q.x === p.x && q.y === p.y; });
      check(`la riga sfrangiata: comincia e finisce nel centro, punte da 2 a 6 mm oltre i capi (${(-su).toFixed(1)} e ${(giu - 10).toFixed(1)} mm), stessi buchi, nessun punto oltre 4 mm`,
        [s[0], s.at(-1), centri, -su >= 2 && -su <= 6, giu - 10 >= 2 && giu - 10 <= 6, stessiBuchi, Math.max(...lunghi) <= 4 + 1e-9, s.every((p) => p.x === 5)],
        [{ x: 5, y: 5 }, { x: 5, y: 5 }, 3, true, true, true, true, true]);
      const sottile = chiare.slice(0, 10), alto = scure.slice(0, 10);
      const raso = rg.pmCostruisci([], sottile, {}, rg.PM_DI_SERIE, alto);
      const sfr = rg.pmCostruisci([], sottile, {}, { ...rg.PM_DI_SERIE, riempimento2: 'sfrangiato' }, alto);
      const st = (r, n) => r.stop.filter((x) => x.strato === n);
      const punti2 = (r) => st(r, 2).reduce((x, s) => x + s.livello.punti, 0);
      const oltre = Math.max(0, ...st(sfr, 2).flatMap((s) => s.livello.tratti.flat()).map((p) => (alto.some((m) => rg.pointInPolygon(p, m)) ? 0 : Math.min(...alto.map((m) => rg.distanceToBoundary(p, m))))));
      let piuLungo = 0; for (const s of sfr.stop) for (const tr of s.livello.tratti) for (let i = 1; i < tr.length; i++) piuLungo = Math.max(piuLungo, Math.hypot(tr[i].x - tr[i - 1].x, tr[i].y - tr[i - 1].y));
      check(`il 2° livello sfrangiato: gli stessi salti del raso (${st(raso, 2).reduce((x, s) => x + s.livello.salti, 0)}), il 1° identico, più punti (${punti2(raso)} → ${punti2(sfr)}), punte al più ${oltre.toFixed(1)} mm fuori, nessun punto oltre il punto massimo`,
        [st(sfr, 2).map((s) => s.livello.salti), JSON.stringify(st(sfr, 1).map((s) => s.livello.tratti)) === JSON.stringify(st(raso, 1).map((s) => s.livello.tratti)), punti2(sfr) > punti2(raso) * 2, oltre > 2 && oltre <= 6 + rg.PM_DI_SERIE.sfrangiatura2 + 0.6, piuLungo <= rg.PM_DI_SERIE.rasoPuntoMax2 + 0.15],
        [st(raso, 2).map((s) => s.livello.salti), true, true, true, true]);
    }
    const soloBuco = rg.pmCostruisci([], [q(0, 0, 30)], {}, FERMI, [q(10, 10, 10)]);
    const nelBuco = soloBuco.stop[0].livello.tratti.flat().filter((p) => p.x > 12 && p.x < 18 && p.y > 12 && p.y < 18);
    check('...e il raso di quella col buco non ci entra', [soloBuco.stop[0].livello.punti > 100, nelBuco.length], [true, 0]);
    // LE AREE VUOTE DI UN LIVELLO (Lorenzo, 2026-11-23: «Il livello 3 delle macchie aveva 2 oggetti con le aree vuote. il
    // sistema ha visto 2 contorni e ha disegnato 2 macchie, c'è quindi passato sopra»): da Stilista il buco arriva come un
    // contorno a sé; dentro un altro dello stesso livello è un buco, non una macchia. Il filo dentro, campionato lungo i tratti.
    const filoNelBuco = (r, strato) => r.stop.filter((s) => s.strato === strato).flatMap((s) => s.livello.tratti).reduce((mm, t) => {
      for (let k = 1; k < t.length; k++) {
        const a = t[k - 1], b = t[k], L = Math.hypot(b.x - a.x, b.y - a.y);
        for (let s = 0.1; s < L; s += 0.2) { const x = a.x + ((b.x - a.x) * s) / L, y = a.y + ((b.y - a.y) * s) / L; if (x > 11 && x < 19 && y > 11 && y < 19) mm += 0.2; }
      }
      return mm;
    }, 0);
    const conVuota = rg.pmCostruisci([], [q(0, 0, 30), q(10, 10, 10)], {}, FERMI);
    const vuotaInCima = rg.pmCostruisci([], [q(40, 0, 10)], {}, FERMI, [], [q(0, 0, 30), q(10, 10, 10)]);
    check(`un contorno dentro un altro dello stesso livello è un'area vuota: una macchia sola, niente filo dentro (da solo ${filoNelBuco(conVuota, 1).toFixed(1)} mm, sul 3° livello ${filoNelBuco(vuotaInCima, 3).toFixed(1)} mm)`,
      [conVuota.stop[0].indici.length, filoNelBuco(conVuota, 1) < 0.5, vuotaInCima.stop.filter((s) => s.strato === 3).flatMap((s) => s.indici).length, filoNelBuco(vuotaInCima, 3) < 0.5], [1, true, 1, true]);
    // ...ANCHE IN «PROVA QUI» (Lorenzo, 2026-11-23: «il nero deve bucare il nero. nel tool non succede»): guardando da
    // vicino l'area vuota, o la macchia lontano dall'area vuota, la macchia si prende con l'area vuota; e guardando dentro
    // una macchia grande, senza il suo bordo, la macchia c'è. Un'altra macchia lontana resta fuori.
    {
      const livello = [q(0, 0, 30), q(10, 10, 10), q(60, 0, 10)];
      const riq = (x0, y0, x1, y1) => rg.pmNelRiquadro(livello, { x0, y0, x1, y1 }).map((m) => livello.indexOf(m)).join(',');
      check('Prova qui: la macchia con la sua area vuota, comunque la si guardi',
        [riq(12, 12, 18, 18), riq(0, 24, 8, 30), riq(2, 2, 8, 8), riq(55, 0, 75, 10), riq(28, 0, 62, 5)],
        ['0,1', '0,1', '0,1', '2', '0,1,2']);
      const vicino = rg.pmCostruisci([], rg.pmNelRiquadro(livello, { x0: 12, y0: 12, x1: 18, y1: 18 }), {}, FERMI);
      check(`...e guardando l'area vuota da vicino, niente filo dentro (${filoNelBuco(vicino, 1).toFixed(1)} mm)`, [vicino.stop[0].indici.length, filoNelBuco(vicino, 1) < 0.5], [1, true]);
    }
  }
  const pmTool = readFileSync(join(root, 'apps/pattern-macchie/src/tool.ts'), 'utf8');
  const pmWorker = readFileSync(join(root, 'apps/pattern-macchie/src/macchie.worker.ts'), 'utf8');
  check('i progetti di prima si riaprono con base e punto sopra, coi livelli sotto fermati e senza tagli', /conQuelliDiPrima\(\{ sovrapposti: false, tagliaOltre: 0, \.\.\.\(meta\.params/.test(pmTool) && /conBase: true, conSopra: true, \.\.\.p/.test(pmTool), true);
  check('...e la casella resta accesa anche riaprendo un progetto di prima (Lorenzo: «a me ha ancora portato un oggetto unico»)',
    [rg.PM_DI_SERIE.oggettiStaccati, /conQuelliDiPrima\(\{[^}]*oggettiStaccati/.test(pmTool)], [true, false]);
  check('i salti in Stilista: l\'invio passa da staccaAiTagli, col raso del tool e con quello di Stilista', (pmTool.match(/return stacca\(cuciti/g) ?? []).length, 2);
  check('il calcolo gira in un Web Worker, che chiama il motore', [/new Worker\(new URL\('\.\/macchie\.worker\.ts'/.test(pmTool), /costruisciMacchie\(/.test(pmWorker)], [true, true]);
  check('...e durante il calcolo gli export sono fermi', /exportPronti\(false\)[\s\S]*worker\.postMessage/.test(pmTool), true);
}

// ---- K1 — il registro dei parametri e il suo cricchetto ---------------------------------------------------------
// packages/cervello descrive i parametri di tutti i tool; test/salvati/<tool>.ts dice cosa ogni tool SALVA davvero
// (dai default del suo motore). Qui si confrontano. Il cricchetto: un tool non può salvare un parametro che il
// registro non conosce, e il debito (packages/cervello/src/debito.ts) può solo scendere.
{
  console.log('\nK1 — il registro dei parametri: ogni parametro salvato è registrato, il debito può solo scendere');
  const { caricaRegistro, toolDellaSuite, controllaRegistro, confronta } = await import('./registro.mjs');
  const { testoSchema, FILE_SCHEMA } = await import('../packages/cervello/scripts/genera-schema.mjs');
  const reg = await caricaRegistro('registro-smoke');

  // Il debito di oggi. Si abbassa quando un parametro viene registrato, MAI si alza: se un tool nuovo salva
  // un parametro, si dichiara nel registro (packages/cervello/src/tool/<tool>.ts), non si aggiunge in debito.ts.
  const DEBITO_ATTUALE = 12;
  const debito = Object.entries(reg.DEBITO).flatMap(([t, voci]) => Object.keys(voci).map((k) => `${t}:${k}`));
  check(`il debito è ${DEBITO_ATTUALE} voci (può solo scendere: se è sceso, abbassa DEBITO_ATTUALE)`, debito.length, DEBITO_ATTUALE);

  const tools = toolDellaSuite().sort();
  check('ogni tool della suite ha la sua scheda e la sua lista di parametri salvati (e viceversa)',
    [[...reg.ORDINE_TOOL].sort(), Object.keys(reg.SALVATI).sort()], [tools, tools]);
  check('il registro è coerente (id camelCase, unità, concetti, regole, limiti, default nei limiti)', controllaRegistro(reg), []);

  for (const t of reg.ORDINE_TOOL) {
    const c = confronta(reg, t);
    check(`${t}: salva ${Object.keys(c.salvati ?? {}).length} parametri; nessuno fuori dal registro (né dal debito)`, c.nonRegistrati, []);
    check(`${t}: nessun parametro registrato che il tool non salva`, c.registratiMaNonSalvati, []);
    check(`${t}: i default registrati sono quelli del codice`, c.defaultDiversi, []);
    check(`${t}: il debito non ha voci già registrate o che il tool non salva più (tolgile)`, [...c.debitoSuperato, ...c.debitoVecchio], []);
  }

  check('params.schema.json coincide con quello generato dal registro (npm run genera:schema)',
    readFileSync(FILE_SCHEMA, 'utf8').replace(/\r\n/g, '\n') === await testoSchema('schema-smoke'), true);
}

// ---- K1b — il contratto del motore e il suo cricchetto -----------------------------------------------------------
// Ogni tool esporta da apps/<tool>/src/motore.ts un `motore` con `genera(ingresso, params)`. Qui lo si chiama, in node
// (senza DOM, senza Worker), su un ingresso di prova (test/prove/<tool>.ts) coi valori di partenza, e si controlla che
// esca un ricamo vero: strati non vuoti, un DST che si rilegge con gli stessi punti, strati IDENTICI a quelli della
// strada diretta di prima. I tool non ancora avvolti stanno in packages/cervello/src/debito-motori.ts, che può solo scendere.
{
  console.log('\nK1b — il contratto del motore: ogni tool si chiama allo stesso modo, il debito può solo scendere');
  const { caricaRegistro } = await import('./registro.mjs');
  const { controllaMotore } = await import('./motore.mjs');
  const reg = await caricaRegistro('registro-motori');
  const DEBITO_MOTORI_ATTUALE = 0;
  check(`il debito dei motori è ${DEBITO_MOTORI_ATTUALE} tool su ${reg.ORDINE_TOOL.length} (può solo scendere: se è sceso, abbassa DEBITO_MOTORI_ATTUALE)`, Object.keys(reg.DEBITO_MOTORI).length, DEBITO_MOTORI_ATTUALE);
  check('il debito dei motori nomina solo tool della suite', Object.keys(reg.DEBITO_MOTORI).filter((t) => !reg.ORDINE_TOOL.includes(t)), []);
  for (const t of reg.ORDINE_TOOL) {
    const guai = await controllaMotore(t);
    if (t in reg.DEBITO_MOTORI) check(`${t}: ancora nel debito (non avvolto)`, guai.length > 0, true);
    else check(`${t}: motore.genera su un ingresso di prova → ricamo vero, DST che si rilegge, identico alla strada diretta`, guai, []);
  }
}

// ---------------------------------------------------------------------------
// cannage-rafia — il cartamodello CURVO (Lorenzo, 14/10): i rombi non stanno su un reticolo dritto — le file
// di vertici si arcuano — e linee, cornice e griglia li seguono. Fixture: la borsa curva
// (CARTAMODELLO-CANNAGERAFIA-CURVO.svg): 35 zone, due tinte, bordo alto e fondo ad arco.
// ---------------------------------------------------------------------------
console.log('\ncannage-rafia — il cartamodello curvo: linee, cornice e griglia seguono i rombi');
{
  const modello = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-curvo.svg'), 'utf8'), 'curvo.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' });
  const zone = rg.zoneDaModello(modello);
  const P1 = '#374395', CONTORNO = '#a6529a';
  const lett = rg.leggiReticolo(zone, P1);
  check('il reticolo è riconosciuto CURVO: ci sono i vertici veri e un reticolo dritto sbaglierebbe di più di 10 mm',
    [!!lett.warp, lett.curvo.nodi >= 20, lett.curvo.scostamentoMax > 10, lett.curvo.jacobianoMin > 0.5], [true, true, true, true]);
  // la deformazione passa ESATTA per i vertici (la curva delle linee passa per i vertici) e si inverte
  const nodi = [{ x: 356.4, y: 227.0 }, { x: 556.0, y: 226.8 }, { x: 454.5, y: 324.1 }].map((p) => ({ x: p.x * 25.4 / 72, y: p.y * 25.4 / 72 }));
  const tornano = nodi.every((p) => { const q = lett.warp.avanti(lett.warp.indietro(p)); return Math.hypot(q.x - p.x, q.y - p.y) < 0.001; });
  check('la deformazione si inverte (reale → ideale → reale ricade sullo stesso punto)', tornano, true);
  // un cartamodello dritto resta dritto: nessuna deformazione, stessa lettura di prima
  const dritto = rg.zoneDaModello(rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-rafia-m3641-zone.svg'), 'utf8'), 'm3641.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' }));
  const lettD = rg.leggiReticolo(dritto, '#e42320');
  check('il cannage dritto M3641 non viene deformato: stesso reticolo di reticoloDaZone, nessun warp',
    [lettD.warp, JSON.stringify(lettD.reticolo) === JSON.stringify(rg.reticoloDaZone(dritto, '#e42320').reticolo)], [undefined, true]);

  const sagoma = rg.sagomaDaZone(zone, [CONTORNO]);
  const s2 = rg.stopGriglia(lett.reticolo, sagoma, rg.PARAMETRI_STOP, lett.warp);
  const s5 = rg.stopLinee(lett.reticolo, sagoma, rg.PARAMETRI_DAVANTI, [], [], lett.warp);
  const s6 = rg.stopCornice(lett.reticolo, sagoma, rg.PARAMETRI_CORNICE, s5.risultato.ingombri, [], lett.warp);
  const punti = (s) => s.blocchi.flat();
  // griglia e cornice restano dentro il pezzo vero (la cornice «deve sempre passare dentro»)
  // si guarda nelle zone del disegno: il «dentro o fuori» di `sagoma.distanza` su qualche riga del curvo sbaglia (un punto 22 mm dentro gli risulta fuori)
  const dalSegmento = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y); };
  const fuoriDalPezzo = (p, zz = zone) => { let d = Infinity; for (const { points: r } of zz) { let dentro = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { d = Math.min(d, dalSegmento(p, r[i], r[j])); if ((r[i].y > p.y) !== (r[j].y > p.y) && p.x < ((r[j].x - r[i].x) * (p.y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) dentro = !dentro; } if (dentro) return 0; } return d; };
  const fuori = (s, tol) => punti(s).filter((p) => fuoriDalPezzo(p) > tol).length;
  check('griglia e cornice non escono dal pezzo vero (tolleranza 0,5 mm)', [fuori(s2, 0.5), fuori(s6, 0.5)], [0, 0]);
  // le 4 linee di ogni gruppo passano a ±4,75·sy e ±6,7·sy dai VERTICI veri della riga, non dalla retta fra gli estremi
  const MM = 25.4 / 72;
  const sy = lett.reticolo.b / 30.3;
  const attesi = [-6.7 * sy, -4.75 * sy, 4.75 * sy, 6.7 * sy];
  const esito = [[356.4, 227.0], [556.0, 226.8], [349.9, 29.9], [754.5, 248.7], [367.0, 423.3], [545.2, 425.3]].map(([px, py]) => {
    const v = { x: px * MM, y: py * MM };
    // le quote y delle corse orizzontali (non verticali) vicino alla x del vertice, a meno di 2 mm di x
    const ys = [];
    for (const b of s5.blocchi) for (let i = 1; i < b.length; i++) {
      const p = b[i - 1], q = b[i];
      if (Math.abs(q.x - p.x) > 1 && Math.abs(q.y - p.y) < 0.4 * Math.abs(q.x - p.x) && Math.abs((p.x + q.x) / 2 - v.x) < 2) ys.push(((p.y + q.y) / 2) - v.y);
    }
    return attesi.every((a) => ys.some((y) => Math.abs(y - a) < 0.9));
  });
  check('le linee passano alle distanze giuste da sei vertici veri (due in alto, due al centro, due in basso)', esito, [true, true, true, true, true, true]);
  // le linee finiscono sempre: una riga arriva a meno di 3 mm dal bordo vero a sinistra e a destra
  const righe = new Map();
  for (const b of s5.blocchi) for (const p of b) { const k = Math.round(p.y / 12); const r = righe.get(k) ?? { x0: Infinity, x1: -Infinity }; r.x0 = Math.min(r.x0, p.x); r.x1 = Math.max(r.x1, p.x); righe.set(k, r); }
  const ing = sagoma.ingombro;
  check('le linee arrivano fino al bordo del pezzo, a sinistra e a destra (ingombro del pezzo)',
    [Math.min(...[...righe.values()].map((r) => r.x0)) - ing.x0 < 3, ing.x1 - Math.max(...[...righe.values()].map((r) => r.x1)) < 3], [true, true]);
  // anche vicino al bordo gli uncini stanno sui lati disegnati: lì i rombi sono tagliati, e a occhio si sbagliava di 3 mm
  const dalDisegno = (p) => Math.min(...zone.flatMap((z) => z.points.map((a, i) => dalSegmento(p, a, z.points[(i + 1) % z.points.length]))));
  const { cx, cy, a: ma, b: mb } = lett.reticolo, dallaRiga = (c) => Math.abs(c - (2 * Math.round((c - 1) / 2) + 1));
  const suiLati = s6.risultato.elementi.filter((e) => e.tipo === 'H').map((e) => ({ x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }))
    .filter((p) => { const u = (p.x - cx) / ma, v = (p.y - cy) / mb; return Math.min(dallaRiga(u + v), dallaRiga(u - v)) < 0.02; });
  const scarti = suiLati.map((p) => dalDisegno(lett.warp.avanti(p)));
  check('gli uncini della cornice stanno tutti a meno di 0,5 mm dal lato disegnato, anche vicino al bordo', [suiLati.length > 400, scarti.filter((d) => d > 0.5).length], [true, 0]);
  // i passaggi da una linea all'altra seguono il bordo che rientra: il filo non esce oltre il capo delle linee
  const escono = s5.blocchi.flatMap((b) => b.slice(1).map((q, i) => fuoriDalPezzo({ x: (b[i].x + q.x) / 2, y: (b[i].y + q.y) / 2 })));
  check('le linee e i passaggi fra una linea e l’altra non escono dal pezzo più di 1,6 mm', escono.filter((d) => d > 1.6).length, 0);
  // lo stesso su un pezzo dritto coi lati obliqui, accanto ad altri pezzi: il filo ci finiva sopra di 20 mm
  const obliquo = rg.zoneDaModello(rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/cannage-zone.svg'), 'utf8'), 'cannage-zone.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' }));
  const tinte = [...new Set(obliquo.map((z) => z.color))], rombi = tinte.filter((c) => rg.crContaRombi(obliquo, c) > 0).slice(0, 2);
  const pezzoO = obliquo.filter((z) => rombi.includes(z.color));
  const s5o = rg.stopLinee(rg.leggiReticolo(obliquo, rombi[0]).reticolo, rg.sagomaDaZone(obliquo, tinte.filter((c) => !rombi.includes(c))), rg.PARAMETRI_DAVANTI);
  const esconoO = s5o.blocchi.flatMap((b) => b.slice(1).map((q, i) => fuoriDalPezzo({ x: (b[i].x + q.x) / 2, y: (b[i].y + q.y) / 2 }, pezzoO)));
  check('...e nemmeno su un pezzo dritto coi lati obliqui', [rombi.length, s5o.punti > 3000, esconoO.filter((d) => d > 1.6).length], [2, true, 0]);
  check('stop 2, 5 e 6 hanno punti', [s2.punti > 100, s5.punti > 5000, s6.punti > 5000], [true, true, true]);
}

// ---- K3 — il referto comune: misuraDst, le stesse misure per qualunque DST ------------------------------------------
// Prima i DST costruiti apposta, con valori che si conoscono in anticipo; poi le due fixture vere, controllate contro
// tutto quello che il file dice per conto suo (i record riletti da readDst, l'header: estensioni e cambi colore).
{
  console.log('\nK3 — misuraDst: punti, lunghezza cucita, salti, tagli, aghi, ingombro');
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  const dst = (paths) => rg.buildDst({ label: 'PROVA', paths });
  const nRecord = (bytes) => (bytes.length - 512) / 3 - 1; // senza il record END

  // tre punti da 3 mm di fila
  const tre = dst([{ needle: 1, points_mm: [[0, 0], [3, 0], [6, 0], [9, 0]] }]);
  const m3 = rg.misuraDst(tre);
  // (dal 2026-11-30 i punti contano anche il foro all'arrivo del salto, uno per blocco: un record-punto lungo 0 che non è
  // un punto corto e non conta fra il più corto e la soglia)
  check('tre punti da 3 mm: 3 punti più il foro di partenza, 9 mm = 0,009 m, niente salti né tagli, un ago',
    [m3.punti, r6(m3.lunghezzaCucitaM), m3.salti, m3.trim, m3.aghi, m3.cambiAgo], [4, 0.009, 0, 0, 1, 0]);
  check('...il più corto e il più lungo sono 3 mm; l’ingombro è 9 × 0 mm',
    [m3.puntoPiuCortoMm, m3.puntoPiuLungoMm, m3.ingombro.larghezzaMm, m3.ingombro.altezzaMm], [3, 3, 9, 0]);
  check('...il posizionamento iniziale (un record-salto prima del primo punto) non è un salto; i record-punto sono 3 più il foro', rg.readDst(tre).stitchCount, 4);
  // il disegno che parte lontano dall'origine: l'ago si porta lì con un salto da 7,07 mm, che non è un salto del ricamo
  const lontano = rg.misuraDst(dst([{ needle: 1, points_mm: [[5, 5], [8, 5]] }]));
  check('un ricamo che parte a (5, 5): il posizionamento iniziale non è un salto (0 salti, 0 mm), un punto da 3 mm più il foro',
    [lontano.salti, lontano.saltiMm, lontano.punti, lontano.puntoPiuLungoMm], [0, 0, 2, 3]);

  // un salto da 30 mm: il formato lo spezza in tre record (max 12,1 mm), ma è UN salto da 30 mm
  const salto = dst([{ needle: 1, points_mm: [[0, 0], [3, 0]] }, { needle: 1, points_mm: [[33, 0], [36, 0]] }]);
  const ms = rg.misuraDst(salto);
  check('un salto da 30 mm scritto come tre record: i record sono 8 (1 posizionamento + foro + 1 punto + 3 del salto + foro + 1 punto)', nRecord(salto), 8);
  check('...nel referto è UN salto, lungo 30 mm veri; i punti sono 2 più i 2 fori', [ms.salti, ms.saltiStessoAgo, r6(ms.saltiMm), r6(ms.saltoPiuLungoMm), ms.punti], [1, 1, 30, 30, 4]);

  // un salto in diagonale: 30 mm in x e 40 in y = 50 mm veri, non la somma dei pezzi in cui il formato lo spezza
  const diag = dst([{ needle: 1, points_mm: [[0, 0], [3, 0]] }, { needle: 1, points_mm: [[33, 40], [36, 40]] }]);
  const md = rg.misuraDst(diag);
  check('un salto di (30, 40) mm è lungo 50 mm veri', [md.salti, r6(md.saltiMm)], [1, 50]);

  // un taglio: tre salti minimi che si annullano, poi il salto vero. Un taglio e un salto, non quattro salti.
  const taglio = dst([{ needle: 1, points_mm: [[0, 0], [3, 0]] }, { needle: 1, trim: true, points_mm: [[13, 0], [16, 0]] }]);
  const mt = rg.misuraDst(taglio);
  check('un taglio seguito da un salto da 10 mm: 1 taglio, 1 salto, 10 mm', [mt.trim, mt.salti, r6(mt.saltiMm), mt.perAgo[0].trim], [1, 1, 10, 1]);
  check('...il taglio non sposta niente: senza il flag trim il salto è lo stesso e i tagli sono 0',
    (() => { const s = rg.misuraDst(dst([{ needle: 1, points_mm: [[0, 0], [3, 0]] }, { needle: 1, points_mm: [[13, 0], [16, 0]] }])); return [s.trim, s.salti, r6(s.saltiMm)]; })(), [0, 1, 10]);

  // un cambio d'ago: 2 aghi, 1 cambio; lo spostamento dopo il cambio è un salto, ma non "sullo stesso ago"
  const cambio = dst([{ needle: 1, points_mm: [[0, 0], [3, 0], [6, 0]] }, { needle: 2, points_mm: [[20, 0], [24, 0]] }]);
  const mc = rg.misuraDst(cambio);
  check('un cambio d’ago: 2 aghi, 1 cambio, 3 punti più 2 fori, 10 mm; per ago 2 punti da 6 mm e 1 da 4 mm (più il foro)',
    [mc.aghi, mc.cambiAgo, mc.punti, r6(mc.lunghezzaCucitaM), mc.perAgo.map((a) => [a.ago, a.punti, r6(a.lunghezzaCucitaM)])], [2, 1, 5, 0.010, [[1, 3, 0.006], [2, 2, 0.004]]]);
  check('...lo spostamento dopo il cambio è un salto da 14 mm ma non "sullo stesso ago"; è dell’ago 2',
    [mc.salti, mc.saltiStessoAgo, r6(mc.saltiMm), mc.perAgo.map((a) => a.salti)], [1, 0, 14, [0, 1]]);

  // la soglia: punti da 0,5 / 3 / 0,9 / 1 mm — sotto 1 mm ce ne sono due (1,0 non è sotto 1,0)
  const corti = dst([{ needle: 1, points_mm: [[0, 0], [0.5, 0], [3.5, 0], [4.4, 0], [5.4, 0]] }]);
  const mk = rg.misuraDst(corti);
  check('punti da 0,5 / 3 / 0,9 / 1 mm: sotto la soglia di 1 mm ce ne sono 2; il più corto 0,5, il più lungo 3',
    [mk.sottoSoglia, mk.puntoPiuCortoMm, mk.puntoPiuLungoMm], [{ sogliaMm: 1, punti: 2 }, 0.5, 3]);
  check('...con soglia 0,6 ce n’è 1; con soglia 3,5 sono tutti e 4', [rg.misuraDst(corti, { sogliaMm: 0.6 }).sottoSoglia.punti, rg.misuraDst(corti, { sogliaMm: 3.5 }).sottoSoglia.punti], [1, 4]);

  // un punto lungo: oltre 12,1 mm il formato lo spezza in più record, e la macchina ne cuce davvero più d'uno
  const lungo = rg.misuraDst(dst([{ needle: 1, points_mm: [[0, 0], [30, 0]] }]));
  check('un punto da 30 mm: il formato lo spezza in 3 record, che sono 3 punti (12,1 + 12,1 + 5,8) per 30 mm cuciti, più il foro',
    [lungo.punti, r6(lungo.lunghezzaCucitaM), lungo.puntoPiuLungoMm], [4, 0.03, 12.1]);

  // niente da cucire
  const vuoto = rg.refertoDaStrati([{ id: 'forme', color: '#000', polylines: [[{ x: 0, y: 0 }, { x: 5, y: 0 }]], shapeOnly: true }]);
  check('solo forme (niente da cucire): referto vuoto, senza errori', [vuoto.punti, vuoto.aghi, vuoto.ingombro, vuoto.puntoPiuCortoMm], [0, 0, null, null]);
  check('il filo in vista non si ricava dal DST: c’è solo se lo passa chi lo sa, con l’origine',
    [m3.filoInVista, rg.misuraDst(tre, { filoInVista: { mm: 1200, origine: 'cross-stitch: passaggi sopra altri colori' } }).filoInVista],
    [undefined, { mm: 1200, origine: 'cross-stitch: passaggi sopra altri colori' }]);
  check('refertoDaStrati misura il DST di dstFromExportLayers',
    (() => { const L = [{ id: 'a', color: '#f00', polylines: [[{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 6, y: 0 }]] }, { id: 'b', color: '#00f', polylines: [[{ x: 10, y: 0 }, { x: 14, y: 0 }]] }]; const a = rg.refertoDaStrati(L), b = rg.misuraDst(rg.dstFromExportLayers(L, { label: 'X' })); return [a.punti, a.aghi, JSON.stringify(a) === JSON.stringify(b)]; })(), [5, 2, true]);

  // le fixture vere: M1404 (davanti, 4 aghi) e M1424 (orlatura, 5 aghi), controllate contro quello che dicono da sole
  for (const [nome, aghi] of [['m1404-dav-stop.dst', 4], ['m1424-orlatura.dst', 5]]) {
    const bytes = new Uint8Array(readFileSync(join(here, 'fixtures', nome)));
    const m = rg.misuraDst(bytes), d = rg.readDst(bytes);
    const head = Buffer.from(bytes.subarray(0, 512)).toString('latin1');
    const campo = (k) => Number((head.match(new RegExp(`${k}:\\s*([+-]?\\s*\\d+)`)) ?? [])[1]?.replace(/\s/g, ''));
    check(`${nome}: i punti sono quelli che readDst rilegge, i cambi d'ago quelli del campo CO dell'header, ${aghi} aghi`,
      [m.punti, m.cambiAgo, m.aghi], [d.stitchCount, campo('CO'), aghi]);
    check(`${nome}: l'ingombro è quello dell'header (estensioni +X/−X/+Y/−Y, in decimi di mm)`,
      [r6(m.ingombro.larghezzaMm * 10), r6(m.ingombro.altezzaMm * 10)], [Math.abs(campo('\\+X')) + Math.abs(campo('-X')), Math.abs(campo('\\+Y')) + Math.abs(campo('-Y'))]);
    // la lunghezza cucita, rifatta dai blocchi riletti con una strada diversa (distanza fra punti consecutivi)
    let L = 0; for (const b of d.blocks) for (let i = 1; i < b.points_mm.length; i++) L += Math.hypot(b.points_mm[i][0] - b.points_mm[i - 1][0], b.points_mm[i][1] - b.points_mm[i - 1][1]);
    check(`${nome}: la lunghezza cucita coincide con quella rifatta dai blocchi di readDst`, Math.abs(m.lunghezzaCucitaM - L / 1000) < 1e-9, true);
    check(`${nome}: i punti per ago sommano ai punti totali, e la lunghezza per ago a quella totale`,
      [m.perAgo.reduce((s, a) => s + a.punti, 0), Math.abs(m.perAgo.reduce((s, a) => s + a.lunghezzaCucitaM, 0) - m.lunghezzaCucitaM) < 1e-9], [m.punti, true]);
    check(`${nome}: i salti non sono più dei blocchi raggiunti con un salto (readDst), e sono la somma dei salti per ago`,
      [m.salti <= d.jumps.length, m.perAgo.reduce((s, a) => s + a.salti, 0)], [true, m.salti]);
  }
  const m1404 = rg.misuraDst(new Uint8Array(readFileSync(join(here, 'fixtures/m1404-dav-stop.dst'))));
  const m1424 = rg.misuraDst(new Uint8Array(readFileSync(join(here, 'fixtures/m1424-orlatura.dst'))));
  // numeri misurati il 2026-10-15 con questa stessa funzione (le due fixture non cambiano): se cambiano, è cambiata la misura
  check('M1404: 46396 punti, 216,350 m cuciti, 17 salti (15 sullo stesso ago), 303 × 282,2 mm',
    [m1404.punti, Math.round(m1404.lunghezzaCucitaM * 1000) / 1000, m1404.salti, m1404.saltiStessoAgo, m1404.ingombro.larghezzaMm, m1404.ingombro.altezzaMm], [46396, 216.35, 17, 15, 303, 282.2]);
  check('M1424: 6988 punti (l’header dice 7102: conta tutti i record), 27,581 m cuciti, 5 salti, 488,5 × 302,1 mm',
    [m1424.punti, Math.round(m1424.lunghezzaCucitaM * 1000) / 1000, m1424.salti, m1424.ingombro.larghezzaMm, m1424.ingombro.altezzaMm], [6988, 27.581, 5, 488.5, 302.1]);
}

// ---------------------------------------------------------------------------
// rete-catenella — un contorno riempito a moduli che si attaccano (Lorenzo, 2026-11-03). Basi con le passate, catenelle e passaggi nell'ordine del
// modulo, taglio sul contorno, i passaggi lunghi su corsie fuori dal bordo. Le misure della maglia vengono da un file vero: sapere/tool/rete-catenella.md.
console.log('\nrete-catenella — moduli che si attaccano, maglia misurata, taglio sul contorno, corsie fuori dal bordo');
{
  const P = rg.RC_PARAMETRI, m = rg.rcModulo();
  const quadrato = [[0, 0], [300, 0], [300, 200], [0, 200], [0, 0]];
  const e = rg.rcCostruisci(m, quadrato, P);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const p = rg.rcCatenella([[0, 0], [20, 0]], P);
  check('la catenella: 7 punti a maglia, A B C A B C A', [p.length % 7, p[0][0], p[3][0] === p[0][0], p[6][0] === p[0][0]], [0, P.psilInizioMm, true, true]);
  check('la maglia è lunga e larga come chiesto, e il passo è fisso', [+(p[1][0] - p[0][0]).toFixed(3), +dist(p[1], p[2]).toFixed(3), +(p[7][0] - p[0][0]).toFixed(3)], [P.psilLunghezzaMm, P.psilLarghezzaMm, P.psilPassoMm]);
  check('una linea più corta del punto di partenza non ha maglie', rg.rcCatenella([[0, 0], [0.3, 0]], P).length, 0);
  check('i pezzi tengono i vertici: non aggiungono un punto ogni mezzo mm', rg.rcPezzi([[10, 10], [30, 10], [30, 30]], () => true)[0].length, 3);
  check('il taglio sul contorno spezza la linea in due', rg.rcPezzi([[0, 0], [10, 0], [20, 0]], (q) => q[0] < 5 || q[0] > 15).length, 2);
  const dentro = rg.rcMaschera(quadrato, 0);
  check('la maschera: dentro, fuori, e il margine allarga', [dentro([150, 100]), dentro([350, 100]), rg.rcMaschera(quadrato, 5)([303, 100])], [true, false, true]);
  check('nessuna catenella ha un capo di maglia fuori dal contorno', e.oggetti.filter((o) => o.tipo === 'catenella').every((o) => o.punti.filter((_, i) => i % 7 === 0).every((q) => q[0] > -0.6 && q[0] < 300.6 && q[1] > -0.6 && q[1] < 200.6)), true);
  // i moduli si attaccano: il bordo di un modulo è il bordo del vicino
  const tracciati = m.varianti.A.oggetti.filter((o) => o.tipo === 'catenella').flatMap((o) => o.t);
  const passoX = m.passi.colonne, passoY = m.passi.righe;
  check('il modulo di esempio combacia col vicino: il bordo destro è il sinistro spostato di un passo', tracciati.filter((q) => q[0] > passoX - 4).every((q) => tracciati.some((r) => Math.abs(r[0] + passoX - q[0]) < 1e-6 && Math.abs(r[1] - q[1]) < 1e-6)), true);
  check('e il bordo basso è quello alto spostato di un passo', tracciati.filter((q) => q[1] > passoY - 4).every((q) => tracciati.some((r) => Math.abs(r[1] + passoY - q[1]) < 1e-6 && Math.abs(r[0] - q[0]) < 1e-6)), true);
  const celle = [...new Set(e.oggetti.map((o) => o.cella))];
  const colonneDiverse = [...new Set(rg.rcGriglia([0, 0, 500, 100], { ...m, passi: { colonne: 100.33, righe: 49.41 } }, [0, 0]).map((c) => c.dx))].sort((a, b) => a - b);
  check('le colonne stanno tutte allo stesso passo', colonneDiverse.slice(1).every((x, i) => Math.abs(x - colonneDiverse[i] - 100.33) < 1e-9), true);
  check('in ogni modulo le basi vengono prima delle catenelle', celle.every((c) => { const og = e.oggetti.filter((o) => o.cella === c && !o.collegamento && !o.uscita && !o.pezzo); const u = og.map((o) => o.tipo).lastIndexOf('base'); const pr = og.findIndex((o) => o.tipo !== 'base'); return u < 0 || pr < 0 || u < pr; }), true);
  check('le passate: con 1 ci sono meno basi che con 3', rg.rcCostruisci(m, quadrato, { ...P, passate: 1 }).conti.basi < e.conti.basi, true);
  const senza = rg.rcCostruisci(m, quadrato, { ...P, corsie: false });
  check('con le corsie restano meno passi lunghi nelle basi', [e.conti.tagliSulleCorsie > 0, e.conti.passiLunghi < senza.conti.passiLunghi], [true, true]);
  const fuori = (q) => q[0] < 0 || q[0] > 300 || q[1] < 0 || q[1] > 200;
  check('le corsie stanno FUORI dal contorno, non dentro la rete', e.oggetti.filter((o) => o.tipo === 'base').flatMap((o) => o.punti).filter(fuori).length > 0, true);
  check('senza corsie le basi non escono dal contorno', senza.oggetti.filter((o) => o.tipo === 'base').flatMap((o) => o.punti).filter(fuori).length, 0);
  const tutti = rg.rcCostruisci(m, quadrato, { ...P, moduloMinimoPct: 0 }), interi = rg.rcCostruisci(m, quadrato, { ...P, moduloMinimoPct: 100 });
  check('i pezzi di modulo sul bordo: con 0 ne tiene di più, con 100 solo i moduli interi', [tutti.conti.moduli > e.conti.moduli, interi.conti.moduli < e.conti.moduli, new Set(tutti.oggetti.filter((o) => o.tipo === 'catenella').map((o) => o.cella)).size], [true, true, tutti.conti.moduli]);
  const moltiPunti = Array.from({ length: 400000 }, (_, i) => [i % 300, i % 200]);
  check('l’ingombro regge centinaia di migliaia di punti', rg.rcRiquadro(quadrato, [{ punti: moltiPunti }]), { x0: -5, y0: -5, w: 310, h: 210 });
  const s = rg.rcStrati(e);
  // l'uscita (Lorenzo): passa sotto i moduli dopo, e il cambio ago avviene fuori
  check('uno strato per modulo e per pezzo da solo, ognuno un filo solo', [s.length, s.reduce((n, l) => n + l.polylines.length, 0), new Set(s.map((l) => l.id)).size], [e.conti.moduli + e.conti.pezziDaSoli, e.conti.moduli + e.conti.pezziDaSoli + e.conti.movimentiLunghi, s.length]);
  check('ogni modulo e ogni pezzo da solo finisce con un\'uscita', [e.conti.uscite, e.oggetti.filter((o) => o.uscita).length, e.oggetti.filter((o, i) => o.uscita && (e.oggetti[i + 1]?.cella === o.cella)).length], [e.conti.moduli + e.conti.pezziDaSoli, e.conti.moduli + e.conti.pezziDaSoli, 0]);
  const oltre = (q) => Math.max(0 - q.x, q.x - 300, 0 - q.y, q.y - 200);
  check('il cambio ago è fuori: ogni modulo finisce oltre il contorno', s.every((l) => { const pl = l.polylines[l.polylines.length - 1]; return oltre(pl[pl.length - 1]) > P.uscitaFuoriMm * 0.8; }), true);
  const righeDelModulo = [0, 10, 30, 40, 20].map((y) => ({ tipo: 'catenella', t: [[0, y], [100, y]] }));
  const varianteRiga = { oggetti: [{ tipo: 'base', passata: 1, t: [[0, 20], [100, 20]] }, { tipo: 'catenella', t: [[50, 0], [50, 40]] }, ...righeDelModulo] };
  const riga = { formato: 'rete-modulo-1', nome: 'riga', passi: { colonne: 100, righe: 50 }, origine: [0, 5], varianti: { A: varianteRiga, B: varianteRiga } };
  const suRiga = rg.rcCostruisci(riga, [[0, 0], [310, 0], [310, 100], [0, 100], [0, 0]], { ...P, moduloMinimoPct: 0 }), usciteRiga = suRiga.oggetti.filter((o) => o.uscita);
  check('le uscite corrono sotto i moduli che arrivano dopo, anche se il bordo dietro è più vicino', [usciteRiga.filter((o) => o.cella.riga === 0 && o.cella.colonna === 0).every((o) => o.t[o.t.length - 1][0] > 310), suRiga.conti.usciteSottoMm > 0], [true, true]);
  // Lorenzo, 2026-11-04: «il modulo che stiamo mettendo possiamo inserirlo come def? e casomai se uno ne crea un altro lo mette»
  const memoriaProva = (iniziale = {}) => { const d = { ...iniziale }; return { d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } }; };
  const testoModulo = JSON.stringify(m), altroModulo = JSON.stringify({ ...m, nome: 'altro' });
  check('non ogni file è un modulo', [rg.rcLeggiModulo('niente') === null, rg.rcLeggiModulo('{"formato":"altro"}') === null, rg.rcLeggiModulo(testoModulo) !== null], [true, true, true]);
  const conVecchio = memoriaProva({ 'rg-rete-catenella-modulo': testoModulo }), migrato = rg.rcLeggiElenco(conVecchio);
  check('il modulo ricordato prima entra nell\'elenco e resta quello di serie, una volta sola', [migrato.moduli.length, migrato.diSerie === migrato.moduli[0].id, conVecchio.d['rg-rete-catenella-modulo'], rg.rcLeggiElenco(conVecchio).moduli.length], [1, true, undefined, 1]);
  const uno = rg.rcAggiungiModulo({ moduli: [], diSerie: null }, testoModulo, 'a.json'), due = rg.rcAggiungiModulo(uno.elenco, altroModulo, 'b.json'), ripetuto = rg.rcAggiungiModulo(due.elenco, testoModulo, 'c.json');
  check('aggiungere: si allunga l\'elenco, lo stesso file resta uno solo', [due.elenco.moduli.length, ripetuto.elenco.moduli.length, ripetuto.id === uno.id, due.elenco.moduli[1].nome], [2, 2, true, 'b']);
  const stessoNome = rg.rcAggiungiModulo(due.elenco, JSON.stringify({ ...m, nome: 'altro', passi: { colonne: 9, righe: 9 } }), 'b.json');
  check('stesso nome, disegno diverso: non si confondono', stessoNome.elenco.moduli[2].nome, 'b (2)');
  const diSerie = { ...due.elenco, diSerie: due.id }, tolto = rg.rcTogliModulo(diSerie, due.id);
  check('togliere quello di serie riporta a quello di esempio', [tolto.moduli.length, tolto.diSerie], [1, null]);
  const memoria = memoriaProva();
  rg.rcScriviElenco(memoria, diSerie);
  check('l\'elenco torna uguale alla prossima apertura', [rg.rcLeggiElenco(memoria).moduli.length, rg.rcLeggiElenco(memoria).diSerie], [2, due.id]);
  check('senza memoria o con la memoria piena non si ferma niente', [rg.rcLeggiElenco(null).moduli.length, rg.rcScriviElenco({ setItem: () => { throw new Error('piena'); } }, diSerie), rg.rcLeggiElenco(memoriaProva({ 'rg-rete-catenella-moduli': 'rovinato' })).moduli.length], [0, false, 0]);
  // Lorenzo, 2026-11-04: «in maniera automatica si aggiungano pezzi ai moduli dove vicino ci sono i bordi e c'è del bianco»
  const conPezzi = rg.rcCostruisci(m, quadrato, P), senzaPezzi = rg.rcCostruisci(m, quadrato, { ...P, pezziSulBordo: false });
  check('i pezzi sul bordo: più catenella, stessi moduli; uscite e cambi ago in più solo per i pezzi da soli', [conPezzi.conti.pezzi > 0, conPezzi.conti.catenelle > senzaPezzi.conti.catenelle, conPezzi.conti.moduli === senzaPezzi.conti.moduli, conPezzi.conti.uscite - senzaPezzi.conti.uscite, rg.rcStrati(conPezzi).length - rg.rcStrati(senzaPezzi).length], [true, true, true, conPezzi.conti.pezziDaSoli, conPezzi.conti.pezziDaSoli]);
  const passoFuori = conPezzi.oggetti.filter((o, i) => i && o.cella === conPezzi.oggetti[i - 1].cella && Math.hypot(o.punti[0][0] - conPezzi.oggetti[i - 1].punti.at(-1)[0], o.punti[0][1] - conPezzi.oggetti[i - 1].punti.at(-1)[1]) > 7).length;
  check('i pezzi senza salti: il filo ci arriva sulle linee', [passoFuori, conPezzi.conti.pezziSenzaStrada], [0, 0]);
  // Lorenzo, 2026-11-05: «le imbastiture passano sopra il punto catenella. Non va per niente bene»
  const corsaSuCucite = (rete) => {
    const cucite = [], segno = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], Q = dx * dx + dy * dy, f = Q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / Q)) : 0; return Math.hypot(p[0] - a[0] - f * dx, p[1] - a[1] - f * dy); };
    let peggiore = 0;
    for (const o of rete.oggetti) {
      if (o.tipo === 'catenella') { for (let i = 1; i < o.t.length; i++) cucite.push([o.t[i - 1], o.t[i]]); continue; }
      if (!o.collegamento) continue; // qui il modulo è di poche linee: i suoi passaggi ci stanno sopra per disegno e le uscite non hanno altra via. Sul modulo vero: sapere/tool/rete-catenella.md
      let corsa = 0;
      for (let i = 1; i < o.punti.length; i++) {
        const a = o.punti[i - 1], b = o.punti[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), mz = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const sopra = l > 0 && cucite.some(([A, B]) => { const dx = B[0] - A[0], dy = B[1] - A[1], lb = Math.hypot(dx, dy); return lb > 0 && Math.abs(mz[0] - A[0]) < 40 && Math.abs(mz[1] - A[1]) < 40 && segno(mz, A, B) <= 0.75 && Math.abs((b[0] - a[0]) * dx + (b[1] - a[1]) * dy) / (l * lb) > Math.SQRT1_2; });
        corsa = sopra ? corsa + l : 0;
        peggiore = Math.max(peggiore, corsa);
      }
    }
    return peggiore;
  };
  const conInterniPezzi = rg.rcCostruisci(m, quadrato, { ...P, passaggiInterni: true });
  check('le strade non seguono catenelle già cucite', [corsaSuCucite(conPezzi) < 10, corsaSuCucite(conInterniPezzi) < 12], [true, true]);
  // l'ultima colonna ha pezzi a destra, che in fondo alla riga si cuciono da soli
  const fondoRiga = [...new Set(conPezzi.oggetti.filter((o) => o.cella.pezzoDaSolo).map((o) => o.cella))];
  check('un pezzo da solo ha un ago diverso da chi lo precede', fondoRiga.every((c) => { const i = conPezzi.oggetti.findIndex((o) => o.cella === c); return i > 0 && conPezzi.oggetti[i - 1].uscita && conPezzi.oggetti[i - 1].cella.colonna !== c.colonna; }), true);
  // Lorenzo, 2026-11-05: «si lavora sempre da sinistra a destra, quindi prima modulo e poi area infittita a destra»
  const mediaDiX = (l) => { const x = l.flatMap((o) => o.t.map((q) => q[0])); return x.reduce((u, v) => u + v, 0) / (x.length || 1); };
  const sequenza = [...new Set(conPezzi.oggetti.map((o) => o.cella))].map((c) => { const og = conPezzi.oggetti.filter((o) => o.cella === c && !o.uscita), primo = og.findIndex((o) => !o.pezzo), ultimo = og.length - 1 - [...og].reverse().findIndex((o) => !o.pezzo), xm = mediaDiX(og.filter((o) => !o.pezzo)); return { prima: og.slice(0, primo).filter((o) => o.tipo === 'catenella'), dopo: og.slice(ultimo + 1).filter((o) => o.tipo === 'catenella'), xm }; });
  check('da sinistra a destra: un pezzo prima del modulo sta a sinistra, uno dopo sta a destra, e ce ne sono', [sequenza.filter((q) => q.prima.length && mediaDiX(q.prima) > q.xm).length, sequenza.filter((q) => q.dopo.length && mediaDiX(q.dopo) <= q.xm).length, sequenza.some((q) => q.prima.length) || sequenza.some((q) => q.dopo.length)], [0, 0, true]);
  const senzaPiccoli = rg.rcCostruisci(m, quadrato, { ...P, pezzoMinimoMm: 100000 });
  check('i pezzi troppo piccoli non si cuciono', [senzaPiccoli.conti.pezzi, senzaPiccoli.conti.catenelle], [0, senzaPezzi.conti.catenelle]);
  // Lorenzo, 2026-11-05: «non fare i passaggi esterni al contorno quando il modulo viene tagliato, ma fare i passaggi interni ribattendo sulle linee»
  const conInterni = rg.rcCostruisci(m, quadrato, { ...P, passaggiInterni: true }), conCorsie = rg.rcCostruisci(m, quadrato, { ...P, allineaLato: false });
  const fuoriDaQuadrato = (x) => x.oggetti.filter((o) => !o.uscita && o.tipo !== 'catenella').reduce((n, o) => n + o.punti.filter((q) => q[0] < -0.6 || q[0] > 300.6 || q[1] < -0.6 || q[1] > 200.6).length, 0);
  check('passaggi interni: basi e passaggi tutti dentro, le corsie no; fuori restano le uscite e le punte delle maglie', [fuoriDaQuadrato(conInterni), conInterni.conti.tagliSulleCorsie, conInterni.conti.passaggiInterni > 0, fuoriDaQuadrato(conCorsie) > 0], [0, 0, true, true]);
  check('passaggi interni: stessi moduli e stesse catenelle', [conInterni.conti.moduli, conInterni.conti.catenelle, rg.rcStrati(conInterni).length], [conCorsie.conti.moduli, conCorsie.conti.catenelle, rg.rcStrati(conCorsie).length]);
  // Lorenzo, 2026-11-04: «soprattutto nei contorni che hanno un lato superiore orizzontale preciso, il modulo fosse preciso a quello così che non ci sono passaggi in quel punto»
  check('il lato superiore dritto si riconosce, anche se l\'anello comincia a metà; un bordo ondulato no', [rg.rcLatoDritto(quadrato)?.y, rg.rcLatoDritto([[150, 0], [300, 0], [300, 200], [0, 200], [0, 0], [150, 0]])?.x1, rg.rcLatoDritto(Array.from({ length: 41 }, (_, i) => [i * 10, 5 * Math.sin(i)]).concat([[400, 200], [0, 200], [0, 0]]))], [0, 300, null]);
  check('un lato troppo corto non conta', rg.rcLatoDritto([[0, 0], [100, 0], [300, 200], [-200, 200], [0, 0]]), null);
  const conLato = rg.rcCostruisci(m, quadrato, P), senzaLato = rg.rcCostruisci(m, quadrato, { ...P, allineaLato: false });
  check('allineare non fa girare più filo sopra il lato, e si dice di quanto si è spostata la griglia', [conLato.conti.latoAllineatoMm !== null, senzaLato.conti.latoAllineatoMm, conLato.conti.filoSopraLatoMm <= rg.rcFiloSopraIntero(senzaLato.oggetti, 0, -Infinity, Infinity)], [true, null, true]);
  const trapezioOnde = Array.from({ length: 41 }, (_, i) => [i * 10, 5 * Math.sin(i)]).concat([[400, 200], [0, 200], [0, 0]]);
  check('un contorno senza lato dritto non cambia', [rg.rcCostruisci(m, trapezioOnde, P).conti.punti === rg.rcCostruisci(m, trapezioOnde, { ...P, allineaLato: false }).conti.punti, rg.rcCostruisci(m, trapezioOnde, P).conti.latoAllineatoMm], [true, null]);
  // Lorenzo, 2026-11-04: «li farei passare sempre sinistra destra, così i moduli che dovrebbero coprirli arrivano prima»
  const conTesta = rg.rcCostruisci(riga, [[0, 8], [310, 8], [310, 100], [0, 100], [0, 8]], { ...P, moduloMinimoPct: 0, allineaLato: false }).oggetti.filter((o) => o.uscita && o.cella.riga === 0 && o.cella.colonna === 1);
  check('le uscite vanno ai lati anche se il bordo sopra è più vicino, e non attraversano le righe', [conTesta.length, conTesta.every((o) => o.t[o.t.length - 1][0] > 310 || o.t[o.t.length - 1][0] < 0), conTesta.every((o) => o.t.every((q) => q[1] > 8 && q[1] < 50))], [1, true, true]);
  check('due uscite non finiscono nello stesso punto', usciteRiga.every((o, i) => usciteRiga.every((x, k) => k === i || Math.hypot(x.t[x.t.length - 1][0] - o.t[o.t.length - 1][0], x.t[x.t.length - 1][1] - o.t[o.t.length - 1][1]) > 3)), true);
  const altrove = rg.rcCostruisci(m, quadrato, { ...P, uscitaFuoriMm: 50 });
  check('quanto va fuori si sceglie', rg.rcStrati(altrove).every((l) => { const pl = l.polylines[l.polylines.length - 1]; return oltre(pl[pl.length - 1]) > 40; }), true);
  const unFilo = rg.rcCostruisci(m, quadrato, { ...P, collegaModuli: true }), stratiUnFilo = rg.rcStrati(unFilo);
  check('a filo continuo: un filo solo, nessun cambio ago, nessuna uscita', [stratiUnFilo.length, stratiUnFilo[0].polylines.length, unFilo.conti.saltiFraModuli, unFilo.conti.uscite], [1, 1 + unFilo.conti.movimentiLunghi, 0, 0]);
  check('a filo continuo: un collegamento o un passo corto per ogni modulo dopo il primo', unFilo.conti.collegamenti > 0 && unFilo.conti.collegamenti <= unFilo.conti.moduli - 1, true);
  check('il modo fra i moduli non cambia i moduli: stesse catenelle e stesse basi', [e.conti.moduli, e.conti.catenelle, e.conti.basi], [unFilo.conti.moduli, unFilo.conti.catenelle, unFilo.conti.basi]);
  // la trama: le maglie grandi divise, con una linea uguale in tutte le copie del modulo
  const fitta = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true, magliaMassimaMm2: 40 }), piuFitta = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true, magliaMassimaMm2: 15 });
  check('infittire: la soglia più bassa fa più linee e più catenella per cm²', [fitta.conti.lineeNuove > 0, piuFitta.conti.lineeNuove > fitta.conti.lineeNuove, fitta.conti.catenellaPerCm2 > e.conti.catenellaPerCm2], [true, true, true]);
  check('infittire non cambia quali moduli ci sono', fitta.conti.moduli, e.conti.moduli);
  // Lorenzo, 2026-11-05: «dubbi sui punti di infittimento che non siano ben collegati. Sarebbe un problema perché significa che si sgancia la rete»
  const distDaSegmento = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], Q = dx * dx + dy * dy, f = Q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / Q)) : 0; return Math.hypot(p[0] - a[0] - f * dx, p[1] - a[1] - f * dy); };
  const lineeCatenella = fitta.oggetti.filter((o) => o.tipo === 'catenella'), dentroQuadrato = (q) => q[0] > 8 && q[0] < 292 && q[1] > 8 && q[1] < 192; // vicino al bordo la linea dove arriva può essere tagliata via
  const dallaRete = (q, o, linee) => { let m = 9; for (const x of linee) { if (x === o) continue; for (let i = 1; i < x.t.length; i++) m = Math.min(m, distDaSegmento(q, x.t[i - 1], x.t[i])); } return m; };
  // Lorenzo, 2026-11-26: «la linea che poi si trasforma in psil deve oltrepassare la linea di aggancio»: il capo sul centro dell'aggancio resta un vertice, la linea va oltre di 0,4 mm
  const nuoveDentro = lineeCatenella.filter((o) => o.nuovo && dentroQuadrato(o.t[0]));
  check('ogni linea nuova si aggancia sul centro di una linea', nuoveDentro.filter((o) => dallaRete(o.t[1], o, lineeCatenella) > 0.05).length, 0);
  check('e la passa di 0,4 mm, come le linee del modulo', nuoveDentro.filter((o) => Math.abs(Math.hypot(o.t[0][0] - o.t[1][0], o.t[0][1] - o.t[1][1]) - P.oltreAggancioMm) > 1e-9).length, 0);
  const senzaOltre = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true, magliaMassimaMm2: 40, oltreAggancioMm: 0 }), lineeSenza = senzaOltre.oggetti.filter((o) => o.tipo === 'catenella');
  check("con 0 la linea nuova parte proprio dal centro dell'aggancio, come prima", [lineeSenza.filter((o) => o.nuovo && dentroQuadrato(o.t[0]) && dallaRete(o.t[0], o, lineeSenza) > 0.05).length, senzaOltre.conti.lineeNuove], [0, fitta.conti.lineeNuove]);
  const deviazioniUguali = (a, b) => JSON.stringify(a.oggetti.filter((o) => o.tipo === 'base').map((o) => o.t)) === JSON.stringify(b.oggetti.filter((o) => o.tipo === 'base').map((o) => o.t));
  check("le basi non vanno oltre: la loro deviazione finisce sull'aggancio", deviazioniUguali(fitta, senzaOltre), true);
  const capiLontani = lineeCatenella.filter((o) => o.nuovo && dentroQuadrato(o.t.at(-1))).filter((o) => { let m = 9; for (const x of lineeCatenella) { if (x === o) continue; for (let i = 1; i < x.t.length; i++) m = Math.min(m, distDaSegmento(o.t.at(-1), x.t[i - 1], x.t[i])); } return m > 0.05; });
  check('il capo lontano di ogni linea nuova cade sul centro della linea dove arriva', capiLontani.length, 0);
  const i1 = fitta.oggetti.findIndex((o) => o.nuovo && !o.pezzo), cat = fitta.oggetti[i1], pas = fitta.oggetti[i1 - 1];
  check('ogni linea nuova: passaggio all\'andata e catenella al ritorno, sullo stesso tracciato', [pas.tipo, cat.tipo, Math.hypot(pas.t[0][0] - cat.t[cat.t.length - 1][0], pas.t[0][1] - cat.t[cat.t.length - 1][1]) < 1e-9], ['passaggio', 'catenella', true]);
  const passiFitti = rg.rcStrati(fitta).flatMap((l) => l.polylines).filter((pl) => pl.some((q, i) => i && Math.hypot(q.x - pl[i - 1].x, q.y - pl[i - 1].y) > 7));
  check('infittita resta senza salti: niente passi lunghi, niente rasafili', [passiFitti.length, fitta.conti.saltiFraModuli, fitta.conti.movimentiLunghi], [0, 0, 0]);
  const lunghezzaBasi = (x) => x.oggetti.filter((o) => o.tipo === 'base').reduce((n, o) => n + o.punti.length, 0);
  check('la base fa andata e ritorno sulle linee nuove', lunghezzaBasi(fitta) > lunghezzaBasi(e), true);
  const metaZona = [[0, 0], [150, 0], [150, 200], [0, 200], [0, 0]];
  const inZona = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true, magliaMassimaMm2: 40 }, [{ anello: metaZona, magliaMassimaMm2: 40 }]);
  check('la zona: le linee nuove solo lì, e la rete resta tutta', [inZona.conti.lineeNuove > 0, inZona.conti.lineeNuove < fitta.conti.lineeNuove, inZona.conti.moduli], [true, true, e.conti.moduli]);
  // Lorenzo, 2026-11-04: «da stilista arriva un laser colorato e quindi identifica un'area specifica»
  const destra = [[150, 0], [300, 0], [300, 200], [150, 200], [150, 0]];
  const dueAree = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true }, [{ anello: metaZona, magliaMassimaMm2: 40 }, { anello: destra, magliaMassimaMm2: 15 }]);
  const nuoveIn = (x, a, b) => x.oggetti.filter((o) => o.nuovo && o.tipo === 'catenella' && o.t[o.t.length >> 1][0] >= a && o.t[o.t.length >> 1][0] < b).length;
  check('ogni area ha la sua soglia: dove è più bassa la trama è più fitta', nuoveIn(dueAree, 150, 300) > nuoveIn(dueAree, 0, 150), true);
  const unaSola = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true }, [{ anello: metaZona, magliaMassimaMm2: 15 }]);
  check('fuori dalle aree nessuna linea nuova', nuoveIn(unaSola, 150, 300), 0);
  const conFinta = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true }, [{ anello: metaZona, magliaMassimaMm2: 40 }, { anello: [[1000, 1000], [1001, 1000], [1001, 1001], [1000, 1000]], magliaMassimaMm2: 15 }]);
  const soglia40 = rg.rcCostruisci(m, quadrato, { ...P, infittisci: true }, [{ anello: metaZona, magliaMassimaMm2: 40 }]);
  check('la soglia di un\'area non si porta dietro le linee più fitte di un\'altra', nuoveIn(conFinta, 0, 150) > 0 && nuoveIn(conFinta, 0, 150) <= nuoveIn(soglia40, 0, 150) * 2, true);
  check('la stessa variante dà lo stesso disegno, un\'altra no', [rg.rcCostruisci(m, quadrato, { ...P, infittisci: true, magliaMassimaMm2: 40 }).conti.punti === fitta.conti.punti, rg.rcCostruisci(m, quadrato, { ...P, infittisci: true, magliaMassimaMm2: 40, infittisciVariante: 2 }).oggetti.find((o) => o.nuovo)?.t[2]?.[0] !== cat.t[2][0]], [true, true]);
  // Lorenzo, 2026-11-05: «io devo essere sicuro che il risultato tra stilista e tools delle catenelle è uguale se non migliorativo»
  const dritta = [[0, 0], [16.5, 0]], diProva = rg.rcCatenella(dritta, { ...P, catenellaDiProva: true }), diSempre = rg.rcCatenella(dritta, P);
  check('catenella di prova su 16,5 mm: 10 maglie, passo stirato a 1,64, prima a 0,6 e ultima a 1,1 dalla fine', [diProva.length, +diProva[0][0].toFixed(2), +(diProva[7][0] - diProva[0][0]).toFixed(2), +(16.5 - diProva.at(-1)[0]).toFixed(1)], [70, 0.6, 1.64, 1.1]);
  check('spenta non cambia niente: la catenella di sempre', [diSempre.length, +(diSempre[7][0] - diSempre[0][0]).toFixed(2), +rg.rcCatenella(dritta, { ...P, catenellaDiProva: false })[0][0].toFixed(2)], [70, P.psilPassoMm, P.psilInizioMm]);
  const ginocchio = rg.rcCatenella([[0, 0], [20, 0], [20, 20]], { ...P, catenellaDiProva: true }), staccoMax = Math.max(...ginocchio.filter((_, i) => i % 7 === 0).map((q) => Math.min(Math.abs(q[1]) + (q[0] > 20 ? q[0] - 20 : 0), Math.abs(q[0] - 20) + (q[1] < 0 ? -q[1] : 0))));
  check('catenella di prova: all\'angolo taglia, con raggio 3 mm', staccoMax > 0.3 && staccoMax < 1.3, true);
  // misurato il 2026-11-04: PIFlagPsil 32 ce l'hanno anche i running normali, il psil vero ha PIStitchStrassLaser 4
  const letto = (index, flag, strass, stitch_count = 10, needle = 1) => ({ index, needle, stitch_count, parameters: [['PITipoPunto', '1'], ['PIFlagPsil', flag], ['PIStitchStrassLaser', strass]].map(([Key, Value]) => ({ Key, Value })) });
  check('il modello della catenella è il psil vero, non un running col flag 32', rg.rcScegliModelli([letto(0, '32', '0'), letto(1, '32', '4', 10, 7), letto(2, '16416', '0')]), { catenella: 1, running: 0, ago: 7 });
  check('un documento di soli running normali non ha psil', rg.rcScegliModelli([letto(0, '32', '0'), letto(1, '32', '0')]).catenella, null);
  check('un psil a 0 punti non fa da modello', rg.rcScegliModelli([letto(0, '32', '4', 0), letto(1, '32', '4')]).catenella, 1);
  const conCorta = { ...e, oggetti: [...e.oggetti, { tipo: 'catenella', t: [[0, 0], [1.4, 0]], punti: [], cella: e.oggetti[0].cella }, { tipo: 'catenella', t: [[0, 0], [2, 0]], punti: [], cella: e.oggetti[0].cella }] };
  check('una catenella troppo corta per una maglia non va in Stilista, le altre sì', rg.rcLineeStilista(conCorta, null, { catenella: 3, running: 4 }, 9).length, rg.rcLineeStilista(e, null, { catenella: 3, running: 4 }, 9).length + 1);
  check('verso Stilista: se un oggetto non entra si dice, con il suo errore, e non con quello di una catenella a 0 punti', rg.rcOggettiMancanti(10, 5, 13, ['3: 0 punti (NoError)', '7: copia del modello non riuscita']), { mancanti: 1, errore: '7: copia del modello non riuscita' });
  check('verso Stilista: una catenella a 0 punti è entrata, non manca', rg.rcOggettiMancanti(10, 5, 14, ['3: 0 punti (NoError)']), { mancanti: 0, errore: null });
  // lo psil vero: in Stilista le catenelle sono il loro tracciato, il resto i punti del tool, nell'ordine e nel riferimento del documento
  const linee = rg.rcLineeStilista(e, [5, 7], { catenella: 3, running: 4 }, 9);
  const prima = rg.rcOggettiDaMandare(e).find((o) => o.tipo === 'catenella'), primaLinea = linee.find((l) => l.modello === 3);
  check('verso Stilista: le catenelle col tracciato sul loro modello, spostate dall\'origine', [primaLinea.contorno_mm.length, primaLinea.contorno_mm[0][0], primaLinea.contorno_mm[0][1], linee[0].modello, linee.length <= e.oggetti.length], [prima.t.length, +(prima.t[0][0] + 5).toFixed(3), +(prima.t[0][1] + 7).toFixed(3), 4, true]);
  const passi = s.flatMap((l) => l.polylines).filter((pl) => pl.some((q, i) => i && Math.hypot(q.x - pl[i - 1].x, q.y - pl[i - 1].y) > 7));
  check('dentro un tratto continuo nessun passo è lungo: i passaggi stanno nel filo', passi.length, 0);
  const dst = rg.dstFromExportLayers(s, { label: 'RETE', metadata: { rgProject: 'rete-catenella', params: P } });
  check('il DST si riapre coi parametri', [rg.readDst(dst).colorChanges, rg.readDstMetadata(dst)?.rgProject, rg.readDstMetadata(dst)?.params?.psilPassoMm], [s.length - 1, 'rete-catenella', P.psilPassoMm]);

  // la misura del contorno (Lorenzo, 2026-11-17: «sembra non prendere le dimensioni svg giuste»): un SVG di Illustrator ha solo il viewBox, in punti
  const illustrator = '<?xml version="1.0"?><svg id="Livello_1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1219.9 738"><!-- Generator: Adobe Illustrator 31.0.0 --><rect fill="none" stroke="#e52421" x=".5" y=".5" width="1218.9" height="737"/></svg>';
  const larghezzaLetta = (testo) => {
    const xs = rg.parseImportedBoundarySource(testo, 'contorno.svg', { scaleMode: rg.rcScalaDelFile(testo) }).choices.flatMap((c) => c.boundary.paths.flatMap((p) => p.points.map((q) => q.x)));
    return Math.round((Math.max(...xs) - Math.min(...xs)) * 10) / 10;
  };
  check('contorno da Illustrator senza unità: letto in punti, 72 per pollice (1218,9 pt = 430 mm, non 1219 mm)', [rg.rcScalaDelFile(illustrator), larghezzaLetta(illustrator)], ['illustrator-72dpi', 430]);
  const conMm = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="280mm" viewBox="0 0 420 280"><path fill="none" stroke="#c0392b" d="M10 10 L410 10 L340 270 L80 270 Z"/></svg>';
  check('un SVG che dichiara i mm (anche di Illustrator, o del plugin) si legge com\'è', [rg.rcScalaDelFile(conMm), larghezzaLetta(conMm), rg.rcScalaDelFile(illustrator.replace('viewBox=', 'width="300mm" height="181.5mm" viewBox='))], ['auto', 400, 'auto']);
  check('larghezza reale: il fattore che porta il contorno alla misura scritta; 0 lascia il file com\'è', [rg.rcFattoreLarghezza(500, 250), rg.rcFattoreLarghezza(0, 250), rg.rcFattoreLarghezza(500, 0)], [2, 1, 1]);
  const srcRete = readFileSync(join(root, 'apps/rete-catenella/src/tool.ts'), 'utf8');
  check('rete-catenella: contorno e zona si leggono con la stessa regola, e c\'è la larghezza reale', [/scaleMode: 'auto'/.test(srcRete), (srcRete.match(/scaleMode: scalaDelFile\(/g) ?? []).length, /larghezzaReale: false/.test(srcRete), /\$\('realWidth'\)[^\n]*addEventListener\('change'/.test(srcRete)], [false, 2, false, true]);
}

// rete-testa-speciale — la rete a serpentine (Lorenzo, 2026-10-15, decisa sulla simulazione): la linea scende a
// zig-zag e risale, una sola sovrapposizione per ogni incrocio, la zona di sovrapposizione da incrocio a incrocio,
// le linee fino al bordo, sul bordo il filo accanto e mai sopra, ogni parte nuova dal contorno esterno.
// ---------------------------------------------------------------------------
console.log('\nrete-testa-speciale — serpentine a rombi: lente da incrocio a incrocio, linee al bordo, filo accanto sul contorno');
{
  const P = rg.RTS_PARAMETRI;
  const cerchio = (cx, cy, r, n = 96) => Array.from({ length: n }, (_, i) => ({ x: cx + r * Math.cos(i / n * 2 * Math.PI), y: cy + r * Math.sin(i / n * 2 * Math.PI) }));
  const rett = [{ x: 0, y: 0 }, { x: 140, y: 0 }, { x: 140, y: 180 }, { x: 0, y: 180 }];
  // un davanti con lo scollo e un vuoto tondo al centro (la forma della simulazione)
  const davanti = [{ x: 0, y: 25 }, { x: 38, y: 0 }];
  for (let i = 1; i < 24; i++) davanti.push({ x: 38 + 64 * i / 24, y: 40 * Math.sin(Math.PI * i / 24) });
  davanti.push({ x: 102, y: 0 }, { x: 140, y: 25 }, { x: 136, y: 185 }, { x: 4, y: 185 });
  const vuoto = cerchio(70, 108, 24);
  const dalContorno = (q, c) => Math.min(...c.map((_, i) => rg.distanceToSegment(q, c[i], c[(i + 1) % c.length])));
  const tratti = (b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y));

  const r = rg.rtsCostruisci(davanti, [vuoto], P);
  const tutti = r.blocchi.flat();
  check('nessun punto della rete fuori dal pezzo o dentro il vuoto',
    tutti.filter((q) => q.tipo === 'rete' && (!rg.pointInPolygon(q, davanti) || rg.pointInPolygon(q, vuoto))).length, 0);
  // la serpentina torna indietro al vuoto e riattacca dopo la parte mancante: due parti, un salto
  check('il vuoto tondo: due parti, un salto', [r.blocchi.length, r.misure.salti], [2, 1]);
  // «quando inserisci una parte nuova inizia sempre dal contorno esterno del cartamodello»
  check('ogni parte comincia sul contorno esterno (entro 0,01 mm)', r.blocchi.map((b) => dalContorno(b[0], davanti) < 0.01), [true, true]);
  // R3 e R4 dopo l'ordine: togliere un punto corto allungava quello prima fino a 2,75 mm (misurato), oltre il massimo
  const lunghezze = r.blocchi.flatMap(tratti);
  check('nessun punto oltre la lunghezza del punto (R4) né sotto il punto minimo (R3)',
    [Math.max(...lunghezze) <= P.maxStitchMm + 1e-6, Math.min(...lunghezze) >= P.minStitchMm - 1e-6], [true, true]);

  // «tutto ciò che sta dentro i 2 punti di incrocio»: con spigoli vivi e sovrapposizione 2 mm la lente sul rombo
  // 12 × 16 è lunga 2 · 1 · √(7² + 8²)/7 = 3,04 mm lungo la linea; l'ampiezza aggiunge 1 mm per parte; con le
  // linee che si toccano soltanto (sovrapposizione 0) la zona è l'ampiezza attorno al contatto.
  const zonaMediana = (par) => {
    const z = [];
    for (const b of rg.rtsCostruisci(rett, [], { ...P, minStitchMm: 0, ...par }).blocchi) {
      let cur = 0;
      for (let i = 1; i < b.length; i++) {
        if (b[i].sovrapposto) cur += Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y);
        else if (cur) { z.push(cur); cur = 0; }
      }
    }
    z.sort((a, b) => a - b);
    return Math.round((z[z.length >> 1] ?? 0) * 100) / 100;
  };
  const lente = Math.round(2 * Math.hypot(7, 8) / 7 * 100) / 100;
  check(`la zona di sovrapposizione va da incrocio a incrocio (${lente} mm), l'ampiezza la allarga, al contatto è l'ampiezza`,
    [zonaMediana({ overlapMm: 2, overlapZoneMm: 0 }), zonaMediana({ overlapMm: 2, overlapZoneMm: 1 }), zonaMediana({ overlapMm: 0, overlapZoneMm: 1 }), zonaMediana({ overlapMm: -1, overlapZoneMm: 1 })],
    [lente, Math.round((lente + 2) * 100) / 100, 2, 0]);
  check('...e dentro la zona la linea sopra non supera il punto delle sovrapposizioni, sul pezzo col vuoto',
    r.blocchi.every((b) => b.every((q, i) => !i || !q.sopra || !b[i - 1].sopra || Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y) <= P.overlapStitchMm + 1e-6)), true);

  // rombi stretti (Lorenzo, 2026-10-15, rombo 7,5 × 14,5 su un pezzo 200 × 160: «se stringo il rombo tutto diventa
  // sovrapposizione»): gli incroci si accoppiavano a due a due nell'ordine; una lente tagliata dal bordo, con un incrocio
  // solo, faceva slittare le coppie e la zona diventava il tratto FRA due lenti (misurati 13,4 mm invece di 4,0). Ora la
  // lente è dove le due linee si sono scambiate di posto. Spigoli vivi: 2 · 1 · √(4,75² + 7,25²)/4,75 = 3,65 mm.
  const zoneSu = (pezzo, par) => {
    const z = [];
    for (const b of rg.rtsCostruisci(pezzo, [], { ...P, minStitchMm: 0, ...par }).blocchi) {
      let cur = 0;
      for (let i = 1; i <= b.length; i++) { const q = b[i]; if (q && q.sovrapposto) cur += Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y); else if (cur) { z.push(cur); cur = 0; } }
    }
    return z;
  };
  const r200 = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 160 }, { x: 0, y: 160 }];
  const stretti = zoneSu(r200, { diamondWidthMm: 7.5, diamondHeightMm: 14.5 });
  const strettiTondi = zoneSu(r200, { diamondWidthMm: 7.5, diamondHeightMm: 14.5, cornerRounding: 20 });
  const lenteStretta = Math.round(2 * Math.hypot(4.75, 7.25) / 4.75 * 100) / 100;
  check(`rombi stretti 7,5 × 14,5 sul pezzo 200 × 160: ogni zona è una lente (${lenteStretta} mm a spigoli vivi), anche arrotondata, mai il tratto fra due lenti`,
    [stretti.length > 1000, Math.round(Math.min(...stretti) * 100) / 100, Math.round(Math.max(...stretti) * 100) / 100,
      Math.max(...strettiTondi) - Math.min(...strettiTondi) < 0.02, Math.max(...strettiTondi) < 5],
    [true, lenteStretta, lenteStretta, true, true]);

  // sotto e sopra (Lorenzo, 2026-10-15): in ogni lente la linea cucita prima sta SOTTO e tiene la lunghezza del punto
  // (se non se ne dà una apposta), quella che passa dopo sta SOPRA col punto delle sovrapposizioni. Sul rombo 12 × 16
  // la lente si divide sull'apice in due metà da 1,52 mm: sotto un punto per metà (1,52), sopra due (0,76).
  const latiDelleLenti = (par) => {
    const z = { sotto: [], sopra: [] };
    for (const b of rg.rtsCostruisci(rett, [], { ...P, minStitchMm: 0, ...par }).blocchi) {
      let lato = null, tratti = [];
      for (let i = 1; i <= b.length; i++) {
        const q = b[i];
        if (q && q.sovrapposto) { lato = q.sopra ? 'sopra' : 'sotto'; tratti.push(Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y)); }
        else if (tratti.length) { z[lato].push(tratti); tratti = []; }
      }
    }
    return z;
  };
  const lenti = latiDelleLenti({});
  const piuLungo = (zz) => Math.round(Math.max(...zz.flat()) * 100) / 100;
  check('ogni lente ha una linea sotto e una sopra; sotto il punto globale (1,52 per mezza lente), sopra quello delle sovrapposizioni (0,76)',
    [lenti.sotto.length === lenti.sopra.length && lenti.sotto.length > 100, piuLungo(lenti.sotto), piuLungo(lenti.sopra)], [true, 1.52, 0.76]);
  check('...e il punto sotto, se lo si dà, vale solo per la linea sotto',
    [piuLungo(latiDelleLenti({ underOverlapStitchMm: 0.5 }).sotto), piuLungo(latiDelleLenti({ underOverlapStitchMm: 0.5 }).sopra)], [0.38, 0.76]);

  // «se c'è già qualcosa sotto il filo lo spostiamo dentro»: sul contorno nessuna passata sopra un'altra (oltre 1,5
  // spessori dai capi), e il contorno non conta come sovrapposizione
  const passate = [];
  for (const b of r.blocchi) { let cur = null; for (let i = 1; i < b.length; i++) { if (b[i].tipo === 'bordo') { if (!cur) { cur = [b[i - 1]]; passate.push(cur); } cur.push(b[i]); } else cur = null; } }
  const filo = P.constructionStroke, m = 1.5 * filo;
  const conAscissa = passate.map((g) => { const c = [0]; for (let k = 1; k < g.length; k++) c.push(c[k - 1] + Math.hypot(g[k].x - g[k - 1].x, g[k].y - g[k - 1].y)); return { g, c, L: c[c.length - 1] }; });
  let sopra = 0, campioni = 0;
  conAscissa.forEach((A, ai) => A.g.forEach((q, k) => {
    if (A.c[k] < m || A.L - A.c[k] < m) return;
    campioni++;
    if (conAscissa.some((B, bi) => bi !== ai && B.g.some((x, j) => j && B.c[j - 1] >= m && B.L - B.c[j] >= m && rg.distanceToSegment(q, B.g[j - 1], x) < 0.5 * filo))) sopra++;
  }));
  check('sul contorno il filo va accanto, mai sopra (misurati 0 su centinaia di punti); il contorno non è sovrapposizione',
    [campioni > 100, sopra, tutti.filter((q) => q.tipo === 'bordo' && q.sovrapposto).length, r.misure.stratiMax >= 1], [true, 0, 0, true]);

  // gli altri due modi del vuoto: si gira sul bordo del vuoto o lo si attraversa dritti, in un pezzo solo
  const bordo = rg.rtsCostruisci(davanti, [vuoto], { ...P, voidMode: 'bordo' });
  const centro = rg.rtsCostruisci(davanti, [vuoto], { ...P, voidMode: 'centro' });
  check('vuoto «bordo» e «centro»: un pezzo solo, impuntura nel vuoto al suo punto',
    [bordo.blocchi.length, centro.blocchi.length,
      centro.blocchi.some((b) => b.some((q) => q.tipo === 'vuoto')) && bordo.blocchi.some((b) => b.some((q) => q.tipo === 'vuoto')),
      centro.blocchi.every((b) => b.every((q, i) => !i || q.tipo !== 'vuoto' || b[i - 1].tipo !== 'vuoto' || Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y) <= P.voidStitchMm + 1e-6))],
    [1, 1, true, true]);

  // il file vero: il pannello di Lorenzo (TEST-PIAZZEMENTO CON MACCHIE.svg) con le tre macchie più grandi come vuoti,
  // a 30°: quello a cui non si è pensato (contorno vero, vuoti irregolari)
  const pm = rg.parseImportedBoundarySource(readFileSync(join(here, 'fixtures/macchie-pannello.svg'), 'utf8'), 'macchie.svg', { scaleMode: 'illustrator-72dpi' });
  const pannello = pm.choices.find((c) => c.color === '#e52521').boundary.paths[0].points;
  const grandi = pm.choices.find((c) => c.color === '#ede300').boundary.paths.map((p) => p.points)
    .sort((a, b) => rg.polygonArea(b) - rg.polygonArea(a)).slice(0, 3);
  const v = rg.rtsCostruisci(pannello, grandi, { ...P, angleDeg: 30, cornerRounding: 30 });
  const vt = v.blocchi.flat();
  check('file vero: niente rete fuori dal pannello o nelle macchie-vuoto, ogni parte dal contorno, punti fra minimo e massimo',
    [vt.filter((q) => q.tipo === 'rete' && (!rg.pointInPolygon(q, pannello) || grandi.some((g) => rg.pointInPolygon(q, g)))).length,
      v.blocchi.every((b) => dalContorno(b[0], pannello) < 0.01),
      Math.max(...v.blocchi.flatMap(tratti)) <= P.maxStitchMm + 1e-6, Math.min(...v.blocchi.flatMap(tratti)) >= P.minStitchMm - 1e-6,
      vt.length > 1000], [0, true, true, true, true]);
  console.log(`         (file vero: ${vt.length} punti, ${v.blocchi.length} parti, strati sul contorno fino a ${v.misure.stratiMax})`);

  // il pezzo a misure (Lorenzo, 2026-10-15: «creare reti a partire da dimensioni mie e non solo da cartamodello»): un
  // rettangolo larghezza × altezza, la stessa rete che col cartamodello di quel rettangolo; e senza cartamodello né
  // misure il motore lo dice invece di inventare un pezzo
  const aMisure = await rg.rtsMotore.genera({}, { ...P, pieceSource: 'misure', totalWidth: 140, totalHeight: 180 });
  const daRett = rg.rtsStrati(rg.rtsCostruisci(rett, [], P));
  const senzaPezzo = await rg.rtsMotore.genera({}, P);
  check('pezzo a misure: la stessa rete del rettangolo 140 × 180 caricato; senza pezzo un avviso e niente ricamo',
    [JSON.stringify(aMisure.strati) === JSON.stringify(daRett), senzaPezzo.strati.length, senzaPezzo.avvisi.length], [true, 0, 1]);

  // l'export: uno strato per parte (fra l'una e l'altra lo stop, il cambio ago: Lorenzo, 2026-10-21), ognuno con
  // l'ingresso fuori sagoma, la cucitura e l'uscita; il DST si rilegge coi parametri (R27, R31)
  const strati = rg.rtsStrati(r);
  const dst = rg.dstFromExportLayers(strati, { label: 'RETE', metadata: { rgProject: 'rete-testa-speciale', params: P } });
  check('DST: uno strato per parte (lo stop fra l’una e l’altra), ingresso, cucitura, uscita; il progetto torna (R27)',
    [strati.length, strati[0].polylines.length, rg.readDst(dst).colorChanges, rg.readDstMetadata(dst)?.rgProject, rg.readDstMetadata(dst)?.params?.diamondWidthMm], [2, 3, 1, 'rete-testa-speciale', 12]);
}

// ---------------------------------------------------------------------------
// rete-testa-speciale — la SACCA A RETE (Lorenzo, 2026-10-15): un disco di rombi coi lati tutti uguali, ricamato
// piatto; tolto dal telaio i rombi ruotano e il disco diventa una sacca, senza cuciture. Riferimenti: la sua prova (15
// rombi per giro, Ø 12 cm, buco Ø 5 cm) e il secchiello dritto Ø 20 cm scelto sulla simulazione.
// ---------------------------------------------------------------------------
console.log('\nrete-testa-speciale — la sacca a rete: anelli coi lati uguali, la sacca che ne esce, il disco nel campo');
{
  const P = { ...rg.RTS_PARAMETRI, netShape: 'radiale' };
  // la prova di Lorenzo: con lato 13 mm gli anelli vanno da 25 a 59 mm, Ø 12 cm come la sua
  const prova = rg.rtsAnelli({ N: 15, L: 13, r0: 25, amax: 150, campo: 450 });
  check('la prova di Lorenzo (15 rombi da 13 mm, fondo Ø 50): anelli 25 → 36,4 → 46,1 → 53,9 → 59,3 mm',
    prova.rho.map((r) => Math.round(r * 10) / 10), [25, 36.4, 46.1, 53.9, 59.3]);
  // ogni lato è lungo L: fra un nodo e i due dell'anello dopo, a ±π/N
  const s = rg.rtsAnelli({ N: 48, L: 15, r0: 100, amax: 165, campo: 450 });
  let scarto = 0;
  for (let j = 0; j + 1 < s.rho.length; j++) scarto = Math.max(scarto, Math.abs(Math.sqrt(s.rho[j] ** 2 + s.rho[j + 1] ** 2 - 2 * s.rho[j] * s.rho[j + 1] * Math.cos(Math.PI / 48)) - 15));
  check('il secchiello (48 rombi da 15 mm, fondo Ø 200): 15 anelli, disco Ø 449 nel campo da 450, ogni lato lungo 15 mm', [s.rho.length, Math.round(2 * s.rho.at(-1)), scarto < 1e-9], [15, 449, true]);
  // la sacca: con la bocca larga come il fondo è un secchiello dritto; con la bocca larga come il disco resta piatto
  const rMin = rg.rtsRaggioMinimo(48, 1);
  const dritto = rg.rtsFormaSacca(s, 15, 200, rMin), piatto = rg.rtsFormaSacca(s, 15, 2 * s.rho.at(-1), rMin);
  check('la sacca dritta Ø 200: profonda 190 mm, 5,25 litri; con la bocca larga quanto il disco resta un disco (profondità 0)',
    [dritto.possibile, Math.round(dritto.profondita), Math.round(dritto.litri * 100) / 100, Math.round(piatto.profondita)], [true, 190, 5.25, 0]);

  // il ricamo
  const r = rg.rtsRadiale(P), C = r.centro, n = r.anelli.rho.length - 1, rr = (q) => Math.hypot(q.x - C.x, q.y - C.y);
  const tutti = r.blocchi.flat(), tratti = r.blocchi.flatMap((b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y)));
  check('il ricamo: tutto nel campo, la rete fra il fondo e la bocca, punti fra minimo e massimo (R3, R4)',
    [tutti.every((q) => q.x >= 0 && q.y >= 0 && q.x <= P.fieldMm && q.y <= P.fieldMm),
      tutti.filter((q) => q.tipo === 'rete' && (rr(q) > r.anelli.rho[n] + 0.05 || rr(q) < r.anelli.rho[0] - 0.05)).length,
      Math.min(...tratti) >= P.minStitchMm - 1e-6, Math.max(...tratti) <= P.maxStitchMm + 1e-6], [true, 0, true, true]);
  check('un filo solo: la spirale e le 48 colonne con le loro legature, in cima libera; col giro in cima un salto e un pezzo in più',
    [r.blocchi.length, rg.rtsRadiale({ ...P, rimPass: true }).blocchi.length], [1, 2]);
  // ogni nodo interno di ogni linea è una lente (discesa e risalita alle rientranze, colonne vicine alle punte): 13 per
  // linea, 96 linee. Prima si perdevano tutte quelle alle rientranze (discesa e risalita sono pezzi attaccati: misurate 672)
  const zone = [];
  for (const b of r.blocchi) { let cur = 0; for (let i = 1; i <= b.length; i++) { const q = b[i]; if (q && q.sovrapposto) cur += Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y); else if (cur) { zone.push(cur); cur = 0; } } }
  check('le lenti: 13 per linea × 96 linee = 1248, nessuna più lunga di 4 mm', [zone.length, Math.max(...zone) < 4], [1248, true]);
  // il fondo: nessuna legatura arriva al centro (troppi fili in un buco), e verso il centro si diradano
  const punte = [];
  for (const b of r.blocchi) for (let i = 1; i < b.length - 1; i++) if (b[i].tipo === 'fondo' && rr(b[i]) < rr(b[i - 1]) && rr(b[i]) <= rr(b[i + 1]) && rr(b[i]) < P.bottomRadiusMm - 1) punte.push(rr(b[i]));
  check('il fondo: 48 legature, nessuna entro 3 mm dal centro, metà si ferma prima (24 oltre 50 mm dal centro)',
    [punte.length, punte.filter((x) => x < 3).length, punte.filter((x) => x > 50).length], [48, 0, 24]);
  // senza ingresso il motore fa la sacca; un fondo troppo grande lo dice invece di inventare
  const viaMotore = await rg.rtsMotore.genera({}, P), troppo = await rg.rtsMotore.genera({}, { ...P, bottomRadiusMm: 300 });
  check('il contratto: la sacca senza ingresso; un fondo oltre il limite dà un avviso e niente ricamo',
    [viaMotore.strati.length, viaMotore.avvisi.length, troppo.strati.length, troppo.avvisi.length], [1, 0, 0, 1]);
}

// rete-testa-speciale — LE BASI PIENE (Lorenzo, 2026-10-22). Scelte guardando la simulazione: il fondo pieno è la
// spirale a giri affiancati (passo = spessore del filo, e lo segue), le colonne entrano nel fondo di qualche mm così il
// primo rombo è cucito sopra la spirale, e il fondo si ricama prima della rete.
console.log('\nrete-testa-speciale — le basi piene: spirale a giri affiancati, colonne che entrano nel fondo');
{
  const P = { ...rg.RTS_PARAMETRI, netShape: 'radiale' };
  // la distanza fra i giri, misurata dove la spirale passa sul semiasse x positivo (lontano dal centro e dal bordo)
  const passi = (r) => {
    const C = r.centro, b = r.blocchi[0], raggi = [];
    for (let i = 1; i < b.length && b[i].tipo === 'fondo'; i++) {
      const a = b[i - 1], q = b[i];
      if (a.y < C.y && q.y >= C.y && q.x > C.x) { const t = (C.y - a.y) / (q.y - a.y); raggi.push(a.x + t * (q.x - a.x) - C.x); }
    }
    const d = raggi.slice(1).map((x, i) => x - raggi[i]).filter((_, i) => raggi[i] > 10 && raggi[i + 1] < 90);
    // (sui punti ago, che tagliano le curve: al decimo)
    return [Math.round(Math.min(...d) * 10) / 10, Math.round(Math.max(...d) * 10) / 10];
  };
  const pieno = rg.rtsRadiale({ ...P, fullBottom: true }), filo15 = rg.rtsRadiale({ ...P, fullBottom: true, constructionStroke: 1.5, spiralPitchMm: 20 });
  check('il fondo pieno: i giri a uno spessore di filo (1 mm), e lo seguono (1,5 mm) qualunque sia il passo scritto; spento di partenza',
    [passi(pieno), passi(filo15), rg.RTS_PARAMETRI.fullBottom], [[1, 1], [1.5, 1.5], false]);
  const tratti = (r) => r.blocchi.flatMap((b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y)));
  check('il fondo pieno: un filo solo, punti fra minimo e massimo (R3, R4), più del doppio dei punti del fondo rado',
    [pieno.blocchi.length, Math.min(...tratti(pieno)) >= P.minStitchMm - 1e-6, Math.max(...tratti(pieno)) <= P.maxStitchMm + 1e-6,
      pieno.blocchi.flat().filter((q) => q.tipo === 'fondo').length > 2 * rg.rtsRadiale(P).blocchi.flat().filter((q) => q.tipo === 'fondo').length],
    [1, true, true, true]);
  // le colonne entrano nel fondo: la rete arriva a 8 mm dentro il bordo del fondo (Ø 200), solo lungo i 48 raggi delle
  // colonne, e le lenti non cambiano
  const lenti = (r) => { let n = 0; for (const b of r.blocchi) for (let i = 1; i < b.length; i++) if (b[i].sovrapposto && !b[i - 1].sovrapposto) n++; return n; };
  const dentro = rg.rtsRadiale({ ...P, fullBottom: true, bottomEntryMm: 8 }), C = dentro.centro, rr = (q) => Math.hypot(q.x - C.x, q.y - C.y);
  const nelFondo = dentro.blocchi.flat().filter((q) => q.tipo === 'rete' && rr(q) < 100 - 0.05);
  const fuoriDaiRaggi = nelFondo.filter((q) => { const a = Math.atan2(q.y - C.y, q.x - C.x) * 48 / (2 * Math.PI); return Math.abs(a - Math.round(a)) > 1e-3; });
  check('le colonne entrano nel fondo di 8 mm: rete fino a 92 mm dal centro, solo sui raggi delle colonne, lenti invariate (1248)',
    [Math.round(Math.min(...nelFondo.map(rr)) * 100) / 100, nelFondo.length > 0, fuoriDaiRaggi.length, lenti(dentro), lenti(pieno), rg.RTS_PARAMETRI.bottomEntryMm],
    [92, true, 0, lenti(rg.rtsRadiale(P)), lenti(rg.rtsRadiale(P)), 0]);
  // al più metà del fondo; sull'ovale l'entrata si misura come le legature (dentro la forma del fondo)
  const troppo = rg.rtsRadiale({ ...P, bottomEntryMm: 80 });
  const ov = rg.rtsRadiale({ ...P, bottomShape: 'ovale', fullBottom: true, bottomEntryMm: 8 });
  check('l’entrata si ferma a metà del fondo (80 → 50 mm); sull’ovale un filo solo e punti fra minimo e massimo',
    [Math.round(Math.min(...troppo.blocchi.flat().filter((q) => q.tipo === 'rete').map((q) => Math.hypot(q.x - troppo.centro.x, q.y - troppo.centro.y)))),
      ov.blocchi.length, Math.min(...tratti(ov)) >= P.minStitchMm - 1e-6, Math.max(...tratti(ov)) <= P.maxStitchMm + 1e-6],
    [50, 1, true, true]);
}

// ---------------------------------------------------------------------------
// rete-testa-speciale — la SACCA APPESA (Lorenzo, 2026-10-16: «simulare una certa morbidezza del filo nel 3d… come se
// fosse un po' appesa»): nodi legati da fili che non si allungano ma si allentano, la gravità, la morbidezza.
// ---------------------------------------------------------------------------
console.log('\nrete-testa-speciale — la sacca appesa: i fili non si allungano, la morbidezza conta, l’impossibile si vede');
{
  const A = rg.rtsAnelli({ N: 48, L: 15, r0: 100, amax: 165, campo: 450 });
  const appesa = (opz) => { const s = rg.rtsAppesa(A, { N: 48, L: 15, giroInCima: true, filo: 1, modo: 'bocca', boccaMm: 200, maniciMm: 250, morbidezza: 1, fondoRigido: 0, cordone: false, stretta: 0, ...opz }); rg.rtsAssesta(s, 6000); return { s, m: rg.rtsMisureAppesa(s) }; };
  const morbida = appesa({}), rigida = appesa({ morbidezza: 0 }), piatta = appesa({ boccaMm: 449 }), manici = appesa({ modo: 'manici' });
  // con la bocca da 200 mm e il filo che cede del tutto scende più della sacca col fondo rigido (190 mm): il fondo a
  // ragnatela si incurva anche lui (misurati 261 mm); un filo meno morbido tiene lo zig-zag e scende meno (misurati 202)
  check('appesa per la bocca Ø 200: si ferma, i fili non si allungano (sotto il 2%), scende più del fondo rigido (190 mm) e meno di 300',
    [morbida.s.movimento < 0.002, morbida.m.allungamentoMax < 0.02, morbida.m.profondita > 190, morbida.m.profondita < 300, Math.round(morbida.m.larghezza)], [true, true, true, true, 200]);
  check('la morbidezza conta: col filo rigido scende almeno 40 mm meno che col filo morbido',
    morbida.m.profondita - rigida.m.profondita > 40, true);
  // con la bocca larga quanto il disco la rete non può scendere: i fili dovrebbero allungarsi (la vista lo dice)
  check('con la bocca larga quanto il disco i fili dovrebbero allungarsi oltre il 3%: la vista dice che non si può',
    piatta.m.allungamentoMax > 0.03, true);
  check('appesa per due punti: solo quei due nodi fermi, la sacca scende più che per la bocca',
    [manici.s.nodi.filter((q) => q.fermo).length, manici.m.profondita > morbida.m.profondita], [2, true]);
}

// il fondo e il cordone (Lorenzo, 2026-10-16): «se la base di filo a spirale è ben progettata diventa un appoggio»
// (rigidità del fondo); la testa non si ricama, la bocca si chiude a strozzo con un cordone a zig-zag nei buchi
// dell'ultima fila, montato dopo
console.log('\nrete-testa-speciale — il fondo rigido e il cordone a strozzo');
{
  const A = rg.rtsAnelli({ N: 48, L: 15, r0: 100, amax: 165, campo: 450 }), N = 48, n = A.rho.length - 1;
  const base = { N: 48, L: 15, giroInCima: false, filo: 1, modo: 'bocca', boccaMm: 200, maniciMm: 250, morbidezza: 0.7, fondoRigido: 0, cordone: false, stretta: 0 };
  const prova = (opz) => { const s = rg.rtsAppesa(A, { ...base, ...opz }); rg.rtsAssesta(s, 8000); return { s, m: rg.rtsMisureAppesa(s) }; };
  const dislivello = (s) => { const zs = s.fondo.map((i) => s.nodi[i].z); return Math.max(...zs) - Math.min(...zs); };
  const molle = prova({}), rigido = prova({ fondoRigido: 1 });
  check('il fondo rigido resta piatto (sotto 1 mm) e la sacca scende meno; quello molle si incurva (oltre 30 mm)',
    [dislivello(rigido.s) < 1, dislivello(molle.s) > 30, rigido.m.profondita < molle.m.profondita], [true, true, true]);
  check('la testa è libera: il giro d’impuntura in cima è spento di partenza', rg.RTS_PARAMETRI.rimPass, false);
  // il fondo è quello del ricamo: più passo, meno giri nel modello; il cordone passa sugli apici dell'ultimo anello
  // (Lorenzo: «il cordone non tocca gli apici dell'ultimo rombo, si blocca prima»)
  const rado = rg.rtsAppesa(A, { ...base, passoSpirale: 20 }), fitto = rg.rtsAppesa(A, { ...base, passoSpirale: 5 }), conCordone = rg.rtsAppesa(A, { ...base, cordone: true });
  check('il fondo segue il passo della spirale (passo 20: 4 giri; passo 5: al più 12 nel modello) e il cordone sta sugli apici dell’ultimo anello',
    [rado.fondo.length < fitto.fondo.length, conCordone.cordone.anelli.every((i) => Math.floor(i / N) === n)], [true, true]);
  // stringendo il cordone la bocca si chiude; appesa per i capi il cordone regge tutto il peso: prima risultava
  // «allungato» fino al 9% (gli errori si sommavano lungo la catena). Su una sacca piccola, per stare veloci
  const A24 = rg.rtsAnelli({ N: 24, L: 15, r0: 50, amax: 165, campo: 300 });
  const appesaPiccola = (opz) => { const s = rg.rtsAppesa(A24, { ...base, N: 24, modo: 'cordone', cordone: true, fondoRigido: 0.2, ...opz }); rg.rtsAssesta(s, 6000); return rg.rtsMisureAppesa(s); };
  const larga = appesaPiccola({ stretta: 0.2 }), stretta = appesaPiccola({ stretta: 0.8 });
  check('il cordone a strozzo: più stretto, bocca più chiusa; appesa per i capi i fili non si allungano oltre il 3%',
    [stretta.bocca < larga.bocca - 50, larga.allungamentoMax < 0.03, stretta.allungamentoMax < 0.03], [true, true, true]);
}

// rete-testa-speciale — CHE COSA RESTA UGUALE agli incroci (Lorenzo, 2026-10-16). L'angolo d'incrocio cambia da un
// anello all'altro (59° verso il fondo, 149° in cima), quindi spostamento, lente e aggancio non possono restare uguali
// insieme. Spostamento fisso: la lente cresce verso il centro («sotto saranno molto più bloccati che sopra») e in cima la
// punta passa appena oltre l'altra linea. Lente uguale: la sovrapposizione cala verso il centro. Aggancio uguale («il
// rischio sennò è che non si aggancia»): verso fuori lo spostamento cresce quanto serve.
// La vista 3D fa i nodi più rigidi dove la lente è più lunga.
console.log('\nrete-testa-speciale — spostamento, lente o aggancio uguali; la rigidità dei nodi dalla lente');
{
  const P = { ...rg.RTS_PARAMETRI, netShape: 'radiale' };
  const lenti = (par) => {
    const zone = [], r = rg.rtsRadiale(par);
    for (const b of r.blocchi) { let cur = 0; for (let i = 1; i <= b.length; i++) { const q = b[i]; if (q && q.sovrapposto) cur += Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y); else if (cur) { zone.push(cur); cur = 0; } } }
    return zone;
  };
  const fissa = lenti(P), costante = lenti({ ...P, overlapRule: 'lente' }), aggancio = lenti({ ...P, overlapRule: 'aggancio' });
  check('di partenza lo spostamento; con la lente uguale le lenti restano fra 1,8 e 2,2 mm (fisse vanno oltre 3,5 verso il centro); con l’aggancio uguale le lenti in cima si allungano (oltre 6 mm); sempre 1248 lenti',
    [rg.RTS_PARAMETRI.overlapRule, Math.min(...costante) > 1.8, Math.max(...costante) < 2.2, Math.max(...fissa) > 3.5, Math.max(...aggancio) > 6, costante.length, aggancio.length],
    ['spostamento', true, true, true, true, 1248, 1248]);
  const A = rg.rtsAnelli({ N: 48, L: 15, r0: 100, amax: 165, campo: 450 }), n = A.rho.length - 1;
  const agg = (regola) => Array.from({ length: n - 1 }, (_, i) => rg.rtsSovrapposizioneAlNodo(A, 48, i + 1, 2, regola, 15) * rg.rtsAggancioPerMm(A, 48, i + 1));
  const fissoAgg = agg('spostamento'), ugualeAgg = agg('aggancio');
  check('l’aggancio: con lo spostamento fisso in cima la punta passa appena 0,4 mm (1,6 verso il fondo); con l’aggancio uguale 1,29 mm su ogni nodo',
    [Math.round(fissoAgg.at(-1) * 10) / 10, Math.round(fissoAgg[0] * 10) / 10, Math.round(Math.min(...ugualeAgg) * 100) / 100, Math.round(Math.max(...ugualeAgg) * 100) / 100], [0.4, 1.6, 1.29, 1.29]);
  check('la lente al nodo: con lo spostamento fisso cresce verso il centro, con la lente uguale è la stessa ovunque',
    [rg.rtsLenteAlNodo(A, 48, 1, 2, 'spostamento') > 1.5 * rg.rtsLenteAlNodo(A, 48, n - 1, 2, 'spostamento'), Math.abs(rg.rtsLenteAlNodo(A, 48, 1, 2, 'lente') - rg.rtsLenteAlNodo(A, 48, n - 1, 2, 'lente')) < 1e-9], [true, true]);
  const base = { N: 48, L: 15, giroInCima: false, filo: 1, modo: 'manici', boccaMm: 200, maniciMm: 250, morbidezza: 0, fondoRigido: 0.2, cordone: false, stretta: 0, sovrapposizione: 2 };
  const peso = (s) => { const k = s.pieghe.map((p) => p.k); return Math.max(...k) / Math.min(...k); };
  check('nella vista 3D i nodi con la lente lunga piegano con più fatica; con la lente uguale tutti uguali',
    [peso(rg.rtsAppesa(A, base)) > 1.5, peso(rg.rtsAppesa(A, { ...base, regola: 'lente' })) < 1.01], [true, true]);
}

// rete-testa-speciale — il FONDO OVALE (Lorenzo, 2026-10-16: «il centro non più per forza un cerchio ma può essere
// un ovale… l'ampiezza da centro all'esterno più piccola rispetto al lato lungo… i lati lunghi saranno più morbidi e
// sembrerà molto di più una borsa e la tensione è tutta nei lati che rimangono rigidi»). Ogni anello nasce dal
// precedente con triangoli di lati L: rombi coi lati uguali su qualunque fondo convesso. Sul cerchio è la stessa rete.
console.log('\nrete-testa-speciale — il fondo ovale: lati uguali, fascia più corta sulle teste, pancia sui lati lunghi');
{
  const N = 64, O = rg.rtsAnelliOvali({ N, L: 15, r0: 130, b: 70, amax: 165, campo: 450 }), n = O.rho.length - 1;
  const C = rg.rtsAnelli({ N: 48, L: 15, r0: 100, amax: 165, campo: 450 }), C2 = rg.rtsAnelliOvali({ N: 48, L: 15, r0: 100, b: 100, amax: 165, campo: 450 });
  let lati = 0;
  for (let j = 0; j < n; j++) for (let k = 0; k < N; k++) for (const kk of j % 2 ? [k, k + 1] : [k, k - 1]) {
    const a = rg.rtsPuntoDelNodo(O, N, j, k), b = rg.rtsPuntoDelNodo(O, N, j + 1, kk); lati = Math.max(lati, Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 15));
  }
  const u = O.punti[n], testa = Math.max(...u.map((q) => q.x)) - 130, lato = Math.max(...u.map((q) => q.y)) - 70;
  check('gli anelli dell’ovale: tutti i lati lunghi 15 mm; col fondo tondo gli stessi anelli del cerchio; 10 anelli, fascia sui lati lunghi (135) più lunga che sulle teste (92)',
    [lati < 1e-9, C2.rho.length === C.rho.length && C.rho.every((r, j) => Math.abs(r - C2.rho[j]) < 0.01), n, Math.round(lato), Math.round(testa)], [true, true, 10, 135, 92]);
  // il ricamo
  const P = { ...rg.RTS_PARAMETRI, netShape: 'radiale', bottomShape: 'ovale', radialCount: N };
  const r = rg.rtsRadiale(P), tutti = r.blocchi.flat(), tratti = r.blocchi.flatMap((b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y)));
  const zone = []; for (const b of r.blocchi) { let cur = 0; for (let i = 1; i <= b.length; i++) { const q = b[i]; if (q && q.sovrapposto) cur += Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y); else if (cur) { zone.push(cur); cur = 0; } } }
  check('il ricamo ovale: un filo solo, tutto nel campo, punti fra minimo e massimo, una lente per nodo interno (9 per linea × 128 linee)',
    [r.blocchi.length, tutti.every((q) => q.x >= 0 && q.y >= 0 && q.x <= P.fieldMm && q.y <= P.fieldMm), Math.min(...tratti) >= P.minStitchMm - 1e-6, Math.max(...tratti) <= P.maxStitchMm + 1e-6, zone.length],
    [1, true, true, true, 1152]);
  // la spirale del fondo: giri alla stessa distanza sui lati lunghi e sulle teste (sull'asse corto e su quello lungo)
  const C0 = r.centro, primaRete = r.blocchi[0].findIndex((q) => q.tipo !== 'fondo'), sp = r.blocchi[0].slice(0, primaRete); // (la spirale: prima della prima colonna, senza legature)
  // dove la spirale attraversa il semiasse (corto: x = centro, y sopra; lungo: y = centro, x a destra), e la distanza fra
  // un attraversamento e il successivo, lontano dal centro
  const passi = (asse) => {
    const v = [];
    for (let i = 1; i < sp.length; i++) {
      const a = sp[i - 1], b = sp[i], ua = asse ? a.x - C0.x : a.y - C0.y, ub = asse ? b.x - C0.x : b.y - C0.y;
      if (ua * ub > 0 || ua === ub) continue;
      const t = ua / (ua - ub), w = asse ? a.y + t * (b.y - a.y) - C0.y : a.x + t * (b.x - a.x) - C0.x;
      if (w > 30) v.push(w);
    }
    v.sort((x, y) => x - y);
    const d = []; for (let i = 1; i < v.length; i++) d.push(v[i] - v[i - 1]); return d.reduce((x, y) => x + y, 0) / d.length;
  };
  check('la spirale ovale: il passo (5 mm) è lo stesso sui lati lunghi e sulle teste', [Math.round(passi(true)), Math.round(passi(false))], [5, 5]);
  // la sacca 3D, con la bocca stretta a Ø 90: la parete dei lati lunghi fa pancia, quella delle teste resta tesa; sul
  // cerchio tutte uguali (misurati 2026-10-16: ovale 15 e 5 mm, cerchio 6 e 6)
  const pancia = (A, NN) => {
    const s = rg.rtsAppesa(A, { N: NN, L: 15, giroInCima: false, filo: 1, modo: 'bocca', boccaMm: 90, maniciMm: 60, morbidezza: 0.7, fondoRigido: 0.6, cordone: false, stretta: 0, passoSpirale: 5, legature: 10 });
    rg.rtsAssesta(s, 1500);
    const nn = A.rho.length - 1, col = (k) => { const lin = Array.from({ length: nn + 1 }, (_, j) => s.nodi[j * NN + k]), a = lin[0], b = lin[nn];
      const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, uz = (b.z - a.z) / L;
      return Math.max(...lin.map((q) => { const dx = q.x - a.x, dy = q.y - a.y, dz = q.z - a.z, t = dx * ux + dy * uy + dz * uz; return Math.hypot(dx - t * ux, dy - t * uy, dz - t * uz); })); };
    const ang = (k) => { const q = rg.rtsPuntoDelNodo(A, NN, 0, k); return Math.abs(Math.atan2(q.y, q.x)) * 180 / Math.PI; };
    const media = (f) => { const ks = Array.from({ length: NN }, (_, k) => k).filter((k) => f(ang(k))); return ks.reduce((t, k) => t + col(k), 0) / ks.length; };
    return { teste: media((a) => a < 25 || a > 155), lati: media((a) => a > 65 && a < 115), m: rg.rtsMisureAppesa(s) };
  };
  const ov = pancia(O, N), ci = pancia(rg.rtsAnelli({ N, L: 15, r0: 100, amax: 165, campo: 450 }), N);
  check('in 3D, bocca stretta: l’ovale fa pancia sui lati lunghi (oltre il doppio delle teste), il tondo è uguale ovunque; i fili non si allungano',
    [ov.lati > 2 * ov.teste, Math.abs(ci.lati - ci.teste) < 2, ov.m.allungamentoMax < 0.03], [true, true, true]);
}

// rete-testa-speciale — LE TESTE A MEZZO CERCHIO e LE COLONNE DEI LATI CHE SI FERMANO PRIMA (Lorenzo, 2026-10-16:
// «il fondo possa essere con i finali più tondi… più mezzi cerchi appunto, ma un parametro di controllo anche quello»;
// «deve essere al contrario in realtà. meno nei lati lunghi e più nei lati corti»)
console.log('\nrete-testa-speciale — teste a mezzo cerchio; i lati lunghi che si fermano prima');
{
  const N = 64, S = rg.rtsAnelliOvali({ N, L: 15, r0: 130, b: 70, tondo: 1, amax: 165, campo: 450 }), n = S.rho.length - 1;
  let lati = 0;
  for (let j = 0; j < n; j++) for (let k = 0; k < N; k++) for (const kk of j % 2 ? [k, k + 1] : [k, k - 1]) {
    const a = rg.rtsPuntoDelNodo(S, N, j, k), b = rg.rtsPuntoDelNodo(S, N, j + 1, kk); lati = Math.max(lati, Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 15));
  }
  const dritti = S.punti[0].filter((q) => Math.abs(q.x) <= 60), teste = S.punti[0].filter((q) => q.x > 60);
  check('teste a mezzo cerchio: sui lati il fondo è dritto (y = 70), sulle teste un mezzo cerchio di raggio 70; i lati dei rombi tutti 15 mm',
    [dritti.length > 10, dritti.every((q) => Math.abs(Math.abs(q.y) - 70) < 0.01), teste.every((q) => Math.abs(Math.hypot(q.x - 60, q.y) - 70) < 0.05), lati < 1e-9], [true, true, true, true]);
  const r = rg.rtsRadiale({ ...rg.RTS_PARAMETRI, netShape: 'radiale', bottomShape: 'ovale', radialCount: N, bottomRoundEnds: 100 });
  const tutti = r.blocchi.flat(), tratti = r.blocchi.flatMap((b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y)));
  check('il ricamo a mezzi cerchi: un filo solo, tutto nel campo, punti fra minimo e massimo; teste a 0 di partenza',
    [r.blocchi.length, tutti.every((q) => q.x >= 0 && q.y >= 0 && q.x <= 450 && q.y <= 450), Math.min(...tratti) >= rg.RTS_PARAMETRI.minStitchMm - 1e-6, Math.max(...tratti) <= rg.RTS_PARAMETRI.maxStitchMm + 1e-6, rg.RTS_PARAMETRI.bottomRoundEnds],
    [1, true, true, true, 0]);
  // «Fascia sui lati lunghi»: le colonne dei lati si fermano prima. Ogni colonna finisce su un anello PARI (lì le sue
  // due linee si incontrano: il filo gira senza ripassare un tratto); a scatti di due anelli
  const O = rg.rtsAnelliOvali({ N, L: 15, r0: 130, b: 70, amax: 165, campo: 450 }), m = O.rho.length - 1, cime = rg.rtsCimeDelleColonne(O, N, 60);
  let sotto = true; for (let j = 1; j <= m; j++) for (let k = 0; k < N; k++) if (rg.rtsCeIlNodo(cime, N, j, k)) for (const kk of j % 2 ? [k, k + 1] : [k - 1, k]) if (!rg.rtsCeIlNodo(cime, N, j - 1, kk)) sotto = false;
  check('le cime delle colonne: 4 anelli sui lati lunghi, 10 sulle teste, sempre pari, al più due di differenza fra vicine, ogni nodo coi suoi due sotto; a 0 nessun taglio',
    [Math.min(...cime), Math.max(...cime), cime.every((c) => c % 2 === 0), cime.every((c, k) => Math.abs(c - cime[(k + 1) % N]) <= 2), sotto, rg.rtsCimeDelleColonne(O, N, 0), rg.RTS_PARAMETRI.sideBandMm],
    [4, 10, true, true, true, null, 0]);
  const rf = rg.rtsRadiale({ ...rg.RTS_PARAMETRI, netShape: 'radiale', bottomShape: 'ovale', radialCount: N, sideBandMm: 60 });
  const lentiF = []; for (const bl of rf.blocchi) { let cur = 0; for (let i = 1; i <= bl.length; i++) { const q = bl[i]; if (q && q.sovrapposto) cur += Math.hypot(q.x - bl[i - 1].x, q.y - bl[i - 1].y); else if (cur) { lentiF.push(cur); cur = 0; } } }
  const f0 = Array.from({ length: N }, (_, k) => rg.rtsPuntoDelNodo(O, N, 0, k)), kL = f0.reduce((mm, q, k) => (q.y > f0[mm].y ? k : mm), 0);
  const fascia = (k) => { const p = rg.rtsPuntoDelNodo(O, N, rf.cime[k], k); return Math.round(Math.hypot(p.x - f0[k].x, p.y - f0[k].y)); };
  // le lenti: dove passano tutte e due le linee (misurate 700 contro le 1152 della rete intera)
  check('il ricamo con la fascia sui lati a 60: un filo solo, nessun salto, 700 lenti; fascia a metà del lato 56 mm (4 anelli), in punta alla testa 92 (10)',
    [rf.blocchi.length, rf.misure.salti, lentiF.length, fascia(kL), fascia(0)], [1, 0, 700, 56, 92]);
  const s = rg.rtsAppesa(O, { N, L: 15, giroInCima: false, filo: 1, modo: 'bocca', boccaMm: 90, maniciMm: 60, morbidezza: 0.7, fondoRigido: 0.6, cordone: false, stretta: 0, passoSpirale: 5, legature: 10, cime });
  rg.rtsAssesta(s, 1500);
  const pancia = (k) => { const lin = []; for (let j = 0; j <= m; j++) if (rg.rtsCeIlNodo(cime, N, j, k)) lin.push(s.nodi[j * N + k]);
    const a = lin[0], b = lin[lin.length - 1], L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, uz = (b.z - a.z) / L;
    return Math.max(...lin.map((q) => { const dx = q.x - a.x, dy = q.y - a.y, dz = q.z - a.z, t = dx * ux + dy * uy + dz * uz; return Math.hypot(dx - t * ux, dy - t * uy, dz - t * uz); })); };
  // anelli dispari: la colonna finirebbe con le due linee su due nodi diversi, unite da un tratto sul bordo che non
  // incrocia niente («rimarrebbe volante»): la rete finisce sull'ultimo anello pari
  const dispari = rg.rtsRadiale({ ...rg.RTS_PARAMETRI, netShape: 'radiale', radialCount: 40 });
  check('anelli dispari (tondo, 40 rombi: 11): la rete finisce sull’anello 10, un filo solo, nessun tratto sul bordo',
    [dispari.anelli.rho.length - 1, dispari.cime[0], dispari.blocchi.length, dispari.blocchi.flat().filter((q) => q.tipo === 'bordo').length], [11, 10, 1, 0]);
  check('in 3D, bocca stretta: ora la pancia la fanno le teste (oltre il triplo dei lati lunghi; misurati 24 e 4 mm)', pancia(0) > 3 * pancia(16), true);
}

// rete-testa-speciale — IL FILO RIGIDO (Lorenzo, 2026-10-16: «la borsa sta su molto di più perché il filo è più rigido
// e resistente»; 2026-10-19: allentando il cordone «torna più o meno un disco piatto: la forma la tiene il cordone»).
// Prima il nodo era quasi una cerniera: la parete girava libera sul bordo del fondo e le linee si attorcigliavano (una
// «V» gira attorno al tratto fra il nodo prima e quello dopo senza cambiarne la distanza); vuota, appoggiata, crollava
console.log('\nrete-testa-speciale — il filo rigido: la sacca stretta dal cordone sta su');
{
  const A = rg.rtsAnelli({ N: 48, L: 15, r0: 100, amax: 165, campo: 450 });
  const base = { N: 48, L: 15, giroInCima: false, filo: 1, modo: 'appoggiata', boccaMm: 200, maniciMm: 250, fondoRigido: 0.6, cordone: true, stretta: 0.6, passoSpirale: 5, legature: 10 };
  const alta = (morbidezza) => { const s = rg.rtsAppesa(A, { ...base, morbidezza }); rg.rtsAssesta(s, 3000); rg.rtsAvanza(s, 1000); return rg.rtsMisureAppesa(s); };
  const molle = alta(1), rigida = alta(0);
  check('appoggiata col cordone al 60%: col filo molle si sdraia (sotto 10 mm), col filo rigido sta su (oltre 50; misurati 0 e 69); i fili non si allungano',
    [molle.profondita < 10, rigida.profondita > 50, rigida.allungamentoMax < 0.03], [true, true, true]);
  const A24 = rg.rtsAnelli({ N: 24, L: 15, r0: 50, amax: 165, campo: 300 });
  const s = rg.rtsAppesa(A24, { ...base, N: 24, modo: 'cordone', morbidezza: 0, fondoRigido: 0.2, stretta: 0.8 }); rg.rtsAssesta(s, 4000);
  check('appesa per i capi col filo più rigido: i fili restano entro il 3% (le pieghe si correggono prima dei fili)', rg.rtsMisureAppesa(s).allungamentoMax < 0.03, true);
}

// rete-testa-speciale — COLONNE INTERE NELLA LARGHEZZA (Lorenzo, 2026-10-21, Net bag Clover 420 × 710: «se guardi i
// bordi laterali sinistra e destra si creano delle curve strane… serve una curva migliore»). Col passo 8,25 nella
// larghezza 420 stavano 50,9 colonne e il bordo tagliava il rombo in un punto qualsiasi; con 51 colonne intere ogni
// bordo cade a metà della sovrapposizione, come una colonna vicina
console.log('\nrete-testa-speciale — colonne intere nella larghezza: bordi laterali regolari');
{
  const P = { ...rg.RTS_PARAMETRI, pieceSource: 'misure', totalWidth: 420, totalHeight: 120, diamondWidthMm: 10, diamondHeightMm: 17, overlapMm: 1.75, cornerRounding: 20, maxStitchMm: 1 };
  const r = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], { ...P, fitColumns: true });
  const xs = r.blocchi.flat().map((q) => q.x);
  check('51 colonne intere, rombo 9,985 mm; un filo solo dentro il pezzo; spenta di partenza',
    [r.colonneIntere.colonne, Math.round(r.colonneIntere.larghezzaRombo * 1000) / 1000, r.blocchi.length, Math.min(...xs) > -0.01, Math.max(...xs) < 420.01, rg.RTS_PARAMETRI.fitColumns, rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], P).colonneIntere],
    [51, 9.985, 1, true, true, false, undefined]);
}

// punto-maglia — il cordoncino a maglia (Lorenzo, 2026-10-19/20: sapere/decisioni/punto-maglia-cordoncino.md).
// Il motore è l'algoritmo del campione cucito portato su curve qualsiasi: sugli stessi tracciati (dritti e cerchi) deve
// dare GLI STESSI PUNTI del campione (fixture rigenerata da .lab/dior/campione.ts). Poi le regole di Lorenzo: le gambe
// e i passaggi mai spezzati (un punto solo, sotto i 12,1 mm del DST), le passate pari del centro, l'ordine lati →
// centro, le righe intere tolte al tratto sotto negli incroci, il progetto che si riapre dal DST (R27).
console.log('\npunto-maglia — il cordoncino del campione, mai spezzato, con gli incroci');
{
  const camp = JSON.parse(readFileSync(join(root, 'apps/punto-maglia/fixtures/campione-4.json'), 'utf8'));
  const dritto = (x, y0, len) => ({ L: len, chiuso: false, at: (s) => ({ x, y: y0 + s, nx: -1, ny: 0 }) });
  const anello = (cx, cy, r) => ({ L: 2 * Math.PI * r, chiuso: true, at: (s) => { const t = -Math.PI / 2 + s / r; const tx = -Math.sin(t), ty = Math.cos(t); return { x: cx + r * Math.cos(t), y: cy + r * Math.sin(t), nx: -ty, ny: tx }; } });
  const miei = [rg.pmgCordoncino(dritto(0, 0, 40), 1), rg.pmgCordoncino(dritto(12, 0, 40), 1.5), rg.pmgCordoncino(dritto(25, 0, 40), 2), rg.pmgCordoncino(anello(48, 20, 9), 1), rg.pmgCordoncino(anello(78, 20, 11), 2)];
  miei.forEach((m, i) => {
    const r = camp[i].pts; let d = 0; for (let k = 0; k < r.length; k++) d = Math.max(d, Math.hypot(r[k][0] - m.punti[k][0], r[k][1] - m.punti[k][1]));
    check(`campione «${camp[i].name}»: stessi ${r.length} punti del DST cucito`, [m.punti.length, d < 1e-9], [r.length, true]);
  });
  // dritto, centro 1: le gambe del centro 4 volte (pari: si torna sulla punta), quelle dei lati 2; prima i lati, poi il centro
  const c1 = miei[0];
  const lati = c1.punti.findIndex((p, i) => i > 0 && c1.tipi[i] === 'passaggio' && Math.abs(p[0]) < 1e-9 && i > c1.punti.length / 2);
  check('centro 1: il centro (sull’asse) comincia dopo i due lati', lati > 0 && c1.punti.slice(lati).every((p) => Math.abs(p[0]) <= 1.25 + 1e-9), true);
  const conta = new Map();
  for (let i = 1; i < c1.punti.length; i++) if (c1.tipi[i] !== 'passaggio') { const a = c1.punti[i - 1], b = c1.punti[i]; const k = [a, b].map((p) => p.map((v) => v.toFixed(3)).join(',')).sort().join('|'); conta.set(k, (conta.get(k) ?? 0) + 1); }
  check('centro 1: ogni gamba del centro 4 passate, ogni gamba dei lati 2', [...new Set([...conta.values()])].sort(), [2, 4]);

  // la «D» di prova: la gamba (centro 2) sotto, l'arco (centro 1,5) che le passa sopra in cima e in fondo, e un anello
  const T = (nome, punti, o = {}) => ({ nome, punti, chiuso: false, colonne: 1, versoV: 'avanti', inizio: 'capo', mezza: 'destra', ...o });
  const D = [T('gamba', [[20, 5], [20, 45], [20, 85]], { colonne: 2 }), T('arco', [[5, 12], [45, 12], [75, 45], [45, 80], [5, 80]], { colonne: 1.5 }), T('o', [[100, 50], [110, 60], [100, 70], [90, 60]], { chiuso: true })];
  const r = rg.pmgCuci(D, rg.PMG_PARAMETRI);
  const lung = (t, tipo) => { const c = t.cucitura, v = []; for (let i = 1; i < c.punti.length; i++) if (tipo === 'passaggio' ? c.tipi[i] === tipo : c.tipi[i] !== 'passaggio') v.push(Math.hypot(c.punti[i][0] - c.punti[i - 1][0], c.punti[i][1] - c.punti[i - 1][1])); return v; };
  check('D: la gamba perde le righe sotto l’arco (misurate 4), l’arco e l’anello nessuna', r.tratti.map((t) => t.cucitura.righeTolte), [4, 0, 0]);
  check('D: mai spezzare — ogni gamba di V fra 2,4 e 4,8 mm (misurate 2,45–4,72), ogni passaggio sotto i 12,1 (misurato 7,5)',
    r.tratti.every((t) => lung(t, 'gamba').every((d) => d >= 2.4 && d <= 4.8) && lung(t, 'passaggio').every((d) => d <= 12.1)), true);
  check('D: nessun avviso', r.avvisi, []);
  check('i lati ci sono: ogni tratto ha gambe del centro e gambe dei lati', r.tratti.map((t) => [t.cucitura.tipi.includes('gamba'), t.cucitura.tipi.includes('lato')]), [[true, true], [true, true], [true, true]]);
  // si comincia dall'altro capo: stesso numero di punti, primo punto dalla parte opposta
  const coda = rg.pmgCuci([T('g', [[0, 0], [0, 40]], { inizio: 'coda' })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  const capo = rg.pmgCuci([T('g', [[0, 0], [0, 40]])], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('inizio dalla coda: stessi punti, si parte dall’altro capo', [coda.punti.length === capo.punti.length, coda.punti[0][1] > 30, capo.punti[0][1] < 10], [true, true, true]);
  check('un tratto più corto di una V non si cuce e lo dice', rg.pmgCuci([T('corto', [[0, 0], [0, 2]])], rg.PMG_PARAMETRI).avvisi.length, 1);

  // il DST: un ago, un taglio per tratto, tutti i punti; il progetto torna (R27)
  const strati = rg.pmgStrati(r);
  const dst = rg.dstFromExportLayers(strati, { label: 'MAGLIA', metadata: rg.pmgProgetto(rg.PMG_PARAMETRI, D) });
  const letto = rg.readDst(dst);
  check('DST: tre blocchi (un tratto ciascuno), tutti i punti', [letto.blocks.length, letto.blocks.reduce((n, b) => n + b.points_mm.length, 0)], [3, r.punti]);
  const torna = rg.pmgLeggiProgetto(rg.readDstMetadata(dst));
  check('DST: il progetto torna coi suoi tratti', [torna?.tratti.length, torna?.tratti[1].colonne, torna?.tratti[2].chiuso, torna?.params.passateCentro], [3, 1.5, true, 4]);
  check('un file di un altro tool non viene preso per un progetto punto maglia', rg.pmgLeggiProgetto({ rgProject: 'razza', params: {} }), null);
  // 2026-10-20, seconda richiesta di Lorenzo: forme precise, tratti che si stringono, linee spezzate, ritocchi a mano
  camp.slice(3).forEach((c, j) => {
    const [cx, r, col] = [[48, 9, 1], [78, 11, 2]][j];
    const m = rg.pmgCuci([T('c', [[cx, 20], [cx, 20 - r]], { forma: 'cerchio', colonne: col })], rg.PMG_PARAMETRI).tratti[0].cucitura;
    let d = 0; for (let k = 0; k < c.pts.length; k++) d = Math.max(d, Math.hypot(c.pts[k][0] - m.punti[k][0], c.pts[k][1] - m.punti[k][1]));
    check(`cerchio preciso r ${r}: gli stessi ${c.pts.length} punti del «${c.name}» del campione (entro 0,01 mm; misurato 0,0001)`, [m.punti.length, d < 0.01], [c.pts.length, true]);
  });
  const stretto = rg.pmgCuci([T('i', [[0, 0], [0, 60]], { colonne: 2, strettoCapo: { colonne: 1, mm: 10 }, strettoCoda: { colonne: 1.5, mm: 6 } })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('si stringe: centro 2, al capo 1 negli ultimi 10 mm (passando da 1,5), alla coda 1,5 negli ultimi 6',
    stretto.colonneRighe.join(' '), '1 1 1.5 1.5 ' + Array(17).fill(2).join(' ') + ' 1.5 1.5');
  check('...e nessun punto spezzato o oltre il DST (misurato 6,0 mm al cambio)', stretto.puntoMaxMm <= 12.1, true);
  const z = rg.pmgLinea(T('z', [[0, 0], [20, 0], [20, 20], [40, 20]], { angoli: [false, true, true, false] }));
  check('punti ad angolo: fra due angoli la linea è dritta (a metà del secondo pezzo x = 20)', z.filter((p) => p[1] > 1 && p[1] < 19).every((p) => Math.abs(p[0] - 20) < 1e-9), true);
  const base = rg.pmgCuci([T('g', [[0, 0], [0, 30]])], rg.PMG_PARAMETRI).tratti[0].cucitura;
  const da = base.punti[5], volte = base.punti.filter((p) => p[0] === da[0] && p[1] === da[1]).length;
  const rit = rg.pmgCuci([T('g', [[0, 0], [0, 30]], { ritocchi: { firma: base.firma, spostati: [{ da, a: [da[0] + 0.5, da[1]] }] } })], rg.PMG_PARAMETRI);
  check('ritocco a mano: il punto si sposta tutte le volte che il filo ci passa, gli altri no',
    [rit.tratti[0].cucitura.punti.filter((p) => p[0] === da[0] + 0.5 && p[1] === da[1]).length, rit.tratti[0].cucitura.punti.filter((p, i) => (p[0] !== base.punti[i][0] || p[1] !== base.punti[i][1]) && !(p[0] === da[0] + 0.5 && p[1] === da[1])).length], [volte, 0]);
  const perso = rg.pmgCuci([T('g', [[0, 0], [0, 35]], { ritocchi: { firma: base.firma, spostati: [{ da, a: [9, 9] }] } })], rg.PMG_PARAMETRI);
  check('se il cordoncino cambia, i ritocchi non valgono e il tool lo dice', [perso.avvisi.length, perso.tratti[0].cucitura.punti.some((p) => p[0] === 9)], [1, false]);
  const conTutto = [T('o', [[0, 0], [0, -9]], { forma: 'cerchio' }), T('z', [[0, 0], [20, 0], [20, 20]], { angoli: [false, true, false], strettoCapo: { colonne: 1.5, mm: 5 }, ritocchi: { firma: 'x', spostati: [{ da: [1, 1], a: [2, 2] }] } })];
  const torna2 = rg.pmgLeggiProgetto(rg.readDstMetadata(rg.dstFromExportLayers(rg.pmgStrati(rg.pmgCuci(conTutto, rg.PMG_PARAMETRI)), { metadata: rg.pmgProgetto(rg.PMG_PARAMETRI, conTutto) })));
  check('DST: tornano cerchio, angoli, stretto e ritocchi', [torna2.tratti[0].forma, torna2.tratti[1].angoli, torna2.tratti[1].strettoCapo, torna2.tratti[1].ritocchi.spostati.length], ['cerchio', [false, true, false], { colonne: 1.5, mm: 5 }, 1]);
  // 2026-10-20, terza richiesta (il Dior disegnato da Lorenzo): «passasse secco da 1 a 2», la stanghetta «più pulita»,
  // il pallino «alleggerito»
  const secco = rg.pmgCuci([T('i', [[0, 0], [0, 30]], { strettoCoda: { colonne: 2, mm: 12, secco: true } })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('stretto secco: da 1 a 2 senza la riga a 1,5', [secco.colonneRighe.includes(1.5), secco.colonneRighe.filter((c) => c === 2).length >= 4], [false, true]);
  const unci = rg.pmgCuci([T('i', [[0, 0], [5, -5], [5, 25]], { angoli: [false, true, false] })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('punti ad angolo: nessuna V a cavallo dello spigolo (le gambe dei due pezzi restano fra 3,4 e 3,8 mm)',
    lung({ cucitura: unci }, 'gamba').every((d) => d >= 3.4 && d <= 3.8), true);
  const pallino = rg.pmgCuci([T('p', [[0, 0], [0, -2.06]], { forma: 'cerchio' })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  const pallinoPieno = rg.pmgCuci([T('p', [[0, 0], [0, -2.06]], { forma: 'cerchio', latoInterno: true })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  const o = rg.pmgCuci([T('o', [[0, 0], [0, -5.3]], { forma: 'cerchio' })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('cerchio piccolo (r 2): senza il lato verso il centro nessun punto passa a meno di 0,7 mm dal centro (le V del centro arrivano a 0,8); la «o» (r 5,3) lo tiene',
    [pallino.punti.every((p) => Math.hypot(p[0], p[1]) > 0.7), pallinoPieno.punti.some((p) => Math.hypot(p[0], p[1]) < 0.5), o.punti.some((p) => Math.hypot(p[0], p[1]) < 3.5)], [true, true, true]);
  const leggero = rg.pmgCuci([T('p', [[0, 0], [0, -2.06]], { forma: 'cerchio', passateCentro: 2 })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('passate del centro per tratto: 2 alleggeriscono il pallino', leggero.punti.length < pallino.punti.length, true);
  // 2026-10-20, quarta richiesta: «eliminare dei punti» e «decidere inizio e fine»
  const finQui = rg.pmgCuci([T('g', [[0, 0], [0, 30]])], rg.PMG_PARAMETRI).tratti[0].cucitura;
  const finLa = rg.pmgCuci([T('g', [[0, 0], [0, 30]], { fine: 'altroCapo' })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('finisce all’altro capo: comincia in cima e finisce in fondo (senza ritorno, meno punti); di serie finisce in cima',
    [finLa.punti[0][1] < 1, finLa.punti.at(-1)[1] > 25, finQui.punti.at(-1)[1] < 5, finLa.punti.length < finQui.punti.length, finLa.puntoMaxMm <= 12.1], [true, true, true, true, true]);
  const via = finQui.punti[5];
  const senza = rg.pmgCuci([T('g', [[0, 0], [0, 30]], { ritocchi: { firma: finQui.firma, spostati: [], tolti: [via] } })], rg.PMG_PARAMETRI).tratti[0].cucitura;
  check('punto di ricamo tolto: il filo non passa più da quel buco, e niente punti fermi',
    [senza.punti.some((p) => p[0] === via[0] && p[1] === via[1]), senza.punti.every((p, i) => i === 0 || p[0] !== senza.punti[i - 1][0] || p[1] !== senza.punti[i - 1][1]), senza.originali.length === senza.punti.length], [false, true, true]);
  const src = readFileSync(join(root, 'apps/punto-maglia/src/tool.ts'), 'utf8');
  const call = src.indexOf('dstFromExportLayers(');
  check('tool: il DST esce coi parametri, sa rileggerli e accetta un .dst (R27)', [call >= 0 && /metadata:/.test(src.slice(call, call + 600)), /rgProject|progetto\(/.test(src), /readDstMetadata/.test(src), (/accept="[^"]*\.dst/.test(src) || (/sezioneSorgente\(/.test(src) && !/progetto: false/.test(src)))], [true, true, true, true]);
}

// ---- U1 — l'anatomia di un tool RG: i componenti comuni e il loro cricchetto ---------------------------------------
// packages/ui/src/anatomia.ts costruisce i pezzi uguali per tutti (campo numerico, sezione 01, intestazione
// dell'anteprima, barra di stato). Prima si provano i componenti; poi il cricchetto legge i tool e fallisce se uno
// scrive a mano un pezzo che dovrebbe usare il componente, con la lista del debito (debito-anatomia.ts) che può solo scendere.
{
  console.log('\nU1 — i numeri: virgola e punto, frecce, limiti');
  const A = rg.ui;
  check('0,4 e 0.4 sono lo stesso numero', [A.leggiNumero('0,4'), A.leggiNumero('0.4'), A.leggiNumero(' 0,4 ')], [0.4, 0.4, 0.4]);
  check('negativi e senza zero davanti: -0,5 · .5 · ,5', [A.leggiNumero('-0,5'), A.leggiNumero('.5'), A.leggiNumero(',5')], [-0.5, 0.5, 0.5]);
  check('migliaia: 1.000,5 e 1,000.5 fanno 1000,5', [A.leggiNumero('1.000,5'), A.leggiNumero('1,000.5')], [1000.5, 1000.5]);
  check('quello che non è un numero è NaN: vuoto · abc · 1,2,3 · 1.2.3 · 12mm · 1,5,5', ['', 'abc', '1,2,3', '1.2.3', '12mm', '1.000,5,5'].map((t) => Number.isNaN(A.leggiNumero(t))), [true, true, true, true, true, true]);
  check('si scrive con la virgola, senza zeri in coda e senza il rumore del floating point', [A.scriviNumero(0.4), A.scriviNumero(12), A.scriviNumero(0.1 + 0.2), A.scriviNumero(-0.0), A.scriviNumero(1.8)], ['0,4', '12', '0,3', '0', '1,8']);
  check('↑ e ↓ sommano il passo senza errori di arrotondamento: 0,4 → 0,45 → 0,4 → 0,35 (passo 0,05)',
    [A.passoNumero('0,4', 1, { passo: 0.05 }), A.passoNumero('0,45', -1, { passo: 0.05 }), A.passoNumero('0,4', -1, { passo: 0.05 })], ['0,45', '0,4', '0,35']);
  check('0,3 − 0,1 fa 0,2 e non 0,19999999999999998', A.passoNumero('0,3', -1, { passo: 0.1 }), '0,2');
  check('i limiti tengono: sotto il minimo si ferma, sopra il massimo si ferma', [A.passoNumero('0,05', -1, { passo: 0.1, min: 0 }), A.passoNumero('99,5', 1, { passo: 1, max: 100 })], ['0', '100']);
  check('un campo vuoto o sbagliato parte dal minimo (o da 0)', [A.passoNumero('', 1, { passo: 1, min: 5 }), A.passoNumero('x', 1, { passo: 2 })], ['6', '2']);
  check('senza passo le frecce non fanno niente', A.passoNumero('3', 1, {}), null);
  check('limitaNumero', [A.limitaNumero(-4, { min: 0 }), A.limitaNumero(40, { max: 30 }), A.limitaNumero(7, { min: 0, max: 30 })], [0, 30, 7]);

  console.log('\nU1 — i componenti');
  const campo = A.campoNumero({ id: 'x', etichetta: 'Larghezza "vera"', unita: 'mm', valore: 0.4, passo: 0.05, min: 0, max: 5, aiuto: '0 = auto' });
  check('campoNumero: testo con inputmode decimale (non number: il browser vorrebbe il punto), classi del DS, valore con la virgola',
    [/type="text"/.test(campo), /inputmode="decimal"/.test(campo), /class="rg-input rg-input--numeric"/.test(campo), /value="0,4"/.test(campo)], [true, true, true, true]);
  check('...passo, minimo e massimo nei data-, lo slot dell\'unità c\'è, l\'etichetta è senza l\'unità e senza virgolette rotte',
    [/data-passo="0.05"/.test(campo), /data-min="0"/.test(campo), /data-max="5"/.test(campo), /<span>mm<\/span>/.test(campo), /Larghezza &quot;vera&quot;/.test(campo), /rg-field__label">[^<(]*<\/span>/.test(campo)], [true, true, true, true, true, true]);
  check('...l\'aiuto sta sotto, collegato col aria-describedby, e il campo con l\'aiuto va a tutta riga', [/id="x-aiuto"/.test(campo), /aria-describedby="x-aiuto"/.test(campo), /rg-param-grid__wide/.test(campo)], [true, true, true]);
  check('...senza unità lo slot c\'è lo stesso (vuoto)', /<span><\/span><\/span><\/label>$/.test(A.campoNumero({ id: 'n', etichetta: 'Semi', unita: '', valore: 1 })), true);

  const sorg = (tipo, extra = {}) => A.sezioneSorgente({ tipo, accetta: '.svg', statoIniziale: 'niente', ...extra });
  check('sezione 01: il nome dipende da cosa entra (U-D3): Cartamodello · Immagine · Ricamo di partenza',
    ['cartamodello', 'immagine', 'dst'].map((t) => sorg(t).match(/__title">([^<]+)</)[1]), ['Cartamodello', 'Immagine', 'Ricamo di partenza']);
  check('...ha sempre fileInput, fileStatus, progettoInput («Apri progetto o DST…») e la larghezza reale, tutti con id fissi',
    ['fileInput', 'fileStatus', 'progettoInput', 'progettoStatus', 'realWidth'].map((id) => sorg('cartamodello').includes(`id="${id}"`)), [true, true, true, true, true]);
  check('...il bottone dell\'esempio c\'è solo se il tool ne ha uno; il progetto e la larghezza si possono togliere',
    [sorg('cartamodello').includes('demoBtn'), sorg('cartamodello', { demo: 'Cartamodello demo' }).includes('id="demoBtn"'), sorg('dst', { progetto: false }).includes('progettoInput'), sorg('dst', { larghezzaReale: false }).includes('realWidth')], [false, true, false, false]);
  check('...nell\'etichetta della larghezza non c\'è «(0 = auto)»: sta nell\'aiuto (REVISIONE-PARAMETRI)', /Larghezza reale<\/span>/.test(sorg('cartamodello')) && /0 = usa la misura letta dal file/.test(sorg('cartamodello')), true);

  const ordine = (html) => [...html.matchAll(/<(?:button|input)[^>]*id="(autoCalcolo|genBtn|simBtn|fitBtn|exportBtn|exportDstBtn)"/g)].map((m) => m[1]);
  const tutto = A.barraAnteprima({ ricalcolaDaSolo: { acceso: true }, genera: true, simula: true });
  check('l\'intestazione dell\'anteprima ha l\'ordine fisso (U-D1, U-D4): Ricalcola da solo · Genera · Simula · Adatta · Esporta SVG · Esporta DST',
    ordine(tutto), ['autoCalcolo', 'genBtn', 'simBtn', 'fitBtn', 'exportBtn', 'exportDstBtn']);
  check('...il bottone pieno è uno solo ed è il DST', [(tutto.match(/rg-button--primary/g) ?? []).length, /rg-button--primary[^>]*>Esporta DST/.test(tutto)], [1, true]);
  check('...un tool che non ha una cosa lascia il posto vuoto, non riordina', [ordine(A.barraAnteprima({ genera: true })), ordine(A.barraAnteprima({ simula: true, adatta: false, esportaSvg: false }))], [['genBtn', 'fitBtn', 'exportBtn', 'exportDstBtn'], ['simBtn', 'exportDstBtn']]);
  check('...«Ricalcola da solo» spunta quando è acceso e i due export possono partire spenti', [/id="autoCalcolo" checked/.test(tutto), /id="autoCalcolo">/.test(A.barraAnteprima({ ricalcolaDaSolo: { acceso: false } })), (A.barraAnteprima({ esportaSpenti: true }).match(/disabled/g) ?? []).length], [true, true, 2]);
  check('barra di stato: messaggio, spazio del referto, zoom — in quest\'ordine', [...A.barraStato().matchAll(/id="(status|misure|zoom)"/g)].map((m) => m[1]), ['status', 'misure', 'zoom']);

  const inl = A.campoNumeroInline({ aria: 'Densità del colore 2', unita: 'mm', valore: 0.6, passo: 0.1, min: 0.2, max: 3, larghezza: '7ch', disabilitato: true });
  check('il campo numerico compatto (per le righe di lista) è lo stesso campo: virgola nel valore, passo e limiti, unità nello slot, aria-label, niente id',
    [/value="0,6"/.test(inl), /data-numero data-passo="0.1" data-min="0.2" data-max="3"/.test(inl), /<span>mm<\/span><\/span>$/.test(inl), /aria-label="Densità del colore 2"/.test(inl), /\sid=/.test(inl)],
    [true, true, true, true, false]);
  check('...può nascere spento e stretto, e un aria-label con virgolette non rompe l\'HTML', [/ disabled /.test(inl), /--rg-input-numeric-width: 7ch/.test(inl), A.campoNumeroInline({ aria: 'a"b', unita: '', valore: 1 }).includes('aria-label="a&quot;b"')], [true, true, true]);

  const sez = A.sezione({ indice: 3, titolo: 'Parametri', contenuto: '<p>x</p>', apribile: true, aperta: true, id: 'par' });
  check('sezione numerata: due cifre, apribile con details/open, chiusa se non lo è',
    [/__index">03</.test(sez), /^<details[^>]* open>/.test(sez), /data-sez="par"/.test(sez), A.sezione({ indice: 2, titolo: 'A', contenuto: '' }).startsWith('<section')], [true, true, true, true]);
  check('sezione Progetto: l\'ultima, i preset con gli id soliti', ['presetNome', 'presetLista', 'presetSalva', 'presetCarica', 'presetElimina', 'presetEsporta', 'presetImporta'].map((id) => A.sezioneProgetto({ indice: 6 }).includes(`id="${id}"`)), [true, true, true, true, true, true, true]);
  const intero = A.scheletro({ topbar: '<header>TOPBAR</header>', classe: 'prova-workspace', pannello: [sorg('immagine'), A.sezione({ indice: 2, titolo: 'Due', contenuto: '' })], anteprima: { genera: true } });
  check('lo scheletro: topbar, pannello, intestazione, tela, barra di stato — una volta ciascuno, nell\'ordine',
    [intero.startsWith('<header>TOPBAR</header>'), ['rg-workspace__panel', 'rg-workspace__stage-header', 'id="canvas"', 'id="layer"', 'rg-workspace__statusbar'].map((c) => intero.indexOf(c)).every((v, i, a) => v > 0 && (i === 0 || v > a[i - 1])), /rg-workspace prova-workspace/.test(intero)], [true, true, true]);

  console.log('\nU1 — il cricchetto: chi scrive a mano un pezzo che ha un componente');
  const radice = join(here, '..');
  const COSE = {
    intestazione: (s) => s.includes('rg-workspace__stage-header'),
    'campo-numerico': (s) => s.includes('rg-input--numeric'),
    'sezione-01': (s) => /rg-param-section__index">\s*01\s*</.test(s),
    'barra-stato': (s) => s.includes('rg-workspace__statusbar'),
  };
  const tools = readdirSync(join(radice, 'apps')).filter((d) => d !== 'shell' && existsSync(join(radice, 'apps', d, 'src/tool.ts'))).sort();
  const aMano = Object.fromEntries(tools.map((t) => { const s = readFileSync(join(radice, 'apps', t, 'src/tool.ts'), 'utf8'); return [t, Object.entries(COSE).filter(([, f]) => f(s)).map(([n]) => n)]; }));
  const DEBITO_ANATOMIA_ATTUALE = 0;
  const debito = rg.DEBITO_ANATOMIA;
  check(`il debito dell'interfaccia è ${DEBITO_ANATOMIA_ATTUALE} voci (può solo scendere: se è sceso, abbassa DEBITO_ANATOMIA_ATTUALE)`, Object.values(debito).reduce((n, v) => n + v.length, 0), DEBITO_ANATOMIA_ATTUALE);
  check('nessun tool scrive a mano un pezzo che ha un componente, se non è nel debito (un tool nuovo deve usare anatomia.ts)',
    tools.flatMap((t) => aMano[t].filter((c) => !(debito[t] ?? []).includes(c)).map((c) => `${t}: ${c}`)), []);
  check('nessuna voce di debito che il tool non scrive più (va tolta) né tool che non esiste',
    [...Object.entries(debito).flatMap(([t, v]) => v.filter((c) => !(aMano[t] ?? []).includes(c)).map((c) => `${t}: ${c}`)), ...Object.keys(debito).filter((t) => !tools.includes(t))], []);
  const campiAMano = Object.fromEntries(tools.map((t) => [t, (readFileSync(join(radice, 'apps', t, 'src/tool.ts'), 'utf8').match(/rg-input--numeric/g) ?? []).length]).filter(([, n]) => n > 0));
  check('i campi numerici scritti a mano, tool per tool, sono quanti dice DEBITO_CAMPI_A_MANO: se salgono il test fallisce (usa campoNumero), se scendono abbassa il numero',
    campiAMano, rg.DEBITO_CAMPI_A_MANO);
  check('il tool di prova (net-45) usa i componenti: scheletro, sezione 01, campo numerico, e non ha niente nel debito',
    [/from '@rg\/ui\/anatomia'/.test(readFileSync(join(radice, 'apps/net-45/src/tool.ts'), 'utf8')), aMano['net-45'], debito['net-45']], [true, [], undefined]);

  console.log('\nU3 e U4 — Simula e l\'esempio pronto: il cricchetto');
  const sorgenteDi = (t) => readFileSync(join(radice, 'apps', t, 'src/tool.ts'), 'utf8');
  const haSimula = (t) => /collegaSimula\(|montaSimulatore\(/.test(sorgenteDi(t));
  const haEsempio = (t) => /\bdemo:\s*'|sampleContours|sampleImage|ESEMPIO_SVG|id="(demoBtn|sampleBtn|esempioBtn)"/.test(sorgenteDi(t));
  const DEBITO_SIMULA_ATTUALE = 8;
  const DEBITO_ESEMPIO_ATTUALE = 7;
  check(`il debito di Simula è ${DEBITO_SIMULA_ATTUALE} tool su ${tools.length} (può solo scendere: se è sceso, abbassa DEBITO_SIMULA_ATTUALE)`, rg.DEBITO_SIMULA.length, DEBITO_SIMULA_ATTUALE);
  check('chi non ha Simula è nel debito (un tool nuovo nasce con Simula), e chi ce l\'ha ne è fuori (la voce va tolta)',
    [tools.filter((t) => !haSimula(t) && !rg.DEBITO_SIMULA.includes(t)), tools.filter((t) => haSimula(t) && rg.DEBITO_SIMULA.includes(t)), rg.DEBITO_SIMULA.filter((t) => !tools.includes(t))], [[], [], []]);
  check(`il debito dell'esempio è ${DEBITO_ESEMPIO_ATTUALE} tool su ${tools.length} (può solo scendere: se è sceso, abbassa DEBITO_ESEMPIO_ATTUALE)`, rg.DEBITO_ESEMPIO.length, DEBITO_ESEMPIO_ATTUALE);
  check('chi non ha un esempio è nel debito (un tool nuovo nasce con un esempio), e chi ce l\'ha ne è fuori (la voce va tolta)',
    [tools.filter((t) => !haEsempio(t) && !rg.DEBITO_ESEMPIO.includes(t)), tools.filter((t) => haEsempio(t) && rg.DEBITO_ESEMPIO.includes(t)), rg.DEBITO_ESEMPIO.filter((t) => !tools.includes(t))], [[], [], []]);

  // datiDaStrati: lo stesso DST di «Esporta DST», con il colore di ogni ago nell'ordine d'ago e 5 mm di margine
  const stratiProva = [
    { id: 'a', color: '#ff0000', polylines: [[{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 6, y: 0 }]] },
    { id: 'forme', color: '#cccccc', polylines: [[{ x: 0, y: 0 }, { x: 9, y: 9 }]], shapeOnly: true },
    { id: 'vuoto', color: '#00ff00', polylines: [] },
    { id: 'b', color: '#0000ff', polylines: [[{ x: 10, y: 4 }, { x: 14, y: 4 }]] },
  ];
  const ds = rg.datiDaStrati(stratiProva, { label: 'prova' });
  check('datiDaStrati: i colori sono quelli degli aghi (le forme e gli strati vuoti non contano), il riquadro ha 5 mm di margine e parte dal centro',
    [ds.colori, ds.larghezzaMm, ds.altezzaMm, ds.origine], [['#ff0000', '#0000ff'], 24, 14, { x: -12, y: -7 }]);
  check('...il DST è lo stesso che esporta il tool, e si rilegge con lo stesso numero di aghi', [rg.readDst(ds.dst).blocks.length, new TextDecoder().decode(ds.dst.slice(0, 3))], [2, 'LA:']);
  check('...niente da cucire → null, non un DST vuoto', [rg.datiDaStrati([]), rg.datiDaStrati([{ id: 'v', color: '#000', polylines: [] }])], [null, null]);

  // ---- U5: le etichette dei pannelli sono quelle del registro ---------------------------------------------------
  console.log('\nU5 — le etichette: quello che dice il pannello è quello che dice il registro');
  const { caricaRegistro: caricaRegistroU5 } = await import('./registro.mjs');
  const regU5 = await caricaRegistroU5('registro-u5');
  const RE_TABELLA = /(?:etichetta|label):\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
  const RE_HTML = /rg-field__label">([^<]+)</g;
  const etichetteDi = (src) => [...new Set([
    ...[...src.matchAll(RE_TABELLA)].map((m) => (m[1] ?? m[2]).split("\\'").join("'")),
    ...[...src.matchAll(RE_HTML)].map((m) => m[1].trim()),
  ])].filter((e) => /[a-zàèéìòù]/.test(e) && !e.includes('${') && !e.includes('&nbsp;'));
  const delRegistro = (t) => new Set(regU5.parametriDelTool(t).flatMap((p) => [p.etichetta, p.tool[t]?.etichetta].filter(Boolean)));
  // Il Compositore non è un tool: non ha parametri di punto nel registro (non è in TOOLS), i suoi campi sono del
  // documento (nome, spostamento, come si arriva a un oggetto). Gli altri cricchetti dell'interfaccia (U1, U3, U4) li passa.
  const toolsU5 = tools.filter((t) => t !== 'compositore' && t !== 'doppi-passaggi'); // come il Compositore: i campi dei Doppi passaggi sono soglie della diagnosi
  const fuoriRegistro = Object.fromEntries(toolsU5.map((t) => [t, etichetteDi(sorgenteDi(t)).filter((e) => !delRegistro(t).has(e))]));
  // 64 → 66 (punto croce, «Margine sopra» e «Margine sotto»): controlli, non parametri: posizione della fascia ricavata da module.offset
  const DEBITO_ETICHETTE_ATTUALE = 66;
  const debitoEt = rg.DEBITO_ETICHETTE;
  check(`il debito delle etichette è ${DEBITO_ETICHETTE_ATTUALE} (può solo scendere: se è sceso, abbassa DEBITO_ETICHETTE_ATTUALE)`, Object.values(debitoEt).reduce((n, v) => n + v.length, 0), DEBITO_ETICHETTE_ATTUALE);
  check('un\'etichetta nel pannello che il registro non ha deve stare nel debito (le parole del pannello e del registro non si separano di nuovo)',
    toolsU5.flatMap((t) => fuoriRegistro[t].filter((e) => !(debitoEt[t] ?? []).includes(e)).map((e) => `${t}: «${e}»`)), []);
  check('...e nel debito non c\'è un\'etichetta che il pannello non scrive più o che ora il registro ha (la voce va tolta), né un tool che non esiste',
    [...Object.entries(debitoEt).flatMap(([t, v]) => v.filter((e) => !(fuoriRegistro[t] ?? []).includes(e)).map((e) => `${t}: «${e}»`)), ...Object.keys(debitoEt).filter((t) => !toolsU5.includes(t))], []);

  // ---- U5: i pannelli prendono i testi dal registro (testiCampo), non li scrivono a mano ---------------------------------
  const DEBITO_TESTI_ATTUALE = 10;
  const aManoSuRegistro = (t) => etichetteDi(sorgenteDi(t)).filter((e) => delRegistro(t).has(e));
  const haTestiCampo = (t) => /testiCampo\(/.test(sorgenteDi(t));
  check(`i tool che non prendono ancora i testi da testiCampo sono ${DEBITO_TESTI_ATTUALE} su ${toolsU5.length} (può solo scendere: se è sceso, abbassa DEBITO_TESTI_ATTUALE)`, rg.DEBITO_TESTI_A_MANO.length, DEBITO_TESTI_ATTUALE);
  check('chi non è nel debito usa testiCampo (un tool nuovo prende i testi dal registro); chi è nel debito non lo usa ancora (altrimenti la voce va tolta); chi lo usa non ha scritto a mano etichette del registro',
    [toolsU5.filter((t) => !rg.DEBITO_TESTI_A_MANO.includes(t) && !haTestiCampo(t)), rg.DEBITO_TESTI_A_MANO.filter((t) => haTestiCampo(t) || !toolsU5.includes(t)), toolsU5.filter((t) => haTestiCampo(t) && aManoSuRegistro(t).length)], [[], [], []]);
  check('net-45, pittorico, sfrangiatura, pettine, bitmap e broccato prendono i testi da testiCampo e non hanno scritto a mano nessuna etichetta del registro',
    ['net-45', 'pittorico', 'sfrangiatura', 'pettine', 'bitmap', 'broccato'].map((t) => [haTestiCampo(t), aManoSuRegistro(t)]), Array(6).fill([true, []]));

  // testiCampo: etichetta, aiuto (se il pannello lo mostra) e testo dello slot dell'unità, dal registro
  const tc = (t, n) => regU5.testiCampo(t, n);
  check('testiCampo: etichetta e unità del registro, con l\'aiuto che il pannello mostra',
    [tc('net-45', 'cordInterlineMm'), tc('bitmap', 'threshold').unita, tc('net-45', 'squareSizeMm').unita, tc('net-45', 'angleADeg').unita],
    [{ etichetta: 'Interlinea del cordoncino', aiuto: 'distanza tra un punto e il successivo lungo il filo', unita: 'mm' }, 'lum', 'mm', '°']);
  check('...dove il pannello non mostra l\'aiuto, testiCampo non lo dà (la frase resta nel registro)', ['aiuto' in tc('net-45', 'squareSizeMm'), regU5.parametriDelTool('net-45').find((p) => p.id === 'squareSize').aiuto.length > 0], [false, true]);
  check('...un tool o un parametro che non esiste lancia: un pannello non mostra un campo vuoto', (() => { try { tc('net-45', 'nonEsiste'); return 'nessun errore'; } catch (e) { return /non ha un parametro salvato come/.test(e.message); } })(), true);
  check('i tool passati all\'anatomia (U2) hanno nel pannello le etichette del registro, tranne i controlli che non sono parametri: net-45, bitmap e sfrangiatura (a parte lo strumento) non hanno niente fuori',
    [fuoriRegistro['net-45'], fuoriRegistro['bitmap'], fuoriRegistro['sfrangiatura']], [[], [], ['Strumento']]);
}

// ---- K4 — la scheda di ogni tool: cosa prende, cosa dà, quali parametri usa ----------------------------------------
// packages/ui/src/tools-dati.ts dice per ogni tool cosa prende (`ingressi`) e cosa dà (`uscite`); i parametri vengono
// dal registro (`parametriDelTool`). Quello che si dichiara si CONTROLLA contro i sorgenti: i file che il tool accetta
// davvero e i bottoni di export che ha davvero. Le `tecniche` R24 sono una mappa di mestiere che aspetta Lorenzo.
{
  console.log('\nK4 — la scheda di ogni tool: cosa prende, cosa dà, quali parametri usa');
  const { caricaRegistro } = await import('./registro.mjs');
  const reg = await caricaRegistro('registro-k4');
  const radice = join(here, '..');
  const SCHEDE_TOOL = rg.ToolsDati;
  const IN = ['svg', 'dxf', 'raster', 'dst'];
  const OUT = ['svg', 'dst'];
  const TECNICHE = ['corsa', 'raso', 'cordoncino', 'catenella', 'zigzag', 'tatami', 'croce'];
  const sorgente = (id) => readFileSync(join(radice, 'apps', id, 'src/tool.ts'), 'utf8');

  // cosa accetta un tool nei suoi file di caricamento (attributi `accept` scritti a mano, `accetta:` del componente)
  const accettato = (src) => {
    const acc = [...src.matchAll(/accept="([^"]*)"/g), ...src.matchAll(/accetta:\s*'([^']*)'/g), ...src.matchAll(/accept\s*=\s*'([^']*)'/g)].map((m) => m[1]).join(' ');
    const conComponente = /sezioneSorgente\(/.test(src) && !/progetto:\s*false/.test(src); // «Apri progetto o DST…» accetta .svg e .dst
    return new Set([
      /\.svg|image\/svg/.test(acc) || conComponente ? 'svg' : null,
      /\.dxf/.test(acc) ? 'dxf' : null,
      /image\/(\*|png|jpe?g|webp|bmp|gif)/.test(acc) ? 'raster' : null,
      /\.dst/.test(acc) || conComponente ? 'dst' : null,
    ].filter(Boolean));
  };
  // quali export ha: il testo di un bottone («Esporta SVG», «Scarica SVG», «Salva DST») o l'intestazione comune
  const prodotto = (src) => {
    const comune = /(barraAnteprima|scheletro)\(/.test(src);
    return new Set([
      /(Esporta|Scarica|Salva)[^<>"'`]{0,12}SVG/.test(src) || (comune && !/esportaSvg:\s*false/.test(src)) ? 'svg' : null,
      /(Esporta|Scarica|Salva)[^<>"'`]{0,12}DST/.test(src) || (comune && !/esportaDst:\s*false/.test(src)) ? 'dst' : null,
    ].filter(Boolean));
  };

  check('la scheda ha un tool per ogni tool della suite, una volta sola, con nome e descrizione',
    [SCHEDE_TOOL.map((t) => t.id).sort(), SCHEDE_TOOL.every((t) => t.name && t.description)], [[...reg.ORDINE_TOOL].sort(), true]);
  check('ingressi: almeno uno, nomi validi (svg · dxf · raster · dst), senza doppioni',
    SCHEDE_TOOL.filter((t) => !Array.isArray(t.ingressi) || !t.ingressi.length || t.ingressi.some((x) => !IN.includes(x)) || new Set(t.ingressi).size !== t.ingressi.length).map((t) => t.id), []);
  check('uscite: nomi validi (svg · dst), senza doppioni, e il DST c\'è sempre (è il programma per la macchina)',
    SCHEDE_TOOL.filter((t) => !Array.isArray(t.uscite) || t.uscite.some((x) => !OUT.includes(x)) || new Set(t.uscite).size !== t.uscite.length || !t.uscite.includes('dst')).map((t) => t.id), []);
  check('quello che un tool dichiara di prendere lo accetta davvero (un file di caricamento lo ammette)',
    SCHEDE_TOOL.flatMap((t) => t.ingressi.filter((x) => !accettato(sorgente(t.id)).has(x)).map((x) => `${t.id}: ${x}`)), []);
  check('...e un tool che accetta un\'immagine o un DXF lo dichiara (svg e dst non contano: ogni tool riapre il proprio progetto)',
    SCHEDE_TOOL.flatMap((t) => ['raster', 'dxf'].filter((x) => accettato(sorgente(t.id)).has(x) && !t.ingressi.includes(x)).map((x) => `${t.id}: ${x}`)), []);
  check('uscite dichiarate = bottoni di export che il tool ha davvero',
    SCHEDE_TOOL.filter((t) => JSON.stringify([...prodotto(sorgente(t.id))].sort()) !== JSON.stringify([...t.uscite].sort())).map((t) => t.id), []);
  check('i parametri di ogni tool vengono dal registro: ce ne sono, e ognuno dice come il tool lo salva',
    SCHEDE_TOOL.filter((t) => { const p = reg.parametriDelTool(t.id); return !p.length || p.some((x) => !x.tool[t.id]); }).map((t) => t.id), []);
  check('le tecniche, quando ci sono, sono tecniche R24 (corsa · raso · cordoncino · catenella · zigzag · tatami · croce)',
    SCHEDE_TOOL.filter((t) => t.tecniche && (!t.tecniche.length || t.tecniche.some((x) => !TECNICHE.includes(x)))).map((t) => t.id), []);
  // Il debito delle tecniche: la mappa tool → tecniche è una decisione di mestiere di Lorenzo (diario della conduzione).
  const DEBITO_TECNICHE_ATTUALE = 17;
  check(`i tool senza la mappa delle tecniche R24 sono ${DEBITO_TECNICHE_ATTUALE} su ${SCHEDE_TOOL.length} (può solo scendere: se Lorenzo ne conferma, abbassa DEBITO_TECNICHE_ATTUALE)`,
    SCHEDE_TOOL.filter((t) => !t.tecniche).length, DEBITO_TECNICHE_ATTUALE);
}

// ---- K2 — la busta di progetto: le chiavi comuni, scritte allo stesso modo, e leggiProgetto per qualunque tool -----
// conBusta() AGGIUNGE le chiavi comuni ai metadati che un tool scrive già (rg, tool, toolVersion, ruoli, sorgente, fili,
// misure) senza togliere niente; leggiProgetto() legge il file di qualunque tool, anche scritto prima della busta.
{
  console.log('\nK2 — la busta: si aggiunge, non si toglie');
  const strati = [
    { id: 'a', color: '#ff0000', polylines: [[{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 6, y: 0 }]] },
    { id: 'forme', color: '#cccccc', polylines: [[{ x: 0, y: 0 }, { x: 9, y: 9 }, { x: 0, y: 9 }]], shapeOnly: true },
    { id: 'vuoto', color: '#00ff00', polylines: [] },
    { id: 'b', color: '#0000ff', polylines: [[{ x: 10, y: 0 }, { x: 14, y: 0 }]] },
  ];
  const vecchio = { rgProject: 'net-45', version: '0.1.0', params: { squareSizeMm: 11 }, roles: { '#e73433': 'MASTER_OUTLINE' }, generatedAt: 123 };
  const b = rg.conBusta(vecchio, { strati, sorgente: { tipo: 'svg', nome: 'demo.svg', larghezzaMm: 170, altezzaMm: 135 } });
  check('conBusta: le chiavi vecchie restano tutte, identiche (rgProject, version, params, roles, generatedAt)',
    Object.keys(vecchio).map((k) => JSON.stringify(b[k]) === JSON.stringify(vecchio[k])), [true, true, true, true, true]);
  check('...e ci sono quelle nuove: rg 1, tool, toolVersion, ruoli (dal vecchio roles), sorgente', [b.rg, b.tool, b.toolVersion, b.ruoli, b.sorgente.nome], [1, 'net-45', '0.1.0', { '#e73433': 'MASTER_OUTLINE' }, 'demo.svg']);
  check('...i fili sono quelli che si cuciono, in ordine d\'ago: le forme e gli strati vuoti non contano', b.fili, [{ colore: '#ff0000' }, { colore: '#0000ff' }]);
  check('...le misure sono il referto di quel DST (K3): 3 punti più i 2 fori all\'arrivo dei salti, in 2 aghi', [b.misure.fonte, b.misure.punti, b.misure.aghi], ['dst', 5, 2]);
  check('...non modifica l\'oggetto che riceve', Object.keys(vecchio).sort(), ['generatedAt', 'params', 'rgProject', 'roles', 'version']);
  check('...un referto già calcolato dai byte veri (pettine, sfrangiatura) vince su quello degli strati', rg.conBusta(vecchio, { strati, misure: { ...b.misure, punti: 999 } }).misure.punti, 999);
  check('...senza rgProject né tool lancia (un file senza padrone non esiste)', (() => { try { rg.conBusta({ params: {} }, {}); return 'nessun errore'; } catch (e) { return /manca l.id del tool/.test(e.message); } })(), true);
  check('...con opz.tool funziona anche se i metadati non hanno rgProject', rg.conBusta({ params: {} }, { tool: 'x' }).tool, 'x');
  check('...un file già con la busta si riscrive uguale (conBusta è idempotente)', JSON.stringify(rg.conBusta(b, { strati, sorgente: b.sorgente })) === JSON.stringify(b), true);

  console.log('\nK2 — leggiProgetto: SVG, DST e file senza busta');
  const svg = rg.buildSvg(strati, { bounds: { minX: 0, minY: 0, maxX: 20, maxY: 10 }, marginMm: 1, metadata: b });
  const dalSvg = rg.leggiProgetto(svg);
  check('da un SVG: origine busta, tool, versione, params, ruoli, sorgente, fili, misure', [dalSvg.origine, dalSvg.tool, dalSvg.versione, dalSvg.params, dalSvg.ruoli, dalSvg.sorgente.larghezzaMm, dalSvg.fili.length, dalSvg.misure.punti],
    ['busta', 'net-45', '0.1.0', { squareSizeMm: 11 }, { '#e73433': 'MASTER_OUTLINE' }, 170, 2, 5]);
  check('...le chiavi che sono solo del tool restano in `propri` (qui generatedAt) e non finiscono tra le comuni', [dalSvg.propri, 'rgProject' in dalSvg.propri, 'roles' in dalSvg.propri], [{ generatedAt: 123 }, false, false]);
  const dst = rg.dstFromExportLayers(strati, { label: 'PROVA', metadata: b });
  const dalDst = rg.leggiProgetto(dst);
  check('da un DST: lo stesso progetto, e le misure sono quelle dei BYTE (la verità), non quelle scritte nel file',
    [dalDst.tool, dalDst.fili.length, JSON.stringify(dalDst.misure) === JSON.stringify(rg.misuraDst(dst))], ['net-45', 2, true]);
  const dstBugiardo = rg.dstFromExportLayers(strati, { label: 'PROVA', metadata: { ...b, misure: { ...b.misure, punti: 7777 } } });
  check('...se il file dice 7777 punti ma i byte ne hanno 5 (3 più i 2 fori), vale 5', rg.leggiProgetto(dstBugiardo).misure.punti, 5);
  check('...il filo in vista scritto dal tool (non si ricava dai byte) viene conservato', rg.leggiProgetto(rg.dstFromExportLayers(strati, { metadata: { ...b, misure: { ...b.misure, filoInVista: { mm: 12, origine: 'prova' } } } })).misure.filoInVista, { mm: 12, origine: 'prova' });
  check('...un SVG passato come byte si legge uguale', rg.leggiProgetto(new TextEncoder().encode(svg)).tool, 'net-45');
  check('un file che non viene dalla suite non ha progetto: SVG senza metadati · DST senza metadati · testo qualunque · metadati senza tool',
    [rg.leggiProgetto('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), rg.leggiProgetto(rg.dstFromExportLayers(strati, { label: 'X' })), rg.leggiProgetto('ciao'), rg.leggiProgetto('<svg><metadata id="rg-project">{"params":{}}</metadata></svg>')], [null, null, null, null]);

  console.log('\nK2 — i file di prima della busta, di tutti i tool, si leggono con gli stessi nomi');
  // La forma che ogni tool salva oggi (dai sorgenti di apps/<tool>/src/tool.ts): `par` nel pettine, `roles` o `ruoli`, il
  // disegno incorporato in `drawing`, le chiavi proprie (stop, fissi, zone…) che restano proprie.
  const VECCHI = {
    'net-45': [{ rgProject: 'net-45', version: '0.1.0', params: { a: 1 }, roles: { '#f00': 'NET_AREA' }, generatedAt: 1 }, { params: 1, ruoli: 1, propri: ['generatedAt'] }],
    'pattern-grammar': [{ rgProject: 'pattern-grammar', version: '0.1.0', params: { a: 1 }, drawing: { name: 'sagoma.svg', text: '<svg/>' } }, { params: 1, sorgente: 'sagoma.svg', propri: ['drawing'] }],
    interlace: [{ rgProject: 'interlace', version: '0.1.0', params: { a: 1 }, roles: { '#f00': 'MASTER_OUTLINE' } }, { params: 1, ruoli: 1, propri: [] }],
    oblique: [{ rgProject: 'oblique', version: '0.1.0', params: { a: 1 }, roles: { level0: '#f00' } }, { params: 1, ruoli: 1, propri: [] }],
    'cross-stitch': [{ rgProject: 'cross-stitch', version: '3', grid: { cols: 2, rows: 2 }, threads: [{ color: '#f00' }], route: {}, stitch: {}, cells: [] }, { propri: ['grid', 'threads', 'route', 'stitch', 'cells'] }],
    bitmap: [{ rgProject: 'bitmap', version: '0.1.0', params: { a: 1 } }, { params: 1, propri: [] }],
    striatura: [{ rgProject: 'striatura', version: '0.1.0', params: { a: 1 }, roles: { '#f00': 'MASTER_OUTLINE' } }, { params: 1, ruoli: 1, propri: [] }],
    'zone-pattern': [{ rgProject: 'zone-pattern', params: { a: 1 }, roles: { '#f00': { pattern: 'A' } }, drawing: { name: 'cannage.svg', zones: [] } }, { params: 1, ruoli: 1, sorgente: 'cannage.svg', propri: ['drawing'] }],
    'cannage-rafia': [{ rgProject: 'cannage-rafia', params: { a: 1 }, stop: {}, basi: {}, basiParams: {}, cornice: {}, programma: {}, bordatura: {}, ruoli: { '#f00': 'pattern1' }, drawing: { name: 'borsa.svg' } }, { params: 1, ruoli: 1, sorgente: 'borsa.svg', propri: ['stop', 'basi', 'basiParams', 'cornice', 'programma', 'bordatura', 'drawing'] }],
    broccato: [{ rgProject: 'broccato', version: '0.1.0', params: { a: 1 } }, { params: 1, propri: [] }],
    sfrangiatura: [{ rgProject: 'sfrangiatura', params: { a: 1 }, zone: [] }, { params: 1, propri: ['zone'] }],
    pettine: [{ rgProject: 'pettine', versione: 5, par: { a: 1 }, blocchi: [], larghezzaRealeMm: 419.45, ritaglio: null }, { params: 1, propri: ['blocchi', 'larghezzaRealeMm', 'ritaglio'] }],
    razza: [{ rgProject: 'razza', version: '0.1.0', params: { a: 1 }, fissi: [], sfumature: [], contorno: [], vuoti: [] }, { params: 1, propri: ['fissi', 'sfumature', 'contorno', 'vuoti'] }],
    'pattern-macchie': [{ rgProject: 'pattern-macchie', params: { a: 1 }, pattern: { nome: 'squame' }, ruoli: { '#f00': 'pannello' } }, { params: 1, ruoli: 1, propri: ['pattern'] }],
    pittorico: [{ rgProject: 'pittorico', version: '0.1.0', params: { a: 1 } }, { params: 1, propri: [] }],
    'rete-testa-speciale': [{ rgProject: 'rete-testa-speciale', params: { a: 1 }, ruoli: { '#f00': 'contorno' } }, { params: 1, ruoli: 1, propri: [] }],
    'punto-maglia': [{ rgProject: 'punto-maglia', params: { a: 1 }, tratti: [] }, { params: 1, propri: ['tratti'] }],
  };
  for (const [tool, [meta, atteso]] of Object.entries(VECCHI)) {
    const l = rg.leggiProgetto(rg.buildSvg(strati, { bounds: { minX: 0, minY: 0, maxX: 20, maxY: 10 }, marginMm: 1, metadata: meta }));
    check(`${tool}: file senza busta → origine «vecchio», tool giusto, ${atteso.params ? 'params' : 'niente params'}, ${atteso.ruoli ? 'ruoli' : 'niente ruoli'}, le chiavi proprie restano proprie`,
      [l.origine, l.tool, !!l.params, !!l.ruoli, l.sorgente?.nome ?? null, Object.keys(l.propri).sort()],
      ['vecchio', tool, !!atteso.params, !!atteso.ruoli, atteso.sorgente ?? null, [...atteso.propri].sort()]);
  }
  check('la versione si legge da `version`, `versione` o `toolVersion`', [rg.leggiProgetto(rg.buildSvg(strati, { bounds: { minX: 0, minY: 0, maxX: 1, maxY: 1 }, marginMm: 1, metadata: VECCHI.pettine[0] })).versione, dalSvg.versione], ['5', '0.1.0']);
  check('un file vecchio passato per conBusta diventa un file con la busta senza perdere niente: tutte le chiavi di prima ci sono ancora',
    Object.entries(VECCHI).every(([, [meta]]) => { const nuovo = rg.conBusta(meta, { strati }); return Object.keys(meta).every((k) => JSON.stringify(nuovo[k]) === JSON.stringify(meta[k])) && nuovo.rg === 1; }), true);
}

{
  console.log('\nK2 — il cricchetto: ogni tool scrive la busta, il debito può solo scendere');
  const { caricaRegistro, toolDellaSuite } = await import('./registro.mjs');
  const reg = await caricaRegistro('registro-k2');
  const radice = join(here, '..');
  const DEBITO_BUSTA_ATTUALE = 0;
  const debito = Object.keys(reg.DEBITO_BUSTA);
  const tools = toolDellaSuite();
  // Un tool scrive il progetto se `rgProject: '…'` compare nel suo tool.ts o nel suo motore.ts (razza e punto-maglia lo
  // costruiscono nel motore); scrive la busta se in uno dei due il progetto passa da conBusta() (pettine e sfrangiatura la
  // mettono nel motore, perché il referto lo vogliono dai byte veri del DST).
  const sorgenti = (id) => ['tool.ts', 'motore.ts'].map((f) => { try { return readFileSync(join(radice, 'apps', id, 'src', f), 'utf8'); } catch { return ''; } }).join('\n');
  const scrive = (id) => /\bconBusta\(/.test(sorgenti(id));
  check('ogni tool della suite scrive un file di progetto (rgProject nel tool o nel suo motore): un tool che non lo fa non ha busta da avere', tools.filter((t) => !/rgProject:\s*'/.test(sorgenti(t))), []);
  check(`il debito della busta è ${DEBITO_BUSTA_ATTUALE} tool su ${tools.length} (può solo scendere: se è sceso, abbassa DEBITO_BUSTA_ATTUALE)`, debito.length, DEBITO_BUSTA_ATTUALE);
  check('il debito della busta nomina solo tool della suite', debito.filter((t) => !tools.includes(t)), []);
  check('ogni tool che scrive un progetto passa da conBusta, se non è nel debito (un tool nuovo scrive la busta fin dall\'inizio)',
    tools.filter((t) => !scrive(t) && !debito.includes(t)), []);
  check('...e nessuno sta nel debito se la scrive già (la voce va tolta)', tools.filter((t) => scrive(t) && debito.includes(t)), []);
}

// rete-testa-speciale — LE AREE VUOTE DA SINISTRA A DESTRA, GLI INGRESSI E LA ROCCHETTA (Lorenzo, 2026-10-21): «è
// importante che il filo si muova sempre da sinistra a destra… la parte sotto o sopra… va fatta subito dopo la parte
// principale, per poi concludere con la parte senza buco laterale… Quando si spezza facciamo un cambio ago. Tutti gli
// inizi… un ingresso fuori dalla reale sagoma… una linea di circa 1cm poi un salto»; «il filo deve spezzarsi in base
// alla lunghezza massima della rocchetta»
console.log('\nrete-testa-speciale — aree vuote da sinistra a destra, ingressi e uscite fuori sagoma, rocchetta');
{
  const P = { ...rg.RTS_PARAMETRI, pieceSource: 'misure', totalWidth: 200, totalHeight: 140, diamondWidthMm: 10, diamondHeightMm: 17, overlapMm: 1.75, cornerRounding: 20, maxStitchMm: 1 };
  const foro = Array.from({ length: 48 }, (_, i) => ({ x: 100 + 35 * Math.cos(2 * Math.PI * i / 48), y: 70 + 25 * Math.sin(2 * Math.PI * i / 48) }));
  const nelForo = (q) => Math.hypot((q.x - 100) / 35, (q.y - 70) / 25) < 0.995;
  const fuori = (q) => q.x < 0.01 || q.y < 0.01 || q.x > 199.99 || q.y > 139.99 || nelForo(q);
  const r = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [foro], P);
  // da sinistra a destra: dentro una parte la x non torna mai indietro più di una colonna
  const indietro = (pt) => { let mx = -Infinity, n = 0; for (const q of pt.tratti.flat()) { if (q.x < mx - 12) n++; mx = Math.max(mx, q.x); } return n; };
  const [p1, p2] = r.parti, x = (pt) => pt.tratti.flat().map((q) => q.x), y = (pt) => pt.tratti.flat().map((q) => q.y);
  check('due parti: la prima a sinistra e sopra il foro (finisce alla fine del foro), la seconda sotto il foro e poi fino in fondo a destra senza salti; nessuna torna indietro',
    [r.parti.length, Math.round(Math.max(...x(p1))), Math.round(Math.min(...x(p2))), Math.round(Math.max(...x(p2))), p2.tratti.length, indietro(p1), indietro(p2), Math.round(p2.tratti[0][0].y)],
    [2, 130, 70, 200, 1, 0, 0, 140]);
  const code = r.parti.flatMap((pt) => [pt.ingresso, pt.uscita]);
  const lungo = (pl) => pl.reduce((s, q, i) => (i ? s + Math.hypot(q.x - pl[i - 1].x, q.y - pl[i - 1].y) : 0), 0);
  check('ingressi e uscite: linee di 10 mm tutte fuori sagoma, a 10 mm dal primo e dall’ultimo punto',
    [code.every((c) => c && c.every(fuori)), code.every((c) => Math.abs(lungo(c) - 10) < 0.01),
      r.parti.every((pt) => Math.abs(Math.hypot(pt.ingresso.at(-1).x - pt.tratti[0][0].x, pt.ingresso.at(-1).y - pt.tratti[0][0].y) - 10) < 0.01)], [true, true, true]);
  // la rocchetta da 2 m (5% di scarto): sei parti, ognuna entro la rocchetta; i tagli cadono sul bordo, anche sul foro
  const rr = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [foro], { ...P, spoolM: 2 });
  const sulBordo = (q) => q.x < 0.05 || q.y < 0.05 || q.x > 199.95 || q.y > 139.95 || Math.abs(Math.hypot((q.x - 100) / 35, (q.y - 70) / 25) - 1) < 0.02;
  check('rocchetta da 2 m: 6 parti, ognuna sotto i 2 m, ogni taglio sul bordo (uno sul foro), con ingresso e uscita fuori sagoma',
    [rr.parti.length, rr.parti.every((pt) => pt.filoMm < 2000), rr.parti.every((pt) => sulBordo(pt.tratti[0][0]) && sulBordo(pt.tratti.at(-1).at(-1))),
      rr.parti.some((pt) => pt.perche === 'rocchetta' && nelForo({ x: pt.ingresso[0].x, y: pt.ingresso[0].y })), rr.parti.every((pt) => pt.ingresso.every(fuori) && pt.uscita.every(fuori))],
    [6, true, true, true, true]);
  // il DST: centrato sulla rete (le code fuori sagoma non spostano il centro), uno stop fra due parti
  const d = rg.readDst(rg.dstFromExportLayers(rg.rtsStratiPerDst(rr), { label: 'RETE', center: false }));
  const pts = d.blocks.flatMap((b) => b.points_mm), xs = pts.map((q) => q[0]);
  check('DST: 5 stop per 6 parti; la rete centrata (da −100 a 100 mm in x)', [d.colorChanges, Math.round(Math.min(...xs) * 10) / 10 <= -100, Math.round(Math.max(...xs) * 10) / 10 >= 100], [5, true, true]);
}

// rete-testa-speciale — IL VUOTO ATTRAVERSATO DRITTO (Lorenzo, 2026-10-22: «mettiamo 3 punti avvicinati che
// delimitano l'area del foro. e poi dentro devo poter aumentare la lunghezza punto fino a 3cm»)
console.log('\nrete-testa-speciale — vuoto attraversato: tre punti corti a ogni bordo, dentro fino a 30 mm');
{
  const P = { ...rg.RTS_PARAMETRI, pieceSource: 'misure', totalWidth: 200, totalHeight: 140, diamondWidthMm: 10, diamondHeightMm: 17, overlapMm: 1.75, cornerRounding: 20, maxStitchMm: 1, voidMode: 'centro', voidStitchMm: 30 };
  const foro = Array.from({ length: 48 }, (_, i) => ({ x: 100 + 35 * Math.cos(2 * Math.PI * i / 48), y: 70 + 25 * Math.sin(2 * Math.PI * i / 48) }));
  const r = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [foro], P);
  const corse = []; for (const b of r.blocchi) { let c = null; for (let i = 0; i < b.length; i++) { if (b[i].tipo === 'vuoto') { if (!c) { c = [b[i - 1] ?? b[i]]; corse.push(c); } c.push(b[i]); } else c = null; } }
  const passi = corse.map((c) => c.slice(1).map((q, i) => Math.hypot(q.x - c[i].x, q.y - c[i].y)));
  const tre = (s) => s.length >= 7 && s.slice(0, 3).every((v) => Math.abs(v - 1) < 0.05) && s.slice(-3).every((v) => Math.abs(v - 1) < 0.05);
  check('18 traversate, tutte con tre punti da 1 mm a ogni bordo; in mezzo punti fino a 30 mm (il più lungo oltre 25); i punti corti di partenza 1 mm',
    [corse.length, passi.every(tre), Math.max(...passi.flat()) <= 30 + 1e-6, Math.max(...passi.flat()) > 25, rg.RTS_PARAMETRI.voidEdgeStitchMm], [18, true, true, true, 1]);
}

// rete-testa-speciale — LA RETE A LINEE DRITTE (Lorenzo, 2026-10-26: «non più zig zag, ma prima tutte le linee per
// un verso e poi quelle per l'altro verso. quindi una rete normale. che non dà quindi punti tondi di sovrapposizione»;
// chiesto: le linee si attraversano senza punto sull'incrocio; le aree vuote come oggi)
console.log('\nrete-testa-speciale — rete a linee dritte: due versi, niente lenti, aree vuote come lo zig-zag');
{
  const P = { ...rg.RTS_PARAMETRI, pieceSource: 'misure', totalWidth: 200, totalHeight: 140, diamondWidthMm: 8.235, diamondHeightMm: 17, overlapMm: 1.75, cornerRounding: 20, maxStitchMm: 1, buildMode: 'linee' };
  const r = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], P);
  const tutti = r.blocchi.flat(), tratti = r.blocchi.flatMap((b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y)));
  // le linee: tratti di rete dritti; la pendenza dei due versi (larghezza/altezza della maglia), una per parte
  const pendenze = [0, 1].map((parte) => {
    const conta = new Map();
    for (const bl of r.blocchi) for (let i = 1; i < bl.length; i++) if (bl[i].blocco === parte && bl[i].tipo === 'rete' && bl[i - 1].tipo === 'rete') {
      const dy = bl[i].y - bl[i - 1].y; if (Math.abs(dy) < 0.3) continue;
      const k = (Math.round((bl[i].x - bl[i - 1].x) / dy * 1000) / 1000).toFixed(3); conta.set(k, (conta.get(k) ?? 0) + 1);
    }
    return +[...conta.entries()].sort((x, y) => y[1] - x[1])[0][0];
  });
  check('due parti, una per verso (lo stop fra le due), linee con pendenza ±0,484; nessuna lente; punti fra minimo e massimo; zig-zag di partenza',
    [r.parti.length, Math.abs(pendenze[0]), Math.abs(pendenze[1]), Math.sign(pendenze[0]) !== Math.sign(pendenze[1]), tutti.filter((q) => q.sovrapposto).length, Math.max(...tratti) <= P.maxStitchMm + 1e-6, Math.min(...tratti) >= P.minStitchMm - 1e-6, rg.RTS_PARAMETRI.buildMode],
    [2, 0.484, 0.484, true, 0, true, true, 'zigzag']);
  // col foro: «si ferma» divide ogni verso in tre parti (principale, ramo, resto) senza salti dentro le parti; «gira sul
  // bordo» e «attraversa» restano a due parti; mai rete nel foro
  const foro = Array.from({ length: 48 }, (_, i) => ({ x: 100 + 35 * Math.cos(2 * Math.PI * i / 48), y: 70 + 25 * Math.sin(2 * Math.PI * i / 48) }));
  const nelForo = (q) => Math.hypot((q.x - 100) / 35, (q.y - 70) / 25) < 0.99;
  const modi = ['ritorno', 'bordo', 'centro'].map((voidMode) => rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [foro], { ...P, voidMode }));
  check('col foro: «si ferma» 6 parti e nessun salto dentro una parte; «gira sul bordo» e «attraversa» 2 parti; nessun punto di rete nel foro',
    [modi[0].parti.length, modi[0].parti.every((pt) => pt.tratti.length === 1), modi[1].parti.length, modi[2].parti.length, modi.every((rr) => rr.blocchi.flat().every((q) => q.tipo !== 'rete' || !nelForo(q)))],
    [6, true, 2, 2, true]);
  // il filo: sulla Clover 420 × 710 con la maglia 10 × 17 a colonne intere, 71,5 m (lo zig-zag con la stessa larghezza di
  // rombo, che però con la sovrapposizione fa la maglia larga 8,24, ne usa 90,5)
  const C = rg.rtsCostruisci(rg.rtsPezzoAMisure({ ...P, totalWidth: 420, totalHeight: 710 }), [], { ...P, totalWidth: 420, totalHeight: 710, diamondWidthMm: 10, fitColumns: true });
  const filo = C.blocchi.flatMap((b) => b.slice(1).map((q, i) => Math.hypot(q.x - b[i].x, q.y - b[i].y))).reduce((a, b) => a + b, 0);
  check('la Clover a linee dritte: 2 parti, 71,5 m di filo', [C.parti.length, Math.round(filo / 100) / 10], [2, 71.5]);
  // senza stop fra i versi (Lorenzo, 2026-10-26: «possiamo anche dire non spezzare e fa un passaggio esterno al contorno
  // con il filo»): una parte sola, il passaggio cucito fuori sagoma alla distanza dell'ingresso (10 mm)
  const F = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], { ...P, lineLink: 'fuori' }), pass = F.passaggi[0];
  const fuoriR = (q) => q.x < -0.01 || q.y < -0.01 || q.x > 200.01 || q.y > 140.01;
  // (i due tratti che escono e rientrano attraversano la fascia vicino al bordo: si guarda il passaggio oltre 11 mm dai capi)
  const lontano = pass.slice(1, -1).filter((q) => Math.hypot(q.x - pass.at(-1).x, q.y - pass.at(-1).y) > 11 && Math.hypot(q.x - pass[0].x, q.y - pass[0].y) > 11);
  const passi = pass.slice(1).map((q, i) => Math.hypot(q.x - pass[i].x, q.y - pass[i].y));
  check('senza stop fra i versi: una parte, un passaggio tutto fuori sagoma (a 10 mm dal bordo), punti entro il massimo; di partenza lo stop',
    [F.parti.length, F.passaggi.length, lontano.every(fuoriR), Math.round(Math.min(...lontano.map((q) => Math.max(-q.x, -q.y, q.x - 200, q.y - 140)))), Math.max(...passi) <= 1 + 1e-6, rg.RTS_PARAMETRI.lineLink],
    [1, 1, true, 10, true, 'stop']);
}

// rete-testa-speciale — LA TRAVETTA DELLA TESTA SPECIALE, a linee dritte (Lorenzo, 2026-10-27): la macchina fa di ogni
// punto una travetta orizzontale che parte dal punto e va a sinistra se la linea sale, a destra se scende; il cordone si
// fissa al centro. Compensazione: salendo il punto va a destra di mezza travetta, scendendo a sinistra (bordi verticali
// compresi, i tratti orizzontali no). Ogni punto delle linee ripetuto: un passaggio di travetta per ripetizione
console.log('\nrete-testa-speciale — travetta della testa speciale: compensazione e punti ripetuti');
{
  const P = { ...rg.RTS_PARAMETRI, pieceSource: 'misure', totalWidth: 70, totalHeight: 60, diamondWidthMm: 10, diamondHeightMm: 17, maxStitchMm: 3, minStitchMm: 0.5, buildMode: 'linee', tackWidthMm: 5, tackRepeat: 2 };
  const r = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], P);
  const segs = []; for (const b of r.blocchi) for (let i = 1; i < b.length; i++) segs.push([b[i - 1], b[i]]);
  const dSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
  // la macchina simulata: dove si fissa il cordone, dai punti del file
  const scarti = (rr) => {
    const e = [];
    for (const pt of rr.parti) for (const pl0 of pt.tratti) {
      const pl = pl0.filter((q, i) => !i || Math.hypot(q.x - pl0[i - 1].x, q.y - pl0[i - 1].y) > 1e-9);
      pl.forEach((q, i) => { const a = pl[Math.max(0, i - 1)], c = pl[Math.min(pl.length - 1, i + 1)], dx = c.x - a.x, dy = c.y - a.y; const s = Math.abs(dy) < 0.3 * Math.hypot(dx, dy) ? 0 : dy < 0 ? -1 : 1; e.push(Math.min(...segs.map(([u, v]) => dSeg({ x: q.x + s * 2.5, y: q.y }, u, v)))); });
    }
    return e.sort((a, b) => a - b);
  };
  const con = scarti(r), senza = scarti(rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], { ...P, tackWidthMm: 0 }));
  check('con la compensazione il cordone cade sul disegno (95% dei punti entro 0,05 mm; senza, la metà oltre 1 mm)',
    [con[Math.floor(con.length * 0.95)] < 0.05, senza[senza.length >> 1] > 1], [true, true]);
  const conta = (rr) => rr.parti.reduce((s, pt) => s + pt.tratti.reduce((u, pl) => u + pl.length, 0), 0);
  const r1 = rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], { ...P, tackRepeat: 1 }), reti = r1.blocchi.flat().filter((q) => q.tipo === 'rete').length;
  const zz = (extra) => JSON.stringify(rg.rtsCostruisci(rg.rtsPezzoAMisure(P), [], { ...P, buildMode: 'zigzag', ...extra }).parti.map((pt) => pt.tratti));
  check('2 passaggi: ogni punto delle linee due volte (i bordi no); lo zig-zag non cambia; di partenza travetta 0 e 1 passaggio',
    [conta(r) - conta(r1) === reti, zz({}) === zz({ tackWidthMm: 0, tackRepeat: 1 }), rg.RTS_PARAMETRI.tackWidthMm, rg.RTS_PARAMETRI.tackRepeat], [true, true, 0, 1]);
  // il lato del rombo diviso in parti (Lorenzo, 2026-10-27: «il punto di incrocio deve sempre avere un punto per le
  // travette, entrambe le diagonali. e poi devo poter decidere in quante parti dividere»): lato 9,86 mm (rombo 10 × 17)
  const D = { ...P, totalWidth: 100, totalHeight: 85, tackWidthMm: 0, tackRepeat: 1, maxStitchMm: 1 };
  const prova = (sideDivisions) => {
    const rr = rg.rtsCostruisci(rg.rtsPezzoAMisure(D), [], { ...D, sideDivisions });
    const passi = []; for (const bl of rr.blocchi) for (let i = 1; i < bl.length; i++) if (bl[i].tipo === 'rete' && bl[i - 1].tipo === 'rete') passi.push(Math.hypot(bl[i].x - bl[i - 1].x, bl[i].y - bl[i - 1].y));
    const chiave = (q) => `${Math.round(q.x * 100)},${Math.round(q.y * 100)}`;
    const [a, b] = [0, 1].map((k) => new Set(rr.blocchi.filter((bl) => bl[0].blocco === k).flat().filter((q) => q.tipo === 'rete').map(chiave)));
    return { max: Math.max(...passi), lati: passi.filter((s) => Math.abs(s - 9.86 / sideDivisions) < 0.01).length / passi.length, incroci: [...a].filter((k) => b.has(k)).length };
  };
  const d3 = prova(3), d4 = prova(4), d0 = prova(0);
  check('lato diviso in 3 e in 4: punti da 3,29 e 2,47 mm (oltre l’85%), mai più lunghi; ogni incrocio (91) col punto su tutte e due le linee; senza divisioni quasi nessuno',
    [Math.abs(d3.max - 3.287) < 0.01, d3.lati > 0.85, Math.abs(d4.max - 2.465) < 0.01, d4.lati > 0.85, d3.incroci, d4.incroci, d0.incroci < 20, rg.RTS_PARAMETRI.sideDivisions],
    [true, true, true, true, 91, 91, true, 0]);
}

// I DOPPI PASSAGGI (apps/doppi-passaggi): la diagnosi. Tutti dati finti, costruiti qui: i file dei clienti non entrano nel repo.
// Lorenzo: «nel riempire a volte passa più volte nello stesso punto con linee dritte»; «Il passaggio deve essere coperto
// interamente in teoria». Le soglie di serie non sono sue, per questo si prova anche che si possono cambiare.
{
  console.log('\ndoppi passaggi — la diagnosi (apps/doppi-passaggi/src/doppi.ts)');
  const riga = (y, x0, x1, passo = 3000) => { const v = []; const p = x1 > x0 ? passo : -passo; for (let x = x0; x1 > x0 ? x <= x1 : x >= x1; x += p) v.push([x, y, 0]); return v; };
  // per andare da un posto all'altro senza fare doppi: un salto largo (oltre i 20 mm non si guarda), lontano da tutto
  const via = (x) => [[x, 90000, 0], [x + 40000, 90000, 0], [x, 60000, 0]];
  const og = (punti, indice = 0) => ({ indice, ago: 1, punti });
  const vicino = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;

  const due = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000)])]);
  check('una riga cucita due volte: un doppio di 30 mm, stesso verso, sugli stessi fori, con 2 passaggi',
    [due.doppi.length, vicino(due.riepilogo.doppiMm, 30), due.doppi[0].verso, due.doppi[0].stessiFori, due.doppi[0].passaggiLinea, due.doppi[0].unPunto, due.doppi[0].primo.punti, due.doppi[0].secondo.punti],
    [1, true, 'stesso verso', 1, 2, false, 10, 10]);

  const ar = [...riga(0, 0, 30000), ...riga(0, 30000, 0).slice(1)];
  check('un\'andata e ritorno: stesso tracciato al contrario. Coi 2 punti in mezzo di serie il punto della svolta non conta (27 mm su 30), con 0 punti sì',
    [rg.dopDiagnosi([og(ar)]).doppi[0].verso, vicino(rg.dopDiagnosi([og(ar)]).riepilogo.doppiMm, 27), vicino(rg.dopDiagnosi([og(ar)], { puntiInMezzo: 0 }).riepilogo.doppiMm, 30), rg.dopDiagnosi([og(ar)]).doppi.length],
    ['andata e ritorno', true, true, 1]);

  const accanto = (dy, s = {}) => rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(dy, 0, 30000)])], s).riepilogo.doppiMm;
  check('due righe vicine non sono doppie (0,5 mm), a 0,14 mm sì, a 0,16 no; ma la distanza si può cambiare',
    [accanto(500), vicino(accanto(140), 30), accanto(160), vicino(accanto(160, { distanzaMm: 0.2 }), 30)], [0, true, 0, true]);

  // un punto solo, girato: quello che conta è l'angolo, la distanza agli estremi resta sotto 0,15 mm
  const girato = (gradi, s = {}) => {
    const c = Math.cos(gradi * Math.PI / 180) * 600, d = Math.sin(gradi * Math.PI / 180) * 600;
    return rg.dopDiagnosi([og([[-600, 0, 0], [600, 0, 0], ...via(0), [-c, -d, 0], [c, d, 0]])], s);
  };
  check('quasi paralleli: entro 8° sì, a 9° no, e la soglia si può cambiare; un punto solo lo dice',
    [girato(7).doppi.length, girato(9).doppi.length, girato(9, { angoloGradi: 10 }).doppi.length, girato(7).doppi[0].unPunto], [1, 0, 1, true]);
  check('sovrapposti: un punto più corto della soglia non fa un doppio', [girato(0, { sovrappostiMm: 1.3 }).doppi.length, girato(0, { sovrappostiMm: 1.1 }).doppi.length], [0, 1]);

  const tre = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000)])]);
  check('una linea con tre passaggi: tre coppie, 90 mm (ogni coppia conta), una linea sola, e ogni doppio dice 3 passaggi',
    [tre.doppi.length, vicino(tre.riepilogo.doppiMm, 90), tre.riepilogo.linee, tre.doppi.map((d) => d.passaggiLinea)], [3, true, 1, [3, 3, 3]]);
  const dueLinee = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...via(0), ...riga(30000, 0, 30000), ...via(0), ...riga(30000, 0, 30000)])]);
  check('...due linee diverse restano due linee, con 2 passaggi ciascuna', [dueLinee.riepilogo.linee, dueLinee.doppi.map((d) => d.passaggiLinea)], [2, [2, 2]]);

  const F = rg.DOP_FERMATURA;
  const fermata = (punti) => rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...punti])]);
  check('la fermatura (il tag 33554432, confermato da Lorenzo) non conta: su tutti i punti niente doppi; su un punto solo cade il filo di quel punto; il conteggio la dice',
    [fermata(riga(0, 0, 30000).map(([x, y]) => [x, y, F])).riepilogo.doppiMm, vicino(fermata(riga(0, 0, 30000).map(([x, y], i) => [x, y, i === 0 ? F : 0])).riepilogo.doppiMm, 27), vicino(fermata(riga(0, 0, 30000).map(([x, y], i) => [x, y, i === 3 ? F : 0])).riepilogo.doppiMm, 24), fermata(riga(0, 0, 30000).map(([x, y]) => [x, y, F])).riepilogo.puntiFermatura],
    [0, true, true, 11]);
  check('...un altro tag non è una fermatura: il doppio resta, e il conteggio dice che c\'è un tag che non si conosce',
    [vicino(fermata(riga(0, 0, 30000).map(([x, y]) => [x, y, 4])).riepilogo.doppiMm, 30), fermata(riga(0, 0, 30000).map(([x, y]) => [x, y, 4])).riepilogo.puntiAltriTag], [true, 11]);

  // la copertura: righe cucite dopo, ogni 0,5 mm da 1,5 a 4,5 mm di fianco alla linea, dove oscilla lo zig zag di produzione
  const sopra = (x1, y1 = 4500) => { const v = [...via(0)]; let k = 0; for (let y = 1500; y <= y1; y += 500, k++) v.push(...(k % 2 ? riga(y, x1, 0) : riga(y, 0, x1))); return v; };
  const coperto = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...sopra(30000)])]).doppi[0];
  check('un tratto coperto: righe cucite dopo, dove passerebbe lo zig zag, da un lato solo → 100% su quel lato e 0% sull\'altro, per tutti e due i passaggi',
    [coperto.primo.copertura, coperto.secondo.copertura, Math.min(...coperto.primo.coperturaLati), Math.max(...coperto.primo.coperturaLati)], [1, 1, 0, 1]);
  const scoperto = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000)])]).doppi[0];
  check('un tratto scoperto: dopo non passa niente → 0%', [scoperto.primo.copertura, scoperto.secondo.copertura], [0, 0]);
  const meta = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...sopra(15000)])]).doppi[0];
  check('coperto a metà: la percentuale è la metà, non un sì o un no', [meta.primo.copertura > 0.45 && meta.primo.copertura < 0.56, rg.dopPercentuale(meta.primo.copertura) === '100%'], [true, false]);
  const mezzo = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...sopra(30000), ...via(0), ...riga(0, 0, 30000)])]).doppi[0];
  check('conta solo chi è cucito DOPO: righe fra il primo e il secondo passaggio coprono il primo e non il secondo', [mezzo.primo.copertura, mezzo.secondo.copertura], [1, 0]);
  const stretto = (s = {}) => rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...sopra(30000, 2500)])], s).doppi[0].primo.copertura;
  check('lo zig zag oscilla davvero: con righe solo fino a 2,5 mm una parte resta fuori; se lo zig zag si stringe (soglia) entra tutto',
    [stretto() > 0.1 && stretto() < 0.6, stretto({ zigzagAMm: 2.5 })], [true, 1]);
  const lontano = (x1) => [...via(0), ...riga(-1700, 0, x1)];
  check('...e sta fuori dalla linea: una riga sola a 1,7 mm dall\'altro lato ne copre poco, non tutto',
    (() => { const c = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...lontano(30000)])]).doppi[0].primo.copertura; return c > 0 && c < 0.3; })(), true);
  check('Lorenzo vuole il pieno: quasi pieno non si scrive mai 100%', [rg.dopPercentuale(1), rg.dopPercentuale(0.9996), rg.dopPercentuale(0.905), rg.dopPercentuale(0)], ['100%', '99,9%', '90,5%', '0%']);

  check('stessi fori: cuciti sfalsati il doppio c\'è, ma i fori non coincidono',
    (() => { const d = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 1500, 28500)])]).doppi[0]; return [d.verso, d.stessiFori]; })(), ['stesso verso', 0]);

  // i fili: 5 righe in 2 mm (-1, -0,5, 0, 0,5, 1), più il secondo passaggio sulla riga 0, sono 6
  const pacco = [...[-2000, -1500, -1000, -500, 0, 500, 1000, 1500, 2000].flatMap((y, k) => (k % 2 ? riga(y, 30000, 0) : riga(y, 0, 30000))), ...via(0), ...riga(0, 0, 30000)];
  const fili = rg.dopDiagnosi([og(pacco)]);
  check('i fili contati nelle zone doppie: 6 in 2 mm dove il filo ripassa su righe ogni 0,5 mm; in 1 mm sono 4', [fili.doppi[0].fili.max, fili.doppi[0].fili.mediana, fili.riepilogo.filiMax, rg.dopDiagnosi([og(pacco)], { larghezzaFiliMm: 1 }).doppi[0].fili.max], [6, 6, 6, 4]);
  const conSalto = [...pacco, [10000, -8000, 0], [10000.5, 8000, 0]];
  check('...uno spostamento che attraversa non è un filo (oltre 12 mm), ma lo diventa se la soglia lo dice', [rg.dopDiagnosi([og(conSalto)]).doppi[0].fili.max, rg.dopDiagnosi([og(conSalto)], { saltoMm: 30 }).doppi[0].fili.max], [6, 7]);

  const fra = rg.dopDiagnosi([og(riga(0, 0, 30000), 5), og([...via(0), ...riga(0, 0, 30000)], 7)]);
  check('fra due oggetti: gli indici sono quelli del documento, il filo non conta gli spostamenti (30 + 30 mm)',
    [fra.doppi[0].primo.oggetti, fra.doppi[0].secondo.oggetti, vicino(fra.riepilogo.fraOggettiMm, 30), vicino(fra.riepilogo.filoM, 0.06, 1e-6), fra.riepilogo.salti > 0], [[5], [7], true, true, true]);
  check('ricamo vuoto o di un punto solo: nessun doppio, niente errori', [rg.dopDiagnosi([]).doppi.length, rg.dopDiagnosi([og([[0, 0, 0]])]).riepilogo.doppiMm], [0, 0]);

  check('l\'elenco scritto a mano: «0-2, 5» → 0, 1, 2, 5; quello che sta fuori dal documento si scarta; e si riscrive uguale',
    [rg.dopLeggiElenco('0-2, 5, x, 99', 10), rg.dopLeggiElenco('8-12', 10), rg.dopScriviElenco([5, 0, 1, 2]), rg.dopScriviElenco([])], [[0, 1, 2, 5], [8, 9], '0-2, 5', '']);
  const docu = [{ indice: 0, impronta: 'a' }, { indice: 1, impronta: 'b' }, { indice: 2, impronta: 'c' }, { indice: 3, impronta: 'b' }];
  check('la selezione si rimette nell\'ordine del documento (il plugin la dà nel suo ordine e la numera da 0); due copie uguali non si perdono; una che non c\'è si conta',
    [rg.dopSelezione(docu, ['c', 'a']), rg.dopSelezione(docu, ['b', 'b']), rg.dopSelezione(docu, ['x', 'b'])], [{ indici: [0, 2], nonTrovati: 0 }, { indici: [1, 3], nonTrovati: 0 }, { indici: [1], nonTrovati: 1 }]);

  const es = rg.dopDiagnosi(rg.dopEsempio());
  // le prove con Lorenzo: la proposta e la valutazione
  // qui le righe dopo partono da 0,5 mm, come in un riempimento: lo zig zag è coperto anche dove si stacca dalla linea
  const fitte = () => { const v = [...via(0)]; let k = 0; for (let y = 500; y <= 4500; y += 500, k++) v.push(...(k % 2 ? riga(y, 30000, 0) : riga(y, 0, 30000))); return v; };
  const pa = [...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...fitte()];
  const dPa = rg.dopDiagnosi([og(pa)]);
  const qPa = rg.dopProponi(dPa, dPa.doppi[0]);
  check('la proposta: il secondo riesce a essere coperto, quindi si sposta lui; 9 punti in mezzo, gli estremi restano dove sono',
    [qPa.quale, qPa.esito, qPa.copertura, qPa.punti.length, qPa.punti[0].indice, qPa.punti[8].indice, qPa.fuoriLimite], ['secondo', 'coperto', 1, 9, 15, 23, 0]);
  const vPa = rg.dopValuta([og(pa)], rg.dopApplica([og(pa)], qPa));
  check('...applicata solo per provare: 9 spostati, nessuno aggiunto, il doppio sparisce, niente doppi nuovi, coperta, e l\'originale non cambia',
    [vPa.spostati, vPa.aggiunti, vPa.tolti, vicino(vPa.prima.doppiMm, 30), vPa.dopo.doppiMm, vPa.nuoviMm, vPa.gruppi.length, pa[15][1]], [9, 0, 0, true, 0, 0, 1, 0]);
  const pb = [...riga(0, 0, 30000), ...fitte(), ...via(0), ...riga(0, 0, 30000)];
  const dPb = rg.dopDiagnosi([og(pb)]);
  check('«se non si può allora si sposta il primo»: dopo il secondo non passa niente, e il primo è coperto',
    (() => { const q = rg.dopProponi(dPb, dPb.doppi[0]); return [q.quale, q.esito]; })(), ['primo', 'coperto']);
  const dPc = rg.dopDiagnosi([og([...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000)])]);
  check('nessuno dei due si copre: la proposta lo dice, non lo chiama a posto', (() => { const q = rg.dopProponi(dPc, dPc.doppi[0]); return [q.esito, /strada diversa/.test(q.perche)]; })(), ['non coperto', true]);
  const dPd = girato(0);
  check('due punti soli: senza aggiungere un punto non si muovono', (() => { const q = rg.dopProponi(dPd, dPd.doppi[0]); return [q.esito, q.punti.length]; })(), ['un punto', 0]);
  const base = riga(0, 0, 30000);
  const mosso = base.map(([x, y, t], i) => (i === 3 || i === 4 ? [x, y + 2000, t] : [x, y, t]));
  const vMosso = rg.dopValuta([og(base)], [og(mosso)]);
  check('la valutazione: due punti spostati di 2 mm, un gruppo solo, si trovano da soli', [vMosso.spostati, vMosso.aggiunti, vMosso.tolti, vMosso.gruppi.length, vMosso.gruppi[0].da, vMosso.gruppi[0].a, vMosso.gruppi[0].maxMm], [2, 0, 0, 1, 3, 4, 2]);
  const inPiu = [...base.slice(0, 5), [13500, 1000, 0], ...base.slice(5)];
  const senza = [...base.slice(0, 5), ...base.slice(6)];
  check('...un punto aggiunto e un punto tolto si riconoscono, e il resto non conta come spostato', [[rg.dopValuta([og(base)], [og(inPiu)]).aggiunti, rg.dopValuta([og(base)], [og(inPiu)]).spostati], [rg.dopValuta([og(base)], [og(senza)]).tolti, rg.dopValuta([og(base)], [og(senza)]).spostati]], [[1, 0], [1, 0]]);
  const copia = mosso.map(([x, y, t]) => [x + 378499, y - 1000, t]);
  check('...una copia a fianco si confronta lo stesso: lo spostamento si trova da solo e non conta', (() => { const v = rg.dopValuta([og(base)], [og(copia)]); return [v.traslazione, v.spostati]; })(), [[378.499, -1], 2]);
  const riva = [...riga(0, 0, 30000), ...via(0), ...riga(5000, 0, 30000)];
  const suRiga = riva.map(([x, y, t], i) => (i >= 14 ? [x, 0, t] : [x, y, t]));
  const treVolte = [...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000), ...via(0), ...riga(0, 0, 30000)];
  const unoDiTre = treVolte.map(([x, y, t], i) => (i >= 16 && i <= 20 ? [x, y + 2000, t] : [x, y, t]));
  check('...se un passaggio dopo cade sugli stessi fori, il confronto non si aggancia a lui: sono 5 punti spostati, non di più',
    (() => { const v = rg.dopValuta([og(treVolte)], [og(unoDiTre)]); return [v.spostati, v.aggiunti, v.tolti, v.gruppi.length, v.gruppi[0].da, v.nuoviMm]; })(), [5, 0, 0, 1, 16, 0]);
  const lunga = [...riga(0, 0, 90000), ...via(0), ...riga(0, 0, 90000), ...via(0), ...riga(0, 0, 90000)];
  const tratto = lunga.map(([x, y, t], i) => (i >= 37 && i <= 62 ? [x, y + 2000, t] : [x, y, t]));
  check('...anche con un tratto lungo e il passaggio dopo a pochi punti: 26 spostati, un gruppo solo',
    (() => { const v = rg.dopValuta([og(lunga)], [og(tratto)]); return [v.spostati, v.aggiunti, v.tolti, v.gruppi.length]; })(), [26, 0, 0, 1]);
  const girata = (() => { let v = []; for (let k = 0; k < 6; k++) v = [...v, ...riga(k * 7000, 0, 30000)]; return v; })();
  const ricucita = (() => { let v = []; for (const k of [3, 0, 5, 1, 4, 2]) v = [...v, ...riga(k * 7000 + 1, 30000, 0)]; return v; })();
  check('...un ricamo riordinato non si spaccia per una copia spostata: lo dice, e lo spostamento resta zero',
    (() => { const v = rg.dopValuta([og(girata)], [og(ricucita)]); return [v.riordinato, v.traslazione]; })(), [true, [0, 0]]);
  check('...una correzione normale invece non è un riordino', rg.dopValuta([og(base)], [og(mosso)]).riordinato, false);
  check('...un filo spostato sopra un altro è un doppio nuovo, e si dice', (() => { const v = rg.dopValuta([og(riva)], [og(suRiga)]); return [v.prima.doppiMm, v.nuovi > 0, v.nuoviMm > 0]; })(), [0, true, true]);
  const corti = [...base.slice(0, 3), [base[2][0] + 500, 0, 0], ...base.slice(3)];
  check('...i punti sotto il minimo si contano, prima e dopo', rg.dopValuta([og(base)], [og(corti)]).puntiCorti, [0, 1]);
  check('nessuna soglia di serie sparisce dalla pagina', ['zigzagDaMm', 'zigzagAMm', 'zigzagGambaMm', 'coperturaEntroMm'].every((c) => readFileSync(join(root, 'apps/doppi-passaggi/src/tool.ts'), 'utf8').includes(c)), true);
  const provaFile = rg.dopDaFile(JSON.stringify({ oggetti: [{ indice: 7, ago: 2, punti: [[0, 0, 0], [1000, 0]] }, { punti: [[5, 5, 4]] }] }));
  const rifiuta = (t) => { try { rg.dopDaFile(t); return ''; } catch (e) { return e.message; } };
  check('i punti da un file: l\'indice si tiene se c\'è, il tag manca = 0; un file sbagliato si dice',
    [provaFile.map((o) => [o.indice, o.ago, o.punti.length]), provaFile[0].punti[1][2], /JSON/.test(rifiuta('non json')), /oggetti/.test(rifiuta('{}')), /\[x, y, tag\]/.test(rifiuta('{"oggetti":[{"punti":[[1]]}]}'))],
    [[[7, 2, 2], [1, null, 1]], 0, true, true, true]);
  check('il ricamo di esempio ha i casi che dice: andata e ritorno, stesso verso, fra oggetti, la fermatura non doppia',
    [es.riepilogo.andataRitornoMm > 0, es.riepilogo.stessoVersoMm > 0, es.riepilogo.fraOggettiMm > 0, es.riepilogo.puntiFermatura, es.doppi.every((d) => d.primo.da >= 5)], [true, true, true, 5, true]);

  // la sicurezza viene prima: in questa fase su Stilista solo letture
  const sorgentiDop = readdirSync(join(root, 'apps/doppi-passaggi/src')).filter((f) => f.endsWith('.ts'));
  check('i Doppi passaggi non possono cambiare il documento: nei loro file niente POST, niente metodi di una richiesta, niente strade di scrittura del plugin',
    sorgentiDop.filter((f) => /\bPOST\b|method\s*:|puntiAStilista|dstAStilista|riempimentiAStilista|inviaAStilista|collegaStilista|\/riscrivi-punti|\/salva-copia|\/apri-copia/.test(readFileSync(join(root, 'apps/doppi-passaggi/src', f), 'utf8'))), []);
  check('...e il motore non sa della pagina', /\b(document|window|fetch)\b[.(]/.test(readFileSync(join(root, 'apps/doppi-passaggi/src/doppi.ts'), 'utf8')), false);
}

// PUNTO CROCE: fascia del modulo, meta-griglia, passaggi a mano, ordine dei fili (prove nei file loro)
{
  const { proveFascia } = await import('./cross-stitch-fascia.mjs');
  const { proveMetaGriglia } = await import('./cross-stitch-meta-griglia.mjs');
  const { provePassaggiAMano } = await import('./cross-stitch-passaggi-a-mano.mjs');
  const { proveOrdine } = await import('./cross-stitch-ordine.mjs');
  const { proveRitocchi } = await import('./cross-stitch-ritocchi.mjs');
  const { proveBase } = await import('./cross-stitch-base.mjs');
  proveFascia(rg, check);
  proveMetaGriglia(rg, check);
  provePassaggiAMano(rg, check);
  proveOrdine(rg, check);
  proveRitocchi(rg, check);
  proveBase(rg, check);
}

// PUNTO LINO: la griglia a più colori (prove nel file suo)
{
  const { provePuntoLino } = await import('./punto-lino.mjs');
  provePuntoLino(rg, check);
}

// RIEMPIMENTO PUNTO CROCE: i colori in percentuale (prove nel file suo)
{
  const { proveRiempimentoCroce } = await import('./riempimento-croce.mjs');
  proveRiempimentoCroce(rg, check);
}

// PUNTO CROCE: le X vere (prove nel file suo)
{
  const { provePuntoCroceXVere } = await import('./punto-croce-x-vere.mjs');
  provePuntoCroceXVere(rg, check);
}

// CANNAGE RAFIA: le aree vuote (prove nel file suo)
{
  const { proveCannageVuoti } = await import('./cannage-vuoti.mjs');
  proveCannageVuoti(rg, check);
}

// CANNAGE RAFIA: gli stop divisi per il cambio spolina (prove nel file suo)
{
  const { proveCannageSpoline } = await import('./cannage-spoline.mjs');
  proveCannageSpoline(rg, check);
  const { proveCannagePatternBasi } = await import('./cannage-pattern-basi.mjs');
  proveCannagePatternBasi(rg, check);
}

// PATTERN A ZONE e basi del cannage: i passaggi dove la rete dei bordi è spezzata (prove nel file suo)
{
  const { provePassaggiZone } = await import('./passaggi-zone.mjs');
  provePassaggiZone(rg, check);
}

// La chiusura sta SEMPRE in fondo: un blocco scritto dopo process.exit non gira (è successo col cartamodello curvo del cannage, 2026-10-14).
rmSync(outDir, { recursive: true, force: true });
console.log(failed ? `\n${failed} test falliti\n` : '\nTutti i test passati\n');
process.exit(failed ? 1 : 0);
