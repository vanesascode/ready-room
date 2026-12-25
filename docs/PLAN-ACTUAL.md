# Plan actual: H9 Contexto, configuración y cambio de guion

Historia H9 (incidencia #10) · Estado: **en curso (aprobado por Vanesa el 2026-12-24)**

> Fichero temporal para gestionar esta historia: se sobrescribe en la siguiente. Las casillas `[x]` se marcan solo con la prueba pasada o con tu «bien». No se escribe código hasta que apruebes.

**Qué se quiere:** cambiar de guion con un clic en el título, pegar el contexto, el CV y la oferta en la app, y tener un fichero de configuración para la IA.

**Qué entra y qué no:**
- **Entra:**
  - pegar texto (Q4, `SPEC.md`, sección 8) y que siga ahí tras reiniciar (incidencia #10);
  - las pestañas Contexto, CV y Oferta (fila «Pestañas de contexto» del inventario de `SPEC.md`);
  - `config.json` con términos sensibles, interruptor de IA y umbrales (`ARCHITECTURE.md`, sección 4, «Propiedad del dato»).
- **Entra y es nuevo:**
  - cambiar de guion desde el título (Vanesa, 2026-12-23). Estaba aplazado en `ROADMAP.md`, «Descartado o aplazado», como «Selector de entrevistas en la cabecera»;
  - dejar de abrir `demo` por defecto: tus carpetas son ahora `backend` y `softskills`, así que hoy la app sin `?entrevista=` dice que no existe la entrevista;
  - la limpieza de `CLAUDE.md` y la frase del `README.md`, dentro del commit del tramo 1.
- **No entra:** crear, renombrar o borrar guiones desde la app; usar los textos o la configuración con la IA y el botón «Apagar IA» (H10 a H12).

**Qué tienes que revisar y decidir:** primero las **decisiones (1️⃣)** y los **pasos (2️⃣)**; después, en **3️⃣ Más información**, las suposiciones, los criterios y los riesgos. Antes de aprobar, repasa también `SPEC.md`, `ARCHITECTURE.md`, `BRAND.md` y `CONSTITUTION.md`: el plan no debe contradecirlos.

**Dónde:** servidor (`server/src/server`) e interfaz (`web/src`). Una PR, rama `historia/h9-contexto-y-configuracion`.

## 1️⃣ Decisiones que son tuyas

### Decisión 1: ¿Qué guion se abre al entrar sin elegir ninguno?

**En llano:** hoy se abre `demo`, que ya no existe. Con `?entrevista=backend` en la dirección se seguirá abriendo ese.

- **A. El último que abriste** — ✅ sigues donde estabas · ⚠️ lo recuerda el navegador: en otro navegador se abre el primero de la lista.
- **B. Siempre el primero por orden alfabético** — ✅ siempre igual · ⚠️ para `softskills` tienes que cambiar cada vez.

👉 **Recomiendo A:** la primera vez, o si esa carpeta ya no existe, abre el primero de la lista.
**Elegido:** A, el último que abriste (Vanesa, 2026-12-24).

### Decisión 2: ¿Desde dónde se abren Contexto, CV y Oferta?

**En llano:** la spec pide las tres pestañas, pero no dice cómo se llega a ellas.

```
A. [Buscar…] [Guardado] … [Contexto]      B. backend ▾
                                             ├ backend
                                             ├ softskills
                                             └ Contexto, CV y oferta
```

- **A. Un botón «Contexto» en la barra** — ✅ siempre a la vista · ⚠️ otro botón en una barra que ya tiene muchos.
- **B. Una opción al final del menú del título** — ✅ no carga la barra · ⚠️ más escondido, y mezcla cambiar de guion con otra cosa.

👉 **Recomiendo A:** el menú del título queda solo para cambiar de guion.
**Elegido:** A, un botón «Contexto» en la barra (Vanesa, 2026-12-24).

### Decisión 3: ¿Cada guion tiene su contexto, CV y oferta, o se comparten?

**En llano:** la arquitectura los guarda por carpeta. Con `backend` y `softskills`, si son para la misma entrevista, pegarías lo mismo dos veces.

```
A. backend/cv.md  y  softskills/cv.md      B. un solo cv.md para todos
```

- **A. Cada guion los suyos** — ✅ como está aprobado; vale para ofertas distintas · ⚠️ repites el texto si coincide.
- **B. Compartidos por todos** — ✅ pegas una vez · ⚠️ cambia la arquitectura y no vale si preparas dos ofertas.

👉 **Recomiendo A** si serán entrevistas distintas; **B** si todos tus guiones son para la misma. Esto solo lo sabes tú.
**Elegido:** A, cada guion los suyos (Vanesa, 2026-12-24).

**Instalaciones que necesitaré:** ninguna.

## 2️⃣ Pasos

Tres tramos, cada uno con su commit.

### Tramo 1: cambiar de guion

### Paso 1: el título abre la lista de guiones 🧪

**Qué pasa:** haces clic en el título y se despliegan tus guiones. Eliges uno y se abre. La lista sale de las carpetas de datos: si añades o renombras una, aparece al recargar.

```
┌ backend ▾ ───────────
│ ● backend
│   softskills
```

- **Reglas:**
  - si hay cambios sin guardar, se guardan antes de cambiar; si el guardado falla, no cambia y lo dice;
  - se maneja también con teclado (↑/↓, Enter); Esc o un clic fuera la cierran;
  - si el guion de la dirección no existe, el título sigue sirviendo para elegir otro;
  - en modo entrevista el título está oculto, así que se cambia desde edición.
- 🧪 **Lo pruebas tú:** con `backend` abierto.
    1. Escribe una palabra y, sin esperar, haz clic en el título y elige `softskills`.
    2. Vuelve a `backend` igual.
    3. Abre la app sin `?entrevista=`.

    ➜ Se abre cada guion, la palabra sigue en `backend` y en el 3 se abre el de la decisión 1.
- 📁 **Archivos:** `server/src/server/script_store.py` y `app.py` (listar guiones), `web/src/api/`, `web/src/layout/` (menú del título), `App.vue`, pruebas; `CLAUDE.md` y `README.md`.
- ☑️ **Hecho:** [x] (punto de control en «funciona bien», 2026-12-24)

### Tramo 2: contexto, CV y oferta

### Paso 2: el servidor guarda los tres textos

**Qué pasa:** el servidor lee y guarda `contexto.md`, `cv.md` y `oferta.md`, con la misma escritura segura que el guion.

- 🧪 **Lo pruebas tú:** no; lo cubren las pruebas automáticas.
- 📁 **Archivos:** `server/src/server/` (almacén nuevo y `app.py`), `server/tests/`.
- ☑️ **Hecho:** [x] (pruebas automáticas, 2026-12-24)

### Paso 3: las tres pestañas 🧪

**Qué pasa:** se abre una vista con las pestañas Contexto, CV y Oferta, cada una con su cuadro de texto. Se guarda sola y muestra «Guardado».

```
[Contexto] [CV] [Oferta]            Guardado
┌──────────────────────────────────────────┐
│ Pega aquí el texto…                      │
└──────────────────────────────────────────┘
```

- **Reglas:** cambiar de pestaña o volver al guion no pierde nada; si falla el guardado, avisa y conserva el texto.
- 🧪 **Lo pruebas tú:**
    1. Pega un texto en cada pestaña y espera a «Guardado».
    2. Para la app, arráncala otra vez y vuelve a las pestañas.

    ➜ Los tres textos siguen ahí.
- 📁 **Archivos:** `web/src/context/` (nueva), `web/src/api/`, `App.vue`, pruebas.
- ☑️ **Hecho:** [x] (punto de control en «funciona bien», 2026-12-24)

### Tramo 3: configuración y documentos

### Paso 4: `config.json` 🧪

**Qué pasa:** al arrancar, si no existe, el servidor crea `config.json` en la carpeta de datos con valores iniciales. Si ya existe, no lo cambia.

```json
{ "sensitive_terms": [], "ai_enabled": true, "cost_warning_eur": 5, "cost_limit_eur": 10 }
```

- **Reglas:** si el fichero está mal escrito, el servidor no arranca y dice qué falla, sin mostrar tus términos sensibles.
- 🧪 **Lo pruebas tú:**
    1. Arranca la app y abre `config.json` con el Bloc de notas.
    2. Añade un término entre comillas y reinicia.

    ➜ La app arranca y tu término sigue ahí.
- 📁 **Archivos:** `server/src/server/`, `server/tests/`.
- ☑️ **Hecho:** [x] (punto de control en «funciona bien», 2026-12-24)

### Paso 5: documentos al día

**Qué pasa:** `SPEC.md`, `ARCHITECTURE.md` (rutas nuevas) y `BRAND.md` (título desplegable), con su fecha y `Sustituye a:`; `BACKLOG.md` y `ROADMAP.md` con el estado. Van en el commit de este tramo.

- 🧪 **Lo pruebas tú:** lo revisas en la PR.
- 📁 **Archivos:** `docs/`.
- ☑️ **Hecho:** [x] (2026-12-24; lo revisa Vanesa en la PR)

## 3️⃣ Más información y cosas a tener en cuenta

Debajo: suposiciones, criterios, documentos de revisión, riesgos y registro.

### Suposiciones que quiero que veas antes de aprobar

1. La lista muestra las carpetas que tienen `guion.md`, con su nombre tal cual y en orden alfabético.
2. Un nombre de carpeta solo admite letras sin tilde, números, guion y guion bajo, como hasta ahora. `soft skills`, con espacio, no saldría.
3. Cambiar de guion recarga la página con la nueva dirección: así no quedan restos del anterior (búsqueda, lectura en voz alta, deshacer).
4. **Hay pruebas existentes que esperan `demo` por defecto** (`web/src/App.test.ts`). La regla cambia, así que aprobar el plan incluye actualizarlas.
5. Los tres textos son texto simple, sin formato. No tienen copias fechadas, que son solo del guion.
6. Dos pestañas del navegador con el mismo texto se protegen como el guion: la antigua no pisa a la nueva.
7. La configuración se edita en el fichero; la incidencia no pide pantalla.
8. Los guiones siguen siendo «entrevistas» por dentro (`?entrevista=`): no se renombra nada.

### Criterios de aceptación y cómo se comprueba cada uno

| Criterio | Cómo se comprueba | Hecho |
|---|---|---|
| Cambiar de guion desde el título (nuevo) | Pruebas de servidor (lista) y de interfaz (abrir, elegir, guardar antes, fallo al guardar, teclado). Punto de control del paso 1 | [ ] |
| Pegar texto en Contexto, CV y Oferta (#10, punto 1) | Prueba de interfaz y punto de control del paso 3 | [ ] |
| Los textos sobreviven al reinicio (#10, punto 2) | Prueba de servidor con una aplicación nueva sobre la misma carpeta; punto de control del paso 3 | [ ] |
| `config.json` con sus tres partes (#10, punto 3) | Pruebas de servidor: se crea, no se pisa y se rechaza si es inválido. Punto de control del paso 4 | [ ] |

### Documentos de revisión de la historia

| Documento | Ruta | Estado |
|---|---|---|
| Revisión crítica | `docs/review/h9-revision-critica.md` | hecha: 4 problemas, 3 resueltos y 1 aplazado al backlog |
| Revisión de código (informe de `review-code`) | `docs/review/h9-revision-codigo.md` y `h9-revision-codigo-tramo-3.md` | hecha: 6 y 5 hallazgos, todos arreglados |
| Revisión manual | `docs/review/h9-revision-manual.md` | hecha: 8 de 8 bien; la 8, opcional, sin hacer |

> La historia guarda datos personales, así que la revisión de código es obligatoria.

### Qué podría hacerlo más grande de lo que parece

- **Estimación:** el backlog dice 2 h y no cuenta el cambio de guion. H8 también decía 2 h y fueron 11,5.
- **Tamaño de la PR:** seguramente pase de las 400 líneas recomendadas. Si ocurre, propongo una PR para el tramo 1 y otra para los tramos 2 y 3.
- **Guardar antes de cambiar:** es la parte delicada, porque un fallo ahí perdería texto (P5, `CONSTITUTION.md`).

### Registro

- 2026-12-24 · Vanesa prueba los últimos arreglos («todo bien») y aprueba el commit.
- 2026-12-24 · Revisión crítica y revisión de código del tramo 3: 7 problemas distintos. Vanesa aprueba arreglar 6 y dejar en el backlog el falso «cambió en otra pestaña». Informe final y horas, hechos.
- 2026-12-24 · Paso 5 hecho: `SPEC.md` (Flujos 7 y 8, pantallas e inventario), `ARCHITECTURE.md` (contrato, `config.json` y carpetas), `BRAND.md` (excepción de los iconos, título y pestañas), `BACKLOG.md`, `ROADMAP.md` y `README.md`, que aún decía que la app solo lee `guion.md`.
- 2026-12-24 · Punto de control del paso 4: «funciona bien».
- 2026-12-24 · Paso 4 construido, pendiente de tu punto de control: el servidor crea `config.json` si no existe, nunca lo reescribe y no arranca si está mal, sin mostrar los términos (`app_config.py`). Un ajuste con el nombre mal escrito también se rechaza, para que un término sensible no quede ignorado sin avisar; si falta un ajuste, vale el inicial.
- 2026-12-24 · Vanesa pide adelantar el README visual (previsto en H13). Propuesta: rama y PR propias.
- 2026-12-24 · Tramo 2 publicado: commit `dbef636`, CI en verde.
- 2026-12-24 · Vanesa prueba los arreglos de la revisión (4 pruebas): «todo está bien». La guía de revisión manual queda rellena con esas 4 y los dos puntos de control. Aprueba el commit del tramo 2.
- 2026-12-24 · Revisión de código de los tramos 1 y 2 por un agente nuevo: 0 graves, 2 medios y 4 leves. Vanesa aprueba arreglarlos. Declarados `@tiptap/extension-bold` y `@tiptap/extension-italic` 3.35.2, que ya estaban instalados. El límite del guion vacío anotado en el paso 3 ya no existe.
- 2026-12-24 · Punto de control del paso 3: «funciona bien». Pedido por Vanesa: Resaltar, Enlazar y Borrar pieza pasan a ser iconos para que la barra ocupe menos. El nombre sale al pasar el ratón y lo lee el lector de pantalla. `BRAND.md` pide texto junto a los iconos: la excepción se anota en el paso 5.
- 2026-12-24 · Paso 3 construido, pendiente de tu punto de control: botón «Contexto» en la barra y pestañas Contexto, CV y Oferta encima del guion, que sigue abierto debajo y no pierde ni su posición ni lo que esté sin guardar. Si un texto no se puede guardar, el aviso se ve también desde el guion; cambiar de guion o cerrar la página tiene en cuenta los cuatro textos. 11 pruebas nuevas. Probado en un navegador real con datos inventados, a 1100 y 480 px, parando y arrancando el servidor. Límite: el botón no sale si el guion está vacío, porque ahí no hay barra.
- 2026-12-24 · Paso 2 hecho: `GET` y `PUT /api/entrevistas/:id/{contexto,cv,oferta}` (`context_store.py`). La escritura segura del guion es ahora una función común. El `GET` no está en `ARCHITECTURE.md`: se añade en el paso 5. 12 pruebas nuevas.
- 2026-12-24 · Tramo 1 publicado: commit `2311ba5`, PR #33 en borrador. Vanesa decide seguir en la misma PR aunque pase de 400 líneas.
- 2026-12-24 · Pedido por Vanesa: el código se queda como se escribe. Los `==` de un texto normal se guardan como `\=\=` y ya no se abren como resaltado (`web/src/editor/literalEquals.ts`). Solo se enlaza solo lo que empieza por `http://`, `https://` o `www.` y los correos, no `main.py` ni `s.id`. Los 13 enlaces automáticos que ya estaban guardados se quitaron de `backend`, con copia previa. Pruebas nuevas en `markdownRoundTrip.test.ts`.
- 2026-12-24 · Fallo encontrado por Vanesa: al escribir `__init__.py` el editor quitaba los `__` y lo ponía en negrita. Ahora solo `**` y `*` dan formato al escribir o pegar; los guiones bajos se quedan como texto. 4 pruebas nuevas.
- 2026-12-24 · Fallo encontrado por Vanesa, anterior a H9 (H7): cada vez que se abría y guardaba un resaltado que no fuera azul se multiplicaban las `\` y se rompían los enlaces y formatos de dentro. Además, un resaltado azul con un `=` dentro se perdía al reabrir. Arreglado en `web/src/editor/` (`htmlMarks.ts`, `editorExtensions.ts`), con 5 pruebas nuevas.
- 2026-12-24 · Ajuste del menú del título pedido por Vanesa: separación entre opciones y un solo resaltado (antes se pintaban a la vez la del teclado y la del ratón). 1 prueba nueva.
- 2026-12-24 · Punto de control del paso 1: «funciona bien». Tramo 1 listo para commit.
- 2026-12-24 · Paso 1 hecho: `GET /api/entrevistas` lista los guiones; el título los despliega (clic, ↑/↓, Enter, Esc, clic fuera); antes de cambiar guarda lo pendiente y, si no puede, no cambia y lo dice; sin `?entrevista=` abre el último o el primero de la lista. Pruebas nuevas: 5 de servidor y 12 de interfaz. Las pruebas que ya había no cambian lo que comprueban: `testSetup.ts` pone `demo` como último guion abierto y una prueba de `App.test.ts` cambia de nombre. Probado también en un navegador real con datos inventados, a 1100 y 480 px. La lista se pide al abrirla, así que no hace falta recargar para ver una carpeta nueva.
- 2026-12-24 · Visto de paso, sin tocar: a 480 px la barra de abajo (`FLOTA ESTELAR / LCARS`) sobresale 10 px. Ya estaba así.
- 2026-12-24 · Plan aprobado: decisiones 1 A, 2 A y 3 A.
- 2026-12-23 · PR #32 (H8) fusionada. Rama `historia/h9-contexto-y-configuracion` creada desde `main` (`bd05575`), con los cambios de `CLAUDE.md` y `README.md` sin commit. Plan escrito, pendiente de aprobación.
