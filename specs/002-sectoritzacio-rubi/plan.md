# Pla tècnic
- `index.html` + mòduls ES sense compilació: `js/app.js` (entrada, instruccions, encaminament, estat), `js/map.js` (editor SVG: zoom, desplaçament, eines, arrossegar), `js/eval.js` (geometria i puntuació), `js/report.js` (jsPDF), `js/ui.js` (diàlegs i avisos), `js/icons.js` (Tabler), `data/scenario.js` (geometria, solució i textos).
- Coordenades en metres de la quadrícula; el mapa base és un SVG amb `viewBox` −200 −200 4900 5400.
- Exportació del mapa al PDF: SVG base + capa de l'alumne pintats en un `canvas`.
- Estat a `localStorage` (`lse-sectoritza-rubi-v1`), un registre per correu.
- Proves: `tests/e2e.py` (Playwright, 3 mides).
