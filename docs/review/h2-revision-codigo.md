# Revisión de código H2: las tres pasadas, en un solo documento

Resumen de las tres pasadas de `review-code` sobre H2 (leer el guion), cada una con un agente nuevo y con contexto limpio. Total: **13 hallazgos, 11 arreglados y 2 descartados con motivo**. Cada hallazgo se comprobó en el código antes de actuar; cada arreglo tiene una prueba que fallaba antes y pasa después, salvo donde se indica. Los comentarios `REVIEW CLAUDE` se retiraron del código al resolver cada uno (0 restantes).

| Pasada | Alcance | Hallazgos |
|---|---|---|
| 1 | Endpoint del guion: `app.py`, `script_store.py` y sus pruebas | 5 |
| 2 | Cliente web y comando de datos de ejemplo | 5 |
| 3 | Pieza activa al desplazarse y lanzador `scripts/dev.mjs` | 3 |

## Hallazgos y qué se hizo

Gravedad: MEDIUM o LOW. «Decidido» indica que la decisión fue de la usuaria (2026-12-12).

| # | Gravedad | Dónde | Problema | Estado y arreglo |
|---|---|---|---|---|
| 1.1 | MEDIUM | `script_store.py` | Una valla de código de una sola línea (o un cierre de otro tipo) alternaba «dentro de bloque» y las piezas siguientes desaparecían sin error | **Arreglado.** Un bloque se abre con 3 o más acentos graves o tildes y se cierra solo con una valla del mismo tipo, igual o más larga y sin texto detrás |
| 1.2 | MEDIUM | `script_store.py` (`read_script`) | Una junction o enlace dentro de la carpeta de datos permitía leer ficheros de fuera | **Arreglado.** Se resuelven carpeta y fichero y se comprueba que siguen dentro de la carpeta de datos; si no, 404. Probado con una junction real. **El enlace a un `guion.md` suelto no está probado:** la prueba se omite en esta máquina (Windows pide permisos) |
| 1.3 | MEDIUM | `script_store.py` | Un guion guardado en cp1252 o Latin-1 daba un 500 sin mensaje útil | **Arreglado.** 500 con el motivo «Script file is not valid UTF-8» |
| 1.4 | LOW | `script_store.py` | Si `guion.md` era una carpeta, se devolvía un guion vacío en silencio | **Arreglado.** Error claro «Script path is not a file»; un guion ausente sigue siendo vacío |
| 1.5 | LOW | `script_store.py` | `\d` aceptaba dígitos Unicode y el título conservaba los `##` de cierre | **Arreglado.** ID solo ASCII (`[A-Z][0-9]+`) y se quita la secuencia de cierre (`## A1 C#` conserva su `#`) |
| 2.1 | MEDIUM | `ScriptOutline.vue`, `App.vue` | Con IDs de pieza repetidos fallaban la clave de Vue, el `id` del DOM y el color | **Arreglado** (decidido: mostrar aviso). Aviso con los IDs repetidos (`role="alert"`), todas las píldoras visibles, color por ID (gana la primera) y solo el primer título de cada ID lleva el `id` de la página |
| 2.2 | MEDIUM | `App.vue` | Un guion con texto pero sin encabezados de pieza se trataba como vacío y se ocultaba el texto | **Arreglado** (decidido: mostrar siempre el texto). El estado vacío solo sale si no hay texto |
| 2.3 | MEDIUM | `App.vue` | No había pieza activa al desplazarse | **Descartado:** no era un defecto, estaba pendiente en el plan (paso 6) y se construyó a continuación |
| 2.4 | LOW | `App.vue` | Mensajes de estado sin `role="status"` y adornos sin `aria-hidden` | **Arreglado** |
| 2.5 | MEDIUM | `style.css` | A 480 px la cabecera desbordaba 1 px (el título era más largo que el del diseño) | **Arreglado y medido.** Título «Bitácora de la capitana» (como BRAND y el prototipo): ancho total 480 |
| 3.1 | MEDIUM | `App.vue`, `style.css` | La última pieza, si era corta, no llegaba a ser la activa | **Descartado por la usuaria.** Solo ocurre en ventanas muy altas (faltan 27 px a 1280 × 1000); en su ventana la marca es correcta |
| 3.2 | MEDIUM | `ScriptOutline.vue`, `style.css` | `offsetTop` no era relativo al esquema y la píldora activa podía quedar oculta unos 100 px por encima | **Arreglado.** `.outline` con `position: relative`. Verificado en navegador (7 saltos arriba y abajo con la píldora siempre visible) y con prueba nueva `outline-style.test.ts` |
| 3.3 | LOW | `scripts/dev.mjs` | Sin `uv` en el PATH, el lanzador moría con una traza de Node | **Arreglado.** Dice qué programa no pudo lanzar y para todo. Comprobado a mano; **sin prueba automática** (el lanzador no tiene pruebas) |

## Revisado sin hallazgos

- Solo existe la ruta de lectura del guion; no hay escritura, ni en el código de IA.
- El servidor escucha solo en `127.0.0.1`.
- Nombres reservados de Windows, `::$DATA`, `~1`, puntos y espacios finales, `..` y separadores en el ID: todos dan 404.
- El comando de datos de ejemplo no sobrescribe (`open("xb")`) y usa una ruta fija bajo `DATA_DIR`.
- Cierre del editor, carreras de carga, IDs de DOM, primera pieza y texto antes del primer título, medida de apertura (`openMs`) y arranque y parada de `dev.mjs`: bien.
- Una duplicación consciente: la regla de «qué es un título de pieza» está en el servidor (`script_store.py`) y en el cliente (`pieces.ts`), protegida por los casos compartidos de `shared/piece-heading-cases.json`.

## Qué no se pudo comprobar

- Enlaces a un fichero suelto fuera de la carpeta de datos (sin permiso en Windows).
- Un enlace `javascript:` dentro del Markdown (el editor es de solo lectura y no abre enlaces al hacer clic, pero no se probó).
- Linux y macOS.
- Los tiempos medidos con el navegador automático no valen (pinta 1 fotograma por segundo); la medida de apertura buena es la de la usuaria (2 ms).

## Proceso, para ser honesta con lo que se hizo

En la primera pasada le pasé al revisor `git diff HEAD`, que incluía los documentos del plan; dice que no los abrió y no se descartó la revisión. En las otras dos le di solo `server/`, `web/` y `scripts/`. Ninguna pasada abrió un fichero prohibido (comprobado con su lista de ficheros abiertos).

## Estado final de las pruebas

Servidor: 67 pasan y 1 omitida (el enlace a fichero suelto). Interfaz: 33 pasan. `npm run check`: 9 de 9 en cada uno de los 9 commits de la rama.
