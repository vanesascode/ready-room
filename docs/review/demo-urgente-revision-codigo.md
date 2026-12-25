# Revisión de código: demo urgente (subrayar y resaltar, modo entrevista, tablas, «Leer»)

**Qué se revisó:** el cambio sin commit de la rama `demo-urgente` sobre `origin/main` (`c34f390`): `git diff HEAD` de `web/` (App.vue, ScriptDocument.vue, editorExtensions.ts, pieceHeading.ts, style.css, package.json y 5 ficheros de pruebas adaptados) y los ficheros nuevos `ShipIcon.vue`, `readAloud.ts` y sus 4 ficheros de pruebas. `npm run check` pasa entero (9 de 9: 243 pruebas web y 102 de servidor).
**Contra qué:** los 7 puntos pedidos para la demo (subrayar y resaltar, modo entrevista con cohetes, solo dos modos, tablas GFM con `<br>` y escape seguro de párrafos, entrevista `demo` por defecto, botón «Leer», adaptar las pruebas), `CLAUDE.md`, `docs/CONSTITUTION.md`, `docs/SPEC.md` (R2, R16, Flujo 6, A13, A15, A19) y `docs/ARCHITECTURE.md` sección 8.

> El ID de cada hallazgo coincide con el del comentario `REVIEW CLAUDE` del código. De mayor a menor riesgo.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 4     ·     Sospechas sin confirmar: 1 (#5) y 1 por confirmar con la usuaria (#2)
```

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · El escape solo protege la primera línea del párrafo

**Qué pasa:** el escape nuevo pone `\` delante de `- `, `1. `, `a) `… solo al principio del párrafo. Tras un salto de línea dentro del párrafo (Mayús+Intro), una línea que empieza por `- ` o `1. ` se guarda sin escapar y al recargar es una lista.

```
Escribes «primera», Mayús+Intro, «- segunda»   →   se guarda "primera  \n- segunda"
Recargas                                        →   un párrafo «primera» y una lista «segunda»
Debería                                         →   seguir siendo un solo párrafo con dos líneas
```

- 📍 **Dónde:** `web/src/editorExtensions.ts:23-25` (comentario en la línea 13)
- ⚠️ **Por qué importa:** lo pedido era que el escape de párrafos fuera seguro; el texto no se pierde, pero su forma cambia sola al recargar. Ya pasaba antes con las listas (el código anterior no las escapaba); el cambio arregla la primera línea y deja las demás. Los `##` tras un salto sí los frena `pieceGuard.ts:23`.
- 🧪 **Cómo lo pruebas tú:** con la app en modo normal
    1. En el cuerpo de una pieza escribe «primera»
    2. Pulsa Mayús+Intro y escribe «- segunda»
    3. Espera a «Guardado» y recarga la página

    ➜ Si falla ves: «segunda» con viñeta, como lista. Si está bien ves: «- segunda» como texto, en la línea de debajo de «primera»
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: abrir el editor con `editorExtensions()`, `setHardBreak()`, `insertContent("- segunda")`, `getMarkdown()` y volver a abrirlo; los tipos salen `["heading","paragraph","bulletList"]`. Igual con `1. segunda`. Con `No. segunda`, `ej. segunda` y `2. segunda` no pasa
- 🔧 **Estado:** abierto

### #2 · 🟠 MEDIUM (por confirmar) · El cohete de despegue no está junto al título de la cabecera

**Qué pasa:** lo pedido era un cohete de despegue junto al título de la cabecera; el botón está en la barra de abajo, al lado de «FLOTA ESTELAR / LCARS».

- 📍 **Dónde:** `web/src/App.vue:693` (comentario en la 687); el título está en `web/src/App.vue:416`
- ⚠️ **Por qué importa:** en la demo, el control para entrar al modo entrevista no está donde se pidió. Si la usuaria aceptó después moverlo abajo, se descarta.
- 🧪 **Cómo lo pruebas tú:**
    1. `npm run dev` y abre la app
    2. Mira dónde está el cohete

    ➜ Si falla ves: el cohete abajo, en la barra del pie. Si está bien ves: el cohete arriba, junto al nombre de la entrevista
- 🤖 **Prueba automática:** no disponible: es una cuestión de colocación, y la sección 8 de la arquitectura prohíbe probar la maquetación
- 🔧 **Estado:** abierto

### #3 · 🟡 LOW · La búsqueda no encuentra frases que cruzan el carácter escapado

**Qué pasa:** tras guardar, `guion.md` contiene `Sr\. García`, `No\. Nunca` o `1\. uno`, y la búsqueda en «esquema y texto» compara contra ese Markdown sin quitar la `\`.

```
Párrafo «Sr. García dijo que no.»   →   guardas   →   buscas «Sr. García»   →   «No hay piezas…»
```

- 📍 **Dónde:** el escape en `web/src/editorExtensions.ts:23-25` (comentario en la línea 18); el arreglo iría en `web/src/search.ts:32` (`visibleText`)
- ⚠️ **Por qué importa:** la búsqueda es el momento crítico; las palabras sueltas se siguen encontrando, pero una frase copiada tal cual, no.
- 🧪 **Cómo lo pruebas tú:**
    1. Escribe un párrafo nuevo que empiece por «Sr. García dijo que no.»
    2. Espera a «Guardado»
    3. Busca «Sr. García» con «esquema y texto» marcado

    ➜ Si falla ves: «No hay piezas con «Sr. García»». Si está bien ves: la pieza en el esquema
- 🤖 **Prueba automática:** reproducido con una prueba temporal ya borrada: `searchPieces("## 1 Uno\n\nSr\\. García dijo que no.\n", [{id:"1",title:"Uno"}], "Sr. García", "titles+body")` da `[]`; sin la `\` da la pieza 1
- 🔧 **Estado:** abierto

### #4 · 🟡 LOW · La entrevista por defecto no coincide con la que crea el comando de ejemplo

**Qué pasa:** sin `?entrevista=`, la app abre `demo`. Si no existe, el aviso manda ejecutar `npm run seed:example`, que crea `ejemplo`, no `demo`; el aviso no se va. El README sigue diciendo «Sin nada, abre `ejemplo`».

- 📍 **Dónde:** `web/src/App.vue:28` (comentario en la 23), el aviso en `web/src/App.vue:154`, `server/src/server/seed_example.py:7`, `README.md:67`
- ⚠️ **Por qué importa:** en un equipo sin la carpeta `demo` (por ejemplo, el de la demo), el aviso lleva a un callejón sin salida.
- 🧪 **Cómo lo pruebas tú:**
    1. Con una carpeta de datos sin `demo`, abre `http://127.0.0.1:5173/`
    2. Ejecuta `npm run seed:example` y recarga

    ➜ Si falla ves: «No existe la entrevista «demo». Crea los datos de ejemplo con npm run seed:example.» también después. Si está bien ves: un aviso que te dice qué hacer de verdad
- 🤖 **Prueba automática:** no disponible: depende de qué se decida (cambiar el aviso o el comando)
- 🔧 **Estado:** abierto

### #5 · 🟡 LOW (sospecha) · Un aviso tardío de la voz anterior puede cortar la lectura nueva

**Qué pasa:** `onend` y `onerror` de cada frase solo miran el flag compartido `running`. En Chrome, `cancel()` avisa de forma asíncrona con un error `interrupted`; si pulsas «Parar» y enseguida «Leer», ese aviso puede llegar con la lectura nueva ya en marcha y terminarla (el botón vuelve a «Leer» mientras suena la primera frase) o lanzar una segunda cadena.

- 📍 **Dónde:** `web/src/readAloud.ts:82-91` (comentario en la 96)
- ⚠️ **Por qué importa:** un fallo raro, solo con doble clic rápido; no rompe datos.
- 🧪 **Cómo lo pruebas tú:** en Chrome, con el guion abierto
    1. Pulsa «Leer» y espera a que hable
    2. Haz doble clic rápido sobre «Parar»

    ➜ Si falla ves: el botón vuelve a «Leer» mientras sigue sonando una frase, o se oyen frases saltadas. Si está bien ves: «Parar» y la lectura empieza de nuevo limpia
- 🤖 **Prueba automática:** no disponible: es una sospecha; en la prueba simulada habría que llamar al `onerror` de la frase anterior después de `start()`
- 🔧 **Estado:** abierto

### #6 · 🟡 LOW · La prueba de la tabla no comprueba que el `<br>` se guarde

**Qué pasa:** la prueba solo mira que el texto contenga «Línea uno» y «Línea dos»; si el `<br>` se perdiera, seguiría en verde. El código funciona hoy: la prueba temporal guardó `Línea uno<br>Línea dos`, y también las barras `\|` dentro de una celda.

- 📍 **Dónde:** `web/src/__tests__/markdownRoundTrip.test.ts:27` (comentario en la 22)
- ⚠️ **Por qué importa:** lo pedido (que el `<br>` sobreviva) no está protegido por ninguna prueba.
- 🧪 **Cómo lo pruebas tú:** no se puede probar a mano: es una prueba que falta
- 🤖 **Prueba automática:** añadir `expect(editor.getMarkdown()).toContain("Línea uno<br>Línea dos")`
- 🔧 **Estado:** abierto

> Gravedad: 🔴 HIGH, 🟠 MEDIUM, 🟡 LOW. Las pruebas no gastan dinero ni crean datos en plataformas.

## 2️⃣ Confianza

- ✅ **Verificados** (se abrió el código y a quien lo llama): #1, #3 y #6 con pruebas temporales ya borradas; #4 leyendo `seed_example.py` y `README.md`.
- ❓ **Sospechas sin confirmar:** #5 (falta probarlo en Chrome con doble clic). #2 está verificado en el código, pero falta confirmar con la usuaria si la colocación cambió después de pedirla.
- 🗑️ **Descartado:**
  - El escape de palabras de 1 a 3 letras (`ej\.`, `No\.`) parecía de más, pero hace falta: sin él, el Markdown de TipTap lee «ej. mi método» como lista ordenada y se pierde «ej.».
  - Tablas: `|` dentro de una celda e Intro o Mayús+Intro en una celda se guardan bien (como `\|` y `<br>`) y la tabla sobrevive.
  - Arrancar ya editable no guarda nada al abrir (la prueba «taking off and landing without typing sends nothing» lo cubre).
  - La restricción de marcas de `PieceHeading` solo quita el subrayado de los títulos; resaltar, negrita y enlaces ya se permitían antes.
  - Resaltado en azul y negrita: vive solo en `style.css`, y ninguna prueba mira colores ni clases de estilo (cumple la sección 8). Las pruebas usan `.tiptap`, `mark` y `u` como elementos, igual que las anteriores.
  - Las pruebas adaptadas no se ablandan: cada prueba del botón de modo pasa a probar despegar y aterrizar con la misma comprobación.
  - No hay comentarios de código nuevos y todo el código está en inglés.
  - Con IDs repetidos, «Leer» empezaría en el último repetido; solo pasa editando el fichero a mano y ya hay aviso de IDs repetidos.

## 3️⃣ No revisado

- La voz real en el navegador (Web Speech API): no lancé la app. En concreto, el corte conocido de Chrome en frases largas (cuando no llega `onend`, el botón se quedaría en «Parar») y si hay una voz española en el equipo de la demo.
- El aspecto visual (cohetes, botones, tablas, resaltado azul): no se abrió en un navegador.
- Documentos: la SPEC sigue hablando de «modo lectura» y «modo Edición» (R2, A13, sección 9) y dice que el formato es «solo Markdown» (R16), mientras que el subrayado se guarda como `<u>` (HTML) y ahora hay tablas. No es un fallo del código: lo pidió la usuaria. Los documentos están sin actualizar.
- `package-lock.json` solo se miró por encima (añade `@tiptap/extension-table` 3.35.2, la misma versión que el resto de TipTap).

## 4️⃣ Qué se hizo con cada hallazgo (2026-12-21, tras revisarlos Vanesa)

| # | Decisión | Qué se cambió | Prueba |
|---|---|---|---|
| 1 | Arreglado | `web/src/editorExtensions.ts`: los dos escapes usan las banderas `gm`, así protegen también cada línea tras un salto (Mayús+Intro) | `markdownRoundTrip.test.ts`: «a line that starts with «- segunda» / «1. segunda» after a line break stays text after saving» (falla sin el arreglo) |
| 2 | Descartado | Nada: el cohete va junto a «FLOTA ESTELAR / LCARS», que es donde lo pidió Vanesa; el encargo al revisor lo describía mal | — |
| 3 | Arreglado | `web/src/search.ts`: `MARKDOWN_ESCAPE` quita la barra de los escapes antes de comparar | `search.test.ts`: «characters escaped when saving are searched as typed» (falla sin el arreglo) |
| 4 | Arreglado | `web/src/App.vue`: el aviso dice que se cree la carpeta, o `ejemplo` con `npm run seed:example` y se abra con `?entrevista=ejemplo`; `README.md` dice que abre `demo` | La prueba existente de `App.test.ts` sigue pasando sin cambios |
| 5 | Arreglado | `web/src/readAloud.ts`: cada lectura tiene un número (`session`) y los avisos de una voz anterior se ignoran | `readAloud.test.ts`: «a late notice from a cancelled voice does not stop the new reading» (falla sin el arreglo) |
| 6 | Arreglado | `markdownRoundTrip.test.ts` comprueba que se guarda `Línea uno<br>Línea dos` | La propia prueba |

Comentarios `REVIEW CLAUDE` retirados del código. `npm run check`: 9 de 9, 247 pruebas web y 102 de servidor (1 omitida).
