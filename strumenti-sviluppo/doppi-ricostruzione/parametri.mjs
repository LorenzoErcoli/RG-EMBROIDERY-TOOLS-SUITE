// I valori della ricostruzione, ricavati dai parametri del riempimento di Stilista (misurati il 2026-11-10, vedi
// sapere/tool/assistenti-stilista.md) e dalle regole date da Lorenzo. Scrive parametri.sh nella cartella di lavoro.
// Uso: node parametri.mjs <cartella di lavoro>    (da lanciare dopo prepara.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const lav = process.argv[2];
const O = JSON.parse(readFileSync(`${lav}/dati/primo-caso-oggetti.json`, 'utf8')).oggetti[1];
const par = Object.fromEntries((O.parameters ?? []).map((x) => [x.Key, Number(x.Value)]));
const serve = (k) => { if (!Number.isFinite(par[k])) throw new Error(`manca il parametro ${k}: è un raso di Stilista?`); return par[k]; };
// il passo: PIThreadDistance in µm. Il DST scrive a 0,1 mm: un passo che non è un multiplo di 0,1 dà una riga più larga ogni tanto
// (0,303 → una distanza da 0,4 ogni 33 colonne, vista da Lorenzo). Si arrotonda al decimo, salvo PASSO_ESATTO=1.
const filo = serve('PIThreadDistance') / 1000;
const passo = process.env.PASSO_ESATTO === '1' ? filo : Math.max(0.1, Math.round(filo * 10) / 10);
const v = {
  PASSO_COL: passo,
  BASE_COL: 209.7, // una colonna su un multiplo di 0,1: così tutte le colonne cadono sulla griglia del DST
  PUNTO: serve('PISngLunghezzaPunto') / 1000,
  SFASA: serve('PISngSfasamentoPuntoRaso') / 100,
  MIN_FORO: Math.max(par.PISngDistanzaBordoPrimaBattuta ?? 0, par.PIFillMinStitchLength ?? 0) / 1000,
  ALLUNGA: (par.PIAllungamentoPunto ?? 0) / 1000,
  // regole di Lorenzo, uguali per tutti i disegni
  RIPASSO_STRETTO: 1, PASSO_DRITTO_MAX: 0.3, IMBASTITURA_BORDO: 0, IMBASTITURA_PUNTO: 2.2,
  UNISCI: 1.5, CAPO_OLTRE: 0.4, FESSURE_TUTTE: 1, CORREGGI: 1, LINGUE_FERME: 1, ALLUNGA_TOLLERANZA: 0.4, PUNTO_MIN: 0.5,
  // 2026-11-11, dalle correzioni sul raso definitivo: le colonne fino al contorno anche prima di un passaggio, fino a un punto
  // lungo quanto il più lungo di Stilista; i ritorni lunghi tolti allargando le 8 colonne prima
  RITORNO_COLONNE: 8,
};
v.FINO_IN_FONDO = Math.round((v.PUNTO + 1.3) * 100) / 100;
// le radici delle lingue: la colonna della griglia subito fuori dai tagli fra corpo e lingue, che li calcola piano.mjs
for (const [k, x] of Object.entries(v)) process.env[k] = String(x);
const cwd = process.cwd(); process.chdir(lav);
const { XL, XR, lingue } = await import(pathToFileURL(`${process.cwd()}/piano.mjs`).href);
process.chdir(cwd);
v.RADICE_S = Math.round((v.BASE_COL + Math.floor((XL - 0.02 - v.BASE_COL) / passo) * passo) * 1000) / 1000;
v.RADICE_D = Math.round((v.BASE_COL + Math.ceil((XR + 0.02 - v.BASE_COL) / passo) * passo) * 1000) / 1000;
writeFileSync(`${lav}/parametri.sh`, Object.entries(v).map(([k, x]) => `export ${k}=${x}`).join('\n') + '\n');
writeFileSync(`${lav}/parametri.json`, JSON.stringify({ ...v, filo, tagli: [XL, XR], lingue: [lingue.S.length, lingue.D.length] }, null, 1));
console.log(`passo ${passo} mm (filo ${filo}), punto ${v.PUNTO}, sfasamento ${v.SFASA}, foro minimo ${v.MIN_FORO}, allungamento ${v.ALLUNGA}; tagli ${XL.toFixed(2)} e ${XR.toFixed(2)}, radici ${v.RADICE_S} e ${v.RADICE_D}; lingue ${lingue.S.length} + ${lingue.D.length}`);
