# Revisión manual: H8 Enlazar conceptos

Fecha: 2026-12-23 · Revisa: Vanesa · Estado: pasada (14 de 14 bien, 2026-12-23)


## 1️⃣ Cómo arrancar

1. 💻 En la raíz del repo: `npm run dev` ➜ servidor en el puerto 8000 y web en el 5173 (si ya la tienes abierta, basta con recargar).
2. 🌐 Abre `http://localhost:5173` en un navegador de escritorio reciente.
3. 🗂️ Datos: la entrevista de ejemplo, inventada. Si no existe, créala con `npm run seed:example` en la raíz del repo y ábrela. Así no tocas tu guion real. Antes de borrar una pieza, la app guarda una copia fechada, pero si quieres volver al ejemplo limpio, borra la carpeta `ejemplo` de tu carpeta de datos y vuelve a crearla.

> Solo para la prueba 8: ventana estrecha, de unos 480 px de ancho.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- **A17** El enlace se guarda como `[texto](#ID)`, sigue al reabrir y lleva a su pieza.
- **A18** Un enlace a una pieza que no existe se marca roto al abrir, el clic no falla y el texto no se pierde.
- **A23** Con la primera pieza borrada, abrir, enlazar, quitar y cambiar de modo nunca dicen «No encuentro…».
- **Flujo 5** La búsqueda sin tildes ni mayúsculas, las flechas y Enter, el botón desactivado con su motivo, el menú del enlace y sus tres acciones, y que se cierra con Esc, clic fuera o al escribir.
- **Borrar o fundir** una pieza enlazada marca el enlace como roto en el momento.
- 👀 **Lo que las pruebas no ven y verás tú:** cómo se ven la lista, el menú y el enlace roto, el ratón real, el Ctrl+K de tu navegador y el ancho estrecho.

## 3️⃣ Camino normal

### 🟢 Prueba 1: enlazar con el botón · A17, R14

1. En la pieza «Quién soy», selecciona con el ratón las palabras «cuatro años».
2. Pulsa «Enlazar» en la barra de formato.
3. Escribe «fallos» en el buscador y pulsa Enter.
4. Recarga la página.
5. Pulsa el cohete para pasar al modo entrevista y haz clic en «cuatro años».

➜ 👀 Debes ver: la lista sale centrada bajo el botón, con todas las piezas menos «Quién soy»; al escribir solo queda «Cómo trato los fallos», resaltada en naranja; tras Enter, «cuatro años» queda en lila y subrayado; tras recargar sigue enlazado; en la entrevista, el clic te lleva a «Cómo trato los fallos».

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 2: enlazar solo con el teclado · Flujo 5

1. Vuelve a edición. En «Pruebas», selecciona una palabra.
2. Pulsa Ctrl+K.
3. Mira la lista sin tocar nada.
4. Pulsa la flecha abajo dos veces y luego Enter.

➜ 👀 Debes ver: Ctrl+K abre la lista y no hace nada del navegador; al abrir no hay ninguna pieza resaltada; las flechas mueven el resaltado naranja; Enter enlaza la palabra a la segunda pieza de la lista.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 3: el menú del enlace · Flujo 5

1. En «Quién soy», haz clic sobre la palabra enlazada «arquitectura».
2. Pulsa «Ir a «Qué es la arquitectura para mí»».

➜ 👀 Debes ver: un menú pequeño justo debajo del enlace con «Ir a «Qué es la arquitectura para mí»» en lila, «Cambiar destino» en azul y «Quitar enlace» en salmón; «Ir a» te lleva a esa pieza.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 4: cambiar el destino · Flujo 5

1. Vuelve a «Quién soy» y haz clic en «arquitectura».
2. Pulsa «Cambiar destino».
3. Elige «Monolito modular frente a microservicios».
4. Haz clic otra vez en «arquitectura».

➜ 👀 Debes ver: la lista se abre con «Reemplazar enlace» encima del buscador, con algo de margen; al elegir, el menú dice ahora «Ir a «Monolito modular frente a microservicios»».

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 5: quitar un enlace · R14

1. Con el menú de «arquitectura» abierto, pulsa «Quitar enlace».
2. Recarga la página.

➜ 👀 Debes ver: «arquitectura» se queda como texto normal, sin lila ni subrayado, y sigue así tras recargar.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 6: reemplazar seleccionando · Flujo 5

1. En «Decisión de la caché», selecciona entera la palabra enlazada «fallos».
2. Pulsa «Enlazar» y elige «Pruebas».

➜ 👀 Debes ver: la lista dice «Reemplazar enlace»; después, el clic en «fallos» ofrece «Ir a «Pruebas»».

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 7: el menú se cierra solo · Flujo 5

1. Abre el menú de un enlace y pulsa Esc.
2. Ábrelo otra vez y haz clic en otra parte del texto.
3. Ábrelo otra vez y escribe una letra.
4. Ábrelo otra vez y desplaza el texto con la rueda del ratón.

➜ 👀 Debes ver: el menú desaparece las cuatro veces; tras Esc el cursor sigue en el texto; la letra se escribe en el texto (bórrala después).

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 8: ventana estrecha

1. Estrecha la ventana a unos 480 px.
2. Selecciona una palabra y pulsa «Enlazar».
3. Cierra la lista y haz clic en un enlace que esté cerca del borde derecho.

➜ 👀 Debes ver: la lista y el menú caben enteros en la pantalla, sin barra horizontal; los botones del menú pasan a otra línea si no caben.

☑ ✅ bien   ☐ ❌ mal

## 4️⃣ Si algo falla

### 🔴 Prueba 9: cuándo no se puede enlazar · Flujo 5

1. Sin seleccionar nada, pasa el ratón por «Enlazar».
2. Selecciona parte de un título y pasa el ratón por «Enlazar».
3. Selecciona desde el final de una pieza hasta el principio de la siguiente, pasa el ratón por «Enlazar» y pulsa Ctrl+K.

➜ 👀 Debes ver: el botón está desactivado y dice por qué: «Selecciona el texto que quieres enlazar», «Los títulos no se enlazan» y «El texto seleccionado está en dos piezas: enlaza dentro de una»; Ctrl+K muestra ese último motivo en un aviso.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 10: búsqueda sin resultados · Flujo 5

1. Selecciona una palabra y pulsa «Enlazar».
2. Escribe «zzz».
3. Pulsa Enter y luego Esc.

➜ 👀 Debes ver: «Ninguna pieza con «zzz»»; Enter no hace nada; Esc cierra la lista, el cursor vuelve al texto y la palabra sigue sin enlace.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 11: borrar una pieza enlazada · A18, A22

1. Abre «Riesgos de la IA» y pulsa «Borrar pieza».
2. Lee la confirmación y acepta.
3. Ve a «IA aplicada», pasa el ratón por «riesgos de la IA» y haz clic en él.
4. Recarga la página y mira el enlace.
5. Pasa al modo entrevista y haz clic en él.

➜ 👀 Debes ver: la confirmación dice «Está enlazada desde 1 pieza. Los enlaces quedarán rotos.»; «riesgos de la IA» se ve en rojo y tachado, con «Esta pieza ya no existe» al pasar el ratón; el menú solo ofrece «Cambiar destino» y «Quitar enlace»; tras recargar sigue roto; en la entrevista sale «No encuentro esa pieza.» y nada se rompe.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 12: fundir una pieza enlazada · R15

1. En edición, borra entero el título de «Cómo trato los fallos».
2. Haz clic en el texto de otra pieza.
3. Acepta la pregunta.

➜ 👀 Debes ver: la app pregunta antes de fundir y dice que otras piezas la enlazan y esos enlaces quedarán rotos; al aceptar, el texto pasa a la pieza de arriba y los enlaces que apuntaban a ella («fallos», si no lo cambiaste en la prueba 6, y «cuatro años» de la prueba 1) se ven rojos y tachados al momento.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 13: deshacer devuelve el enlace · A18

1. Justo después de la prueba 12, pulsa Ctrl+Z hasta que vuelva la pieza.

➜ 👀 Debes ver: la pieza vuelve con su título y sus enlaces dejan de verse rotos.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 14: primera pieza borrada · A23

1. Abre «Quién soy» y pulsa «Borrar pieza»; acepta.
2. Recarga la página.
3. Enlaza una palabra y quítale el enlace desde su menú.
4. Pulsa el cohete y vuelve a edición.

➜ 👀 Debes ver: tras recargar se abre «Mi trayectoria en una frase», la primera que queda; en ningún momento aparece «No encuentro esa pieza».

☑ ✅ bien   ☐ ❌ mal

## 5️⃣ Lo que no se pudo comprobar

- El aspecto en tu pantalla de la lista, el menú y el enlace roto: las pruebas automáticas no miran estilos y no abrí tu app para editar datos.
- Un lector de pantalla con la lista y el menú.
- Un guion muy largo: los enlaces rotos se recalculan en cada cambio del texto; con el tamaño de un guion normal no se nota, pero no se ha medido.
