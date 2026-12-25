# Revisión crítica: H3 Buscar

Fecha: 2026-12-14 · Historia: H3 Buscar (incidencia #4) · Diff: rama `historia/h3-buscar` contra `origin/main`

## 1. ¿Sigue los patrones del repo y las normas de código limpio?

- Archivo parecido que imité: `web/src/pieces.ts` y su prueba para la lógica pura; `ScriptOutline.vue` y `App.vue` de H2 para los estados de pantalla.
- Patrón nuevo que introduje (y por qué): ninguno de arquitectura. La búsqueda es una función pura (`web/src/search.ts`); `App.vue` solo guarda el texto, la casilla y la pausa de 150 ms. El principio de lógica separada del diseño (ARCHITECTURE §8) quedó escrito en esta historia.

## 2. ¿Cambió más de lo pedido?

| Archivo | Nuevo o modificado | Responsabilidad |
|---|---|---|
| `web/src/search.ts` | n | Saca el texto visible de cada pieza y filtra por consulta y ámbito |
| `web/src/App.vue` | m | Barra de búsqueda, pausa de 150 ms, primera coincidencia, aviso de enlace roto y medida |
| `web/src/ScriptDocument.vue` | m | Avisa de qué pieza enlaza el clic en un enlace `#ID` |
| `web/src/pieces.ts`, `web/src/style.css` | m | Lee el ID de un `href`; fila de búsqueda y aviso sin resultados |
| `web/src/__tests__/` (3 ficheros) | n/m | 30 pruebas nuevas (65 en total, 35 en `main`) |

Fuera de lo pedido: `web/eslint.config.js` (la regla `vue/html-self-closing` chocaba con Prettier; va con las otras que ya se apagaban por lo mismo), `CLAUDE.md` y `docs/ARCHITECTURE.md` (el principio y la deuda anotada, pedidos por la usuaria). Lógica mezclada: la regla de «pieza activa» sigue dentro de `App.vue` (deuda en ARCHITECTURE §8); la lógica nueva no importa CSS ni nombra colores.

## 3. ¿Qué alternativas descartó y por qué?

- **Dos buscadores o uno solo:** se eligió un solo cuadro con la casilla «esquema y texto» (idea de la usuaria), en lugar de elegir entre buscar solo en títulos o también en el texto.
- **Filtrar al instante o con pausa:** pausa de 150 ms antes de filtrar y abrir la primera coincidencia, para que el documento no salte letra a letra. A cambio, la medida nunca baja de 150 ms.
- **Resaltar lo encontrado:** descartado por decisión de la usuaria tras verlo, también como mejora futura.
- **Mantener los colores de las píldoras al filtrar:** descartado, para no acoplar la lógica al diseño (ARCHITECTURE §8).
- **Qué se busca:** una función pura, sin índice ni librería, que es lo más simple para el tamaño del guion. Primero sobre el Markdown crudo; se cambió al texto visible (sin marcas, sin direcciones de enlaces, saltos de línea como espacios) por el hallazgo 1.
- **Dónde va el aviso «No encuentro esa pieza.»:** fijo, con botón «Cerrar», fuera del documento con scroll, para que se vea siempre y no mueva el texto (hallazgo 2).

## 4. ¿Hay casos límite probados?

| Caso | Prueba o comando | Salida real (resumen) |
|---|---|---|
| Entrada vacía o solo espacios | `search.test.ts` («an empty or blank query returns every piece») | Devuelve todas las piezas |
| Sin resultados | `App.test.ts` («a search without results…») y navegador con «zzzz» | «No hay piezas con «zzzz».» y el documento no se mueve |
| Enlace roto | `App.test.ts` («a link to a missing piece…», «…can be closed») y navegador con el documento desplazado | Aviso fijo y visible (619-656 de 700), la vista no cambia, se cierra con el botón |
| Texto con formato (negrita, líneas partidas, URL) | `search.test.ts` (casos de texto visible) | Se busca el texto que se ve, no el Markdown |
| Anchos de pantalla | Navegador a 480 × 700, 700 × 700 y 1280 × 800 | `scrollWidth` igual a `clientWidth` en los tres |
| Fallo de red o permisos | No aplica: la búsqueda es local y no hay permisos | — |

## 5. ¿Es lo más simple?

Sobraría la medida «Última búsqueda» (`typedAt`, el watcher de `appliedQuery` y su párrafo): mide sobre todo la pausa de 150 ms. La pide el criterio C6 con la decisión 4 de la usuaria, así que se queda hasta que H4 traiga la medida automática.

## 6. ¿Cumple las reglas de seguridad y errores?

No aplica el mapa de zonas sensibles: la historia solo lee en el navegador un guion que ya trajo H2. No toca autenticación, permisos, dinero, datos personales nuevos, escritura de datos ni llamadas externas, y no hay ruta nueva en el servidor.

- Dónde se valida y limpia lo que viene de fuera: el cuadro de búsqueda se recorta y normaliza (tildes, mayúsculas) en `web/src/search.ts`; el `href` de un enlace se lee en `web/src/pieces.ts` (`pieceIdFromHref`) y solo se compara con los IDs de las piezas. El texto buscado no se envía ni se guarda.
- Secretos que usa el flujo: ninguno.

## 7. ¿Dónde falla y qué suposiciones oculta?

Abiertos (hallazgos bajos de la segunda opinión, pendientes de la usuaria):

- **Separadores de línea raros** (U+2028, al pegar de Word o Google Docs): servidor y cliente cuentan distinto las piezas y la búsqueda en texto se desalinea sin error (hallazgo 5). Cliente: 1 cuerpo; servidor: 2 piezas.
- **La casilla reabre la primera coincidencia:** al alternar «esquema y texto», el documento salta a la primera coincidencia nueva aunque la usuaria hubiera elegido otra con un clic (hallazgo 3).
- **La medida incluye la pausa de 150 ms:** «Última búsqueda» nunca baja de 150 ms; la búsqueda en sí tarda entre 0,7 ms y 6 ms con unos 165 KB, según el formato que lleve el texto (hallazgo 4).
- **Guiones muy largos:** la búsqueda recalcula el texto visible de todas las piezas en cada pausa, así que el coste crece con el tamaño: unos 6 ms con 170 KB, 70 ms con 1,6 MB y 220 ms con 5 MB (medido en Node con texto con mucho formato). Con el guion real de unos 160 KB no es un problema; por encima de 1 MB, más la pausa de 150 ms, pasaría de los 200 ms del criterio C6.
- **Pruebas flojas** en algunos casos (`==`, IDs repetidos, umbral absoluto; hallazgo 6).

Suposiciones:

- Piezas del servidor y cuerpos del cliente coinciden por posición, no por ID (se rompe con los separadores de arriba).
- Se busca el texto completo escrito, sin separar palabras: «de mensajeria» solo coincide si están seguidas en el texto visible.
- Un `href` que empieza por `#` es siempre un enlace a una pieza; cualquier otro no se toca.
- El texto antes de la primera pieza no se busca (suposición 2 del plan, aprobada).

Resuelto: hallazgo 1 (búsqueda sobre el texto visible) y 2 (aviso de enlace roto siempre visible).

---

Segunda opinión: obligatoria (577 líneas añadidas contra `origin/main`, más de 200). Revisor: agente nuevo con contexto limpio, solo con el diff y los criterios. 6 hallazgos (2 medios, 4 bajos, ninguno alto), en su propio documento. Los 2 medios están arreglados; los 4 bajos quedan pendientes de la persona.

## Regla de 3 minutos antes de fusionar (para la persona)

1. Leer solo: `web/src/search.ts` (65 líneas), la plantilla de `App.vue` y las pruebas de `App.test.ts` desde «searching narrows the outline».
2. Ejecutar `npm run check` y, en el navegador, el caso del enlace roto de `docs/review/h3-revision-manual.md`.
3. Si no queda claro por qué existe la medida «Última búsqueda», se borra o se pide más simple.
