// Informe PDF (REQ-08) amb jsPDF: nota, estadístiques, mapes, valoració per element, justificacions, advertències i històric.
import { APP_NAME, ACTIVITY, MODULE, COURSE, GROUP, RA, SCHOOL, AUTHOR } from './config.js';
import { TYPES, STEPS } from '../data/scenario.js';
import { mapPNG, REF_ELS } from './map.js';
import { where, justScore } from './eval.js';

const NAVY = [30, 39, 66], INK = [43, 49, 66], MUTED = [92, 100, 120], CASE = [169, 80, 42], OK = [31, 122, 74], MID = [138, 90, 0], KO = [179, 38, 30], LINE = [215, 219, 228];
// Helvetica (WinAnsi): canvia els caràcters que no hi són.
const t = s => String(s ?? '').replace(/→/g, '>').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[⊂]/g, 'dins').replace(/[«»]/g, '"').replace(/[^\x00-\xFF–—‘’“”•…€]/g, '');
const dec = n => String(n).replace('.', ',');
const hms = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? `${h} h ` : '') + `${m} min ${String(x).padStart(2, '0')} s`; };
const op = s => `H+${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const colorPct = p => p >= 70 ? OK : p >= 40 ? MID : KO;

export async function buildReport(s, r) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, M = 14, CW = W - 2 * M;
  let y = 0;
  const now = new Date(), date = now.toLocaleDateString('ca-ES') + ' ' + now.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' });
  const set = (sz, st = 'normal', c = INK) => { doc.setFont('helvetica', st); doc.setFontSize(sz); doc.setTextColor(...c); };
  const foot = () => {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); set(7.5, 'normal', MUTED); doc.setDrawColor(...LINE); doc.line(M, H - 11, W - M, H - 11);
      doc.text(t(`${APP_NAME} · ${ACTIVITY} · ${s.name} · ${s.email}`), M, H - 7); doc.text(`${i} / ${n}`, W - M, H - 7, { align: 'right' }); }
  };
  const need = h => { if (y + h > H - 16) { doc.addPage(); y = 16; } };
  const title = (txt, sz = 13) => { y += 4; need(14); set(sz, 'bold', NAVY); doc.text(t(txt), M, y); y += 2.5; doc.setDrawColor(...CASE); doc.setLineWidth(.6); doc.line(M, y, M + 22, y); doc.setLineWidth(.2); y += 5; };
  const para = (txt, sz = 9.5, c = INK, st = 'normal', x = M, w = CW) => { set(sz, st, c); const L = doc.splitTextToSize(t(txt), w); need(L.length * sz * .42 + 1); doc.text(L, x, y); y += L.length * sz * .42 + 1.2; };
  const bar = (x, yy, w, h, pct, col) => { doc.setFillColor(232, 235, 242); doc.roundedRect(x, yy, w, h, h / 2, h / 2, 'F'); if (pct > 0) { doc.setFillColor(...col); doc.roundedRect(x, yy, Math.max(h, w * Math.min(1, pct / 100)), h, h / 2, h / 2, 'F'); } };
  // Taula senzilla amb ajust de text.
  const table = (cols, rows, { head = true, sz = 8.2 } = {}) => {
    const lh = sz * .42, pad = 1.6;
    const drawHead = () => { doc.setFillColor(232, 235, 242); doc.rect(M, y, CW, lh + 2 * pad, 'F'); set(sz, 'bold', NAVY); let x = M; cols.forEach(c => { doc.text(t(c.h), x + pad, y + pad + lh * .8); x += c.w; }); y += lh + 2 * pad; };
    if (head) { need(lh * 3 + 8); drawHead(); }
    rows.forEach(row => {
      const cells = row.map((v, i) => doc.splitTextToSize(t(typeof v === 'object' && v ? v.txt : v), cols[i].w - 2 * pad));
      const h = Math.max(...cells.map(c => c.length)) * lh + 2 * pad;
      if (y + h > H - 16) { doc.addPage(); y = 16; if (head) drawHead(); }
      let x = M;
      row.forEach((v, i) => { const c = typeof v === 'object' && v ? v : {}; set(sz, c.bold ? 'bold' : 'normal', c.col || INK); doc.text(cells[i], x + pad, y + pad + lh * .8); x += cols[i].w; });
      doc.setDrawColor(...LINE); doc.line(M, y + h, M + CW, y + h); y += h;
    });
    y += 3;
  };

  /* ---- Pàgina 1: capçalera i resum ---- */
  doc.setFillColor(...NAVY); doc.rect(0, 0, W, 34, 'F');
  set(18, 'bold', [255, 255, 255]); doc.text(t(`${APP_NAME} · Informe de l'activitat`), M, 14);
  set(9, 'normal', [220, 225, 240]); doc.text(t(`${MODULE} · ${COURSE} · ${GROUP}`), M, 21); doc.text(t(`${RA} · ${ACTIVITY} · ${SCHOOL}`), M, 26.5);
  doc.text(t(`Data: ${date}`), W - M, 14, { align: 'right' });
  y = 44;
  set(12, 'bold', NAVY); doc.text(t(s.name), M, y); set(9.5, 'normal', MUTED); doc.text(t(`${s.email} · temps actiu: ${hms(s.active)} · intents d'avaluació: ${s.attempts.length} · elements al mapa: ${s.els.length}`), M, y + 5.5);
  // Nota
  y = 56; const gc = r.grade >= 5 ? OK : KO;
  doc.setFillColor(...gc); doc.roundedRect(M, y, 52, 38, 4, 4, 'F');
  set(9, 'normal', [255, 255, 255]); doc.text('Nota', M + 5, y + 7); set(34, 'bold', [255, 255, 255]); doc.text(dec(r.grade), M + 5, y + 24); set(10, 'bold', [255, 255, 255]); doc.text(t(r.qual), M + 5, y + 32);
  set(8, 'normal', [255, 255, 255]); doc.text(`${dec(r.total)} / 100 punts`, M + 47, y + 32, { align: 'right' });
  // Sectorització
  const sx = M + 58, sw = CW - 58;
  set(9, 'bold', NAVY); doc.text(t('Puntuació global d\'una sectorització correcta'), sx, y + 5); set(20, 'bold', colorPct(r.sectorPct)); doc.text(`${r.sectorPct} %`, sx + sw, y + 6, { align: 'right' });
  bar(sx, y + 9, sw, 3.4, r.sectorPct, colorPct(r.sectorPct));
  let by = y + 18;
  r.blocks.forEach(b => { set(8.6, 'normal', INK); doc.text(t(b.n), sx, by); set(8.6, 'bold', NAVY); doc.text(`${dec(b.pts)} / ${b.max}  ·  ${b.pct} %`, sx + sw, by, { align: 'right' }); bar(sx, by + 1.9, sw, 2, b.pct, colorPct(b.pct)); by += 7.4; });
  y = 102;
  para('Nota = 1 + 9 × punts / 100. Es compara el mapa amb la solució de referència: distància i solapament de l\'àrea de les zones, posició del PMA, del PSA i de l\'heliport, recorregut de la ruta, cobertura de les zones inundables, elements vulnerables i perills, i qualitat de les justificacions (conceptes clau i criteris marcats).', 8, MUTED);
  // Estadístiques
  title('Estadístiques', 11.5);
  const nJ = r.justs.length, avgW = nJ ? Math.round(r.justs.reduce((a, j) => a + (j.e.just?.text || '').split(/\s+/).length, 0) / nJ) : 0;
  const okItems = r.items.filter(i => i.pct >= 70).length;
  const stats = [
    ['Elements col·locats', String(s.els.length)], ['Justificacions enviades', String(nJ)], ['Paraules per justificació (mitjana)', String(avgW)],
    ['Apartats amb encert ≥ 70 %', `${okItems} de ${r.items.length} (${Math.round(100 * okItems / r.items.length)} %)`], ['Accions a la sala de coordinació', String(s.log.length)], ['Advertències', String(r.warns.length)]
  ];
  const cw = CW / 3; stats.forEach((st, i) => { const x = M + (i % 3) * cw, yy = y + Math.floor(i / 3) * 14; doc.setFillColor(247, 243, 236); doc.roundedRect(x, yy, cw - 3, 12, 2, 2, 'F'); set(7.6, 'normal', MUTED); doc.text(t(st[0]), x + 3, yy + 4.6); set(11, 'bold', NAVY); doc.text(t(st[1]), x + 3, yy + 10); });
  y += 31;
  title('Progrés per passos', 11.5);
  table([{ h: 'Pas', w: 60 }, { h: 'Elements', w: CW - 60 }], STEPS.map(st => [{ txt: `${st.n}. ${st.t}`, bold: true }, st.types.map(k => `${TYPES[k].short}: ${s.els.filter(e => e.type === k).length}`).join(' · ')]));
  title('Advertències', 11.5);
  if (r.warns.length) r.warns.forEach(w => { need(6); set(9, 'normal', KO); doc.text('•', M, y); para(w, 9, INK, 'normal', M + 4, CW - 4); });
  else para('Cap advertència: el mapa coincideix amb els criteris de la unitat.', 9.5, OK, 'bold');
  r.good.forEach(g => para(g, 9, OK));

  /* ---- Pàgina 2: mapes ---- */
  doc.addPage(); y = 16; title('El teu mapa i la solució de referència', 13);
  const [mine, ref] = await Promise.all([mapPNG(s.els, { px: 1300 }), mapPNG(REF_ELS, { px: 1300, ref: true })]);
  const mw = (CW - 6) / 2, mh = mw * 5400 / 4900;
  set(9.5, 'bold', NAVY); doc.text(t('El teu mapa'), M, y); doc.text(t('Solució de referència'), M + mw + 6, y); y += 2;
  doc.addImage(mine, 'JPEG', M, y, mw, mh); doc.addImage(ref, 'JPEG', M + mw + 6, y, mw, mh);
  doc.setDrawColor(...NAVY); doc.rect(M, y, mw, mh); doc.rect(M + mw + 6, y, mw, mh); y += mh + 5;
  para('Referència: zones centrades a F7 (radis 240, 560 i 1.000 m), PMA a G5, PSA i punt d\'aterratge a F6 i ruta F6 > G5 > H6–H7 > H8 (Hospital General de Catalunya). Zones potencialment inundables de la capa INUNCAT del Mapa de protecció civil (10-12-2026). Base: © col·laboradors d\'OpenStreetMap.', 8, MUTED);
  // Mapa gran de l'alumne
  doc.addPage(); y = 16; title('El teu mapa (ampliat)', 13);
  const bw = CW, bh = bw * 5400 / 4900; doc.addImage(mine, 'JPEG', M, y, bw, Math.min(bh, H - y - 18)); y += Math.min(bh, H - y - 18) + 4;

  /* ---- Valoració per apartat ---- */
  doc.addPage(); y = 16; title('Valoració per apartat', 13);
  table([{ h: 'Apartat', w: 44 }, { h: 'Encert', w: 18 }, { h: 'Punts', w: 18 }, { h: 'Comparació amb la referència', w: CW - 80 }],
    r.items.map(i => [{ txt: i.label, bold: true }, { txt: `${i.pct} %`, bold: true, col: colorPct(i.pct) }, `${dec(i.pts)} / ${i.max}`, i.detail || '']));
  title('Elements i justificacions', 13);
  const rows = s.els.map((e, n) => {
    const T = TYPES[e.type], j = justScore(e), ch = (e.just?.chips || []).map(i => T.chips[i][0] + (T.chips[i][1] ? '' : ' (distractor)')).join('; ');
    return [String(n + 1), { txt: T.name, bold: true }, where(e) + (T.kind === 'zone' ? ` · radi ${e.r} m` : ''), `${e.just?.text || '—'}${ch ? `\nCriteris: ${ch}` : ''}${j.hits.length ? `\nConceptes: ${j.hits.join(', ')}` : ''}`, { txt: `${Math.round(j.score * 100)} %`, bold: true, col: colorPct(j.score * 100) }];
  });
  table([{ h: '#', w: 7 }, { h: 'Element', w: 32 }, { h: 'On', w: 38 }, { h: 'Justificació', w: CW - 93 }, { h: 'Valor.', w: 16 }], rows.length ? rows : [['', 'Cap element', '', '', '']], { sz: 7.8 });

  /* ---- Històric ---- */
  title('Històric de la sala de coordinació', 13);
  table([{ h: 'Hora', w: 18 }, { h: 'Quadrícula', w: 34 }, { h: 'Acció', w: CW - 52 }], s.log.map(e => [op(e.t), e.cell || '', `${e.text}${e.just ? `\n"${e.just}"` : ''}`]), { sz: 7.6 });
  title('Intents d\'avaluació', 13);
  table([{ h: 'Intent', w: 18 }, { h: 'Data', w: 40 }, { h: 'Temps actiu', w: 30 }, { h: 'Elements', w: 22 }, { h: 'Sectorització', w: 28 }, { h: 'Nota', w: CW - 138 }],
    s.attempts.map((a, i) => [String(i + 1), new Date(a.at).toLocaleString('ca-ES'), hms(a.active), String(a.n), `${a.sector} %`, { txt: dec(a.grade), bold: true }]));
  // Espai per al professor
  need(40); title('Valoració del professor', 11.5); doc.setDrawColor(...LINE); doc.roundedRect(M, y, CW, 30, 2, 2); set(8, 'normal', MUTED); doc.text(t(`Nota final: ______      Signatura: ${AUTHOR}`), M + 3, y + 26); y += 34;
  foot();
  const safe = s.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_');
  doc.save(`Logistica_UD3_Sectoritzacio_Rubi_${safe}.pdf`);
  return doc;
}
