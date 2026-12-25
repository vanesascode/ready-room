# Revisión manual: H3 Buscar

Fecha: 2026-12-14 · Revisa: Vanesa · Estado: cerrada (Vanesa, 2026-12-14): todas las filas en «bien»

> Instrucciones: anota «bien» o «mal» y lo que veas. Borra estas notas al terminar.

## Cómo arrancar

- Comando, en la raíz del repo: `npm run dev`. Se abre en `http://127.0.0.1:5173/`. Para parar: un solo Ctrl+C.
- Datos de ejemplo: la entrevista `ejemplo` (`npm run seed:example` la crea si no existe). Tiene 18 piezas; «arquitectura» aparece en los títulos de dos y en el texto de otras dos; «IA aplicada» es un enlace a la pieza 12.
- Requisitos: Chrome o Edge reciente. Para el tamaño, F12 y modo de dispositivo a 480 × 700.

**Datos de prueba (para los enlaces rotos y el texto con formato).** Es `docs/review/h3-datos-de-prueba.md`: 5 piezas inventadas («Frases con formato», «Enlaces», «Pieza larga con un enlace roto», «Otra pieza larga» y «Pieza corta»), para no tocar tu guion `ejemplo`.
1. En tu carpeta de datos (`C:\ruta\a\tu\carpeta-de-datos`) crea la carpeta `qa-h3`.
2. Copia dentro `docs/review/h3-datos-de-prueba.md` de este repo y renómbralo a `guion.md`.
3. Abre `http://127.0.0.1:5173/?entrevista=qa-h3`.
4. Al terminar, borra la carpeta `qa-h3`.

Las tablas de abajo usan `ejemplo`, salvo donde dicen «datos de prueba».

## Ya cubierto por tests automáticos (no hace falta repetirlo)

- C1: el esquema muestra solo las piezas que coinciden, sin distinguir mayúsculas ni tildes; una palabra que solo está en el texto aparece con «esquema y texto» y no con «solo esquema».
- C2: tras una pausa de 150 ms, la primera coincidencia pasa a ser la pieza activa y el documento salta a ella.
- C3 y C4: sin resultados sale «No hay piezas con «x».» y la vista no cambia; al borrar vuelve el esquema entero, queda marcada la misma pieza y el documento no salta.
- C5: un enlace `#ID` a una pieza que existe la abre; a una que no existe dice «No encuentro esa pieza.» y no mueve nada.
- La medida de búsqueda aparece con el formato «Última búsqueda: N ms (máximo 200)».
- Comprobado por mí en un navegador real, a 480 × 700, 700 × 700 y 1280 × 800: sin desbordamiento horizontal; búsqueda de 160 a 170 ms con el ejemplo (incluye la pausa de 150 ms).
- Comprobado por mí tras los arreglos de la segunda opinión, en el navegador con el guion `ejemplo`: la frase «soy ingeniera de software con cuatro anos» (con negrita y cursiva en el texto) encuentra «Quién soy»; el aviso de enlace roto queda a la vista con el documento desplazado, no mueve el texto, se cierra con el botón y al navegar.

## Puntos de control durante la historia

| Paso | Qué hacer | Qué debería ver | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 2 | Escribe «arquitectura» y cambia la casilla «esquema y texto» | El esquema se reduce a las piezas que coinciden y se abre la primera; sin la casilla quedan solo las de título | C1, C2 | bien (Vanesa, 2026-12-14) | Tras tus cambios: sin resaltado y más separación bajo las barras |
| 3 | Escribe algo, haz scroll y borra el texto | El documento se queda donde estás, vuelve el esquema entero y sigue marcada la pieza que estás viendo | C4 | bien (Vanesa, 2026-12-14) | Comportamiento que ya te gustaba |
| 4 | Con los datos de prueba: en «Enlaces», haz clic en «pieza tres» y, en «Pieza larga con un enlace roto», en «enlace roto» | El primero salta a la pieza 3; el segundo muestra «No encuentro esa pieza.» y no mueve nada | C5 | bien (Vanesa, 2026-12-14) | |
| 5 | A 480 × 700, escribe una palabra | Ves «Última búsqueda: N ms (máximo 200)» en la columna lateral, N por debajo de 200 | C6 | bien (Vanesa, 2026-12-14) | |

## Recorrido de punta a punta

| # | Dónde entrar y qué hacer | Qué debería ver | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 1 | Abre la app y escribe «decisiones» | El esquema muestra las piezas con esa palabra y se abre la primera | C1, C2 | bien (Vanesa, 2026-12-14) | 158 ms |
| 2 | Escribe «ingeniera» (está en el texto de la pieza 1, no en un título) | Sale esa pieza. Desmarca la casilla: sale «No hay piezas con «ingeniera».» | C1, C3 | bien (Vanesa, 2026-12-14) | 161 ms |
| 3 | Escribe «ARQUITECTURA» y luego «arquitectura» | El mismo resultado; las tildes tampoco importan («introduccion» encuentra «Introducción», si existe) | C1 | bien (Vanesa, 2026-12-14) | 167 ms |
| 4 | Sin la casilla marcada, borra el cuadro y haz clic en cuatro piezas | El esquema vuelve entero y los clics saltan como en H2 | C4 | bien (Vanesa, 2026-12-14) | 163 ms |
| 5 | Pulsa una pieza del esquema mientras hay una búsqueda activa | Salta a la pieza elegida aunque haya otra coincidencia primera | C2 | bien (Vanesa, 2026-12-14) | 166 ms |

## Fallos y casos límite

| # | Qué provocar | Qué debería pasar | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 1 | Escribe una palabra que no esté en ningún sitio («zzz») | Mensaje «No hay piezas con «zzz».»; el documento no se mueve | C3 | bien (Vanesa, 2026-12-14) | |
| 2 | Escribe solo espacios | Se comporta como búsqueda vacía: esquema entero | C4 | bien (Vanesa, 2026-12-14) | |
| 3 | Escribe uno o dos espacios y luego una palabra («  decisiones») | Busca la palabra como si no hubiera espacios delante | C1 | bien (Vanesa, 2026-12-14) | Cubierto también por pruebas automáticas |
| 4 | Escribe dos espacios entre palabras de una frase que existe («decisiones  de   arquitectura») | Encuentra lo mismo que con un solo espacio | C1 | bien (Vanesa, 2026-12-14) | Cubierto también por pruebas automáticas |
| 5 | Escribe letra a letra una palabra larga | Mientras haya menos de 150 ms entre letras, el documento no se mueve; cada vez que haces una pausa de más de 150 ms, salta a la primera coincidencia de ese momento | C2 | bien (Vanesa, 2026-12-14) | Con pausas entre letras salta a piezas intermedias y te gusta porque es rápido. Con guiones muy largos (varios MB) la búsqueda tardaría más: ver la revisión crítica |
| 6 | Escribe una búsqueda y, sin esperar, borra todo | Sin saltos raros; el esquema acaba entero | C4 | bien (Vanesa, 2026-12-14) | |
| 7 | 480 × 700: escribe, marca y desmarca la casilla | La fila de búsqueda cabe; nada queda cortado ni solapado | C6 | bien (Vanesa, 2026-12-14) | |

## Casos extremos de la segunda opinión (con los datos de prueba)

Son los casos de los hallazgos 1 y 2 de [`h3-revision-codigo.md`](h3-revision-codigo.md). Usa los datos de prueba `qa-h3` (preparación en «Cómo arrancar»).

**A. Búsqueda en el texto que ve la usuaria (hallazgo 1).** Con la casilla «esquema y texto» marcada.

| # | Escribe | Debería pasar | Resultado | Notas |
|---|---|---|---|---|
| A1 | `sistema de colas` | Sale «Frases con formato» (la palabra «colas» está en negrita en el medio de la frase) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| A2 | `de mensajeria` | Sale «Frases con formato» (la frase está partida en dos líneas y «mensajería» lleva tilde) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| A3 | `apache` | «No hay piezas con «apache».» (solo está en la dirección de un enlace, no en el texto visible) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| A4 | `documentacion de kafka` | Sale «Enlaces» (el texto del enlace sí se busca) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| A5 | `eventos`, `resaltados` y `snake_case_name` | Cada una saca «Frases con formato» (cursiva, resaltado y guion bajo dentro de una palabra no estorban) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| A6 | `lista` y `cita` | Sale «Frases con formato» en las dos (los puntos de lista y la cita se buscan sin sus marcas) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| A7 | `kafka` y, después, desmarca la casilla | Con la casilla sale «Enlaces»; sin ella, «No hay piezas con «kafka».» (no está en ningún título) | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |

**B. Aviso de enlace roto con el documento desplazado (hallazgo 2).**

| # | Qué hacer | Debería pasar | Resultado | Notas |
|---|---|---|---|---|
| B1 | Haz clic en «Pieza larga con un enlace roto» y baja con el scroll hasta el final de esa pieza, donde está «enlace roto». Haz clic | Aparece, fijo y a la vista, un aviso «No encuentro esa pieza.» con un botón «Cerrar» encima del pie de la pantalla. El texto no se mueve | bien (Vanesa, 2026-12-14) | |
| B2 | Con el aviso visible, haz scroll arriba y abajo | El aviso se queda en su sitio, a la vista | bien (Vanesa, 2026-12-14) | |
| B3 | Pulsa «Cerrar» | El aviso desaparece y el texto sigue donde estaba | bien (Vanesa, 2026-12-14) | |
| B4 | Vuelve a hacer clic en el enlace roto y, sin cerrar el aviso, haz clic en una pieza del esquema | El aviso desaparece y salta a esa pieza | bien (Vanesa, 2026-12-14) | |
| B5 | Baja al principio de «Enlaces» y haz clic en «pieza tres» | Salta a «Pieza larga con un enlace roto», sin aviso | bien (Vanesa, 2026-12-14) | |
| B6 | Haz clic en «documentación de Kafka» | Abre la página externa en otra pestaña y no sale ningún aviso | bien (Vanesa, 2026-12-14) | |
| B7 | A 480 × 700, repite B1 | El aviso cabe en el ancho, no tapa la barra de abajo y el botón «Cerrar» se ve entero | bien (Vanesa, 2026-12-14) | |

**C. No debe haberse roto nada**

| # | Qué hacer | Debería pasar | Resultado | Notas |
|---|---|---|---|---|
| C1 | Escribe `pieza larga`, mira el esquema y borra el cuadro | Primero el esquema se reduce y se abre la pieza; al borrar vuelve entero y el documento no se mueve | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |
| C2 | Escribe una palabra de relleno: `relleno 3 de la pieza 4` | Sale «Otra pieza larga» y se abre sin tocar las demás | bien (Vanesa, 2026-12-14) | Por debajo de 200 ms |

## Qué NO se pudo comprobar

- La **estética**: la separación bajo las barras de colores y el aspecto de la fila de búsqueda a 480 px no se pueden medir con una prueba; la separación es de 17 px a 480 px y el resto lo ves tú.
- La medida de 200 ms incluye la pausa de 150 ms: queda poco margen (30-50 ms) con el guion de ejemplo. Con el guion real, de unos 160 KB, solo se ha medido la función en una prueba automática, no la pantalla completa.
- No hay medida automática repetible hasta H4 (decisión 4 del plan).
