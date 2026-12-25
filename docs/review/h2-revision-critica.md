# Revisión crítica: H2 Leer el guion

Fecha: 2026-12-12 · Historia: H2 (incidencia #3) · Diff: rama `historia/h2-leer-el-guion`, 3 commits más los cambios del paso 6 sin commit (`git diff main`: 20 ficheros, 1.486 líneas añadidas contando pruebas y estilos)

## 1. Patrón y alcance

- Archivo parecido que imité: en el servidor, `server/src/server/config.py` y `app.py` de H1 (validar en el borde, error con mensaje propio, sin comentarios). En la interfaz, `web/src/health.ts` (función `fetch` con error por `status`) y `App.vue` de H1 (estados con un `ref` y textos en un objeto).
- Patrón nuevo que introduje (y por qué): (a) un complemento de TipTap con decoraciones de ProseMirror (`web/src/pieceMarks.ts`) para poner el `id` y el color a cada título y ocultar el ID sin tocar el texto del guion; (b) el estilo en un `style.css` global con variables, porque el prototipo aprobado lo usa así y la regla de fidelidad pide un único sitio para los valores. No hay más patrones nuevos.
- Archivos tocados fuera de lo pedido: `docs/BRAND.md` (una línea y la cabecera: las píldoras no llevan ID; lo pidió la usuaria) y `scripts/dev.mjs` (de H1: arranque sin `npm.cmd` porque Ctrl+C preguntaba "¿Desea terminar el trabajo por lotes?"; lo pidió la usuaria al contarlo). El título de la cabecera pasó de "Ready Room" a "Bitácora de la capitana" para que cupiera a 480 px y, después, por petición de la usuaria, a **el nombre de la entrevista abierta** (con puntos suspensivos si es largo; medido a 480 px con 61 letras, sin desbordamiento).

## 2. Dónde falla

- **Guion enorme.** Servidor medido: 10,1 MB y 5.000 piezas se leen y se analizan en 45 ms (`read_script`, medido con un guion temporal ya borrado). **No lo sé** para la interfaz: TipTap dibuja el documento entero de una vez y no lo medí con un guion grande (el navegador automático pinta 1 fotograma por segundo y no sirve). El guion real será de decenas de piezas, no miles.
- **IDs repetidos.** El servidor los acepta (`script_store.py:44-59`); la interfaz avisa con un cuadro rojo y el esquema salta siempre a la primera (`web/src/App.vue:57`, prueba `repeated piece IDs show a warning that names them`).
- **Guion con una pieza al final muy corta.** Un relleno de 70vh tras el último texto (`style.css`, `.script-document .tiptap::after`) permite que la última pieza llegue arriba y se marque. Comprobado en el navegador automático (al llevar el scroll al título de la pieza 18, se marca la 18); la usuaria comprobó el scroll a mano pero no dijo haber llegado a la última.
- **Otra persona o proceso edita `guion.md` mientras se lee.** No aplica a esta historia: se lee una vez al cargar la página; no hay recarga automática ni edición.
- **Carga a la vez de varias pestañas o entrevistas.** No aplica: una entrevista por carga de página (`web/src/App.vue:10-13`), sin estado compartido en el servidor.

## 3. Suposiciones ocultas

- **Codificación.** UTF-8, con o sin marca BOM (`script_store.py:77`, `utf-8-sig`). Un guion en otra codificación da un error claro y no un fallo opaco (`ScriptUnreadable`, `script_store.py:79`; prueba `test_a_script_that_is_not_utf8_says_so`).
- **Saltos de línea.** `splitlines()` acepta `\n`, `\r\n` y `\r`; el guion de muestra se guardó con LF (`.gitattributes` de H1).
- **Formato del título.** Una pieza es `## ` + un número entero en dígitos ASCII (desde 2026-12-12; antes, letra y número) (`script_store.py:8`, `web/src/pieces.ts:11`). **Las dos reglas están escritas dos veces** (servidor y cliente). Decisión de la usuaria (2026-12-12): opción A. Un fichero de casos compartido, `shared/piece-heading-cases.json` (12 casos), que leen una prueba del servidor y una de la interfaz. Comprobado cambiando cada regla por separado: la prueba de ese lado falla (servidor: 2 fallos; interfaz: 1 fallo). Sigue habiendo dos copias; ya no pueden divergir sin que salte una prueba. Queda como mejora futura (H3/H5), si el servidor devuelve la posición de cada pieza, tener una sola regla.
- **Entrevista por defecto.** `ejemplo` (`web/src/App.vue:10`) es provisional, hasta que exista un selector.
- **`DATA_DIR` ya validado.** El servidor no arranca sin una carpeta absoluta que exista (H1, `config.py:30-44`); `read_script` lo da por hecho.
- **Navegador.** Se asume Chrome o Edge actual (barras de desplazamiento `::-webkit-scrollbar` con la alternativa de Firefox); sin probar en Safari.

## 4. Simplicidad

Si tuviera que dejarlo en la mitad de código, sobraría:
- **`web/src/pieces.ts` `repeatedIds` y el aviso de IDs repetidos** (decisión de la usuaria; sin ella serían unas 25 líneas menos).
- **La medida de apertura** (`goToPiece`, `openMs`, la línea de la columna lateral): es temporal por diseño; H4 trae la medida automática y repetible y la sustituye (decisión 3 del plan).
- **El desplazamiento del esquema hasta la píldora activa** (`ScriptOutline.vue:14-31`): es necesario para que la marca se vea con 18 piezas a 480 × 700, pero es el trozo más "extra" de la interfaz.
- En el servidor, nada: `script_store.py` tiene 80 líneas y cada una responde a un hallazgo o a un criterio.

## 5. Mapa de zonas sensibles (lo que la persona lee)

| Zona | Archivo:línea | Qué hace |
|---|---|---|
| Datos privados: lectura del guion | `server/src/server/script_store.py:62-80` | Valida el ID de la entrevista, resuelve carpeta y fichero y exige que sigan dentro de `DATA_DIR` (también con enlaces); lee solo `guion.md` |
| Datos privados: ruta que lo expone | `server/src/server/app.py:18-25` | `GET /api/entrevistas/{id}/guion`. Única ruta del guion y solo de lectura (probado para PUT, POST, PATCH y DELETE) |
| Escritura de datos de la persona | `server/src/server/seed_example.py:15` | Crea el guion de ejemplo con apertura exclusiva (`"xb"`): nunca sobrescribe; no hay otro código en la historia que escriba en `DATA_DIR` |
| Exposición en red | `server/src/server/main.py` (H1) | El servidor escucha solo en `127.0.0.1`; H2 no añade ningún `host` |
| Contenido del guion en pantalla | `web/src/ScriptDocument.vue` | TipTap muestra el Markdown como nodos del editor, no como HTML crudo; el enlace del guion no se abre al hacer clic (`openOnClick: false`) |
| Llamada externa | Ninguna | H2 no llama a servicios externos ni a la IA (el único `fetch` es al propio servidor local: `web/src/script.ts:7`) |

## 6. Entradas y secretos

- **Dónde se valida lo que viene de fuera:** (a) el ID de la entrevista, en el servidor (`script_store.py:63`, solo `[A-Za-z0-9][A-Za-z0-9_-]*`) y codificado en el cliente con `encodeURIComponent` (`web/src/script.ts:8`); (b) el contenido del guion, que es de la propia usuaria y nunca se interpreta como HTML (`grep -rn "innerHTML|v-html|eval(" web/src` da 0 resultados); (c) el valor de `?entrevista=` de la dirección, que solo se usa para pedir esa ruta y para mostrarse como texto escapado por Vue.
- **Secretos:** ninguno. H2 no usa claves ni credenciales. Se comprobó que no hay `localStorage`, `sessionStorage` ni `console.*` en el código de `web/src` (0 resultados) y que los errores del servidor no llevan rutas absolutas (`Script file is not valid UTF-8`, `Script path is not a file`, `Interview not found`; prueba `test_a_script_that_cannot_be_read_gives_a_clear_error`). El guion de muestra es ficticio y vive en `server/src/server/example/`; el guion real está fuera del repo.

## 7. Evidencia de casos límite

Salida real: `uv run pytest` en `server/` = 54 pasan, 1 omitida; `npm test` en `web/` = 18 pasan; `npm run check` = 9 de 9.

| Caso | Prueba o comando | Salida real (resumen) |
|---|---|---|
| Entrada vacía | `test_empty_script_has_no_pieces`; `a script without pieces shows the empty state` | Sin piezas y mensaje "Aún no hay guion. Empieza a escribir." |
| Guion ausente | `test_missing_script_file_is_an_empty_script`; `test_interview_without_script_returns_no_pieces` | Guion vacío, no error |
| Texto sin piezas | `a script with text but no pieces still shows its text` | Se muestra el texto (decisión de la usuaria) |
| Datos corruptos | `test_a_script_that_is_not_utf8_says_so`; `..._gives_a_clear_error` | 500 con `Script file is not valid UTF-8` |
| `guion.md` que es una carpeta | `test_a_script_path_that_is_a_folder_says_so` | Error claro `Script path is not a file` |
| Enlaces fuera de la carpeta de datos | `test_an_interview_folder_that_leads_outside_the_data_folder_is_not_found` (junction real) | 404 (no lee fuera). **Con un enlace a un fichero suelto: omitida en esta máquina** (sin permiso para crear enlaces a ficheros); ese camino lo cubre el mismo código (`script_store.py:69-71`) pero **no está probado** |
| IDs hostiles | `test_ids_that_could_leave_the_data_folder_are_not_found` (`..`, `../ejemplo`, `a/b`, `a\b`, `.oculta`, vacío, salto de línea, espacio) | Los 8 dan 404 |
| Bloques de código | `..._one_line_code_fence_...`, `..._closes_only_with_a_matching_fence`, `test_heading_inside_a_code_block_is_not_a_piece` | No se pierden ni se inventan piezas |
| Fallo de red o servidor caído | `shows an error when the server is unreachable`; `a server error on the script shows an error and keeps the page up` | "No se puede conectar con el servidor" / "No se puede cargar el guion", la página sigue |
| Entrevista que no existe | `an unknown interview says so and how to create the example` | Aviso con `npm run seed:example` |
| Pisar datos con el comando | `test_never_overwrites_an_existing_script`; ejecución real: segunda vez | `Nothing was written … already exists and is left untouched`, código 1 |
| Escribir en el texto | `the document cannot be edited`; `test_there_is_no_route_that_writes_the_script` | `contenteditable="false"`; PUT, POST, PATCH y DELETE no existen |
| Permisos insuficientes | No aplica: app local de una sola persona sin cuentas ni roles |  |
| Tiempo de espera (timeout) de la petición | **No aplica a H2 con una llamada local**, pero anotado: `fetch` del guion no tiene límite de tiempo (`web/src/script.ts:7`); si el servidor local se cuelga, la pantalla se queda en "Cargando guion…" |

## 8. Diff en 5 líneas

| Archivo | Nuevo o modificado | Responsabilidad |
|---|---|---|
| `server/src/server/script_store.py` | n | Leer el guion de una entrevista de forma segura y sacar sus piezas |
| `server/src/server/app.py` | m | La ruta `GET .../guion` y su traducción de errores a 404 y 500 |
| `server/src/server/seed_example.py` (+ `example/example-script.md`) | n | Crear la entrevista de ejemplo sin pisar nada |
| `web/src/script.ts`, `pieces.ts`, `pieceMarks.ts` | n | Cliente del guion; reglas de piezas y colores; marcado de títulos en el editor |
| `web/src/App.vue`, `ScriptDocument.vue`, `ScriptOutline.vue`, `style.css` | m / n | Pantalla (estados, pieza activa, avisos), documento de solo lectura, esquema, estilo LCARS |
| `scripts/dev.mjs`, `package.json`, `server/pyproject.toml` | m | Arranque sin `npm.cmd`; comando `seed:example` |
| `docs/BRAND.md`, `docs/review/`, `docs/PLAN-ACTUAL.md`, `docs/ROADMAP.md`, `docs/BACKLOG.md` | m / n | Corrección de BRAND, revisiones y estado |

Duplicados o lógica mezclada: **una duplicación consciente**: la regla de "qué es un título de pieza" está en el servidor (`script_store.py:8`) y en el cliente (`pieces.ts:11`), protegida por los casos compartidos de `shared/piece-heading-cases.json`; ver sección 3. Lógica mezclada: ninguna; `App.vue` (154 líneas) tiene la pantalla y el estado, y la presentación del esquema y del documento viven en sus componentes.

## 9. Segunda opinión cruzada

Obligatoria: la historia lee datos privados de la persona (el guion) y el diff supera las 200 líneas. Revisor: agente nuevo con contexto limpio en cada una de las **tres** pasadas · Recibió el diff y los criterios, y tenía prohibido abrir `PLAN-ACTUAL.md` y las revisiones críticas (comprobado con su lista `Ficheros abiertos:`: ninguna pasada abrió un fichero prohibido).

Pasaron la skill `review-code`. Hallazgos: 13 en total. Las tres pasadas (servidor; cliente y comando de datos; pieza activa y lanzador), con sus tablas y su resolución, están en un solo documento: `docs/review/h2-revision-codigo.md`.

Incidencias de proceso, para ser honesta con lo que se hizo: en la primera pasada le pedí `git diff HEAD`, que incluía los documentos del plan; dice que no los abrió y no se descartó la revisión. En las otras dos le di solo `server/`, `web/` y `scripts/`. Cada hallazgo se reprodujo o se verificó en el código antes de actuar.

| Pasada | Nº | Hallazgo (ruta:línea) | Gravedad | Estado |
|---|---|---|---|---|
| 1 | 1 | Una valla de código de una línea ocultaba las piezas siguientes (`script_store.py`) | media | arreglado |
| 1 | 2 | Un enlace dentro de la carpeta de datos permitía leer fuera (`script_store.py`) | media | arreglado (carpeta probada con junction; **enlace a fichero sin probar**: se omite en esta máquina) |
| 1 | 3 | Un guion que no es UTF-8 daba un 500 opaco | media | arreglado |
| 1 | 4 | Un `guion.md` que es una carpeta daba un guion vacío en silencio | baja | arreglado |
| 1 | 5 | Dígitos Unicode como ID y `##` de cierre en el título | baja | arreglado |
| 2 | 1 | IDs de pieza repetidos rompían clave, color y destino del esquema | media | arreglado (aviso visible, decidido por la usuaria) |
| 2 | 2 | Un guion con texto y sin piezas se ocultaba como vacío | media | arreglado (decidido por la usuaria) |
| 2 | 3 | Faltaba la pieza activa al hacer scroll | media | descartado: era el paso 6; construido después |
| 2 | 4 | Mensajes sin `role="status"`; adornos sin `aria-hidden` | baja | arreglado |
| 2 | 5 | Desbordamiento a 480 px | media | arreglado y medido (ancho total 480) |
| 3 | 1 | La última pieza, si es corta, no llega arriba y la marca vuelve a la anterior (`web/src/App.vue:75`, relleno en `style.css:310`) | media | **descartado por la usuaria**: en su ventana se ve bien (se ve el título de la pieza arriba); solo falla en ventanas muy altas (medido a 1280 × 1000: faltan 27 px, la pieza 18 (entonces D3) necesitaba 2651 y el máximo era 2624). Se acepta ese límite |
| 3 | 2 | El esquema calcula mal la posición de la píldora activa: `offsetTop` cuenta desde `body`, 89 px de más (`ScriptOutline.vue:19`) | media | **arreglado**: `position: relative` en el esquema, con prueba. Medido antes (`offsetParent` BODY, `offsetTop` 89) y después en el navegador (NAV, 0; 7 saltos con la píldora siempre visible) |
| 3 | 3 | Si `uv` no está en el PATH, `dev.mjs` muere con la traza de Node y no limpia (`scripts/dev.mjs:29`) | baja | **arreglado**: el lanzador captura el error y dice qué falta; verificado a mano con un PATH sin `uv` (antes: traza de Node) |

## 10. Regla de 3 minutos antes de fusionar (para la persona)

1. Leer solo: `server/src/server/script_store.py` (80 líneas), el contrato de la ruta en `app.py:18-26`, las pruebas `test_script_store.py` y `test_script_endpoint.py`, y la sección 5.
2. Ejecutar: `cd server && uv run pytest -q` (54 pasan, 1 omitida) y un caso de error provocado: pon bytes que no son UTF-8 en `guion.md` de una entrevista de prueba y abre `http://127.0.0.1:5173/?entrevista=<esa>`: debe decir "No se puede cargar el guion", no romperse.
3. Si algo de lo anterior no se entiende o parece de más (por ejemplo `repeatedIds` o el desplazamiento del esquema), se borra y se pide más simple.
