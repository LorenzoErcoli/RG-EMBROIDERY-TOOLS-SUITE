// I PASSAGGI FRA LE ZONE quando la rete dei bordi è spezzata (Lorenzo, 2026-12-23: «correggi il passaggio dritto sul curvo»).
// Due bordi che si toccano senza un vertice in comune, o una fascia appoggiata sopra i rombi, lasciavano il filo senza strada:
// tirava dritto, anche fuori dal pezzo. Vale per Pattern a zone e per le basi del cannage. smoke.mjs lo chiama col suo bundle.
import { readFileSync } from 'node:fs';

const punti = (...xy) => xy.map(([x, y]) => ({ x, y }));
const rettangolo = (x0, y0, x1, y1) => ({ points: punti([x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]) });
const lunghezza = (pl) => pl.slice(1).reduce((mm, p, i) => mm + Math.hypot(p.x - pl[i].x, p.y - pl[i].y), 0);
const dalLato = (p, a, b) => {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2)) : 0;
  return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y)));
};
const daiBordi = (p, zone) => Math.min(...zone.flatMap((z) => z.points.slice(1).map((b, i) => dalLato(p, z.points[i], b))));
const lontano = (pl, zone) => Math.max(...pl.map((p) => daiBordi(p, zone)));

export function provePassaggiZone(rg, check) {
  console.log('\npattern a zone — i passaggi quando i bordi si toccano senza un vertice in comune');
  const da = (zone, a, b, passo = 3) => rg.travelAlongEdges(rg.buildEdgeGraph(zone), a, b, passo);

  // due mattoni sfalsati: gli angoli di quello sotto cadono a metà del lato di quello sopra
  const mattoni = [rettangolo(0, 0, 40, 10), rettangolo(15, 10, 55, 30)];
  const giu = da(mattoni, { x: 0, y: 0 }, { x: 55, y: 30 });
  check('due zone che si toccano a metà lato: il passaggio resta sui bordi', lontano(giu, mattoni) < 0.01, true);
  check('...per la strada più corta', Math.round(lunghezza(giu) * 100) / 100, 85);
  check('...arriva dove deve, col punto chiesto (R4)',
    [giu[0], giu.at(-1), giu.every((p, i) => !i || Math.hypot(p.x - giu[i - 1].x, p.y - giu[i - 1].y) <= 3.001)], [{ x: 0, y: 0 }, { x: 55, y: 30 }, true]);

  // una fascia appoggiata sopra, a 1 mm dal bordo: è il bordo più vicino al filo, ma non tocca niente
  const conFascia = [rettangolo(0, 0, 100, 20), rettangolo(100, 0, 200, 20), rettangolo(1, 1, 60, 6)];
  const lungo = da(conFascia, { x: 10, y: 0.9 }, { x: 200, y: 20 });
  check('una fascia sopra le zone, vicina al bordo e senza uscita: il filo prende il bordo accanto', [lontano(lungo, [conFascia[0], conFascia[1]]) <= 0.9, lunghezza(lungo) < 212], [true, true]);

  // quello che una strada l'aveva già non cambia, nemmeno se le giunture ne aprono una più corta
  const conRientro = { points: punti([0, 0], [0, 40], [30, 40], [30, 10], [50, 10], [50, 40], [80, 40], [80, 0], [0, 0]) }, ponte = rettangolo(20, 40, 60, 60);
  const attorno = da([conRientro, ponte], { x: 0, y: 40 }, { x: 80, y: 40 });
  check('un passaggio che la strada ce l’aveva resta quello', [Math.round(lunghezza(attorno)), attorno], [140, da([conRientro], { x: 0, y: 40 }, { x: 80, y: 40 })]);
  const staccate = [rettangolo(0, 0, 10, 10), rettangolo(50, 0, 60, 10)];
  check('due zone davvero staccate: si va dritti, come prima', da(staccate, { x: 10, y: 5 }, { x: 50, y: 5 }).every((p) => Math.abs(p.y - 5) < 1e-9), true);

  // ---- il cartamodello curvo del cannage, col pattern che lo faceva vedere
  const curvo = readFileSync(new URL('./fixtures/cannage-rafia-curvo.svg', import.meta.url), 'utf8');
  const zone = rg.zoneDaModello(rg.parseImportedBoundarySource(curvo, 'curvo.svg', { scaleMode: 'illustrator-72dpi', paintPriority: 'fill' }));
  const PIENA = JSON.parse(readFileSync(new URL('../apps/pattern-grammar/src/presets.shared.json', import.meta.url), 'utf8'))['CANNAGE BASE — PIENA'];
  const forme = zone.map((z, i) => ({ id: `z${i}`, color: z.color, points: z.points }));
  const chiuse = forme.map((z) => ({ points: [...z.points, z.points[0]] }));
  const piano = rg.buildZonePlan(rg.zonesFromShapes(forme, 0), {
    roles: { '#e52521': { pattern: 'A', angleDeg: 0 } }, patterns: { A: PIENA },
    marginMm: 2, rowHeightMm: 0, travelMode: 'edges', travelStitchMm: 3, cleanupMinStitchMm: 0, outerMarginMm: 0,
  });
  const peggiore = Math.max(...piano.travels.map((t) => lontano(t.points, chiuse)));
  check('cannage curvo, base 2 PIENA: ogni passaggio sta sui bordi, nessuno esce dal pezzo', [piano.travels.length, peggiore < 0.1], [19, true]);
  check('...e non fa il giro lungo', piano.travels.at(-1).lengthMm < 165, true);
}
