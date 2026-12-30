# Revisión manual: H16, elegir la paleta de colores

Fecha: 2026-12-30 · Revisa: Vanesa · Estado: cerrada, 4 de 4 en «bien»

## 1️⃣ Cómo arrancar

1. 🌐 Abre `http://127.0.0.1:5198/?entrevista=ejemplo`, la app de prueba que ya está en marcha.
2. 🗂️ Datos: inventados. No toca tu guion.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- **A25** la paleta elegida se aplica al momento y sigue al recargar y en modo entrevista
- **R18** si la paleta guardada ya no existe, se usa Holodeck
- Las once barras abren la lista, y en modo entrevista no hacen nada
- La lista se cierra al elegir, con Esc, al pulsar fuera, al salir con el teclado y al cambiar el tamaño de la ventana
- 👀 **Lo que las pruebas no ven y verás tú:** si los colores gustan y se leen, cómo suena y si resulta cómodo.

## 3️⃣ Camino normal

### 🟢 Prueba 1: cambiar de paleta mientras escribes · A25

1. Haz clic en medio de un párrafo y escribe algo.
2. Pulsa una barra de color y elige otra paleta.
3. Sigue escribiendo, sin volver a hacer clic.

➜ 👀 Debes ver: los colores cambian y lo nuevo aparece donde estabas escribiendo.

☑ ✅ bien (Vanesa, 2026-12-30)

### 🟢 Prueba 2: el título sigue abriendo tus guiones

1. Pulsa «EJEMPLO», arriba a la derecha, justo en su borde de abajo.

➜ 👀 Debes ver: la lista de guiones, no la de paletas.

☑ ✅ bien (Vanesa, 2026-12-30)

### 🟢 Prueba 4: el resaltado sigue a la paleta · A25

1. Resalta una palabra en «Rosa» y otra en «Amarillo».
2. Cambia de paleta y abre el menú de «Resaltar».

➜ 👀 Debes ver: las palabras y el menú cambian a la vez, y lo resaltado se distingue del texto normal.

☑ ✅ bien (Vanesa, 2026-12-30). La primera vez no cambiaba, porque el plan lo dejaba fijo; se cambió y se repitió.

## 4️⃣ Si algo falla

### 🔴 Prueba 3: encoger la ventana con la lista abierta · R18

1. Pulsa una barra de abajo.
2. Haz la ventana más pequeña.

➜ 👀 Debes ver: la lista se cierra. Al pulsar otra barra, sale entera.

☑ ✅ bien (Vanesa, 2026-12-30)

## 5️⃣ Lo que no se pudo comprobar

- Cómo suena el pitido: Vanesa lo aprobó el 2026-12-29.
- Firefox, Safari y pantallas táctiles.
