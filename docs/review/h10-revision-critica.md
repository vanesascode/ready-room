# Revisión crítica: H10 Puerta de la IA con límites

Fecha: 2026-12-27 · Historia: H10, Puerta de la IA con límites · Diff: copia de trabajo de `historia/h10-puerta-ia` contra `d68746e` · Contestada por: agente juez nuevo (Claude Opus 5.6) · Revisión de código: informe aparte, `docs/review/h10-revision-codigo.md`; no lo he abierto, así que no sé cuántos hallazgos tiene

**Resultado:** los criterios de H10 se cumplen en lo que ya existe. Hay 3 problemas, ninguno envía datos ni gasta de más por sí solo: el tiempo máximo no es un tope real, la app no dice por qué se queda «sin datos» y tres frases de `ARCHITECTURE.md` no coinciden con el código.

**Comprobaciones que he ejecutado:** servidor, `285 passed, 1 skipped` (la saltada necesita enlaces de ficheros, que este Windows no permite); ruff, `All checks passed!`; pyright, `0 errors`; interfaz, `390 passed`; lint y build, sin errores (el build avisa de un fichero de más de 500 kB). Además abrí la interfaz compilada en un navegador propio, con datos inventados, y usé una IA falsa local. No se ha llamado a Anthropic.

| Criterio | Resultado | Evidencia |
|---|---|---|
| A3: no se llama y se dice el motivo | Cumple en el servidor | `test_a_block_sends_nothing_to_the_ai` y `test_the_cost_limit_stops_the_call`: 0 peticiones de respuesta. Con 9,995 € gastados sí se usa antes el contador de tokens. El motivo sale como código (`ai_disabled`, `cost_limit`…); verlo en pantalla al pedir un análisis llega con H11 y H12 |
| A7: 409 con términos y piezas | Cumple, en una ruta solo de prueba | `test_the_response_says_which_terms_and_where`: 409, término «Orión», pieza 7 y CV. La ruta real llega con H12 |
| A8: aviso a 5 €, bloqueo a 10 € | Cumple | Pruebas con 4,99, 5, 9,99, 10 y 12 €; en el navegador, «5,50 € · cerca del límite» y «10,00 € · límite alcanzado» |
| Eventos sin textos ni términos | Cumple | `ai/gateway.py:189-194` y `:231-252`, `ai/switch.py:29`: solo tarea, modelo, coste, tokens, duración, resultado y número de términos |
| Franja de abajo, teclado y 480 px | Cumple | A 480 px no hay desbordamiento, ni con «1234,50 € · límite alcanzado». Espacio apaga e Intro enciende. Desde el texto se llega con Esc y Tab, porque Tab solo mete sangría |

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité:** no puedo saber qué fichero miró quien construyó. El código se parece a `interviews/script_store.py` (funciones pequeñas, errores con nombre propio y un candado por fichero) y, en la interfaz, a la separación entre lógica (`useAi.ts`) y dibujo (`AiStrip.vue`).
- **Patrón nuevo (y por qué):**
  - Una tabla que convierte cada error de la IA en respuesta HTTP (`ai/errors.py:20`), en vez del `with _store_errors()` de `app.py`. Motivo escrito: no hay. Efecto: H11 y H12 no tienen que repetirlo.
  - Un cliente de IA sustituible (`LLMClient`, `ai/llm_client.py:53`), que permite probar con una IA falsa.

### 2. ¿Cambió más de lo pedido?

- `server/src/server/ai/gateway.py` · nuevo · la puerta: ordena las comprobaciones, llama, reintenta y anota
- `server/src/server/ai/privacy_filter.py` · nuevo · busca los términos y dice en qué pieza o texto están
- `server/src/server/ai/cost_guard.py` · nuevo · precios, gasto del mes y techo
- `server/src/server/ai/switch.py` · nuevo · apagado y encendido, recordado en `eventos.jsonl`
- `server/src/server/ai/llm_client.py` · nuevo · único sitio que usa el SDK; modelo y límites de cada tarea
- `server/src/server/ai/errors.py` · nuevo · error a respuesta HTTP
- `server/src/server/events/event_log.py` · nuevo · añade y lee eventos
- `server/src/server/file_lock.py` · nuevo · el candado que antes estaba en `script_store.py`
- `server/src/server/interviews/` · movidos · `script_store.py` y `context_store.py`; el primero añade `split_pieces`, que devuelve también el texto de cada pieza
- `server/src/server/app.py`, `config.py`, `seed_example.py` · modificados · rutas `GET /api/gasto` y `PUT /api/ia`, clave de la IA, importaciones
- `server/.env.example`, `pyproject.toml`, `uv.lock` · modificados · variable sin valor y dependencia `anthropic`
- `web/src/ai/` · nuevo · datos, lógica y dibujo de la franja, con sus pruebas
- `web/src/App.vue`, `layout/AppBottomBar.vue`, `shared/style.css` · modificados · colocan la franja y su estilo
- `server/tests/` · nuevas y movidas · en las movidas solo cambian importaciones y una ruta
- `docs/` · modificados · ARCHITECTURE, SPEC, BRAND, DESARROLLO, BACKLOG, ROADMAP y ADR-003
- **Fuera de lo pedido:** ordenar `server` en carpetas no era de H10, pero lo pidió Vanesa. `PLAN-ACTUAL.md:76` sigue diciendo «Tres tramos, cada uno con su commit», y ahora es un solo commit. · **Duplicados o lógica mezclada:** ninguno

⚠️ Problema (documentos): tres frases de `docs/ARCHITECTURE.md` no dicen lo que hace el código.
- Línea 47: PrivacyFilter bloquea «si el texto es demasiado grande». Lo hace la puerta (`ai/gateway.py:151-152`).
- Línea 132: «Cada llamada se registra con un id propio». El evento no lleva id (`ai/gateway.py:239-246`).
- Línea 151: la lista de eventos de «Auditoría» no incluye `kill_switch`; sí está en la línea 156 y en `SPEC.md:250`.

🧪 Cómo verlo: compara esas líneas con el evento que guarda una llamada: `{"task", "model", "cost_eur", "outcome", "duration_ms", "input_tokens", "output_tokens", "at", "event"}`.

Resuelto: corregidas las tres frases, y también los dos detalles de abajo y la frase de `PLAN-ACTUAL.md:76` (2026-12-27).

Dos detalles más: `SPEC.md:275` (D3) aún nombra Sonnet 5.5, cuando el ADR-003 ya prevé Sonnet 5.6; y la fecha de cabecera de `BRAND.md` sigue en 2026-12-25 aunque su línea 112 cambió el 27. El resto de lo cambiado coincide con el código. Los precios coinciden con la página oficial, consultada hoy.

### 3. ¿Qué alternativas descartó y por qué?

Según `PLAN-ACTUAL.md`:

- Un botón «IA» desplegable en la barra → Vanesa eligió la franja de abajo, y lo confirmó tras probarla. El plan recomendaba lo contrario; la ventaja anotada de la franja es apagar con un clic.
- Buscar también dentro de otras palabras → Vanesa eligió la palabra entera: menos avisos falsos, a cambio de que `OrionAPI` pase.
- Enviar con un aviso si la lista está vacía → no se envía nada, para que no dependa de acordarse.
- Sonnet 5.5 → Sonnet 5.6, al mismo precio; mientras se prueba, Haiku 5.5 por ser el más barato.
- Modelo en `config.json` → en el código, para que quepa el comentario sobre las evaluaciones.
- Guardar el interruptor en `config.json` → en `eventos.jsonl`, porque el servidor nunca reescribe ese fichero.
- Pasar a otro modelo si la IA rechaza contestar → se muestra el motivo, para que el coste sea predecible.

### 4. ¿Hay casos límite probados?

Salida de `pytest -v tests/ai tests/events`: `141 passed`.

- **Entrada vacía:** `test_an_empty_list_of_terms_stops_the_sending` y `test_without_a_file_there_are_no_events` ➜ `PASSED`
- **Datos corruptos:** `test_a_damaged_line_is_reported_by_its_number` (9 casos), `test_a_block_sends_nothing_to_the_ai` con registro y `config.json` rotos, `test_a_damaged_answer_may_have_been_charged` ➜ `PASSED`, con 0 llamadas en los bloqueos
- **Fallo de red o timeout:** `test_a_cut_may_have_been_charged[ReadTimeout]` y `[ReadError]`, `test_a_call_cut_halfway_counts_as_the_highest_cost` ➜ `PASSED`; se anota el coste máximo y no se reintenta. No está probada una respuesta que llega a trozos (pregunta 7)
- **Permisos insuficientes:** clave rechazada, `test_an_error_is_not_repeated_here_and_hides_its_details[401-False]`; sin clave, `test_without_a_key_it_says_so`; registro que no se puede abrir, `test_a_file_that_cannot_be_opened_is_reported` ➜ `PASSED`

### 5. ¿Es lo más simple?

- Si tuviera que dejarlo en la mitad de código, sobraría:
  - La tarifa de Haiku para textos largos (`ai/cost_guard.py:26` y `:41-42`): la puerta rechaza desde 100 000 tokens, así que casi nunca puede usarse. Solo serviría si Anthropic contara más tokens al cobrar que al medir.
  - La memoria de gastos que no se pudieron guardar (`_unsaved_calls`): cubre un caso raro, porque antes de llamar ya se comprueba que se puede escribir. La mantendría: protege dinero y son pocas líneas.
- El filtro de privacidad es lo más difícil de leer (varias expresiones y cinco lecturas del texto). Tiene sentido por los formatos que cubre, pero no hay un comentario que explique para qué sirve cada lectura.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles:**
  - `server/src/server/ai/gateway.py:136-159` · orden de las comprobaciones; relee ajustes e interruptor justo antes de llamar
  - `server/src/server/ai/gateway.py:196-229` · llamada y coste
  - `server/src/server/ai/privacy_filter.py:71-84` y `:115-122` · cómo se busca un término y cuándo se para
  - `server/src/server/ai/cost_guard.py:22-26` y `:65-68` · precios y techo
  - `server/src/server/ai/switch.py:18-30` · apagar y encender
  - `server/src/server/ai/llm_client.py:104-137` · lo que sale a Anthropic
  - `server/src/server/events/event_log.py:50-77` · escritura en la carpeta de datos
- **Dónde se valida y limpia lo que viene de fuera:** interruptor, `app.py:41-42` (solo verdadero o falso); eventos, `events/event_log.py:33-47`; respuesta de la IA, `ai/gateway.py` dentro de `_call`, contra el esquema pedido; `config.json`, `app_config.py:15-27`
- **Secretos del flujo y cómo se comprobó que no salen en registros, errores ni interfaz:** solo `ANTHROPIC_API_KEY`, guardada como `SecretStr` (`config.py:25`). Una prueba devuelve un error que contiene la clave y el texto, y el mensaje final es solo `status_401`. `GET /api/gasto` no la incluye y `.env.example` la lleva vacía

### 7. ¿Dónde falla y qué suposiciones oculta?

⚠️ Problema: el tiempo máximo (90 s y 15 s «en total», `ARCHITECTURE.md:134`) no es un tope real. `ai/llm_client.py:127` lo pasa al SDK, que lo aplica a cada espera de red, no a la llamada entera. Si la respuesta llega a trozos, puede durar más, y mientras tanto otra petición recibe `ai_busy`. No sé si Anthropic llega a responder así en la práctica.
🧪 Cómo verlo: con un servidor falso local que manda un byte cada 2 s y una tarea con límite de 6 s, la llamada terminó bien a los 14,1 s (`"outcome": "ok", "duration_ms": 14035`). Debería haberse cortado a los 6 s.

Sin resolver: se acepta como límite conocido (Vanesa, 2026-12-27) y está escrito en `ARCHITECTURE.md`.

⚠️ Problema: si `eventos.jsonl` tiene una línea dañada, la IA queda bloqueada hasta arreglarla a mano, y la app no dice por qué. Bloquear es lo acordado; falta el motivo. El servidor sabe el fichero y la línea, pero `web/src/ai/useAi.ts:12` descarta el error y solo se lee «IA sin datos». `DESARROLLO.md` tampoco lo explica. Por el mismo código, con `config.json` roto se vería igual.
🧪 Cómo verlo: con datos de prueba, añade la línea `{"at": "2026-12` a `eventos.jsonl` y recarga. Sale «IA sin datos», sin gasto ni interruptor; reintentar no puede arreglarlo.

Resuelto: la app dice qué fichero falla y en qué línea, también con `config.json`, y `DESARROLLO.md` lo explica (2026-12-27).

Resuelto además (2026-12-27): las instrucciones pasan por el filtro; si `config.json` apaga la IA con la app abierta, el primer clic lo dice; los gastos sin guardar ya no dependen de la memoria (`_unsaved_calls` se ha quitado).

Límites y suposiciones que siguen abiertos:

- **Apagar no corta una llamada en curso.** Lo comprobé: la respuesta llega igual y se cobra; se bloquea la siguiente.
- **Términos que se escapan.** Por la decisión de palabra entera pasan `OrionAPI`, `Oriones`, `BancoAzul` (si el término es «Banco Azul») y `SAP` (si es «S.A.P.»). También pasan casos raros: un comentario HTML en medio de la palabra o una letra de otro alfabeto que parece igual.
- **Las instrucciones no pasan por el filtro.** Solo se miran guion, CV, oferta y contexto (`ai/gateway.py:177-181`). H11 y H12 no deben meter texto de Vanesa en `instructions`.
- **El gasto en pantalla solo se actualiza al abrir la app o tocar el interruptor.** H11 y H12 tendrán que llamar a `refreshAi` tras cada uso.
- **La interfaz pierde el detalle de un 409.** `putJson` (`web/src/api/http.ts`) convierte cualquier 409 en conflicto de guardado. H12 necesitará leer los términos y las piezas por otro camino.
- **Si `config.json` pasa a `ai_enabled: false` con la app abierta,** según el código el primer clic para encender dice «No se ha podido encender la IA»; el motivo sale al segundo clic. No lo he probado.
- **Una sola app abierta.** La regla de una llamada a la vez vale dentro de un proceso; dos servidores a la vez podrían pasarse un poco del techo.
- **Precios fijos y 1 $ = 1 €.** Si Anthropic sube precios o el dólar supera al euro, la app contaría de menos. El límite en la consola de Anthropic es la segunda barrera.
- **Tamaño.** Un guion de 173 KB con 50 términos tarda 1,6 s en revisarse; leer 100 000 eventos, 0,45 s. No es un problema hoy, pero el fichero se relee en cada comprobación y H4 le añadirá eventos.
- **La llamada real a Anthropic no está probada.** Todo se ha hecho con IA falsa; la documentación oficial confirma que Haiku 5.5 admite el esfuerzo `low`.

## Revisión de código

Es obligatoria aquí (privacidad, dinero y llamada externa). Está en `docs/review/h10-revision-codigo.md`; no la he leído.

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: `Event` (`events/event_log.py:33-47`), `AiStatus` (`ai/gateway.py`), la tabla de errores (`ai/errors.py:20-35`), las pruebas de `server/tests/ai/test_gateway.py` y las zonas sensibles de la pregunta 6.
2. Ejecuta las pruebas y un error provocado a propósito: el de la línea dañada, con datos de prueba y no con tu carpeta real.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple. Candidato: la tarifa de textos largos de `cost_guard.py`.

Ficheros abiertos: `C:/Users/vanesa/.claude/skills/review-and-qa/references/critical-review.md` y `assets/critical-review.template.md`; de la copia, completos: `docs/PLAN-ACTUAL.md`, `docs/CONSTITUTION.md`, `docs/adr/ADR-003-modelo-de-ia.md`, `docs/adr/ADR-004-p1-y-p4-por-mecanismo.md`, `server/src/server/{app,config,app_config,file_lock}.py`, `server/src/server/ai/{cost_guard,errors,gateway,llm_client,privacy_filter,switch}.py`, `server/src/server/events/event_log.py`, `server/tests/ai/test_gateway.py`, `server/tests/events/test_event_log.py`, `web/src/ai/{ai.test.ts,ai.ts,AiStrip.vue,useAi.ts}`, `web/src/layout/AppBottomBar.vue`, `web/src/api/http.ts`; en parte, por diff o búsqueda: `docs/{ARCHITECTURE,SPEC,BRAND,DESARROLLO,BACKLOG,ROADMAP}.md`, `docs/adr/ADR-005-stack-y-calidad.md`, `README_ES.md`, `server/.env.example`, `server/pyproject.toml`, `server/src/server/seed_example.py`, `server/src/server/interviews/{script_store,context_store}.py`, `server/tests/test_seed_example.py`, `server/tests/interviews/*.py`, `server/tests/ai/{test_llm_client,test_privacy_filter,test_switch,test_cost_guard}.py`, `web/src/App.vue`, `web/src/shared/style.css`, `web/src/editor/indent.ts` y otros de `web/src` que salieron al buscar «Tab» y «Escape». Web: páginas oficiales de precios y de esfuerzo de Anthropic. Ningún `.env`, ningún `docs/review/h10-*` previo.
