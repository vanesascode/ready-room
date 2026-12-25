# Revisión de código: sangría con Tab

**Qué se revisó:** los cambios sin commit de la rama `feat/indentar-con-tab` (`git diff HEAD`) y los ficheros nuevos `web/src/editor/indent.ts` y `web/src/editor/indent.test.ts`.
**Contra qué:** los criterios de aceptación del encargo, `CONSTITUTION.md`, `ARCHITECTURE.md` (secciones 7 y 8) y `SPEC.md` (Flujo 6).

Los números de línea son los del código sin los comentarios `REVIEW CLAUDE`.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 5     ·     Sospechas sin confirmar: 0
```

Lo principal funciona: con marcas escritas por la app no se encontró ningún caso en que se pierda texto, y los guiones sin sangría se guardan igual.

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · Una marca dentro de una cita o de una lista abre el guion en blanco

**Qué pasa:** la marca se reconoce a cualquier profundidad, pero solo se quita del primer nivel. Si queda dentro de una cita o de un punto, TipTap no conoce ese nodo y abre el documento vacío.

```
> <!-- sangria: 1 -->
> cita                 → editor vacío → escribes «x» → el texto que se guarda es solo «x»
```

- 📍 **Dónde:** `web/src/editor/indent.ts:49` (la reconoce) y `web/src/editor/indent.ts:25-41` (solo mira el primer nivel)
- ⚠️ **Por qué importa:** toca P5 (no se pierde texto editado). La app nunca escribe la marca ahí: hace falta editar `guion.md` fuera, y por eso no es HIGH. El servidor guarda copias en `backups`.
- 🧪 **Cómo lo pruebas tú:** solo con un guion de prueba, nunca con el tuyo.
    1. En su `guion.md`, pon `> <!-- sangria: 1 -->` y debajo `> cita`.
    2. Ábrelo en la app y no escribas nada.

    ➜ Si falla ves: el texto en blanco. Si está bien ves: el guion entero.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: abrir ese texto con `editorExtensions()` y mirar `getText()` (sale `""`). También falla con `- <!-- sangria: 1 -->`. Sin la extensión `indentMark`, los dos textos se abren enteros.
- 🔧 **Estado:** arreglado (2026-12-25): la marca solo cuenta en el primer nivel; dentro de otro bloque se ignora y el guion se abre entero. 2 pruebas

### #2 · 🟠 MEDIUM · Tab dentro de una cita o del primer punto no mira dónde está el cursor

**Qué pasa:** se decide solo por el bloque de fuera, sin ver si el cursor está en código, en una tabla o en una lista.

```
código en una cita              → se mueve la cita, no añade espacios
código en el primer punto       → se mueve la lista, no añade espacios
código en otro punto            → se mete el punto, no añade espacios
tabla en una cita               → se mueve la cita, no cambia de celda
lista en una cita, primer punto → no pasa nada
```

- 📍 **Dónde:** `web/src/editor/indent.ts:79-93`
- ⚠️ **Por qué importa:** incumple «en una tabla Tab cambia de celda», «en un bloque de código añade espacios» y «con el cursor en el primer punto, Tab mete la lista entera». Lo de la tabla en una cita funcionaba sin este cambio.
- 🧪 **Cómo lo pruebas tú:**
    1. En una cita, escribe ` ``` ` y un espacio para abrir un bloque de código, y escribe algo.
    2. Pulsa Tab.

    ➜ Si falla ves: la cita entera se mueve. Si está bien ves: espacios en el código.
- 🤖 **Prueba automática:** reproducido con pruebas temporales ya borradas: abrir cada caso, poner el cursor, pulsar Tab y mirar `getMarkdown()` o la celda del cursor. Sin la extensión `indent`, la tabla pasa de «c» a «d» y el código de la cita recibe los espacios.
- 🔧 **Estado:** arreglado (2026-12-25): Tab mira dónde está el cursor: en código añade espacios, en una tabla cambia de celda y en el primer punto de una lista dentro de una cita mueve la cita. 6 pruebas

### #3 · 🟡 LOW · Una selección que acaba justo al empezar una lista mete también la lista

**Qué pasa:** el código descarta el último bloque si solo se toca su principio, pero lo comprueba solo para párrafos.

- 📍 **Dónde:** `web/src/editor/indent.ts:68`
- ⚠️ **Por qué importa:** se mueve una lista de la que no se había seleccionado ningún texto.
- 🧪 **Cómo lo pruebas tú:**
    1. Escribe un párrafo y debajo una lista.
    2. Con el cursor al principio del párrafo, pulsa Mayús+↓ hasta que la selección acabe al empezar el primer punto, y pulsa Tab.

    ➜ Si falla ves: se mueven el párrafo y la lista. Si está bien ves: solo el párrafo.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada, creando la selección por código. Con un párrafo debajo en vez de la lista, funciona bien.
- 🔧 **Estado:** arreglado (2026-12-25): el bloque que solo se toca por su principio queda fuera, sea del tipo que sea. 1 prueba

### #4 · 🟡 LOW · Una lista sin sangría coge la de la lista de encima al reabrir

**Qué pasa:** dos listas separadas solo por una línea vacía ya se unían al reabrir. Ahora, si la primera tiene sangría, la segunda también la coge.

```
lista A (sangría 1) + línea vacía + lista B (sin sangría) → reabrir → A y B unidas, con sangría 1
```

- 📍 **Dónde:** `web/src/editor/indent.ts:14-23`
- ⚠️ **Por qué importa:** al reabrir no se ve lo que se guardó. No se pierde texto.
- 🧪 **Cómo lo pruebas tú:**
    1. Escribe una lista, un párrafo y otra lista. Borra el texto del párrafo y deja la línea vacía.
    2. Pulsa Tab en el primer punto de la primera lista, espera «Guardado» y recarga.

    ➜ Si falla ves: las dos listas con sangría. Si está bien ves: solo la primera.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: hacer esos pasos y abrir de nuevo el resultado de `getMarkdown()`. Con `<!-- sangria: 0 -->` entre las dos, se leen separadas y cada una con su sangría.
- 🔧 **Estado:** arreglado (2026-12-25): se guarda `<!-- sangria: 0 -->` entre las dos listas. 1 prueba

### #5 · 🟡 LOW · Retroceso no quita la sangría del primer párrafo de una pieza

**Qué pasa:** en los demás párrafos, Retroceso al principio saca un nivel. Justo debajo de un título, `pieceGuard` se queda antes con la tecla y no pasa nada.

- 📍 **Dónde:** `web/src/editor/indent.ts:204` y `web/src/editor/pieceGuard.ts:221`
- ⚠️ **Por qué importa:** la misma tecla hace cosas distintas según el párrafo. Además, el Flujo 6 de `SPEC.md` no nombra Retroceso. Mayús+Tab sí funciona.
- 🧪 **Cómo lo pruebas tú:**
    1. Pulsa Tab en el primer párrafo de una pieza.
    2. Con el cursor al principio, pulsa Retroceso.

    ➜ Si falla ves: nada cambia. Si está bien ves: sale un nivel.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada que añade `pieceGuard` al editor. `indent.test.ts` no lo ve porque no carga `pieceGuard` y prueba el segundo párrafo.
- 🔧 **Estado:** arreglado (2026-12-25): Retroceso quita la sangría también debajo de un título, y la spec nombra la tecla. 1 prueba

### #6 · 🟡 LOW · Al quitar la lista o la cita se pierde la sangría

**Qué pasa:** un párrafo con sangría la conserva al hacerse lista o cita, pero no al volver a párrafo.

```
párrafo (sangría 2) → Lista → lista (sangría 2) → Lista → párrafo (sangría 0)
```

- 📍 **Dónde:** `web/src/editor/indent.ts:118-137`
- ⚠️ **Por qué importa:** pulsar dos veces el botón no deja el texto como estaba. Deshacer sí recupera la sangría.
- 🧪 **Cómo lo pruebas tú:**
    1. Pulsa Tab dos veces en un párrafo.
    2. Pulsa el botón Lista (•) dos veces.

    ➜ Si falla ves: el párrafo pegado a la izquierda. Si está bien ves: el párrafo con sus dos niveles.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada, con `toggleBulletList()` y `toggleBlockquote()` dos veces.
- 🔧 **Estado:** arreglado (2026-12-25): los botones Lista y Cita conservan la sangría al quitar el formato. 2 pruebas

### #7 · 🟡 LOW · La spec dice que Esc y Tab llevan a los botones, pero los de formato están hacia atrás

**Qué pasa:** la barra de formato va antes del texto en la página. Esc y Tab avanza hacia la barra inferior (el cohete); para la barra de formato hace falta Esc y Mayús+Tab.

- 📍 **Dónde:** `docs/SPEC.md:149`; el orden se ve en `web/src/App.vue:215` (barra de formato), `:341` (texto) y `:394` (barra inferior). Sin comentario en el código, porque es Markdown.
- ⚠️ **Por qué importa:** quien siga la spec con el teclado no llega a los botones de formato por el camino corto.
- 🧪 **Cómo lo pruebas tú:**
    1. Con el cursor en el texto, pulsa Esc y Tab. Repite con Esc y Mayús+Tab.

    ➜ Deberías ver: con Tab, el foco va hacia el cohete; con Mayús+Tab, hacia lo que hay antes del texto.
- 🤖 **Prueba automática:** No disponible: se comprobó leyendo el orden de la página, no en un navegador.
- 🔧 **Estado:** arreglado (2026-12-25): la spec dice Esc y Mayús+Tab hacia la barra de formato, y Esc y Tab hacia el pie

## 2️⃣ Confianza

- ✅ **Verificados** con pruebas temporales ya borradas: #1 a #6. **Verificado leyendo el código:** #7.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:**
    - Guardar y reabrir con sangrías al azar: 500 guiones de 4 bloques (párrafos, listas, citas, código, tablas, títulos y líneas). Se saltaron 4 que ya cambiaban sin sangría; en los otros 496, ninguna diferencia.
    - Escribir la marca a mano en la app: se guarda como texto y se conserva.
    - Deshacer y rehacer al convertir en lista, partir una lista en dos y pegar un párrafo con sangría en un punto: el resultado se conserva al reabrir.
    - Un bloque en el nivel 5 dentro de una selección frena a todos: así se mantienen las distancias entre ellos, y ningún criterio lo prohíbe.
    - Código como primer contenido de un punto de lista: se estropea al reabrir, pero viene de cómo se guardan esos puntos, no de la sangría.
    - Constitución y secciones 7 y 8 de la arquitectura: sin incumplimientos. No hay código muerto.

Pruebas del proyecto: las 368 de `web/` pasan, con los comentarios puestos.

## 3️⃣ No revisado

- Navegador real: el foco al salir con Esc, el aspecto de la sangría y arrastrar texto con el ratón. Las pruebas se hicieron en el entorno simulado de Vitest.
- Lector de pantalla.
- Las pruebas del servidor no se ejecutaron: el cambio no toca `server/`.

Ficheros abiertos: `web/src/editor/indent.ts`, `web/src/editor/indent.test.ts`, `web/src/editor/editorExtensions.ts`, `web/src/editor/literalEquals.ts`, `web/src/editor/pieceGuard.ts`, `web/src/editor/pieceHeading.ts`, `web/src/editor/ScriptDocument.vue`, `web/src/editor/formats.ts` (parte), `web/src/pieces/pieceOps.ts`, `web/src/pieces/pieces.ts`, `web/src/search/search.ts`, `web/src/read-aloud/readAloud.ts`, `web/src/links/links.ts`, `web/src/shared/useDismiss.ts`, `web/src/shared/style.css` (parte), `web/src/App.vue` (parte), `web/src/layout/AppBottomBar.vue`, `server/src/server/script_store.py`, `web/node_modules/@tiptap/extension-code-block/src/code-block.ts` (parte), `web/node_modules/@tiptap/core/src/Editor.ts` (parte), `docs/CONSTITUTION.md`, `docs/ARCHITECTURE.md` (secciones 7 y 8), `docs/SPEC.md` (parte), los cambios de `docs/BACKLOG.md` y `docs/ROADMAP.md`, y `docs/review/h9-revision-codigo.md` (el principio, solo para copiar el formato).
