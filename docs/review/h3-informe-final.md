# Informe final: H3 Buscar

## Qué se hizo

La usuaria escribe en una barra de búsqueda y el esquema se reduce a las piezas que coinciden; tras una pausa de 150 ms se abre la primera. Una casilla junto al cuadro elige entre buscar solo en los títulos o en el título y el texto de cada pieza (marcada al abrir). Sin resultados sale «No hay piezas con «x».»; al borrar, vuelve el esquema entero y el documento no se mueve. Un clic en un enlace `#ID` abre su pieza, o dice «No encuentro esa pieza.» si no existe. Se muestra la medida de la última búsqueda.

Durante la historia, a petición de la usuaria: no se resalta la palabra buscada, y la lógica no se acopla al diseño (principio escrito en ARCHITECTURE §8 y `CLAUDE.md`; sus dos acoplamientos de H2 se corrigieron en la PR #22).

Archivos tocados (`git diff origin/main`): `web/src/search.ts` (nuevo), `App.vue`, `ScriptDocument.vue`, `pieces.ts`, `style.css`, `web/eslint.config.js`, 3 ficheros de pruebas en `web/src/__tests__/`, y los documentos `CLAUDE.md`, `ARCHITECTURE.md`, `SPEC.md`, `PLAN-ACTUAL.md`, `BACKLOG.md`, `ROADMAP.md` y `docs/review/h3*.md`.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests (`npm run check`) | Pasa 9 de 9: servidor 67 pruebas (1 omitida), interfaz 65 |
| Lint | ESLint y Prettier sin avisos |
| Build | `vue-tsc` y `vite build` sin errores (aviso habitual de tamaño de paquete) |
| Comprobación manual (la mía) | En un navegador real: sin desbordamiento a 480 × 700, 700 × 700 y 1280 × 800; búsqueda de 160-170 ms con el ejemplo; «arquitectura» da 4 piezas con la casilla marcada y 2 sin ella; el clic en `#4` abre la pieza; borrar no mueve el documento |
| Revisión crítica y segunda opinión | [`h3-revision-critica.md`](h3-revision-critica.md) y [`h3-revision-codigo.md`](h3-revision-codigo.md): 6 hallazgos (2 medios, 4 bajos): los 2 medios arreglados el 2026-12-14 a petición de la usuaria; los 4 bajos pendientes de decidir |
| Revisión manual de la persona | [`h3-revision-manual.md`](h3-revision-manual.md): hecha por la usuaria el 2026-12-14, todas las filas en «bien» (puntos de control, recorrido, fallos y casos límite, y los casos extremos A, B y C sobre los datos de prueba [`h3-datos-de-prueba.md`](h3-datos-de-prueba.md)); búsquedas de 158 a 167 ms con el ejemplo y por debajo de 200 ms en los casos extremos |

Criterios de aceptación cubiertos: C1 a C6. C1 a C5 con pruebas automáticas y la revisión manual; C6 con las medidas de la revisión manual (158 a 167 ms con el ejemplo, todas por debajo de 200 ms).

## Qué NO se pudo comprobar

- La medida de 200 ms con el guion real de unos 160 KB: se midió la pantalla con el ejemplo y con los datos de prueba, y la función por separado (de 0,7 a 6 ms). La medida mostrada incluye los 150 ms de espera, así que deja poco margen aparente (hallazgo 4).
- Guiones de varios MB en pantalla: solo se midió la función en Node (unos 70 ms con 1,6 MB y 220 ms con 5 MB).

## Decisiones y trade-offs

- Un solo buscador con casilla (idea de la usuaria) en lugar de elegir entre buscar solo en títulos o también en el texto.
- Pausa de 150 ms antes de filtrar y abrir la primera: el documento no salta letra a letra, a costa de que la medida nunca baje de 150 ms.
- Sin resaltado de lo encontrado (decisión de la usuaria tras verlo): se descarta también como mejora futura.
- Los colores de las píldoras no se mantienen al filtrar (se sacrifica por el principio de lógica separada del diseño).
- Se buscó con una función pura sin índice ni librería: lo más simple para el tamaño del guion. Primero sobre el Markdown crudo; la segunda opinión (hallazgo 1) obligó a buscar sobre el texto visible (sin marcas de formato, sin direcciones de enlaces y con los saltos de línea como espacios). Queda el hallazgo 5 (separadores raros de línea).
- El aviso «No encuentro esa pieza.» es fijo y con botón «Cerrar», fuera del documento con scroll, para que se vea siempre y no mueva el texto (hallazgo 2).

## Fuera de alcance detectado

- La regla de pieza activa sigue en `App.vue` y la plantilla mezcla la estructura LCARS con la pantalla (deuda anotada en ARCHITECTURE §8).
- La medida automática y repetible de 200 ms llega con H4.
- Límite conocido: la búsqueda recalcula el texto visible de todas las piezas en cada pausa, así que con guiones de más de 1 MB tardaría más de 200 ms. Con el guion real de unos 160 KB no afecta; si hiciera falta, se calcularía una sola vez al cargar el guion.

## Documentación actualizada

`SPEC.md` (la barra de búsqueda: casilla y sin resaltado), `ARCHITECTURE.md` §8 (lógica separada del diseño), `CLAUDE.md` (regla del agente), `PLAN-ACTUAL.md`, `BACKLOG.md` y `ROADMAP.md` (estado).
