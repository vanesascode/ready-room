# Revisión crítica: H9 Contexto, configuración y cambio de guion

Fecha: 2026-12-24 · Historia: H9 Contexto, configuración y cambio de guion (#10) · Diff: rama `historia/h9-contexto-y-configuracion` (commits y cambios sin commit) · Contestada por: agente juez nuevo, Claude Opus 5.6 (`claude-opus-5-6`) · Revisión de código: hecha, ver `h9-revision-codigo.md` y `h9-revision-codigo-tramo-3.md`

**Pruebas que ejecuté:** `npm run check` ➜ `All 9 checks passed.` · interfaz: `349 passed` · servidor: `141 passed, 1 skipped`.

**Problemas encontrados: 4.** Una clave repetida en `config.json` deja términos sin proteger (pregunta 4), un aviso que culpa al servidor cuando no es él (pregunta 4), `__init__` escrito a mano en `guion.md` pierde los guiones bajos (pregunta 7) y un falso «cambió en otra pestaña» (pregunta 7).

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité** (deducido del código; yo no lo construí):
  - `server/src/server/script_store.py` · un almacén es el único que toca sus ficheros: comprueba la huella y escribe de forma segura. `context_store.py` reutiliza esas funciones, no las copia.
  - `server/src/server/config.py` · si la configuración está mal, lanza `ConfigError` y el servidor no arranca. `app_config.py` hace lo mismo.
  - `web/src/api/save.ts` · el guardado automático del guion. `useContextTexts.ts:54-63` crea uno por cada texto.
  - Una carpeta por funcionalidad (`ARCHITECTURE.md`, sección 8): `context/` e `interviews/`, con la lógica en `useAlgo.ts` y lo visible en `.vue`.
- **Patrón nuevo (y por qué):**
  - Un fichero de ajustes validado con Pydantic (`app_config.py:15`), porque hasta ahora solo había una variable de entorno.
  - Un carácter interno que sustituye a `==` al guardar (`literalEquals.ts:4`), para que el código con `==` no se convierta en resaltado.
- **Dos detalles, sin fallo:**
  - `context_store` usa errores con nombre de guion: un CV ilegible devuelve «Script file is not valid UTF-8».
  - `api/useScript.ts:3-8` importa de `interviews/`, y `interviews/` importa de `api/`: las dos carpetas dependen una de otra.

### 2. ¿Cambió más de lo pedido?

**Servidor**
- `server/src/server/app.py` · modificado · rutas de lista, lectura y guardado de textos; carga `config.json` al arrancar.
- `server/src/server/script_store.py` · modificado · lista los guiones y comparte la lectura y la escritura segura.
- `server/src/server/context_store.py` · nuevo · lee y guarda contexto, CV y oferta.
- `server/src/server/app_config.py` · nuevo · crea, lee y valida `config.json`.
- `server/tests/test_context.py`, `test_interview_list.py`, `test_app_config.py` · nuevos; `test_script_store.py` · modificado · pruebas.

**Interfaz**
- `web/src/interviews/` · nueva · título desplegable, último guion abierto y cambio de guion.
- `web/src/context/` · nueva · botón, pestañas, avisos y guardado de los tres textos.
- `web/src/api/http.ts` · nuevo · pedir y enviar JSON; `script.ts`, `save.ts` y `useScript.ts` · modificados · lo usan y sirven también para los textos.
- `web/src/shared/useLeaveWarning.ts` · nuevo · aviso al cerrar con cambios sin guardar.
- `web/src/App.vue`, `layout/AppToolbar.vue`, `shared/style.css` · modificados · unen y pintan lo anterior.
- `web/src/App.test.ts`, `testSetup.ts` · modificados · ya no se abre `demo` por defecto (previsto en el plan).

**Documentos**
- `README.md`, `CLAUDE.md`, `SPEC.md`, `ARCHITECTURE.md`, `BRAND.md`, `BACKLOG.md`, `ROADMAP.md` · modificados · al día con H9.

**Fuera de lo pedido:** dos cosas que no están en los pasos del plan. `SPEC.md` y `BRAND.md` las recogen como decisiones de Vanesa durante H9.
- Iconos en la barra: `shared/ToolIcon.vue` y `AppToolbar.vue`.
- Arreglos del editor para guiones con código: `editor/htmlMarks.ts`, `literalEquals.ts`, `editorExtensions.ts` y sus pruebas. Añaden dos dependencias directas (`@tiptap/extension-bold` y `extension-italic`), aunque el plan decía «Instalaciones: ninguna».

**Duplicados o lógica mezclada:** pequeños.
- Mover la selección con ↑/↓ y Enter está en `InterviewTitle.vue:35-56` y en `PiecePicker.vue`.
- Los textos «Guardando…» y «Guardado» están en `ContextView.vue:29-35` y en `AppToolbar.vue:46-51`.

### 3. ¿Qué alternativas descartó y por qué?

Las tres primeras constan en el plan con la elección de Vanesa; el resto, en el plan o en la arquitectura.

- Abrir siempre el primer guion → se abre el último usado, para seguir donde estabas.
- Entrar al contexto desde el menú del título → botón en la barra: siempre a la vista, y el menú queda solo para cambiar de guion.
- Un CV y una oferta compartidos → cada guion los suyos, para poder preparar ofertas distintas.
- Cambiar de guion sin recargar → se recarga, para no dejar restos (búsqueda, lectura, deshacer).
- Ignorar un `config.json` inválido → el servidor no arranca: si no, creerías protegido un término que no lo está.
- Pantalla para la configuración → se edita el fichero; la incidencia no la pide.
- Por qué se usó un carácter interno para `==` y no otra técnica: no lo sé, no está escrito en lo que leí.

### 4. ¿Hay casos límite probados?

Con **[juez]** marco lo que probé con scripts temporales y datos inventados, ya borrados.

- **Entrada vacía:**
  - Texto nunca guardado: `test_a_text_that_was_never_saved_is_empty` ➜ pasa. [juez] ➜ `200 ''` y no crea el fichero.
  - Vaciar un texto: `test_a_text_can_be_emptied` ➜ pasa.
  - Carpeta sin guiones: `test_a_data_folder_without_interviews_gives_an_empty_list` ➜ pasa.
  - `config.json` vacío [juez] ➜ `config.json is not valid JSON: Expecting value (line 1, column 1)`.
- **Datos corruptos:**
  - `uv run pytest tests/test_app_config.py` ➜ `17 passed`: incluye 13 ficheros mal escritos; en todos el servidor no arranca y el término secreto no sale en el mensaje.
  - Coma de más [juez] ➜ `Illegal trailing comma before end of array (line 1, column 31)`.
  - Fichero no UTF-8 [juez] ➜ `config.json is not valid UTF-8`.
- **Fallo de red o timeout:**
  - Red caída al guardar [juez] ➜ `No se puede guardar «Contexto». Tu texto sigue aquí; reintentando.`, y el texto sigue en pantalla. Al volver la red ➜ `Guardado`, sin aviso.
  - Fallo al guardar antes de cambiar de guion: `switching script with an unsaved text: server 500, switches 0 times` ➜ pasa.
- **Permisos insuficientes o disco lleno:** `test_a_write_failure_is_reported_and_the_text_is_left_whole` ➜ pasa: 500 sin permiso, 507 sin espacio, y el texto anterior queda entero. No hay usuarios ni roles que probar.

⚠️ Problema: una clave repetida en `config.json` se acepta sin avisar y gana la última (`server/src/server/app_config.py:60`). Los términos sensibles de la primera se pierden y la app arranca. Es justo lo que `ARCHITECTURE.md`, sección 4, quiere evitar. Hoy no hay fuga, porque la IA no existe; conviene arreglarlo antes de H10. 🧪 Cómo verlo: escribe `{"sensitive_terms": ["Secreto"], "ai_enabled": false, "sensitive_terms": [], "ai_enabled": true}` y arranca. Resultado real: `sensitive_terms=[] ai_enabled=True`, sin error. No hay prueba que lo cubra. **Resuelto (2026-12-24):** un ajuste repetido para el arranque, sin mostrar términos. 1 prueba.

⚠️ Problema (menor): si un texto no se puede leer, el aviso culpa al servidor (`web/src/context/ContextView.vue:130`). 🧪 Cómo verlo: guarda `cv.md` a mano con codificación ANSI y una tilde, y abre «Contexto». El servidor responde `500 Script file is not valid UTF-8`, pero la pantalla dice `No se puede cargar «CV». Comprueba que el servidor está en marcha.` «Reintentar» no lo arregla nunca. **Resuelto (2026-12-24):** el aviso pide comprobar también que el fichero, por ejemplo `cv.md`, está guardado en UTF-8. 1 prueba.

### 5. ¿Es lo más simple?

- Lo pedido está ajustado: `context_store.py` tiene 35 líneas y `app_config.py`, 67. No veo la forma de dejarlo en la mitad sin perder reglas del plan.
- Si hubiera que recortar, sobraría:
  - los arreglos del editor (`htmlMarks.ts`, `literalEquals.ts` y parte de `editorExtensions.ts`), que podrían ser otra historia;
  - el manejo de teclado repetido entre `InterviewTitle.vue` y `PiecePicker.vue`;
  - parte de `_explain` (`app_config.py:30-44`), que solo hace más claros los mensajes.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles** (son las líneas que conviene leer):
  - `server/src/server/script_store.py:98-110` · `locate`: impide salir de la carpeta de datos.
  - `server/src/server/script_store.py:223-247` · `replace_text`: única escritura del guion, el CV, la oferta y el contexto.
  - `server/src/server/context_store.py:23-35` · lee y guarda datos personales.
  - `server/src/server/app_config.py:47-67` · crea `config.json` solo si no existe (modo `"x"`) y nunca lo reescribe.
  - `web/src/interviews/useInterviewSwitch.ts:28-45` · no cambia de guion si queda algo sin guardar.
  - Autenticación: no hay; es una app local en `127.0.0.1`. Dinero y llamadas externas: ninguna en H9. `ai_enabled` y los umbrales se guardan, pero todavía no se usan, y el `README.md` lo dice.
- **Dónde se valida y limpia lo que viene de fuera:**
  - Nombre del guion: `script_store.py:25` y `:101`. [juez] `%2E%2E` y `..%5Cdemo` ➜ 404.
  - Nombre del texto: solo `contexto`, `cv` u `oferta` (`context_store.py:14`); otro ➜ 422.
  - Texto: saltos de línea y Unicode en `script_store.py:229-232`. [juez] Unicode inválido ➜ 422.
  - `config.json`: tipos estrictos, ajustes desconocidos rechazados, importes no negativos y aviso no mayor que el límite (`app_config.py:11-27`).
  - En pantalla, los textos van en un `textarea`, no como HTML (`ContextView.vue:106`).
- **Secretos del flujo y cómo se comprobó que no salen en registros, errores ni interfaz:**
  - No hay claves de API. Lo delicado son los términos sensibles.
  - `app_config.py:32` pide los errores sin el valor escrito, y `test_a_wrong_file_stops_the_start_says_what_fails_and_hides_the_terms` comprueba que el término no sale ➜ pasa.
  - Ninguna ruta de `app.py` devuelve la configuración.

### 7. ¿Dónde falla y qué suposiciones oculta?

⚠️ Problema: `__init__.py` escrito a mano en `guion.md` pierde los guiones bajos al guardar. `SPEC.md` (Flujo 6, «Código dentro del guion») dice que `__texto__` y `_texto_` se quedan como texto. Eso se cumple al teclear y al pegar en la app (`editorExtensions.ts:35-51`), pero no al abrir un fichero, y el `README.md` pide crear `guion.md` a mano. La lectura del Markdown ya funcionaba así; lo nuevo es la promesa de la spec. 🧪 Cómo verlo: abre un guion con `usa __init__.py aquí` y edita algo. Resultado real: se guarda `usa **init**.py aquí`; `_privado_` pasa a `*privado*`. Se arregla en el código o aclarando la spec. **Resuelto (2026-12-24):** los guiones bajos se leen siempre como texto (`web/src/editor/literalUnderscores.ts`) y la spec lo dice. 2 pruebas.

⚠️ Problema (poco frecuente): si el servidor guarda, pero su respuesta se pierde o tarda más de 5 s, y sigues escribiendo, la app dice que el texto cambió en otra pestaña y deja de guardar (`web/src/api/save.ts:77-91` reintenta con la huella vieja). El mecanismo es el del guion, de H5, y H9 lo extiende a los tres textos. No se pierde lo escrito mientras no recargues. 🧪 Cómo verlo: guarda `ab` y, con la huella anterior, envía `abc`. Resultado real: el servidor responde `409` y la pantalla dice `«Contexto» cambió en otra pestaña…`. **Aplazado (Vanesa, 2026-12-24):** anotado en `BACKLOG.md`, «Pendientes de historias hechas».

**Límites y suposiciones abiertos**
- **Sin copias:** contexto, CV y oferta no tienen copias fechadas (aceptado en el plan). Si borras uno y se guarda, solo queda Ctrl+Z mientras la vista siga abierta.
- **Tamaño:** no hay límite. Un texto de 20 MB se guardó en 0,21 s; no medí la pantalla con ese tamaño.
- **`config.json` se lee solo al arrancar:** un término añadido con la app abierta no cuenta hasta reiniciar. Está documentado.
- **Términos con espacios:** `" Secreto "` se guarda con los espacios. H10 debe decidir si los quita al comparar.
- **`config.json` absurdo:** con miles de corchetes anidados o un número de 5.000 cifras, el arranque falla con un error técnico (`RecursionError`, `ValueError`) en vez del mensaje claro. Muy improbable.
- **Navegador sin `localStorage`:** la app no llega a mostrarse (`SecurityError`, `interviews.ts:10`). Se da por hecho que está permitido.
- **Carpeta renombrada con la app abierta:** los guardados reciben 404 y la app reintenta sin fin, sin decir la causa. Lo deduzco de `locate` y `save.ts`; no lo ejecuté.
- **Orden de las rutas:** `GET /api/entrevistas/{id}/{name}` (`app.py:89`) captura cualquier nombre. Un futuro `GET` como `/analisis` debe declararse antes o dará 422.
- **Servidor local sin contraseña:** no comprueba el nombre de equipo (`Host`) de la petición. Ya era así, pero ahora también sirve el CV.

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: esquema de datos y tipos (`app_config.py:15-27`, `context_store.py:14-20`), contratos de la API (`ARCHITECTURE.md`, sección 5), pruebas y las zonas sensibles de la pregunta 6.
2. Ejecuta (o pide el registro real) las pruebas y un caso de error provocado a propósito: los de los «⚠️ Problema» de arriba sirven. El más rápido es la clave repetida en `config.json`.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple. Pregunta por el carácter interno de `literalEquals.ts`: no encontré escrito el motivo de esa técnica.

Ficheros abiertos: `skills/build-implementation\references\critical-review.md`; `docs/review/h9-revision-critica.md` (plantilla); `docs/PLAN-ACTUAL.md` (solo hasta «Documentos de revisión de la historia»); `docs/BACKLOG.md` (filas con H9 y diff); `docs/SPEC.md` (Flujos 2, 5, 6, 7 y 8, y diff); `docs/ARCHITECTURE.md` (secciones 4, 5, 7 y 8, y diff); `docs/CONSTITUTION.md`; diffs de `docs/BRAND.md`, `docs/ROADMAP.md`, `README.md` y `CLAUDE.md`; `.gitignore`; `scripts/dev.mjs` y `scripts/check.mjs` (parcial); `server/src/server/`: `app.py`, `app_config.py`, `context_store.py`, `script_store.py` (y su versión en `origin/main`), `config.py`, `main.py`, `seed_example.py` (parcial); `server/tests/`: `test_app_config.py`, `test_context.py`, `test_interview_list.py`; `web/vite.config.ts`; diff de `web/package.json`; `web/src/`: `App.vue`, `api/http.ts`, `api/save.ts`, `api/script.ts`, `api/useScript.ts`, `context/ContextButton.vue`, `context/ContextNotices.vue`, `context/ContextView.vue`, `context/contextTexts.ts`, `context/useContextTexts.ts`, `context/context.test.ts` (parcial), `interviews/InterviewTitle.vue`, `interviews/interviews.ts`, `interviews/openInterview.ts`, `interviews/useInterviewSwitch.ts`, `editor/editorExtensions.ts`, `editor/htmlMarks.ts`, `editor/literalEquals.ts`, `editor/markdownRoundTrip.test.ts` (parcial), `links/PiecePicker.vue` (parcial), `interview/useInterviewMode.ts` (parcial), `layout/AppToolbar.vue` (diff y parcial), `shared/useLeaveWarning.ts`, `shared/useDismiss.ts`; diffs de `shared/ToolIcon.vue`, `shared/style.css`, `testSetup.ts`, `App.test.ts` y `editor/formatButtons.test.ts`. No abrí el contenido de `interviews/interviewSwitch.test.ts` ni el diff de `server/tests/test_script_store.py`: solo los ejecuté.
