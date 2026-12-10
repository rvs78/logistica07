# Sectoritza Rubí · Proposta A en línia · UD3 La resposta · Logística sanitària en emergències

Activitat en línia del mòdul **0053 Logística sanitària en emergències** (CFGM Emergències Sanitàries, grup **TES 1M**, Institut d'FP Sanitària Vall d'Hebron). És la versió interactiva de la **Proposta A** de la fitxa «Rubí · Mapa de risc»: després de dibuixar-la a mà, l'alumnat la reprodueix al mapa, justifica cada decisió i rep una valoració comparada amb una solució de referència i un informe PDF per a Classroom.

**Autor:** Rubén Vallejo Sáez · ISVH · ruben.vallejo@isvh.cat

**Accés:** https://rvs78.github.io/logistica07/ · nom i cognoms, correu `@isvh.cat` i la contrasenya de classe de Logística (la de logistica01–06). Funciona a la pissarra digital (1920×1080, amb pantalla completa i capçalera que s'amaga), al portàtil (1366×768) i al mòbil.

## Què fa l'alumnat
1. **Mapa de risc**: dibuixa les zones potencialment inundables (polígon) consultant el Mapa de protecció civil.
2. **Elements vulnerables**: centres sanitaris (+), educatius (E), bombers (B) i policia (P).
3. **Evitar un segon desastre**: perills senyalitzats i vies tallades.
4. **Sectorització**: zones vermella, groga i verda al voltant del bloc esfondrat de F7, que es poden moure i **ampliar o reduir**.
5. **Comandament i atenció**: PMA, PSA, punt d'aterratge (H) i ruta de les ambulàncies.

Els elements s'arrosseguen des de la barra o es col·loquen tocant-los i tocant el mapa. Cada col·locació o moviment obre el diàleg **«Per què aquí?»** (justificació obligatòria i criteris), i tot queda a la **sala de coordinació** (històric en temps real amb hora d'operació H+mm:ss). Botons a Google Maps, el Mapa de protecció civil, la presentació de la UD3, el SEM i Protecció Civil.

## Valoració (nota = 1 + 9 × punts / 100)
| Bloc | Punts | Com es compara amb la referència |
| --- | --- | --- |
| Sectorització | 40 | Distància del centre de cada zona a F7, solapament de l'àrea (IoU), radi dins del marge i encaix vermella ⊂ groga ⊂ verda |
| Comandament i assistència | 25 | PMA a la verda i ben comunicat, PSA segur i proper, H al costat del PSA, ruta fins a l'hospital sense travessar la vermella ni l'aigua |
| Mapa de risc | 20 | Cobertura i precisió de la zona inundable respecte de la capa INUNCAT, vulnerables, creuaments i talls |
| Justificacions | 15 | Conceptes clau del text i criteris marcats |

L'**informe PDF** inclou nota, puntuació de la sectorització, estadístiques, el mapa de l'alumne i el de referència, la valoració de cada apartat, cada element amb la seva justificació, les advertències, l'històric de la sala de coordinació, els intents i un espai per al professor.

## Desenvolupament
```bash
python3 -m http.server 8765                         # http://localhost:8765
node tests/eval.test.mjs                            # la solució de referència treu ≥ 9 i el mapa buit, 1
python3 tests/e2e.py http://localhost:8765/ /tmp/e2e  # partida completa a 1920×1080, 1366×768 i 390×844 + PDF
```
Especificació (spec-driven): `PRODUCT.md`, `DESIGN.md` i `specs/002-sectoritzacio-rubi/`. Geometria i solució: `data/scenario.js`. Contrasenya, autor i foto de portada: `js/config.js` (`COVER`). La foto de portada és generada amb IA (OpenRouter) i no mostra persones identificables. Publicació: GitHub Pages des de `main` (carpeta arrel), sense compilació.

## Fonts i llicències
Base cartogràfica © col·laboradors d'OpenStreetMap (ODbL). Zones potencialment inundables: Mapa de protecció civil de Catalunya (INUNCAT, consultat el 10-12-2026). Dades del 1962: informe tècnic de l'episodi del 25-9-1962 (Universitat de Barcelona). Icones Tabler (MIT), jsPDF (MIT), lletres DM Sans, DM Serif Display i Atkinson Hyperlegible (OFL).
