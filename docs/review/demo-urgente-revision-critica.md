# Revisión crítica: demo-urgente: formato, modo entrevista, tablas y lectura en voz alta

Fecha: 2026-12-21 · Historia: demo-urgente: formato, modo entrevista, tablas y lectura en voz alta · Diff: rama demo-urgente, sin commit, sobre c34f390 · Contestada por: agente juez nuevo, con contexto limpio (Claude Opus 5.5, `claude-opus-5-5`) · Revisión de código: hecha, 6 hallazgos, en `demo-urgente-revision-codigo.md`

> La contesta un agente juez nuevo, no quien construyó (`references/critical-review.md`). Evidencia (ruta y línea, o salida real), en pocas líneas. Lo que no aplique, una línea: «No aplica: motivo». Un cambio trivial solo lleva la pregunta 1. Describe el estado actual del código. Un problema que encuentre el juez va en la pregunta donde aparece, como «⚠️ Problema: <qué falla, ruta:línea>. 🧪 Cómo verlo: <pasos y resultado>»; al arreglarlo se añade «Resuelto: <qué se cambió>». Los hallazgos de la revisión de código no se copian aquí: están en su informe. Se guarda en `docs/<feature>/review/<historia>-revision-critica.md`; el informe final lo enlaza. Detalle en `references/critical-review.md`.

**Checks:** `npm run check` desde la raíz ➜ `All 9 checks passed.` (ruff, pyright 0 errores, pytest 102 passed y 1 skipped, ESLint, Prettier, vue-tsc y build, Vitest `Test Files 16 passed (16)` y `Tests 247 passed (247)`). El build avisa de un chunk de 595 kB (más de 500 kB): es un aviso, no un error.

**Experimentos del juez:** los hice con un test temporal en el scratchpad, fuera del repo, que importa `editorExtensions`, `search` y `App.vue` del repo. No cambié ningún fichero del repo.

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité:**
  - `web/src/pieceOps.ts` · `listPieces(doc)` y `piecesLinkingTo(doc, id)` son funciones puras que recorren el documento de ProseMirror y devuelven datos. `speechItems(doc, fromPieceId)` (`readAloud.ts:7-29`) sigue el mismo patrón.
  - `web/src/save.ts` · `createSaver(options)` es una fábrica con estado en un cierre y avisos por callback. `createReader(onEnd)` (`readAloud.ts:50-122`) la imita.
  - Las pruebas nuevas copian el `stubServer`, el `mount(App)` y la selección por `data-testid` de `pieceButtons.test.ts`. Ninguna prueba mira estilos: comprueban `aria-pressed`, `disabled`, `contenteditable` y la existencia de `<u>` y `<mark>`.
  - En el diff no hay comentarios nuevos (`git diff HEAD -- web/src | grep -E "^\+.*(//|/\*|<!--)"` no devuelve nada). El código está en inglés.
- **Patrón nuevo (y por qué):**
  - `ScriptDocument` emite `formats` en cada transacción (`ScriptDocument.vue:53-69`) y `App.vue:617` lo guarda. Hacía falta porque los botones están en la barra de `App` y el estado del editor vive dentro de `ScriptDocument`.
  - `createReader` añade un contador de sesión (`readAloud.ts:55,84,89,109`) para ignorar los avisos tardíos de una voz cancelada (criterio 6).

### 2. ¿Cambió más de lo pedido?

- `web/src/App.vue` · modificado · añade los botones Subrayar y Resaltar, el modo entrevista (`interviewing`, con `editing` calculado en `App.vue:49-50`), el botón «Leer»/«Parar», el cohete en la barra inferior y la entrevista por defecto `demo` (`App.vue:23`). También cambia el mensaje de «no existe».
- `web/src/ScriptDocument.vue` · modificado · expone `toggleUnderline`, `toggleHighlight` y `speechItems`, y emite el estado de formato.
- `web/src/readAloud.ts` · nuevo · prepara los bloques que se leen y envuelve la Web Speech API.
- `web/src/ShipIcon.vue` · nuevo · el icono del cohete (despegue o aterrizaje).
- `web/src/editorExtensions.ts` · modificado · añade `TableKit` y amplía el escape de párrafos (`:13-15`).
- `web/src/pieceHeading.ts` · modificado · los títulos aceptan todas las marcas menos el subrayado (`:7`).
- `web/src/search.ts` · modificado · quita los escapes de Markdown antes de buscar (`:11,39`).
- `web/src/style.css` · modificado · estilos del cohete, de los botones de formato, del resaltado (azul y negrita), de las tablas y de `h3`.
- `web/package.json` y `web/package-lock.json` · modificados · añaden `@tiptap/extension-table` 3.35.2.
- `README.md` · modificado · la entrevista por defecto pasa a ser `demo`.
- Pruebas modificadas: `App`, `autosave`, `editMode`, `pieceButtons`, `pieceMove` y `search` (se quita el botón Editar/Leer). Pruebas nuevas: `formatButtons`, `interviewMode`, `markdownRoundTrip` y `readAloud`.
- **Fuera de lo pedido:**
  - El estilo de `.script-document h3` (`style.css`, bloque `h3`): nadie pidió subtítulos. Es pequeño y solo visual.
  - El nuevo texto de «no existe la entrevista» (`App.vue`, `scriptMessages`): es coherente con el cambio a `demo`.
- **Duplicados o lógica mezclada:** ninguno. `readAloud.ts` no importa CSS ni nombra clases.

### 3. ¿Qué alternativas descartó y por qué?

No lo sé con certeza: el diff no deja escritas las alternativas. Estas son las que se deducen del código:

- **Mantener tres modos (editar, leer y entrevista).** Se descartó: el criterio 3 pide solo dos, y `editing` pasa a ser `!interviewing` (`App.vue:50`).
- **Añadir la extensión Underline aparte.** No hace falta: StarterKit 3 ya la incluye. Se restringe en los títulos con `marks:` (`pieceHeading.ts:7`) en vez de con un guardián propio.
- **Leer cada párrafo en un solo enunciado.** Se descartó: se trocea por frases (`readAloud.ts:31-33`). Probablemente es para esquivar el corte de Chrome en enunciados largos, pero no está documentado.
- **Escapar solo las listas con números.** Se descartó: también se escapan los marcadores de 1 a 3 letras (`editorExtensions.ts:15`). Está justificado, porque el analizador sí convierte en lista ordenada las líneas que empiezan así. Salida real: `raw parse «a) opción» => ["orderedList"]`, `«IV. cuarto» => ["orderedList"]`, `«Sr. García» => ["paragraph"]`.

### 4. ¿Hay casos límite probados?

- **Entrada vacía:**
  - Si no hay bloques que leer, `toggleReading` no arranca nada (`App.vue:69-73`, con `items.length > 0`). No hay ninguna prueba de esto.
  - Con «Introducción» o sin ninguna pieza abierta se lee todo: `with the introduction or no piece open, the whole script is read` ✓.
- **Datos corruptos o formato raro:**
  - `markdownRoundTrip.test.ts`: la tabla con `<br>` y `==…==` ✓, y los párrafos que empiezan por `+ `, `- `, `* `, `1. ` o `ej. ` ✓. También `- segunda` y `1. segunda` después de un salto de línea ✓.
  - `search.test.ts > characters escaped when saving are searched as typed` ✓.
  - Mis experimentos encontraron fallos en otros marcadores y en otros escapes: los cuento en la pregunta 7.
- **Fallo de red o timeout:**
  - `interviewMode.test.ts > a save error is still shown during the interview` ✓: el PUT se rechaza y el aviso de error sigue visible tras despegar.
  - `readAloud.test.ts > a voice error ends the reading` ✓ y `a late notice from a cancelled voice does not stop the new reading` ✓.
- **Permisos insuficientes:** no aplica: no hay cuentas. Sí hay una variante: un navegador sin Web Speech oculta «Leer» (`App.vue:490`, `canReadAloud()`). Ninguna prueba lo comprueba de forma explícita (jsdom no trae `speechSynthesis`, así que las pruebas sin stub pasan por esa rama sin comprobarla).

### 5. ¿Es lo más simple?

Si tuviera que dejarlo en la mitad de código, sobraría:

- **`pauseBefore`/`pauseAfter` en cada elemento de la cola** (`readAloud.ts:52,97-107`). Siempre valen lo mismo (`TITLE_PAUSE_MS` o 0), así que bastaría un booleano `title`.
- **`running` y `session` a la vez** (`readAloud.ts:54-55`). Si `stop()` incrementara `session`, bastaría con el contador.
- **El estado `allowed` y el título dinámico del botón Subrayar** (`App.vue:440-450`). Se podría ocultar el botón o dejar que el comando no haga nada en un título, pero es poco código y explica bien por qué no se puede.

El resto (modo entrevista, tablas, escape y búsqueda) es corto y directo.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles:**
  - **Escritura de datos de la persona:** `editorExtensions.ts:10-17` (`SafeParagraph`) y `TableKit` (`:30`) cambian el Markdown que se guarda en `guion.md` con el autoguardado (sin cambios en `save.ts`). La ida y vuelta es idempotente en los casos probados: `expect(editor.getMarkdown()).toBe(markdown.trimEnd())`.
  - **Envío de texto fuera del equipo:** `readAloud.ts:35-42` y `:76-94` mandan el texto del guion a `speechSynthesis`.
  - **Modo de solo lectura:** `App.vue:76-84` (`setInterviewing`) y `:609` (`:editable="editing"`).
- **⚠️ Problema: «Leer» puede mandar el guion a un servidor de Google o de Microsoft (`readAloud.ts:35-42`).** `spanishVoice` elige la primera voz `es-ES` sin mirar `voice.localService`. En Chrome, «Google español» es una voz de red, y en Edge las voces «Microsoft … Online (Natural)» también lo son. Si una de ellas sale primero, el texto del guion viaja a ese proveedor. Esto choca con `docs/CONSTITUTION.md` P6 («nada se comparte con terceros») y, si el guion lleva datos confidenciales, con P4. Qué voz se elige depende del navegador y del sistema; no está garantizado que falle.
  🧪 Cómo verlo: abre la app en Chrome y en Edge y ejecuta en la consola `speechSynthesis.getVoices().filter(v => v.lang.replace("_","-") === "es-ES").map(v => [v.name, v.localService])`. Si el primer elemento lleva `false`, «Leer» envía el texto a la nube. Puedes confirmarlo en la pestaña de red, o desconectando internet: con una voz de red, la lectura falla o se queda en silencio.
  Resuelto (decisión de Vanesa, 2026-12-21): `readAloud.ts`, `localSpanishVoice`, solo elige voces con `localService`; sin voz española del equipo no se lee nada, y en `App.vue` «Leer» aparece desactivado con el motivo «No hay voz española instalada en este equipo», y se activa cuando el navegador termina de cargar sus voces. Pruebas en `readAloud.test.ts` (tres de ellas fallan sin el filtro). En su equipo usa Microsoft Helena, instalada.
- **Dónde se valida y limpia lo que viene de fuera:**
  - El Markdown del servidor lo interpreta TipTap con su esquema (`ScriptDocument.vue:37-48`): lo que no encaja en el esquema se descarta. La restricción de marcas en los títulos está en `pieceHeading.ts:7`.
  - El texto que se lee se limpia de espacios en `readAloud.ts:19-22`.
- **Secretos del flujo:** ninguno. El flujo no usa claves y la Web Speech API no las necesita. Comprobado con `git diff HEAD` (no hay `.env`, tokens ni `fetch` nuevos) y con `grep "REVIEW CLAUDE" web/src`, vacío.

### 7. ¿Dónde falla y qué suposiciones oculta?

- **⚠️ Problema: al abrir un guion con introducción, «Leer» se la salta (`App.vue:165` junto con `readAloud.ts:13-15`).** Al cargar, `activeId` pasa a ser la primera pieza aunque haya introducción. Por eso, sin tocar nada, la lectura empieza en la pieza 1 aunque en pantalla se vea la introducción. La asignación de `activeId` ya existía, pero la lectura es nueva, y el criterio 6 dice «con la introducción […] abierta, lo lee todo».
  🧪 Cómo verlo: con el guion `Antes de empezar.\n\n## 1 Uno\n\nA.\n`, abre la app y pulsa «Leer» sin hacer scroll ni clic. Salida real de mi test temporal: `### outline [ 'Introducción current=undefined', 'Uno current=true' ]` y `### first spoken [ 'Uno' ]`. «Antes de empezar.» no se lee.
  Resuelto: `App.vue`, `toggleReading`: si la pieza abierta es la primera, se lee desde el principio, introducción incluida. Prueba «with an introduction, «Leer» starts at the introduction when the first piece is open» en `readAloud.test.ts` (falla sin el arreglo).
- **⚠️ Problema: la búsqueda no encuentra lo que el guardado convierte en entidades HTML o escapa con `*`/`_` (`search.ts:11,39-40`, criterio 7).**
  - Al guardar, `&` pasa a `&amp;` y `<` a `&lt;`, y `visibleText` no los decodifica.
  - `\*` y `\_` se desescapan, pero `INLINE_MARKS` (`search.ts:40`) borra después ese `*` o `_`, mientras que la consulta los conserva.
  🧪 Cómo verlo: escribe en un párrafo `R&D y a < b`, `5 * 3 = 15` o `_privado_ x`, espera al guardado y búscalo tal cual. Salida real (`searchPieces` sobre el Markdown guardado):
  - `R&amp;D y a &lt; b` ➜ `search as typed => 0`
  - `5 \* 3 = 15` ➜ `0`
  - `\_privado\_ x` ➜ `0`
  - En cambio, `1984\. Año` ➜ `1`
  Resuelto en parte: `search.ts` decodifica `&lt;`, `&gt;` y `&amp;` antes de comparar; `R&D y a < b` se encuentra (prueba «characters escaped when saving are searched as typed», falla sin el arreglo). Queda abierto, por raro, buscar un `*` o un `_` sueltos.
- **⚠️ Problema: una línea con solo `---` o `===` después de Mayús+Intro convierte el párrafo en título al recargar (`editorExtensions.ts:13-15`, criterio 4).** El escape no cubre los subrayados de título de Markdown (setext): `-` solo se escapa si va seguido de un espacio o del final de la línea. Algo parecido pasa con un párrafo que es solo `---`, que se convierte en una línea horizontal, y con uno que empieza por 4 espacios, que se convierte en bloque de código.
  🧪 Cómo verlo: escribe `primera`, pulsa Mayús+Intro, escribe `---`, espera al guardado y recarga. Salida real:
  - `hardBreak + «---» saved => "primera  \n---"` ➜ `reopened types => ["heading"]`, y lo mismo con `===`
  - `par «---» saved => "…\n\n---"` ➜ `["heading","horizontalRule"]`
  - `par «    sangría»` ➜ `["heading","codeBlock"]`
  Resuelto en parte: `editorExtensions.ts` escapa también las líneas formadas solo por `-`, `=`, `*` o `_`, tras un salto o como párrafo entero (pruebas en `markdownRoundTrip.test.ts`: «---», «===» y «***» tras un salto, y «---», «***» y «___» como párrafo; las de «---» y «===» fallan sin el arreglo). Queda abierto, por raro, el párrafo que empieza con 4 espacios.
- **Piezas con el número repetido:** `speechItems` vacía la lista cada vez que encuentra el id (`readAloud.ts:13-15`), así que empieza en la última pieza con ese número. Salida real: `dup ids from 1 => [{"text":"Otra",…},{"text":"B.",…}]`. La app ya avisa de los números repetidos (`repeatedIds`), así que el caso es raro.
- **Suposiciones de voz:**
  - Que haya una voz en español. Si no la hay, se lee con la voz por defecto y solo con `lang = "es-ES"`.
  - Que `getVoices()` ya esté cargado. En Chrome, la primera llamada puede devolver una lista vacía, y entonces no se elige ninguna voz concreta.
  - El troceo por frases (`readAloud.ts:31-33`) corta tras «Sr.» o «p. ej.», y esa pausa se oye.
  - Una frase muy larga, sin puntuación, puede seguir chocando con el corte de Chrome en enunciados largos.
- **Pausa de los títulos:**
  - El primer elemento se lee a los 0 ms (`next(0)`, `readAloud.ts:110`), así que el primer título no tiene pausa delante.
  - Entre dos títulos seguidos la pausa es de 1600 ms (800 + 800).
  - La prueba de App avanza `TITLE_PAUSE_MS` antes de comprobar «Uno», pero no lo exige.
- **Contenido de las tablas:** una lista dentro de una celda se guarda como `- i1<br>- i2` y vuelve como texto, no como lista. El texto se conserva.
- **Lectura sobre una foto fija:** `speechItems` se calcula al pulsar «Leer». Lo que se edite durante la lectura no se lee, y una búsqueda activa no limita lo que se lee.

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: esquema de datos y tipos, contratos de la API, pruebas y las zonas sensibles de la pregunta 6.
2. Ejecuta (o pide el registro real) las pruebas y un caso de error provocado a propósito: los de los «⚠️ Problema» de arriba sirven.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple.
