# Revisión manual: H2 Leer el guion

Fecha: 2026-12-12 · Revisa: Vanesa · Estado: en curso (los puntos de control de los pasos 3 a 6 están hechos; falta el recorrido final y los casos límite)

> Instrucciones: anota "bien" o "mal" y lo que veas. Lo marcado "bien (Vanesa, 2026-12-12)" lo comprobaste tú durante la construcción y no hace falta repetirlo, salvo que quieras. Borra estas notas al terminar.

## Cómo arrancar

- Comando, en la raíz del repo: `npm run dev`. Se abre en `http://127.0.0.1:5173/`. Para parar: un solo Ctrl+C.
- Datos de ejemplo: `npm run seed:example` crea la entrevista `ejemplo` en tu carpeta de datos (`C:\ruta\a\tu\carpeta-de-datos`). Si ya existe, se niega y no toca nada. Si la tuya es de antes del cambio de IDs (con `A1`, `B4`), bórrala y ejecútalo de nuevo.
- Requisitos: Chrome o Edge reciente; para el tamaño, abre las herramientas del navegador (F12) y usa el modo de dispositivo a 480 × 700.

## Ya cubierto por tests automáticos (no hace falta repetirlo)

- **R13 (documento continuo y esquema):** el esquema y el documento salen del mismo guion; el clic en el esquema salta a la pieza y la marca; la pieza activa cambia con el scroll; cada ID tiene un solo destino aunque se repita (33 pruebas de interfaz).
- **R17 (primera pieza; guion vacío):** se abre con la primera pieza marcada, también si el guion empieza en la 10; sin piezas dice "Aún no hay guion. Empieza a escribir." (pruebas de servidor y de interfaz).
- **A13 (en lectura no se escribe nada):** el documento no es editable y no existe ninguna ruta que escriba el guion: PUT, POST, PATCH y DELETE (pruebas de interfaz y de servidor).
- **Lectura segura:** IDs hostiles (`..`, `a/b`…), enlaces fuera de la carpeta de datos, texto que no es UTF-8, bloques de código, comando de ejemplo que no sobrescribe (67 pruebas de servidor, 1 omitida).

## Puntos de control durante la historia

| Paso | Qué hacer | Qué debería ver | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 3 | `npm run seed:example` | `Created …\ejemplo\guion.md` y el fichero en la carpeta de datos | — | bien (Vanesa, 2026-12-12) | Al principio no veías la carpeta: está fuera del repo |
| 4 | Abrir `?entrevista=vacia`, `?entrevista=ejemplo` y `?entrevista=nope` | Estado vacío; guion cargado; aviso con `npm run seed:example` | R17 | bien (Vanesa, 2026-12-12) | |
| 5 | Recorrer el ejemplo y hacer clic en tres piezas | Documento continuo; cada clic salta a su pieza sin animación; el texto no se puede editar; sin IDs a la vista | R13, A13 | bien (Vanesa, 2026-12-12) | Quitados los IDs de las píldoras a tu petición |
| 6 | Scroll, clic en varias piezas y la medida, a 480 × 700 | La marca sigue a la pieza; el tiempo de apertura en la columna lateral | R13, §7 | bien (Vanesa, 2026-12-12) | Apertura: 2 ms (límite 300) |
| 6 | Pulsar Ctrl+C una vez | Se para todo, sin preguntar nada | — | bien (Vanesa, 2026-12-12) | Cambio del lanzador |

## Recorrido de punta a punta

| # | Dónde entrar y qué hacer | Qué debería ver | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 1 | `npm run dev` y abrir `http://127.0.0.1:5173/` | Marco naranja arriba y abajo, el nombre de la entrevista (`ejemplo`) como título, esquema a la izquierda con píldoras de colores y el guion a la derecha. La primera pieza ("Quién soy") marcada con una barra oscura en su píldora | R13, R17 | | |
| 2 | Recorrer todo el documento con la rueda del ratón, de arriba abajo | La marca del esquema avanza con la pieza que ves; la píldora marcada siempre está a la vista en la columna | R13 | | |
| 3 | Hacer clic en la 3.ª, la 10.ª y la última píldora | Cada una salta a su pieza, con el título arriba y sin animación. Debajo del esquema sale "Última apertura de pieza: N ms (máximo 300)", con N de 300 o menos | R13, §7 | | Anota los tres números |
| 4 | Hacer clic dentro del texto y escribir algo | No cambia nada | A13 | | |
| 5 | Mirar los títulos y el esquema | Ninguna pieza muestra su ID (ni el texto ni las píldoras) | R13 | | |
| 6 | Reducir la ventana a 480 × 700, a unos 700 px y a pantalla completa | En ningún ancho hay barra de desplazamiento horizontal ni nada fuera de la ventana | §7 | | |

## Fallos y casos límite

Las carpetas de prueba van en `C:\ruta\a\tu\carpeta-de-datos`. Al terminar se borran (último paso de la tabla).

| # | Qué provocar | Qué debería pasar | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 1 | Crear una carpeta vacía `vacia` y abrir `?entrevista=vacia` | "Aún no hay guion. Empieza a escribir." | R17 | bien (Vanesa, 2026-12-12) | Ya probado en el paso 4 |
| 2 | Abrir `?entrevista=nope` | Aviso "No existe la entrevista «nope»" con `npm run seed:example` | R17 | bien (Vanesa, 2026-12-12) | Ya probado en el paso 4 |
| 3 | Crear `repetida` con un `guion.md` que tenga dos veces `## 1 …` y abrir `?entrevista=repetida` | Cuadro rojo con el aviso de IDs repetidos que nombra el `1`; el guion se muestra y el esquema lista las dos piezas | — | | |
| 4 | Crear `solotexto` con un `guion.md` de texto suelto, sin ningún `## 1 …`, y abrirla | Se muestra el texto (no "Aún no hay guion") y el esquema queda vacío | R17 | | |
| 5 | Crear `latin` con un `guion.md` que no sea UTF-8 y abrirla | "No se puede cargar el guion"; la página sigue en pie con su marco | — | | Comando abajo |
| 6 | Arrancar solo la interfaz (`cd web` y `npm run dev`), con el servidor apagado | "No se puede conectar con el servidor" y "No se puede cargar el guion"; la página no se rompe | — | | |
| 7 | Ejecutar `npm run seed:example` por segunda vez | `Nothing was written … already exists and is left untouched` y no cambia el fichero | — | | |
| 8 | Poner en `ejemplo` un título con letra delante (`## A1 Prueba`) | No se toma como pieza: sale como texto normal (el formato antiguo ya no vale) | — | | Opcional; restaura con `seed:example` tras borrarlo |
| 9 | Limpiar: borrar las carpetas `vacia`, `repetida`, `solotexto` y `latin` | La carpeta de datos queda solo con tus entrevistas | — | | |

Comandos para crear las pruebas (PowerShell, en cualquier carpeta):

```
$d = "C:\ruta\a\tu\carpeta-de-datos"
New-Item -ItemType Directory "$d\vacia" | Out-Null
New-Item -ItemType Directory "$d\repetida" | Out-Null
Set-Content "$d\repetida\guion.md" "## 1 Uno`n`nTexto.`n`n## 1 Otra vez`n`nMás texto.`n" -Encoding utf8
New-Item -ItemType Directory "$d\solotexto" | Out-Null
Set-Content "$d\solotexto\guion.md" "Solo texto, sin ningún título de pieza.`n" -Encoding utf8
New-Item -ItemType Directory "$d\latin" | Out-Null
[IO.File]::WriteAllBytes("$d\latin\guion.md", [byte[]](35,35,32,49,32,233,10))
```

Para limpiar: `Remove-Item "$d\vacia","$d\repetida","$d\solotexto","$d\latin" -Recurse`

## Qué NO se pudo comprobar

- **Tiempo de apertura repetible y automático:** solo hay una lectura tuya (2 ms). La medida automática llega con H4 (decisión 3 del plan).
- **Un guion muy grande en el navegador:** el servidor lo lee y analiza en 45 ms con 10 MB y 5.000 piezas, pero no medí cómo lo dibuja TipTap. Tu guion real (unos 160 KB) no se ha cargado todavía.
- **Ventanas muy altas:** con una ventana de unos 1000 px de alto, la última pieza puede quedarse unos píxeles corta de la parte de arriba. Lo descartaste (su título se ve igualmente).
- **Otros navegadores:** solo Chrome y Edge. Firefox usa la alternativa para las barras de desplazamiento y Safari no se probó.
- **Clic en un enlace de concepto del texto (el subrayado lila):** no tiene función en H2 (los enlaces entre piezas llegan en H7) y no se probó qué hace.
- **Enlace a un fichero suelto dentro de la carpeta de datos:** la prueba se omite en esta máquina (Windows exige permisos para crearlos); el código lo cubre, pero no está probado.
