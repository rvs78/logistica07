# DESIGN · «Sectoritza Rubí»

Mateix sistema visual que logistica06 (presentacions del mòdul): navy `#1E2742`, tinta `#2B3142`, indi `#3F4F8F`, terracota `#A9502A` per a l'urgència, DM Serif Display als títols i DM Sans a la interfície (Atkinson Hyperlegible opcional). Icones Tabler (traç 2 px).

## Element memorable: la sala de coordinació
El panell inferior funciona com el registre d'una sala de coordinació: cada acció de l'alumne entra amb hora d'operació (H + mm:ss), icona, quadrícula i la justificació, en el to d'un avís real («PMA desplegat a G5 — "al costat de la carretera"»). Els avisos del sistema (112, CECAT) van en terracota.

## Pantalles
- **Entrada** (com logistica06 v3): formulari a l'esquerra (nom i cognoms, correu @isvh.cat, contrasenya de classe), foto relacionada a la dreta amb el títol de l'activitat i els 5 passos; peu blanc amb el logo de l'ISVH, mòdul i activitat, autor i correu.
- **Instruccions**: diàleg amb el cas, els 5 passos, com es fa (arrossegar, tocar i tocar, dibuixar, ampliar), la justificació, la puntuació i els recursos. Es pot tornar a obrir.
- **Activitat** (≥ 1100 px): capçalera navy prima que s'amaga a pantalla completa (botó flotant per tornar-la a mostrar) · columna esquerra amb la barra d'elements agrupada pels 5 passos i l'inspector de l'element seleccionat · mapa al centre amb zoom, desplaçament i quadrícula A–I × 1–10 · panell inferior amb la sala de coordinació, el progrés dels 5 passos i els enllaços. Mòbil: mapa a dalt, barra d'elements horitzontal, panell a sota.
- **Valoració**: nota, barres per bloc, puntuació de la sectorització, advertències, mapa amb la solució de referència superposable i botó de l'informe PDF.

## Mapa
Base vectorial (© OpenStreetMap, ODbL) de la fitxa de paper, amb la quadrícula de 500 m. Zones de diana en cercles (vermell continu, groc de ratlles, verd de punts) amb tirador per ampliar o reduir el radi; zona inundable en ratllat blau; fitxes rodones blanques amb icona per a la resta.

## Moviment
Una sola animació d'entrada de cada avís a la sala de coordinació; ombra en arrossegar. `prefers-reduced-motion` ho desactiva.
