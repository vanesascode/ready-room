# Informe final: H6 Gestionar piezas

Estado: listo para tu lectura final. Textos de interfaz aprobados y revisión manual pasada (2026-12-18).

## Qué se hizo

En modo Edición, el título de cada pieza es texto libre (el número es un dato oculto y estable); «+ Pieza» crea una pieza donde está el cursor o debajo de la abierta; «Borrar pieza» pide confirmación diciendo cuántas piezas la enlazan, guarda antes y pide una copia fechada; los títulos del esquema se arrastran y se mueven con Alt+↑/↓; y la estructura está protegida (no se pueden crear, juntar ni quitar piezas pegando o con el teclado). Vaciar un título funde la pieza con la de arriba (pregunta antes si otras la enlazan); la primera pieza deja su texto arriba del todo, que el esquema y la búsqueda muestran como «Introducción». Si el servidor no responde, un aviso claro lo dice y las acciones de piezas se desactivan.

Archivos tocados (5 commits en `historia/h6-gestionar-piezas`, PR #28):
- Interfaz: `pieceHeading.ts`, `pieceOps.ts`, `pieceGuard.ts`, `outlineDrag.ts` y `ConfirmDialog.vue` (nuevos); `App.vue`, `ScriptDocument.vue`, `ScriptOutline.vue`, `editorExtensions.ts`, `pieces.ts`, `search.ts`, `save.ts`, `script.ts`, `pieceMarks.ts` y `style.css` (modificados).
- Servidor: `script_store.py` y `app.py` (campo `backup` para forzar la copia fechada).
- Pruebas: `pieceOps`, `pieceGuard`, `pieceButtons`, `pieceMove`, `outlineDrag`, `save`, `search`, `editMode` (nuevas o ampliadas) y `test_script_save.py`, `test_script_put.py`.
- Documentos: `PLAN-ACTUAL.md`, `ARCHITECTURE.md` (sección 5), `SPEC.md`, `BACKLOG.md`, `ROADMAP.md`, `HORAS.md` y los de `docs/review/h6-*`.
- Fuera de lo pedido en la incidencia, a petición de la usuaria: «Introducción», la fusión al vaciar un título, quitar «Servidor conectado» y el contador de horas (`scripts/hours.mjs`).

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests (`npm run check`) | Pasa 9 de 9: servidor 102 pruebas (1 omitida), scripts 19, interfaz 209 |
| Lint | `ruff`, ESLint y Prettier sin avisos |
| Build y tipos | `pyright`, `vue-tsc` y `vite build` sin errores (aviso habitual de tamaño de paquete) |
| Comprobación manual (la mía) | En un navegador real (servidores míos con datos de ejemplo): fusión al vaciar un título, deshacer, cuadro de «Quitar título» con «Recuperar» y «Quitar», «Introducción» y su búsqueda, arrastrar y Alt+↑, soltar sobre el texto, Tab tras el cuadro. No probé el servidor caído a mano |
| Revisión crítica y segunda opinión | [`h6-revision-critica.md`](h6-revision-critica.md), [`h6-revision-codigo.md`](h6-revision-codigo.md) (tramo 1, 3 hallazgos) y [`h6-revision-codigo-tramos-2-3.md`](h6-revision-codigo-tramos-2-3.md) (5 hallazgos): los 8 arreglados |
| Revisión manual de la persona | [`h6-revision-manual.md`](h6-revision-manual.md): pasada, 16 de 16 bien, incluidos el arrastre con el ratón, táctil, lectores de pantalla y servidor caído |

Criterios de aceptación cubiertos: A20, A21, A22 y R15, con pruebas automáticas; A23 ya cubierto por H5 y sin tocar. Revisión manual pasada por la usuaria el 2026-12-18.

Horas reales (de `node scripts/hours.mjs --from 2026-12-17`): 5,9 h (3,4 h el 17 y 2,4 h el 18) frente a 2 h estimadas (más el arrastre). Anotadas en `docs/HORAS.md`.

## Qué NO se pudo comprobar

- El arrastre con el ratón de la usuaria, pantallas táctiles y lectores de pantalla.
- Guiones con cientos de piezas (rendimiento).
- El aviso de servidor caído con el servidor real parado: solo con pruebas automáticas.

## Decisiones y trade-offs

- Se protege la estructura (decisión 1): crear, juntar o quitar piezas solo pasa por los botones; cada rechazo da un mensaje claro, salvo quitar o juntar con el teclado, que no hace nada.
- Cuadro de confirmación propio (decisión 2), arrastrar solo títulos del esquema (decisión 3), Alt+↑/↓ (decisión 4) y copia fechada forzada antes de cada borrado (decisión 5).
- El número de pieza es un atributo del título y nunca se renumera, así que los enlaces `#N` siguen valiendo al mover o renombrar.
- Vaciar un título: se funde sin preguntar si ninguna pieza la enlaza y con cuadro si alguna lo hace (opción C, elegida por la usuaria).
- Una sola PR con cuatro tramos (más de 3.000 líneas añadidas, sobre todo pruebas) frente a la referencia de 300-400: decisión de la usuaria.

## Fuera de alcance detectado

- Reorganizar `web/src/` por carpetas (ya apuntado en `BACKLOG.md`, PR aparte tras H6).
- El arrastre nativo no funciona en pantallas táctiles; Alt+↑/↓ sí.
- H4 «Medir» sigue aplazada hasta antes de H11.

## Documentación actualizada

`PLAN-ACTUAL.md`, `ARCHITECTURE.md` (sección 5), `BACKLOG.md`, `HORAS.md` y los documentos de `docs/review/h6-*`. También `SPEC.md` (R15, nuevo criterio A24 y la celda «Borrar» de los actores), la fila de H6 en `BACKLOG.md` y `ROADMAP.md`, con tu visto bueno del 2026-12-18.
