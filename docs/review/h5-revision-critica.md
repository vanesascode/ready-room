# Revisión crítica: H5 Editar y guardar

Fecha: 2026-12-15 · Historia: H5 Editar y guardar (incidencia #6) · Diff: rama `historia/h5-editar-guardar` (sin commit todavía)

> Estado: borrador con los checks en verde (`npm run check`: 9 de 9). Pendiente: la ejecución de la revisión manual.

## 1. ¿Sigue los patrones del repo y las normas de código limpio?

- Archivo parecido que imité: `server/src/server/script_store.py` (errores propios que `app.py` traduce a HTTP, igual que `read_script`) y `web/src/search.ts` / `web/src/__tests__/` (lógica en un módulo `.ts` sin Vue, componentes finos, pruebas por `data-testid`).
- Patrón nuevo que introduje (y por qué): `web/src/save.ts`, un autómata de estados (`idle`, `saving`, `saved`, `error`, `conflict`) con reloj inyectable por temporizadores. Sin él, la espera de 1 s, los reintentos y el conflicto acabarían dentro de `App.vue`. En el servidor, `save_script` con reloj inyectable (`now`) para probar las copias sin esperar.
- Comprobación: `npm run check` pasa sus 9 comprobaciones (ruff, pyright, pytest, eslint, prettier, vue-tsc y build, Vitest), y no hay CSS ni colores en la lógica ni en las pruebas.

## 2. ¿Cambió más de lo pedido?

| Archivo | Nuevo o modificado | Responsabilidad |
|---|---|---|
| `server/src/server/script_store.py` | modificado | Huella, guardado atómico con bloqueo, copias fechadas, errores nuevos |
| `server/src/server/app.py` | modificado | `PUT` del guion y `revision` en el `GET` |
| `server/tests/test_script_save.py`, `test_script_put.py` | nuevos | Pruebas del guardado (almacén y endpoint) |
| `server/tests/test_script_endpoint.py` | modificado | Dos pruebas antiguas actualizadas con tu OK (el `PUT` ya no da 405; el `GET` devuelve `revision`) |
| `web/src/save.ts` | nuevo | Guardado automático: espera, reintentos, conflicto |
| `web/src/script.ts` | modificado | `saveScript` y el campo `revision` |
| `web/src/ScriptDocument.vue` | modificado | Modo editable y aviso de cambio |
| `web/src/App.vue`, `style.css` | modificados | Botón Editar/Leer, indicador, bandas y aviso al cerrar |
| `web/src/__tests__/` (3 ficheros) | nuevos | Pruebas de modo, guardado y fallos |
| `docs/` | modificados | Plan, `ARCHITECTURE.md` y `SPEC.md` (huella en vez de número), estado de H3 y aplazamiento de H4 en `ROADMAP.md` y `BACKLOG.md`, fusión de las revisiones de H2 |

Fuera de lo pedido (y por qué): la fusión de las tres revisiones de código de H2, el cambio de estado de H3 y el aplazamiento de H4 van en este mismo cambio por tu decisión de que docs e historia vayan en un solo commit. Duplicados o lógica mezclada: ninguno.

**Tamaño del cambio.** El diff completo es de unas 1.400 líneas añadidas (con pruebas, plan y documentos), muy por encima de las 300-400 de referencia. Hay que decidir si se divide antes de publicar (propuesta: servidor, interfaz y documentos).

## 3. ¿Qué alternativas descartó y por qué?

- Número de revisión en un fichero aparte: descartado (decisión 1, B). La huella SHA-256 del texto no necesita fichero que sincronizar y además detecta ediciones a mano de `guion.md`.
- Botón «guardar el mío igualmente» tras un conflicto: descartado (decisión 2, A). Evita pisar a ciegas el guion guardado; solo se ofrece recargar.
- Guardar todas las copias: descartado (decisión 3). Serían miles de ficheros; se conservan las últimas 200.
- Hacer la copia fechada atómica: probado y descartado, porque rompía una prueba existente (disco lleno) que no quise modificar. Límite menor anotado en la sección 7.
- Guardar solo el fragmento editado: descartado (suposición 2). Se guarda siempre el documento entero, más simple y sin riesgo de desajuste.

## 4. ¿Hay casos límite probados?

| Caso | Prueba o comando | Salida real (resumen) |
|---|---|---|
| Entrada vacía | `test_script_endpoint.py` (guion vacío), `test_saving_creates_the_script_of_an_interview_that_has_none` | En verde: un guion vacío tiene la huella de `b""` y se puede crear el fichero al guardar |
| Datos corruptos | `test_text_that_cannot_be_encoded_is_rejected`, `test_text_that_cannot_be_stored_is_a_422` | En verde: un carácter Unicode suelto da 422 y no se escribe nada |
| Fallo de red o timeout | `autosave.test.ts` «a failed save keeps the text, says so and retries until it works»; `save.test.ts` «a failed save is retried with growing waits» | En verde: el texto sigue en pantalla, sale la banda y se reintenta con esperas de 1, 2, 4 y 5 s. `saveScript` corta a los 5 s (`script.ts`, `SAVE_TIMEOUT_MS`) |
| Permisos insuficientes | `test_any_other_write_failure_is_reported_and_leaves_the_script_whole`, `test_a_write_failure_is_reported_and_the_script_is_left_whole` | En verde: error 500 y el guion anterior queda entero |
| Disco lleno | `test_a_full_disk_leaves_the_previous_script_whole_and_a_copy` | En verde: error 507, guion anterior entero y sin ficheros temporales |
| Dos guardados a la vez | `test_simultaneous_saves_from_the_same_revision_let_only_one_through` (16 hilos) | En verde: gana exactamente uno, el resto recibe conflicto |
| Pestaña con revisión antigua o edición a mano | `test_an_old_revision_is_rejected_and_nothing_is_overwritten`, `test_a_change_made_by_hand_in_the_file_is_rejected` | En verde: 409 sin pisar nada |
| Lectura y guardado a la vez | `test_reading_while_saving_never_fails` | En verde: ninguna lectura falla durante 149 guardados |
| Reloj que retrocede, borrado de copias viejas que falla, 200 copias | tres pruebas en `test_script_save.py` | En verde |
| Texto tecleado mientras se guarda | `save.test.ts` «what is typed while a save is in flight is saved afterwards» | En verde: se guarda después y no se pierde |
| Entrar en Edición sin teclear | `editMode.test.ts` «changing mode without typing sends nothing to the server» | En verde: cero peticiones `PUT` (C5) |
| Cerrar con texto sin guardar | `autosave.test.ts` «the browser warns before closing only while there is unsaved text» | En verde (C6) |

Totales tras los arreglos: servidor 98 pruebas en verde y 1 saltada; interfaz 92 en verde (7 ficheros); `npm run check` 9 de 9.

## 5. ¿Es lo más simple?

Si tuviera que dejarlo en la mitad de código, sobraría: la poda de copias a 200 (`_back_up`) y los reintentos con espera creciente podrían ser fijos, pero ambos responden a decisiones tuyas (3 y suposición 1). Lo demás es lo mínimo que cumple los criterios C1 a C6.

## 6. ¿Cumple las reglas de seguridad y errores?

| Zona sensible | Archivo:línea | Qué hace |
|---|---|---|
| Escritura de datos | `server/src/server/script_store.py:178` (`_write_atomically`) y `:194` (`save_script`) | Escribe en un temporal de la misma carpeta, `fsync` y `os.replace`; nunca deja el guion a medias |
| Ruta de fichero | `script_store.py:96` (`_locate`) | Valida el identificador con una expresión regular y comprueba que la ruta resuelta queda dentro de la carpeta de datos |
| Concurrencia | `script_store.py:139` (`_lock_for`) | Un bloqueo por guion para lectura y guardado |
| Llamada al servidor desde la interfaz | `web/src/script.ts` (`saveScript`) | Corta a los 5 s y no traga errores: 409 es `SaveConflict` y cualquier otro fallo se propaga |
| Datos personales o privados | `script_store.py` | El guion y las copias viven en `DATA_DIR`, fuera del repo; no hay datos reales en pruebas (carpetas temporales) |

- Dónde se valida y limpia lo que viene de fuera: `app.py:21` (`SaveScriptRequest`, campos obligatorios de texto) y `script_store.py:194` (`save_script`: normaliza saltos de línea y rechaza texto no codificable).
- Secretos que usa el flujo: ninguno (no hay claves ni llamadas externas en H5). El flujo no escribe el contenido del guion en registros ni en mensajes de error: los errores dicen «Script could not be written» y similares.

## 7. ¿Dónde falla y qué suposiciones oculta?

- **Dos servidores sobre la misma carpeta de datos:** el bloqueo es de un proceso. El segundo pisaría al primero sin dar 409. Aceptado: una usuaria, un servidor (segunda opinión, hallazgo 2).
- **Copia fechada no atómica:** un corte de luz justo al copiar podría dejar una copia truncada, sin afectar al guion (segunda opinión, hallazgo 4).
- **Solo las últimas 200 copias:** un error detectado tras mucha edición intensiva puede no tener ya una copia que lo anteceda.
- **Primer guardado normaliza el Markdown:** el editor puede reescribir el texto (por ejemplo `*` como `\*`); se ve en el primer guardado de un guion escrito a mano.
- **Sin registro de `save_failed` y `backup_created`:** H4 está aplazada; se añaden cuando se retome.
- **En modo Edición los enlaces no saltan** (hasta H8) y **el esquema sigue las piezas que devuelve el `PUT`** tras guardar.
- **Límite de 5 s del guardado:** `AbortSignal.timeout` no lo controlan los relojes simulados; solo se comprueba a mano. Si se aborta tras escribir el servidor, el reintento es seguro porque el servidor responde bien a un texto idéntico.
- **Texto pendiente al desmontar:** no se vuelca; lo cubre el aviso del navegador al cerrar.
- **Aviso del navegador al pulsar «Recargar» con texto sin guardar:** también aparece; es el comportamiento esperado.
- **Reloj del equipo:** los nombres de las copias usan la hora local, sin zona. En el cambio de hora de otoño, una copia hecha una hora después con la misma hora en el reloj tendría el mismo nombre y sobrescribiría a la anterior (no se comprobó con una prueba).

---

Segunda opinión (obligatoria: escribe datos en disco): dos pasadas con agentes nuevos y contexto limpio, una por el servidor (6 hallazgos: 1 y 3 a 6 arreglados, el 2 queda como límite conocido) y otra por la interfaz (4 hallazgos, todos arreglados; el 3 y el 4 en parte). El resultado está en [`h5-revision-codigo.md`](h5-revision-codigo.md).

## Regla de 3 minutos antes de fusionar (para la persona)

1. Leer solo: esquema de datos y tipos, contratos de la API, pruebas y el mapa de la sección 6.
2. Ejecutar (o pedir el registro real) de las pruebas y de un caso de error provocado a propósito.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple.
