# Informe final: H4 Medir

## Qué se hizo

- **Apuntar lo que pasa:** la app añade a `eventos.jsonl` cada pieza que abres (desde el esquema, la búsqueda o un enlace), cada racha de guardados que fallan y cada copia de seguridad.
- **Preparado para otras historias:** el servidor ya acepta la pregunta mostrada, «Aquí está» y las notas. Las preguntas y el botón llegan con H11; el atajo de notas, con H13.
- **Hacer las cuentas:** `npm run measure` da, de cada simulacro, la media, el máximo y cuántas preguntas pasan de 2 s.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests | Pasan: 335 de servidor (1 omitida), 403 de interfaz y 19 de `scripts/` |
| Lint, formato y tipos | `ruff`, `pyright`, ESLint y Prettier pasan |
| Build | Pasa |
| Comprobación manual (la mía) | En un navegador, con un guion inventado: abrir piezas de las tres formas, y parar y volver a arrancar el servidor |
| Revisión crítica | [`h4-revision-critica.md`](h4-revision-critica.md): 4 problemas, resueltos |
| Revisión de código | [`h4-revision-codigo.md`](h4-revision-codigo.md): 5 hallazgos, 3 arreglados, 1 descartado y 1 aplazado a H11 |
| Revisión manual de la persona | [`h4-revision-manual.md`](h4-revision-manual.md): 1 de 1 bien (2026-12-29), más los dos puntos de control del plan |

Criterios de la incidencia #1: el cálculo del tiempo y el comando están cubiertos. De los seis eventos, la app ya apunta tres; los otros tres se aceptan y se prueban, pero aún no hay pantalla que los mande.

Horas reales: 5,3 h el 29 de diciembre, según `node scripts/hours.mjs`, más una parte del 28, que el script no separa de H10. Estimadas: 2 h.

## Qué NO se pudo comprobar

- Un simulacro de verdad: llega con H11.
- El disco lleno de verdad.

## Decisiones y trade-offs

- **El tiempo lo mide el navegador, en milisegundos** (Vanesa, 2026-12-28): la fecha de los eventos no lleva decimales.
- **El atajo de notas, en H13** (Vanesa, 2026-12-28).
- **Se guarda el nombre de la carpeta de la entrevista:** sin él, «pieza 7» no diría de qué guion es. Del guion no se guarda texto.
- **Un fallo de guardado se apunta una vez, no en cada reintento.** Si el servidor está parado, el aviso se reenvía cada 5 s: lleva la hora en que llega y se pierde si cierras antes la página.
- **Las centésimas se redondean hacia arriba,** para que 2,001 s no parezca 2,00 s.
- **Buscar apunta cada pieza que se abre sola** mientras escribes. No cambia los tiempos.

## Fuera de alcance detectado

Cuatro cosas que tiene que resolver H11, anotadas en `BACKLOG.md`, «Pendientes de historias hechas».

## Documentación actualizada

`ARCHITECTURE.md`, `DESARROLLO.md`, `BACKLOG.md`, `ROADMAP.md` y `PLAN-ACTUAL.md`.
