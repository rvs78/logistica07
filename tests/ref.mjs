// Solució de referència com a elements d'alumne (per a proves).
import { REF, GEO } from '../data/scenario.js';
const J = (text, chips) => ({ text, chips });
export const REF_ELEMENTS = [
  ...GEO.zpi.map((pts, i) => ({ id: 'f' + i, type: 'flood', pts, just: J('Ho mostra la capa INUNCAT del visor: segueix el torrent dels Alous i les rieres de l\'oest.', [0, 1]) })),
  { id: 'v1', type: 'B', x: 2749, y: 3729, just: J('El parc de bombers és a tocar de la zona inundable i pot quedar aïllat: la resposta perdria recursos.', [0, 1, 2]) },
  { id: 'v2', type: 'E', x: 3070, y: 2690, just: J('Escola a tocar del torrent dels Alous inundable; alumnes vulnerables, de nit buida.', [0, 1]) },
  { id: 'v3', type: '+', x: 2885, y: 2457, just: J('CAP a prop de la zona inundable, servei necessari i amb pacients vulnerables.', [0, 2]) },
  ...REF.crossings.map(([x, y], i) => ({ id: 'h' + i, type: 'hazard', x, y, just: J('Pont on la riera o el torrent creua la via: cal senyalitzar per evitar un segon desastre.', [0, 1, 2]) })),
  ...REF.cuts.slice(0, 3).map(([x, y], i) => ({ id: 'c' + i, type: 'cut', x: x + 60, y: y + 20, just: J('Tallar el pas inundable per evitar que entrin vehicles a l\'escenari.', [0, 1]) })),
  { id: 'z1', type: 'red', ...REF.zones.red, just: J('Edifici esfondrat amb víctimes atrapades: només rescat de bombers (intervenció).', [0, 1, 2]) },
  { id: 'z2', type: 'yellow', ...REF.zones.yellow, just: J('Els sanitaris reben els rescatats i fan el triatge i el suport vital; envolta la vermella.', [0, 1, 2]) },
  { id: 'z3', type: 'green', ...REF.zones.green, just: J('Perímetre exterior amb control d\'accés, suport logístic i el PMA.', [0, 1, 2]) },
  { id: 'p1', type: 'pma', ...REF.pma, just: J('Zona verda, ben comunicat per carretera, fora de la zona inundable: hi arriben tots els grups per coordinar.', [0, 1, 2, 3]) },
  { id: 'p2', type: 'psa', ...REF.psa, just: J('Zona segura a prop de l\'escenari, fora de la zona inundable i amb accés per a ambulàncies i helicòpter.', [0, 1, 2, 3]) },
  { id: 'p3', type: 'heli', ...REF.heli, just: J('Esplanada oberta del poliesportiu, a prop del PSA, sense obstacles per a l\'helicòpter.', [0, 1, 2]) },
  { id: 'r1', type: 'route', pts: REF.route, just: J('Arriba a l\'hospital per carretera i creua el torrent aigües amunt per evitar la zona inundada.', [0, 1, 2, 3]) }
];
