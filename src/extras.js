// Lo que se añade al mapa: horarios completos y seguimiento de buses y trenes.
import { atiende, vigilaFicha } from './directo.js';
import { horarios } from './horarios.js';
import { irA } from './ira.js';
import { lurraldebus } from './lurraldebus.js';
import { municipios } from './municipios.js';
let n = 0; const ojo = setInterval(() => { const M = window.oficial?.mapa; if (M) { clearInterval(ojo); vigilaFicha(M); horarios(M); municipios(M); irA(M); lurraldebus(M); atiende(M); } else if (++n > 300) clearInterval(ojo); }, 200);
