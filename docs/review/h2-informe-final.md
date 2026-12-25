# Informe final: H2 Leer el guion

## Qué se hizo

La app lee `guion.md` de una entrevista, lo muestra como un documento continuo de solo lectura con el esquema de piezas a un lado, salta a una pieza con un clic, marca la pieza que se ve al hacer scroll, abre con la primera pieza y enseña cuánto tarda en abrir una pieza. Incluye el comando `npm run seed:example`, que crea una entrevista de ejemplo sin pisar nada, y el estilo LCARS del prototipo aprobado.

Durante la historia, a petición de la usuaria, el ID de pieza pasó de letra y número (A1, B4) a un número entero único (1, 2, 3…), y se arregló el arranque (`npm run dev`) para que Ctrl+C pare todo sin preguntar.

Archivos tocados (`git diff main`):
- **Servidor:** `script_store.py` (lectura segura y piezas), `app.py` (ruta `GET /api/entrevistas/{id}/guion`), `seed_example.py` y `example/example-script.md` (comando de ejemplo), `pyproject.toml`.
- **Interfaz:** `script.ts`, `pieces.ts`, `pieceMarks.ts`, `ScriptDocument.vue`, `ScriptOutline.vue`, `App.vue`, `style.css`, `main.ts`, `public/fonts/` (tres tipografías con sus licencias), `web/package.json` (5 paquetes de TipTap 3.35.2, versión fijada).
- **Pruebas y casos compartidos:** `server/tests/` (3 ficheros), `web/src/__tests__/` (3 ficheros), `shared/piece-heading-cases.json`.
- **Raíz y arranque:** `package.json` (`seed:example`), `scripts/dev.mjs`.
- **Documentos:** `SPEC.md`, `DISCOVERY.md`, `ARCHITECTURE.md`, `ADR-002`, `BRAND.md`, `ROADMAP.md`, `BACKLOG.md`, `PLAN-ACTUAL.md` y `docs/review/` (revisiones de la historia).

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests del servidor (`uv run pytest -q`) | 67 pasan, 1 omitida (enlace a un fichero suelto: Windows pide permisos) |
| Tests de la interfaz (`npm test`) | 33 pasan |
| Lint, tipos, formato y build (`npm run check`, 9 comprobaciones) | 9 de 9 en cada uno de los 9 commits de la rama |
| Comprobación manual (la mía) | Navegador automático a 480, 700 y 1280 px: sin desbordamiento horizontal; esquema con la píldora activa siempre visible en 7 saltos arriba y abajo; comando de ejemplo probado dos veces (crea y se niega); arranque y parada de `npm run dev`; arranque sin `uv`. Los tiempos de ese navegador no valen: pinta 1 fotograma por segundo |
| Revisión crítica (preguntas con evidencia y segunda opinión) | [`h2-revision-critica.md`](h2-revision-critica.md). Tres pasadas de `review-code` con agente nuevo: 13 hallazgos, 11 arreglados y 2 descartados con motivo (uno por la usuaria). Las tres pasadas, en un solo documento: [`h2-revision-codigo.md`](h2-revision-codigo.md) |
| Revisión manual de la persona | [`h2-revision-manual.md`](h2-revision-manual.md): puntos de control de los pasos 3 a 6 hechos y "bien"; **recorrido final y casos límite pendientes** |

Criterios de aceptación cubiertos: R13 (documento continuo, esquema, clic sin animación), R17 (primera pieza; guion vacío), A13 (en lectura no se escribe nada), abrir una pieza ≤ 300 ms (medida de la usuaria: 2 ms) y uso desde 480 × 700. Detalle en los criterios C1 a C4 de `PLAN-ACTUAL.md`.

## Qué NO se pudo comprobar

- **El tiempo de apertura de forma repetible y automática:** hay una lectura de la usuaria en su navegador (2 ms). La medida automática llega con H4.
- **Cómo dibuja TipTap un guion muy grande:** el servidor lee 10 MB y 5.000 piezas en 45 ms, pero el dibujado no se midió (el navegador automático es demasiado lento para medir). El guion real, de unos 160 KB, aún no se ha cargado.
- **Enlace a un fichero suelto fuera de la carpeta de datos:** prueba omitida en esta máquina; el código lo cubre pero no está probado.
- **Otros navegadores:** solo Chrome y Edge; Firefox y Safari no.
- **Clic en un enlace de concepto dentro del texto:** sin función en H2 (llega en H7) y no se probó.
- **El lanzador (`dev.mjs`) no tiene pruebas automáticas:** se comprobó a mano.

## Decisiones y trade-offs

- **TipTap en modo lectura** (decisión 1 del plan): el mismo motor será el editor en H5, así que lo que se lee es idéntico a lo que se edita; a cambio pesa más y trae ya las extensiones de Markdown, enlaces y resaltado. Alternativa descartada: un conversor ligero para leer y TipTap solo al editar.
- **Datos de ejemplo con un comando** (decisión 2): `npm run seed:example`, que nunca sobrescribe. El guion de muestra vive una sola vez, dentro del paquete del servidor, y lo usan el comando y las pruebas.
- **Medida de apertura en el navegador** (decisión 3): el reloj del navegador y el tiempo a la vista, no una prueba automática con Playwright (unos 150 MB y solapa con H4).
- **IDs numéricos únicos** (decisión de la usuaria): un título con letra delante ya no es pieza; un encabezado que empiece por un número (`## 3 razones…`) se tomará como la pieza 3.
- **Un guion con texto se muestra siempre,** aunque no tenga piezas (decisión de la usuaria; resuelve la suposición 2 del plan). Los IDs repetidos se avisan con un cuadro rojo.
- **Dos copias de la regla del título** (servidor e interfaz), protegidas por casos compartidos (opción A de la usuaria). Alternativa para H3 o H5: que el servidor devuelva la posición de cada pieza y haya una sola regla.
- **Última pieza en ventanas muy altas:** puede quedarse unos píxeles corta de arriba; descartado por la usuaria (su título se ve igual).
- **Título de la cabecera:** muestra el nombre de la entrevista abierta, en el lugar de "Bitácora de la capitana" (petición de la usuaria, para saber siempre qué guion se lee). Un nombre largo se corta con puntos suspensivos y el nombre completo sale al pasar el ratón; medido a 480 px con 61 letras, sin desbordamiento.

## Fuera de alcance detectado

- La entrevista `ejemplo` es la de por defecto de forma provisional; cuando haya más de una, habrá que elegirla (selector).
- `fetch` del guion sin límite de tiempo: si el servidor local se cuelga, la pantalla se queda en "Cargando guion…".
- `MY-SCRIPT.md` usa IDs con letra (A1, B4…) y habrá que convertirlo a números cuando se traiga.
- `ADR-002`, `SPEC` y `DISCOVERY` mencionaban el formato antiguo: ya corregidos. `DISCOVERY.md` línea 17 describe el guion real tal como es hoy (con letras) y se queda así.
- Prettier avisa en 18 ficheros de `docs/` (no forma parte de `check`).

## Documentación actualizada

`SPEC.md` (R15, R17 y ejemplos; cabecera con fecha y motivo), `DISCOVERY.md` (glosario), `ARCHITECTURE.md` (ejemplo), `ADR-002` (nota de cambio), `BRAND.md` (las píldoras no llevan ID; fecha y motivo), `ROADMAP.md` y `BACKLOG.md` (estado de H2), `PLAN-ACTUAL.md` (registro completo de la historia).
