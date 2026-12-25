# Revisión de código: H6 tramos 2 y 3 (segunda opinión)

**Qué se revisó:** commits 5fd17a6 y 222a03e (`git diff 181782c..222a03e -- server web`), rama `historia/h6-gestionar-piezas`. El tramo 1 solo se leyó para entender a quien llama.
**Contra qué:** incidencia #7 (H6), fila H6 de `docs/BACKLOG.md`, `docs/SPEC.md` (R15, R17, A20 a A22), `docs/ARCHITECTURE.md` (contrato de guardado y sección 8) y el `CLAUDE.md` de la raíz.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 3     ·     Sospechas sin confirmar: 1
```

Los 201 tests de la interfaz pasan. Lo más sólido está bien: la copia forzada llega al servidor, el borrado guarda antes y se aborta si no se pudo guardar, y el guardado en vuelo no se pisa con el borrado. Los hallazgos están en lo que se añadió fuera de la incidencia y en un caso de colocación.

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · Vaciar un título borra la pieza al salir, sin confirmación ni copia

**Qué pasa:** si dejas un título vacío y el cursor sale de él (o la ventana pierde el foco), la pieza se quita sola y su texto pasa a la pieza anterior.

```
Borras el título de la 2 → pulsas cualquier botón / cambias de ventana
→ la pieza 2 desaparece, sus enlaces quedan rotos, se autoguarda al segundo
Debería: pedir confirmación y decir cuántos enlaces se rompen (R15), o no borrar
```

- 📍 **Dónde:** `web/src/pieceGuard.ts:102` (appendTransaction y el evento blur de la línea 95)
- ⚠️ **Por qué importa:** es una segunda vía de borrado que se salta lo que la incidencia #7 exige (confirmación, recuento, copia fechada forzada). Salta con el simple blur: alt-tab, pulsar «Borrar pieza» o abrir el cuadro. Se puede deshacer con Ctrl+Z, pero solo mientras la pestaña siga abierta.
- 🧪 **Cómo lo pruebas tú:**
    1. En Edición, entra en el título de una pieza con enlaces entrantes y bórralo entero.
    2. Cambia a otra ventana y vuelve (o pulsa «+ Pieza»).

    ➜ Si falla ves: la pieza ya no está en el esquema y los enlaces hacia ella salen rotos. Si está bien ves: el título vacío sigue ahí («Sin título») o hay confirmación.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: editor con `pieceGuard`, vaciar el título de la pieza 2, `view.dispatch(tr.setMeta("pieceBlur", true))`; `listPieces` pasa de `1,2,3` a `1,3` y el Markdown pierde `## 2 Dos`.
- 🔧 **Estado:** abierto

### #2 · 🟠 MEDIUM · Dos «+ Pieza» seguidas: la segunda queda encima de la primera

**Qué pasa:** tras crear una pieza, su título queda seleccionado; si pulsas «+ Pieza» otra vez sin escribir, la nueva se inserta encima, no debajo.

```
Pulsas «+ Pieza» (nace la 4 debajo de la 1) → pulsas «+ Pieza» otra vez
→ orden: 1, 5, 4, 2, 3     Debería: 1, 4, 5, 2, 3
```

- 📍 **Dónde:** `web/src/pieceOps.ts:55-71` (rama `cursor === piece.from + 1`) y `web/src/ScriptDocument.vue:50`
- ⚠️ **Por qué importa:** R15 y A21 piden «debajo de la abierta». Quien crea varias piezas seguidas las obtiene en orden inverso.
- 🧪 **Cómo lo pruebas tú:**
    1. En Edición, pulsa «+ Pieza».
    2. Sin escribir nada, pulsa «+ Pieza» otra vez.

    ➜ Si falla ves: la segunda «Nueva pieza» sale por encima de la primera en el esquema. Si está bien ves: sale debajo.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: `addPiece`, despachar, y luego `addPiece(state, "1", "Nueva pieza", state.selection.from)`; el orden de ids fue `1,5,4,2,3`. La prueba existente de «cursor al inicio del título» (`pieceOps.test.ts:224`) fija el caso a propósito, pero no el de la selección que deja `addPiece`.
- 🔧 **Estado:** abierto

### #3 · 🟡 LOW · Cuadro de confirmación poco accesible

**Qué pasa:** el Escape y el Tab solo funcionan con el foco dentro del cuadro; al cerrar no se devuelve el foco; el resto de la página no queda inerte.

- 📍 **Dónde:** `web/src/ConfirmDialog.vue:38`
- ⚠️ **Por qué importa:** con teclado o lector de pantalla se puede quedar atrapada o perdida.
- 🧪 **Cómo lo pruebas tú:** abre «Borrar pieza», haz clic en el texto del cuadro y pulsa Escape (no cierra); cancela y mira dónde queda el foco (en el cuerpo, no en «Borrar pieza»).
- 🤖 **Prueba automática:** no se escribió; es comportamiento de foco real del navegador.
- 🔧 **Estado:** abierto

### #4 · 🟡 LOW · Sospecha: soltar un elemento del esquema sobre el texto puede escribir su número

**Qué pasa (sin confirmar):** el arrastre lleva el ID como `text/plain`; soltarlo sobre el editor podría insertarlo como texto del cuerpo, y `pieceGuard` lo permitiría porque no toca encabezados.

- 📍 **Dónde:** `web/src/ScriptOutline.vue:64`
- ⚠️ **Por qué importa:** texto basura en el guion, que se autoguarda.
- 🧪 **Cómo lo pruebas tú:** en Edición, arrastra un elemento del esquema y suéltalo en medio del texto. ➜ Si falla ves un número o una URL insertados. Si está bien no cambia nada.
- 🤖 **Prueba automática:** no se puede en jsdom (no simula arrastres reales).
- 🔧 **Estado:** abierto, por confirmar

### #5 · 🟡 LOW · Tras mover, el esquema no cambia hasta que el servidor responde

**Qué pasa:** el esquema sale de `script.pieces`, que solo se actualiza al guardar. Con el servidor caído, el texto queda reordenado y el esquema con el orden viejo; además `refocusId` queda pendiente y puede robar el foco más tarde.

- 📍 **Dónde:** `web/src/App.vue:209` (con `web/src/ScriptOutline.vue:45-58`)
- ⚠️ **Por qué importa:** pantalla incoherente hasta que vuelve la conexión.
- 🧪 **Cómo lo pruebas tú:** con el servidor parado (lo paras tú), mueve una pieza con Alt+↓. ➜ Si falla ves el esquema sin cambiar y el aviso de error de guardado. Si está bien el esquema ya refleja el orden nuevo.
- 🤖 **Prueba automática:** no escrita; verificado leyendo el código.
- 🔧 **Estado:** abierto

## 2️⃣ Confianza

- ✅ **Verificados:** #1 y #2 (reproducidos con prueba temporal); #3 y #5 (leyendo el código y a quien lo llama).
- ❓ **Sospechas sin confirmar:** #4 (falta probar el arrastre real en navegador).
- 🗑️ **Descartado:**
  - Carrera guardado en vuelo / borrado: `saveNow` espera al guardado en curso, `deleteConfirmed` aborta si queda algo sin guardar y la copia forzada se pide en el mismo guardado que lleva el borrado; si falla se reintenta con `backup`.
  - Nombre de copia repetido en el mismo segundo: solo machacaría una copia más antigua, no la de justo antes del borrado.
  - `movePiece`/`movePieceBy`: probados los extremos (primera, última, mismo sitio, tras Inicio); no pierden texto.
  - Arrastrar con búsqueda activa: `reorderable` lo desactiva.
  - Quitar «Servidor conectado»: el mensaje de error se conserva y la prueba se adaptó.
  - ID que se reutiliza al borrar la de número más alto: la spec dice «siguiente número libre», y viene del tramo 1.

## 3️⃣ No revisado

- Estilos de `style.css`, salvo lectura rápida.
- El comportamiento real en navegador (arrastres, foco, lector de pantalla): solo hay pruebas en jsdom.
- No se ejecutó el servidor ni `pytest`.

## Resolución (2026-12-18)

Todos los hallazgos están resueltos por decisión de la usuaria. Los marcadores `REVIEW CLAUDE` se han retirado del código (0 restantes).

| # | Gravedad | Resolución |
|---|---|---|
| 1 | MEDIUM | Arreglado (opción C elegida por ella). Si otras piezas enlazan a la pieza que se queda sin título, ya no se funde sola: sale el cuadro «¿Quitar el título «X»?» (botones «Quitar título» / «Recuperar título»). Al confirmar se guarda antes, se funde y se guarda con copia fechada; al recuperar vuelve el último título guardado. Sin enlaces entrantes se funde sin preguntar. Pruebas en `pieceButtons.test.ts`; probado en un navegador real. |
| 2 | MEDIUM | Arreglado: con una selección no vacía, «+ Pieza» usa su final y no su principio. La prueba comprueba el orden por números de pieza y falla sin el arreglo. |
| 3 | LOW | Arreglado: Escape y Tab se escuchan en todo el documento mientras el cuadro está abierto, el resto de la página queda inerte y al cerrar el foco vuelve al elemento que lo tenía. Comprobado en navegador real (Tab tras aceptar sigue dentro de la página). Sin probar con lector de pantalla. |
| 4 | LOW | Confirmado por la usuaria y arreglado: el arrastre lleva un tipo de dato propio (sin texto ni dirección del enlace) y el editor ignora esa suelta. Probado en navegador real. |
| 5 | LOW | Arreglado según su criterio: con el servidor caído el aviso dice «No se puede guardar: el servidor no responde…» y «+ Pieza», «Borrar pieza» y el arrastre quedan desactivados; el esquema ya no se roba el foco si el usuario está en otro sitio. |
