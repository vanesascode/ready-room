# BRAND: Ready Room

Fecha: 2026-12-30 (H16: siete paletas LCARS para elegir, que se abren desde las barras del marco, y su sonido; antes, 2026-12-27, H10: interruptor de la IA y gasto en la franja de abajo; antes, 2026-12-25, contexto de uso: estudiar y preparar entrevistas; antes, 2026-12-24, H9: iconos sin texto en la barra, título desplegable y pestañas; antes, 2026-12-22: H7: el resaltado del texto es negrita de un color de la paleta, azul por defecto; antes, 2026-12-12, correcciones: las píldoras del esquema no llevan ID, como el prototipo aprobado; la cabecera muestra el nombre de la entrevista abierta; el esquema ya no lleva el rótulo de texto USS Enterprise (las barras de colores se quedan); los avisos con fondo propio, como el de IDs repetidos, usan un rojo intenso) · Responsable: Vanesa · Estado: aprobado (Vanesa, 2026-12-09); la dirección visual de la sección 5 la diseñó Vanesa en Figma (2026-12-08)
Sustituye a: archive/BRAND-2026-12-07.md. Cambio del 2026-12-24 (Vanesa, durante H9): Resaltar, Enlazar y Borrar pieza son iconos sin texto al lado. Motivo: la barra tenía demasiados botones. La versión anterior queda en el historial de git. Motivo del cambio de estilo: Vanesa retocó la pantalla de Lectura en Figma y cambió el estilo a una interfaz tipo LCARS (Star Trek, nave del capitán Picard). Donde la sección 5 contradice a las anteriores, **manda la 5**. Cambio del 2026-12-22 (Vanesa, durante la demo y H7): el resaltado del texto deja de ser fondo rosa y pasa a texto en negrita del color elegido (azul por defecto; también rosa, lila, ámbar y naranja). Motivo: el fondo rosa tapaba la lectura; los colores salen de la paleta para cambiarlos en un solo sitio. La versión anterior queda en el historial de git.
Origen: respuestas de Vanesa a las preguntas del design system (2026-12-07) más `[Propuesta]` en los valores concretos. No hay marca previa. Es una app personal con dos usos a partes iguales: estudiar y tomar apuntes, y preparar entrevistas, donde se lee de un vistazo en una ventana pequeña junto a la videollamada.

## 0. Lo que Vanesa decidió

| Pregunta | Respuesta |
|---|---|
| Personalidad | Cercana y cálida |
| Tema | Claro y oscuro; claro por defecto |
| Color de acento | Violeta |
| Densidad y tipografía | Cómoda; tipografía del sistema |
| Referencia estética | [fastify.dev](https://fastify.dev/) |
| Animaciones | Ninguna |
| Accesibilidad | No indicó requisitos; se aplica la base de la sección 2 (`[Propuesta]`) |

**Sobre la referencia de Fastify.** Solo pude leer su estructura y sus textos, no sus colores, tipografías ni espaciados (la lectura no incluye las hojas de estilo). Por eso no copio valores: tomo del sitio lo que sí se vio y marco todo lo demás como `[Propuesta]`. Lo tomado: textos breves y seguros, etiquetas pequeñas tipo `// sección`, bloques de código con cabecera, insignias de estado y tarjetas simples. Si pasas una captura o los colores que te gustan de ese sitio, ajusto los valores.

## 1. Identidad y tono

- **Personalidad:** cercana y cálida en las palabras, sobria y técnica en la forma. Habla como un compañero que te ayuda a prepararte, no como un sistema.
- **Idioma y tratamiento:** español; tuteo. Frases cortas y directas, en el estilo conciso de Fastify, pero amables.
- **Errores:** qué pasó y qué hacer, sin culpar ni jerga. Ejemplo: "No se pudo guardar. Tu texto sigue aquí; reintento en 4 s."
- **Estados vacíos:** dicen qué falta y cómo seguir. Ejemplo: "Aún no hay guion. Empieza a escribir tu primera pieza."
- **Voz de la IA:** frases cortas, siempre con la fuente. Nunca afirma que algo "es verdad"; propone y cita. Cuando algo no está respaldado, lo marca como `[CONFIRM]` y no lo sugiere. Ejemplo: "En B4 dices que decidiste tú la caché; en D1, que seguiste el patrón existente. Fuente: B4 y D1."
- **Etiquetas de tipo** (hallazgo, hueco, qué enfatizar): pequeñas, en monoespaciada y con prefijo `//`. Ejemplo: `// hueco`.

## 2. Sistema visual (tokens)

Todos los valores son `[Propuesta]`; se ajustan al ver el prototipo con la ventana real. Para **ver** los valores (Markdown solo muestra el código), abre la [guía de estilo](prototype/style-guide.html) en el navegador; la de la sección 5 es la vigente.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| Fondo | `#FBFAF8` | `#17141C` | Superficie principal (neutro cálido) |
| Superficie | `#FFFFFF` | `#1F1B26` | Tarjetas, barra de pregunta |
| Texto | `#1F1B24` | `#ECE8F0` | Cuerpo; contraste mínimo 7:1 |
| Texto secundario | `#5B5663` | `#B4AEBF` | Etiquetas y ayudas; contraste mínimo 4,5:1 |
| Acento (violeta) | `#5B3FD1` | `#A78BFA` | Acciones principales, pieza activa, enlaces de concepto |
| Acento suave | `#EFEAFB` | `#2B2340` | Fondo de la pieza activa y de la pregunta del simulacro |
| Línea | `#E2DEE8` | `#332E3D` | Bordes de 1 px |
| Resaltado de búsqueda | `#FFE08A` | `#5C4A00` | Texto coincidente |
| Éxito | `#2E7D32` | `#6FCF74` | Guardado, pieza encontrada |
| Error | `#C62828` | `#F28B8B` | Fallos de guardado, envío bloqueado |
| Aviso | `#B26A00` | `#F0B050` | Techo de gasto cerca, `[CONFIRM]` |

| Elemento | Valor |
|---|---|
| Tipografía | Del sistema (`system-ui`, sans-serif). Monoespaciada del sistema (`ui-monospace`) solo en etiquetas `//` y código |
| Tamaños | Cuerpo 16 px con interlineado 1,6; esquema 14 px; título de pieza 18 px; etiquetas 13 px |
| Espaciado | Escala de 4 px (4, 8, 12, 16, 24) |
| Radios | 8 px |
| Sombras | Ninguna; separación con línea de 1 px |
| Densidad | Cómoda |
| Tema | Sigue el del sistema al abrir; botón para cambiarlo, y se recuerda la elección |

**Accesibilidad (base `[Propuesta]`):** contraste de texto de cuerpo ≥ 7:1 y de texto secundario ≥ 4,5:1 en ambos temas (se mide con una herramienta al aplicar los valores, no se da por hecho); todo se usa con teclado, con foco visible de 3 px en el color de acento; el estado nunca depende solo del color; el tamaño del texto sigue el del navegador, de modo que se puede ampliar.

## 3. Dirección de interfaz y movimiento

- **Estilo:** de lectura y sin ruido. El texto del guion manda; el esquema es de apoyo. Tarjetas simples con borde.
- **Iconos:** pocos, con etiqueta de texto al lado; ninguno que dependa solo del color. **Excepción (Vanesa, 2026-12-24):** en la barra de edición, Resaltar (rotulador), Enlazar (cadena) y Borrar pieza (papelera) van sin texto para ocupar menos; su nombre sale al pasar el ratón y lo lee el lector de pantalla.
- **Animación: ninguna.** Ni transiciones al abrir una pieza, ni al cambiar de tema, ni efectos al pasar el ratón. **Excepción (Vanesa, 2026-12-29):** las barras de color del marco se iluminan al pasar por encima, porque es la única pista de que se pueden pulsar. Los cambios de estado son inmediatos. El cronómetro del simulacro no cuenta como animación porque es un dato.

## 4. Qué NO hacer (versión 2026-12-07; ver la sección 5 para lo que cambia)

- Degradados, sombras, fondos decorativos y animaciones de cualquier tipo.
- Emojis en errores o avisos críticos.
- Jerga técnica en mensajes ("409", "token", "payload").
- Ventanas emergentes que tapen el texto durante el simulacro.
- Depender solo del color para indicar estado.
- Usar el violeta para éxito, error o aviso: esos colores quedan reservados.
- Tono frío o de sistema ("Operación completada"); mejor "Guardado".

## 5. Dirección visual LCARS (Vanesa, Figma, 2026-12-08)

**Fuente de verdad visual:** la pantalla "Lectura · LCARS" del archivo de Figma Ready Room - estilo visual, retocada por Vanesa a partir de un borrador mío. Los valores de abajo se leyeron de ese archivo (colores, fuentes y radios exactos); los contrastes los calculé yo. Si el archivo cambia, el archivo manda y se actualiza esta sección.

**Concepto:** la interfaz de una nave estelar (estilo LCARS): fondo casi negro, barras y "codos" redondeados de color en los bordes, botones y piezas como píldoras de colores, títulos en mayúsculas condensadas y etiquetas pequeñas en monoespaciada. Es una app personal y local.

### Colores (tema oscuro; es el diseñado)

| Token | Valor | Uso visto en la pantalla | Contraste (texto sobre este fondo) |
|---|---|---|---|
| Fondo | `#0B0A0F` | Fondo de la ventana; también el color del texto sobre las píldoras | — |
| Superficie | `#17131D` | Búsqueda, tarjeta de resultado | — |
| Línea | `#34283D` | Bordes de 1 px, separador, raíl de las barras de progreso | — |
| Texto | `#F3EBF5` | Cuerpo del guion | 16,9 : 1 sobre fondo |
| Texto secundario | `#C5B9CB` | Texto de apoyo, ID de pieza no activa | 10,5 : 1 |
| Naranja | `#FFA252` | Botón principal "Editar", marco superior, cabecera de tarjeta, etiquetas `// esquema`, color de resaltado | 9,9 : 1 |
| Ámbar | `#FFC04B` | Título de la pieza activa, píldora de la pieza activa, barras, color de resaltado («Amarillo») | 12,1 : 1 |
| Lila | `#B9A2F1` | Píldora y título de otra pieza, "antes", etiquetas, color de resaltado | 8,9 : 1 |
| Azul | `#9CB8F3` | Píldora de pieza, estado "Guardado", **resaltado del texto por defecto** (`==texto==`, en negrita y sin fondo) | 9,9 : 1 |
| Salmón | `#F1A380` | Píldora de pieza | 9,7 : 1 |
| Rosa | `#DAA7D3` | Píldora de pieza, color de resaltado | 9,8 : 1 |

Todos los pares anteriores superan el 7 : 1 que fija la sección 2 (texto oscuro sobre cada color de píldora: entre 8,9 y 12,1 : 1). Cálculo hecho con la fórmula de contraste de WCAG; no he medido con una herramienta externa.

### Paletas para elegir (Vanesa, 2026-12-29, H16)

Los seis colores de arriba, del naranja al rosa, son la paleta **Holodeck**, con la que se abre la app la primera vez. Hay otras seis. Cambian esos seis colores en toda la app; el fondo, la superficie, la línea, los textos y los colores de éxito, error y aviso son siempre los mismos.

| Paleta | Naranja (marco) | Ámbar (títulos) | Lila | Azul | Salmón | Rosa | Contraste mínimo |
|---|---|---|---|---|---|---|---|
| Classic | `#CF4F4F` | `#EB943A` | `#BAA4E5` | `#8899FF` | `#D29B7F` | `#FCC19F` | 4,6 : 1 |
| Holodeck (la inicial) | `#FFA252` | `#FFC04B` | `#B9A2F1` | `#9CB8F3` | `#F1A380` | `#DAA7D3` | 8,9 : 1 |
| Voyager | `#828CAD` | `#FFBB33` | `#99CCFF` | `#55A7FF` | `#CC9966` | `#FFE1CA` | 5,9 : 1 |
| Nemesis Blue | `#6699FF` | `#88BBFF` | `#FFCC99` | `#EBF0FF` | `#D29270` | `#FF8833` | 7,1 : 1 |
| Picard | `#9EA5BA` | `#FF977B` | `#37A6D1` | `#41C4F7` | `#D2D5DF` | `#FF6753` | 6,9 : 1 |
| Lower Decks | `#FF4400` | `#FFCC99` | `#FFAA44` | `#FFEECC` | `#FF9911` | `#FF7700` | 5,7 : 1 |
| Lower Decks PADD | `#5588EE` | `#88EEFF` | `#99CCFF` | `#66CCFF` | `#7799DD` | `#F3F3FC` | 5,8 : 1 |

- **Contraste:** el mínimo de la tabla es sobre el fondo de la página. Ahí, Holodeck y Nemesis Blue cumplen el 7 : 1 de la sección 2; para las demás, Vanesa acepta un mínimo de 4,5 : 1.
- **Excepción (Vanesa, 2026-12-30):** las cabeceras de tabla y el título de las ventanas de confirmación usan el color del marco sobre la superficie, algo más clara. En Classic se quedan en 4,26 : 1, y en Nemesis Blue, en 6,59 : 1. Se dejan así: la diferencia es pequeña.
- **Los colores del resaltado cambian con la paleta** (Vanesa, 2026-12-30): cada uno toma el color de su columna, en el texto y en el menú de «Resaltar». Sus nombres (azul, rosa, lila, amarillo y naranja) son los de Holodeck. Dos excepciones, porque el color sería casi igual que el del texto: en Nemesis Blue, el azul usa el de los títulos y el amarillo, el salmón; en Lower Decks PADD, el rosa usa el salmón.
- **Cómo se elige:** se pulsa cualquier barra de color del marco, sin ningún botón que lo anuncie. Es un guiño a sabiendas de que se salta lo habitual. La lista sale donde se pulsa, con una píldora de 40 px por paleta, pintada con sus colores, y el año de estreno en pequeño. Van por orden de estreno.
- **Sonido:** dos tonos cortos y suaves al abrir la lista y al cambiar de paleta, y en ningún otro sitio. Los crea el navegador; no son los de ninguna web.
- **Origen:** los valores son de [TheLCARS.com](https://www.thelcars.com/colors.php), una web de fans, leídos el 2026-12-29. El reparto entre marco, títulos y píldoras es propio. El azul de Nemesis Blue y el gris de Picard son el tono claro de su paleta, para que se lean las etiquetas del marco.

### Tipografía

| Uso | Fuente | Tamaños vistos |
|---|---|---|
| Títulos, botones y píldoras | Oswald Medium, en mayúsculas | 15 a 28 px |
| Cuerpo del guion y búsqueda | Inter Regular | 14 y 15,5 px |
| Etiquetas `//`, IDs y datos | JetBrains Mono (Regular y Medium) | 10 a 12 px |

Las tres son fuentes que **no son del sistema**: la app local tendrá que incluirlas en el repo (con su licencia) o cargarlas desde el servidor local, para que funcione sin conexión. Verificar la licencia al instalar `[Doc]`. Esto cambia la decisión del 2026-12-07 de "tipografía del sistema".

### Forma y composición

- **Marco:** un "codo" redondeado naranja arriba a la izquierda unido a una barra horizontal; en la parte inferior, un codo y barras cortas de colores con el texto `FLOTA ESTELAR / LCARS`. **Desde 2026-12-27 esa franja lleva también el interruptor de la IA y el gasto del mes** (decisión de Vanesa): píldora azul encendida, gris apagada; el gasto pasa a amarillo de aviso o a rojo, siempre con texto; por debajo de 760 px se quitan las barras cortas y el rótulo para que quepan. Cabecera con el título en ámbar sobre barras de colores: el prototipo pone `BITÁCORA DE LA CAPITANA`; **desde 2026-12-12 la app muestra ahí el nombre de la entrevista abierta** (decisión de Vanesa), y si no cabe lo corta con puntos suspensivos. **Desde 2026-12-24 el título se despliega** (triángulo a su derecha): las opciones van separadas 6 px, solo una se resalta en naranja y el guion abierto va en ámbar.
- **Pestañas (Contexto, CV, Oferta):** píldoras azules; la abierta, en ámbar y subrayada, para no depender solo del color.
- **Esquema:** columna de píldoras de color (una por pieza, colores rotando entre salmón, ámbar, lila, azul y rosa) con solo el título en Oswald (sin ID: decisión de Vanesa, 2026-12-12, igual que en el texto). La pieza activa se distingue por una marca oscura en el borde derecho de la píldora y por tener su título en la zona de texto en ámbar (no solo por el color).
- **Pie del esquema:** barras de colores (se quedan) y, en el prototipo, el rótulo `USS ENTERPRISE / NCC-1701-D`. **El rótulo de texto se quitó de la app el 2026-12-12 (Vanesa)** para dar más espacio a las píldoras; las barras y el pie con `FLOTA ESTELAR / LCARS` se quedan.
- **Texto:** sin etiqueta de ID (el ID existe pero no se muestra; decisión de Vanesa, 2026-12-09), título en mayúsculas del color de la pieza, párrafo en Inter, enlace de concepto subrayado en lila.
- **Tarjeta de resultado:** cabecera naranja con `// RESULTADO`, cifras grandes en Oswald y una barra de progreso bajo cada cifra.
- **Radios:** esquinas muy redondeadas en píldoras y codos (12 a 17 px) y barras de 2 a 6,5 px; no hay sombras ni degradados.

### Comportamiento responsive y desplazamiento (Vanesa, 2026-12-08)

- **Prioridad: muy responsive.** La interfaz debe funcionar desde 480 px de ancho hasta pantalla completa sin desbordarse. Regla del marco: **la pieza naranja (el codo) ocupa todo el espacio libre** y lo demás (barras, bloques, texto, remates) tiene tamaño fijo y se pega a los bordes.
- **Un solo valor para el ancho de las píldoras:** `--pill-w` (hoy 140 px). El brazo del codo de arriba y el de abajo, el ancho del esquema y el inicio de las barras salen de él. Vanesa lo ajustará a su gusto; todo lo demás se mueve con él.
- **Márgenes y huecos:** margen exterior del marco 12 px (el mismo que la búsqueda y el esquema); hueco de 5 px entre bloques, y 9 px entre el bloque lila y el texto del pie, y entre ese texto y el remate.
- **Cabecera:** con la ventana ancha, búsqueda, "Guardado", Editar, Analizar y Simulacro van en una sola fila y la búsqueda ocupa el espacio que sobra; por debajo de 700 px los botones bajan juntos a su propia fila.
- **Barras de desplazamiento extra finas** en todo el desplazamiento (el del texto y el de las píldoras): 4 px, pulgar del color del marco, pista transparente; en Firefox, el modo fino del navegador. El esquema reserva ese hueco para que la píldora no cambie de ancho cuando aparece la barra, y deja 5 px entre las dos.
- **Guía de estilo visual:** `prototype/style-guide.html` (antes `brand-preview.html`) muestra los valores de esta sección con ejemplos reales: colores y su contraste, tipografías, componentes, marco y barras de desplazamiento.

### Qué cambia respecto a las secciones 0 a 4

| Antes (2026-12-07) | Ahora (sección 5) |
|---|---|
| Claro por defecto; acento violeta | Oscuro con varios colores (naranja, ámbar, lila, azul, salmón, rosa); el violeta único desaparece |
| Tipografía del sistema | Oswald, Inter y JetBrains Mono |
| Referencia estética: fastify.dev | LCARS (Star Trek) |
| Tono "cercano y cálido, sobrio" | Sigue siendo cercano, pero con vocabulario de nave (por ejemplo "Bitácora de la capitana"); se mantiene el tuteo y las frases cortas |
| "Sin decoración ni fondos decorativos" | Decoración permitida solo como marco LCARS (codos y barras de color); sigue sin haber degradados, sombras ni animación |

### Decisiones de Vanesa (2026-12-08)

| # | Tema | Decisión | Efecto |
|---|---|---|---|
| B1 | Temas | **Solo oscuro**, con los colores de la pantalla de Figma. No hay tema claro ni botón de tema | Se retiran del prototipo el botón y los colores claros; la tabla de tokens de la sección 2 queda como histórico |
| B2 | Éxito, error y aviso | Aceptado: rojo `#F28B8B` (error), verde `#6FCF74` (éxito, por ejemplo "hallazgo útil") y `#F0B050` (aviso) **solo** para esos estados, nunca para píldoras o decoración. "Guardado" se queda azul como en el diseño | El estado no depende solo del color: lleva siempre texto | **Cambio 2026-12-12 (Vanesa):** el `#F28B8B` se ve salmón, no rojo. Un aviso con **fondo** de error (por ejemplo "Hay IDs de pieza repetidos") usa rojo `#A31515` con texto blanco (contraste 7,8 : 1); el `#F28B8B` queda para texto e iconos de error sobre el fondo oscuro.
| B3 | Colores de las píldoras | **Solo rotan**, por posición en el esquema (salmón, ámbar, lila, azul, rosa). No significan nada | Una pieza cambia de color si se inserta otra antes; es esperado |
| B4 | Marcas | **Los nombres se quedan** ("Star Trek", "USS Enterprise", "NCC-1701-D", "LCARS"): es una app personal y no comercial. Riesgo anotado: si el repo o el README se hacen públicos, son marcas de terceros; es decisión tuya mantenerlos. **2026-12-25 (Vanesa):** el README explica la inspiración en Star Trek y LCARS, con un aviso de que es un proyecto de fan y las marcas son de sus propietarios | Apartado «Inspiración» del README |
| B5 | Otras pantallas | **Estilo aplicado al HTML** (todas las pantallas del prototipo). No se rehacen en Figma | Hecho el 2026-12-08 (ver la sección 9 de `SPEC.md`) |
