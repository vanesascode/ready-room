# Plan actual: H10 Puerta de la IA con límites

Historia H10 (incidencia #2) · Estado: **en curso (aprobado por Vanesa el 2026-12-26)**

> Fichero temporal para gestionar esta historia: se sobrescribe en la siguiente. Las casillas `[x]` se marcan solo con la prueba pasada o con tu «bien». No se escribe código hasta que apruebes.

**Qué se quiere:** que nada llegue a la IA sin pasar antes por una puerta que protege tus datos y tu dinero.

**Qué entra y qué no:**
- **Entra:**
  - parar el envío si la IA está apagada, si hay un término sensible o si se llega al techo de gasto (criterios A3, A7 y A8, `SPEC.md`, sección 6, «Criterios de aceptación»);
  - el interruptor «Apagar IA» y el gasto del mes, a la vista (`SPEC.md`, «Inventario de elementos de interfaz»);
  - el cliente que habla con la IA, con el SDK oficial de Anthropic;
  - el registro en `eventos.jsonl` de llamadas, bloqueos y del interruptor.
- **No entra:** los botones «Analizar» (H12) y «Nuevo simulacro» (H11). Al acabar H10 verás el interruptor y el gasto, pero **la app aún no llamará a la IA**: H11 y H12 usarán esta puerta.

**Qué tienes que revisar y decidir:** primero las **decisiones (1️⃣)** y los **pasos (2️⃣)**; después, en **3️⃣ Más información**, las suposiciones, los criterios y los riesgos. Antes de aprobar, repasa también `SPEC.md`, `ARCHITECTURE.md`, `BRAND.md` y `CONSTITUTION.md`: el plan no debe contradecirlos.

**Dónde:** casi todo en el servidor (`server/src/server`) y la franja de abajo en la interfaz (`web/src`). Una PR, rama `historia/h10-puerta-ia`.

**Coste de construirla:** 0 €. Las pruebas usan una IA falsa.

## 1️⃣ Decisiones que son tuyas

### Decisión 1: ¿Dónde van «Apagar IA» y el gasto?

**En llano:** la spec los pone en la cabecera, pero la barra ya tiene muchos botones.

```
A. Un solo botón en la barra       B. Siempre a la vista en la franja de abajo
   [Buscar…] … [IA · 1,20 €]          FLOTA ESTELAR / LCARS  [IA ON] 1,20 € 🚀
                 ├ Gasto: 1,20 de 10 €
                 └ [Apagar IA]
```

- **A. Un botón «IA» que se despliega** — ✅ ocupa poco y enseña el gasto sin abrirlo · ⚠️ apagar son dos clics.
- **B. En la franja de abajo** — ✅ apagar es un clic · ⚠️ a 480 px esa franja ya va justa.

👉 **Recomiendo A:** cambia de color al avisar (5 €) y al bloquear (10 €). En modo entrevista no sale.
**Elegido:** B, en la franja de abajo (Vanesa, 2026-12-26; confirmado tras probarla el 2026-12-27). El cambio de color y no salir en modo entrevista se mantienen.

### Decisión 2: ¿Cómo se busca un término sensible?

**En llano:** apuntas `Orión` en la lista. ¿Debe parar también `OrionAPI`? En los dos casos dan igual las mayúsculas, las tildes y el formato (`**Ori**ón`).

- **A. También dentro de otras palabras** — ✅ para `OrionAPI` y `orion_prod` · ⚠️ un término muy corto salta de más: `ana` pararía «semana».
- **B. Solo la palabra entera** — ✅ menos avisos falsos · ⚠️ `OrionAPI` se escapa y sale a la IA.

👉 **Recomiendo A:** un aviso de más se arregla; un dato enviado, no.
**Elegido:** B, solo la palabra entera (Vanesa, 2026-12-26). `orion_prod`, `orion-prod` y `orion.prod` sí paran, porque el signo separa palabras; `OrionAPI` y `orion2` no: si te importan, se apuntan aparte.

### Decisión 3: ¿Qué pasa si la lista de términos está vacía?

**En llano:** la lista empieza vacía. Con ella vacía, el filtro no protege nada. El ADR-004 pide rellenarla antes del primer análisis, pero no dice qué pasa si se te olvida.

- **A. No se envía nada hasta que haya un término** — ✅ no puedes olvidarte · ⚠️ si no tienes nada sensible, tienes que escribir uno igualmente.
- **B. Se envía, con un aviso** — ✅ más cómodo · ⚠️ depende de que leas el aviso.

👉 **Recomiendo A.**
**Elegido:** A, no se envía nada hasta que haya un término (Vanesa, 2026-12-26).

### Decisión 4: ¿Qué modelo se usa para analizar?

**En llano:** el ADR-003 eligió Sonnet 5.5 de forma provisional. Ya existe Sonnet 5.6 y cuesta lo mismo: 2 $ por millón de tokens de entrada y 10 $ de salida (página oficial de precios, 2026-12-25).

- **A. Sonnet 5.6** — ✅ el más nuevo al mismo precio · ⚠️ hay que actualizar el ADR-003.
- **B. Sonnet 5.5** — ✅ lo ya aprobado · ⚠️ empezar con el anterior.

👉 **Recomiendo A.** Las preguntas del simulacro siguen con Haiku 5.5 (0,10 $ y 0,50 $). La elección definitiva se mide en H14.
**Elegido:** A, Sonnet 5.6 para el trabajo real; mientras se prueba, Haiku 5.5 (el más barato) con el esfuerzo de razonamiento en `low`. Junto al modelo irá un comentario que diga que el previsto es Sonnet 5.6 y que antes de quedarse con uno hay que hacer evaluaciones (Vanesa, 2026-12-26). Para que quepa el comentario, el modelo va en el código y no en `config.json`: cambia `ARCHITECTURE.md`, secciones 4, 5 y 8 (paso 6).

**Instalaciones que necesitaré:** `anthropic`, el SDK oficial para Python (hoy, la 2.25.0).

## 2️⃣ Pasos

Tres tramos y un solo commit al final (Vanesa, 2026-12-26).

### Tramo 1: las comprobaciones, sin IA

### Paso 1: el registro de eventos

**Qué pasa:** el servidor añade líneas con fecha a `eventos.jsonl`, en tu carpeta de datos. Nunca edita ni borra las anteriores.

- **Reglas:** guarda qué pasó y cuánto costó, nunca tu texto ni los términos encontrados.
- 🧪 **Lo pruebas tú:** no; pruebas automáticas.
- 📁 **Archivos:** `server/src/server/events/event_log.py`, `server/tests/`.
- ☑️ **Hecho:** [x] (pruebas automáticas, 2026-12-26)

### Paso 2: el filtro de privacidad

**Qué pasa:** antes de enviar, busca tus términos en todo lo que saldría. Si encuentra alguno, para y dice cuál y dónde.

```
No se ha enviado nada a la IA.
«Orión» aparece en: pieza 7 «Decisión de la caché», CV
```

- **Reglas:**
  - mira el guion, el CV, la oferta y el contexto;
  - puedes confirmar el envío de forma expresa (decisión D5, `SPEC.md`, sección 8). Vale solo para los términos que has visto: si aparece otro, vuelve a parar. El botón llega con H12.
- 🧪 **Lo pruebas tú:** no; pruebas automáticas.
- 📁 **Archivos:** `server/src/server/ai/privacy_filter.py`, `server/tests/`.
- ☑️ **Hecho:** [x] (pruebas automáticas, 2026-12-26)

### Paso 3: el control de gasto y el interruptor

**Qué pasa:** suma lo gastado en el mes. A 5 € avisa y a 10 € bloquea hasta el mes siguiente o hasta que subas el techo en `config.json`.

- **Reglas:**
  - antes de llamar calcula lo máximo que podría costar: si con eso se pasa del techo, no llama;
  - si `eventos.jsonl` no se puede leer, no llama, porque no sabría cuánto llevas;
  - el interruptor se recuerda al reiniciar.
- 🧪 **Lo pruebas tú:** no; pruebas automáticas.
- 📁 **Archivos:** `server/src/server/ai/cost_guard.py`, `ai/switch.py`, `server/tests/`.
- ☑️ **Hecho:** [x] (pruebas automáticas, 2026-12-26)

### Tramo 2: la puerta y el cliente de la IA

### Paso 4: la puerta une todo y llama

**Qué pasa:** H11 y H12 pedirán cosas a la IA solo por aquí. Las comprobaciones van en este orden y la primera que falla para el envío:

```
¿encendida? → ¿hay clave? → ¿términos? → ¿tamaño? → ¿gasto? → IA → anota el coste
```

- **Reglas:**
  - una sola llamada a la vez, para que dos a la vez no se salten el techo;
  - tiempo máximo: 90 s para el análisis y 15 s para las preguntas, reintento incluido;
  - un solo reintento, a los 2 s, si la IA está saturada, falla o responde mal. Cada intento se anota con su coste;
  - la clave no sale nunca en mensajes, eventos ni errores.
- 🧪 **Lo pruebas tú:** no; pruebas automáticas con una IA falsa, que comprueban que en cada bloqueo hay **cero llamadas**.
- 📁 **Archivos:** `server/src/server/ai/gateway.py`, `ai/llm_client.py`, `ai/errors.py`, `config.py`, `server/.env.example`, `server/pyproject.toml`, `server/tests/`.
- ☑️ **Hecho:** [x] (pruebas automáticas, 2026-12-26)

### Tramo 3: lo que ves tú

### Paso 5: la IA en la franja de abajo 🧪

**Qué pasa:** en la franja de abajo ves siempre el gasto del mes y apagas o enciendes la IA con un clic (dibujo B de la decisión 1).

- **Reglas:** si no se puede guardar el cambio, lo dice. Encender: el botón no cambia. Apagar: queda apagada hasta reiniciar; se maneja también con teclado; a 480 px no se corta ni se desborda.
- 🧪 **Lo pruebas tú:** con la app abierta desde `ready-room`.
    1. Mira el gasto en la franja de abajo, también con la ventana estrecha.
    2. Apaga la IA.
    3. Para la app, arráncala y vuelve a mirar.
    4. Enciéndela.

    ➜ El gasto es 0,00 €, la IA sigue apagada tras reiniciar y vuelve a encenderse. Si la franja no te convence, se cambia a la opción A.
- 📁 **Archivos:** `server/src/server/app.py` (`GET /api/gasto` y el interruptor), `web/src/ai/`, `web/src/layout/AppBottomBar.vue`, pruebas.
- ☑️ **Hecho:** [x] (2026-12-27)

### Paso 6: documentos al día

**Qué pasa:** `ARCHITECTURE.md`, `SPEC.md`, ADR-003, `ROADMAP.md` y `BACKLOG.md` recogen lo construido. `BACKLOG.md` pasa a los números de incidencia de este repositorio.

- 🧪 **Lo pruebas tú:** los lees en la PR.
- ☑️ **Hecho:** [x] (2026-12-27)

## 3️⃣ Más información y cosas a tener en cuenta

### Suposiciones que quiero que veas antes de aprobar

1. **1 dólar se cuenta como 1 euro.** Anthropic cobra en dólares y tus límites están en euros. Mientras el euro valga más que el dólar, la app cuenta un poco de más. Los impuestos no se incluyen.
2. **`config.json` se leerá antes de cada envío.** Hoy solo se lee al arrancar: si añadieras un término y no reiniciaras, no te protegería. Cambia lo escrito en `ARCHITECTURE.md`, sección 4. Si el fichero está mal, no se envía nada.
3. **El interruptor se guarda en `eventos.jsonl`,** porque el servidor nunca reescribe tu `config.json`. Si ahí pones `ai_enabled: false`, la IA queda apagada y el botón no puede encenderla.
4. **Los precios van en el código,** con su fecha. Un modelo sin precio conocido se rechaza, porque no se podría controlar su gasto.
5. **Si una llamada se corta a medias,** se anota el coste máximo posible: puede que se haya cobrado.
6. **El tamaño se mide con el contador oficial de Anthropic,** que recibe el texto. Por eso va después del filtro de privacidad.
7. **Si la IA rechaza contestar,** se muestra el motivo. No se pasa a otro modelo de repuesto, para que el coste sea predecible.
8. **El límite de la app no sustituye al de Anthropic.** Pon también un límite de gasto en su consola.
9. **Parte de H4 se adelanta:** el registro de eventos se crea aquí y H4 lo reutiliza.

### Criterios de aceptación y cómo se comprueba cada uno

| Criterio | Cómo se comprueba | Hecho |
|---|---|---|
| A3: con término sensible, IA apagada o techo alcanzado, no se llama y se dice el motivo | Prueba de servidor por cada caso, con cero llamadas a la IA falsa | [x] |
| A7: 409 con los términos y las piezas | Prueba de la respuesta de error en una ruta solo de prueba: la ruta real llega con H12 | [x] |
| A8: aviso a 5 € y bloqueo a 10 € | Pruebas con gastos de 4,99, 5, 9,99 y 10 €, y con cambio de mes | [x] |
| Se registran `ai_call`, `privacy_block` y `kill_switch` | Pruebas de servidor sobre `eventos.jsonl`, sin textos ni términos dentro | [x] |
| Apagar y encender desde la app | Pruebas de interfaz y punto de control del paso 5 | [x] |

### Documentos de revisión de la historia

| Documento | Ruta | Estado |
|---|---|---|
| Revisión crítica | `docs/review/h10-revision-critica.md` | hecha (2026-12-27) |
| Revisión de código (informe de `review-code`) | `docs/review/h10-revision-codigo.md`, `-tramos-1-2.md` y `-final.md` | hecha (2026-12-27) |
| Revisión manual | `docs/review/h10-revision-manual.md` | hecha (2026-12-28) |

> Toca privacidad, dinero y una llamada externa: la revisión de código es obligatoria, y propongo hacerla antes del commit del tramo 2.

### Qué podría hacerlo más grande de lo que parece

- **Estimación:** el backlog dice 4 h, pero H8 y H9 pasaron de lo previsto, y aquí se suma el registro de eventos que era de H4.
- **Tamaño de la PR:** puede pasar de 400 líneas. Si ocurre, propongo una PR para los tramos 1 y 2 y otra para el 3.
- **La primera llamada real:** no hace falta para cerrar H10. Si quieres comprobar la clave, una llamada mínima a Haiku cuesta menos de 0,01 €; la lanzarías tú.

### Registro

- 2026-12-25 · Rama `historia/h10-puerta-ia` creada desde `main` (`afd6a4f`). Plan escrito, pendiente de aprobación.
- 2026-12-26 · Decisión 1: B, a prueba. Paso 5 adaptado.
- 2026-12-26 · Decisiones 2 (B), 3 (A) y 4 (A, con Haiku 5.5 en `low` para probar). Plan aprobado; empieza el tramo 1.
- 2026-12-26 · Tramo 1 (pasos 1 a 3) construido, `check` en verde, sin commit. `script_store.py` gana `split_pieces`, para decir en qué pieza está cada término. El mes del gasto se cuenta en hora UTC.
- 2026-12-26 · Revisión de código del tramo 1: 6 hallazgos resueltos (el 4, con un límite conocido). Además, `Banco Azul` para también `banco-azul` y `banco_azul`, y se miran las direcciones web codificadas (Vanesa).
- 2026-12-26 · Tramo 2 (paso 4) construido, sin commit: habrá un solo commit en la PR (Vanesa). Fichero no previsto: `ai_errors.py`, que convierte cada bloqueo en su respuesta HTTP. Si la llamada se corta o tarda demasiado no se reintenta, porque puede que ya se haya cobrado. Límite de salida: 8.000 tokens para el análisis y 4.000 para las preguntas.
- 2026-12-26 · `server/` ordenado en `interviews/`, `events/` y `ai/`, con las pruebas igual (Vanesa). Solo se mueven ficheros y rutas; el candado pasa a `file_lock.py`. En las pruebas antiguas solo cambian importaciones y una ruta.
- 2026-12-26 · Revisión de código de los tramos 1 y 2: 7 hallazgos resueltos (el 2 y el 7, con un límite conocido).
- 2026-12-26 · Paso 5 construido (`GET /api/gasto`, `PUT /api/ia` y la franja), sin commit. Falta la prueba de Vanesa. Medido a 480, 760, 761, 1000 y 1400 px, sin desbordar; por debajo de 760 px la franja quita sus adornos y el rótulo.
- 2026-12-27 · Vanesa prueba el paso 5: bien, se queda la franja. Paso 6 hecho: documentos al día y `BACKLOG.md` con las incidencias de este repositorio.
- 2026-12-27 · Revisión crítica y revisión de código final (4 hallazgos). Seis cambios aprobados por Vanesa: términos con signos, motivo en pantalla (dos casos), filtro en las instrucciones, coste reservado antes de llamar (`ai_call_started`) y evento `cost_block` al parar por el tope. Queda como límite conocido el tiempo máximo si la respuesta llega a trozos.
- 2026-12-28 · Revisión manual de Vanesa: 5 de 5 bien. `npm run dev` espera al servidor antes de abrir la interfaz (Vanesa). Informe final en `docs/review/h10-informe-final.md`.
- 2026-12-28 · PR #10 abierta. CodeRabbit deja 10 avisos: 5 arreglados y 5 descartados (Vanesa); detalle en el informe final.
