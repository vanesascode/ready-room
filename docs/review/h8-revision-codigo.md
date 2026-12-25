# Revisión de código: H8 «Enlazar conceptos»

**Qué se revisó:** `git diff d2096a3 -- web/`: el commit `f4ae4ba` de la rama `historia/h8-enlazar-conceptos` más los cambios sin commitear (`App.vue`, `editor/ScriptDocument.vue`, `editor/formats.ts`, `layout/AppToolbar.vue`, `links/LinkMenu.vue`, `links/PiecePicker.vue`, `links/links.ts`, `links/useLinks.ts`, `links/links.test.ts`, `shared/style.css`).
**Contra qué:** R14, Flujo 5 (entero), A17, A18 y A23 de `docs/SPEC.md`; además R2, R13, R15, R17 y A13 por cercanía; `CLAUDE.md` de la raíz y `docs/ARCHITECTURE.md` sección 8 (lógica separada del diseño, organización por funcionalidad, `App.vue` solo une las partes).

> El ID de cada hallazgo coincide con el del comentario `REVIEW CLAUDE` del código. De mayor a menor riesgo.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 3     ·     Sospechas sin confirmar: 0
```

`npx vitest run` en `web/`: 17 ficheros, 298 pruebas, todas pasan (antes y después de insertar los comentarios).

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · El menú del enlace sobrevive al despegue y «Quitar enlace» cambia el guion en modo entrevista

**Qué pasa:** nada cierra el menú del enlace ni la lista de piezas al pasar a modo entrevista. Si despegas con el teclado, el menú sigue ahí y sus botones cambian el texto, que debería ser de solo lectura (R2, A13).

```
clic en un enlace (menú abierto) → Tab hasta el cohete → Enter
  → modo entrevista con el menú aún visible → «Quitar enlace»
  → el enlace desaparece y se guarda en guion.md   (debería: el menú se cierra al despegar)
```

- 📍 **Dónde:** `web/src/links/useLinks.ts:16-23` (estado `linkMenu` y `linkOpen`); se pinta en `web/src/App.vue:286` y `web/src/layout/AppToolbar.vue:218`.
- ⚠️ **Por qué importa:** en modo entrevista se puede quitar un enlace sin querer y el guardado automático lo escribe en disco. Con la lista de piezas pasa algo parecido: queda abierta por debajo y reaparece sola al aterrizar.
- 🧪 **Cómo lo pruebas tú:**
    1. En edición, haz clic en una palabra enlazada: sale el menú.
    2. Pulsa Tab varias veces hasta llegar al cohete de abajo y pulsa Enter (sin usar el ratón).
    3. Con el menú aún visible, pulsa «Quitar enlace».

    ➜ Si falla ves: el menú sigue en modo entrevista, el enlace desaparece y sale «Guardando…/Guardado» al aterrizar. Si está bien ves: el menú se cierra al despegar.
    4. Variante de la lista: selecciona una palabra, pulsa «Enlazar», despega con el teclado y aterriza: la lista vuelve a estar abierta.
- 🤖 **Prueba automática:** se reprodujo con una prueba temporal ya borrada. Para repetirla en `links.test.ts`: `openLinkMenu()`, luego `wrapper.get("[data-testid=interview-start]").trigger("click")` (un `click` sin `pointerdown`, como el teclado), comprobar que `[data-testid=link-menu]` ya no existe; hoy existe y `link-remove` deja «Texto con palabra clave.».
- 🔧 **Estado:** arreglado (2026-12-23, a petición de Vanesa). `useLinks` recibe `editing` y, al despegar, cierra el menú y la lista. Además `linkTo`, `selectLink` y `removeLink` no hacen nada si el editor no es editable. Prueba nueva: «taking off closes the link menu and the piece list, and the list does not come back on landing» (falla sin el arreglo).

### #2 · 🟠 MEDIUM · «Cambiar destino» y «Quitar enlace» actúan sobre el cursor, no sobre el enlace pulsado

**Qué pasa:** el menú recuerda el ID del enlace pulsado solo para «Ir a». Las otras dos acciones trabajan donde esté el cursor en ese momento, y el menú no se cierra si mueves el cursor con las flechas.

```
clic en «palabra» (enlace a 10) → flechas hasta «pieza» (enlace a 1) → «Quitar enlace»
  → se quita el enlace de «pieza»; «palabra» sigue enlazada   (debería: quitar el de «palabra»)
```

- 📍 **Dónde:** `web/src/links/useLinks.ts:73-82` (`changeLinkTarget`, `removeLink`) y `web/src/links/links.ts:83-98` (`selectLink`, `removeLink` amplían alrededor del cursor actual).
- ⚠️ **Por qué importa:** se quita o se cambia un enlace distinto del que elegiste, sin aviso (se puede deshacer con Ctrl+Z, pero no te das cuenta). Si el cursor queda en texto normal, «Cambiar destino» responde «Selecciona el texto que quieres enlazar».
- 🧪 **Cómo lo pruebas tú:**
    1. Ten dos enlaces en el guion.
    2. Haz clic en el primero: sale el menú.
    3. Con las flechas, lleva el cursor dentro del segundo enlace (el menú sigue abierto).
    4. Pulsa «Quitar enlace».

    ➜ Si falla ves: el primero sigue enlazado y el segundo ha perdido su enlace. Si está bien ves: se quita el primero, o el menú se cerró al mover el cursor.
- 🤖 **Prueba automática:** se reprodujo con una prueba temporal ya borrada: guion con `[palabra](#10)` y `Otra [pieza](#1).`, abrir el menú en «palabra», `selectBetween` dentro de «pieza», clic en `link-remove`; el Markdown queda con `[palabra](#10)` y `Otra pieza.`.
- 🔧 **Estado:** arreglado (2026-12-23, a petición de Vanesa). Se eligió la segunda solución propuesta: `ScriptDocument` emite `selectionMoved` cuando cambia la selección y el menú se cierra, como ya se cerraba al escribir. Así sus acciones siempre actúan sobre el enlace pulsado. Prueba nueva: «moving the cursor away from the clicked link closes its menu» (falla sin el arreglo).

### #3 · 🟡 LOW · «Ir a» consulta el guion guardado; el menú y la marca de roto miran el editor

**Qué pasa:** hay dos fuentes para saber si una pieza existe. El menú y el rojo de «enlace roto» usan el editor (lo que ves), pero «Ir a» y el clic en modo entrevista usan la lista del último guardado correcto.

```
crear pieza → falla el guardado → enlazar a ella → clic → «Ir a «Nueva pieza»»
  → «No encuentro esa pieza»   (debería: ir a la pieza, que está en pantalla)
```

- 📍 **Dónde:** `web/src/links/useLinks.ts:60-66` (`goToLinkedPiece` llama a `followLink`) frente a `web/src/outline/useOutlineNavigation.ts:49-55` (mira `script.value.pieces`, que solo cambia al guardar, `web/src/api/useScript.ts:41-47`).
- ⚠️ **Por qué importa:** contradice A23 (nunca «No encuentro…») y, al revés, un enlace marcado roto cuya pieza se borró sin llegar a guardarse no avisa al hacer clic en modo entrevista (A18 pide un mensaje). Solo ocurre si un guardado falla, por eso LOW.
- 🧪 **Cómo lo pruebas tú:**
    1. Con la app abierta, para el servidor.
    2. Pulsa «+ Pieza» (el guardado falla: «No se pudo guardar»).
    3. Selecciona una palabra de otra pieza, «Enlazar» y elige «Nueva pieza».
    4. Haz clic en el enlace y pulsa «Ir a «Nueva pieza»».

    ➜ Si falla ves: «No encuentro esa pieza». Si está bien ves: salta a «Nueva pieza».
- 🤖 **Prueba automática:** se reprodujo con una prueba temporal ya borrada: `open(LINKED, PIECES.filter((p) => p.id !== "10"))` (el servidor no devuelve la 10), abrir el menú: ofrece «Ir a «Árbol de decisión»» sin marca de roto; al pulsarlo, `[data-testid=piece-not-found]` existe.
- 🔧 **Estado:** arreglado (2026-12-23, a petición de Vanesa). `useOutlineNavigation` recibe `pieceExists`, que pregunta al editor (`ScriptDocument.hasPiece`): una sola fuente, la que se ve. Lo encontró también la revisión crítica. Pruebas nuevas: ««Ir a» opens a piece that is on screen even if the last save did not list it» y «a link to a piece deleted on screen says «No encuentro esa pieza» in the interview even before the save lists it» (las dos fallan sin el arreglo).

### #4 · 🟡 LOW · Reglas del menú de enlaces en `App.vue` y dependencia oculta en `useLinks`

**Qué pasa:** `App.vue` decide cuándo se cierra el menú (al editar y en el `@scroll` del texto) y copia a mano los eventos a los refs de `useLinks`. `changeLinkTarget` lee `link.value.blocked` justo después de `selectLink` confiando en que la transacción ya ha vuelto por el evento `link`.

- 📍 **Dónde:** `web/src/App.vue:141-145` y `web/src/App.vue:239-242`; `web/src/links/useLinks.ts:73-77`.
- ⚠️ **Por qué importa:** `docs/ARCHITECTURE.md` sección 8 dice que `App.vue` solo une las partes y no tiene reglas propias. Al repartir las reglas del Flujo 5 entre dos sitios es fácil olvidar una (el cierre al despegar del #1). La dependencia síncrona funciona hoy, pero se rompe sin aviso si ese camino cambia.
- 🧪 **Cómo lo pruebas tú:** No se puede probar a mano: es mantenibilidad; el fallo visible que provoca es el #1.
- 🤖 **Prueba automática:** No disponible: no es un fallo de comportamiento.
- 🔧 **Estado:** arreglado (2026-12-23, a petición de Vanesa). Las reglas del menú viven en `useLinks` (`setLinkState`, `openLinkMenu`, `hideLinkMenu` y el cierre al despegar); `App.vue` solo conecta eventos. `selectLink` devuelve el `LinkState` nuevo y `changeLinkTarget` lo usa, sin depender del viaje de ida y vuelta.

### #5 · 🟡 LOW · «Cerrar con clic fuera o con Esc» copiado tres veces, y otros duplicados

**Qué pasa:** la misma lógica de listeners en `document` está en `PiecePicker.vue`, `LinkMenu.vue` y el menú de colores de `AppToolbar.vue`, y ya difieren (`PiecePicker` usa `root.parentElement`, que depende de que el botón «Enlazar» sea su hermano). Además, `closeLinkPicker` y `closeLinkMenu` son casi iguales y `ScriptDocument.vue` repite cuatro veces `if (editor) { fn(editor) }`.

- 📍 **Dónde:** `web/src/links/PiecePicker.vue:45-58`, `web/src/links/LinkMenu.vue:19-44`, `web/src/layout/AppToolbar.vue:108-128`, `web/src/links/useLinks.ts` (`closeLinkPicker`, `closeLinkMenu`), `web/src/editor/ScriptDocument.vue:94-109`.
- ⚠️ **Por qué importa:** cada arreglo hay que hacerlo tres veces; si se mueve el botón «Enlazar» fuera de `.format-wrap`, pulsarlo con la lista abierta la cerraría y la volvería a abrir.
- 🧪 **Cómo lo pruebas tú:** No se puede probar a mano: es mantenibilidad.
- 🤖 **Prueba automática:** No disponible: no es un fallo de comportamiento.
- 🔧 **Estado:** arreglado (2026-12-23, a petición de Vanesa). Nuevo `web/src/shared/useDismiss.ts`, usado por `LinkMenu`, el menú de colores y la lista de piezas. La lista ya no mira `parentElement`: el cierre lo lleva la barra con el contenedor del botón «Enlazar» como «dentro». `closeLinkPicker` y `closeLinkMenu` comparten `backToText`, y `ScriptDocument` usa una función `run` en lugar de repetir `if (editor)`.

Tras los arreglos: comentarios `REVIEW CLAUDE` retirados del código (0 restantes); `npm run check` 9 de 9, 302 pruebas web.

## 2️⃣ Confianza

- ✅ **Verificados** (se abrió el código y a quien lo llama): #1, #2 y #3 reproducidos con pruebas temporales (ya borradas); #4 y #5 comprobados leyendo el código.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:**
  - Límites de pieza en `pieceAt` (`from < pos <= to`): una selección que acaba justo antes del título siguiente cuenta como de la misma pieza, y una que entra en el título se rechaza. Correcto.
  - Estado de la selección al hacer clic en el enlace (que ProseMirror no la haya actualizado aún): en el navegador la selección cambia en `mousedown`, antes del `click`. No reproducible.
  - Seguridad: los títulos se pintan con interpolación de Vue (escapada); el `href` se construye con IDs de pieza numéricos; las decoraciones solo añaden `data-broken-link` y `title`. Nada nuevo.
  - Rendimiento: `listPieces` y el recorrido de enlaces rotos en cada transacción son lineales y baratos para un guion de unas 20 piezas.
  - Condiciones de carrera con el guardado automático: la lista de destinos es una foto al abrir y el foco está en su buscador, así que el documento no cambia mientras está abierta; `onSaved` no toca el editor.
  - Elegir destino con una selección que cubre solo parte de un enlace: parte el enlace en dos. La spec («elegir lo sustituye») no lo aclara; no lo cuento como fallo.
  - Pruebas y estilos: las pruebas seleccionan por `data-testid`, `data-broken-link`, `href` y `aria-*`; ninguna comprueba colores ni CSS. `links.ts` no importa CSS ni nombra clases. Cumple la sección 8.
  - Código muerto: todas las exportaciones nuevas de `links.ts` se usan.
  - Botón «Subrayar» cambiado a «S» (con su CSS `.format-underline`): no es parte de H8 ni un fallo (conserva `aria-label` y `title`). Conviene confirmar que se pidió. Confirmado: lo pidió Vanesa al decidir el botón «Enlazar» y está en el plan de H8.

## 3️⃣ No revisado

- El servidor (`server/`): el diff de H8 no lo toca; que `guion.md` acabe con `[texto](#ID)` se comprobó solo con la prueba A17 y su servidor simulado.
- Comportamiento en un navegador real (posición del menú cerca del borde inferior, foco real con Tab, `selectionchange`): solo se usaron pruebas con jsdom.
- Los cambios en `docs/` (fuera del alcance pedido: `-- web/`).
