# Revisión de código: H16, elegir la paleta de colores

**Qué se revisó:** los cambios sin commit de la rama `historia/paletas-lcars` en `web/` y los ficheros nuevos de `web/src/palettes/`.
**Contra qué:** `docs/SPEC.md` (R18, A25 y el inventario), `docs/BRAND.md` («Paletas para elegir») y `docs/ARCHITECTURE.md` (secciones 7 y 8).

> Los números coinciden con los comentarios `REVIEW CLAUDE` del código. Las líneas son las del código sin esos comentarios.

## 🚦 Resumen

```
🔴 HIGH: 0     🟠 MEDIUM: 2     🟡 LOW: 4     ·     Sospechas sin confirmar: 0
```

El criterio A25 se cumple en la app: la lista sale al pulsar una barra, Voyager se aplica al momento, sigue tras recargar y en modo entrevista, y el resaltado conserva su color.

## 1️⃣ Hallazgos y cómo probarlos

### #1 · 🟠 MEDIUM · La zona de clic de las barras tapa el borde inferior del título

**Qué pasa:** al pulsar los 3 px de abajo del título se abren las paletas, no la lista de guiones.

```
título: de 5 a 42 px   ·   zona de las barras: desde 39 px, y va por encima
```

- 📍 **Dónde:** `web/src/shared/style.css:171-177`
- ⚠️ **Por qué importa:** estropea un botón que antes respondía en toda su altura.
- 🧪 **Cómo lo pruebas tú:**
    1. Abre `http://127.0.0.1:5198/?entrevista=ejemplo`.
    2. Baja el cursor hasta el borde inferior del título, sin salir de él, y haz clic.

    ➜ Si falla ves: la lista de paletas. Si está bien ves: la lista de guiones.
- 🤖 **Prueba automática:** reproducido con Playwright: un clic 1,5 px por encima del borde inferior de `[data-testid=interview-title]` abre `.palette-menu` y no `.interview-menu`. Vitest no lo detecta porque no calcula posiciones.
- 🔧 **Estado:** arreglado (2026-12-30): la zona de las barras de arriba empieza justo donde acaba el título. Comprobado en navegador: el borde del título abre la lista de guiones

### #2 · 🟠 MEDIUM · El rojo de Classic no llega al contraste mínimo sobre las superficies

**Qué pasa:** los títulos de los diálogos y las cabeceras de tabla usan el color del marco sobre `surface`, y ahí Classic da 4,26 : 1. BRAND acepta 4,5 : 1 como mínimo.

```
Classic:       4,59 sobre el fondo   →   4,26 sobre la superficie   (mínimo 4,5)
Nemesis Blue:  7,11 sobre el fondo   →   6,59 sobre la superficie   (BRAND dice que cumple 7)
```

- 📍 **Dónde:** `web/src/shared/style.css:50-51`; se usa en `.dialog h2` (`:801`) y `.script-document th` (`:1066`)
- ⚠️ **Por qué importa:** incumple el mínimo aceptado, y la tabla de BRAND no lo refleja porque solo cuenta el fondo.
- 🧪 **Cómo lo pruebas tú:**
    1. Elige Classic y pulsa el botón de borrar una pieza. No confirmes.
    2. Mide el título del diálogo con el inspector de color del navegador.

    ➜ Si falla ves: 4,26. Si está bien ves: 4,5 o más.
- 🤖 **Prueba automática:** los colores del diálogo se leyeron en la app (`#cf4f4f` sobre `#17131d`) y el contraste se calculó con la fórmula de WCAG. La cabecera de tabla se comprobó solo en el CSS: el ejemplo no tiene tablas.
- 🔧 **Estado:** descartado (Vanesa, 2026-12-30): la diferencia entre 4,26 y 4,5 es pequeña. Anotado como excepción en `BRAND.md`, también para Nemesis Blue

### #3 · 🟡 LOW · Con el teclado, el botón no cierra la lista y vuelve a sonar

**Qué pasa:** con la lista abierta, Intro en el codo la vuelve a abrir y repite el sonido. Al salir con el tabulador, la lista se queda abierta.

- 📍 **Dónde:** `web/src/palettes/PaletteMenu.vue:25-30`
- ⚠️ **Por qué importa:** `aria-expanded` anuncia un botón que abre y cierra, y la spec dice que suena al abrirse. Esc sí la cierra.
- 🧪 **Cómo lo pruebas tú:**
    1. Llega con el tabulador al codo de arriba y pulsa Intro dos veces.
    2. Pulsa el tabulador hasta salir de la lista.

    ➜ Si falla ves: la lista sigue abierta en los dos pasos. Si está bien ves: se cierra.
- 🤖 **Prueba automática:** reproducido con Playwright: tras dos Intro la lista sigue abierta, y tras nueve tabuladores el foco está en el buscador con la lista abierta. El sonido repetido se dedujo del código.
- 🔧 **Estado:** arreglado (2026-12-30): un segundo Intro la cierra sin sonar, y también se cierra al salir con el tabulador. Con prueba automática

### #4 · 🟡 LOW · Si la ventana encoge con la lista abierta, se sale de la pantalla

**Qué pasa:** el sitio y la altura se calculan una sola vez, al abrir.

- 📍 **Dónde:** `web/src/palettes/PaletteMenu.vue:20-23`
- ⚠️ **Por qué importa:** la spec pide que no se salga de la pantalla. Se arregla cerrándola y volviéndola a abrir.
- 🧪 **Cómo lo pruebas tú:**
    1. Abre la lista desde el remate de abajo a la derecha.
    2. Reduce mucho la altura de la ventana.

    ➜ Si falla ves: la parte de arriba cortada. Si está bien ves: la lista entera, o cerrada.
- 🤖 **Prueba automática:** reproducido con Playwright: de 760 a 350 px de alto, la lista empieza en -35 px.
- 🔧 **Estado:** arreglado (2026-12-30): la lista se cierra al cambiar el tamaño de la ventana. Con prueba automática

### #5 · 🟡 LOW · Las barras del esquema no responden con el contexto abierto

**Qué pasa:** con el contexto abierto se sigue en edición, pero el lateral está inerte y sus dos barras no abren la lista.

- 📍 **Dónde:** `web/src/App.vue:316-319` (el `inert` está en el `aside`, `:270`)
- ⚠️ **Por qué importa:** la spec dice «cualquier barra de color del marco». Las de arriba y abajo sí tienen la lista disponible.
- 🧪 **Cómo lo pruebas tú:**
    1. Abre el contexto.
    2. Pulsa las barras al pie del esquema.

    ➜ Si falla ves: nada. Si está bien ves: la lista de paletas (o la excepción escrita en la spec).
- 🤖 **Prueba automática:** reproducido con Playwright.
- 🔧 **Estado:** descartado (Vanesa, 2026-12-30): se queda así, porque con el contexto abierto esa columna está desactivada entera. Anotado en `SPEC.md`

### #6 · 🟡 LOW · Exportación sin uso y un nombre que confunde

**Qué pasa:** nadie importa `scheduleTones`, ni las pruebas. Y `paletteVariable` devuelve el color del resaltado, que justo no depende de la paleta.

- 📍 **Dónde:** `web/src/palettes/paletteSound.ts:15` y `web/src/editor/highlightColors.ts:20`
- ⚠️ **Por qué importa:** quien lea el código creerá que el resaltado cambia con la paleta.
- 🧪 **Cómo lo pruebas tú:** No se puede probar a mano: es mantenimiento del código.
- 🤖 **Prueba automática:** `grep -rn "scheduleTones\|paletteVariable" web/src`
- 🔧 **Estado:** arreglado (2026-12-30): `scheduleTones` ya no se exporta y `paletteVariable` se llama `highlightVariable`

## 2️⃣ Confianza

- ✅ **Verificados:** todos. Del #1 al #5, en la app (con los matices anotados en #2 y #3); el #6, buscando los usos.
- ❓ **Sospechas sin confirmar:** ninguna.
- 🗑️ **Descartado:**
    - Condiciones de carrera: la paleta se aplica en el mismo instante y no hay llamadas al servidor.
    - Seguridad: el valor guardado se compara con la lista cerrada de paletas antes de usarse.
    - Fallo del sonido: la lista ya está abierta, o la paleta ya cambiada, antes de sonar.
    - Pantalla pequeña: a 480 × 400 px la lista sale entera.
- **Comprobaciones, con los comentarios puestos:** 412 pruebas de Vitest, `vue-tsc` y ESLint, sin fallos.

## 3️⃣ No revisado

- Cómo suenan los tonos: no se pueden escuchar desde aquí.
- Otros navegadores (Firefox, Safari) y pantallas táctiles.
- `docs/assets/demo.gif`, `README_EN.md`, `docs/ROADMAP.md` y el prototipo.
- Que los colores coincidan con los de TheLCARS.com.
- Prettier con los comentarios puestos: no se ejecutó.
