# ADR-002: Guion en Markdown sobre ficheros en disco, editado con TipTap

Fecha: 2026-12-07 · Estado: aceptada (Vanesa, 2026-12-07) · Cambio 2026-12-12 (Vanesa, durante H2): el ID de pieza es un número entero único (`## 7 Título`, enlace `#7`), no letra y número; el resto de la decisión no cambia

## Contexto

El guion (unos 160 KB, piezas con un ID que era corto de letra y número, por ejemplo `B4`, y desde 2026-12-12 es un número entero; es solo un ejemplo del formato, no una pieza real) debe poder editarse con texto enriquecido y guardado automático, escribirse desde cero en la app (sin importación en esta fase), no perderse nunca (P5) y tener una sola fuente de verdad (P3). Los enlaces de concepto deben apuntar a piezas.

## Opciones consideradas

1. **Markdown en ficheros, con TipTap como editor:** un fichero `.md` por guion. Ventaja: es un formato abierto que ya usas, se lee y se copia a mano sin la app (copia de seguridad trivial), y encaja con las piezas con ID y los enlaces internos (`[texto](#7)`). Coste: el paso Markdown a editor y vuelta puede perder detalle (existe un paquete oficial `@tiptap/markdown`, pero un registro de cambios cita un fallo de líneas en blanco en ciclos de ida y vuelta), y está limitado a lo que Markdown puede expresar.
2. **JSON propio del editor en ficheros:** ventaja: sin pérdida al guardar. Coste: formato que solo lee la app; la copia de seguridad no se puede leer a mano; la importación necesita conversión.
3. **SQLite:** ventaja: búsqueda y transacciones. Coste: más piezas para un solo documento; copia de seguridad menos legible; innecesario con 160 KB.

## Decisión

Opción 1, con una condición: la primera historia de la construcción es una **prueba de ida y vuelta** (cargar un guion de prueba en Markdown con IDs y enlaces, guardar y comparar). Si hay pérdida visible, se pasa a la opción 2 guardando también una exportación a Markdown.

Estructura de los enlaces y las piezas: cada pieza es un encabezado con ID (por ejemplo `## 7 Título`, donde `7` es un ID de ejemplo); un enlace de concepto es un enlace Markdown a `#7`. La búsqueda y el esquema se calculan al abrir leyendo los encabezados (datos derivados, no se guardan).

## Consecuencias

- Positivas: copia de seguridad legible; importación de ficheros sencilla cuando llegue su fase; una sola fuente de verdad.
- Negativas o riesgos: posible pérdida en la ida y vuelta (mitigada con la prueba inicial y las copias fechadas); limitado a las capacidades de Markdown (títulos, negritas, listas, enlaces: suficiente para el alcance).

## Cuándo reabrirla

Si la prueba de ida y vuelta pierde formato que importa, o si aparece una necesidad que Markdown no cubre (tablas complejas, imágenes embebidas).

## Resultado de la prueba de ida y vuelta (SP1, 2026-12-10)

Aprobado por la usuaria (2026-12-10). Código y pruebas en `spikes/sp1-editor/`. Versiones: TipTap 3.35.2 (`@tiptap/markdown` y `@tiptap/extension-highlight`, oficiales), Vitest 5.1.2, jsdom 31.0.1, Playwright 1.65.2.

**Conclusión: Markdown se confirma.** No hace falta pasar a JSON ni escribir conversores propios.

| Qué | Resultado |
|---|---|
| Piezas con ID (`## 7 Título`), 18 en el guion de ejemplo | Sobreviven, con su ID |
| Enlaces de concepto `#ID` (8 enlaces, 7 destinos distintos) | Sobreviven |
| Negrita, cursiva, lista, cita | Sobreviven |
| Resaltado `==texto==` | Sobrevive con la extensión oficial, sin código propio |
| El guion de ejemplo, cargado y guardado | Idéntico salvo el salto de línea final, que se añade al guardar |
| Estabilidad: una segunda vuelta | No cambia nada |
| Uso real en el navegador (editar, guardar, recargar) | 6 pruebas de Playwright en verde y punto de control manual de la usuaria: "todo va bien" |

**Diferencias en casos límite** (estables y sin pérdida de contenido; ninguna aparece en el guion de ejemplo):
- Un título vacío pierde el espacio final.
- `==[x](#7)==` pasa a `[==x==](#7)`: el resaltado queda dentro del enlace.
- Los `*` y `_` sueltos salen escapados (`\*`, `\_`).

**Ajustes necesarios para la construcción:**
- Configurar el editor con `trailingNode: false`; si no, cada edición añade líneas en blanco al final (el fallo que citaba el registro de cambios).
- Los enlaces salen con `target="_blank"`: corregirlo en H2.
- Añadir el salto de línea final al guardar.

**Cuándo reabrir:** igual que arriba. Los casos límite no lo justifican.
