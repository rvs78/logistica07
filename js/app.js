// «Sectoritza Rubí» · encaminament, estat, entrada, instruccions, activitat i valoració (spec 002).
import { PASS_SHA256, EMAIL_RE, STORE, VERSION, APP_NAME, ACTIVITY, MODULE, COURSE, GROUP, RA, SCHOOL, AUTHOR, EMAIL, COVER } from './config.js';
import { TYPES, STEPS, LINKS, INCIDENT, HOSPITAL } from '../data/scenario.js';
import { $, $$, esc, ic, dialog, toast, fmtClock } from './ui.js';
import { MapEditor } from './map.js';
import { evaluate, where, cellOf } from './eval.js';
import { buildReport } from './report.js';

const app = $('#app');
let s = null, map = null, timer = null, undo = [], armed = null, cleanup = () => {};
const save = () => { if (!s) return; try { localStorage.setItem(STORE, JSON.stringify(s)); localStorage.setItem(STORE + ':' + s.email, JSON.stringify(s)); } catch { /* */ } };
const fresh = (email, name) => ({ v: VERSION, email, name, created: Date.now(), active: 0, els: [], log: [], seq: 0, seen: false, attempts: [], view: 'map' });
const opClock = sec => `H+${fmtClock(sec)}`;
const TIPS = {
  flood: 'Capa «Zones potencialment inundables» del Mapa de protecció civil (Riscos naturals › Risc inundacions).',
  vuln: 'Serveis i persones que la riuada pot afectar: dins d\'una zona inundable o en una quadrícula veïna.',
  hazard: 'Riscos que poden causar noves víctimes: ponts, guals i passos on la riera o el torrent creuen una via.',
  cut: 'Evitar un «segon desastre»: tallar els passos inundables i deixar lliures els accessos dels equips.',
  red: 'Zona més afectada (calenta): només els equips de rescat.',
  yellow: 'Zona templada: sanitaris que reben els rescatats i fan el triatge. Ningú innecessari.',
  green: 'Zona freda: perímetre exterior amb els equips de suport i el PMA.',
  pma: 'Centre de comandament tècnic a prop del sinistre: zona verda, lloc ben comunicat, hi són representats tots els grups d\'acció.',
  psa: 'Rep les víctimes rescatades, les classifica i dona suport vital: zona segura, a prop, bons accessos i zona d\'aterratge.',
  heli: 'Zona d\'aterratge per a helicòpters al costat del PSA.',
  route: 'Evacuació: trasllat de les víctimes fins al centre sanitari.'
};
const tipOf = t => TIPS[TYPES[t].vuln ? 'vuln' : t];
const art = t => ({ red: 'la', yellow: 'la', green: 'la', flood: 'la', route: 'la', cut: 'la', hazard: 'el', pma: 'el', psa: 'el', heli: 'el' }[t] || 'el');

/* ---------------- Capçalera ---------------- */
function header() {
  const fs = !!document.fullscreenElement;
  $('#hdr').innerHTML = `
    <a class="brand" href="#" id="home" aria-label="${APP_NAME}">${mark()}<span><b>${APP_NAME}</b><small>${ACTIVITY} · ${GROUP}</small></span></a>
    ${s ? `<div class="score"><span class="who" title="${esc(s.email)}">${esc(s.name)}</span>
      <span class="clock" title="Temps d'operació">${ic('clock')}<b id="opclk">${opClock(s.active)}</b></span></div>
    <nav class="tools">
      <button class="iconbtn" id="b-help" aria-label="Instruccions" title="Instruccions">${ic('help')}</button>
      <button class="iconbtn" id="b-fs" aria-label="${fs ? 'Surt de pantalla completa' : 'Pantalla completa'}" title="Pantalla completa (F)">${ic(fs ? 'minimize' : 'maximize')}</button>
      ${s.view === 'map' ? `<button class="btn sm case" id="b-eval" aria-label="Desa i avalua">${ic('device-floppy')} Desa i avalua</button>` : `<button class="btn sm ghost light" id="b-map">${ic('map-2')} Torna al mapa</button>`}
      <button class="iconbtn" id="b-out" aria-label="Surt" title="Surt">${ic('logout')}</button>
    </nav>` : '<span></span>'}`;
  $('#home').onclick = e => e.preventDefault();
  if (!s) return;
  $('#b-help').onclick = intro;
  $('#b-fs').onclick = toggleFS;
  $('#b-eval') && ($('#b-eval').onclick = askEval);
  $('#b-map') && ($('#b-map').onclick = () => go('map'));
  $('#b-out').onclick = () => {
    const d = dialog('Vols sortir?', `<p>El mapa queda desat en aquest navegador. Si tornes a entrar amb el mateix correu, continues on ho havies deixat.</p>
      <div class="row end"><button class="btn ghost" data-close>Cancel·la</button><button class="btn" id="bye">${ic('logout')} Surt</button></div>`);
    $('#bye', d.el).onclick = () => { save(); s = null; d.close(); render(); };
  };
}
const mark = () => `<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#7CC47F" stroke-width="3" stroke-dasharray="1.5 4.5" stroke-linecap="round"/><circle cx="20" cy="20" r="11" fill="none" stroke="#E0B000" stroke-width="3" stroke-dasharray="5 3"/><circle cx="20" cy="20" r="5" fill="#E35D5D"/></svg>`;
function toggleFS() {
  try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch { /* */ }
}
document.addEventListener('fullscreenchange', () => { document.body.classList.toggle('fs', !!document.fullscreenElement); document.body.classList.remove('hdr-open'); header(); setTimeout(() => map && map.redraw(), 200); });
document.addEventListener('keydown', e => {
  if (!s || e.target.closest('input, textarea, select, .modal')) return;
  if (e.key === 'f' || e.key === 'F') toggleFS();
  if (e.key === 'Escape' && map && (map.armed || map.draft)) { map.arm(null); setArmed(null); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && s.view === 'map' && map?.sel) delEl(map.sel);
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && s.view === 'map') doUndo();
});

/* ---------------- Encaminament ---------------- */
function render() {
  cleanup(); cleanup = () => {}; map = null;
  header();
  if (!s) return login();
  document.body.dataset.screen = s.view;
  if (s.view === 'result' && s.attempts.length) resultScreen(); else { s.view = 'map'; activity(); }
  if (!s.seen) intro();
}
const go = v => { s.view = v; save(); render(); };

/* ---------------- Entrada ---------------- */
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function login() {
  document.body.dataset.screen = 'login';
  app.innerHTML = `
  <section class="login">
    <div class="lcol">
      <p class="kicker">${esc(MODULE)} · ${GROUP} · ${RA}</p>
      <h1>Sectoritza <em>Rubí</em></h1>
      <p class="lead">Riuada nocturna i un bloc de pisos esfondrat a <b>F7</b>. Passa al mapa interactiu el que vas dibuixar a la fitxa: zones inundables, elements vulnerables, perills, <b>zones vermella, groga i verda</b>, PMA, PSA i ruta. Justifica cada decisió i obtén la valoració i l'informe PDF.</p>
      <form id="lg" novalidate>
        <label class="field">Nom i cognoms<input name="name" autocomplete="name" required placeholder="Com sortirà a l'informe"></label>
        <label class="field">Correu de l'institut<input name="email" type="email" autocomplete="email" required placeholder="nom@isvh.cat"></label>
        <label class="field">Contrasenya de classe<input name="pass" type="password" autocomplete="current-password" required></label>
        <button class="btn big">${ic('player-play')} Entra</button>
        <p class="err" id="lgErr" role="alert"></p>
      </form>
      <p class="note">${ic('device-floppy')} El mapa es desa en aquest navegador. Si tornes a entrar amb el mateix correu, continues on ho havies deixat.</p>
    </div>
    <div class="lart">
      <figure class="ltile">
        ${COVER ? `<img src="${COVER}" alt="Equips d'emergència en un carrer inundat de nit" onerror="this.onerror=null;this.src='./assets/img/mapa-rubi.svg';this.classList.add('fallback');this.closest('.lart').querySelector('.ainote').hidden=true">`
          : `<img class="fallback" src="./assets/img/mapa-rubi.svg" alt="Mapa de Rubí amb la quadrícula de l'activitat">`}
        <figcaption><span class="u">UD3 · La resposta · Proposta A</span><b>Riuada a Rubí: mapa de risc i sectorització</b>
          <span class="mchain" aria-hidden="true">${STEPS.map(x => `<i>${x.n} ${x.t}</i>`).join('')}</span></figcaption>
      </figure>
      ${COVER ? '<p class="ainote">Imatge generada amb IA</p>' : ''}
    </div>
    <footer class="lfoot">
      <img src="./assets/img/isvh.webp" alt="${SCHOOL}" width="640" height="188">
      <p><b>${esc(MODULE)}</b><span>${COURSE} · ${GROUP}</span></p>
      <p><b>${APP_NAME}</b><span>${ACTIVITY}</span></p>
      <p><b>${AUTHOR}</b><a href="mailto:${EMAIL}">${ic('mail')} ${EMAIL}</a></p>
    </footer>
  </section>`;
  $('#lg').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), err = $('#lgErr');
    const name = String(f.get('name')).trim().replace(/\s+/g, ' ');
    const email = String(f.get('email')).trim().toLowerCase();
    const fail = m => { err.innerHTML = `${ic('circle-x')} ${m}`; };
    if (name.split(' ').length < 2) return fail('Escriu el nom i almenys un cognom: sortiran a l\'informe.');
    if (!EMAIL_RE.test(email)) return fail('El correu ha d\'acabar en @isvh.cat.');
    if (!window.crypto?.subtle) return fail('Aquest navegador no pot validar l\'accés. Fes servir Chrome, Edge, Firefox o Safari actualitzats.');
    if (await sha(String(f.get('pass'))) !== PASS_SHA256) return fail('La contrasenya no és correcta.');
    let prev = null; try { prev = JSON.parse(localStorage.getItem(STORE + ':' + email)); } catch { /* */ }
    s = prev && prev.v === VERSION ? prev : fresh(email, name);
    s.name = name; s.view = 'map';
    if (!s.log.length) logSys(`Avís del 112: riuada nocturna a Rubí. La riera i el torrent dels Alous surten de mare. Bloc de pisos esfondrat a ${INCIDENT.cell} amb persones atrapades.`);
    save(); render();
  };
}

/* ---------------- Instruccions ---------------- */
function intro() {
  const W = [['Sectorització', 'zones vermella, groga i verda: distància del centre a F7, àrea i encaix', 40], ['Comandament i assistència', 'PMA, PSA, heliport i ruta', 25], ['Mapa de risc', 'zones inundables, vulnerables, perills i vies tallades', 20], ['Justificacions', 'conceptes clau i criteris marcats', 15]];
  const d = dialog(`${ic('info-circle')} Instruccions`, `
    <div class="intro">
      <section class="case">
        <h3>${ic('cloud-rain')} El cas</h3>
        <p>La nit del 25 de setembre de 1962 van caure més de 200 l/m² en menys de tres hores al Vallès Occidental i només a Rubí hi va haver més de 250 víctimes. <b>Supòsit d'avui:</b> aiguat nocturn. H + 0, 23:40 h: la riera de Rubí i el torrent dels Alous surten de mare. A la quadrícula <b>F7</b> un bloc de pisos s'ha esfondrat parcialment i hi ha persones atrapades.</p>
        <p>Ets al grup sanitari i has de deixar el mapa a punt per a la resposta. <b>Cada quadrícula fa 500 × 500 m.</b></p>
        <h3>${ic('checklist')} Què has de fer</h3>
        <ol class="steps5">${STEPS.map(x => `<li><b>${x.t}.</b> ${x.d}</li>`).join('')}</ol>
      </section>
      <section>
        <h3>${ic('hand-click')} Com es fa</h3>
        <ul class="how">
          <li>${ic('arrows-move')}<div><b>Arrossega</b> un element de la barra de l'esquerra fins al mapa, o <b>toca'l</b> i després toca el lloc del mapa.</div></li>
          <li>${ic('polygon')}<div><b>Zona inundable i ruta:</b> toca l'element i ves tocant el mapa punt per punt. Acaba amb <i>Acaba</i>.</div></li>
          <li>${ic('circle-dashed')}<div><b>Zones de diana:</b> toca la zona per seleccionar-la. Arrossega el punt central per moure-la i el tirador de la vora (o el control lliscant) per <b>ampliar o reduir</b> el radi.</div></li>
          <li>${ic('send')}<div><b>Per què aquí?</b> Cada vegada que col·loques o mous un element, escriu-ne la justificació, marca els criteris i prem <i>Envia</i>. Amb les <b>zones vermella, groga i verda</b> primer les ubiques i n'ajustes l'amplada, i quan les tens a punt prems <i>Fet · Justifica</i>. Tot queda a la <b>sala de coordinació</b>, a baix.</div></li>
          <li>${ic('zoom-in')}<div>Apropa't amb la roda, amb dos dits o amb els botons. <i>Desfés</i> (Ctrl + Z) torna enrere. <b>F</b>: pantalla completa.</div></li>
        </ul>
        <h3>${ic('chart-bar')} Com es puntua</h3>
        <table class="wt"><tbody>${W.map(([a, b, c]) => `<tr><th>${a}</th><td>${b}</td><td>${c} p</td></tr>`).join('')}</tbody></table>
        <p class="muted small">Es compara amb una solució de referència. Nota = 1 + 9 × punts / 100. Quan acabis, prem <b>Desa i avalua</b> i descarrega l'informe PDF per lliurar-lo a Classroom. Pots millorar el mapa i tornar a avaluar.</p>
        <h3>${ic('external-link')} Recursos</h3>
        <p class="links">${LINKS.map(l => `<a class="chiplink" href="${l.u}" target="_blank" rel="noopener">${ic(l.i)} ${l.n}</a>`).join('')}</p>
      </section>
      <div class="row end"><button class="btn big" data-close>${ic('player-play')} Som-hi</button></div>
    </div>`, { wide: true, onClose: () => { s.seen = true; save(); } });
  return d;
}

/* ---------------- Registre (sala de coordinació) ---------------- */
function log(kind, type, text, extra = {}) {
  s.log.push({ t: s.active, at: Date.now(), kind, type, text, ...extra });
  save(); drawLog(true);
}
const logSys = text => s.log.push({ t: s.active, at: Date.now(), kind: 'system', type: null, text });
function drawLog(fresh = false) {
  const host = $('#log'); if (!host) return;
  const L = [...s.log].reverse();
  host.innerHTML = L.length ? L.map((e, i) => {
    const T = e.type ? TYPES[e.type] : null, cls = `${e.kind}${fresh && i === 0 ? ' new' : ''}`;
    return `<li class="${cls}"><time>${opClock(e.t)}</time><span class="lic">${ic(e.kind === 'system' ? 'speakerphone' : e.kind === 'delete' ? 'trash' : e.kind === 'undo' ? 'arrow-back-up' : e.kind === 'eval' ? 'chart-bar' : T ? T.icon : 'info-circle')}</span>
      <div><p>${e.cell ? `<span class="cellp">${e.cell}</span>` : ''}${esc(e.text)}</p>${e.just ? `<q>${esc(e.just)}</q>` : ''}</div></li>`;
  }).join('') : '<li class="empty">Encara no hi ha cap acció.</li>';
}

/* ---------------- Activitat ---------------- */
function activity() {
  document.body.dataset.screen = 'map';
  app.innerHTML = `
  <div class="work">
    <aside class="side" aria-label="Barra d'elements">
      <div class="pal" id="pal"></div>
      <div class="insp" id="insp"></div>
    </aside>
    <section class="stage" id="stage" aria-label="Mapa"></section>
    <section class="dash" aria-label="Sala de coordinació">
      <div class="dlog">
        <h2>${ic('speakerphone')} Sala de coordinació <small>històric en temps real</small></h2>
        <ol id="log" class="log"></ol>
      </div>
      <div class="dprog">
        <h2>${ic('checklist')} Progrés</h2>
        <ol id="prog" class="prog"></ol>
        <div class="row"><button class="btn sm ghost" id="b-undo">${ic('arrow-back-up')} Desfés</button><button class="btn sm case" id="b-eval2">${ic('device-floppy')} Desa i avalua</button></div>
      </div>
      <div class="dlinks">
        <h2>${ic('external-link')} Recursos</h2>
        ${LINKS.map(l => `<a class="chiplink" href="${l.u}" target="_blank" rel="noopener">${ic(l.i)} ${l.n}</a>`).join('')}
      </div>
    </section>
  </div>
  <button class="hdrtoggle" id="hdrT" aria-label="Mostra la capçalera" title="Mostra la capçalera">${ic('chevron-right')}</button>`;
  $('#hdrT').onclick = () => document.body.classList.toggle('hdr-open');
  map = new MapEditor($('#stage'), {
    ic, toast: m => toast(`${ic('info-circle')} ${m}`),
    armed: t => setArmed(t),
    paletteTap: t => { if (armed === t) { map.arm(null); setArmed(null); return; } map.arm(t); setArmed(t); },
    place: (t, g) => placeNew(t, g),
    select: id => { map.sel = id; map.redraw(); drawInsp(); drawZbar(); },
    moved: (el, orig) => onMoved(el, orig),
    resized: (el, orig) => onResized(el, orig),
    resizing: el => { const r = $('#rad'); if (r) { r.value = el.r; $('#radv').textContent = radTxt(el.r); } const z = $('#zr'); if (z) z.textContent = radTxt(el.r); }
  });
  $('#stage').insertAdjacentHTML('beforeend', '<div class="zbar" id="zbar" role="status" hidden></div>');
  map.render(s.els, null);
  if (s.view === 'map' && !s.zoomed) { s.zoomed = true; }
  drawPal(); drawInsp(); drawLog(); drawProg(); drawZbar();
  $('#b-undo').onclick = doUndo; $('#b-eval2').onclick = askEval;
  timer = setInterval(() => { if (document.visibilityState === 'visible') { s.active++; const c = $('#opclk'); if (c) c.textContent = opClock(s.active); if (s.active % 10 === 0) save(); } }, 1000);
  cleanup = () => { clearInterval(timer); map && map.destroy(); };
}
const radTxt = r => `${r} m · ${(Math.PI * r * r / 10000).toFixed(1).replace('.', ',')} ha`;
const count = t => s.els.filter(e => e.type === t).length;
const single = t => !TYPES[t].many;
function chip(t) {
  const T = TYPES[t];
  if (T.kind === 'zone') return `<svg viewBox="0 0 24 24" class="pchip z-${t}" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>`;
  if (t === 'flood') return `<svg viewBox="0 0 24 24" class="pchip hatch" aria-hidden="true"><path d="M3 6l9-3 9 5-2 12-12 1z"/></svg>`;
  if (t === 'route') return `<span class="pchip ic2">${ic('route')}</span>`;
  if (t === 'hazard') return `<span class="pchip ic2 hz">${ic('alert-triangle')}</span>`;
  if (t === 'cut') return `<span class="pchip ic2 ct">${ic('road-off')}</span>`;
  if (t === 'psa') return `<span class="pchip sq">+</span>`;
  if (t === 'pma') return `<span class="pchip ic2">${ic('flag')}</span>`;
  return `<span class="pchip gl">${T.glyph}</span>`;
}
function drawPal() {
  const host = $('#pal');
  host.innerHTML = STEPS.map(st => `<div class="pgroup"><h3><span>${st.n}</span>${st.t}</h3><div class="pitems">${st.types.map(t => {
    const T = TYPES[t], n = count(t), done = single(t) && n > 0;
    return `<button class="pal-i${armed === t ? ' on' : ''}${done ? ' done' : ''}" data-t="${t}" ${done ? 'aria-disabled="true"' : ''} title="${esc(T.name)}">${chip(t)}<span>${T.short}</span>${n ? `<em>${done ? ic('check') : n}</em>` : ''}</button>`;
  }).join('')}</div></div>`).join('');
  $$('.pal-i', host).forEach(b => {
    const t = b.dataset.t;
    b.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      if (single(t) && count(t)) { toast(`${ic('info-circle')} Ja hi ha ${art(t)} ${TYPES[t].short}. Selecciona-la al mapa per moure-la.`); return; }
      e.preventDefault(); map.dragFromPalette(t, e, chip(t));
    });
    b.addEventListener('click', e => { if (e.detail !== 0) return; if (single(t) && count(t)) return; map.o.paletteTap(t); });
  });
}
function setArmed(t) {
  armed = t; drawPal(); drawZbar(); $('#stage').classList.toggle('arming', !!t);
  if (t && !['poly', 'line'].includes(TYPES[t].kind)) toast(`${ic('hand-finger')} Toca el mapa on vols col·locar ${art(t)} ${TYPES[t].short.toLowerCase()}.`);
}
function drawProg() {
  const host = $('#prog'); if (!host) return;
  host.innerHTML = STEPS.map(st => {
    const have = st.types.filter(t => count(t)).length, need = st.n === 2 ? 1 : st.n === 3 ? 2 : st.types.length;
    const ok = st.n === 2 ? have >= 1 : have >= need, part = !ok && have > 0;
    return `<li class="${ok ? 'ok' : part ? 'part' : ''}"><span>${ok ? ic('check') : st.n}</span><b>${st.t}</b><small>${st.types.map(t => `${TYPES[t].short}${count(t) ? ` (${count(t)})` : ''}`).join(' · ')}</small></li>`;
  }).join('');
}
function drawInsp() {
  const host = $('#insp'); if (!host) return;
  const e = s.els.find(x => x.id === map?.sel);
  if (!e) { host.innerHTML = `<p class="muted small">${ic('pointer')} Toca un element del mapa per veure'l, editar-ne la justificació o eliminar-lo.</p>`; return; }
  const T = TYPES[e.type];
  host.innerHTML = `<h3>${ic(T.icon)} ${T.name}</h3><p class="small"><span class="cellp">${where(e)}</span></p>
    ${e.pend ? `<p class="pendb small">${ic('adjustments')} Pendent de justificar: ajusta-la i prem <b>Fet · Justifica</b>.</p>` : ''}
    ${T.kind === 'zone' ? `<label class="rad">Amplada (radi): <b id="radv">${radTxt(e.r)}</b>
      <span class="row nowrap"><button class="iconbtn sm" id="radm" aria-label="Redueix">${ic('minus')}</button><input type="range" id="rad" min="60" max="2000" step="10" value="${e.r}"><button class="iconbtn sm" id="radp" aria-label="Amplia">${ic('plus')}</button></span></label>` : ''}
    ${e.just?.text ? `<q class="small">${esc(e.just.text)}</q>` : ''}
    <div class="row">${e.pend ? `<button class="btn sm" id="ij">${ic('check')} Fet · Justifica</button>` : `<button class="btn sm ghost" id="ij">${ic('pencil')} Justificació</button>`}<button class="btn sm ghost danger" id="id">${ic('trash')} Elimina</button></div>`;
  $('#ij').onclick = () => justify(e, e.pend ? { pend: true } : { edit: true });
  $('#id').onclick = () => delEl(e.id);
  if (T.kind === 'zone') {
    const r = $('#rad'); let orig = null;
    const apply = v => { e.r = Math.max(60, Math.min(2000, v)); r.value = e.r; $('#radv').textContent = radTxt(e.r); map.redraw(); };
    r.addEventListener('pointerdown', () => { orig = JSON.parse(JSON.stringify(e)); });
    r.addEventListener('input', () => { if (!orig) orig = JSON.parse(JSON.stringify(e)); apply(+r.value); });
    r.addEventListener('change', () => { if (orig) onResized(e, orig); orig = null; });
    $('#radm').onclick = () => { const o = JSON.parse(JSON.stringify(e)); apply(e.r - 20); onResized(e, o); };
    $('#radp').onclick = () => { const o = JSON.parse(JSON.stringify(e)); apply(e.r + 20); onResized(e, o); };
  }
}
const refresh = () => { map.render(s.els, map.sel); drawPal(); drawInsp(); drawProg(); drawZbar(); save(); };
const snap = () => { undo.push(JSON.stringify(s.els)); if (undo.length > 60) undo.shift(); };
function doUndo() {
  if (!undo.length) { toast(`${ic('info-circle')} No hi ha res per desfer.`); return; }
  s.els = JSON.parse(undo.pop()); map.sel = null; refresh(); log('undo', null, 'S\'ha desfet l\'última acció.');
}
function delEl(id) {
  const e = s.els.find(x => x.id === id); if (!e) return;
  snap(); s.els = s.els.filter(x => x.id !== id); map.sel = null; refresh();
  log('delete', e.type, `${TYPES[e.type].name} retirat${['red', 'yellow', 'green', 'flood', 'route', 'cut'].includes(e.type) ? 'a' : ''}.`, { cell: where(e).split(' · ')[0] });
}
function verb(t, moved) {
  const T = TYPES[t], f = ['red', 'yellow', 'green', 'flood', 'route', 'cut'].includes(t);
  if (moved) return `${T.name} ${f ? 'reubicada' : 'reubicat'}`;
  return { red: 'Zona vermella establerta', yellow: 'Zona groga establerta', green: 'Zona verda establerta', flood: 'Zona inundable cartografiada', route: 'Ruta de les ambulàncies traçada', cut: 'Via tallada', hazard: 'Perill senyalitzat', pma: 'PMA desplegat', psa: 'PSA muntat', heli: 'Punt d\'aterratge habilitat' }[t] || `${T.name} marcat com a element vulnerable`;
}
function placeNew(type, geom) {
  const el = { id: 'e' + (++s.seq) + Date.now().toString(36).slice(-3), type, ...geom };
  if (TYPES[type].kind === 'zone') {
    // Les zones no es justifiquen en deixar-les: primer s'ubiquen i se n'ajusta l'amplada (Fet · Justifica).
    snap(); el.pend = 'new'; s.els.push(el); map.sel = el.id; refresh();
    $$('#toasts > *').forEach(t => t.remove());
    toast(`${ic('arrows-move')} Ajusta la zona: mou-la pel centre i canvia'n l'amplada amb el tirador ↔. Després prem «Fet · Justifica».`);
    return;
  }
  s.els.push(el); map.sel = el.id; map.render(s.els, el.id);
  justify(el, { isNew: true });
}
const plain = o => { const { pend, porig, ...r } = JSON.parse(JSON.stringify(o)); return r; };
// Canvi d'una zona (moure o redimensionar): queda pendent fins que l'alumne prem Fet · Justifica.
function zoneChanged(el, orig) {
  if (!el.pend) { undo.push(JSON.stringify(s.els.map(x => x.id === el.id ? plain(orig) : x))); if (undo.length > 60) undo.shift(); el.pend = 'edit'; el.porig = plain(orig); }
  map.sel = el.id; refresh();
}
function onMoved(el, orig) {
  if (TYPES[el.type].kind === 'zone') { zoneChanged(el, orig); return; }
  justify(el, { moved: true, orig });
}
function onResized(el, orig) {
  if (!orig || (orig.r === el.r && orig.x === el.x && orig.y === el.y)) return;
  zoneChanged(el, orig);
}
function zoneCancel(e) {
  if (e.pend === 'new') { s.els = s.els.filter(x => x.id !== e.id); map.sel = null; }
  else { const o = e.porig; Object.keys(e).forEach(k => delete e[k]); Object.assign(e, o); }
  refresh();
}
/* Barra de la zona pendent (sobre el mapa) */
function drawZbar() {
  const b = $('#zbar'); if (!b) return;
  const pend = s.els.filter(x => x.pend), e = pend.find(x => x.id === map?.sel);
  if (armed || !pend.length) { b.hidden = true; b.innerHTML = ''; return; }
  b.hidden = false;
  if (!e) {
    b.innerHTML = `<span>${ic('alert-triangle')} ${pend.length === 1 ? `${TYPES[pend[0].type].name} pendent de justificar` : `${pend.length} zones pendents de justificar`}</span><button class="btn sm" id="zgo">${ic('pointer')} Mostra-la</button>`;
    $('#zgo').onclick = () => { map.sel = pend[0].id; map.redraw(); drawInsp(); drawZbar(); };
    return;
  }
  const isNew = e.pend === 'new';
  b.innerHTML = `<span class="zinfo">${chip(e.type)}<b>${TYPES[e.type].name}</b><span class="cellp">${cellOf(e)}</span><span id="zr">${radTxt(e.r)}</span></span>
    <span class="zhelp">Arrossega el centre per moure-la i el tirador ↔ per ampliar-la o reduir-la.</span>
    <span class="row nowrap"><button class="btn sm ghost" id="zx">${ic(isNew ? 'trash' : 'arrow-back-up')} ${isNew ? 'Retira' : 'Desfés el canvi'}</button><button class="btn sm" id="zdone">${ic('check')} Fet · Justifica</button></span>`;
  $('#zdone').onclick = () => justify(e, { pend: true });
  $('#zx').onclick = () => zoneCancel(e);
}

/* ---------------- Per què aquí? ---------------- */
function justify(el, { isNew = false, moved = false, orig = null, edit = false, pend = false } = {}) {
  const T = TYPES[el.type], prev = el.just || { text: '', chips: [] }, pk = pend ? el.pend : null;
  const title = moved ? `${ic('arrows-move')} Has mogut ${art(el.type)} ${T.short}` : pk === 'edit' ? `${ic('adjustments')} Has ajustat ${art(el.type)} ${T.short}` : `${ic('send')} Per què aquí?`;
  const d = dialog(title, `
    <form id="jf" class="jform">
      <p class="jwhere">${chip(el.type)}<span><b>${T.name}</b> a <span class="cellp">${where(el)}</span>${T.kind === 'zone' ? ` · radi ${radTxt(el.r)}` : ''}</span></p>
      <p class="tip">${ic('bulb')} ${tipOf(el.type)}</p>
      <label class="field">Justifica la ubicació<textarea name="t" rows="3" required minlength="20" placeholder="Per què l'has posat aquí? Fes servir els criteris de la unitat." autofocus>${esc(prev.text)}</textarea></label>
      <p class="cnt small muted"><span id="jc">0</span> caràcters (mínim 20)</p>
      <fieldset class="chips"><legend>Marca els criteris que has fet servir</legend>
        ${T.chips.map(([c], i) => `<label><input type="checkbox" name="c" value="${i}" ${prev.chips?.includes(i) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}
      </fieldset>
      <p class="err" id="je" role="alert"></p>
      <div class="row end">
        <button type="button" class="btn ghost" id="jx">${ic(pk ? 'arrows-move' : 'x')} ${pk ? 'Continua ajustant' : isNew ? 'Cancel·la' : moved ? 'Desfés el moviment' : 'Tanca'}</button>
        ${(moved || pk === 'edit') && prev.text ? `<button type="button" class="btn ghost" id="jk">${ic('check')} Mantén l'anterior</button>` : ''}
        <button class="btn" id="js">${ic('send')} Envia</button>
      </div>
    </form>`, { closable: false, cls: 'jdlg' });
  const f = $('#jf', d.el), ta = f.querySelector('textarea'), jc = $('#jc', d.el);
  const upd = () => { jc.textContent = ta.value.trim().length; }; ta.addEventListener('input', upd); upd();
  const commit = (just, kind) => {
    if (!pk) snap();  // les zones pendents ja han desat el punt de desfer en col·locar-se o canviar
    if (isNew) undo[undo.length - 1] = JSON.stringify(s.els.filter(x => x.id !== el.id));
    else if (moved) undo[undo.length - 1] = JSON.stringify(s.els.map(x => x.id === el.id ? orig : x));
    el.just = just; delete el.pend; delete el.porig; d.close(); refresh();
    const zr = T.kind === 'zone' ? ` · radi ${el.r} m (${(Math.PI * el.r * el.r / 10000).toFixed(1).replace('.', ',')} ha)` : '';
    const txt = T.kind === 'zone' && kind === 'move' ? `${T.name} ajustada${zr}` : `${verb(el.type, kind === 'move')}${kind === 'place' ? zr : ''}${kind === 'edit' ? ': justificació actualitzada' : ''}`;
    log(kind, el.type, `${txt}.`, { cell: where(el), just: just.text, id: el.id });
    if (isNew || pk === 'new') toast(`${ic('circle-check')} ${verb(el.type)} a ${cellOf(el.pts ? { x: el.pts[0][0], y: el.pts[0][1] } : el)}. Enviat a la sala de coordinació.`, 'ok');
  };
  f.onsubmit = e => {
    e.preventDefault();
    const text = ta.value.trim().replace(/\s+/g, ' ');
    if (text.length < 20) { $('#je', d.el).innerHTML = `${ic('alert-circle')} Escriu una justificació d'almenys 20 caràcters.`; ta.focus(); return; }
    const chips = [...f.querySelectorAll('input[name=c]:checked')].map(i => +i.value);
    commit({ text, chips, at: Date.now() }, isNew || pk === 'new' ? 'place' : moved || pk === 'edit' ? 'move' : 'edit');
  };
  $('#jx', d.el).onclick = () => {
    d.close(); if (pk) return;
    if (isNew) { s.els = s.els.filter(x => x.id !== el.id); map.sel = null; refresh(); }
    else if (moved) { Object.assign(el, JSON.parse(JSON.stringify(orig))); refresh(); }
  };
  const k = $('#jk', d.el); if (k) k.onclick = () => commit(prev, 'move');
}

/* ---------------- Avaluació ---------------- */
function askEval() {
  const missing = STEPS.flatMap(st => st.types.filter(t => !TYPES[t].vuln && !count(t)).map(t => TYPES[t].short));
  if (!count('+') && !count('E') && !count('B') && !count('P')) missing.push('elements vulnerables');
  const pend = s.els.filter(x => x.pend);
  const d = dialog(`${ic('device-floppy')} Desa i avalua`, `
    ${pend.length ? `<p class="warnbox">${ic('adjustments')} Tens ${pend.length === 1 ? 'una zona' : `${pend.length} zones`} sense justificar: <b>${pend.map(x => TYPES[x.type].name).join(', ')}</b>. Prem <i>Fet · Justifica</i> a la barra del mapa abans d'avaluar${pend.some(x => x.pend === 'new') ? ' (les zones noves sense justificar puntuen 0 a les justificacions)' : ''}.</p>` : ''}
    ${missing.length ? `<p class="warnbox">${ic('alert-triangle')} Encara falta: <b>${missing.join(', ')}</b>. Pots avaluar igualment, però aquests apartats sumaran 0.</p>` : `<p>${ic('circle-check')} Tens tots els elements. Es compararà el teu mapa amb la solució de referència.</p>`}
    <p class="small muted">Després podràs tornar al mapa, millorar-lo i tornar a avaluar. A l'informe hi constaran tots els intents.</p>
    <div class="row end"><button class="btn ghost" data-close>Continua editant</button><button class="btn case" id="ev">${ic('chart-bar')} Avalua ara</button></div>`);
  $('#ev', d.el).onclick = () => {
    const r = evaluate(s.els);
    s.attempts.push({ at: Date.now(), active: s.active, grade: r.grade, total: r.total, sector: r.sectorPct, n: s.els.length });
    log('eval', null, `Avaluació ${s.attempts.length}: nota ${String(r.grade).replace('.', ',')} · sectorització ${r.sectorPct} %.`);
    d.close(); go('result');
  };
}
function resultScreen() {
  document.body.dataset.screen = 'result';
  const r = evaluate(s.els), last = s.attempts[s.attempts.length - 1];
  const BL = { sector: 'target', command: 'flag', risk: 'droplet', just: 'pencil' };
  app.innerHTML = `
  <div class="result">
    <section class="rsum">
      <div class="gradecard ${r.grade >= 5 ? 'pass' : 'fail'}"><small>Nota</small><b>${String(r.grade).replace('.', ',')}</b><span>${r.qual}</span><em>${String(r.total).replace('.', ',')} / 100 punts · intent ${s.attempts.length}</em></div>
      <div class="sectorcard"><small>Sectorització correcta</small><b>${r.sectorPct} %</b><div class="bar"><i style="width:${r.sectorPct}%"></i></div></div>
      <ul class="blocks">${r.blocks.map(b => `<li><span>${ic(BL[b.k])} ${b.n}</span><b>${String(b.pts).replace('.', ',')} / ${b.max}</b><div class="bar"><i style="width:${b.pct}%"></i></div></li>`).join('')}</ul>
      <div class="row"><button class="btn big case" id="pdf">${ic('file-download')} Descarrega l'informe PDF</button><button class="btn ghost" id="back">${ic('map-2')} Torna al mapa</button></div>
      <h2>${ic('alert-triangle')} Advertències</h2>
      ${r.warns.length ? `<ul class="warns">${r.warns.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : `<p class="okbox">${ic('circle-check')} Cap advertència: el mapa coincideix amb els criteris de la unitat.</p>`}
      <h2>${ic('list-details')} Detall per element</h2>
      <table class="items"><thead><tr><th>Element</th><th>Encert</th><th>Detall</th></tr></thead><tbody>
        ${r.items.map(i => `<tr><th>${esc(i.label)}</th><td><span class="pct ${i.pct >= 70 ? 'g' : i.pct >= 40 ? 'm' : 'b'}">${i.pct} %</span><small>${String(i.pts).replace('.', ',')}/${i.max}</small></td><td>${esc(i.detail || '')}</td></tr>`).join('')}
      </tbody></table>
    </section>
    <section class="rmap">
      <div class="rmaphead"><h2>${ic('map-2')} El teu mapa</h2><label class="sw2"><input type="checkbox" id="showref"> <span>Superposa la solució de referència</span></label></div>
      <div id="rstage" class="rstage"></div>
      <p class="small muted">La solució de referència es mostra en traç discontinu i color lila. Valora la teva justificació si la teva decisió és diferent però raonada.</p>
    </section>
  </div>`;
  const m = new MapEditor($('#rstage'), { ic, readonly: true, toast: () => {}, armed: () => {}, paletteTap: () => {}, place: () => {}, select: () => {}, moved: () => {}, resized: () => {} });
  m.render(s.els, null); map = null;
  $('#showref').onchange = e => m.setRef(e.target.checked);
  $('#back').onclick = () => go('map');
  $('#pdf').onclick = async () => {
    const b = $('#pdf'); b.disabled = true; b.innerHTML = `${ic('clock')} Generant l'informe…`;
    try { await buildReport(s, r); log('eval', null, 'Informe PDF descarregat.'); toast(`${ic('circle-check')} Informe descarregat. Lliura'l a Classroom.`, 'ok'); }
    catch (err) { console.error(err); toast(`${ic('circle-x')} No s'ha pogut generar l'informe.`, 'ko'); }
    b.disabled = false; b.innerHTML = `${ic('file-download')} Descarrega l'informe PDF`;
  };
  cleanup = () => m.destroy();
  void last;
}

/* ---------------- Inici ---------------- */
try { const last = JSON.parse(localStorage.getItem(STORE)); if (last && last.v === VERSION && last.email) s = null; } catch { /* */ }
window.__app = { get state() { return s; }, get map() { return map; }, evaluate: () => evaluate(s.els) };
render();
