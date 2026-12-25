# Revisión manual: H9 Contexto, configuración y cambio de guion

Fecha: 2026-12-24 · Revisa: Vanesa · Estado: hecha: 8 de 8 bien; la prueba 8 es opcional y no se hizo

## 1️⃣ Cómo arrancar

1. 💻 En la raíz del repo: `npm run dev` ➜ servidor en el puerto 8000 y web en el 5173. Si ya estaba abierta, párala con Ctrl+C y arráncala otra vez: el servidor ha cambiado.
2. 🌐 Abre `http://127.0.0.1:5173/?entrevista=qa-texto` en un navegador de escritorio reciente.
3. 🗂️ Datos: dos guiones inventados, para no tocar los tuyos. Se crean en PowerShell:

```powershell
$d = "<tu carpeta de datos>"
New-Item -ItemType Directory "$d\qa-texto", "$d\qa-vacio"
Set-Content "$d\qa-texto\guion.md" "## 1 Uno`n`nTexto de prueba.`n`n## 2 Dos`n`nOtro texto." -Encoding ascii
New-Item -ItemType File "$d\qa-vacio\guion.md"
```

> Al terminar, abre otro guion desde el título y borra a mano las carpetas `qa-texto` y `qa-vacio`.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- **#10, puntos 1 y 2** Cada texto se guarda solo en su fichero, no se mezcla con los otros ni con los de otro guion, y sigue ahí con el servidor arrancado de nuevo.
- **Sin perder texto** Si el servidor falla, la app avisa, conserva el texto y no cambia de guion; al cerrar la página con algo sin guardar, pregunta.
- **Servidor lento** Abrir Contexto dos veces no pide los textos dos veces ni los esconde.
- **Editor** Los resaltados de color, `__init__.py`, `==` y `main.py` se guardan y se reabren igual.
- 👀 **Lo que las pruebas no ven y verás tú:** cómo se ven el menú del título, las pestañas y los iconos, el ratón real y el reinicio de verdad.

## 3️⃣ Camino normal

### 🟢 Prueba 1: cambiar de guion desde el título · nuevo en H9

1. Escribe una palabra en un guion y, sin esperar, haz clic en el título y elige otro.
2. Vuelve al primero igual.
3. Abre la app sin `?entrevista=`.

➜ 👀 Debes ver: se abre cada guion, la palabra sigue en el primero y, sin `?entrevista=`, se abre el último que usaste.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 2: pegar los tres textos y reiniciar · #10, puntos 1 y 2

1. Pulsa «Contexto» y pega un texto en cada pestaña. Espera a «Guardado» en cada una.
2. Pulsa «Volver al guion».
3. Para la app, arráncala otra vez y vuelve a las pestañas.
4. Cambia a otro guion y mira sus pestañas.

➜ 👀 Debes ver: el guion sigue en el mismo punto, los tres textos siguen ahí tras reiniciar y las pestañas del otro guion no los tienen.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 3: títulos con código · hallazgo 1 de la revisión de código

1. En `qa-texto`, cambia el título «Uno» por `Comparar a == b` y «Dos» por `Fichero __init__.py`. Espera a «Guardado».
2. Mira el esquema.
3. Busca `a == b` y después `__init__`.
4. Borra la búsqueda y recarga.

➜ 👀 Debes ver: el esquema muestra los títulos sin barras `\`, cada búsqueda deja solo su pieza y todo sigue igual tras recargar.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 4: Contexto con el guion vacío · hallazgo 2

1. Haz clic en el título y elige `qa-vacio`.
2. Pulsa «Contexto» y escribe algo en Oferta. Espera a «Guardado».
3. Pulsa «Volver al guion», recarga y abre Contexto otra vez.

➜ 👀 Debes ver: el botón aparece aunque ponga «Aún no hay guion», y tu texto sigue en Oferta.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 5: guardado e iconos · hallazgo 5

1. En `qa-texto`, escribe una frase en el guion y, sin esperar, otra en la pestaña Contexto. Espera a «Guardado».
2. Para la app con Ctrl+C, arráncala y recarga.
3. Selecciona una palabra y prueba el rotulador y la cadena. Después pulsa la papelera y cancela.

➜ 👀 Debes ver: las dos frases siguen ahí; el rotulador abre los colores, la cadena abre la lista de piezas y la papelera pide confirmación.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 7: se crea `config.json` · #10, punto 3

1. Para la app con Ctrl+C y arráncala otra vez.
2. Abre tu carpeta de datos.

➜ 👀 Debes ver: un `config.json` nuevo, y la app funciona igual que antes.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 9: arreglos de la última revisión

1. Para la app con Ctrl+C, arráncala y recarga la página.
2. En un guion de prueba, cambia el título de una pieza a `R&D` y espera a «Guardado». Mira el esquema y busca `R&D`.
3. Cierra la app, abre el `guion.md` de prueba con el Bloc de notas, añade una línea `usa __init__.py aquí` y guarda. Arranca y abre ese guion.

➜ 👀 Debes ver: `R&D` tal cual en el esquema y en la búsqueda, y `__init__.py` con sus guiones bajos y sin negrita.

☑ ✅ bien   ☐ ❌ mal

## 4️⃣ Si algo falla

### 🔴 Prueba 6: el mismo texto en dos pestañas · hallazgo 4

1. Abre `qa-texto` en dos pestañas del navegador y, en las dos, entra en Contexto → CV.
2. En la primera escribe `uno` y espera a «Guardado».
3. En la segunda escribe `dos`.
4. En la segunda, haz clic en el título y elige `qa-vacio`.
5. Pulsa «Recargar» y acepta salir si el navegador pregunta. Vuelve a Contexto → CV.

➜ 👀 Debes ver: un aviso rojo en el paso 3; en el 4 no cambia de guion y te dice que copies el texto y recargues; en el 5 se lee `uno`.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 8 (opcional): `config.json` mal escrito · #10, punto 3

1. En `config.json`, cambia `[]` por `["Prueba"]`, guarda y reinicia la app.
2. Borra una comilla de `"Prueba"`, guarda y reinicia.
3. Vuelve a poner `[]`, guarda y reinicia.

➜ 👀 Debes ver: en el 1 arranca y tu cambio sigue en el fichero; en el 2 el servidor no arranca y dice la línea del error, sin mostrar «Prueba»; en el 3 vuelve a arrancar.

☐ ✅ bien   ☐ ❌ mal

## 5️⃣ Lo que no se pudo comprobar

- Que los ajustes de `config.json` protejan o limiten algo: todavía no los usa ninguna función. Se comprobará al construir la IA.
- Un lector de pantalla real con las pestañas y los iconos: los nombres están puestos y probados de forma automática, pero nadie los ha escuchado.
