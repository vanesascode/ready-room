# Revisión manual: demo-urgente (formato, modo entrevista, tablas y lectura en voz alta)

Fecha: 2026-12-21 · Revisa: Vanesa · Estado: pasada (12 de 12 bien)

## 1️⃣ Cómo arrancar

1. 💻 Si la app no está ya en marcha, en la raíz del repo: `npm run dev` ➜ servidor en el puerto 8000 y web en el 5173. Si ya la tenías abierta, basta con recargar la página.
2. 🌐 Abre Chrome o Edge en el ordenador de la demo, con el sonido activado.
3. 🗂️ Datos: las pruebas que **escriben** se hacen en la entrevista ficticia `http://127.0.0.1:5173/?entrevista=ejemplo`, para no tocar tu guion. Las que **solo leen** se hacen en tu guion, `http://127.0.0.1:5173/` (abre `demo`). Si no tienes `ejemplo`, créala antes con `npm run seed:example`.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- Subrayar se guarda como `<u>` y resaltar como `==texto==`, y los dos botones solo aparecen al editar.
- Al despegar, el texto queda en solo lectura y desaparecen los botones de edición; al aterrizar, vuelve todo.
- Las tablas, con `<br>` dentro de una celda, se guardan y se recargan iguales.
- Un párrafo que empieza por «- », «1. » o «#», también después de un Mayús+Intro, sigue siendo texto al recargar.
- La entrevista por defecto es `demo`.
- «Leer» empieza por la pieza abierta, hace la pausa de los títulos, cambia a «Parar», y despegar lo corta; un doble clic Parar→Leer no rompe la lectura nueva.
- La búsqueda encuentra «Sr. García» aunque el fichero guarde `Sr\. García`.
- 👀 **Lo que las pruebas no ven y verás tú:** cómo se ve (azul, cohetes, tablas), la voz real y sus pausas, y lo que pasa con el ratón y el teclado de verdad.

## 3️⃣ Camino normal

### 🟢 Prueba 1: el resaltado se ve en negrita azul

1. Abre `?entrevista=ejemplo`.
2. Selecciona una palabra de cualquier párrafo.
3. Pulsa el botón de resaltar.

➜ 👀 Debes ver: la palabra en **negrita y azul** de la paleta, sin fondo rosa. El botón de resaltar queda marcado mientras el cursor está en ella.

☑ ✅ bien

### 🟢 Prueba 2: subrayado y resaltado sobreviven a recargar

1. Subraya otra palabra con su botón (o Ctrl+U).
2. Espera a que ponga «Guardado».
3. Recarga la página (F5).

➜ 👀 Debes ver: la palabra subrayada sigue subrayada y la de la prueba 1 sigue en negrita azul.

☑ ✅ bien

### 🟢 Prueba 3: una línea con guion tras un salto sigue siendo texto

1. En un párrafo de `ejemplo`, escribe «primera», pulsa Mayús+Intro y escribe «- segunda».
2. Espera a «Guardado» y recarga la página.

➜ 👀 Debes ver: «- segunda» sigue debajo de «primera» como texto, con su guion, no convertida en una lista con viñeta.

☑ ✅ bien

### 🟢 Prueba 4: la tabla de tu guion se ve bien

1. Abre tu guion: `http://127.0.0.1:5173/`.
2. Busca «Qué aporto» y abre la pieza «⭐ Qué aportaré al equipo».

➜ 👀 Debes ver: una tabla de tres columnas legible, con cada prueba de la tercera columna en su propia línea y lo resaltado en negrita azul.

☑ ✅ bien

### 🟢 Prueba 5: despegar deja solo lo imprescindible

1. En tu guion, pulsa el cohete que despega, junto a «FLOTA ESTELAR / LCARS».

➜ 👀 Debes ver: desaparecen el marco de arriba, la barra de abajo, el estado de guardado y las líneas de tiempos. Queda el esquema, el buscador y el texto. No hay botones de formato ni de piezas, ni «Leer».

☑ ✅ bien

### 🟢 Prueba 6: despegado no se puede escribir, pero los enlaces saltan

1. Despegada, haz clic en el texto e intenta escribir.
2. Busca «agentes de IA», abre la pieza de logística farmacéutica y pincha el enlace «Has construido agentes de IA».

➜ 👀 Debes ver: no se escribe nada. El enlace te lleva a la pieza «❗❗Has construido agentes de IA o MCP?».

☑ ✅ bien

### 🟢 Prueba 7: aterrizar devuelve la pantalla normal

1. Pulsa el cohete que aterriza.

➜ 👀 Debes ver: vuelven el marco, la barra de abajo, el estado de guardado y los botones. Puedes volver a escribir.

☑ ✅ bien

### 🟢 Prueba 8: «Leer» con voz española, desde la pieza abierta

1. En tu guion, pincha en el esquema una pieza de la mitad, por ejemplo «Por qué Encamina».
2. Pulsa «Leer».

➜ 👀 Debes ver y oír: el botón cambia a «Parar». Una voz en español de España lee **el título de esa pieza** (no la primera del guion), con una pausa clara antes y después del título, y sigue con su texto.

☑ ✅ bien

### 🟢 Prueba 9: «Parar» y despegar cortan la voz

1. Con la voz sonando, pulsa «Parar».
2. Pulsa «Leer» otra vez y, mientras suena, pulsa el cohete que despega.

➜ 👀 Debes ver: en los dos casos la voz se calla al momento. Tras «Parar» el botón vuelve a «Leer». Al aterrizar, «Leer» vuelve a aparecer.

☑ ✅ bien

### 🟢 Prueba 10: la búsqueda encuentra frases con puntos

1. En `?entrevista=ejemplo`, crea un párrafo nuevo que **empiece** por «Sr. García dijo que no».
2. Espera a «Guardado».
3. En el buscador, marca «esquema y texto» y escribe «Sr. García».

➜ 👀 Debes ver: el esquema se filtra a la pieza donde escribiste ese párrafo.

☑ ✅ bien

## 4️⃣ Si algo falla

### 🔴 Prueba 11: doble clic rápido en Parar y Leer

1. Pulsa «Leer» y, en cuanto suene, haz doble clic rápido: «Parar» y enseguida «Leer».

➜ 👀 Debes ver: la lectura vuelve a empezar y sigue sonando con el botón en «Parar». No se corta sola ni se oyen dos voces a la vez.

☑ ✅ bien

### 🔴 Prueba 12: una entrevista que no existe

1. Abre `http://127.0.0.1:5173/?entrevista=nope`.

➜ 👀 Debes ver: el aviso «No existe la entrevista «nope»…», que dice que crees su carpeta, o la entrevista «ejemplo» con `npm run seed:example` y la abras con `?entrevista=ejemplo`.

☑ ✅ bien

## 5️⃣ Lo que no se pudo comprobar

- La voz real: el entorno del agente no tiene altavoces. Depende de que el ordenador de la demo tenga una voz española instalada. Si no hay ninguna, el navegador usa otra voz.
- Chrome a veces deja de leer frases muy largas sin avisar. Si en la prueba 8 la voz se para a media pieza y el botón se queda en «Parar», anótalo: la app lee frase a frase para evitarlo, pero no se ha probado en el navegador real.
- El aspecto visual (azul, cohetes, tablas) no se ha mirado en un navegador real en esta revisión.
