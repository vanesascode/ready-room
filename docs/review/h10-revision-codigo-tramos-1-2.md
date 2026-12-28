# Revisión de código: H10, puerta de la IA con límites (servidor)

**Qué se revisó:** `git diff HEAD -M` de la rama `historia/h10-puerta-ia` (eventos, privacidad, gasto, interruptor, puerta, cliente de Anthropic, errores HTTP y traslado de módulos).
**Contra qué:** criterios A3, A7 y A8 de `SPEC.md`, `ARCHITECTURE.md`, `CONSTITUTION.md`, ADR-003, ADR-004 y las decisiones de producto dadas en el encargo.

Las líneas son las del código **sin** los comentarios `REVIEW CLAUDE`; en esta copia aparecen algo más abajo.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 3     🟡 LOW: 4     ·     Sospechas sin confirmar: 0
```

## 1️⃣ Hallazgos y cómo probarlos

Ninguna prueba gasta dinero: todas usan un cliente falso o un servidor local. Aún no hay botón ni ruta que use la puerta, así que no se pueden probar a mano desde la app. Se reprodujeron con pruebas temporales ya borradas; en cada una se dice cómo repetirla.

### #1 · 🟠 MEDIUM · Con el techo ya alcanzado, el texto sale igual hacia Anthropic

**Qué pasa:** el gasto se comprueba después de contar los tokens, y contar envía el texto completo.

```
gasto = 10 € → se envían los textos al contador → se bloquea
debería:  gasto = 10 € → se bloquea
```

- 📍 **Dónde:** `server/src/server/ai/gateway.py:99-105`
- ⚠️ **Por qué importa:** A3 pide no llamar a la IA con el techo alcanzado. Sin red, además, el motivo que se ve es «falló la IA» y no «techo de gasto».
- 🧪 **Cómo lo pruebas tú:** no se puede a mano todavía.
- 🤖 **Prueba automática:** en `test_the_cost_limit_stops_the_call`, con un gasto de 10, añadir `assert client.counts == 0`. Hoy vale 1. (Con 9,995 sí hace falta contar.)
- 🔧 **Estado:** arreglado (2026-12-26): el gasto se mira antes de contar y otra vez después, con el coste máximo. Con prueba

### #2 · 🟠 MEDIUM · 90 s y 15 s no son el tiempo máximo real

**Qué pasa:** el límite se aplica a cada fase de red, no al total, y no incluye el conteo, la espera ni el reintento.

```
análisis: contar 15 + llamar 90 + esperar 2 + contar 15 + llamar 90 ≈ 211 s
otra petición a la vez: espera todo eso en el candado, sin límite
```

- 📍 **Dónde:** `server/src/server/ai/llm_client.py:112` y `server/src/server/ai/gateway.py:79-86`
- ⚠️ **Por qué importa:** la spec dice que un análisis de más de 90 s se cancela y avisa.
- 🧪 **Cómo lo pruebas tú:** no se puede a mano todavía.
- 🤖 **Prueba automática:** servidor HTTP local que manda un byte cada 0,6 s. Con límite de 1 s, la llamada duró 3,6 s y terminó bien. Los 211 s son una suma de los límites, no una medida; no se comprobó si el servicio real llega a enviar la respuesta a trozos.
- 🔧 **Estado:** arreglado en parte (2026-12-26): 90 s y 15 s son el total, con conteo, espera y reintento (Vanesa), y una segunda petición recibe «ocupada» en vez de esperar. Límite conocido: si el servicio enviara la respuesta a trozos, una llamada podría pasarse

### #3 · 🟠 MEDIUM · Un término escrito como `banco_azul` no detecta «Banco Azul»

**Qué pasa:** la equivalencia entre espacio, guion y guion bajo funciona en un solo sentido.

```
lista: "Banco Azul"  texto: banco-azul  → bloquea
lista: "banco_azul"  texto: Banco Azul  → se envía sin avisar
lista: "banco_azul"  texto: banco-azul  → se envía sin avisar
```

- 📍 **Dónde:** `server/src/server/ai/privacy_filter.py:82`
- ⚠️ **Por qué importa:** los sistemas internos suelen apuntarse con su nombre técnico, y es un dato confidencial que sale sin aviso (P4). La decisión escrita solo nombra el primer sentido: conviene confirmarlo con Vanesa.
- 🧪 **Cómo lo pruebas tú:** no se puede a mano todavía.
- 🤖 **Prueba automática:** añadir `("banco_azul", "Banco Azul")` a `test_terms_with_spaces_or_signs_are_found`. Hoy falla.
- 🔧 **Estado:** arreglado (2026-12-26): vale en los dos sentidos (Vanesa). Con pruebas

### #4 · 🟡 LOW · Apagar la IA mientras se cuentan los tokens no detiene la llamada

**Qué pasa:** el interruptor se mira al empezar el intento y no se vuelve a mirar antes de la llamada de pago.

- 📍 **Dónde:** `server/src/server/ai/gateway.py:94-107`
- ⚠️ **Por qué importa:** el botón es la parada de emergencia. La ventana es corta: lo que tarde el conteo, 15 s por fase de red.
- 🧪 **Cómo lo pruebas tú:** no se puede a mano todavía.
- 🤖 **Prueba automática:** cliente falso cuyo `count_tokens` llama a `switch.set_enabled(config, False, NOW)`; después `calls` vale 1 y debería valer 0.
- 🔧 **Estado:** arreglado (2026-12-26): se relee `config.json` y el interruptor después de contar. Con prueba

### #5 · 🟡 LOW · Una respuesta 200 rota se escapa sin anotar el coste

**Qué pasa:** si el cuerpo no es JSON válido, el SDK lanza `JSONDecodeError`; si es HTML, falla con `AttributeError`. La puerta solo recoge `LLMFailed`.

- 📍 **Dónde:** `server/src/server/ai/llm_client.py:91-121` (y `gateway.py:135`)
- ⚠️ **Por qué importa:** sale un 500 sin código, no hay reintento y una llamada quizá cobrada no cuenta en el gasto. Es poco frecuente (proxy o respuesta dañada).
- 🧪 **Cómo lo pruebas tú:** no se puede a mano.
- 🤖 **Prueba automática:** `httpx2.MockTransport` que responde bien al conteo y `{"a` con tipo JSON a la llamada: sale `JSONDecodeError` y no queda ningún evento.
- 🔧 **Estado:** arreglado (2026-12-26): cuenta como llamada cortada, con el coste máximo y sin reintento. Con pruebas

### #6 · 🟡 LOW · Si el bloqueo no se puede anotar, se pierde el motivo

**Qué pasa:** con `eventos.jsonl` de solo lectura o bloqueado sale un 500 `event_log` en vez del 409 con los términos.

- 📍 **Dónde:** `server/src/server/ai/gateway.py:115-123`
- ⚠️ **Por qué importa:** no se envía nada, pero Vanesa no sabe qué término corregir (A7).
- 🧪 **Cómo lo pruebas tú:** no se puede a mano todavía.
- 🤖 **Prueba automática:** crear `eventos.jsonl` vacío, quitarle la escritura y pedir un texto con un término: sale `EventLogNotWritable`.
- 🔧 **Estado:** arreglado (2026-12-26): se devuelven los términos aunque falle la anotación, que queda en el registro del servidor. Con prueba

### #7 · 🟡 LOW · El coste que no se pudo guardar no tiene mes y se olvida al reiniciar

**Qué pasa:** se acumula en un número en memoria, sin fecha.

- 📍 **Dónde:** `server/src/server/ai/gateway.py:74`, `104` y `178`
- ⚠️ **Por qué importa:** si el servidor sigue abierto al cambiar de mes, cuenta en el mes nuevo; si se reinicia, el gasto real queda por encima del mostrado. Tampoco lo verá `GET /api/gasto` si solo lee los eventos.
- 🧪 **Cómo lo pruebas tú:** no se puede a mano.
- 🤖 **Prueba automática:** hacer fallar `append_event` en una llamada, adelantar `now` a enero y repetir con un techo de 0,012: se bloquea aunque enero esté a cero.
- 🔧 **Estado:** arreglado en parte (2026-12-26): el coste lleva su fecha y sale en el gasto del mes. El límite de olvidarse al reiniciar se resolvió el 2026-12-27: el coste máximo se reserva en `eventos.jsonl` antes de llamar

## 2️⃣ Confianza

- ✅ **Verificados:** #1 a #7, reproducidos. En #2, la suma de 211 s es un cálculo; en #7, la pérdida al reiniciar se ve en el código.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:**
  - Traslado a carpetas: solo cambian imports, el candado sale a `file_lock.py` y `derive_pieces` usa `split_pieces` con las mismas reglas.
  - Precios de Haiku 5.5 y Sonnet 5.6, umbral de 100.000 tokens y esfuerzo `low`: coinciden con la documentación oficial (2026-12-26).
  - Clave con caracteres no válidos: el error solo dice `connection`, no la muestra.
  - Dos peticiones a la vez: el candado y la relectura del gasto evitan pasar juntas el techo.
  - `spend_state` y `DisabledInConfig`: los usarán el endpoint de gasto y el del interruptor, ya anunciados.
  - `Ori%F3n` (codificación antigua), un comentario HTML dentro de una palabra o un enlace con paréntesis en la dirección no se detectan; son casos muy raros.
- **Comprobaciones:** antes de comentar, 270 pruebas pasan y 1 se salta; ruff y pyright, sin avisos.

## 3️⃣ No revisado

- `GET /api/gasto`, el endpoint del interruptor y la interfaz: aún no existen. El aviso de 5 € (A8) solo tiene la función de cálculo. El endpoint del interruptor debe usar el mismo objeto `AiSwitch` que la puerta; hoy `create_app` lo crea dentro de ella.
- Llamadas reales a Anthropic: no se hicieron, por coste.
- `server/uv.lock`: no se revisó línea a línea.
