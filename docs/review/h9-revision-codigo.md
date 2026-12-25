# Revisión de código: H9 (cambiar de guion, contexto/CV/oferta y editor)

**Qué se revisó:** `git diff origin/main` de la rama `historia/h9-contexto-y-configuracion`, con lo que está sin commit, y los ficheros nuevos sin seguimiento.
**Contra qué:** los criterios de aceptación del encargo, `CONSTITUTION.md`, `ARCHITECTURE.md` (sobre todo las secciones 4, 5, 7 y 8) y `SPEC.md`.

Los números de línea son los del código sin los comentarios `REVIEW CLAUDE`.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 4     ·     Sospechas sin confirmar: 0
```

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · Un título con `==` se ve como `\=\=` en el esquema y la búsqueda no lo encuentra

**Qué pasa:** al guardar, `==` se escribe `\=\=` también en los títulos, y el servidor devuelve el título con las barras.

```
título «Comparar a == b» → se guarda cualquier cambio → esquema: «Comparar a \=\= b»
```

- 📍 **Dónde:** `web/src/editor/literalEquals.ts:30`; se ve por `server/src/server/script_store.py:87` (`derive_pieces`)
- ⚠️ **Por qué importa:** antes del cambio se veía y se encontraba bien. También les pasa a los títulos que ya tenían `==`, en cuanto se guarda cualquier cambio del guion. El texto no se pierde.
- 🧪 **Cómo lo pruebas tú:**
    1. Pon a una pieza el título «Comparar a == b» y espera «Guardado».
    2. Mira el esquema y busca `a == b`.

    ➜ Si falla ves: `\=\=` en el esquema y ninguna pieza encontrada (si no está también en el texto). Si está bien ves: el título tal cual, y la pieza encontrada.
- 🤖 **Prueba automática:** reproducido con pruebas temporales ya borradas. Para repetirlo: abrir `## 2 Comparar a == b` con `editorExtensions()` y mirar `getMarkdown()`; pasar el resultado a `derive_pieces` y a `searchPieces` con «a == b» (antes 1 resultado, ahora 0).
- 🔧 **Estado:** arreglado (2026-12-24): el servidor quita los escapes al sacar el título; vale también para `__init__`. 5 pruebas

### #2 · 🟠 MEDIUM · Con un guion vacío no se puede abrir Contexto, CV y oferta

**Qué pasa:** el botón «Contexto» está en la barra, y la barra no se pinta si `guion.md` está vacío.

- 📍 **Dónde:** `web/src/App.vue:211-212`
- ⚠️ **Por qué importa:** la carpeta nueva sale en la lista y se abre, pero no se puede pegar la oferta antes de tener guion. Que un guion vacío no se pueda editar ya ocurría antes; lo nuevo es que Contexto hereda ese límite.
- 🧪 **Cómo lo pruebas tú:**
    1. Crea en la carpeta de datos una carpeta de prueba con un `guion.md` vacío.
    2. Elígela en el título.

    ➜ Si falla ves: «Aún no hay guion» y ningún botón «Contexto». Si está bien ves: el botón.
- 🤖 **Prueba automática:** reproducido montando `App` con un guion `""`: `[data-testid=open-context]` no existe (prueba temporal ya borrada). El servidor sí lista esa carpeta.
- 🔧 **Estado:** arreglado (2026-12-24): el botón «Contexto» sale también con el guion vacío. 1 prueba

### #3 · 🟡 LOW · Una carga repetida que falla tarde esconde el texto y «Reintentar» se queda en «Cargando…»

**Qué pasa:** abrir, volver y abrir otra vez con el servidor lento lanza dos cargas. Si la primera llega y la segunda falla, desaparece el cuadro con lo escrito.

- 📍 **Dónde:** `web/src/context/useContextTexts.ts:70` (y la salida sin volver a `ready`, en el `if (savers.has(name))` de la misma función)
- ⚠️ **Por qué importa:** parece que el texto se ha perdido. Sigue en memoria y se guarda solo, pero no se ve hasta recargar.
- 🧪 **Cómo lo pruebas tú:** no es práctico a mano: hace falta que una petición tarde y la otra falle.
- 🤖 **Prueba automática:** reproducido con dos `GET` de `cv` retenidos: el primero responde 200, se escribe, el segundo responde 500; el cuadro desaparece y tras «Reintentar» queda «Cargando…» (prueba temporal ya borrada).
- 🔧 **Estado:** arreglado (2026-12-24): un texto que ya se está cargando no se vuelve a pedir. 1 prueba

### #4 · 🟡 LOW · Con un texto desactualizado, el aviso pide esperar a un «Guardado» que no llegará

**Qué pasa:** tras un conflicto (409) el guardado se para del todo, pero al cambiar de guion el aviso dice «Cuando ponga «Guardado», vuelve a elegir…».

- 📍 **Dónde:** `web/src/interviews/useInterviewSwitch.ts:37`
- ⚠️ **Por qué importa:** esperar no sirve. El aviso fijo de arriba sí explica que hay que copiar y recargar, por eso es LOW.
- 🧪 **Cómo lo pruebas tú:**
    1. Abre el mismo guion en dos pestañas y abre Contexto en las dos.
    2. Escribe en la primera y espera «Guardado»; escribe en la segunda.
    3. En la segunda, elige otro guion en el título.

    ➜ Si falla ves: el aviso que pide esperar a «Guardado». Si está bien ves: que copies el texto y recargues.
- 🤖 **Prueba automática:** reproducido con un `PUT` que responde 409 (prueba temporal ya borrada).
- 🔧 **Estado:** arreglado (2026-12-24): tras un conflicto, el aviso dice que copies el texto y recargues. 1 prueba

### #5 · 🟡 LOW · Leer y guardar los textos repite lo que ya hace `api/script.ts`

**Qué pasa:** el límite de 5 s, el `PUT` y el paso de 409 a `SaveConflict` están copiados. También el aviso al salir de la página.

- 📍 **Dónde:** `web/src/context/contextTexts.ts:13-48` y `web/src/context/useContextTexts.ts` (`warnBeforeLeaving`)
- ⚠️ **Por qué importa:** si se cambia uno de los dos guardados, el otro puede quedar distinto.
- 🧪 **Cómo lo pruebas tú:** no se puede probar a mano: es mantenimiento. Se ve comparando con `web/src/api/script.ts` y `web/src/api/useScript.ts`.
- 🤖 **Prueba automática:** no disponible, por el mismo motivo.
- 🔧 **Estado:** arreglado (2026-12-24): `api/http.ts` y `shared/useLeaveWarning.ts`, comunes a los dos guardados

### #6 · 🟡 LOW · Arquitectura y `package.json` no recogen lo nuevo

**Qué pasa:** faltan en la tabla de contratos `GET /api/entrevistas` y `GET /api/entrevistas/:id/{cv,oferta,contexto}`, y en la lista de carpetas `interviews/` y `context/`. Además, el editor importa `@tiptap/extension-bold` y `@tiptap/extension-italic`, que no están declarados en `web/package.json`.

- 📍 **Dónde:** `docs/ARCHITECTURE.md:73-81` y sección 8; `web/package.json:16-24`; `web/src/editor/editorExtensions.ts:2-10`. Sin comentario en esos ficheros: solo aquí.
- ⚠️ **Por qué importa:** la arquitectura es la referencia del contrato. Los dos paquetes solo funcionan porque los trae `starter-kit`; ya pasaba con `extension-paragraph`.
- 🧪 **Cómo lo pruebas tú:** busca `interviews/` en `docs/ARCHITECTURE.md` y `extension-bold` en `web/package.json`: no salen.
- 🤖 **Prueba automática:** no disponible: es documentación y configuración.
- 🔧 **Estado:** arreglado (2026-12-24): los dos paquetes están declarados en `package.json`, y `ARCHITECTURE.md` recoge las rutas y las carpetas

## 2️⃣ Confianza

- ✅ **Verificados:** #1, #2, #3 y #4 reproducidos con pruebas; #5 y #6 leyendo el código y los documentos.
- ❓ **Sospechas sin confirmar:** ninguna.
- ✔️ **Pruebas del proyecto:** 346 de la interfaz y 120 del servidor en verde (1 saltada); `vue-tsc` y ESLint sin avisos.
- 🗑️ **Descartado:**
    - **Guardar y reabrir el Markdown:** 2.500 párrafos al azar con resaltados, enlaces y formato. Fallan 27; con el editor de `origin/main` fallaban 563, incluidos esos 27. Los que quedan son combinaciones raras de signos pegados a negrita, cursiva o resaltado.
    - **`__init__.py` sin escapar en un fichero escrito a mano:** se abre en negrita porque así lo define Markdown, y ya pasaba. Escrito o pegado en la app se conserva.
    - **Resaltado que contiene código con `==` dentro:** no se reconoce y pasa a texto. El editor no genera esa forma, porque parte el resaltado alrededor del código.
    - **Direcciones web y correos sueltos:** al abrir y guardar se escriben como `[dirección](dirección)`. Ya pasaba.
    - **409 falso si un guardado tarda más de 5 s pero sí llegó a escribirse:** es del guardado que ya existía.
    - **Seguridad:** nombres de entrevista fuera de la carpeta, enlaces de Windows hacia fuera y nombres de texto no permitidos se rechazan.
    - **Lista de guiones muy larga:** las flechas no desplazan la lista; solo se nota con más guiones de los que caben en pantalla.

## 3️⃣ No revisado

- Aspecto en un navegador real y lector de pantalla: solo pruebas en jsdom y lectura del código.
- `config.json`: aún no está construido.
- El contenido de los cambios de `CLAUDE.md` y `docs/ROADMAP.md`, y `docs/review/h9-revision-manual.md`: no se abrieron, para no leer explicaciones de quien construyó.

Ficheros abiertos: skill `review-code` (`SKILL.md`, `references/analysis-checklist.md`, `references/comment-format.md`, `references/scope-and-quality-bar.md`, `assets/review-comment.template.md`, `assets/summary-report.template.md`); `docs/CONSTITUTION.md`, `docs/ARCHITECTURE.md` (parcial), `docs/SPEC.md` (parcial), `README.md` (solo su diff); `server/src/server/app.py`, `server/src/server/script_store.py`, `server/src/server/context_store.py`, `server/tests/test_context.py`, `server/tests/test_interview_list.py`; `web/package.json`, `web/vite.config.ts`; en `web/src/`: `App.vue`, `App.test.ts` (solo su diff), `testSetup.ts`, `api/save.ts`, `api/script.ts`, `api/useScript.ts`, `context/ContextNotices.vue`, `context/ContextView.vue`, `context/contextTexts.ts`, `context/useContextTexts.ts`, `context/context.test.ts`, `editor/editorExtensions.ts`, `editor/htmlMarks.ts`, `editor/literalEquals.ts`, `editor/highlightColors.ts`, `editor/pieceHeading.ts`, `editor/pieceMarks.ts`, `editor/ScriptDocument.vue`, `editor/markdownRoundTrip.test.ts`, `editor/formatButtons.test.ts` (solo su diff), `interview/useInterviewMode.ts`, `interviews/InterviewTitle.vue`, `interviews/interviews.ts`, `interviews/openInterview.ts`, `interviews/useInterviewSwitch.ts`, `interviews/interviewSwitch.test.ts`, `layout/AppNotices.vue`, `layout/AppToolbar.vue`, `links/PiecePicker.vue`, `links/useLinks.ts`, `outline/ScriptOutline.vue`, `outline/useOutlineNavigation.ts`, `pieces/pieces.ts`, `pieces/usePieceActions.ts`, `read-aloud/useReadAloud.ts`, `search/search.ts`, `search/useSearch.ts`, `shared/style.css` (parcial), `shared/ToolIcon.vue`, `shared/useDismiss.ts`; en `web/node_modules/@tiptap/`: `extension-link/src/link.ts` (parcial), `extension-link/src/helpers/pasteHandler.ts`, `extension-highlight/src/highlight.ts` (parcial).
