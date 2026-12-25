# Informe final: H9 Contexto, configuración y cambio de guion

## Qué se hizo

- **Cambiar de guion:** el título de la cabecera se despliega y lista los guiones de la carpeta de datos. Antes de cambiar se guarda lo pendiente. Sin `?entrevista=`, se abre el último usado.
- **Contexto, CV y oferta:** tres pestañas de texto que se guardan solas, propias de cada guion.
- **`config.json`:** el servidor lo crea al arrancar y nunca lo reescribe. Si está mal, no arranca y dice qué falla sin mostrar los términos sensibles. Ninguna función lo usa todavía.
- **Pedido durante la historia:** iconos en Resaltar, Enlazar y Borrar pieza, y arreglos del editor para guiones con código (`==`, `__init__.py`, `main.py`).

Archivos tocados:
- **Servidor:** `context_store.py` y `app_config.py` (nuevos), `app.py`, `script_store.py` y sus pruebas.
- **Interfaz:** carpetas nuevas `interviews/` y `context/`; `api/http.ts`, `shared/useLeaveWarning.ts`, `shared/ToolIcon.vue`, `editor/htmlMarks.ts`, `editor/literalEquals.ts` y `editor/literalUnderscores.ts` (nuevos); `App.vue`, `api/`, `editor/editorExtensions.ts`, `layout/AppToolbar.vue` y `shared/style.css`.
- **Documentos:** ver el final.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests (`npm run check`, 9 comprobaciones) | Pasa. 352 pruebas de interfaz y 144 de servidor (1 omitida) |
| Lint | `ruff`, ESLint y Prettier pasan |
| Build | `pyright`, `vue-tsc` y `vite build` pasan |
| Comprobación manual (la mía) | Las pestañas, en un navegador real con datos inventados, antes de los arreglos de las revisiones. El servidor, arrancado con un `config.json` inventado y mal escrito: no arranca y no muestra el término |
| Revisión crítica (preguntas con evidencia y revisión de código) | [`h9-revision-critica.md`](h9-revision-critica.md): 4 problemas, 3 resueltos y 1 aplazado. [`h9-revision-codigo.md`](h9-revision-codigo.md): 6 hallazgos, y [`h9-revision-codigo-tramo-3.md`](h9-revision-codigo-tramo-3.md): 5; todos arreglados |
| Revisión manual de la persona | [`h9-revision-manual.md`](h9-revision-manual.md): 8 de 8 bien. Sin hacer: la 8, opcional (`config.json` mal escrito) |

Criterios cubiertos: los tres puntos de la incidencia #10 y los Flujos 7 y 8 de la spec.

Horas reales (desde que se creó la rama, el 2026-12-23 a las 22:46, con la misma cuenta que `node scripts/hours.mjs`): 3,0 h, frente a 2 h estimadas.

## Qué NO se pudo comprobar

- Que `config.json` proteja o limite algo: no lo usa nada hasta que se construya la IA.
- En un navegador real, tres arreglos de la última revisión: el ajuste repetido, la lista de «Enlazar» y el aviso de UTF-8. Los otros los probó Vanesa.
- Un lector de pantalla real con las pestañas y los iconos.

## Decisiones y trade-offs

- **Cambiar de guion recarga la página.** Así no quedan restos del anterior (búsqueda, lectura, deshacer).
- **Cada guion tiene su CV y su oferta (decisión 3).** Permite preparar ofertas distintas; a cambio, hay que pegar el CV en cada uno.
- **Un `config.json` inválido impide arrancar.** Ignorarlo dejaría creer protegido un término que no lo está. Lo mismo vale para un ajuste repetido o desconocido.
- **Los guiones bajos no dan formato, tampoco al abrir un fichero.** La cursiva escrita a mano como `_así_` se ve con los guiones bajos; la app la guarda como `*así*`.
- **Un carácter interno sustituye a `==` al guardar** (`literalEquals.ts`). Permite distinguir el `==` del código del que crea un resaltado, porque el resaltado se escribe después con los mismos signos.
- **Contexto, CV y oferta no tienen copias fechadas.** Está en el plan aprobado.

## Fuera de alcance detectado

- **Aplazado en `BACKLOG.md`:** si se pierde la respuesta de un guardado y se sigue escribiendo, la app dice por error que el texto cambió en otra pestaña.
- **Para H10:** decidir si se quitan los espacios alrededor de un término sensible al compararlo.
- **`package.json`:** el editor también importa `@tiptap/extension-paragraph` y `extension-heading`, que llegan con `starter-kit` sin estar declarados. Es anterior a H9.
- **`npm audit`:** 5 avisos moderados que vienen de `@vue/test-utils`, solo para pruebas.

## Documentación actualizada

- **`SPEC.md`:** Flujos 6, 7 y 8, pantallas e inventario.
- **`ARCHITECTURE.md`:** contrato, reglas de `config.json` y carpetas.
- **`BRAND.md`:** iconos sin texto, título desplegable y pestañas.
- **`README.md`:** cambio de guion, ficheros de contexto y `config.json`.
- **`CLAUDE.md`:** reducido a indicar dónde está cada cosa.
- **`BACKLOG.md`, `ROADMAP.md`, `HORAS.md` y `PLAN-ACTUAL.md`:** estado, horas y registro.
