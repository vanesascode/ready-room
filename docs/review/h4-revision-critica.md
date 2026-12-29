# Revisión crítica: H4 Medir

Fecha: 2026-12-29 · Historia: H4 «Medir» (incidencia #1) · Diff: rama `historia/h4-medir`, cambios sin commit sobre `6167758` · Contestada por: agente juez nuevo (Claude Opus 5.6) · Revisión de código: informe aparte, `docs/review/h4-revision-codigo.md`

**Resultado:** los tres criterios se cumplen en la parte que toca a H4. Hay 4 problemas: 1 medio (un fallo de guardado con el servidor parado no se apunta nunca) y 3 bajos.

| Criterio (incidencia #1) | Resultado | Evidencia |
|---|---|---|
| 1. Tiempo de la pregunta a «Aquí está» de esa misma pregunta; media y máximo sobre las 10 | Cumple en el cálculo. Cronometrar es de H11 | `measure.py:33-37` empareja por entrevista, simulacro y pregunta; `test_measure.py:35` y `:64` |
| 2. Seis eventos, sin editar ni borrar | Cumple, con el límite del problema 1. La app ya apunta pieza abierta, error de guardado y copia; los otros tres se aceptan en la ruta, pero aún no hay pantalla que los mande | `client_events.py:16-42`, `script_store.py:217`, `test_client_events.py:30` (lo anterior queda igual al añadir) |
| 3. Media, máximo y cuántas pasan de 2 s | Cumple, con el detalle del problema 2 | `test_measure.py:35`: «Media: 1,20 s · Máximo: 2,40 s · Más de 2 s: 2» |

**Comprobaciones que he ejecutado:**

- **Servidor:** `ruff check` y `ruff format --check` limpios · `pyright` 0 errores · `pytest` 334 pasan y 1 saltada (Windows no deja crear enlaces de fichero; no es de H4).
- **Interfaz:** `vitest` 401 pasan · `eslint` y `prettier` limpios · `build` correcto, con un aviso de tamaño (634 kB).

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité** (deducido del código; no lo construí yo):
  - `server/src/server/events/event_log.py` · una sola función añade líneas al fichero. La ruta y las copias la reutilizan, no abren el fichero por su cuenta.
  - `server/src/server/app.py:85` (`PUT /api/ia`) · la ruta valida con un modelo y delega. `POST /api/eventos` hace lo mismo.
  - `web/src/api/save.ts` · el guardado avisa con funciones que recibe (`onState`, `onSaved`). `onFailed` es una más, así que no sabe nada de eventos.
- **Patrón nuevo (y por qué):** una lista cerrada de eventos, cada uno con sus campos exactos (`client_events.py:45`). Hace falta porque el mismo fichero decide el gasto de la IA y la pantalla no debe poder escribir cualquier cosa.
- ⚠️ Problema (bajo): la carpeta nueva `web/src/events/` no está en la lista de carpetas de `docs/ARCHITECTURE.md:227`. 🧪 Cómo verlo: abre esa línea; salen `api/`, `editor/`, … `shared/`, pero no `events/`.
  Resuelto: `events/` ya está en la lista (2026-12-29).

### 2. ¿Cambió más de lo pedido?

**Servidor**

- `server/src/server/events/client_events.py` · nuevo · qué eventos acepta de la pantalla y con qué campos.
- `server/src/server/events/measure.py` · nuevo · lee el registro, agrupa por simulacro y escribe el resumen.
- `server/src/server/app.py` · modificado · ruta `POST /api/eventos`.
- `server/src/server/events/event_log.py` · modificado · el nombre `backup_created`.
- `server/src/server/interviews/script_store.py` · modificado · apunta cada copia creada.

**Interfaz**

- `web/src/events/events.ts` · nuevo · manda un evento; si falla, la app sigue.
- `web/src/api/http.ts` · modificado · `postJson`.
- `web/src/api/save.ts` · modificado · avisa del primer fallo de una racha y de los conflictos.
- `web/src/api/useScript.ts` y `web/src/context/useContextTexts.ts` · modificados · convierten ese aviso en `save_failed`.
- `web/src/outline/useOutlineNavigation.ts` · modificado · separa `openPiece` (cuenta) de `goToPiece` (no cuenta).
- `web/src/App.vue` · modificado · el esquema y la búsqueda usan `openPiece`.

**Pruebas, comando y documentos**

- `server/tests/events/test_client_events.py`, `server/tests/events/test_measure.py`, `server/tests/interviews/test_backup_event.py`, `web/src/events/events.test.ts` · nuevos · pruebas.
- `package.json` · modificado · `npm run measure`.
- `docs/ARCHITECTURE.md`, `docs/BACKLOG.md`, `docs/DESARROLLO.md`, `docs/PLAN-ACTUAL.md`, `docs/ROADMAP.md` · modificados · contrato, uso y estado.

**Balance**

- **Fuera de lo pedido:** nada en el código. Aplazar H15 en el backlog y el roadmap estaba en el paso 0 del plan.
- **Duplicados o lógica mezclada:** ninguno grave. El patrón del nombre de entrevista está escrito dos veces (`client_events.py:5` y `script_store.py:33`); si cambia uno, hay que cambiar el otro.
- **Tamaño:** unas 600 líneas de código añadidas, de ellas 363 de pruebas, más los documentos. El plan preveía que la PR cupiera en 400.
- ⚠️ Problema (bajo): las horas del backlog no cuadran. `docs/BACKLOG.md:39` deja S1 en 13 h aunque H4 (2 h) pasó a S3. 🧪 Cómo verlo: 13 + 13 + 16 = 42, pero la línea 68 dice 40. Sin H4, S1 suma 11 h, y así sí salen 40.
  Resuelto: S1 queda en 11 h (2026-12-29).

### 3. ¿Qué alternativas descartó y por qué?

Las dos primeras constan en el plan. Las demás las deduzco del código.

- Que el servidor mida con decimales en la hora → suma el retraso de la red y cambia el formato que ya usa el gasto (decisión 1A, Vanesa).
- Hacer ya el atajo de notas → solo hace falta al empezar el piloto (decisión 2A, Vanesa).
- Apuntar dentro de `goToPiece` → también contaría mover y borrar piezas; por eso existe `openPiece`.
- Apuntar cada reintento de guardado → un solo fallo saldría muchas veces.
- Saltarse las líneas estropeadas al medir → daría una media falsa sin avisar; el comando para con un error.

### 4. ¿Hay casos límite probados?

Con carpetas temporales y datos inventados. «Sonda» es un script mío, fuera del repo.

- **Entrada vacía:**
  - `measure` sin fichero y con fichero vacío (sonda) ➜ «Aún no hay simulacros que medir.», código 0.
  - `POST /api/eventos` sin cuerpo (sonda) ➜ 422.
- **Datos corruptos:**
  - `measure` con la línea `{mal` (sonda) ➜ `Cannot measure: eventos.jsonl is not valid (line 1)`, código 1.
  - `test_anything_else_is_rejected_and_not_saved` ➜ 16 casos con 422 y sin crear el fichero; incluye los eventos de gasto e interruptor.
- **Fallo de red o timeout:**
  - `events.test.ts:109` ➜ la pieza se abre aunque no se pueda apuntar.
  - `events.test.ts:116` ➜ un guardado que falla se apunta una vez, no en cada reintento.
  - Servidor parado (sonda) ➜ el fallo no queda apuntado: ver el problema 1, en la pregunta 7.
- **Permisos insuficientes:** simulado poniendo una carpeta donde va el fichero; no he probado permisos reales de Windows.
  - `test_a_log_that_cannot_be_written_is_reported` ➜ 500.
  - `test_a_log_that_cannot_be_written_does_not_stop_the_save` ➜ el guion se guarda y la copia existe.
- **A la vez (sonda):**
  - 200 envíos desde 10 hilos ➜ 200 líneas válidas.
  - 3.000 lecturas desde otro proceso durante 4.000 escrituras ➜ 0 lecturas fallidas.

### 5. ¿Es lo más simple?

- Sí, en general: unas 245 líneas añadidas sin contar pruebas, y ninguna instalación nueva.
- Si tuviera que dejarlo en la mitad de código, sobraría:
  - volver a validar las preguntas al medir (`measure.py:29` y `:34`), que ya se validaron al guardar; solo protege de ediciones a mano;
  - el motivo del fallo (`error` o `conflict`), que la incidencia no pide.
- Yo no quitaría ninguna de las dos: cuestan pocas líneas y evitan cifras falsas o dudas al leer el registro.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles:**
  - `server/src/server/app.py:90-97` · ruta nueva que escribe en el fichero del que sale el gasto de la IA.
  - `server/src/server/events/client_events.py:10-48` · qué puede escribir la pantalla. Rechaza campos de más, como `cost_eur` o `at`.
  - `server/src/server/interviews/script_store.py:217-224` y `:283-287` · apunta la copia mientras se guarda el guion. Si no puede, lo deja en el registro del servidor y el guardado sigue.
  - `web/src/outline/useOutlineNavigation.ts:52-61` y `web/src/events/events.ts:14-20` · lo que sale de la pantalla: entrevista, número de pieza y tipo de evento. Ni texto ni búsqueda.
  - Autenticación, dinero y llamadas externas: H4 no añade ninguna.
- **Dónde se valida y limpia lo que viene de fuera:** `client_events.py`, antes de guardar, y otra vez en `event_log.py:71`. Un salto de línea dentro de una nota no parte la línea del fichero (sonda: 1 evento). Un envío como `text/plain` o sin tipo recibe 422 (sonda), así que otra web no puede colar eventos con un envío simple.
- **Secretos del flujo y cómo se comprobó que no salen en registros, errores ni interfaz:** el flujo no usa ninguno. Leyendo el código, los avisos solo llevan el nombre del evento (`events.ts:18`, `script_store.py:224`) y los errores de `measure` no muestran el contenido de la línea. Las notas sí guardan lo que se escriba, como dice el plan.

### 7. ¿Dónde falla y qué suposiciones oculta?

- ⚠️ Problema (medio): **un guardado que falla porque el servidor está parado no se apunta nunca**, ni cuando vuelve. `web/src/api/save.ts:92` avisa solo en el primer fallo y `web/src/events/events.ts:17` descarta el evento si no llega. Con el disco lleno pasaría lo mismo, porque el registro está en esa misma carpeta de datos (esto último no lo he probado). El plan avisa de que «puede que tampoco se pueda apuntar» (suposición 3), pero no de que se pierde también al recuperarse. Consecuencia: en el piloto, cero `save_failed` no significa cero fallos. 🧪 Cómo verlo: con datos de prueba, para el servidor, escribe algo, espera a la banda de error y vuelve a arrancarlo. El texto se guarda, pero `eventos.jsonl` no tiene `save_failed`. Mi sonda con `save.ts`: 3 intentos, 1 guardado, 1 aviso, 0 eventos que llegan.
  Resuelto: el aviso se reenvía cada 5 s hasta que llega, mientras la página siga abierta. Con prueba (2026-12-29).
- ⚠️ Problema (bajo): **el máximo puede contradecir a la cuenta.** Entre 2.001 y 2.004 ms se escribe «2,00 s» y a la vez cuenta como más de 2 s (`measure.py:42` y `:53`). El umbral del piloto es justo 2 s. 🧪 Cómo verlo: un simulacro con una pregunta de 2.004 ms y nueve de 500 ms ➜ «Media: 0,65 s · Máximo: 2,00 s · Más de 2 s: 1».
  Resuelto: las centésimas se redondean hacia arriba, así que 2.001 ms sale «2,01 s». Con prueba (2026-12-29).

**Límites abiertos, sin fallo hoy:**

- **Varios simulacros el mismo día no se distinguen.** El título solo lleva la fecha, sin entrevista ni identificador (`measure.py:50`), y las pruebas que hagas saldrán mezcladas con las buenas.
- **El número de pregunta no tiene máximo.** Con las preguntas 1 a 9 y la 11, el comando dice «10 preguntas» (sonda). H11 tiene que numerar de 1 a 10.
- **Un tiempo absurdo rompe el comando.** Con `elapsed_ms` de 400 cifras la ruta responde 204 y `measure` acaba en `OverflowError`. Solo pasa enviándolo a mano.
- **Un carácter Unicode inválido en una nota** da 500 en vez de 422; no se guarda nada.
- **No se comprueba que la entrevista exista:** un nombre inventado recibe 204 y se apunta.
- **La búsqueda suma aperturas.** Cada pausa al teclear puede apuntar otra vez la primera coincidencia. No afecta a la media ni al máximo, pero `section_opened` no sirve para contar visitas exactas.
- **El fichero crece sin límite.** Leer 100.000 eventos tarda 0,82 s, y la puerta de la IA lo lee entero en cada consulta del gasto. Para una semana de piloto no preocupa.

**Lo que H11 tiene que resolver:**

- El servidor se fía del tiempo que manda el navegador; no lo compara con las horas de los eventos.
- Si se retoma un simulacro, la pregunta se muestra dos veces. No está escrito desde cuál se cuenta el tiempo.
- `docs/SPEC.md` (Flujo 1, paso 5) pide avisar si «Aquí está» no se registra. `recordEvent` calla el error, así que no vale tal cual para ese botón.
- Si se pierde `question_shown`, el tiempo de esa pregunta no cuenta y el simulacro sale «a medias».

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: `client_events.py` (48 líneas, los datos y sus tipos), la fila `POST /api/eventos` de `docs/ARCHITECTURE.md`, `test_measure.py` y las zonas sensibles de la pregunta 6.
2. Ejecuta (o pide el registro real) las pruebas y un caso de error provocado a propósito: el del servidor parado, en la pregunta 7, es el que más enseña.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple.
