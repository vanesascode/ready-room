# Revisión crítica: H8 Enlazar conceptos

Fecha: 2026-12-23 · Historia: H8 «Enlazar conceptos» (incidencia #9) · Diff: rama `historia/h8-enlazar-conceptos` contra `main` (`d2096a3`): commit `f4ae4ba` y cambios sin commitear, revisados juntos · Contestada por: agente juez nuevo, con contexto limpio (Claude Opus 5.5) · Revisión de código: hecha por otro agente, informe en `h8-revision-codigo.md`

> La contesta un agente juez nuevo, no quien construyó (`references/critical-review.md`). Evidencia (ruta y línea, o salida real), en pocas líneas. Lo que no aplique, una línea: «No aplica: motivo». Un cambio trivial solo lleva la pregunta 1. Describe el estado actual del código. Un problema que encuentre el juez va en la pregunta donde aparece, como «⚠️ Problema: <qué falla, ruta:línea>. 🧪 Cómo verlo: <pasos y resultado>»; al arreglarlo se añade «Resuelto: <qué se cambió>». Los hallazgos de la revisión de código no se copian aquí: están en su informe. Se guarda en `docs/<feature>/review/<historia>-revision-critica.md`; el informe final lo enlaza. Detalle en `references/critical-review.md`.

**Checks ejecutados por el juez:** `npm run check` en la raíz ➜ `All 9 checks passed.` (Vitest web: `Test Files 17 passed (17) · Tests 298 passed (298)`). `npx vitest run src/links/links.test.ts --reporter=verbose` ➜ `Tests 23 passed (23)`.

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité:**
  - `web/src/editor/pieceMarks.ts` · extensión de TipTap con un plugin de ProseMirror que añade *decoraciones* (atributos solo de pantalla, que no se guardan): `brokenLinks` en `web/src/links/links.ts:146-165` hace lo mismo para marcar los enlaces rotos.
  - `web/src/layout/AppToolbar.vue:100-134` (desplegable de colores de «Resaltar») · desplegable bajo su botón dentro de un `.format-wrap`, que se cierra con Esc o con un clic fuera: `PiecePicker.vue` y el botón «Enlazar» (`AppToolbar.vue`, bloque `format-wrap` nuevo) siguen el mismo esquema.
  - `web/src/search/useSearch.ts` y `read-aloud/useReadAloud.ts` · un *composable* `useX(options)` que guarda el estado de una funcionalidad y lo pasa a `App.vue`: `web/src/links/useLinks.ts:11`.
  - La lógica (qué está bloqueado, a qué piezas se puede enlazar, filtrar) vive en `links.ts` sin CSS ni colores; los componentes solo pintan. Cumple la sección 8 de `ARCHITECTURE.md` y la regla de `CLAUDE.md`: las pruebas comprueban textos, atributos (`data-broken-link`, `aria-selected`) y el Markdown, nunca colores; el selector `.tiptap` ya lo usan otras 5 pruebas del repo.
- **Patrón nuevo (y por qué):** un menú flotante con `position: fixed` colocado con `getBoundingClientRect()` del enlace (`LinkMenu.vue:31-37`, `ScriptDocument.vue:212-219`): hacía falta un menú junto al texto, no anclado a la barra. Es el único sitio del repo que coloca algo por coordenadas.

### 2. ¿Cambió más de lo pedido?

- `web/src/links/links.ts` · nuevo · reglas del enlace: motivo de bloqueo, piezas destino, filtro sin tildes, crear/cambiar/quitar, atajo Ctrl+K y decoración de enlaces rotos.
- `web/src/links/useLinks.ts` · nuevo · estado de la lista y del menú del enlace, y qué hace cada botón.
- `web/src/links/PiecePicker.vue` · nuevo · lista desplegable con búsqueda, flechas, Enter, Esc y clic fuera.
- `web/src/links/LinkMenu.vue` · nuevo · menú «Ir a «Título»» / «Cambiar destino» / «Quitar enlace».
- `web/src/links/links.test.ts` · nuevo · 23 pruebas (A17, A18, A23, R14 y Flujo 5).
- `web/src/App.vue` · modificado · conecta `useLinks`, cierra el menú al editar o desplazar, monta `LinkMenu`.
- `web/src/editor/ScriptDocument.vue` · modificado · registra las dos extensiones, emite el estado del enlace, expone `linkTo`/`selectLink`/`removeLink`/`focusText` y abre el menú al hacer clic en un enlace en edición.
- `web/src/editor/formats.ts` · modificado · solo exporta `touchesTitle` para reutilizarla.
- `web/src/layout/AppToolbar.vue` · modificado · botón «Enlazar» con su lista; «Subrayar» pasa a «S» (decisión 1 del plan).
- `web/src/shared/style.css` · modificado · aspecto de la lista, del menú, de la S subrayada y del enlace roto.
- `docs/SPEC.md`, `docs/BACKLOG.md`, `docs/ROADMAP.md` · modificados · paso 4 del plan.
- **Fuera de lo pedido:** ninguno en el código; la «S» está en el plan (decisión 1). En SPEC, de paso, se corrige el ejemplo de R14 («B7» → «la 10»), anotado en el registro del plan. · **Duplicados o lógica mezclada:** en el código, ninguno grave (ver pregunta 5 sobre la lógica repetida de «cerrar al hacer clic fuera»).
- ⚠️ Problema: `docs/ROADMAP.md:10` («Siguiente paso») repite dos frases: «H4 (medir, #5) sigue aplazada hasta antes de H11…» y otra vez «H4 (medir, #5) queda aplazada hasta antes de H11…», y «Orden de los sprints en `BACKLOG.md`.» aparece dos veces; se añadió el texto nuevo sin quitar el antiguo. 🧪 Cómo verlo: abre `docs/ROADMAP.md`, línea 10: las dos frases sobre H4 y las dos sobre el orden de los sprints están en el mismo párrafo. Resuelto: quitadas las dos frases repetidas; cada una queda una vez (2026-12-23).

### 3. ¿Qué alternativas descartó y por qué?

- Botón con un símbolo de cadena (🔗) → se eligió «Enlazar» en palabra: un emoji no sigue el estilo LCARS de `BRAND.md` y cambia según el sistema; a cambio, «Subrayar» pasa a «S» para no alargar la barra.
- Lista en una ventana en el centro (como «Borrar pieza») → se eligió un desplegable bajo «Enlazar»: no tapa el texto que enlazas y se comporta como los colores de «Resaltar».
- Menú «Ir a 10» (como decía la spec) → «Ir a «Título»» (`LinkMenu.vue`, `pieceTitle` en `links.ts:76`): la app no enseña los números de pieza en ningún sitio.
- Preguntar «¿reemplazar el enlace?» en una ventana → el texto «Reemplazar enlace» en la propia lista (`PiecePicker.vue`, `linkState().replacing` en `links.ts:52-57`): una ventana menos.
- Resaltar la primera pieza al abrir la lista → nada resaltado hasta escribir o usar las flechas, y Enter sin resaltado no hace nada (`PiecePicker.vue:18`; prueba `links.test.ts:140`).
- Marcar el enlace roto cambiando el Markdown o la marca → una decoración que solo existe en pantalla (`links.ts:126-144`): el texto guardado no cambia (la prueba de A18 comprueba que el Markdown sigue con `[frase](#7)`).
- Añadir una dependencia de enlaces → se usa el `Link` que ya trae StarterKit (`editorExtensions.ts`, `link: { openOnClick: false }`).

### 4. ¿Hay casos límite probados?

- **Entrada vacía:** `links.test.ts:110` «Enlazar is off with no selected text and says why» ➜ ✓ (botón desactivado, título «Selecciona el texto que quieres enlazar»); `:229` «with no other piece the list says there is nothing to link to» ➜ ✓ («No hay piezas a las que enlazar»); `:159` «a search with no match says so» ➜ ✓ («Ninguna pieza con «zzz»»); `:140` Enter sin nada resaltado ➜ ✓ (la lista sigue abierta y no enlaza).
- **Datos corruptos:** `links.test.ts:384` «A18: a link to a piece that no longer exists is marked broken on load and keeps its words» ➜ ✓ (`[frase](#7)` sin pieza 7: marcado «Esta pieza ya no existe», menú solo con «Cambiar destino» y «Quitar enlace», en la entrevista sale «No encuentro esa pieza», el Markdown no cambia); `:411` y `:424` (borrar y fundir una pieza enlazada) ➜ ✓ marcados al momento; `:439` A23 (guion sin la pieza 1) ➜ ✓ sin «No encuentro…»; `:214` selección que cruza dos piezas ➜ ✓ rechazada con mensaje, también con Ctrl+K; `:203` selección en un título ➜ ✓ «Los títulos no se enlazan».
- **Fallo de red o timeout:** no hay prueba nueva: el enlace se guarda por el guardado automático del Flujo 2, que ya tiene sus pruebas (`api/save.test.ts`, `api/autosave.test.ts`, dentro de los 298 ✓). La prueba A17 (`:241`) solo cubre el camino bueno (un PUT con `[palabra](#10)`). Ver el problema de la pregunta 7: con el guardado pendiente o fallando, «Ir a» puede contradecir al menú.
- **Permisos insuficientes:** No aplica en sentido estricto (app local de una sola usuaria, sin cuentas). Lo más parecido, «no se puede enlazar en el modo entrevista»: `links.test.ts:271` ➜ ✓ («Enlazar» no aparece y Ctrl+K no hace nada) y `:355` ➜ ✓ (el clic lleva a la pieza, sin menú).

### 5. ¿Es lo más simple?

- Si tuviera que dejarlo en la mitad de código, sobraría:
  - La lógica de «cerrar al hacer clic fuera / con Esc» está tres veces (`AppToolbar.vue:114-130` para los colores, `PiecePicker.vue:40-52`, `LinkMenu.vue:19-43`); un único ayudante la quitaría de dos sitios. Resuelto (2026-12-23): un solo ayudante, `web/src/shared/useDismiss.ts`, usado por los tres.
  - `useLinks` devuelve 12 cosas y `App.vue` las reparte una a una a `AppToolbar`, `ScriptDocument` y `LinkMenu` (`App.vue:100-113`, más 9 props y eventos); cerrar el menú está repartido entre `App.vue:138` (al editar), `App.vue:236` (al desplazar) y el propio `useLinks`. Resuelto en parte (2026-12-23): las reglas de cierre del menú viven ahora en `useLinks` (`hideLinkMenu`, cierre al despegar y al mover el cursor) y `App.vue` solo conecta eventos; `useLinks` sigue devolviendo sus funciones una a una.
  - `openLinkPicker` y `toggleLinkPicker` (`useLinks.ts:21-36`) podrían ser una sola función con el botón.
  - Lo demás tiene un motivo visible (cada regla tiene su prueba). El tamaño del diff de código, unas 1.150 líneas con 464 de pruebas, supera las 400 recomendadas; el plan ya lo avisaba.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles** (escritura de datos de la persona; no hay autenticación, dinero, datos personales nuevos ni llamadas externas en esta historia):
  - `web/src/links/links.ts:100-106` · `linkTo`: pone `[texto](#ID)` en el guion; se guarda con el guardado automático existente.
  - `web/src/links/links.ts:91-98` · `removeLink`: quita el enlace del tramo entero (`extendMarkRange`) y conserva el texto.
  - `web/src/links/links.ts:83-89` · `selectLink`: amplía la selección al enlace antes de «Cambiar destino».
  - `web/src/links/links.ts:126-165` · decoración de enlaces rotos: solo pantalla, no escribe en el guion (A18 lo comprueba).
- **Dónde se valida y limpia lo que viene de fuera:**
  - El destino solo se elige de una lista sacada del propio documento (`links.ts:60-66`), así que no se puede escribir un `href` a mano; el `href` siempre es `#<id>` (`links.ts:104`).
  - La búsqueda se normaliza con la misma función que la barra de búsqueda (`links.ts:68-74` → `search/search.ts:15`).
  - Los títulos se muestran con interpolación de Vue (`{{ }}`), sin `v-html` ni `innerHTML` (grep en `links/*.vue` y `AppToolbar.vue`: sin resultados).
  - Los enlaces del guion al leerlo pasan por `pieceIdFromHref` (`pieces/pieces.ts:8`): un `href` que no empieza por `#` no se trata como pieza.
- **Secretos del flujo y cómo se comprobó que no salen en registros, errores ni interfaz:** el flujo no usa secretos (todo pasa en el navegador y en el `PUT` del guion que ya existía). Grep de `console.` en el diff de `web/`: sin resultados.

### 7. ¿Dónde falla y qué suposiciones oculta?

- ⚠️ Problema: «Ir a «Título»» puede decir «No encuentro esa pieza» para una pieza que existe. El menú saca el título del documento que está en pantalla (`ScriptDocument.vue:212-219` → `pieceTitle`, `links.ts:76`), pero «Ir a» llama a `followLink` (`useLinks.ts:54`), que busca la pieza en la lista que devolvió el último guardado correcto (`outline/useOutlineNavigation.ts:50`; esa lista solo se actualiza en `onSaved`, `api/useScript.ts:41-46`). Una pieza creada con «+ Pieza» que aún no se ha guardado (el guardado espera 1 s, `api/save.ts:28`, y si falla reintenta sin fin) no está en esa lista. 🧪 Cómo verlo: abre la app en edición y espera a «Guardado»; para el servidor y, enseguida (antes del primer fallo de guardado, que desactiva «+ Pieza», `pieces/usePieceActions.ts:23-28`), pulsa «+ Pieza» y pon el título «Prueba»; ve a otra pieza, selecciona una palabra, «Enlazar» → «Prueba»; haz clic en el enlace: el menú dice «Ir a «Prueba»»; púlsalo ➜ aparece «No encuentro esa pieza». Con el servidor encendido pasa lo mismo si haces todo en menos de 1 s tras crear la pieza. (Falta una prueba que cree la pieza, enlace y use «Ir a» antes de que el `PUT` responda.) Resuelto (2026-12-23): «Ir a» y el clic en modo entrevista comprueban la pieza en el editor (`ScriptDocument.hasPiece`, que recibe `useOutlineNavigation` como `pieceExists`), con dos pruebas nuevas que fallaban antes; coincide con el hallazgo #3 de la revisión de código.
- Reemplazo parcial: si seleccionas solo una parte de un enlace («clave» dentro de `[palabra clave](#10)`) y eliges otra pieza, `setLink` solo cambia esa parte (`links.ts:100-106`): quedan dos enlaces seguidos a piezas distintas. La spec dice «elegir lo sustituye», sin decir qué pasa con el resto.
- Enlace dentro de un título (los que ya existan, suposición 5 del plan): el clic en edición abre el menú con «Cambiar destino», pero al pulsarlo `openLinkPicker` lo rechaza con el aviso «Los títulos no se enlazan» (`useLinks.ts:21-25`, `links.ts:47-48`): el menú ofrece algo que luego no deja hacer.
- El menú flotante se cierra al escribir, al desplazar el texto, con Esc y con un clic fuera, pero no al cambiar el tamaño de la ventana: queda en una posición antigua (`LinkMenu.vue:31-37` solo calcula al montarse).
- En la lista, el resaltado de las flechas y el del ratón pueden verse a la vez en dos filas distintas (`style.css:338-342`, `li[aria-selected="true"]` y `li:hover` con el mismo naranja).
- Tamaño: `linkState` (en cada transacción, `ScriptDocument.vue:77-80`) y la decoración de rotos (en cada cambio, `links.ts:156`) recorren todo el documento. Con un guion de ~20 piezas no se nota; con uno muy grande, cada tecla hace dos recorridos completos más.
- Suposición: los ID de pieza no se repiten. Con un ID repetido (fichero editado a mano), la lista tendría dos `key` iguales (`PiecePicker.vue:89`) y el enlace iría a la primera; la app ya avisa de los ID repetidos en otro sitio (`App.vue:129`).
- Suposición: Ctrl+K solo se intercepta con el foco en el editor (`links.ts:108-122`); con el foco en la búsqueda de la lista o fuera del texto, el navegador hace lo suyo (el plan lo deja para comprobar en Chrome).

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: esquema de datos y tipos, contratos de la API, pruebas y las zonas sensibles de la pregunta 6.
2. Ejecuta (o pide el registro real) las pruebas y un caso de error provocado a propósito: los de los «⚠️ Problema» de arriba sirven.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple.
