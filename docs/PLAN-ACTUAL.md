# Plan: elegir la paleta LCARS

Historia H16 (nueva, sin incidencia todavía) · Estado: **en curso** (plan aprobado por Vanesa, 2026-12-29)

> Fichero temporal para gestionar esta historia. El plan de H11, en pausa, sigue en el `PLAN-ACTUAL.md` de su rama. Las casillas `[x]` se marcan solo con la prueba pasada o con tu «bien».

**Qué se quiere:** que elijas los colores de la app entre las versiones de LCARS que recoge TheLCARS.com, sin perder los de ahora.

**Qué entra y qué no:**
- **Entra y es nuevo (no está en `SPEC.md`):**
  - siete paletas: Holodeck (la de ahora), Classic, Nemesis Blue, Lower Decks, Lower Decks PADD, Picard y Voyager;
  - todas las barras de color del marco abren la lista de paletas, allí donde pulses;
  - recordar la elegida al volver a abrir la app;
  - la frase con el enlace a TheLCARS.com en los dos README (hecha).
- **No entra:** cambiar formas, tipografías o el fondo oscuro, ni crear paletas propias.

**Qué tienes que revisar y decidir:** la **decisión (1️⃣)** y los **pasos (2️⃣)**. Antes de aprobar, repasa también `SPEC.md`, `ARCHITECTURE.md`, `BRAND.md` y `CONSTITUTION.md`. `BRAND.md`, sección 5, fija hoy una sola paleta: habría que ampliarla.

**Dónde:** solo la interfaz (`web/src`). Rama `historia/paletas-lcars`, carpeta `ready-room-paletas`.

**Coste de construirla:** 0 €. No toca la IA.

## 1️⃣ Decisiones que son tuyas

### Decisión 1: ¿Los colores con los que resaltas texto cambian con la paleta?

**En llano:** resaltas en azul, rosa, lila, amarillo o naranja. En Lower Decks no hay azul ni rosa: todo son naranjas y cremas.

- **A. Se quedan fijos** — ✅ lo que marcaste en rosa sigue rosa, y los nombres del menú son ciertos · ⚠️ esos colores no son de la paleta elegida
- **B. Cambian con la paleta** — ✅ todo combina · ⚠️ «Rosa» se vería naranja, y algunos se parecerían mucho

👉 **Recomiendo A:** el resaltado significa algo para ti, y el marco no.
**Elegido:** B (Vanesa, 2026-12-30, tras probarlo; antes, A)

**Instalaciones que necesitaré:** ninguna.

## 2️⃣ Pasos

Un solo commit al final.

### Paso 1: las paletas

**Qué pasa:** cada paleta da valor a los seis colores que ya usa la app. Al elegir una, cambia toda la pantalla de golpe, sin animación.

| Paleta | Marco | Títulos | Lila | Azul | Salmón | Rosa |
|---|---|---|---|---|---|---|
| Holodeck (la de ahora) | `#ffa252` | `#ffc04b` | `#b9a2f1` | `#9cb8f3` | `#f1a380` | `#daa7d3` |
| Classic | `#cf4f4f` | `#eb943a` | `#baa4e5` | `#8899ff` | `#d29b7f` | `#fcc19f` |
| Nemesis Blue | `#6699ff` | `#88bbff` | `#ffcc99` | `#ebf0ff` | `#d29270` | `#ff8833` |
| Lower Decks | `#ff4400` | `#ffcc99` | `#ffaa44` | `#ffeecc` | `#ff9911` | `#ff7700` |
| Lower Decks PADD | `#5588ee` | `#88eeff` | `#99ccff` | `#66ccff` | `#7799dd` | `#f3f3fc` |
| Picard | `#9ea5ba` | `#ff977b` | `#37a6d1` | `#41c4f7` | `#d2d5df` | `#ff6753` |
| Voyager | `#828cad` | `#ffbb33` | `#99ccff` | `#55a7ff` | `#cc9966` | `#ffe1ca` |

- **Reglas:** los avisos y errores no cambian de color en ninguna paleta.
- 🧪 **Lo pruebas tú:** no.
- 📁 **Archivos:** `web/src/shared/style.css`, `web/src/palettes/` (nueva).
- ☑️ **Hecho:** [x] probado en un navegador real

### Paso 2: elegir y recordar 🧪

**Qué pasa:** al pasar el ratón por una barra decorativa del marco, se ilumina. Al pulsarla suenan dos tonos cortos y sale ahí la lista de paletas, con píldoras pintadas de sus colores. Al elegir una se aplica al momento, vuelven a sonar y la lista se cierra.

- **Reglas:** la lista se abre hacia donde haya más sitio y nunca se sale de la pantalla. Se cierra pulsando fuera o con Esc. Con el teclado se llega por un botón en el codo de arriba, que solo se ve al llegar con el tabulador. En el modo entrevista las barras no hacen nada, para no abrirla sin querer. Si la paleta guardada no existe, se usa Holodeck.
- 🧪 **Lo pruebas tú:**
    1. Pulsa una barra de arriba y elige «Voyager».
    2. Pulsa una barra de abajo: la lista se abre hacia arriba.
    3. Recarga la página.
    4. Despega al modo entrevista.

    ➜ Los colores son los de Voyager las tres veces, y el texto se lee bien.
- 📁 **Archivos:** `web/src/palettes/`, `web/src/App.vue`, pruebas.
- ☑️ **Hecho:** [x] «bien» de Vanesa a los colores, la lista y el sonido (2026-12-30)

### Paso 3: cierre

**Qué pasa:** `BRAND.md`, `SPEC.md` y `BACKLOG.md` al día, crédito a TheLCARS.com, revisión crítica, revisión de código, tu revisión manual e informe final. Commit y PR, con tu permiso.

- ☑️ **Hecho:** [x] documentos, revisiones, prueba de Vanesa e informe; faltan el commit y la PR

## 3️⃣ Más información y cosas a tener en cuenta

### Suposiciones que quiero que veas antes de aprobar

1. **La de ahora sigue siendo la inicial,** y se llama «Holodeck» (Vanesa, 2026-12-29), por su parecido con dos paneles «Holodeck Programming» que encontró. Sus tonos no cambian: son más suaves que los de esas imágenes, y el salmón no sale en ellas.
2. **La elección se guarda en el navegador,** como la última entrevista abierta. En otro navegador habría que elegirla otra vez.
3. **Los valores salen de TheLCARS.com** (`colors.php`, leída el 2026-12-29). Qué color va en cada sitio lo he decidido yo mirando sus demos. Es una web de fans: que sean los originales de la serie lo dice ella, y yo no lo he comprobado.
4. **Dos marcos no son exactos:** el azul de Nemesis y el gris de Picard serían demasiado oscuros para leer las etiquetas. Uso el tono más claro de su misma paleta.
5. **Los sitios se llaman como hoy** (lila, azul…) aunque el color sea otro.

### Contraste

El mínimo recomendado para texto (WCAG AA) es 4,5 a 1. `BRAND.md` pide hoy 7 a 1 y la paleta actual lo cumple. Estas bajan de 7 en algún color: Classic (4,6 en el marco), Lower Decks (5,7), Lower Decks PADD (5,8), Voyager (5,9) y Picard (6,9). Aprobar el plan acepta 4,5 como mínimo para las paletas nuevas.

### Qué podría hacerlo más grande de lo que parece

- **El calendario:** el sprint acaba el 31 de diciembre y el piloto empieza el 4 de enero. H11 es imprescindible para el piloto y esto no.
- **Conflictos con H11:** las dos tocan `App.vue`, `style.css` y este plan. La que se fusione segunda tendrá que ponerse al día.

### Registro

- 2026-12-29 · Rama y carpeta creadas. Frase de los README escrita. Plan pendiente de aprobación.
- 2026-12-29 · La paleta de ahora se llamará «Holodeck» (Vanesa).
- 2026-12-29 · Plan aprobado con la opción A, resaltados fijos (Vanesa).
- 2026-12-29 · Pasos 1 y 2 construidos: 407 pruebas de interfaz en verde y probado en navegador a 480, 600 y 900 px. Cambio: desplegable con el nombre de la paleta en vez de un botón «Paleta». Falta el «bien» de Vanesa.
- 2026-12-29 · El desplegable de la franja de abajo no convence a Vanesa (mal sitio y sin aire). Pasa al codo de arriba, con píldoras de 40 px.
- 2026-12-29 · Idea de Vanesa: sin botón visible; todas las barras decorativas abren la lista donde se pulsan, aunque se salte lo habitual en UX. Construido; 411 pruebas de interfaz en verde y las once barras probadas en navegador a tres tamaños. `BRAND.md` pide no poner efectos al pasar el ratón: se anota la excepción en el cierre.
- 2026-12-29 · Petición de Vanesa: la lista se cierra al elegir y suena un pitido al cambiar de paleta, solo ahí. El sonido es propio, creado por el navegador: los de TheLCARS.com son ficheros suyos y su licencia no permite enlazarlos.
- 2026-12-29 · Petición de Vanesa: el pitido suena también al abrir la lista.
- 2026-12-29 · El sonido gusta. Petición de Vanesa: 5 px de separación entre las piezas y su barra de desplazamiento, sin cambiar el ancho de las piezas.
- 2026-12-30 · Petición de Vanesa: en la lista, Holodeck va debajo de Classic. Sigue siendo la inicial.
- 2026-12-30 · Petición de Vanesa: la lista va en orden cronológico, por fecha de estreno: Classic, Holodeck, Voyager, Nemesis Blue, Picard, Lower Decks y Lower Decks PADD.
- 2026-12-30 · Petición de Vanesa: el año de estreno, en pequeño, junto a cada nombre. Holodeck lleva 1987, cuando aparece con ese nombre en «Encounter at Farpoint»; en la serie animada de 1974 ya salía algo parecido, la «recreation room».
- 2026-12-30 · Petición de Vanesa: GIF del README grabado de nuevo, con los mismos pasos y, al final, el cambio de paleta. Datos inventados; 23 s y 629 KB.
- 2026-12-30 · Revisión crítica (2 problemas) y de código (6 hallazgos). Vanesa decide arreglar todo menos el contraste de Classic, que queda como excepción, y las barras del esquema con el contexto abierto. Arreglado. Falta su prueba final y el commit.
- 2026-12-30 · Vanesa cambia la decisión 1 a B: el resaltado sigue a la paleta. En Nemesis Blue y Lower Decks PADD, tres colores se sustituyen por otros de su paleta para que se vean junto al texto.
- 2026-12-30 · Prueba final de Vanesa: 4 de 4 bien.
