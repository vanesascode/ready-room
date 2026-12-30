# Backlog: Ready Room (F1)

Fecha: 2026-12-25 (H9 hecha; antes, 2026-12-24: H9 en revisión y H8 hecha; antes, 2026-12-23: H8 en revisión y H7 hecha; antes, 2026-12-22: H7 en revisión y H6 hecha; antes, 2026-12-18: H6, criterio A24 y estado) · Responsable: Vanesa · Estado: aprobado (Vanesa, confirmado el 2026-12-10)
Basado en: [SPEC.md](SPEC.md) y [ARCHITECTURE.md](ARCHITECTURE.md)
Tablero: las incidencias de [este repositorio](https://github.com/vanesascode/ready-room/issues), una por historia sin cerrar. Los números sin enlace de las historias hechas son del repositorio privado donde empezó el proyecto. El tablero manda sobre el estado; esta tabla guarda los enlaces. Ver "Tablero" al final.

Cómo leer los códigos de la columna de criterios (todos están en [SPEC.md](SPEC.md)):

| Código | Qué es | Dónde está en la spec |
|---|---|---|
| R1, R2… | Regla de negocio (cómo debe comportarse la app) | Sección 4, tabla "Reglas de negocio" |
| A1, A2… | Criterio de aceptación (prueba Dado/Cuando/Entonces) | Sección 6, tabla "Criterios de aceptación" |
| Flujo 1, 2… | Pasos de una acción, con sus fallos | Sección 5 |
| D1, D2… y Q1, Q2… | Decisión tomada y pregunta ya respondida | Sección 8 |

Cada incidencia de GitHub repite el texto completo de sus reglas y criterios, así que no hace falta abrir la spec para entenderlas.

Etiquetas: `[Verificado]` (sale de un criterio o dato aprobado), `[Propuesta]` (mío, pendiente de tu confirmación).

## Capacidad

Ventana de construcción: 2026-12-10 a 2026-12-31. Las tallas son estimaciones en horas `[Propuesta]`.

## Definición de hecho

- [ ] Criterios de aceptación de la historia cumplidos, cada uno con prueba.
- [ ] Lint, tipos, tests y build pasan; el hook de commit los ejecuta (ADR-005).
- [ ] El diff solo toca lo necesario.
- [ ] Respeta `CONSTITUTION.md`.
- [ ] Documentación afectada actualizada; la spec viva refleja el cambio.
- [ ] Todo dato que la persona crea o cambia se comprueba con "cierro y reabro": sigue ahí.
- [ ] Si toca pantallas: fiel al prototipo aprobado y a `BRAND.md`, probado a 480 px, a un ancho intermedio y a uno ancho, sin desbordamiento (`build-implementation/references/ui-fidelity.md`).
- [ ] Si tiene efecto visible: guion de revisión manual `review/<historia>-revision-manual.md` ejecutado por ti.

## Sprints

| Sprint | Fechas | Horas (capacidad / planificadas) | Objetivo (una frase) | Historias |
|---|---|---|---|---|
| S1 | 12-10 a 12-16 | 14 / 11 | Abrir el guion y llegar a una pieza en pantalla, con la medición ya funcionando | SP1, H1, H2, H3 (H4 pasó a S3) |
| S2 | 12-17 a 12-23 | 14 / 13 | Escribir el guion sin perder nada: editar, guardar, piezas, formato y enlaces; y guardar el contexto | H5, H6, H7, H8, H9 |
| S3 | 12-24 a 12-31 | 17 / 16 | La IA y el simulacro cronometrado, con sus límites de coste y privacidad, y la app lista para arrancar | H10, H4, H11, H12, H13 |

Margen de S3: 1 h, tras pasar H4 a este sprint y aplazar H15 (decisión de Vanesa, 2026-12-28). Es poco, así que cualquier imprevisto se recoge recortando alcance (ver Cortes).

## Historias

Orden: esqueleto, momento crítico (lectura y búsqueda), medición de la métrica principal, lo más arriesgado (guardar sin perder texto), el resto, la IA.

| ID | Historia (Como… quiero… para…) | Criterios de aceptación (SPEC) | Depende de | Tamaño | Estado | Tablero |
|---|---|---|---|---|---|---|
| SP1 | **Spike.** Como usuaria quiero saber si el editor guarda y recupera mi guion en Markdown sin pérdidas, para no perder piezas, enlaces ni formato | Prueba de ida y vuelta de A15 con un guion de ejemplo de ~20 piezas, enlaces `[texto](#ID)` y `==resaltado==` | — | 2 h máx. | hecha (2026-12-10) | #1 |
| H1 | **Esqueleto andante.** Como usuaria quiero arrancar la app con un comando y ver una pantalla vacía en mi navegador, para saber que el stack, las comprobaciones y los datos encajan antes de construir nada | Propios `[Propuesta]`: arranca en 127.0.0.1; sin `DATA_DIR` no arranca y lo dice; `check` pasa y el hook de commit lo ejecuta; el hook de commit **bloquea** ficheros sensibles (guion, CV, oferta, `config.json`, la lista de términos sensibles) y cualquier marcador `REVIEW CLAUDE` `[Propuesta]`; la Action "Estado del proceso" está instalada y falla una PR que cambia el plan o el backlog sin actualizar el roadmap `[Propuesta]`; una prueba de servidor y una de interfaz | — | 3 h | hecha (2026-12-11) | #2 |
| H2 | **Leer el guion (momento crítico, parte 1).** Como usuaria quiero ver mi guion como un documento continuo con el esquema a un lado, para saltar a una pieza con un clic | R13, R17 (primera pieza; guion vacío), A13 (en lectura no se escribe nada); abrir una pieza ≤ 300 ms (§7); usable a 480 × 700 | H1, SP1 | 4 h | hecha (2026-12-12) | #3 |
| H3 | **Buscar.** Como usuaria quiero escribir en la búsqueda y ver la pieza, para llegar a la respuesta sin recorrer el texto | Flujo 1 (pasos 2 y 3 y casos límite: sin resultados; enlace roto; pieza inexistente → "No encuentro esa pieza") | H2 | 2 h | hecha (2026-12-14); hallazgos bajos arreglados (2026-12-17) | #4 |
| H4 | **Medir.** Como usuaria quiero que la app registre mis navegaciones y tiempos, para poder decidir el Go con datos | R10; instrumentación de §7 (`section_opened`, `question_shown`, `found_marked`, `save_failed`, `backup_created`, `note`); un script calcula media, máximo y n.º de preguntas > 2 s a partir de `eventos.jsonl`. Sin esto no hay puerta 2 | H2 | 2 h | en revisión (2026-12-29) | [#1](https://github.com/vanesascode/ready-room/issues/1) |
| H5 | **Editar y guardar.** Como usuaria quiero escribir en modo Edición y que se guarde solo, para no volver al Google Doc | A1, A4 (fallo de disco: texto en pantalla, reintento, banda de error, copia fechada anterior), A14 (revisión antigua → 409), R6; copia fechada como mucho cada 5 min | H2, SP1 | 5 h | hecha (2026-12-15) | #6 |
| H6 | **Gestionar piezas.** Como usuaria quiero renombrar, añadir y borrar piezas, para escribir el guion desde cero | R15, A20, A21, A22, A24 (Flujo 6, pasos 2 a 5) | H5 | 2 h (más el arrastre) | hecha (2026-12-18, PR #28) | #7 |
| H7 | **Dar formato.** Como usuaria quiero negrita, cursiva, lista, cita y resaltado, para destacar lo importante | R16, A19, A15 (guion de ejemplo de ~20 piezas ida y vuelta sin pérdida) | H5 | 2 h | hecha (2026-12-22, PR #31) | #8 |
| H8 | **Enlazar conceptos.** Como usuaria quiero convertir una palabra en un enlace a otra pieza, para saltar entre ideas | R14, A17, A18, A23 (borrar la primera pieza, reabrir, enlazar, quitar y editar sin avisos de error); Flujo 5 | H6, H7 | 2 h | hecha (2026-12-23, PR #32) | #9 |
| H9 | **Contexto y configuración.** Como usuaria quiero pegar el contexto, el CV y la oferta, y guardar mi configuración, para que la IA trabaje con ellos | Q4 (pegar texto); `PUT /api/entrevistas/:id/{cv,oferta,contexto}` persiste y sobrevive al reinicio; `config.json` con términos sensibles, interruptor de IA y umbrales; cambiar de guion desde el título (añadido por Vanesa, 2026-12-23); Flujos 7 y 8 | H1 | 2 h | hecha (2026-12-24, PR #33) | #10 |
| H10 | **Puerta de la IA con límites.** Como usuaria quiero que ningún dato interno salga y que el gasto tenga tope, para usar la IA sin riesgo | A3 (término sensible, Apagar IA o techo: no se llama y se muestra el motivo), A7 (409 con términos y piezas), A8 (aviso a 5 €, bloqueo a 10 €); `ai_call`, `privacy_block`, `kill_switch` | H1, H9 | 4 h | en revisión (2026-12-27) | [#2](https://github.com/vanesascode/ready-room/issues/2) |
| H11 | **Simulacro cronometrado.** Como usuaria quiero 10 preguntas nuevas y un cronómetro hasta "Aquí está", para medir lo rápido que localizo la pieza | A12 (sin guion en la petición, lista inmutable por hash), A2 (flujo completo y resumen: media, máximo, > 2 s), A11 (pregunta ≤ 5 s), Flujo 4 y casos límite (cerrar y retomar), D4 (Espacio) | H4, H10, H9, H2 | 4 h | pendiente | [#3](https://github.com/vanesascode/ready-room/issues/3) |
| H12 | **Analizar el guion.** Como usuaria quiero un informe con contradicciones, huecos de la oferta y sugerencias con cita, para mejorar el guion sin que la IA lo toque | A5 (hash idéntico; sin ruta de escritura), A6 (cita inválida: descartado y `citation_rejected`), A9 (doble clic, un solo análisis), A16 (sugerencia con cita), A11 (análisis ≤ 60 s), Flujo 3 | H10, H9, H5 | 5 h | pendiente | [#4](https://github.com/vanesascode/ready-room/issues/4) |
| H13 | **Cierre y arranque.** Como usuaria quiero un README corto, un comando de arranque y una pasada final contra la spec, para empezar el piloto el 4 de enero | Todos los criterios de las historias anteriores en verde; README (qué es, cómo se ejecuta, cómo se prueba); versiones fijadas | todas | 1 h | pendiente | [#5](https://github.com/vanesascode/ready-room/issues/5) |
| H14 | **Calidad de la IA.** Como usuaria quiero medir cuántas contradicciones plantadas detecta, para elegir el modelo | A10 (≥ 4 de 5; ≤ 30 % inútiles; 0 afirmaciones sin respaldo) y la elección de ADR-003 | H12 | 3 h | **cortada** (ver Cortes) | [#6](https://github.com/vanesascode/ready-room/issues/6) |
| H15 | **Importar un guion.** Como usuaria quiero un botón para importar un fichero `.md`, que la app ponga a sus títulos lo que les falte para verse bien en el esquema, y que me pregunte si sustituyo todo el guion o lo añado al final, para no copiar y renombrar piezas a mano | Propios `[Propuesta]` (están en la incidencia): fichero no `.md` o vacío → mensaje y nada cambia; pregunta sustituir, añadir o cancelar; títulos sin número o con numeración distinta pasan a piezas con número libre y enlaces `#N` bien renumerados; sustituir guarda antes una copia fechada; sobrevive al cerrar y reabrir; usable a 480 × 700. **Cambia R12** (decisión de Vanesa, 2026-12-14) | H5, H6 | 3 h `[Propuesta]` | **aplazada** (decisión de Vanesa, 2026-12-28; ver Cortes) | [#7](https://github.com/vanesascode/ready-room/issues/7) |
| H16 | **Elegir la paleta.** Como usuaria quiero elegir los colores de la app entre las versiones de LCARS, para usar la que más me guste | R18, A25 | H9 | sin estimar; añadida fuera del plan (Vanesa, 2026-12-29) | en revisión (2026-12-30) | sin incidencia |

Total planificado: 40 h de 45 h, sin H14 ni H15. De ese margen solo queda 1 h en S3, así que ninguna de las dos cabe antes del piloto.

## Qué podría hacerlo más grande de lo que parece

| Complicación o riesgo oculto | Historias afectadas | Impacto en esfuerzo | Salida recomendada | Decisión |
|---|---|---|---|---|
| El editor (TipTap) pierde formato o enlaces al guardar en Markdown (`==` y `#ID` no son estándar) | SP1, H5, H7, H8 | Si falla: +3 a 4 h para guardar en JSON del editor y exportar Markdown aparte | **Spike SP1 el primer día**, antes de construir sobre él; si falla, JSON (D2) con ADR | de Vanesa |
| Autosave con dos pestañas, revisión antigua y reintentos (carreras) | H5 | +1 h | Aceptar; ya está en el alcance con A14 y probado | |
| Verificar citas contra el Markdown (negritas, enlaces y saltos cambian el texto literal) | H12 | +1 a 2 h | Aceptar: normalizar el texto antes de comparar y probarlo con A6 | |
| Coincidencia de términos sensibles (mayúsculas, acentos, plurales) | H10 | +1 h | Aceptar: sin distinguir mayúsculas ni acentos, y bloquear con confirmación expresa (D5) | |
| Entorno Windows: uv, hook de commit (`core.hooksPath`), rutas y `DATA_DIR` | H1 | +1 h | Aceptar; es el motivo del esqueleto andante | |
| Versiones y modelos de IA cambian: hay que confirmar SDK, modelos y precios al instalar | H1, H10 | +0,5 h | Aceptar; regla de `build-implementation` (comprobar en fuente oficial) | |
| Llevar el estilo LCARS del prototipo a Vue sin perder fidelidad ni responsive | H2 a H8 | +2 h repartidas (ya incluidas) | Aceptar; reutilizar el CSS del prototipo y medir contra él | |
| El simulacro depende de la IA, que llega en S3: si falla, no hay medida de velocidad | H11 | Riesgo de calendario alto | Medir la velocidad con una lista fija de 10 preguntas escrita por ti si la IA se retrasa (ya hay `eventos.jsonl`) | de Vanesa |
| Inconsistencia en la spec: la tabla de actores dice "Borrar: nada en el piloto", pero R15 permite borrar piezas | H6 | Ninguna si se corrige | Corregir la celda: "piezas del guion con confirmación; nada más" (cambio pequeño a la spec aprobada, con fecha y «Sustituye a») | **Corregida el 2026-12-18 en H6** |

## Pasos de implementación por historia

De 2 a 5 pasos, cada uno pequeño (unas 100 líneas, flexible) y probable por sí solo. Se detallan de nuevo al empezar cada historia, en `PLAN-ACTUAL.md`.

| Historia | Paso | Cómo se prueba solo |
|---|---|---|
| SP1 | 1. Guion de ejemplo de ~20 piezas con enlaces, formato y resaltado. 2. Cargar en el editor y guardar. 3. Comparar y decidir (ADR) | Comparación byte a byte o normalizada; resultado en una nota |
| H1 | 1. Repo, `uv`, FastAPI con `/api/health` en 127.0.0.1. 2. Vue y Vite con pantalla vacía. 3. `check` (ruff, pyright, ESLint, Prettier, Vitest, pytest) y hook de commit con sus dos bloqueos (ficheros sensibles y `REVIEW CLAUDE`) | `check` en verde; el servidor rechaza arrancar sin `DATA_DIR`; un commit de prueba con un fichero sensible o un marcador `REVIEW CLAUDE` es rechazado |
| H2 | 1. ScriptStore: leer `guion.md` y derivar piezas. 2. `GET /api/entrevistas/:id/guion`. 3. Documento continuo y esquema con el estilo LCARS. 4. Pieza activa al hacer scroll y primera pieza al abrir | Prueba de servidor con guion de ejemplo; medición de apertura en el navegador |
| H3 | 1. Filtro del esquema por texto. 2. Abrir la primera coincidencia. 3. Mensaje sin resultados y pieza inexistente | Pruebas de interfaz con 3 búsquedas |
| H4 | 1. EventLog de solo añadir. 2. `POST /api/eventos` y eventos de navegación. 3. Script de medida | Prueba: eventos sintéticos dan la media y el máximo esperados |
| H5 | 1. Modo Edición con TipTap. 2. Autosave a 1 s con `revision`. 3. Copia fechada cada 5 min. 4. Reintento y banda de error | Fallo de disco simulado; dos pestañas dan 409 |
| H6 | 1. Renombrar en el título. 2. "+ Pieza" con ID asignado. 3. Borrar con confirmación y recuento. 4. Fusionar al vaciar un título y proteger la estructura. 5. Arrastrar y Alt+↑/↓ | Los criterios A20 a A22 y A24 con reinicio |
| H7 | 1. Barra de formato. 2. Resaltado `==` en la ida y vuelta. 3. Guion de ejemplo de ~20 piezas | A15 y A19 |
| H8 | 1. Selector de piezas. 2. Crear, cambiar y quitar. 3. Enlace roto. 4. Primera pieza borrada | A17, A18 y A23 con reinicio |
| H9 | 1. ContextStore y 3 endpoints. 2. Pantalla de pestañas Contexto, CV y Oferta. 3. `config.json` | Cierro y reabro: los textos siguen |
| H10 | 1. PrivacyFilter. 2. CostGuard y kill-switch. 3. LLMClient con el SDK oficial. 4. Eventos | Pruebas con cliente falso: no se llama a la IA en los 3 casos de A3 |
| H11 | 1. SimulacroSvc (sin guion) y lista inmutable. 2. Barra de pregunta y cronómetro. 3. Resumen. 4. Retomar | Hash de la lista; petición sin guion |
| H12 | 1. CitationVerifier puro. 2. AnalysisService con una sola llamada en curso. 3. Informe con útil e inútil. 4. Hash del guion antes y después | A5, A6 y A9 automáticos |
| H13 | 1. README. 2. Comando único de arranque. 3. Pasada de criterios | Lista de criterios marcada |

## Spikes

| ID | Pregunta concreta | Tiempo máximo | Resultado (ADR) |
|---|---|---|---|
| SP1 | ¿Puede el editor (TipTap) guardar y recuperar el guion en Markdown, con IDs en los encabezados, enlaces `#ID` y resaltado `==`, sin perder nada? | 2 h | hecho (2026-12-10): Markdown se confirma, ADR-002 sin cambios; ver su sección de resultado |

## Cortes

Lo que no cabe en las 45 h con margen. También se anota en `ROADMAP.md`.

| Historia | Motivo | Condición para incorporarla |
|---|---|---|
| H14 Calidad de la IA (A10 y elección de modelo, ADR-003) | 3 h que no caben: en S3 solo queda 1 h de margen. El brief dice que si la IA no llega a su umbral **no bloquea el Go**; mientras tanto el análisis se usa con el modelo provisional de ADR-003 | Hacerla en los días 1 a 4 del piloto (4 a 7 de enero), cuando ya existe el análisis; o antes si sobran horas al cerrar S3 |
| H15 Importar un guion | Con H4 en S3, el sprint sumaba 19 h y la capacidad es de 17 h. Aplazada por decisión de Vanesa (2026-12-28) | Después del piloto, o antes si sobran horas |
| Selector de entrevistas (mejora propuesta el 2026-12-12 por Vanesa durante la revisión de H2) | Hoy la entrevista se elige escribiendo `?entrevista=<carpeta>` en la dirección y es fácil no saber cuál se ha abierto; no está en ninguna historia ni en los criterios de H2. Sin estimar | Listar las carpetas de la carpeta de datos y elegir una desde la cabecera, sin escribir la dirección. Estimar y decidir tras H2, cuando se sepa si el piloto lo necesita; el nombre de la entrevista ya sale en la cabecera |

## Pendientes de historias hechas

Hallazgos que no bloquearon el cierre de la historia y se anotan aquí hasta decidir (arreglar, aplazar o dejar como límite conocido). Detalle en `docs/review/h3-revision-codigo.md`, hallazgos 3 a 6.

| Historia | Hallazgo | Decisión |
|---|---|---|
| H3 | 3. La casilla «esquema y texto» reabre la primera coincidencia | arreglado (2026-12-17) |
| H3 | 4. La medida «Última búsqueda» incluye los 150 ms de la pausa | arreglado (2026-12-17) |
| H3 | 5. Separadores de línea raros (U+2028) | arreglado (2026-12-17) |
| H3 | 6. Pruebas flojas | arreglado (2026-12-17) |
| H5 | Si el servidor guarda pero su respuesta se pierde o tarda más de 5 s, y se sigue escribiendo, la app dice por error que el texto cambió en otra pestaña y deja de guardar (`web/src/api/save.ts`). El texto sigue en pantalla hasta recargar. También afecta a los textos de contexto de H9 (`docs/review/h9-revision-critica.md`, pregunta 7) | pendiente: historia o PR aparte (Vanesa, 2026-12-24) |
| H4 | Para H11: (1) decir en `npm run measure` si hay un «Aquí está» sin su pregunta; (2) avisar si «Aquí está» no se registra (Flujo 1, paso 5), porque `recordEvent` calla el fallo; (3) numerar las preguntas de 1 a 10 y mandar el tiempo en milisegundos enteros; (4) decidir desde cuándo cuenta el tiempo al retomar un simulacro. Detalle en `docs/review/h4-revision-critica.md` | se hace en H11 (Vanesa aplazó el punto 1, 2026-12-29) |
| Interfaz | Reorganizar `web/src/` por carpetas de función (`pieces/`, `editor/`, `outline/`, `save/`, `search/`, `api/`) y sacar piezas de `App.vue`. Solo mover ficheros, sin cambiar comportamiento | pendiente: PR aparte, después de H6 (pedido por Vanesa, 2026-12-17) |

## Revisión y retrospectiva por sprint

| Sprint | Revisión | Qué funcionó | Qué no | Qué cambiar |
|---|---|---|---|---|
| S1 | pendiente | | | |
| S2 | pendiente | | | |
| S3 | pendiente | | | |

## Tablero (GitHub)

- **Repositorio:** el proyecto empezó el 2026-12-09 en un repositorio privado. Desde el 2026-12-25 sigue en `ready-room`. En estos documentos, los números de incidencias y PR anteriores a esa fecha son del privado.
- **Incidencias:** 7, una por cada historia sin cerrar (H4 y H10 a H15, #1 a #7). Etiquetas: `sprint-3` y `aplazada` (H14).
- **Hitos y proyecto:** las herramientas conectadas no pueden crearlos. Los sprints son etiquetas. El proyecto con columnas (Pendiente, En curso, Hecha) lo crea Vanesa desde la web de GitHub y añade las incidencias; si quiere hitos con fecha (S1 2026-12-16, S2 2026-12-23, S3 2026-12-31), también a mano.
- **Estado:** manda el tablero. Al cerrar una historia, se cierra su incidencia y se actualiza la columna "Estado" de la tabla.
