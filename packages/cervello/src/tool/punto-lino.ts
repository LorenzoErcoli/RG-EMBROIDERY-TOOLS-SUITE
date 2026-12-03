import type { SchedaParametri } from '../tipi';

// Punto lino (apps/punto-lino). Salva in `params` (metadata rgProject 'punto-lino') ParametriLino di motore.ts.
// I valori di serie vengono dall'esempio misurato: sapere/tool/punto-lino.md.
// Non sono parametri e non si registrano: `colori` (il colore e la quota di ogni filo), `rapporto` (le fasce del check),
// `ruoli` e `sagoma` (il disegno).
export const scheda: SchedaParametri = {
  concetti: [
    { id: 'trama-lino', descrizione: 'Come si intrecciano le passate del punto lino: quante volte si ripetono i colori, quante volte si alternano righe e colonne, a quale passata tocca ogni linea.' },
    { id: 'rapporto-check', descrizione: 'Il check del punto lino: un rapporto di fasce, in numero di linee, che si ripete nelle righe e nelle colonne.' },
  ],
  parametri: [
    { id: 'panelWidth', nome: 'panelWidthMm', etichetta: 'Larghezza del pannello', aiuto: 'Conta quando nessun colore del disegno è il perimetro.', tipo: 'num', unita: 'mm', min: 5, max: 3000, passo: 1, predefinito: 100, concetto: 'formato' },
    { id: 'panelHeight', nome: 'panelHeightMm', etichetta: 'Altezza del pannello', aiuto: 'Conta quando nessun colore del disegno è il perimetro.', tipo: 'num', unita: 'mm', min: 5, max: 3000, passo: 1, predefinito: 100, concetto: 'formato' },
    { id: 'realWidth', nome: 'realWidthMm', etichetta: 'Larghezza reale', aiuto: '0 = usa la misura letta dal file.', tipo: 'num', unita: 'mm', min: 0, passo: 1, predefinito: 0, regole: ['R11'], concetto: 'misura-reale' },
    { id: 'linenRowSpacing', nome: 'rowSpacingMm', etichetta: 'Distanza fra le righe', aiuto: 'La densità della griglia. Si allarga di poco perché chiuda pari.', tipo: 'num', unita: 'mm', min: 0.3, max: 20, passo: 0.1, predefinito: 1, regole: ['R22'], concetto: 'densita' },
    { id: 'linenColumnSpacing', nome: 'columnSpacingMm', etichetta: 'Distanza fra le colonne', aiuto: 'La densità della griglia. Si allarga di poco perché chiuda pari.', senzaAiuto: true, tipo: 'num', unita: 'mm', min: 0.3, max: 20, passo: 0.1, predefinito: 1, regole: ['R22'], concetto: 'densita' },
    { id: 'linenStitch', nome: 'stitchLengthMm', etichetta: 'Lunghezza del punto', aiuto: 'Ogni linea si divide in punti uguali, vicini a questa misura.', tipo: 'num', unita: 'mm', min: 1, max: 8, passo: 0.1, predefinito: 3.2, concetto: 'punto-corsa' },
    { id: 'linenStitchVariation', nome: 'stitchVariationMm', etichetta: 'Differenza fra le passate', aiuto: 'Ogni passata di righe o colonne ha un punto un po’ più lungo o più corto, così i fori non si allineano. 0 = tutte uguali.', tipo: 'num', unita: 'mm', min: 0, max: 2, passo: 0.1, predefinito: 0.4, concetto: 'variazione' },
    { id: 'minStitch', nome: 'minStitchMm', etichetta: 'Punto minimo', aiuto: 'Vale anche sui passi lungo il bordo e nel DST.', tipo: 'num', unita: 'mm', min: 0.3, max: 3, passo: 0.1, predefinito: 1, regole: ['R3'], concetto: 'punto-minimo' },
    { id: 'colorCount', etichetta: 'Numero di colori', aiuto: 'Quanti fili si sovrappongono.', tipo: 'int', unita: '', min: 1, max: 12, passo: 1, predefinito: 2, concetto: 'colori' },
    { id: 'linenRepeats', nome: 'repeats', etichetta: 'Ripeti la sequenza dei colori', aiuto: 'Con 2: rosso, blu, verde, rosso, blu, verde. Le passate si dividono la griglia: non aggiunge filo.', tipo: 'int', unita: '', unitaTesto: 'volte', min: 1, max: 10, passo: 1, predefinito: 1, concetto: 'trama-lino' },
    { id: 'linenRoundTrip', nome: 'roundTrip', etichetta: 'Andata e ritorno dei colori', aiuto: 'La sequenza torna indietro: A B A, o A B C B A. Così nessun colore resta sempre sopra. Aggiunge un cambio ago con due colori, di più con tanti.', tipo: 'bool', unita: '', predefinito: false, concetto: 'trama-lino' },
    { id: 'linenAlternations', nome: 'alternations', etichetta: 'Alternanze righe e colonne', aiuto: 'Quante volte, dentro lo stesso colore, si cuciono righe e poi colonne. Più sono, più si intreccia e più filo passa sul bordo.', tipo: 'int', unita: '', unitaTesto: 'volte', min: 1, max: 6, passo: 1, predefinito: 2, regole: ['R20'], concetto: 'trama-lino' },
    { id: 'linenRandomness', nome: 'randomnessPct', etichetta: 'Casualità', aiuto: '0 = i colori si alternano regolari; 100 = ogni riga e ogni colonna va a caso. Nel check vale solo con l’ordine sopra e sotto A caso.', tipo: 'num', unita: '%', min: 0, max: 100, passo: 5, predefinito: 100, concetto: 'variazione' },
    { id: 'linenDesign', nome: 'design', etichetta: 'Chi decide il colore delle linee', aiuto: 'A caso, con le quote, oppure un rapporto di fasce che si ripete.', senzaAiuto: true, tipo: 'enum', unita: '', opzioni: ['caso', 'check'], predefinito: 'caso', concetto: 'trama-lino' },
    { id: 'linenCheckWeave', nome: 'weave', etichetta: 'Ordine sopra e sotto', aiuto: 'A caso, o un motivo uguale in ogni quadro: a scala (tipo saia), a spina (va e torna), sparsa (la più vicina alla tela). Il motivo ricomincia a ogni fascia.', tipo: 'enum', unita: '', opzioni: ['caso', 'scala', 'spina', 'sparsa'], predefinito: 'caso', concetto: 'rapporto-check' },
    { id: 'linenCheckSameColumns', nome: 'sameColumns', etichetta: 'Colonne come le righe', aiuto: 'Spenta, le colonne hanno le loro fasce: rettangoli, o righe semplici.', tipo: 'bool', unita: '', predefinito: true, concetto: 'rapporto-check' },
    { id: 'linenCheckMirror', nome: 'mirror', etichetta: 'A specchio', aiuto: 'Il rapporto va e torna, come nel tartan.', tipo: 'bool', unita: '', predefinito: false, concetto: 'rapporto-check' },
    { id: 'linenCheckWhole', nome: 'wholeBands', etichetta: 'Quadri interi', aiuto: 'Aggiusta di poco il passo, così sul bordo non resta un quadro tagliato. Si comincia dalla prima fascia e lo spostamento non conta.', tipo: 'bool', unita: '', predefinito: false, concetto: 'rapporto-check' },
    { id: 'linenCheckOffsetX', nome: 'checkOffsetXMm', etichetta: 'Sposta i quadri, orizzontale', aiuto: 'Dal centro del pezzo, arrotondato alla linea: con 0 il centro della prima fascia sta nel mezzo.', tipo: 'num', unita: 'mm', min: -3000, max: 3000, passo: 1, predefinito: 0, concetto: 'spostamento' },
    { id: 'linenCheckOffsetY', nome: 'checkOffsetYMm', etichetta: 'Sposta i quadri, verticale', aiuto: 'Dal centro del pezzo, arrotondato alla linea.', senzaAiuto: true, tipo: 'num', unita: 'mm', min: -3000, max: 3000, passo: 1, predefinito: 0, concetto: 'spostamento' },
    { id: 'linenCheckDisturb', nome: 'disturbPct', etichetta: 'Disturbo', aiuto: 'Quante linee si scambiano di colore: 0 = quadri esatti, 20 = quadri irregolari da lino.', tipo: 'num', unita: '%', min: 0, max: 100, passo: 5, predefinito: 0, concetto: 'variazione' },
    { id: 'linenOrder', nome: 'order', etichetta: 'Quale verso si cuce prima', aiuto: 'In ogni alternanza.', senzaAiuto: true, tipo: 'enum', unita: '', opzioni: ['righe', 'colonne', 'vario'], predefinito: 'righe', concetto: 'ordine-cucitura' },
    { id: 'linenTies', nome: 'ties', etichetta: 'Fermatura a inizio e fine colore', aiuto: 'Tre punti avanti e indietro, lunghi come il punto minimo.', tipo: 'bool', unita: '', predefinito: true, regole: ['R8'], concetto: 'scarico-filo' },
    { id: 'seed', nome: 'seed', etichetta: 'Variante', aiuto: 'Stessa variante = stesso identico disegno.', tipo: 'int', unita: '', min: 0, max: 99999, passo: 1, predefinito: 1, concetto: 'seme' },
  ],
};
