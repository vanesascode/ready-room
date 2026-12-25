# Revisión manual: H6 Gestionar piezas

Fecha: 2026-12-18 · Revisa: Vanesa · Estado: pasada (16 de 16 bien)

## 1️⃣ Cómo arrancar

1. 💻 En la raíz del repo: `npm run dev` ➜ servidor en el puerto 8000 y web en el 5173.
2. 🌐 Abre `http://localhost:5173` en un navegador de escritorio reciente.
3. 🗂️ Datos: crea una entrevista de pruebas con tres piezas, y que la pieza 1 tenga un enlace `#2` en su texto. Antes, copia tu guion real (carpeta `backups` del guion o a mano).

> Solo para algunas pruebas: ventana normal y, para 2 o 3 pruebas, a 480 px de ancho. Para la prueba «Servidor caído», para el servidor con Ctrl+C en su terminal.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- **A20** Renombrar una pieza conserva su ID y sus enlaces.
- **A21** «+ Pieza» crea la pieza debajo de la abierta, con ID libre.
- **A22** «Borrar pieza»: cuenta los enlaces, se puede cancelar y no deja borrar la única.
- **R15** Las reglas de estructura: no se pegan piezas, ni Intro, Retroceso o Supr las rompen, ni «## x» las crea.
- **Mover y arrastrar** piezas.
- 👀 **Lo que las pruebas no ven y verás tú:** cómo se ve, el arrastre real con el ratón, el foco con Tab y el aviso del servidor caído.

## 3️⃣ Camino normal

### 🟢 Prueba 1: renombrar una pieza · A20

1. Abre la entrevista de pruebas en Leer y pulsa Editar.
2. En la pieza 2, borra entero el título y escribe otro.
3. Recarga la página.

➜ 👀 Debes ver: aparecen «Borrar pieza» y «+ Pieza»; el título nuevo sale en el esquema (sin número en el texto); tras recargar sigue, y el enlace desde la pieza 1 sigue llevando a ella.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 2: añadir una pieza debajo · A21

1. Abre la pieza 1 y pulsa «+ Pieza».
2. Escribe un título y un texto.
3. Cierra y reabre la app.

➜ 👀 Debes ver: aparece «Nueva pieza» debajo de la 1, con el título seleccionado, ID libre y el esquema actualizado; sobrevive al reinicio.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 3: añadir una pieza encima · A21

1. Pon el cursor al principio del título de la pieza 1.
2. Pulsa «+ Pieza».

➜ 👀 Debes ver: la pieza nueva queda encima de la 1.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 4: borrar una pieza enlazada · A22

1. Pulsa «Borrar pieza» en una pieza que otra enlaza.
2. Pulsa «Cancelar».
3. Vuelve a pulsar «Borrar pieza» y acepta.

➜ 👀 Debes ver: el cuadro dice cuántas piezas la enlazan; «Cancelar» no cambia nada; al aceptar, la pieza desaparece del texto y del esquema y el enlace queda roto.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 5: borrar la última pieza · A22

1. Borra todas las piezas menos una.
2. Intenta borrar la última.

➜ 👀 Debes ver: el aviso «No se puede borrar la única pieza del guion.» y no se borra.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 6: mover una pieza · R15

1. Arrastra un título del esquema a otro sitio.
2. Prueba también Alt+↑ / Alt+↓ con el título enfocado.
3. Pulsa un enlace hacia la pieza movida.
4. Pulsa Ctrl+Z.

➜ 👀 Debes ver: la pieza se mueve entera con su texto; se ve la raya de destino; el enlace sigue llevando a la misma pieza; Ctrl+Z la devuelve.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 7: no se pueden crear piezas a mano · R15

1. En el cuerpo, pega un texto con una línea `## 5 Algo`.
2. Escribe `## x` en el cuerpo.

➜ 👀 Debes ver: lo pegado se rechaza con un aviso; lo escrito se queda como texto normal.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 8: reabrir la app · A23

1. Cierra y reabre la app.

➜ 👀 Debes ver: el guion y el orden son los que dejaste; nunca sale «No encuentro…».

☑ ✅ bien   ☐ ❌ mal

## 4️⃣ Si algo falla

### 🔴 Prueba 9: vaciar el título de una pieza enlazada · R15

1. Vacía el título de una pieza que otra enlaza.
2. Pulsa fuera.
3. Prueba «Recuperar título»; repite y prueba «Quitar título».

➜ 👀 Debes ver: sale «¿Quitar el título «X»?»; «Recuperar título» lo devuelve; «Quitar título» pasa el texto a la pieza de arriba.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 10: vaciar el título de una pieza sin enlaces · R15

1. Vacía el título de una pieza que nadie enlaza y pulsa fuera.
2. Pulsa Ctrl+Z.

➜ 👀 Debes ver: se funde con la de arriba sin preguntar; Ctrl+Z la devuelve.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 11: vaciar el título de la primera pieza · R15

1. Vacía el título de la primera pieza y pulsa fuera.

➜ 👀 Debes ver: desaparece, su texto queda arriba y el esquema muestra «Introducción».

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 12: soltar un título del esquema sobre el texto · R15

1. Arrastra un título del esquema y suéltalo sobre el texto.

➜ 👀 Debes ver: no se escribe nada.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 13: dos «+ Pieza» seguidas · A21

1. Pulsa «+ Pieza» dos veces seguidas.

➜ 👀 Debes ver: la segunda queda debajo de la primera.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 14: el cuadro de borrar con el teclado · A22

1. Abre el cuadro de borrar y pulsa Tab y Escape.
2. Ábrelo otra vez, acepta y pulsa Tab.

➜ 👀 Debes ver: el foco no sale del cuadro y Escape lo cierra; tras aceptar, el foco sigue en la página.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 15: servidor caído · A22

1. Escribe algo.
2. Para el servidor (Ctrl+C en su terminal).
3. Vuelve a arrancarlo.

➜ 👀 Debes ver: el aviso «No se puede guardar: el servidor no responde…»; «+ Pieza», «Borrar pieza» y el arrastre desactivados; al volver el servidor, se guarda.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 16: arrastrar con una búsqueda escrita · R15

1. Escribe una búsqueda.
2. Intenta arrastrar un título.

➜ 👀 Debes ver: no se deja arrastrar.

☑ ✅ bien   ☐ ❌ mal

## 5️⃣ Comprobado a mano por Vanesa (2026-12-18)

- El arrastre real con el ratón: probado y bien. Las pruebas automáticas solo simulan los eventos.
- Pantallas táctiles (el arrastre nativo no funciona; Alt+↑/↓ sí) y lectores de pantalla: probado y bien.
- El caso de parar el servidor (prueba 15): bien, a mano.

## 6️⃣ Lo que no se pudo comprobar

- Guiones con cientos de piezas (rendimiento).
