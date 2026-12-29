# Revisión de código: H10, primer tramo (registro, privacidad, gasto e interruptor)

**Qué se revisó:** `git diff` sin commit de `historia/h10-puerta-ia`: `event_log.py`, `privacy_filter.py`, `cost_guard.py`, `ai_switch.py`, `script_store.py` y sus pruebas.
**Contra qué:** criterios A3, A7 y A8, `docs/CONSTITUTION.md` (P4), `docs/ARCHITECTURE.md`, ADR-003, ADR-004 y las decisiones de producto de Vanesa.

> Las líneas son las del fichero **sin** los comentarios `REVIEW CLAUDE`, que las desplazan. Los comentarios llevan el mismo número.

## 🚦 Resumen

```
🔴 HIGH: 1     🟠 MEDIUM: 2     🟡 LOW: 3     ·     Sospechas sin confirmar: 0
```

Lo que más importa: el filtro deja pasar términos sensibles en tres situaciones, sin avisar. El control de gasto cumple A8 en este tramo.

## 1️⃣ Hallazgos y cómo probarlos

Los hallazgos 1, 2 y 3 se prueban desde `server/`, cambiando término y texto:

```
uv run python -X utf8 -c "from server.privacy_filter import *; print(find_sensitive_terms(['mi_sistema'], [Source('cv', r'mi\_sistema\_prod')]))"
```

➜ Si falla ves `[]` (se enviaría). Si está bien ves un `Finding`.

### #1 · 🔴 HIGH · Un término con guion bajo se escapa si lleva sufijo

**Qué pasa:** la app guarda `_` como `\_`, y el filtro pierde el límite de la palabra.

```
escribes mi_sistema_prod → se guarda mi\_sistema\_prod → término mi_sistema: no salta
```

- 📍 **Dónde:** `server/src/server/privacy_filter.py:15` y `:55-61`
- ⚠️ **Por qué importa:** es la forma normal de guardar de la app (`web/src/editor/markdownRoundTrip.test.ts:129`), y la decisión es que `orion_prod` sí salte. Un nombre interno sale a la IA (P4). También falla `**Ori**ón_prod` con el término `Orión`.
- 🧪 **Cómo lo pruebas tú:** el comando de arriba, tal cual.
- 🤖 **Prueba automática:** añadir `("mi_sistema", "mi\\_sistema\\_prod")` a `test_terms_with_spaces_or_signs_are_found`.
- 🔧 **Estado:** arreglado (2026-12-26): se compara también el texto sin escapes ni marcas que conserva `_`. Con pruebas

### #2 · 🟠 MEDIUM · Un término de varias palabras se escapa si lo parte un salto en una tabla o una cita

**Qué pasa:** `Banco<br>Azul` se lee `BancoAzul`; `> Banco` y `> Azul` en dos líneas se leen `Banco > Azul`.

- 📍 **Dónde:** `server/src/server/privacy_filter.py:55-57`
- ⚠️ **Por qué importa:** la app guarda así los saltos en las celdas (`web/src/editor/markdownRoundTrip.test.ts:35`), y el término `Banco Azul` se envía.
- 🧪 **Cómo lo pruebas tú:** el comando de arriba con término `Banco Azul` y texto `Banco<br>Azul`.
- 🤖 **Prueba automática:** añadir `("Banco Azul", "Banco<br>Azul")` y `("Banco Azul", "> Banco\n> Azul")` a la misma prueba.
- 🔧 **Estado:** arreglado (2026-12-26): `<br>` y las etiquetas de bloque cuentan como espacio, y se quitan los `>` de cita. Con pruebas

### #3 · 🟠 MEDIUM · `Orión™`, `Orión¹` y las letras decorativas se escapan

**Qué pasa:** al normalizar, `™` pasa a `TM` y `¹` a `1`, pegados a la palabra. Y una letra decorativa (`𝐎𝐫𝐢ó𝐧`, típica de textos copiados de redes) queda en mayúscula, porque se pasa a minúsculas antes de normalizar.

- 📍 **Dónde:** `server/src/server/privacy_filter.py:47-52`
- ⚠️ **Por qué importa:** una marca con `™` o con llamada a nota es la misma palabra entera, y se envía.
- 🧪 **Cómo lo pruebas tú:** el comando de arriba con término `Orión` y texto `Orión™`.
- 🤖 **Prueba automática:** añadir `"Orión™"`, `"Orión¹"` y `"𝐎𝐫𝐢ó𝐧"` a `test_the_term_is_found_whatever_its_case_accents_or_format`.
- 🔧 **Estado:** arreglado (2026-12-26): los signos elevados se separan de la palabra y las minúsculas se aplican tras normalizar. Con pruebas

### #4 · 🟡 LOW · Una línea a medias en `eventos.jsonl` bloquea la IA para siempre

**Qué pasa:** si una escritura se corta, el siguiente evento deja la media línea fija en medio del fichero y ya no se puede leer.

- 📍 **Dónde:** `server/src/server/event_log.py:57-64`
- ⚠️ **Por qué importa:** falla del lado seguro (no se llama a la IA), pero solo se arregla editando a mano un fichero que nunca se edita.
- 🧪 **Cómo lo pruebas tú:** no es práctico a mano: hace falta un disco lleno o un apagón.
- 🤖 **Prueba automática:** se reprodujo el resultado, no el corte: escribir `{"cost_eur": 0.1, "at": "2026` al final, llamar a `append_event` y después a `read_events`; da `EventLogUnreadable` siempre.
- 🔧 **Estado:** arreglado en parte (2026-12-26): si la escritura falla, el fichero vuelve a como estaba. Límite conocido: tras un apagón a mitad de línea hay que editarlo a mano

### #5 · 🟡 LOW · «Apagar IA» no apaga si el registro no se puede escribir

**Qué pasa:** el apagado solo existe como evento. Si no se puede escribir, da error y la IA sigue encendida.

- 📍 **Dónde:** `server/src/server/ai_switch.py:23`
- ⚠️ **Por qué importa:** es el freno de emergencia. Hay salida: `ai_enabled: false` en `config.json` y reiniciar.
- 🧪 **Cómo lo pruebas tú:** todavía no hay botón; llegará en otro tramo.
- 🤖 **Prueba automática:** se reprodujo con una prueba temporal ya borrada: `eventos.jsonl` de solo lectura, `set_ai_enabled(..., False, ...)` da `EventLogNotWritable` e `is_ai_enabled` sigue en `True`.
- 🔧 **Estado:** arreglado (2026-12-26): queda apagada en memoria hasta reiniciar o volver a encenderla, y el error se sigue devolviendo para poder avisar. Con prueba

### #6 · 🟡 LOW · El filtro sabe qué es un guion

**Qué pasa:** `privacy_filter.py` compara con `"guion"` y lo parte en piezas, pero forma parte de AIGateway, que «no sabe qué es un guion».

- 📍 **Dónde:** `server/src/server/privacy_filter.py:9` y `:69-79`, contra `docs/ARCHITECTURE.md:47`
- ⚠️ **Por qué importa:** código y arquitectura dicen cosas distintas. A7 necesita las piezas: o las entrega quien llama, o se cambia el documento.
- 🧪 **Cómo lo pruebas tú:** no se puede probar a mano: es organización del código.
- 🤖 **Prueba automática:** no disponible, por lo mismo.
- 🔧 **Estado:** arreglado (2026-12-26): se cambia `ARCHITECTURE.md`, sección 3; A7 necesita las piezas

## 2️⃣ Confianza

- ✅ **Verificados:** #1 a #5 ejecutando el código; #6 leyéndolo. En #4 se simuló la línea cortada, no el disco lleno.
- 🗑️ **Descartado:**
    - `split_pieces`: `derive_pieces` conserva su comportamiento.
    - Aviso, bloqueo, coste máximo, cambio de mes en UTC y redondeo: correctos.
    - Confirmación de términos: si aparece otro, vuelve a parar.
    - Escrituras simultáneas dentro del servidor: protegidas por el mismo candado.
    - Lentitud de la búsqueda de enlaces: solo con miles de `[` sin cerrar (20 000 seguidos, unos 3 s); no es un texto real.
- ❔ **Para decidir tú:** `banco-azul` y `banco_azul` no saltan con `Banco Azul`, y `Ori%C3%B3n` dentro de una dirección web no salta con `Orión`. Las decisiones escritas no lo cubren. **Decidido (Vanesa, 2026-12-26):** deben saltar los dos; hecho, con pruebas.

**A vigilar en el tramo de la puerta** (no son fallos de este):

- Leer el gasto, comprobar el techo, llamar y anotar tiene que ir bajo un mismo candado: si no, dos llamadas a la vez pasan las dos.
- Si la llamada se paga y después no se puede anotar, ese gasto no cuenta. Conviene comprobar antes que el registro se puede escribir.
- `append_event` acepta cualquier dato: que no entren textos ni términos depende de quien llame.
- ADR-003 habla de `claude-sonnet-5-5` y la tabla de precios de `claude-sonnet-5-6`: falta actualizar la ADR.

## 3️⃣ No revisado

- La puerta, los endpoints, la interfaz y el modelo en `config.json`: llegan en otros tramos.
- Los precios contra la página oficial: no se consultó. Los de Haiku coinciden con ADR-003.
- Comprobaciones: `pytest` 211 pasan y 1 se salta; `ruff` y `pyright` sin errores (antes de insertar los comentarios).
- `docs/PLAN-ACTUAL.md` y las revisiones críticas no se abrieron, a propósito.
