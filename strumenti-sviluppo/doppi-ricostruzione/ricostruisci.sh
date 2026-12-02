#!/bin/bash
# Il raso ricostruito da zero, dal riempimento letto da Stilista: schema del corpo, lingue col modello del raso di Stilista, le regole
# imparate dalle correzioni di Lorenzo, pulizia, controlli, DST da guardare. Solo calcolo: in Stilista non scrive niente.
# Uso: bash ricostruisci.sh <cartella di ingresso> <cartella di lavoro> [nome]
#   ingresso: oggetto.json, punti.json, oggetto.svg (li scrive leggi.mjs)
#   lavoro:   si cancella e si ricrea; alla fine ci sono finale.json, controlli.txt, NON-CUCIRE-<nome>.dst
set -u
QUI="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$QUI/../.." && pwd)"
ING="$(cd "$1" && pwd)"; LAV="$2"; NOME="${3:-ricostruito}"
rm -rf "$LAV"; mkdir -p "$LAV"; LAV="$(cd "$LAV" && pwd)"
cp "$QUI"/catena/*.mjs "$LAV"/
"$REPO/node_modules/.bin/esbuild" "$REPO/apps/doppi-passaggi/src/doppi.ts" --bundle --format=esm --platform=node --outfile="$LAV/motore.mjs" --log-level=warning || exit 1
cd "$LAV"
passo() { echo "== $*"; "$@" > ultimo.log 2>&1; local e=$?; tail -2 ultimo.log | cut -c1-240; [ $e -eq 0 ] || { echo "FERMO: $*"; tail -8 ultimo.log; exit 1; }; }
passo node "$QUI/prepara.mjs" "$ING" "$LAV"
passo node "$QUI/parametri.mjs" "$LAV"
. ./parametri.sh
# 1. lo schema del corpo e i pezzi a punti; poi le lingue col modello del raso
REALE=1 USCITA=piano-vuoti.json passo node schema-v3.mjs
passo node lingue-mie.mjs piano-vuoti.json copia-lingue.json
passo node mescola2.mjs piano-vuoti.json misto.json
if [ "${CORREGGI:-0}" = 1 ]; then passo node correggi.mjs misto.json doppi-con-vuoti.json; else cp misto.json doppi-con-vuoti.json; fi
# 2. le regole imparate dalle correzioni a mano; nessuna correzione a mano da proteggere
for f in suoi-e suoi-e2 suoi-e3 suoi-e4; do echo '[]' > $f.json; done
echo '{"ok":true,"oggetti":[]}' > mano-letto.json
passo node regole.mjs con-regole.json
passo node ordina.mjs con-regole.json o2.json 18
passo node correggi.mjs o2.json o2c.json
passo node chiudi2.mjs o2c.json o3.json 3 4 2
passo node denti-fissa.mjs o3.json o4.json
passo node accorcia.mjs o4.json o5a.json
passo node accorcia.mjs o5a.json o5b.json
passo node denti-fissa.mjs o5b.json o5.json
passo node triangoli.mjs o5.json o6.json
passo node stacco.mjs o6.json o7.json 3.5
passo node regole8.mjs o7.json o8.json
passo node regole9.mjs o8.json o9.json
# 3. la pulizia: vertici e giri inutili, passaggi verticali a zig zag, fessure, capi sul contorno, punti lunghi spezzati, punti piccoli, doppi verticali, passaggi dritti,
#    ritorni lunghi sopra le colonne
passo node ripulisci.mjs o9.json o10.json
passo node chiudi-fessure.mjs o10.json o11.json
passo node allunga.mjs o11.json o12.json
passo node spezza.mjs o12.json o13.json
passo node piccoli.mjs o13.json o14.json
passo node verticali.mjs o14.json o15.json
passo node tira.mjs o15.json o16.json
passo node ripulisci.mjs o16.json o17.json
passo node ritorno.mjs o17.json o18.json
passo node dentini.mjs o18.json o18b.json
passo node attacchi.mjs o18b.json o18c.json
passo node strette.mjs o18c.json o18d.json
passo node spezza.mjs o18d.json o19.json
passo node piccoli.mjs o19.json finale.json
# 4. i controlli e il file da guardare
bash "$QUI/controlli.sh" "$LAV" finale.json | tee controlli.txt
passo node --experimental-strip-types "$QUI/scrivi-dst.mts" finale.json "$LAV" "$NOME"
node doppi-dove.mjs "$NOME-punti.json" | head -1 | sed 's/^[^:]*:/nel DST (0,1 mm):/' | tee -a controlli.txt
echo "FATTO: $LAV/NON-CUCIRE-$NOME.dst"
