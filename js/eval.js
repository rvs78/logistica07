// Geometria i puntuació contra la solució de referència (spec §Avaluació). Mòdul pur: es pot provar amb node.
import { GRID, REF, GEO, INCIDENT, HOSPITAL, TYPES, WEIGHTS, PLACES } from '../data/scenario.js';

/* ---------------- Geometria ---------------- */
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const P = ([x, y]) => ({ x, y });
export function cellOf(p) {
  const c = Math.min(GRID.cols.length - 1, Math.max(0, Math.floor(p.x / GRID.cell)));
  const r = Math.min(GRID.rows - 1, Math.max(0, Math.floor(p.y / GRID.cell)));
  return GRID.cols[c] + (r + 1);
}
export function inPoly(p, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  let t = L ? ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a[0] + t * dx), p.y - (a[1] + t * dy));
}
export function lineDist(p, line) { let m = Infinity; for (let i = 1; i < line.length; i++) m = Math.min(m, segDist(p, line[i - 1], line[i])); return m; }
const polyDist = (p, poly) => inPoly(p, poly) ? 0 : lineDist(p, [...poly, poly[0]]);
export const floodDist = p => Math.min(...GEO.zpi.map(z => polyDist(p, z)));
export const inFlood = p => GEO.zpi.some(z => inPoly(p, z));
export const roadDist = p => Math.min(...GEO.roads.map(r => lineDist(p, r)));
export function placeNear(p) {
  let best = null, d = Infinity;
  for (const q of PLACES) { const k = dist(p, q); if (k < d) { d = k; best = q; } }
  return d <= 220 ? best.n : null;
}
// Àrea d'intersecció de dos cercles (analítica).
function circleInter(a, b) {
  const d = dist(a, b), r1 = a.r, r2 = b.r;
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a1 = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const a2 = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  const a3 = .5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return a1 + a2 - a3;
}
export function iou(a, b) { const i = circleInter(a, b); return i / (Math.PI * a.r * a.r + Math.PI * b.r * b.r - i); }
// Mostres cada 20 m d'una polilínia.
function sample(line, step = 20) {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1], [x1, y1] = line[i], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k <= n; k++) out.push({ x: x0 + (x1 - x0) * k / n, y: y0 + (y1 - y0) * k / n });
  }
  return out;
}
const clamp01 = v => Math.max(0, Math.min(1, v));
const km = m => m >= 1000 ? `${(m / 1000).toFixed(2).replace('.', ',')} km` : `${Math.round(m)} m`;
const ha = r => `${(Math.PI * r * r / 10000).toFixed(1).replace('.', ',')} ha`;

/* ---------------- Raster de zones inundables (25 m) ---------------- */
let RASTER = null;
function raster() {
  if (RASTER) return RASTER;
  const s = 25, nx = GRID.w / s, ny = GRID.h / s, near = new Uint8Array(nx * ny), core = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = { x: i * s + s / 2, y: j * s + s / 2 }, d = floodDist(p);
    core[j * nx + i] = d === 0 ? 1 : 0; near[j * nx + i] = d <= 150 ? 1 : 0;
  }
  return (RASTER = { s, nx, ny, near, core });
}

/* ---------------- Justificacions ---------------- */
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function justScore(el) {
  const T = TYPES[el.type]; if (!T || !el.just) return { score: 0, hits: [], chipOk: 0, chipKo: 0 };
  const txt = norm(el.just.text), hits = [...new Set(T.kw.filter(k => txt.includes(norm(k))))];
  const sel = el.just.chips || [], chipOk = sel.filter(i => T.chips[i]?.[1]).length, chipKo = sel.filter(i => T.chips[i] && !T.chips[i][1]).length;
  const kwS = clamp01(hits.length / 2), chipS = clamp01((chipOk - 1.5 * chipKo) / 2);
  const len = txt.trim().length < 20 ? .5 : 1;
  return { score: (kwS * .5 + chipS * .5) * len, hits, chipOk, chipKo };
}

/* ---------------- Avaluació ---------------- */
const fmtCell = p => cellOf(p);
export function evaluate(els) {
  const by = t => els.filter(e => e.type === t);
  const one = t => by(t)[0] || null;
  const W = WEIGHTS, items = [], warns = [], good = [];
  const add = (block, key, label, pts, max, el, detail) => { items.push({ block, key, label, pts: Math.round(pts * 10) / 10, max, pct: Math.round(100 * pts / max), el, detail }); return pts; };
  let sector = 0, command = 0, risk = 0;

  // ---- Sectorització
  const Z = { red: one('red'), yellow: one('yellow'), green: one('green') };
  for (const k of ['red', 'yellow', 'green']) {
    const z = Z[k], ref = REF.zones[k], max = W.sector[k], name = TYPES[k].name;
    if (!z) { sector += add('sector', k, name, 0, max, null, 'No col·locada'); warns.push(`Falta la ${name.toLowerCase()}.`); continue; }
    const d = dist(z, ref), o = iou(z, ref), inR = z.r >= ref.min && z.r <= ref.max;
    const cS = clamp01(1 - (d - 100) / 700), s = max * (.4 * cS + .4 * o + .2 * (inR ? 1 : 0));
    sector += add('sector', k, name, s, max, z, `centre a ${km(d)} de la referència · radi ${km(z.r)} (${ha(z.r)}) · referència ${km(ref.r)} (${ha(ref.r)}) · solapament ${Math.round(o * 100)} %`);
    if (!inR) warns.push(`${name}: el radi (${km(z.r)}) és ${z.r < ref.min ? 'massa petit' : 'massa gran'}; el marge raonable és ${km(ref.min)}–${km(ref.max)}.`);
    if (d > 400) warns.push(`${name}: el centre és a ${km(d)} del bloc esfondrat de F7.`);
  }
  {
    let s = 0, max = W.sector.nest; const det = [];
    if (Z.red && dist(Z.red, INCIDENT) <= Z.red.r) { s += 1.5; det.push('l\'edifici és dins la vermella'); } else if (Z.red) warns.push('La zona vermella no cobreix l\'edifici esfondrat de F7.');
    const inside = (a, b) => a && b && dist(a, b) + a.r <= b.r + 25;
    if (inside(Z.red, Z.yellow)) { s += 1.25; det.push('vermella dins la groga'); } else if (Z.red && Z.yellow) warns.push('La zona vermella ha de quedar tota dins la groga.');
    if (inside(Z.yellow, Z.green)) { s += 1.25; det.push('groga dins la verda'); } else if (Z.yellow && Z.green) warns.push('La zona groga ha de quedar tota dins la verda.');
    sector += add('sector', 'nest', 'Encaix de les zones', s, max, null, det.join(' · ') || 'Les zones no encaixen');
    if (s === max) good.push('Les tres zones encaixen bé i l\'edifici és dins la vermella.');
  }

  // ---- Comandament i assistència
  const zr = Z.red || REF.zones.red, zy = Z.yellow || REF.zones.yellow, zg = Z.green || REF.zones.green;
  const pma = one('pma'), psa = one('psa'), heli = one('heli'), route = one('route');
  if (pma) {
    let s = 0; const det = [], dI = dist(pma, INCIDENT), fl = floodDist(pma), rd = roadDist(pma);
    if (dist(pma, zg) <= zg.r && dist(pma, zy) > zy.r) { s += 4; det.push('a la zona verda'); }
    else warns.push(dist(pma, zy) <= zy.r ? 'El PMA és dins la zona groga o vermella: el comandament va a la zona verda.' : 'El PMA és fora de la zona verda: ha d\'estar dins del perímetre exterior.');
    if (fl > 40) { s += 3; det.push('fora de zona inundable'); } else warns.push('El PMA és dins o a tocar d\'una zona potencialment inundable.');
    if (rd <= 120) { s += 2; det.push(`a ${km(rd)} d'una via principal`); } else warns.push(`El PMA queda a ${km(rd)} de la via principal més propera: ha d'estar ben comunicat.`);
    if (dI >= 500 && dI <= 1600) { s += 1; det.push(`a ${km(dI)} de l'edifici`); }
    command += add('command', 'pma', TYPES.pma.name, s, W.command.pma, pma, det.join(' · '));
  } else { command += add('command', 'pma', TYPES.pma.name, 0, W.command.pma, null, 'No col·locat'); warns.push('Falta el PMA.'); }
  if (psa) {
    let s = 0; const det = [], dI = dist(psa, INCIDENT), rd = roadDist(psa);
    if (floodDist(psa) > 40) { s += 2; det.push('fora de zona inundable'); } else warns.push('El PSA és dins o a tocar d\'una zona potencialment inundable.');
    if (dist(psa, zr) > zr.r && dist(psa, REF.zones.red) > REF.zones.red.r) { s += 2; det.push('fora de la zona vermella'); } else warns.push('El PSA és dins la zona vermella: només hi entren els equips de rescat.');
    if (dI >= 300 && dI <= 1000) { s += 2; det.push(`proper a l'escenari (${km(dI)})`); } else warns.push(dI < 300 ? 'El PSA és massa a prop de l\'edifici.' : `El PSA és lluny de l'escenari (${km(dI)}).`);
    if (rd <= 220) { s += 1; det.push('accés per via principal'); }
    if (!pma || dist(psa, pma) > 100) { s += 1; } else warns.push('PMA i PSA gairebé al mateix lloc: no confonguis comandament (PMA) i assistència (PSA).');
    command += add('command', 'psa', TYPES.psa.name, s, W.command.psa, psa, det.join(' · '));
  } else { command += add('command', 'psa', TYPES.psa.name, 0, W.command.psa, null, 'No col·locat'); warns.push('Falta el PSA.'); }
  if (heli) {
    let s = 0; const det = [];
    if (psa && dist(heli, psa) <= 300) { s += 1; det.push(`a ${km(dist(heli, psa))} del PSA`); } else warns.push('El punt d\'aterratge ha d\'estar a prop del PSA.');
    if (floodDist(heli) > 40 && dist(heli, zr) > zr.r) { s += 1; det.push('zona segura'); } else warns.push('El punt d\'aterratge és en zona inundable o dins la vermella.');
    command += add('command', 'heli', TYPES.heli.name, s, W.command.heli, heli, det.join(' · '));
  } else { command += add('command', 'heli', TYPES.heli.name, 0, W.command.heli, null, 'No col·locat'); warns.push('Falta el punt d\'aterratge (H).'); }
  if (route && route.pts?.length > 1) {
    let s = 0; const det = [], pts = route.pts, a = P(pts[0]), b = P(pts[pts.length - 1]), smp = sample(pts);
    if (psa && dist(a, psa) <= 300) { s += 1; det.push('surt del PSA'); } else warns.push('La ruta ha de sortir del PSA.');
    if (dist(b, HOSPITAL) <= 300) { s += 2; det.push('arriba a l\'hospital'); } else warns.push(`La ruta no arriba a l'${HOSPITAL.label} (${HOSPITAL.cell}).`);
    if (!smp.some(p => dist(p, zr) < zr.r)) { s += 1; det.push('no travessa la vermella'); } else warns.push('La ruta travessa la zona vermella.');
    if (!smp.some(inFlood)) { s += 1; det.push('evita les zones inundables'); } else warns.push('La ruta travessa una zona potencialment inundable.');
    command += add('command', 'route', TYPES.route.name, s, W.command.route, route, det.join(' · '));
  } else { command += add('command', 'route', TYPES.route.name, 0, W.command.route, null, 'No dibuixada'); warns.push('Falta la ruta de les ambulàncies.'); }

  // ---- Mapa de risc
  const floods = by('flood').filter(f => f.pts?.length > 2);
  if (floods.length) {
    const R = raster(); let refN = 0, refHit = 0, stuN = 0, stuHit = 0;
    for (let j = 0; j < R.ny; j++) for (let i = 0; i < R.nx; i++) {
      const p = { x: i * R.s + R.s / 2, y: j * R.s + R.s / 2 }, k = j * R.nx + i, inS = floods.some(f => inPoly(p, f.pts));
      if (R.core[k]) { refN++; if (inS || floods.some(f => polyDist(p, f.pts) <= 120)) refHit++; }
      if (inS) { stuN++; if (R.near[k]) stuHit++; }
    }
    const rec = refN ? refHit / refN : 0, prec = stuN ? stuHit / stuN : 0, s = W.risk.flood * (.6 * rec + .4 * prec);
    risk += add('risk', 'flood', 'Zones inundables', s, W.risk.flood, null, `cobreix el ${Math.round(rec * 100)} % de la capa INUNCAT · el ${Math.round(prec * 100)} % del que has dibuixat hi coincideix`);
    if (rec < .5) warns.push('Les zones inundables dibuixades no cobreixen bona part de la capa INUNCAT (torrent dels Alous i rieres de l\'oest).');
    if (prec < .5) warns.push('Bona part de les zones inundables dibuixades no coincideix amb la capa INUNCAT.');
  } else { risk += add('risk', 'flood', 'Zones inundables', 0, W.risk.flood, null, 'No dibuixades'); warns.push('Falta dibuixar les zones potencialment inundables (pas 1).'); }
  {
    const vt = els.filter(e => TYPES[e.type]?.vuln);
    const hits = REF.vulnerable.filter(v => vt.some(e => e.type === v.t && dist(e, v) <= 250));
    const prec = vt.length ? vt.filter(e => floodDist(e) <= 600).length / vt.length : 0;
    const s = W.risk.vuln * (.75 * hits.length / REF.vulnerable.length + .25 * prec);
    risk += add('risk', 'vuln', 'Elements vulnerables', s, W.risk.vuln, null, `${hits.length} de ${REF.vulnerable.length} de referència trobats${hits.length ? ': ' + hits.map(h => h.n).join('; ') : ''}`);
    REF.vulnerable.filter(v => !hits.includes(v)).forEach(v => warns.push(`No has marcat un element vulnerable clau: ${v.n}.`));
    vt.filter(e => floodDist(e) > 600).forEach(e => warns.push(`${TYPES[e.type].name} a ${cellOf(e)}: és lluny de les zones inundables.`));
  }
  {
    const hz = by('hazard'), found = REF.crossings.filter(c => hz.some(h => dist(h, P(c)) <= 200));
    const prec = hz.length ? hz.filter(h => REF.crossings.some(c => dist(h, P(c)) <= 200)).length / hz.length : 0;
    const s = W.risk.hazard * (.7 * clamp01(found.length / 6) + .3 * prec);
    risk += add('risk', 'hazard', 'Perills senyalitzats', s, W.risk.hazard, null, `${found.length} de ${REF.crossings.length} creuaments perillosos trobats · ${hz.length} senyals posats`);
    if (found.length < 3) warns.push('Has senyalitzat pocs creuaments de la riera o el torrent amb vies.');
    const ct = by('cut'), cf = REF.cuts.filter(c => ct.some(h => dist(h, P(c)) <= 220));
    risk += add('risk', 'cut', 'Vies tallades', W.risk.cut * clamp01(cf.length / 2), W.risk.cut, null, `${cf.length} vies clau tallades (de ${REF.cuts.length} a prop de l'escenari) · ${ct.length} talls posats`);
    if (!ct.length) warns.push('No has tallat cap via d\'accés a l\'escenari o inundable.');
  }

  // ---- Justificacions
  const justEls = els.filter(e => TYPES[e.type]);
  const js = justEls.map(e => ({ e, ...justScore(e) }));
  const jAvg = js.length ? js.reduce((a, b) => a + b.score, 0) / js.length : 0;
  const just = W.just * jAvg;
  items.push({ block: 'just', key: 'just', label: 'Justificacions', pts: Math.round(just * 10) / 10, max: W.just, pct: Math.round(jAvg * 100), detail: `${js.length} justificacions · mitjana ${Math.round(jAvg * 100)} %` });
  js.filter(j => j.score < .4).forEach(j => warns.push(`Justificació fluixa a ${TYPES[j.e.type].name} (${cellOf(j.e.type === 'route' || j.e.type === 'flood' ? P(j.e.pts[0]) : j.e)}): explica el criteri de la unitat.`));

  const total = sector + command + risk + just;
  const blocks = [
    { k: 'sector', n: 'Sectorització', pts: sector, max: 40 }, { k: 'command', n: 'Comandament i assistència', pts: command, max: 25 },
    { k: 'risk', n: 'Mapa de risc', pts: risk, max: 20 }, { k: 'just', n: 'Justificacions', pts: just, max: 15 }
  ].map(b => ({ ...b, pts: Math.round(b.pts * 10) / 10, pct: Math.round(100 * b.pts / b.max) }));
  const grade = Math.round((1 + 9 * total / 100) * 10) / 10;
  const qual = grade >= 9 ? 'Excel·lent' : grade >= 7 ? 'Notable' : grade >= 6 ? 'Bé' : grade >= 5 ? 'Suficient' : 'Insuficient';
  return { total: Math.round(total * 10) / 10, grade, qual, blocks, items, warns: [...new Set(warns)], good, justs: js, sectorPct: Math.round(100 * sector / 40) };
}

/* Descripció d'on és un element (quadrícula i lloc proper). */
export function where(e) {
  const p = e.pts ? P(e.pts[0]) : e;
  const n = placeNear(p);
  return cellOf(p) + (n ? ` · ${n}` : '');
}
