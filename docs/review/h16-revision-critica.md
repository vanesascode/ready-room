# Revisión crítica: H16, elegir la paleta de colores

Fecha: 2026-12-30 · Historia: H16, elegir la paleta de colores · Diff: rama `historia/paletas-lcars`, cambios sin commit · Contestada por: agente juez nuevo (Claude Opus 5.6) · Revisión de código: hecha, 6 hallazgos, en `h16-revision-codigo.md`

**Resultado:** R18 y A25 se cumplen en el navegador. Hay 2 problemas, ninguno rompe datos: el contraste de Classic en dos sitios (pregunta 2) y el cursor que se pierde al elegir paleta mientras escribes (pregunta 7).

**Comprobaciones ejecutadas por el juez:** vitest 1/2 ➜ 12 ficheros, 214 pruebas en verde · vitest 2/2 ➜ 11 ficheros, 198 en verde (412 en total) · `vue-tsc`, `eslint` y `prettier --check` ➜ sin errores.

## 1️⃣ Las 7 preguntas

### 1. ¿Sigue los patrones del repo y las normas de código limpio?

- **Imité** (deducido del código por el juez): `web/src/interviews/interviews.ts` · leer y guardar una preferencia en `localStorage` con dos funciones pequeñas; `palettes.ts:17-24` hace lo mismo. El cierre con Esc o pulsando fuera reutiliza `web/src/shared/useDismiss.ts`, como los otros menús. La carpeta sigue `ARCHITECTURE.md`, sección 8: lógica en `.ts`, estado en `usePalette.ts`, vista en `.vue`, y `App.vue` solo une.
- **Patrón nuevo (y por qué):** dos.
  - El atributo `data-opens-palette` marca las barras, y un único oyente de clics en `document` (`PaletteMenu.vue`, `onClick`) abre la lista. Evita pasar eventos desde once barras repartidas en dos componentes.
  - `data-palette` en `<html>` cambia las variables CSS (`style.css`, desde la línea 41). El mismo atributo pinta cada píldora de la lista con sus colores, sin repetir valores en TypeScript.

### 2. ¿Cambió más de lo pedido?

- `web/src/palettes/palettes.ts` · nuevo · las siete paletas, la inicial, leer y guardar
- `web/src/palettes/usePalette.ts` · nuevo · aplica la elegida a la página y la guarda al cambiar
- `web/src/palettes/PaletteMenu.vue` · nuevo · la lista y el botón para el teclado
- `web/src/palettes/menuPlace.ts` · nuevo · calcula hacia dónde se abre
- `web/src/palettes/paletteSound.ts` · nuevo · los dos tonos
- `web/src/palettes/palettes.test.ts` · nuevo · 9 pruebas
- `web/src/App.vue`, `web/src/layout/AppBottomBar.vue` · modificados · montan la lista y marcan las once barras
- `web/src/editor/highlightColors.ts` · modificado · el resaltado usa variables propias, `--highlight-*`
- `web/src/shared/style.css` · modificado · colores de las paletas, la lista, la zona pulsable y los 5 px del esquema
- `README.md`, `README_EN.md`, `docs/assets/demo.gif` · modificados · enlace a TheLCARS.com y GIF nuevo
- `docs/SPEC.md`, `BRAND.md`, `ARCHITECTURE.md`, `BACKLOG.md`, `ROADMAP.md`, `PLAN-ACTUAL.md` · modificados · documentación al día
- **Fuera de lo pedido:** ninguno. Los 5 px del esquema, el sonido, los años, el orden y el GIF están en el registro del plan como peticiones de Vanesa · **Duplicados o lógica mezclada:** ninguno. Los valores de Holodeck salen dos veces en `style.css` (paleta y resaltado) a propósito: uno cambia y el otro no.

⚠️ Problema (bajo): en Classic, dos textos no llegan al mínimo aceptado de 4,5 : 1. `BRAND.md` (sección 5) dice que su mínimo es 4,6, pero ese cálculo es sobre el fondo de la página. Las cabeceras de tabla (`web/src/shared/style.css:1066`) y el título de los diálogos (`style.css:801`) van en `#CF4F4F` sobre la superficie `#17131D`: **4,26 : 1**. Sobre esa superficie, Nemesis Blue también baja de 7 : 1 (6,59), aunque `BRAND.md` dice que lo cumple.
🧪 Cómo verlo: elige Classic en un guion con una tabla y mide el color de la cabecera contra su fondo. Medido en navegador con una tabla añadida a la página: `rgb(207, 79, 79)` sobre `rgb(23, 19, 29)`, 15 px, peso 500. Esperado: 4,5 o más.

Resuelto: se queda así por decisión de Vanesa (2026-12-30), porque la diferencia es pequeña. `BRAND.md` lo recoge como excepción y ya no dice que Nemesis Blue cumpla 7 : 1 en esos dos sitios.

### 3. ¿Qué alternativas descartó y por qué?

Tomadas de `docs/PLAN-ACTUAL.md`:

- Que el resaltado cambie con la paleta → se queda fijo: «Rosa» se vería naranja en Lower Decks.
- Un botón «Paleta» y luego un desplegable en la franja de abajo → no convencieron a Vanesa (mal sitio y sin aire); ahora se abre desde cualquier barra.
- Los sonidos de TheLCARS.com → su licencia no permite enlazarlos, según el plan (no lo he comprobado); los crea el navegador.
- El azul exacto de Nemesis y el gris exacto de Picard → demasiado oscuros para las etiquetas; se usa el tono claro de su paleta.

### 4. ¿Hay casos límite probados?

- **Entrada vacía** (nada guardado): `the first time it opens with Holodeck` ➜ en verde; en navegador, `holodeck` y nada en `localStorage`.
- **Datos corruptos** (paleta guardada que no existe): `a saved palette that no longer exists falls back to Holodeck` ➜ en verde.
- **Fallo de red o timeout:** No aplica: elegir paleta no llama al servidor. En la prueba de navegador hubo 0 peticiones que no fueran GET.
- **Permisos insuficientes:** no hay prueba en el repo. Lo provoqué en navegador: sin `AudioContext`, la lista se abre y la paleta cambia, con un error en consola; si `localStorage` falla al escribir, el color cambia igual, pero no se recuerda ni se avisa.
- **A25 de principio a fin** (navegador, 480 × 700): Voyager al momento ➜ marco `rgb(130, 140, 173)`; igual tras recargar. El modo entrevista lo probé con Classic: conserva los colores y tiene 0 barras pulsables. El texto resaltado en azul siguió en `rgb(156, 184, 243)` en Holodeck, Voyager, Classic y Picard.
- **La lista sale entera:** pulsé todas las barras visibles a 480, 600, 900 y 1400 px de ancho, y con 320 px de alto ➜ siempre dentro de la pantalla; con 320 px de alto se desplaza por dentro. A 760 px o menos hay 9 barras, porque dos ya se ocultaban antes.
- **Sin prueba automática:** que el resaltado no cambie con la paleta (parte de R18 y A25). Solo está comprobado a mano, con el azul; los otros cuatro colores usan el mismo mecanismo (`style.css:24-28`).

### 5. ¿Es lo más simple?

- Si tuviera que dejarlo en la mitad de código, sobraría: el sonido (30 líneas), los años y abrir la lista donde se pulsa (`menuPlace.ts`, 23 líneas). Los tres son peticiones de Vanesa. No veo código sin uso.

### 6. ¿Cumple las reglas de seguridad y errores?

- **Zonas sensibles:** ninguna de autenticación, dinero, datos personales ni llamadas externas. Lo único que se escribe es el nombre de la paleta en el navegador: `web/src/palettes/palettes.ts:22-24`.
- **Dónde se valida y limpia lo que viene de fuera:** `web/src/palettes/palettes.ts:17-20` · lo guardado solo se acepta si está en la lista; si no, Holodeck.
- **Secretos del flujo y cómo se comprobó que no salen en registros, errores ni interfaz:** no usa ninguno. Revisado el diff de código completo.

### 7. ¿Dónde falla y qué suposiciones oculta?

⚠️ Problema (bajo): si cambias de paleta mientras escribes, el cursor no vuelve al texto. `choose()` en `web/src/palettes/PaletteMenu.vue` lleva siempre el foco al botón del codo, también cuando se abrió con el ratón. Lo siguiente que escribes no entra en el guion, y Intro vuelve a abrir la lista con su pitido.
🧪 Cómo verlo: haz clic en un párrafo, pulsa una barra, elige Picard y pulsa Intro. Resultado real: el foco queda en `palette-trigger` y la lista se abre otra vez. Esperado: seguir escribiendo donde estabas.

Resuelto: pulsar una barra o una paleta con el ratón ya no quita el cursor del texto. Comprobado en navegador: lo que se escribe después de elegir, o de cerrar con Esc, sigue donde estaba. También se cierra la lista al salir con el tabulador.

- **Con el teclado,** salir de la lista con el tabulador no la cierra: queda abierta sobre el texto, con el foco en la búsqueda, hasta pulsar Esc.
- **Pulsar otra vez una barra** con la lista abierta no la cierra: la abre de nuevo y suena.
- **Dos pestañas abiertas:** cada una mantiene su paleta hasta recargar; se guarda la última elegida.
- **Se da por hecho** que el navegador tiene `AudioContext` y deja escribir en `localStorage`. Si no, ocurre lo de la pregunta 4.
- **No comprobado:** que los valores coincidan con TheLCARS.com, los años de estreno, cómo suena el pitido y el contenido del GIF.

## 2️⃣ Antes de fusionar (para ti, 3 minutos)

1. Lee solo: `web/src/palettes/palettes.ts` (los tipos y la validación de la pregunta 6) y `web/src/palettes/palettes.test.ts`. No hay cambios en la API ni en el esquema de datos.
2. Ejecuta (o pide el registro real) las pruebas y un caso de error provocado a propósito: los de los «⚠️ Problema» de arriba sirven.
3. Si el agente no explica por qué escribió algo, se borra y se pide más simple.

---

Ficheros abiertos: `C:\Users\vanesa\.claude\skills\review-and-qa\references\critical-review.md`, `C:\Users\vanesa\.claude\skills\review-and-qa\assets\critical-review.template.md`; en `C:\Users\vanesa\Documents\learning-2027\ready-room-paletas`: `docs/PLAN-ACTUAL.md` (entero); el diff de `README.md`, `README_EN.md`, `docs/ARCHITECTURE.md`, `docs/BACKLOG.md`, `docs/BRAND.md`, `docs/ROADMAP.md`, `docs/SPEC.md`, `web/src/App.vue`, `web/src/editor/highlightColors.ts`, `web/src/layout/AppBottomBar.vue` y `web/src/shared/style.css`; además, partes de `docs/BRAND.md`, `web/src/App.vue` y `web/src/shared/style.css`; enteros, `web/src/editor/highlightColors.ts`, `web/src/shared/useDismiss.ts` y los seis de `web/src/palettes/`. Con búsquedas de texto vi líneas sueltas de otros ficheros de `web/src` (`interviews/interviews.ts`, `shared/ConfirmDialog.vue`, `editor/editorExtensions.ts` y pruebas) y de `docs/*.md` (primer nivel). No abrí nada de `docs/review/`, ningún `.env` ni `ready-room-data`.
