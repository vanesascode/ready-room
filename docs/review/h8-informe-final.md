# Informe final: H8 Enlazar conceptos

## Qué se hizo

En edición, una palabra o frase se enlaza a otra pieza con el botón «Enlazar» o con Ctrl+K. Se abre una lista desplegable que se filtra al escribir, y el enlace se guarda en el guion como `[texto](#ID)`. Un clic en el enlace abre un menú con «Ir a «Título»», «Cambiar destino» y «Quitar enlace». En el modo entrevista, el clic lleva a la pieza. Los enlaces a piezas que ya no existen se ven en rojo y tachados, desde que se abre el guion y en el momento en que la pieza se borra o se funde. El botón «Subrayar» pasa a la letra «S».

Archivos tocados:
- **Nuevos:**
  - en `web/src/links/`: `links.ts`, `useLinks.ts`, `PiecePicker.vue`, `LinkMenu.vue` y `links.test.ts`;
  - `web/src/shared/useDismiss.ts`.
- **Modificados:**
  - en `web/src/`: `App.vue`, `editor/ScriptDocument.vue`, `editor/formats.ts`, `layout/AppToolbar.vue`, `outline/useOutlineNavigation.ts` y `shared/style.css`;
  - en `docs/`: `SPEC.md`, `BACKLOG.md`, `ROADMAP.md`, `PLAN-ACTUAL.md` y `HORAS.md`.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests (`npm run check`, 9 comprobaciones) | Pasa. 302 pruebas web, de ellas 27 en `links.test.ts`, y 102 de servidor (1 omitida) |
| Lint | ESLint y Prettier pasan |
| Build | `vue-tsc` y `vite build` pasan |
| Comprobación manual (la mía) | Ninguna en navegador: tu app sirve tus datos y no los edito. Sí comprobé que las pruebas nuevas fallan si se quita el código que prueban: las 3 de enlaces rotos y las 4 de los arreglos de las revisiones |
| Revisión crítica (preguntas con evidencia y revisión de código) | [`h8-revision-critica.md`](h8-revision-critica.md): 2 problemas, los dos resueltos. [`h8-revision-codigo.md`](h8-revision-codigo.md): 5 hallazgos (2 medios y 3 bajos), los 5 arreglados a tu petición |
| Revisión manual de la persona | [`h8-revision-manual.md`](h8-revision-manual.md): 14 de 14 bien |

Criterios de aceptación cubiertos: R14, Flujo 5, A17, A18 y A23. Las pruebas de A17, A18 y A23 llevan ese código en su nombre, en `web/src/links/links.test.ts`.

Horas reales (desde que se creó la rama, el 2026-12-22 a las 13:12, con la misma cuenta que `node scripts/hours.mjs`): 11,5 h (4,6 h el 22 y 6,9 h el 23), frente a 2 h estimadas. El tiempo se fue en los dos puntos de control con ajustes de diseño, en el tramo de enlaces rotos y en las dos revisiones con sus arreglos.

## Qué NO se pudo comprobar

- Ver la app en un navegador con enlaces rotos: hacía falta borrar piezas de tus datos. Lo cubrió tu revisión manual.
- Un lector de pantalla con la lista y el menú.
- Un guion muy largo: los enlaces rotos se recalculan en cada cambio del texto, y no se ha medido.

## Decisiones y trade-offs

- **La lista de piezas va en un desplegable bajo «Enlazar», no en un cuadro centrado (decisión 2).** Lo eligió Vanesa tras probarlo en el paso 1.
- **El menú nombra la pieza por su título (decisión 3).** «Ir a «Título»» dice más que «Ir a 10».
- **Al abrir la lista no hay ninguna pieza resaltada.** Así no parece que ya se haya elegido algo. El resaltado aparece al escribir o con las flechas.
- **El enlace roto se marca solo en pantalla, con una decoración del editor.** El Markdown guardado no cambia, así que si la pieza vuelve, por ejemplo deshaciendo el borrado, el enlace deja de verse roto. La alternativa descartada era reescribir el enlace al borrar la pieza, que cambiaba el texto de la usuaria.
- **El menú se cierra al mover el cursor (hallazgo 2).** La otra opción era recordar la posición del enlace pulsado. Cerrar es más simple y coincide con «se cierra al escribir».
- **Una sola fuente para saber si una pieza existe: el texto que se ve.** La lista del último guardado podía ir por detrás.
- **Se deja tal cual:** si se selecciona solo una parte de un enlace y se reemplaza, quedan dos enlaces seguidos. La spec no lo aclara.

## Fuera de alcance detectado

- **Límites que apuntó la revisión crítica, sin arreglar:**
  - pueden verse dos filas naranjas a la vez si se usan el ratón y las flechas;
  - el menú no se recoloca al cambiar el tamaño de la ventana;
  - en un enlace dentro de un título, «Cambiar destino» responde «Los títulos no se enlazan».

## Documentación actualizada

- **`SPEC.md`:** Flujo 5, Flujo 6 (la S de subrayar), inventario y pantallas, con fecha y `Sustituye a:`.
- **`BACKLOG.md`:** H7 hecha y H8 en revisión.
- **`ROADMAP.md`:** estado actual, siguiente paso H9 y fila de F1.
- **`HORAS.md`:** fila de H8.
- **`PLAN-ACTUAL.md`:** casillas y registro.
