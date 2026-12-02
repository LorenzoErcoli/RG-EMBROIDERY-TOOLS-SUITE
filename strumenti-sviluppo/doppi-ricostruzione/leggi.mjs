// Legge da Stilista il riempimento selezionato, solo con richieste GET: oggetto (contorno e parametri), punti cuciti e SVG coi vuoti.
// Uso: node leggi.mjs <porta> <cartella di ingresso>
// Il nome e il percorso del documento non si scrivono da nessuna parte: possono contenere il nome di un cliente.
//
// Attenzione: in `/selezione.json` il campo `index` è la posizione nella selezione, non l'indice dell'oggetto nel documento.
// Con un oggetto solo selezionato vale sempre 0. Per questo l'oggetto si ritrova nel documento confrontando ago, tipo e
// contorno al micron, e solo con quell'indice si chiedono i punti e l'SVG. Il plugin nuovo (2026-11-17) dà l'indice vero in
// `indici_documento`: se c'è si usa quello; il confronto resta per i documenti aperti col plugin vecchio.
import { mkdirSync, writeFileSync } from 'node:fs';
const [portaS, cartella] = process.argv.slice(2);
if (!portaS || !cartella) { console.error('uso: node leggi.mjs <porta> <cartella di ingresso>'); process.exit(1); }
const P = Number(portaS), H = { headers: { 'X-RG-Link': '1' }, signal: AbortSignal.timeout(120000) };
const get = async (s, testo) => { const r = await fetch(`http://127.0.0.1:${P}${s}`, H); if (!r.ok) throw new Error(`${s}: ${r.status}`); return testo ? r.text() : r.json(); };
const sel = await get('/selezione.json');
if (!sel.oggetti?.length) throw new Error('in Stilista non è selezionato niente: seleziona il riempimento');
if (sel.oggetti.length > 1) throw new Error(`selezionati ${sel.oggetti.length} oggetti: seleziona solo il riempimento da ricostruire`);
const o = sel.oggetti[0];
if (!o.source_path?.points?.length) throw new Error('l\'oggetto selezionato non ha un contorno: serve un riempimento');
// l'impronta: ago, tipo, numero di punti e contorno al micron
const impronta = (x) => [x.needle, x.function_param_index, x.stitch_count, (x.source_path?.points ?? []).map((p) => `${p.x_um},${p.y_um}`).join(';')].join('|');
const cerco = impronta(o), stato = await get('/stato'), trovati = [];
// il plugin nuovo dà l'indice vero nel documento (indici_documento); col plugin vecchio si ritrova l'oggetto confrontandolo
if (Array.isArray(sel.indici_documento) && Number.isInteger(sel.indici_documento[0])) trovati.push(sel.indici_documento[0]);
else for (let da = 0; da < stato.oggetti; da += 20) {
  const pezzo = Array.from({ length: Math.min(20, stato.oggetti - da) }, (_, k) => da + k);
  const r = await get(`/selezione.json?oggetti=${pezzo.join(',')}`);
  if (r.oggetti.length !== pezzo.length) throw new Error('il documento è cambiato mentre lo leggevo: riprova');
  r.oggetti.forEach((x, k) => { if (impronta(x) === cerco) trovati.push(pezzo[k]); });
}
if (trovati.length !== 1) throw new Error(trovati.length ? `nel documento ci sono ${trovati.length} oggetti uguali a quello selezionato (${trovati.join(', ')}): lascia solo quello da ricostruire` : 'non ritrovo nel documento l\'oggetto selezionato: riprova');
const i = trovati[0];
mkdirSync(cartella, { recursive: true });
writeFileSync(`${cartella}/oggetto.json`, JSON.stringify({ ...sel, oggetti: [{ ...o, index: i }] }));
const punti = await get(`/punti-cuciti?oggetti=${i}`);
if (punti.oggetti?.[0]?.punti?.length !== o.stitch_count) throw new Error(`i punti letti (${punti.oggetti?.[0]?.punti?.length}) non sono quelli dell'oggetto selezionato (${o.stitch_count}): riprova`);
writeFileSync(`${cartella}/punti.json`, JSON.stringify(punti));
// il commento dell'SVG porta il percorso del documento, che può contenere il nome di un cliente: si toglie
writeFileSync(`${cartella}/oggetto.svg`, (await get(`/selezione.svg?oggetti=${i}`, true)).replace(/<!--[\s\S]*?-->/g, ''));
console.log(`letto l'oggetto ${i + 1} di ${stato.oggetti}: ${punti.oggetti[0].punti.length} punti, contorno di ${o.source_path.points.length} punti, ${o.parameters?.length ?? 0} parametri`);
