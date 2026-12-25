# Revisión crítica: H6 Gestionar piezas

Fecha: 2026-12-18 · Historia: H6 (incidencia #7) · Diff: `historia/h6-gestionar-piezas` (5 commits) · Contestada por: quien construyó (aún sin agente juez) · Revisión de código: hecha en dos tandas, 8 hallazgos en total (3 en `h6-revision-codigo.md`, tramo 1; 5 en `h6-revision-codigo-tramos-2-3.md`, tramos 2 y 3), los 8 resueltos

> Estado del código a 2026-12-18, commit `20cccab`. Todo lo que se arregló figura como «Resuelto».

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité:**
  - `web/src/search.ts` y `web/src/save.ts` · patrón «lógica sin pantalla»: las reglas (buscar, guardar) viven en un módulo de TypeScript puro, sin Vue, y se prueban solas; la pantalla solo lo llama.
  - `ScriptOutline.vue` y `style.css` · patrón de estilo: el aspecto de la interfaz sale de las clases y variables que ya existen, no de colores nuevos.
- **Patrón nuevo (y por qué):**
  - `pieceGuard.ts` como extensión TipTap con `filterTransaction`/`appendTransaction` · una extensión es un «vigilante» del editor: mira cada cambio antes de aplicarlo y lo rechaza o lo completa. Hizo falta para que nadie pueda crear, juntar o romper piezas a mano; no existía en la app y es la forma de TipTap/ProseMirror de proteger la estructura.
  - `ConfirmDialog.vue` propio en vez de `window.confirm` · un cuadro de confirmación hecho con la propia interfaz, con su estilo y probable con pruebas (decisión 2 del plan).

### 2. ¿Cambió más de lo pedido?

- `web/src/pieceHeading.ts` · nuevo · título con el número como atributo
- `web/src/pieceOps.ts` · nuevo · añadir, borrar y mover una pieza entera; contar enlaces entrantes
- `web/src/pieceGuard.ts` · nuevo · rechaza crear, juntar o quitar piezas por teclado o pegando; fusión al vaciar un título
- `web/src/outlineDrag.ts` · nuevo · posición de soltado al arrastrar
- `web/src/ConfirmDialog.vue` · nuevo · cuadro de confirmación
- `web/src/App.vue`, `ScriptDocument.vue`, `ScriptOutline.vue`, `editorExtensions.ts`, `pieces.ts`, `search.ts`, `save.ts`, `script.ts`, `pieceMarks.ts`, `style.css` · modificados
- `server/src/server/app.py`, `script_store.py` · modificados · campo `backup` para forzar la copia fechada
- `scripts/hours.mjs`, `docs/HORAS.md` · nuevos · contador de horas reales
- **Fuera de lo pedido:** (a) «Introducción» en el esquema y la búsqueda para el texto que queda antes de la primera pieza, pedido por la usuaria (opción A+) al hacer que la primera pieza también se funda; (b) la fusión al vaciar un título, pedida por ella; (c) quitar el mensaje «Servidor conectado», pedido por ella; (d) el contador de horas, pedido por ella. Ninguno estaba en la incidencia #7. · **Duplicados o lógica mezclada:** ninguno que haya encontrado.

### 3. ¿Qué alternativas descartó y por qué?

- Número de pieza dentro del texto del título → descartado: el título no era editable entero; se pasó a un atributo del título.
- `window.confirm` del navegador → descartado: no encaja con el estilo de la app y no se puede probar bien (decisión 2).
- Arrastrar también el texto de las piezas dentro del cuerpo → descartado: solo títulos del esquema (decisión 3); menos riesgo de romper la estructura.
- Dejar un título vacío como «Sin título» → descartado por la usuaria: prefiere que la pieza se funda con la de arriba.
- Confirmar siempre al vaciar un título → descartado: solo se pregunta si otras piezas la enlazan (opción C elegida por la usuaria).
- Copia fechada forzada por el servidor sin que la pida el cliente → descartado: el cliente la pide en el mismo guardado que borra (menos estado en el servidor).

### 4. ¿Hay casos límite probados?

Salida real de la última ejecución completa (`npm run check`, 2026-12-18): 9 comprobaciones pasadas; 209 pruebas de interfaz y 102 del servidor (1 omitida).

- **Entrada vacía:** `a new piece with an empty title can be added`, `the only piece keeps its empty title…`, `a piece with an empty title is read back from the markdown without losing its number` ➜ pasan
- **Datos corruptos:** `a piece that already has an empty title in the file is kept…`, `pasting plain text that looks like a piece line is rejected…`, `a title ending in # keeps it after saving and reloading` ➜ pasan
- **Fallo de red o timeout:** `if the script cannot be saved first, nothing is deleted and the message says so`, `when the server does not answer, a clear message is shown…`, y `save.test.ts` (3 pruebas de `saveNow`) ➜ pasan; en el servidor, `test_script_save.py` (copia forzada y su ausencia) ➜ pasan
- **Permisos insuficientes:** No aplica: la app es local y de una sola persona, sin cuentas ni permisos.

### 5. ¿Es lo más simple?

- Si tuviera que dejarlo en la mitad de código, sobraría: el aviso y la restauración de título de `pieceGuard.ts` (cuadro de «Quitar título»), que es lo más complejo y salió de una petición expresa; el resto es la lógica mínima de las reglas R15. También `outlineDrag.ts` se podría inlinear en `ScriptOutline.vue`, pero separado es probable con pruebas.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles** (escritura de datos de la persona, borrado):
  - `server/src/server/script_store.py:165-220` · copia fechada forzada (`_back_up(..., force)`) antes de sobrescribir el guion
  - `server/src/server/app.py:24,57` · campo `backup` del `PUT` del guion
  - `web/src/save.ts:117` · `saveNow(backup)` espera al guardado en vuelo y reintenta la copia forzada si falla
  - `web/src/App.vue:265` · `deleteConfirmed`: guarda antes, no borra si no pudo guardar, pide copia fechada después
  - `web/src/App.vue:298` · `mergeConfirmed`: igual para la fusión confirmada
  - `web/src/pieceGuard.ts:191` · `filterTransaction`: rechaza cambios que crean o rompen piezas
- **Dónde se valida y limpia lo que viene de fuera:** `web/src/pieceGuard.ts:109` (`handleDrop` ignora el arrastre del esquema), `pieceGuard.ts:191` (pegar) y `web/src/pieceHeading.ts` (el número y el `#` final al leer y escribir el markdown). El servidor valida el cuerpo del `PUT` con su modelo (`app.py`).
- **Secretos del flujo:** esta historia no usa claves ni llamadas externas. Comprobado: `grep` de la rama sin `.env`, `config.json`, claves ni la lista de términos sensibles en el diff; no se abrió ningún `.env`.

### 7. ¿Dónde falla y qué suposiciones oculta?

- Mientras el cuadro de «Quitar título» está abierto, el autoguardado ya ha guardado el título vacío (`## N`). Si se cierra la pestaña en ese momento, la pieza queda con título vacío (el texto no se pierde) y el esquema la muestra como «Sin título».
- El arrastre usa el arrastre nativo del navegador: no funciona en pantallas táctiles (el teclado Alt+↑/↓ sí).
- No se ha medido el rendimiento con guiones de cientos de piezas (arrastrar y mover reescriben el documento entero y lo guardan entero).
- El atributo `inert` del cuadro necesita un navegador reciente. No se probó con lector de pantalla.
- Supone que los enlaces entre piezas van como `#N` (R14); un enlace con otro formato no se cuenta como entrante.
- La PR es grande (más de 3.000 líneas añadidas, sobre todo pruebas) frente a la referencia de 300-400. Decidido por la usuaria: una sola PR con cuatro tramos, un commit cada uno.
- Revisión de código: se hizo en dos tandas (tramo 1 y tramos 2-3), no sobre el diff completo en una sola pasada. El revisor de los tramos 2-3 no abrió el plan ni las revisiones anteriores (lista de ficheros abiertos revisada).

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: `web/src/pieceGuard.ts`, `web/src/pieceOps.ts`, `web/src/App.vue` (`deleteConfirmed` y `mergeConfirmed`) y `server/src/server/script_store.py` (`_back_up`).
2. Ejecuta `npm run check` (9 comprobaciones) y provoca a mano el caso del servidor caído (para el servidor y escribe) y el del título enlazado (vacía el título de una pieza que otra enlaza); los dos están explicados en `h6-revision-codigo-tramos-2-3.md`.
3. Si algo de esto no sabes explicarlo, se borra y se pide más simple.
