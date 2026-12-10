// Editor del mapa (REQ-03–05): zoom, desplaçament, eines, arrossegar, zones redimensionables. Coordenades en metres.
import { VIEW, GRID, INCIDENT, TYPES, REF, GEO } from '../data/scenario.js';
import { cellOf } from './eval.js';

const NS = 'http://www.w3.org/2000/svg';
const BASE = './assets/img/mapa-rubi.svg';
const ZSTYLE = {
  red: { stroke: '#C62828', dash: '', w: 22, fill: 'rgba(198,40,40,.16)' },
  yellow: { stroke: '#B58900', dash: '70 34', w: 22, fill: 'rgba(224,176,0,.10)' },
  green: { stroke: '#2E7D32', dash: '2 42', w: 24, fill: 'rgba(46,125,50,.06)' }
};
const LABEL = { red: 'Zona vermella', yellow: 'Zona groga', green: 'Zona verda' };
const pathD = (pts, close) => 'M' + pts.map(p => `${Math.round(p[0])} ${Math.round(p[1])}`).join(' L') + (close ? 'Z' : '');

/* Dibuix d'un element en SVG (k = metres per píxel de pantalla, per mantenir la mida de les fitxes). */
export function elSVG(e, k, { sel = false, ref = false } = {}) {
  const T = TYPES[e.type], id = ref ? '' : ` data-id="${e.id}"`, cls = `el ${e.type}${sel ? ' sel' : ''}${ref ? ' ref' : ''}${e.pend && !ref ? ' pend' : ''}`;
  const R = 13.5 * k, sw = 2.2 * k, fs = 12.5 * k;
  if (T.kind === 'zone') {
    const z = ZSTYLE[e.type], op = ref ? ' opacity=".9"' : '';
    let s = `<g class="${cls}"${id}${op}><circle class="body" cx="${e.x}" cy="${e.y}" r="${e.r}" fill="${ref ? 'none' : z.fill}" stroke="${z.stroke}" stroke-width="${ref ? z.w * .7 : z.w}" stroke-dasharray="${z.dash}" stroke-linecap="round"/>`;
    if (!ref) s += `<text x="${e.x}" y="${e.y - e.r - 6 * k}" text-anchor="middle" font-size="${13 * k}" font-weight="700" fill="${z.stroke}" stroke="#fff" stroke-width="${4 * k}" paint-order="stroke" pointer-events="none">${LABEL[e.type]}</text>`;
    if (sel) s += `<circle class="hmove" cx="${e.x}" cy="${e.y}" r="${11 * k}" fill="#fff" stroke="${z.stroke}" stroke-width="${3 * k}"/>
      <circle class="hsize" cx="${e.x + e.r}" cy="${e.y}" r="${13 * k}" fill="${z.stroke}" stroke="#fff" stroke-width="${3 * k}"/>
      <path d="M${e.x + e.r - 6 * k} ${e.y} h${12 * k} M${e.x + e.r + 3 * k} ${e.y - 3 * k} l${3 * k} ${3 * k} l${-3 * k} ${3 * k} M${e.x + e.r - 3 * k} ${e.y - 3 * k} l${-3 * k} ${3 * k} l${3 * k} ${3 * k}" stroke="#fff" stroke-width="${1.6 * k}" fill="none" pointer-events="none"/>`;
    return s + '</g>';
  }
  if (T.kind === 'poly') {
    return `<g class="${cls}"${id}><path class="body" d="${pathD(e.pts, true)}" fill="url(#hatch)" stroke="#1F6FB2" stroke-width="${ref ? 10 : 14}" stroke-linejoin="round"${ref ? ' stroke-dasharray="30 18"' : ''}/>${sel ? e.pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${6 * k}" fill="#1F6FB2"/>`).join('') : ''}</g>`;
  }
  if (T.kind === 'line') {
    const last = e.pts[e.pts.length - 1], prev = e.pts[e.pts.length - 2] || e.pts[0];
    const a = Math.atan2(last[1] - prev[1], last[0] - prev[0]), L = 22 * k;
    const head = `M${last[0]} ${last[1]} L${last[0] - L * Math.cos(a - .45)} ${last[1] - L * Math.sin(a - .45)} L${last[0] - L * Math.cos(a + .45)} ${last[1] - L * Math.sin(a + .45)}Z`;
    const col = ref ? '#5B2A80' : '#1E2742';
    return `<g class="${cls}"${id}><path class="hit" d="${pathD(e.pts)}" stroke="transparent" stroke-width="${22 * k}" fill="none"/><path class="body" d="${pathD(e.pts)}" fill="none" stroke="${col}" stroke-width="${5 * k}" stroke-dasharray="${14 * k} ${7 * k}" stroke-linejoin="round" stroke-linecap="round"/><path d="${head}" fill="${col}"/>${sel ? e.pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${5 * k}" fill="${col}"/>`).join('') : ''}</g>`;
  }
  // Fitxes
  const x = e.x, y = e.y, ring = sel ? `<circle cx="${x}" cy="${y}" r="${R + 7 * k}" fill="none" stroke="#D9774B" stroke-width="${3 * k}" stroke-dasharray="${5 * k} ${4 * k}"/>` : '';
  const g = s => `<g class="${cls}"${id}${ref ? ' opacity=".8"' : ''}>${ring}${s}</g>`;
  const rc = ref ? '#5B2A80' : '#1E2742';
  switch (e.type) {
    case 'hazard': return g(`<path class="body" d="M${x} ${y - R * 1.15} L${x + R * 1.1} ${y + R * .8} H${x - R * 1.1}Z" fill="#FFF3C4" stroke="${rc}" stroke-width="${sw}" stroke-linejoin="round"/><path d="M${x} ${y - R * .4} V${y + R * .15} M${x} ${y + R * .42} v.1" stroke="${rc}" stroke-width="${sw * 1.1}" stroke-linecap="round"/>`);
    case 'cut': return g(`<circle class="body" cx="${x}" cy="${y}" r="${R}" fill="#fff" stroke="#B3261E" stroke-width="${sw}"/><path d="M${x - R * .6} ${y - R * .6} L${x + R * .6} ${y + R * .6} M${x + R * .6} ${y - R * .6} L${x - R * .6} ${y + R * .6}" stroke="#B3261E" stroke-width="${sw}" stroke-linecap="round"/>`);
    case 'pma': return g(`<path d="M${x} ${y + R} V${y - R * 1.5}" stroke="${rc}" stroke-width="${sw}"/><path class="body" d="M${x} ${y - R * 1.5} L${x + R * 1.5} ${y - R * 1.0} L${x} ${y - R * .5}Z" fill="${rc}"/><rect x="${x - R * .2}" y="${y + R * .35}" width="${R * 2.4}" height="${R * 1.1}" rx="${R * .25}" fill="#fff" stroke="${rc}" stroke-width="${sw * .6}"/><text x="${x + R}" y="${y + R * 1.17}" text-anchor="middle" font-size="${fs * .78}" font-weight="800" fill="${rc}">PMA</text>`);
    case 'psa': return g(`<rect class="body" x="${x - R}" y="${y - R}" width="${2 * R}" height="${2 * R}" rx="${R * .2}" fill="#fff" stroke="#C62828" stroke-width="${sw}"/><path d="M${x} ${y - R * .6} V${y + R * .6} M${x - R * .6} ${y} H${x + R * .6}" stroke="#C62828" stroke-width="${sw * 1.4}"/><text x="${x}" y="${y + R * 1.9}" text-anchor="middle" font-size="${fs * .78}" font-weight="800" fill="#C62828" stroke="#fff" stroke-width="${3 * k}" paint-order="stroke">PSA</text>`);
    case 'heli': return g(`<circle class="body" cx="${x}" cy="${y}" r="${R}" fill="#fff" stroke="${rc}" stroke-width="${sw}"/><text x="${x}" y="${y + fs * .38}" text-anchor="middle" font-size="${fs * 1.1}" font-weight="800" fill="${rc}">H</text>`);
    default: return g(`<circle class="body" cx="${x}" cy="${y}" r="${R}" fill="#fff" stroke="${rc}" stroke-width="${sw}"/><text x="${x}" y="${y + fs * .36}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${rc}">${T.glyph}</text>`);
  }
}
const DEFS = `<defs><pattern id="hatch" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="40" height="40" fill="rgba(31,111,178,.10)"/><line x1="0" y1="0" x2="0" y2="40" stroke="#1F6FB2" stroke-width="9"/></pattern></defs>`;
const incidentSVG = k => `<g class="incident" pointer-events="none"><circle cx="${INCIDENT.x}" cy="${INCIDENT.y}" r="${22 * k}" fill="#fff" stroke="#B3261E" stroke-width="${3 * k}"/><path d="M${INCIDENT.x - 10 * k} ${INCIDENT.y - 10 * k} l${20 * k} ${20 * k} M${INCIDENT.x + 10 * k} ${INCIDENT.y - 10 * k} l${-20 * k} ${20 * k}" stroke="#B3261E" stroke-width="${4 * k}" stroke-linecap="round"/><text x="${INCIDENT.x}" y="${INCIDENT.y + 40 * k}" text-anchor="middle" font-size="${12 * k}" font-weight="800" fill="#B3261E" stroke="#fff" stroke-width="${4 * k}" paint-order="stroke">Bloc esfondrat</text></g>`;

/* Elements de la solució de referència (per superposar i per a l'informe). */
export const REF_ELS = [
  ...GEO.zpi.map((pts, i) => ({ id: 'rf' + i, type: 'flood', pts })),
  ...['green', 'yellow', 'red'].map(k => ({ id: 'rz' + k, type: k, ...REF.zones[k] })),
  { id: 'rp', type: 'pma', ...REF.pma }, { id: 'rs', type: 'psa', ...REF.psa }, { id: 'rh', type: 'heli', ...REF.heli },
  { id: 'rr', type: 'route', pts: REF.route },
  ...REF.crossings.map(([x, y], i) => ({ id: 'rc' + i, type: 'hazard', x, y })),
  ...REF.vulnerable.map((v, i) => ({ id: 'rv' + i, type: v.t, x: v.x, y: v.y }))
];
const ORDER = ['flood', 'green', 'yellow', 'red', 'route', 'cut', 'hazard', '+', 'E', 'B', 'P', 'heli', 'psa', 'pma'];
const sortEls = els => [...els].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));

/* SVG complet per exportar (mapa sencer). */
export function overlaySVG(els, { ref = false, k = 4.2 } = {}) {
  const body = sortEls(els).map(e => elSVG(e, k, { ref })).join('');
  return `<svg xmlns="${NS}" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" width="${VIEW.w}" height="${VIEW.h}" font-family="Arial, Helvetica, sans-serif">${DEFS}${body}${incidentSVG(k)}</svg>`;
}
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
/** PNG (dataURL) del mapa amb els elements, per al PDF. */
export async function mapPNG(els, { ref = false, px = 1400 } = {}) {
  const h = Math.round(px * VIEW.h / VIEW.w), c = document.createElement('canvas'); c.width = px; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, px, h);
  const base = await loadImg(BASE); g.drawImage(base, 0, 0, px, h);
  const k = VIEW.w / px * 2.1, svg = overlaySVG(els, { ref, k });
  const ov = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); g.drawImage(ov, 0, 0, px, h);
  return c.toDataURL('image/jpeg', .86);
}

export class MapEditor {
  constructor(host, o) {
    this.o = o; this.host = host; this.vb = { ...VIEW }; this.armed = null; this.draft = null; this.sel = null; this.els = []; this.showRef = false;
    host.innerHTML = `<div class="mapbox">
      <svg class="map" xmlns="${NS}" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" role="application" aria-label="Mapa de Rubí amb quadrícula A a I i 1 a 10" font-family="DM Sans, Arial, sans-serif">
        ${DEFS}<image href="${BASE}" x="${VIEW.x}" y="${VIEW.y}" width="${VIEW.w}" height="${VIEW.h}" preserveAspectRatio="none"/>
        <g class="lyr-ref"></g><g class="lyr-els"></g><g class="lyr-inc"></g><g class="lyr-draft"></g>
      </svg>
      <div class="mapctl" role="group" aria-label="Zoom">
        <button class="iconbtn" data-z="in" aria-label="Apropa" title="Apropa">${o.ic('zoom-in')}</button>
        <button class="iconbtn" data-z="out" aria-label="Allunya" title="Allunya">${o.ic('zoom-out')}</button>
        <button class="iconbtn" data-z="fit" aria-label="Mapa sencer" title="Mapa sencer">${o.ic('focus-centered')}</button>
        <button class="iconbtn" data-z="f7" aria-label="Centra a F7" title="Centra a F7">${o.ic('target')}</button>
      </div>
      <div class="cellhint" aria-hidden="true"></div>
      <div class="drawbar" hidden></div>
    </div>`;
    this.svg = host.querySelector('svg'); this.lEls = host.querySelector('.lyr-els'); this.lRef = host.querySelector('.lyr-ref');
    this.lInc = host.querySelector('.lyr-inc'); this.lDraft = host.querySelector('.lyr-draft'); this.hint = host.querySelector('.cellhint'); this.bar = host.querySelector('.drawbar');
    host.querySelector('.mapctl').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const z = b.dataset.z;
      if (z === 'in') this.zoom(.7); else if (z === 'out') this.zoom(1 / .7); else if (z === 'fit') this.setVB({ ...VIEW }); else this.focus(INCIDENT, 1700); });
    this.bindPointer();
    this.ro = new ResizeObserver(() => this.redraw()); this.ro.observe(this.svg);
  }
  destroy() { this.ro.disconnect(); }
  get k() { const r = this.svg.getBoundingClientRect(); return r.width ? Math.max(this.vb.w / r.width, this.vb.h / r.height) : 4; }
  toMap(cx, cy) { const p = this.svg.createSVGPoint(); p.x = cx; p.y = cy; const m = this.svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const q = p.matrixTransform(m.inverse()); return { x: q.x, y: q.y }; }
  inGrid(p) { return p.x >= 0 && p.y >= 0 && p.x <= GRID.w && p.y <= GRID.h; }
  setVB(v) {
    const minW = 700, maxW = VIEW.w * 1.15; const w = Math.max(minW, Math.min(maxW, v.w)), h = w * VIEW.h / VIEW.w;
    const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
    this.vb = { x: Math.max(VIEW.x - 600, Math.min(VIEW.x + VIEW.w - w + 600, cx - w / 2)), y: Math.max(VIEW.y - 600, Math.min(VIEW.y + VIEW.h - h + 600, cy - h / 2)), w, h };
    this.svg.setAttribute('viewBox', `${this.vb.x} ${this.vb.y} ${this.vb.w} ${this.vb.h}`); this.redraw();
  }
  zoom(f, at) { const c = at || { x: this.vb.x + this.vb.w / 2, y: this.vb.y + this.vb.h / 2 }; const w = this.vb.w * f, h = this.vb.h * f;
    this.setVB({ x: c.x - (c.x - this.vb.x) * f, y: c.y - (c.y - this.vb.y) * f, w, h }); }
  focus(p, w) { const h = w * VIEW.h / VIEW.w; this.setVB({ x: p.x - w / 2, y: p.y - h / 2, w, h }); }
  render(els, sel) { this.els = els; this.sel = sel; this.redraw(); }
  setRef(on) { this.showRef = on; this.redraw(); }
  redraw() {
    const k = this.k;
    this.lEls.innerHTML = sortEls(this.els).map(e => elSVG(e, k, { sel: e.id === this.sel })).join('');
    this.lRef.innerHTML = this.showRef ? sortEls(REF_ELS).map(e => elSVG(e, k, { ref: true })).join('') : '';
    this.lInc.innerHTML = incidentSVG(k);
    this.drawDraft();
  }
  /* ---- Eines ---- */
  arm(type) {
    this.cancelDraft(); this.armed = type;
    this.svg.classList.toggle('armed', !!type);
    if (type && ['poly', 'line'].includes(TYPES[type].kind)) this.startDraft(type);
  }
  startDraft(type) {
    this.draft = { type, pts: [] };
    const T = TYPES[type];
    this.bar.hidden = false;
    this.bar.innerHTML = `<span>${this.o.ic(T.icon)} <b>${T.short}</b>: toca el mapa per afegir punts${T.kind === 'poly' ? ' (mínim 3)' : ' (del PSA a l\'hospital)'}.</span>
      <button class="btn sm ghost" data-d="undo">${this.o.ic('arrow-back-up')} Punt</button>
      <button class="btn sm ghost" data-d="cancel">${this.o.ic('x')} Cancel·la</button>
      <button class="btn sm" data-d="done" disabled>${this.o.ic('check')} Acaba</button>`;
    this.bar.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return;
      if (b.dataset.d === 'undo') { this.draft.pts.pop(); this.drawDraft(); }
      else if (b.dataset.d === 'cancel') { this.arm(null); this.o.armed(null); }
      else this.finishDraft(); };
    this.drawDraft();
  }
  drawDraft() {
    if (!this.draft) { this.lDraft.innerHTML = ''; return; }
    const k = this.k, d = this.draft, T = TYPES[d.type], pts = d.pts;
    const need = T.kind === 'poly' ? 3 : 2, btn = this.bar.querySelector('[data-d="done"]'); if (btn) btn.disabled = pts.length < need;
    if (!pts.length) { this.lDraft.innerHTML = ''; return; }
    const col = T.kind === 'poly' ? '#1F6FB2' : '#1E2742';
    this.lDraft.innerHTML = `<path d="${pathD(pts, T.kind === 'poly' && pts.length > 2)}" fill="${T.kind === 'poly' ? 'url(#hatch)' : 'none'}" stroke="${col}" stroke-width="${4 * k}" stroke-dasharray="${10 * k} ${6 * k}"/>` +
      pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${(i ? 6 : 9) * k}" fill="${i ? col : '#fff'}" stroke="${col}" stroke-width="${3 * k}"/>`).join('');
  }
  finishDraft() {
    const d = this.draft; if (!d) return; const T = TYPES[d.type];
    if (d.pts.length < (T.kind === 'poly' ? 3 : 2)) return;
    const geom = { pts: d.pts.map(p => [Math.round(p[0]), Math.round(p[1])]) };
    this.cancelDraft(); this.armed = null; this.svg.classList.remove('armed'); this.o.armed(null);
    this.o.place(d.type, geom);
  }
  cancelDraft() { this.draft = null; this.bar.hidden = true; this.bar.innerHTML = ''; this.lDraft.innerHTML = ''; }
  placeAt(type, p) {
    const T = TYPES[type];
    if (!this.inGrid(p)) { this.o.toast('Col·loca-ho dins de la quadrícula.'); return; }
    const geom = T.kind === 'zone' ? { x: Math.round(p.x), y: Math.round(p.y), r: T.r0 } : { x: Math.round(p.x), y: Math.round(p.y) };
    this.o.place(type, geom);
  }
  /* ---- Punter: desplaçar, moure, redimensionar, col·locar ---- */
  bindPointer() {
    const svg = this.svg, pts = new Map(); let act = null, pinch = null;
    svg.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, this.toMap(e.clientX, e.clientY)); }, { passive: false });
    svg.addEventListener('pointermove', e => {
      const p = this.toMap(e.clientX, e.clientY);
      this.hint.textContent = this.inGrid(p) ? cellOf(p) : ''; this.hint.style.opacity = this.inGrid(p) ? 1 : 0;
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 10) { this.zoom(pinch.d / d, this.toMap((a.x + b.x) / 2, (a.y + b.y) / 2)); pinch.d = d; }
        return;
      }
      if (!act) return;
      const dx = e.clientX - act.sx, dy = e.clientY - act.sy; if (Math.hypot(dx, dy) > 4) act.moved = true;
      if (act.kind === 'pan') { const k = this.k; this.vb.x = act.vb.x - dx * k; this.vb.y = act.vb.y - dy * k; this.svg.setAttribute('viewBox', `${this.vb.x} ${this.vb.y} ${this.vb.w} ${this.vb.h}`); }
      else if (act.kind === 'move') {
        const e0 = act.el, q = this.toMap(e.clientX, e.clientY), ddx = q.x - act.p0.x, ddy = q.y - act.p0.y;
        if (e0.pts) e0.pts = act.orig.pts.map(([x, y]) => [x + ddx, y + ddy]); else { e0.x = act.orig.x + ddx; e0.y = act.orig.y + ddy; }
        this.redraw();
      } else if (act.kind === 'size') {
        const q = this.toMap(e.clientX, e.clientY), z = act.el; z.r = Math.max(60, Math.min(2500, Math.round(Math.hypot(q.x - z.x, q.y - z.y))));
        this.redraw(); this.o.resizing && this.o.resizing(z);
      }
    });
    const end = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (!act || pts.size) return;
      const a = act; act = null; svg.classList.remove('grabbing');
      if (a.kind === 'pan' && !a.moved) {
        const p = this.toMap(e.clientX, e.clientY);
        if (this.draft) { if (this.inGrid(p)) { this.draft.pts.push([p.x, p.y]); this.drawDraft(); } return; }
        if (this.armed) { const t = this.armed; this.arm(null); this.o.armed(null); this.placeAt(t, p); return; }
        this.o.select(a.tapSel || null);
      } else if (a.kind === 'move') {
        if (!a.moved) { this.o.select(a.el.id); return; }
        const e0 = a.el; if (e0.pts) e0.pts = e0.pts.map(([x, y]) => [Math.round(x), Math.round(y)]); else { e0.x = Math.round(e0.x); e0.y = Math.round(e0.y); }
        this.o.moved(e0, a.orig);
      } else if (a.kind === 'size') { if (a.moved) this.o.resized(a.el, a.orig); else this.o.select(a.el.id); }
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; act = null; return; }
      const g = e.target.closest('[data-id]'), base = { sx: e.clientX, sy: e.clientY, moved: false };
      if (g && !this.draft && !this.armed && !this.o.readonly) {
        const el = this.els.find(x => x.id === g.dataset.id); if (!el) return;
        const orig = JSON.parse(JSON.stringify(el));
        if (e.target.classList.contains('hsize')) act = { ...base, kind: 'size', el, orig };
        // Una zona no seleccionada no es mou: es pot desplaçar el mapa per sobre i un toc la selecciona.
        else if (['zone', 'poly', 'line'].includes(TYPES[el.type].kind) && el.id !== this.sel) act = { ...base, kind: 'pan', vb: { ...this.vb }, tapSel: el.id };
        else act = { ...base, kind: 'move', el, orig, p0: this.toMap(e.clientX, e.clientY) };
        svg.classList.add('grabbing');
      } else act = { ...base, kind: 'pan', vb: { ...this.vb } };
    });
  }
  /* Arrossegar des de la barra d'elements (ratolí i dit). */
  dragFromPalette(type, e, chip) {
    const ghost = document.createElement('div'); ghost.className = 'dragghost'; ghost.innerHTML = chip; document.body.appendChild(ghost);
    const sx = e.clientX, sy = e.clientY; let moved = false;
    const mv = ev => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) moved = true; ghost.style.transform = `translate(${ev.clientX - 22}px, ${ev.clientY - 22}px)`; ghost.style.opacity = moved ? 1 : 0;
      const over = this.svg.getBoundingClientRect(); this.host.classList.toggle('dropping', ev.clientX > over.left && ev.clientX < over.right && ev.clientY > over.top && ev.clientY < over.bottom); };
    const up = ev => {
      document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      ghost.remove(); this.host.classList.remove('dropping'); document.body.classList.remove('dragging');
      if (!moved) { this.o.paletteTap(type); return; }
      const r = this.svg.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
      const kind = TYPES[type].kind;
      if (kind === 'poly' || kind === 'line') { this.o.paletteTap(type); return; }
      this.placeAt(type, this.toMap(ev.clientX, ev.clientY));
    };
    document.body.classList.add('dragging'); mv(e);
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
}
