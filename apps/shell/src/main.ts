import '@rg/ui/rg.css';
import './shell.css';
import { renderHome } from './home';
import { mountNet45 } from '@app/net-45';
import { mountPatternGrammar } from '@app/pattern-grammar';
import { mountInterlace } from '@app/interlace';
import { mountBitmap } from '@app/bitmap';
import { mountOblique } from '@app/oblique';
import { mountStriatura } from '@app/striatura';
import { mountBroccato } from '@app/broccato';
import { mountPittorico } from '@app/pittorico';
import { mountSfrangiatura } from '@app/sfrangiatura';
import { mountZonePattern } from '@app/zone-pattern';
import { mountPettine } from '@app/pettine';
import { mountCannageRafia } from '@app/cannage-rafia';
import { mountCrossStitch } from '@app/cross-stitch';
import { mountRazza } from '@app/razza';
import { mountPuntoMaglia } from '@app/punto-maglia';
import { mountPuntoLino } from '@app/punto-lino';
import { mountRiempimentoCroce } from '@app/riempimento-croce';
import { mountPatternMacchie } from '@app/pattern-macchie';
import { mountReteTestaSpeciale } from '@app/rete-testa-speciale';
import { mountCompositore } from '@app/compositore';
import { mountDoppiPassaggi } from '@app/doppi-passaggi';
import { mountReteCatenella } from '@app/rete-catenella';

const app = document.getElementById('app')!;

function route(): void {
  const hash = location.hash || '#/';
  if (hash === '#/net-45') mountNet45(app, { backHref: '#/' });
  else if (hash === '#/pattern-grammar') mountPatternGrammar(app, { backHref: '#/' });
  else if (hash === '#/interlace') mountInterlace(app, { backHref: '#/' });
  else if (hash === '#/bitmap') mountBitmap(app, { backHref: '#/' });
  else if (hash === '#/oblique') mountOblique(app, { backHref: '#/' });
  else if (hash === '#/striatura') mountStriatura(app, { backHref: '#/' });
  else if (hash === '#/broccato') mountBroccato(app, { backHref: '#/' });
  else if (hash === '#/pittorico') mountPittorico(app, { backHref: '#/' });
  else if (hash === '#/sfrangiatura') mountSfrangiatura(app, { backHref: '#/' });
  else if (hash === '#/zone-pattern') mountZonePattern(app, { backHref: '#/' });
  else if (hash === '#/pettine') mountPettine(app, { backHref: '#/' });
  else if (hash === '#/cannage-rafia') mountCannageRafia(app, { backHref: '#/' });
  else if (hash === '#/cross-stitch') mountCrossStitch(app, { backHref: '#/' });
  else if (hash === '#/razza') mountRazza(app, { backHref: '#/' });
  else if (hash === '#/punto-maglia') mountPuntoMaglia(app, { backHref: '#/' });
  else if (hash === '#/punto-lino') mountPuntoLino(app, { backHref: '#/' });
  else if (hash === '#/riempimento-croce') mountRiempimentoCroce(app, { backHref: '#/' });
  else if (hash === '#/pattern-macchie') mountPatternMacchie(app, { backHref: '#/' });
  else if (hash === '#/rete-testa-speciale') mountReteTestaSpeciale(app, { backHref: '#/' });
  else if (hash === '#/compositore') mountCompositore(app, { backHref: '#/' });
  else if (hash === '#/doppi-passaggi') mountDoppiPassaggi(app, { backHref: '#/' });
  else if (hash === '#/rete-catenella') mountReteCatenella(app, { backHref: '#/' });
  else if (hash === '#/sviluppo') renderHome(app, 'sviluppo');
  else renderHome(app);
}

window.addEventListener('hashchange', route);
route();
