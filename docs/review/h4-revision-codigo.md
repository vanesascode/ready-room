# Revisión de código: H4 «Medir»

**Qué se revisó:** cambios sin commit de la rama `historia/h4-medir` respecto a `HEAD`, con los ficheros nuevos y sin `docs/PLAN-ACTUAL.md`. H10 no se revisó.
**Contra qué:** los tres criterios de H4, `CLAUDE.md`, `CONSTITUTION.md` y las partes de `SPEC.md`, `ARCHITECTURE.md` y `BACKLOG.md` que hablan de eventos y simulacros.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 1     🟡 LOW: 4     ·     Sospechas sin confirmar: 0
```

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · El error de guardado se pierde justo cuando más ocurre

**Qué pasa:** si el servidor está parado, falla el guardado y también el envío de `save_failed`, que no se reintenta.

```
servidor parado → falla el guardado → falla el evento → vuelve el servidor
hoy:       se guarda el texto, pero no queda rastro del fallo
debería:   se guarda el texto y también el evento del fallo
```

- 📍 **Dónde:** `web/src/events/events.ts`, función `recordEvent` (la llama `web/src/api/save.ts:92-94`)
- ⚠️ **Por qué importa:** el criterio 2 pide registrar los errores de guardado. En el piloto, «0 errores» podría significar que no se pudieron apuntar. Con el disco lleno pasa lo mismo si el fichero de eventos tampoco se puede escribir. El texto no se pierde: el guardado sí se reintenta.
- 🧪 **Cómo lo pruebas tú** (con una carpeta de datos de prueba):
    1. Abre un guion y para solo el servidor de Python.
    2. Escribe algo y espera a la banda de error.
    3. Arranca otra vez el servidor y espera a que ponga «Guardado».
    4. Mira `eventos.jsonl`.

    ➜ Si falla ves: ningún `save_failed`. Si está bien ves: una línea `save_failed`.
- 🤖 **Prueba automática:** se reprodujo con un script temporal: `fetch` falla en el primer guardado y luego funciona. Solo llegó el guardado, nunca el evento.
- 🔧 **Estado:** arreglado (2026-12-29): se reenvía cada 5 s hasta que llega, mientras la página siga abierta. El evento lleva la hora de llegada, no la del fallo. Con prueba

### #2 · 🟡 LOW · Una sola búsqueda apunta varias piezas abiertas

**Qué pasa:** la búsqueda salta sola al primer resultado en cada pausa de 150 ms, y ahora cada salto se registra como `section_opened`.

- 📍 **Dónde:** `web/src/App.vue`, llamada a `useSearch` (el salto está en `web/src/search/useSearch.ts:66-73`)
- ⚠️ **Por qué importa:** el registro mezcla saltos de paso con piezas que querías abrir. No afecta a la media ni al máximo. La spec pide registrar la pieza que se muestra, así que puede ser aceptable: decides tú.
- 🧪 **Cómo lo pruebas tú:**
    1. Escribe una palabra en la búsqueda, despacio, letra a letra.
    2. Mira las últimas líneas de `eventos.jsonl`.

    ➜ Si falla ves: varias piezas, a veces la misma repetida. Si está bien ves: solo la pieza en la que te quedaste.
- 🤖 **Prueba automática:** reproducido con un script temporal. Al buscar «p», «pr», «pro» y «proy» se abrieron 1, 2, 3 y 3.
- 🔧 **Estado:** descartado (Vanesa, 2026-12-29): estaba en el plan aprobado y no cambia la media ni el máximo

### #3 · 🟡 LOW · `measure` descarta tiempos sin decirlo

**Qué pasa:** si un «Aquí está» no tiene antes su pregunta mostrada en el fichero, su tiempo se tira en silencio.

- 📍 **Dónde:** `server/src/server/events/measure.py`, condición de `found_marked` en `collect_simulations`
- ⚠️ **Por qué importa:** si se pierde un `question_shown`, un simulacro completo sale «a medias: 9 de 10» sin explicar que había un tiempo más. Solo podrá pasar con H11, que es quien enviará esos eventos.
- 🧪 **Cómo lo pruebas tú:** no se puede probar desde la app hasta H11.
- 🤖 **Prueba automática:** reproducido con eventos inventados: `found_marked` de la pregunta 2 antes de su `question_shown`. No se contó ni se avisó.
- 🔧 **Estado:** aplazado a H11 (Vanesa, 2026-12-29), que es quien enviará las preguntas. Mientras, el simulacro sale «a medias»

### #4 · 🟡 LOW · El redondeo tapa que se pasa del límite

**Qué pasa:** con dos decimales, un tiempo justo por encima del límite se ve como si lo cumpliera.

```
2001 ms    → «Máximo: 2,00 s · Más de 2 s: 1»   (parece contradictorio)
1003,8 ms  → «Media: 1,00 s»                    (A2 pide ≤ 1 s: no se cumple)
```

- 📍 **Dónde:** `server/src/server/events/measure.py`, función `_seconds`
- ⚠️ **Por qué importa:** con esta cifra se decide el Go. Solo afecta a resultados a menos de 5 ms del límite.
- 🧪 **Cómo lo pruebas tú:** no se puede probar desde la app hasta H11.
- 🤖 **Prueba automática:** reproducido con diez preguntas inventadas, una de 2001 ms y nueve de 893 ms.
- 🔧 **Estado:** arreglado (2026-12-29): las centésimas se redondean hacia arriba. Con prueba

### #5 · 🟡 LOW · La regla del nombre de carpeta está escrita dos veces

**Qué pasa:** `InterviewId` repite la expresión `_INTERVIEW_ID` de `script_store.py`.

- 📍 **Dónde:** `server/src/server/events/client_events.py`, `InterviewId`, y `server/src/server/interviews/script_store.py:33`
- ⚠️ **Por qué importa:** hoy son iguales. Si un día cambia solo una, el guion se abriría pero sus eventos se rechazarían con 422, con un aviso solo en la consola.
- 🧪 **Cómo lo pruebas tú:** no se puede probar a mano: hoy no falla.
- 🤖 **Prueba automática:** no disponible: es una duplicación, no un fallo actual.
- 🔧 **Estado:** arreglado (2026-12-29): la regla está solo en `server/src/server/interview_id.py`

## 2️⃣ Confianza

- ✅ **Verificados:** #1 a #4 reproducidos; #5 comprobado leyendo el código.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:**
    - **Eventos falsos desde otra web:** el servidor rechaza con 422 las peticiones sin tipo o con `text/plain`. El tipo JSON obliga al navegador a pedir permiso antes, y la app no lo da.
    - **Gasto o interruptor falsos:** `POST /api/eventos` rechaza esos eventos, los campos de más y una fecha puesta por el cliente.
    - **Escrituras a la vez:** todas las del servidor pasan por el mismo cerrojo. `measure` es otro proceso y no lo comparte, pero solo lee y cada línea se escribe de una vez.
    - **Fallo al apuntar una copia:** no impide guardar el guion y queda en el log.
    - **Código sin uso:** `question_shown`, `found_marked` y `note` aún no los envía la interfaz, pero los pide H4 y los usarán H11 y H13.
    - **Texto Unicode inválido:** una nota con medio carácter da 500 en vez de 422. No se guarda nada y es muy improbable.

**Criterios de aceptación:**

1. **Tiempo hasta la pieza:** el cálculo está hecho y probado. Que el tiempo se mida bien en pantalla depende de H11.
2. **Eventos:** cumplido, con el hueco del #1. Los eventos solo se añaden; si una escritura falla a medias, se quita solo ese trozo.
3. **`npm run measure`:** cumplido, con los matices del #3 y el #4.

**Para H11:** `recordEvent` se traga los fallos, y la spec (Flujo 1, paso 5) pide avisar si no se registra `found_marked`. Además, `elapsed_ms` solo acepta enteros, así que habrá que redondear el tiempo del navegador.

## 3️⃣ No revisado

- La app en un navegador real: se usaron pruebas y scripts con datos inventados.
- El disco lleno de verdad: solo se siguió el código.
- La pantalla del simulacro (H11) y el atajo de notas (H13), que no existen todavía.
- `docs/PLAN-ACTUAL.md` y la revisión crítica, por encargo.
