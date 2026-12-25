# Revisión de código: H9, tramo 3 (`config.json`, documentos y arreglos de la revisión anterior)

Fecha: 2026-12-24

**Qué se revisó:** los cambios sin commit (menos `PLAN-ACTUAL.md` y `docs/review/`), `app_config.py` y su prueba, y lo que cambió frente a `origin/main` en los ficheros de la interfaz indicados y en `derive_pieces`.
**Contra qué:** los criterios de aceptación de H9 recibidos, `CONSTITUTION.md` y `ARCHITECTURE.md` (secciones 4, 5, 7 y 8).

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 1     🟡 LOW: 4     ·     Sospechas sin confirmar: 0
```

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · Un título con `&` o `<` sale con códigos en el esquema

**Qué pasa:** el arreglo de los títulos quita las barras (`\=`), pero no los códigos `&amp;`, `&lt;` y `&gt;`, que el editor también escribe al guardar.

```
Título «R&D» → se guarda «R&amp;D» → el esquema muestra «R&amp;D» (debería mostrar «R&D»)
```

- 📍 **Dónde:** `server/src/server/script_store.py`, `derive_pieces`, línea de `_ESCAPE.sub` (comentario #1 en la 89)
- ⚠️ **Por qué importa:** incumple «los títulos de pieza se ven sin escapes de Markdown», y buscar `R&D` no encuentra la pieza por su título. El guion no se daña: al abrirlo, el texto se ve bien. El fallo ya existía en `main`; se incluye porque el arreglo de este tramo lo deja a medias.
- 🧪 **Cómo lo pruebas tú:**
    1. Cambia el título de una pieza a `R&D` y espera a «Guardado».
    2. Mira el esquema y busca `R&D`.

    ➜ Si falla ves: `R&amp;D` en el esquema y la búsqueda no encuentra la pieza por su título. Si está bien ves: `R&D` en los dos sitios.
- 🤖 **Prueba automática:** reproducido con pruebas temporales ya borradas: el editor guarda `## 7 R&amp;D`, `derive_pieces("## 7 Q&amp;A")` devuelve `Q&amp;A` y `searchPieces` con `R&D` devuelve una lista vacía. Para repetirlo, añade `(r"## 1 Q&amp;A", "Q&A")` a `test_titles_are_given_without_markdown_escapes`.
- 🔧 **Estado:** arreglado (2026-12-24): el título deshace también `&lt;`, `&gt;` y `&amp;`. 2 pruebas

### #2 · 🟡 LOW · Un ajuste repetido en `config.json` se ignora sin avisar

**Qué pasa:** si `sensitive_terms` aparece dos veces, el servidor arranca y usa solo la última; los términos de la primera se pierden en silencio.

- 📍 **Dónde:** `server/src/server/app_config.py`, `load_app_config`, línea de `json.loads` (comentario #2 en la 60)
- ⚠️ **Por qué importa:** `ARCHITECTURE.md` (sección 4) dice que se para el arranque para no «creer que un término está protegido sin estarlo», y este caso se escapa. Hoy no tiene efecto porque nada usa los términos; lo tendrá en H10.
- 🧪 **Cómo lo pruebas tú:** con una carpeta de datos de prueba, no la tuya:
    1. Escribe `{"sensitive_terms": ["Secreto"], "sensitive_terms": []}` en su `config.json`.
    2. Arranca el servidor.

    ➜ Si falla ves: arranca con normalidad. Si está bien ves: no arranca y dice que hay un ajuste repetido.
- 🤖 **Prueba automática:** reproducido con un script temporal fuera del repo: ese contenido da `sensitive_terms=[]` sin error.
- 🔧 **Estado:** arreglado (2026-12-24): el servidor no arranca y dice que hay un ajuste repetido. 1 prueba

### #3 · 🟡 LOW · La lista de «Enlazar» reaparece al volver de Contexto

**Qué pasa:** abrir Contexto cierra el menú del enlace, pero no la lista de piezas. Solo ocurre con el teclado, porque un clic fuera ya la cierra.

- 📍 **Dónde:** `web/src/App.vue`, `showContext` (comentario #3 en la 180)
- ⚠️ **Por qué importa:** al volver sale una lista que nadie ha pedido. No se pierde texto y Esc la cierra.
- 🧪 **Cómo lo pruebas tú:**
    1. Selecciona una palabra y pulsa Ctrl+K.
    2. Pulsa Tab hasta «Contexto» y Enter.
    3. Pulsa «Volver al guion».

    ➜ Si falla ves: la lista de piezas abierta. Si está bien ves: solo el guion.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: clic simulado en `link`, `open-context` y `context-close`; `piece-picker` sigue en pantalla. El recorrido con Tab se dedujo del código, no se probó en un navegador.
- 🔧 **Estado:** arreglado (2026-12-24): abrir Contexto cierra también la lista. 1 prueba

### #4 · 🟡 LOW · La spec dice que `__texto__` se queda como texto, y al abrir un fichero no es así

**Qué pasa:** es cierto al escribir en la app. Si `guion.md` ya trae `__init__.py` sin barras, la app lo abre como **init**.py y lo guarda así en el siguiente guardado.

- 📍 **Dónde:** `docs/SPEC.md:149` (y el resumen del cambio, en la línea 4)
- ⚠️ **Por qué importa:** `README.md` pide crear `guion.md` a mano, y el motivo del cambio son los guiones con código: quien lo prepare fuera perderá los guiones bajos. El comportamiento es anterior; lo nuevo es la frase, que no pone el límite.
- 🧪 **Cómo lo pruebas tú:**
    1. En una carpeta de prueba, crea `guion.md` con `## 1 Uno` y, debajo, `El fichero __init__.py manda`.
    2. Ábrelo en la app.

    ➜ Si falla ves: «init» en negrita y sin guiones bajos. Si se acepta así, la spec debe decir que vale para lo que se escribe en la app y que en el fichero hay que poner `\_\_init\_\_.py`.
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada, que abre ese texto con `editorExtensions()`.
- 🔧 **Estado:** arreglado (2026-12-24) en el código: `__texto__` y `_texto_` se quedan como texto también al abrir el fichero, y la spec lo dice. 2 pruebas

### #5 · 🟡 LOW · El README promete más detalle del que da el error de `config.json`

**Qué pasa:** el README dice que la app «dice en qué línea o ajuste está» el error. Con un ajuste mal escrito, el mensaje solo dice que hay uno desconocido y lista los válidos; si el fichero no es UTF-8, tampoco dice dónde.

- 📍 **Dónde:** `README.md:63`; el mensaje sale de `_explain`, en `server/src/server/app_config.py`
- ⚠️ **Por qué importa:** quien escriba `sensitive_term` buscará una línea que el mensaje no da. Ocultar el nombre es correcto, porque podría ser un término sensible: lo que hay que ajustar es el texto del README.
- 🧪 **Cómo lo pruebas tú:** con una carpeta de datos de prueba:
    1. Escribe `{"sensitive_term": []}` en `config.json`.
    2. Arranca el servidor.

    ➜ Ves: `there is an unknown setting (valid ones: …)`, sin línea ni nombre.
- 🤖 **Prueba automática:** `test_app_config.py` ya comprueba ese mensaje (`unknown setting`).
- 🔧 **Estado:** arreglado (2026-12-24): el README dice que la app «dice qué falla, sin mostrar tus palabras»

## 2️⃣ Confianza

- ✅ **Verificados:** #1, #2, #3, #4 y #5, con la salvedad del Tab en #3.
- ❓ **Sospechas sin confirmar:** ninguna.
- 👍 **Criterios que se cumplen:** `config.json` se crea con los valores pedidos, no se reescribe y sus errores no muestran los términos; el guion vacío permite abrir Contexto; un texto que se está cargando no se pide dos veces; tras un 409, el aviso pide copiar y recargar.
- 🧪 **Pruebas ejecutadas:** servidor, 141 pasan y 1 se salta; interfaz (`src/context`, `src/interviews` y `src/api`), 49 pasan.
- 🗑️ **Descartado:**
    - Un número de más de 4.300 cifras o miles de corchetes en `config.json` paran el arranque con un error sin explicar: no es un caso real.
    - `cost_limit_eur: 3` sin `cost_warning_eur` se rechaza porque el aviso inicial es 5: es coherente con «si falta un ajuste, vale el inicial».
    - Dentro de código entre comillas invertidas, un título pierde las barras que sí son texto: demasiado raro.

## 3️⃣ No revisado

- La app en un navegador real: no se usaron los puertos 5173 y 8000.
- La PR #33 que citan `ROADMAP.md` y `BACKLOG.md`: `gh` no está instalado, así que no se comprobó que exista.
- `npm run check` completo y el resto del commit anterior (reglas del editor, `context_store.py`, estilos): se leyeron como contexto, no se revisaron.

Ficheros abiertos: enteros, `server/src/server/app.py`, `app_config.py`, `config.py`, `context_store.py`, `main.py`, `script_store.py`, `seed_example.py`; `server/tests/test_app_config.py`; `scripts/dev.mjs`; `web/src/api/save.ts`, `web/src/api/useScript.ts`; `web/src/context/ContextNotices.vue`, `ContextView.vue`, `contextTexts.ts`; `web/src/interviews/InterviewTitle.vue`, `interviews.ts`, `openInterview.ts`; `web/src/editor/literalEquals.ts`, `pieceHeading.ts`; `web/src/interview/useInterviewMode.ts`; `web/src/layout/AppNotices.vue`, `AppBottomBar.vue`; `web/src/links/PiecePicker.vue`, `useLinks.ts`; `web/src/pieces/pieces.ts`; `web/src/shared/useDismiss.ts`; `README.md`; `docs/CONSTITUTION.md`. En parte o solo su diff, `web/src/App.vue`, `web/src/layout/AppToolbar.vue`, `web/src/api/http.ts`, `web/src/api/script.ts`, `web/src/context/ContextButton.vue`, `web/src/context/useContextTexts.ts`, `web/src/context/context.test.ts`, `web/src/interviews/useInterviewSwitch.ts`, `web/src/interviews/interviewSwitch.test.ts`, `web/src/shared/ToolIcon.vue`, `web/src/shared/useLeaveWarning.ts`, `web/src/shared/style.css`, `web/src/editor/editorExtensions.ts`, `web/src/editor/htmlMarks.ts`, `web/src/editor/markdownRoundTrip.test.ts`, `web/src/search/search.ts`, `web/src/search/useSearch.ts`, `web/package.json`, `server/tests/test_script_store.py`, `docs/ARCHITECTURE.md`, `docs/SPEC.md`, `docs/BRAND.md`, `docs/BACKLOG.md`, `docs/ROADMAP.md`. De la skill `review-code`, `SKILL.md`, sus tres referencias y sus dos plantillas.
