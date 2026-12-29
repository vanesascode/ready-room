# Plan actual: H4 Medir

Historia H4 (incidencia #1) · Estado: **en curso** (plan aprobado por Vanesa, 2026-12-28)

> Fichero temporal para gestionar esta historia: se sobrescribe en la siguiente. Las casillas `[x]` se marcan solo con la prueba pasada o con tu «bien».

**Qué se quiere:** que la app apunte los datos con los que decidirás el 11 de enero, y un comando que haga las cuentas.

**Qué entra y qué no:**
- **Entra:**
  - apuntar en `eventos.jsonl` cada pieza abierta, cada error de guardado y cada copia de seguridad (`SPEC.md`, sección 7, «Instrumentación»);
  - poder apuntar también la pregunta mostrada, «Aquí está» y las notas, que usarán otras historias;
  - un comando con la media, el máximo y cuántas preguntas pasan de 2 s (regla R10, `SPEC.md`, sección 4, «Reglas de negocio»).
- **No entra:** las preguntas, el cronómetro y el botón «Aquí está». Llegan con H11 y usarán lo de aquí.

**Qué tienes que revisar y decidir:** primero las **decisiones (1️⃣)** y los **pasos (2️⃣)**; después, en **3️⃣ Más información**, las suposiciones, los criterios y los riesgos. Antes de aprobar, repasa también `SPEC.md`, `ARCHITECTURE.md`, `BRAND.md` y `CONSTITUTION.md`: el plan no debe contradecirlos.

**Dónde:** servidor (`server/src/server`) y algo de interfaz (`web/src`). Una PR, rama `historia/h4-medir`.

**Coste de construirla:** 0 €. No se llama a la IA.

## 1️⃣ Decisiones que son tuyas

### Decisión 1: ¿Quién mide el tiempo?

**En llano:** `eventos.jsonl` guarda la hora sin decimales. Así no se distingue 0,9 s de 1,4 s, y tu objetivo es 1 s.

- **A. El navegador, en milisegundos,** guardado con «Aquí está» — ✅ la pantalla y el comando darán el mismo número · ⚠️ el tiempo no sale de restar las horas del fichero
- **B. El servidor, con decimales en la hora** — ✅ una sola fuente de hora · ⚠️ suma el retraso de la red y cambia el formato que ya usa el gasto

👉 **Recomiendo A:** mide justo lo que tardas tú.
**Elegido:** A (Vanesa, 2026-12-28)

### Decisión 2: ¿Entra ya el atajo para apuntar una nota rápida?

**En llano:** es un atajo de teclado para escribir, por ejemplo, «esta pregunta era mala» durante el piloto (`ARCHITECTURE.md`, «Feedback rápido»). La incidencia solo pide poder guardar notas.

- **A. Ahora solo el guardado; el atajo, en H13** — ✅ llegas antes a H11 · ⚠️ hay que acordarse antes del 4 de enero
- **B. Todo ahora** — ✅ queda cerrado · ⚠️ más o menos 1 h más

👉 **Recomiendo A:** el atajo solo hace falta al empezar el piloto.
**Elegido:** A (Vanesa, 2026-12-28)

**Instalaciones que necesitaré:** ninguna.

## 2️⃣ Pasos

Un solo commit al final, salvo que prefieras otra cosa.

### Paso 0: preparar la rama

**Qué pasa:** creo la rama con tu permiso. Sale de la rama de H10, porque la PR #10 sigue abierta y H4 usa su registro de eventos; la PR de H4 se abre cuando H10 esté en `main`. Anoto que H15 se aplaza (Vanesa, 2026-12-28): el sprint baja de 19 a 16 h.

- 🧪 **Lo pruebas tú:** no.
- 📁 **Archivos:** `docs/BACKLOG.md`, `docs/ROADMAP.md`.
- ☑️ **Hecho:** [x]

### Paso 1: recibir eventos

**Qué pasa:** el servidor gana la ruta `POST /api/eventos`, que apunta lo que le manda la pantalla.

- **Reglas:** solo acepta pregunta mostrada, pieza abierta, «Aquí está», error de guardado y nota. Rechaza los de gasto e interruptor, para que nadie los falsee desde ahí.
- 🧪 **Lo pruebas tú:** no; pruebas automáticas.
- 📁 **Archivos:** `server/src/server/app.py`, `server/src/server/events/`, `server/tests/events/`.
- ☑️ **Hecho:** [x] pruebas automáticas en verde

### Paso 2: apuntar lo que pasa 🧪

**Qué pasa:** la pantalla avisa al abrir una pieza y al fallar un guardado. El servidor apunta cada copia de seguridad.

- **Reglas:** cuenta abrir desde el esquema, la búsqueda o un enlace; moverse con la rueda del ratón, no. Mover o borrar una pieza tampoco cuenta. Un guardado que falla se apunta una vez, no en cada reintento. Si no se puede apuntar, la app sigue funcionando igual.
- 🧪 **Lo pruebas tú:** con una carpeta de datos de prueba.
    1. Abre tres piezas: una desde el esquema, otra buscando y otra con un enlace.
    2. Abre `eventos.jsonl`.

    ➜ Hay tres líneas `section_opened`, con el número de cada pieza y sin texto del guion.
- 📁 **Archivos:** `web/src/outline/`, `web/src/api/`, `web/src/App.vue`, `server/src/server/interviews/`, pruebas.
- ☑️ **Hecho:** [x] «bien» de Vanesa (2026-12-28)

### Paso 3: hacer las cuentas 🧪

**Qué pasa:** `npm run measure` lee `eventos.jsonl` y resume cada simulacro.

```
Simulacro del 2027-01-04 · 10 preguntas
Media: 0,90 s · Máximo: 2,40 s · Más de 2 s: 1
```

- **Reglas:** si un simulacro está a medias, lo dice. Sin datos, también. Con dos decimales y hacia arriba, para que 2,001 s no salga como 2,00 s. Si una pregunta se marca dos veces, cuenta la primera.
- 🧪 **Lo pruebas tú:** con un simulacro inventado que te preparo.
    1. Lanza `npm run measure`.

    ➜ La media, el máximo y las que pasan de 2 s son los que esperas.
- 📁 **Archivos:** `server/src/server/events/measure.py`, `package.json`, pruebas.
- ☑️ **Hecho:** [x] «bien» de Vanesa (2026-12-29)

### Paso 4: cierre

**Qué pasa:** documentos al día, revisión crítica, revisión de código, tu revisión manual e informe final. Commit y PR, con tu permiso.

- 🧪 **Lo pruebas tú:** el guion de revisión manual.
- ☑️ **Hecho:** [ ]

## 3️⃣ Más información y cosas a tener en cuenta

### Suposiciones que quiero que veas antes de aprobar

1. **Privacidad:** se guarda el nombre de la carpeta de la entrevista, el número de la pieza y la hora, nunca el texto ni lo que buscas. Las notas sí guardan lo que escribas.
2. **La búsqueda abre sola la primera coincidencia,** así que buscar también cuenta como abrir una pieza.
3. **Si el disco falla o el servidor está parado,** el error de guardado se apunta cuando se recupera, si no has cerrado la página.

### Criterios de aceptación y cómo se comprueba cada uno

| Criterio (incidencia #1) | Cómo se comprueba | Hecho |
|---|---|---|
| El tiempo va de la pregunta a «Aquí está» de esa misma pregunta (R10) | Pruebas de servidor con eventos inventados | [x] |
| Se registran los seis eventos y nunca se editan ni se borran | Pruebas de servidor y de interfaz, y punto de control del paso 2 | [x] |
| El comando da la media, el máximo y cuántas pasan de 2 s | Pruebas de servidor y punto de control del paso 3 | [x] |

### Documentos de revisión de la historia

| Documento | Ruta | Estado |
|---|---|---|
| Revisión crítica | `docs/review/h4-revision-critica.md` | hecha: 4 problemas, resueltos |
| Revisión de código | `docs/review/h4-revision-codigo.md` | hecha: 5 hallazgos, 3 arreglados, 1 descartado y 1 para H11 |
| Revisión manual | `docs/review/h4-revision-manual.md` | hecha: 1 de 1 bien (2026-12-29) |

### Qué podría hacerlo más grande de lo que parece

- **Estimación:** 2 h en el backlog. H9 y H10 pasaron de lo previsto; cuenta con 3 o 4.
- **Riesgo:** el mismo fichero decide el gasto de la IA y una línea mal escrita la bloquearía. Por eso cada evento se valida antes de guardarlo.
- **Tamaño de la PR:** debería caber en 400 líneas.

### Registro

- 2026-12-28 · Plan escrito, pendiente de aprobación. H15 aplazada (Vanesa).
- 2026-12-28 · Plan aprobado: decisiones 1A y 2A (Vanesa). Pasos 0, 1 y 2 construidos.
- 2026-12-28 · Paso 2 en «bien» (Vanesa). Paso 3 construido.
- 2026-12-29 · Paso 3 en «bien». Revisiones hechas, hallazgos resueltos y revisión manual en «bien». Falta el commit y la PR.
