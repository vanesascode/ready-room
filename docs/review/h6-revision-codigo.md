# Revisión de código: H6 Gestionar piezas (tramo 1)

**Qué se revisó:** el cambio sin commit de `historia/h6-gestionar-piezas` frente a `HEAD` (`web/` más los ficheros nuevos `pieceHeading.ts`, `pieceOps.ts`, `pieceGuard.ts`, `editorExtensions.ts` y sus dos ficheros de pruebas). Las 139 pruebas pasan.
**Contra qué:** criterios del tramo 1 (R15 y R17 de `docs/SPEC.md`), `CLAUDE.md`, `docs/ARCHITECTURE.md` sección 8 y `server/src/server/script_store.py` (cómo se derivan las piezas).

## 🚦 Resumen

```
🔴 HIGH: 1     🟠 MEDIUM: 2     🟡 LOW: 0     ·     Sospechas sin confirmar: 0
```

## 1️⃣ Hallazgos y cómo probarlos

Los números `#1`, `#2`, `#3` son los de los comentarios `REVIEW CLAUDE` del código.

### #1 · 🔴 HIGH · Un «## N» pegado se convierte en una pieza nueva

**Qué pasa:** el guardián deja pasar un párrafo con texto `## N …` si no lo reconoce como pieza. Se guarda sin escapar y, al recargar o en el servidor, es una pieza más (incluso con un número repetido).

```
Pegas texto plano:   ## 5 Algo     →   el guardián lo deja pasar
Guardas y recargas                 →   ¡aparece una pieza nueva «5 Algo»!  (debería seguir siendo texto)
```

- 📍 **Dónde:** `web/src/pieceGuard.ts:14`
- ⚠️ **Por qué importa:** crea o duplica piezas sin pasar por los botones, que es justo lo que la decisión 1 A prohíbe (C4 del plan).
- 🧪 **Cómo lo pruebas tú:** en Edición, en el cuerpo de una pieza
    1. Copia de otro sitio (un editor de texto plano) la línea `## 5 Algo`
    2. Pégala dentro de un párrafo
    3. Espera a que se guarde y recarga

    ➜ Si falla ves: el esquema muestra una pieza nueva «Algo». Si está bien ves: la línea sigue como texto del párrafo y el esquema no cambia
- 🤖 **Prueba automática:** se reprodujo con `pasteText` en una prueba temporal ya borrada; para repetirla hay que volver a escribirla con `pasteText` sobre el editor con una pieza abierta
- 🔧 **Estado:** abierto

### #2 · 🟠 MEDIUM · «+ Pieza» con título vacío da error

**Qué pasa:** `addPiece` con un título vacío lanza `RangeError: Empty text nodes are not allowed`, aunque la spec admite títulos vacíos.

- 📍 **Dónde:** `web/src/pieceOps.ts:55`
- ⚠️ **Por qué importa:** una pieza sin título (que la spec permite) no se podría crear ni deshacer desde la lógica.
- 🧪 **Cómo lo pruebas tú:** no se puede probar a mano todavía: `addPiece` solo se usa en pruebas hasta el tramo 3 (botón «+ Pieza»). Se verá en el punto de control del paso 3.
- 🤖 **Prueba automática:** llamar a `addPiece` con título `""` en una prueba de `pieceOps` y ver el `RangeError`
- 🔧 **Estado:** abierto

### #3 · 🟠 MEDIUM · El título admite salto de línea y se rompe al guardar

**Qué pasa:** el título acepta Mayús+Intro, y Retroceso o Supr lo unen con el cuerpo. Al guardar y recargar, el título cambia. Un « #» final del título se pierde.

```
Título «Uno» + Mayús+Intro + «zz»     →   guardas y recargas
Esperado:  título «Uno zz»
Real:      título «Uno» y un párrafo nuevo «zz»      (y «## 1 Unox» en otros casos)
```

- 📍 **Dónde:** `web/src/pieceHeading.ts:43`
- ⚠️ **Por qué importa:** el título que ves no es el que se guarda: cambia sin avisar tras recargar.
- 🧪 **Cómo lo pruebas tú:** en Edición, en una pieza
    1. Escribe «Uno» al final de un título
    2. Pulsa Mayús+Intro y escribe «zz»
    3. Espera a que se guarde y recarga

    ➜ Si falla ves: el título es «Uno» y «zz» es un párrafo aparte. Si está bien ves: el título entero sigue siendo «Uno zz» (o Mayús+Intro no hace nada)
- 🧪 **Segunda prueba (« #» final):** pon un título que acabe en « #», guarda y recarga ➜ si falla, el « #» desaparece
- 🤖 **Prueba automática:** se reprodujo con una prueba temporal ya borrada (título con salto de línea y Retroceso o Supr)
- 🔧 **Estado:** abierto

## 2️⃣ Confianza

- ✅ **Verificados** (se abrió el código y los llamadores, y se reprodujeron con pruebas temporales ya borradas): #1, #2 y #3.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:** los rechazos silenciosos (Retroceso al inicio de una pieza, seleccionar todo y borrar, cambiar el nivel del encabezado) están en las pruebas como decisión. La conversión de `&` en `&amp;` ocurre también con el TipTap estándar (ya existía).
- 🧱 **Pruebas existentes:** `autosave.test.ts` solo cambia la entrada del primer test (usa `addPiece`) y añade `focus("end")`; `editMode.test.ts` solo añade pruebas. No se debilitó ninguna aserción.
- 📏 **Reglas del repo:** sin CSS ni colores en la lógica; sin comentarios nuevos aparte de los `REVIEW CLAUDE`.

## 3️⃣ No revisado

- ⏱️ **Rendimiento del guardián:** recorre todo el documento dos veces por edición; no se midió con un guion grande.
- 🔢 **Duplicados de número en el fichero:** `deletePiece` y `movePiece` actúan sobre la primera coincidencia; no se puede llegar ahí desde la app en este tramo.
- 🌐 **Navegador real:** arrastre, portapapeles real e IME; solo se probó con jsdom.
- 🧩 **Funciones sin uso real todavía:** `addPiece`, `deletePiece`, `movePiece`, `movePieceBy` y `piecesLinkingTo` solo se usan en pruebas hasta los tramos siguientes.

## Resolución (2026-12-17, tras verificar la usuaria cada hallazgo)

| ID | Estado | Qué se hizo |
| --- | --- | --- |
| #1 | arreglado | `pieceGuard.ts`: cualquier bloque de texto que no sea una pieza y tenga una línea `## N` cuenta como «parecido a pieza» y la edición se rechaza con el mensaje de crear. Pruebas: pegar texto plano y escribir una letra delante y borrarla. |
| #2 | arreglado | `pieceOps.ts`: `addPiece` con título vacío crea el título sin contenido. Prueba: añadir, guardar y recargar. |
| #3 | arreglado | (a) Mayús+Intro en un título no hace nada y un título con salto de línea se rechaza; (b) Retroceso al inicio del cuerpo y Supr al final del título no los juntan; (c) un `#` final del título se escribe escapado y sobrevive a recargar. Pruebas para cada caso. |

Queda sin cubrir: seleccionar con el ratón desde el título hasta el cuerpo y borrar puede juntarlos (el revisor no lo vio; no se ha probado en navegador).
