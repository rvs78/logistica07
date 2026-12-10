# Especificació 002 · «Sectoritza Rubí» · Proposta A en línia

- **Estat**: v1 (10-12-2026)
- **Mòdul**: 0053 Logística sanitària en emergències · CFGM Emergències Sanitàries (TES) · TES 1M · ISVH
- **Unitat**: UD3 · La resposta (RA1). Fonts: presentació «UD3 · La resposta», fitxa i solució de la Proposta A (canvas «Rubí · Mapa de risc»), Mapa de protecció civil de Catalunya (consultat el 10-12-2026).
- **Repositori**: `rvs78/logistica07` (GitHub Pages, branca `main`, arrel).

## Decisions del professor (10-12-2026)
| Pregunta | Decisió |
| --- | --- |
| Proposta | Només la Proposta A (riuada i sectorització) |
| Accés | Nom i cognoms, correu `@isvh.cat` i la contrasenya de classe de Logística |
| Enllaços | Google Maps (Rubí), Mapa de protecció civil, Canva «UD3 · La resposta» (enllaç públic), SEM i Protecció Civil de la Generalitat |
| Imatges | Foto de portada generada amb IA (OpenRouter), sense persones identificables |

## Requisits
**REQ-01** Entrada amb nom (mínim nom i un cognom), correu `@isvh.cat` i contrasenya (SHA-256, la de logistica01–06). Peu amb logo, mòdul, activitat, autor i correu.
**REQ-02** Instruccions detallades en entrar; es poden reobrir.
**REQ-03** Mapa de Rubí amb quadrícula A–I × 1–10, zoom (botons, roda, pessic) i desplaçament. L'edifici esfondrat de F7 ja hi és marcat.
**REQ-04** Barra d'elements per passos: (1) zona inundable (polígon); (2) elements vulnerables +, E, B, P; (3) perill senyalitzat i via tallada; (4) zones vermella, groga i verda; (5) PMA, PSA, punt d'aterratge H i ruta de les ambulàncies (polilínia). Es col·loquen arrossegant o tocant l'element i després el mapa.
**REQ-05** Les zones es poden moure i ampliar o reduir (tirador i control lliscant). Tots els elements es poden moure, seleccionar i eliminar; hi ha *Desfés*.
**REQ-06** En col·locar o moure un element surt el diàleg «Per què aquí?»: text obligatori (≥ 20 caràcters) i criteris per marcar. *Envia* el confirma; *Cancel·la* el retira.
**REQ-06b** (v2, 10-12-2026) Les zones vermella, groga i verda no obren el diàleg en deixar-les ni en moure-les o redimensionar-les: queden *pendents* (traç que parpelleja i barra sobre el mapa) fins que l'alumne prem **Fet · Justifica**. La barra permet *Retira* (zona nova) o *Desfés el canvi* (zona ja justificada). Si s'avalua amb zones pendents, l'avís ho indica.
**REQ-07** Sala de coordinació (panell inferior): històric en temps real amb hora d'operació, quadrícula i justificació; progrés dels 5 passos; enllaços.
**REQ-08** *Desa i avalua*: compara amb la solució de referència (proximitat i distribució de l'àrea), dona nota, percentatges, puntuació de la sectorització i advertències, i genera l'informe PDF.
**REQ-09** Progrés desat al navegador per correu. Pissarra 1920×1080, portàtil 1366×768 i mòbil 390×844 sense desbordaments.

## Avaluació (100 punts → nota = 1 + 9 × punts/100)
| Bloc | Pes | Com es compara |
| --- | --- | --- |
| Sectorització | 40 | Vermella 14, groga 12, verda 10: distància del centre al de referència (F7), solapament de l'àrea (IoU) i radi dins del marge; encaix vermella ⊂ groga ⊂ verda i edifici dins la vermella 4 |
| Comandament i assistència | 25 | PMA 10 (a la verda i fora de la groga, fora de zona inundable, a tocar d'una via principal, a distància raonable), PSA 8 (fora de zona inundable i de la vermella, proper, accessible, separat del PMA), H 2 (a prop del PSA, zona segura), ruta 5 (surt del PSA, arriba a l'hospital, no travessa la vermella ni zones inundables) |
| Mapa de risc | 20 | Zona inundable 8 (cobertura i precisió respecte de la capa INUNCAT), vulnerables 6 (Bombers F8, escoles G6, CAP F5), perills 4 (9 creuaments de referència), vies tallades 2 |
| Justificacions | 15 | Per element: ½ conceptes clau del text + ½ criteris marcats (correctes menys distractors) |

Solució de referència: zones centrades a F7 (radis 240, 560 i 1000 m), PMA a G5, PSA i H a F6, ruta F6 → G5 → H6–H7 → H8.

## Criteris d'acceptació
1. Partida completa amb Playwright (col·locar tots els elements, justificar, avaluar, PDF) sense errors de consola, a les tres mides.
2. La solució de referència col·locada per la prova obté ≥ 9 de nota; un mapa buit obté 1.
3. PDF de 5–7 pàgines amb mapes, taula d'elements, advertències i històric.
