# Revisión de código: H10 «Puerta de la IA con límites»

**Qué se revisó:** `git diff d68746e` de la copia aislada (servidor, interfaz, pruebas y documentos), sin `docs/PLAN-ACTUAL.md`.
**Contra qué:** criterios A3, A7 y A8, los tres eventos y la franja de abajo; decisiones de la usuaria; `CONSTITUTION.md`, `ADR-004` y los cambios de `SPEC.md`, `ARCHITECTURE.md`, `ADR-003`, `BRAND.md` y `DESARROLLO.md`.

> Las líneas son las del código sin los comentarios `REVIEW CLAUDE`; en la copia comentada quedan algo más abajo.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 2     ·     Sospechas sin confirmar: 0
```

Los criterios se cumplen, con dos huecos: un tipo de término sensible que se escapa (#1) y motivos que el servidor da y la pantalla no enseña (#2). Hoy no sale nada a la IA, porque ninguna ruta llama a la puerta: #1, #3 y #4 importan antes de H11 y H12.

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · Un término que empieza o acaba en signo se escapa

**Qué pasa:** el filtro exige que no haya letra pegada al término, también cuando el término empieza o acaba en un signo.

```
término «@acme.com» + texto «ana@acme.com»  → no lo detecta → se envía
término «orion.prod» + texto «orion-prod»   → no lo detecta (al revés, sí)
```

- 📍 **Dónde:** `server/src/server/ai/privacy_filter.py:82-84` (y los separadores, `:22-23`)
- ⚠️ **Por qué importa:** poner el dominio de la empresa con la arroba es una forma natural de proteger correos, y el dato sale sin aviso (A3, principio P4). No choca con la decisión de «palabra entera»: antes de la arroba no se parte ninguna palabra del término. También pasa con `.acme.com` en `intranet.acme.com`.
- 🧪 **Cómo lo pruebas tú:** no se puede desde la pantalla, porque aún no hay análisis. Desde `server/`, en Python:
    1. `from server.ai.privacy_filter import *`
    2. `find_sensitive_terms(["@acme.com"], [Source("cv", "ana@acme.com")])`

    ➜ Si falla ves: `[]`. Si está bien ves: un hallazgo en `cv`.
- 🤖 **Prueba automática:** reproducido con la puerta completa y un cliente falso, que recibió «Contacto: ana@acme.com». Para dejarla fija, añadir `("@acme.com", "ana@acme.com")` y `("orion.prod", "orion-prod")` a `test_terms_with_spaces_or_signs_are_found`.
- 🛠️ **Arreglo propuesto:** exigir el límite de palabra solo en el extremo que sea letra o número, y partir el término por los mismos separadores que se aceptan en el texto.
- 🔧 **Estado:** arreglado (2026-12-27): el límite de palabra solo se exige donde el término tiene letra o número, y el término se parte por los mismos signos que el texto. Con pruebas

### #2 · 🟠 MEDIUM · La pantalla pierde el motivo que da el servidor

**Qué pasa:** el servidor dice qué fichero y qué línea fallan, pero la interfaz lo descarta y pide reintentar algo que no se arregla reintentando.

```
coma de más en config.json → servidor: «config.json is not valid JSON… (line 5, column 23)»
                           → pantalla: «IA sin datos», «Pulsa para reintentar» (siempre igual)
config.json apaga la IA con la página abierta y la IA apagada con el botón → clic
                           → pantalla: «No se ha podido encender la IA. Inténtalo otra vez.»
```

- 📍 **Dónde:** `web/src/ai/useAi.ts:12-13` y `:38-41`; `web/src/ai/AiStrip.vue:42`; el error HTTP solo guarda el número (`web/src/api/http.ts:5-9`, anterior a esta historia)
- ⚠️ **Por qué importa:** no sale nada, así que es seguro, pero no se sabe qué arreglar. `DESARROLLO.md` invita a editar `config.json` con la app abierta, y `SPEC.md:385` pide que, apagada ahí, el botón diga por qué. Una línea dañada en `eventos.jsonl` da el mismo «IA sin datos», y desaparecen el interruptor y el gasto.
- 🧪 **Cómo lo pruebas tú:**
    1. Con la app abierta, apaga la IA en la franja.
    2. En `config.json`, pon `"ai_enabled": false` y guarda. No recargues.
    3. Pulsa «IA OFF».

    ➜ Si falla ves: «Inténtalo otra vez». Si está bien ves: que está apagada en `config.json`. Después, vuelve a poner `true`.
- 🤖 **Prueba automática:** reproducidos en navegador, con servidor y datos de prueba, el caso del botón y el de la coma. El de la línea dañada, solo contra el servidor (500 `event_log`). En `ai.test.ts` falta que `PUT /api/ia` devuelva 409 y el estado pase a `allowed_by_config: false`.
- 🛠️ **Arreglo propuesto:** guardar `code` y `detail` en el error HTTP y mostrar el motivo en la franja o en el aviso; si falla el encendido, mirar `allowed_by_config` del estado recién leído.
- 🔧 **Estado:** arreglado (2026-12-27): la app dice qué fichero falla y dónde, y si la IA está apagada en `config.json`. Con pruebas

### #3 · 🟡 LOW · Si la app se cierra durante una llamada, ese gasto no se cuenta

**Qué pasa:** el coste se apunta al volver la respuesta; si el proceso muere antes, no queda rastro.

- 📍 **Dónde:** `server/src/server/ai/gateway.py:204-224`
- ⚠️ **Por qué importa:** Anthropic puede haber cobrado y el mes suma de menos. Es poco dinero: como mucho unos 0,014 € por llamada con el modelo de prueba y unos 0,28 € con Sonnet 5.6. El límite de la consola de Anthropic lo cubre.
- 🧪 **Cómo lo pruebas tú:** no se puede a mano sin gastar, y hoy no hay llamadas.
- 🤖 **Prueba automática:** reproducido con un cliente falso que tarda 60 s, cerrando el proceso a mitad: `eventos.jsonl` queda vacío.
- 🛠️ **Arreglo propuesto:** apuntar el coste máximo como reserva antes de llamar y ajustarlo al terminar; una reserva sin cierre cuenta como gastada. También vale aceptar el riesgo por escrito.
- 🔧 **Estado:** arreglado (2026-12-27, decisión de Vanesa): se reserva el coste máximo antes de llamar; el coste real lo sustituye al terminar. Con pruebas

### #4 · 🟡 LOW · Las instrucciones se envían sin pasar por el filtro

**Qué pasa:** el filtro revisa `sources`, pero `instructions` también se envía y nadie lo mira.

- 📍 **Dónde:** `server/src/server/ai/gateway.py:181`; se envía en `server/src/server/ai/llm_client.py:110` y `:124`
- ⚠️ **Por qué importa:** si el simulacro mete ahí preguntas anteriores o títulos de piezas, saldrían sin revisar. `SourceName` solo admite guion, contexto, CV y oferta, lo que empuja a ponerlos ahí. ADR-004 pide que la garantía sea un mecanismo. Hoy es un riesgo futuro.
- 🧪 **Cómo lo pruebas tú:** no se puede a mano: ninguna ruta usa la puerta.
- 🤖 **Prueba automática:** reproducido con un cliente falso: con «Orion» en la lista, `AiRequest(ANALYSIS, "No repitas: que es Orion", …)` se envía.
- 🛠️ **Arreglo propuesto:** revisar también `instructions`, con un lugar propio en el aviso, antes de construir H11.
- 🔧 **Estado:** arreglado (2026-12-27): las instrucciones pasan por el filtro, con su propio lugar en el aviso. Con prueba

## 2️⃣ Confianza

- ✅ **Verificados:** #1, #2, #3 y #4, todos reproducidos sin llamar a la IA real.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:**
    - **Precios:** Haiku 5.5 (0,10 / 0,50 $, y 0,50 / 2,50 $ por encima de 100 000 tokens) y Sonnet 5.6 (2 / 10 $) coinciden con la referencia de la API consultada, copia del 2026-12-10.
    - **Carreras:** una sola llamada a la vez; el interruptor y el gasto se vuelven a leer después de contar tokens y antes del reintento.
    - **Privacidad de los registros:** los eventos y los errores no llevan textos, términos ni la clave. La respuesta 409 sí lleva los términos, como pide A7.
    - **Franja a 480 px:** con el texto más largo no desborda entre 480 y 1200 px, y el interruptor responde a Espacio e Intro sin perder el foco.
    - **Mover ficheros:** `script_store` y `context_store` no cambian de comportamiento; el candado de ficheros es el mismo.
    - **Texto con decenas de miles de `[` sin cerrar:** el filtro tarda (19 s con 80 000), pero no es un guion real.
    - **Bloqueo por gasto:** `ARCHITECTURE.md` deja de decir que se registra. Los criterios de la historia solo piden tres eventos, así que no es un fallo; conviene confirmar que se quitó a propósito.

**Comprobaciones:** servidor, 285 pruebas pasan y 1 se salta; interfaz, 390 pasan; `eslint` y `vue-tsc` sin errores.

## 3️⃣ No revisado

- La API real de Anthropic: no se llamó, porque cuesta dinero. No está comprobado que acepte la petición ni que el tiempo máximo se cumpla con una red lenta.
- La pantalla del bloqueo por término, gasto o IA apagada al pedir un análisis: llega con H11 y H12. Aquí solo se comprobó la respuesta del servidor.
- `server/uv.lock`, línea a línea, y lectores de pantalla.
- `docs/PLAN-ACTUAL.md` y las revisiones anteriores de H10: no se abrieron, por contexto limpio.
