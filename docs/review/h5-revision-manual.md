# Revisión manual: H5 Editar y guardar

Fecha: 2026-12-15 · Revisa: Vanesa · Estado: cerrada (Vanesa, 2026-12-15): todas las filas en «bien»

> Instrucciones: anota «bien» o «mal» y lo que veas. Borra estas notas al terminar. Esta revisión se hace con tus ficheros reales de la carpeta de datos (decisión tuya del 2026-12-15, porque hoy no hay nada importante). Antes de empezar, haz una copia de `guion.md` si quieres poder volver atrás.

## Cómo arrancar

- Comando, en la raíz del repo: `npm run dev` (arranca servidor e interfaz; un solo Ctrl+C los para). Se abre en `http://127.0.0.1:5173/`. Reinícialo para cargar el código nuevo del servidor.
- Datos: tu carpeta de datos (`C:\ruta\a\tu\carpeta-de-datos`) y tu entrevista de siempre, abierta con `?entrevista=<nombre>`. Las copias fechadas aparecen en `<entrevista>\backups\`.
- Para las pruebas con el servidor caído hacen falta dos terminales: en la 1, `cd server` y `uv run server`; en la 2, `cd web` y `node node_modules/vite/bin/vite.js` (abre la dirección que imprime).
- Requisitos: Chrome o Edge reciente, y el Bloc de notas para la prueba de edición a mano.

## Ya cubierto por tests automáticos (no hace falta repetirlo)

- C1: con reloj simulado, el guardado se envía 1 s después de la última tecla y el servidor lo escribe y lo devuelve tras crear de nuevo la aplicación.
- C2: con un fallo de escritura forzado, el guion anterior queda entero, se reintenta con esperas de 1, 2, 4 y 5 s y existe la copia fechada anterior.
- C3: 409 con huella antigua o tras una edición a mano, sin pisar lo guardado; la interfaz avisa y no toca el texto.
- C4: como mucho una copia cada 5 minutos y nunca más de 200, sin tocar ficheros ajenos de `backups/`.
- C5: cero peticiones `PUT` al cambiar de modo, al abrir piezas y al buscar.
- C6: el aviso del navegador solo existe mientras hay texto sin guardar.

## Puntos de control durante la historia

| Paso | Qué hacer | Qué debería ver | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 4 | Pulsar «Editar» y volver a «Leer» sin teclear | El botón cambia; `guion.md` no cambia (fecha de modificación igual) | C5 | bien (Vanesa, 2026-12-15) | |
| 5 | Editar, escribir una frase, esperar un segundo y recargar | Sale «Guardando…» y luego «Guardado»; tras recargar la frase sigue; aparece la carpeta `backups/` | C1, C4 | bien (Vanesa, 2026-12-15) | |
| 6 | Apagar el servidor mientras escribes; después abrir dos pestañas y editar en las dos | Banda roja «No se pudo guardar» y vuelve «Guardado» al encender el servidor; en la pestaña vieja, banda «Este guion cambió en otra pestaña» con «Recargar» | C2, C3 | bien (Vanesa, 2026-12-15: «las 2 pruebas perfectas») | |

## Recorrido de punta a punta

| # | Dónde entrar y qué hacer | Qué debería ver | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 1 | Abrir tu entrevista en modo Leer, usar la búsqueda y entrar en una pieza | Nada se guarda ni cambia en disco; el botón dice «Editar» | C5 | bien (Vanesa, 2026-12-15) | |
| 2 | Pulsar «Editar», cambiar el título de una pieza y escribir dos frases; esperar | «Guardando…» y «Guardado»; el esquema muestra el título nuevo | C1 | bien (Vanesa, 2026-12-15) | |
| 3 | Recargar la página y abrir esa pieza | Los cambios siguen; en `backups/` hay una copia con la hora del primer cambio | C1, C4 | bien (Vanesa, 2026-12-15) | |
| 4 | Seguir editando 5 minutos con varias pausas de más de un segundo | Una copia nueva como mucho cada 5 minutos | C4 | bien (Vanesa, 2026-12-15) | |
| 5 | Abrir `guion.md` en el Bloc de notas | El texto tiene tus cambios y termina con un salto de línea | C1 | bien (Vanesa, 2026-12-15) | |

## Fallos y casos límite

| # | Qué provocar | Qué debería pasar | Criterio | Resultado | Notas |
|---|---|---|---|---|---|
| 1 | Editar `guion.md` en el Bloc de notas, guardarlo y escribir algo en la app | Banda «Este guion cambió en otra pestaña»; el texto de la pantalla sigue; el fichero no se pisa | C3 | bien (Vanesa, 2026-12-15) | |
| 2 | Escribir algo y cerrar o recargar la pestaña antes de que salga «Guardado» | El navegador pregunta si salir; si ya está guardado, no pregunta | C6 | bien (Vanesa, 2026-12-15) | |
| 3 | Con el servidor caído, escribir varias frases y volver a encenderlo | Banda roja; al volver, «Guardado» con todas las frases | C2 | bien (Vanesa, 2026-12-15) | |
| 4 | Pulsar «Reintentar» con el servidor caído | Sigue la banda, no se pierde texto; con el servidor encendido guarda al momento | C2 | bien (Vanesa, 2026-12-15) | |
| 5 | Pulsar «Recargar» en la banda de pestaña vieja | El navegador avisa (hay texto sin guardar); al aceptar, se ve el texto de la otra pestaña | C3 | bien (Vanesa, 2026-12-15) | |
| 6 | Cambiar de «Editar» a «Leer» con texto sin guardar | Se guarda y el indicador llega a «Guardado» | C1, C5 | bien (Vanesa, 2026-12-15) | |

## Qué NO se pudo comprobar

- La carpeta `backups/` con más de 200 copias: se comprueba solo con pruebas automáticas (generar 200 copias a mano llevaría horas).
- El comportamiento con dos servidores sobre la misma carpeta de datos: es un límite conocido (ver la revisión crítica, sección 7), no se prueba.
- El cambio de hora del reloj del equipo: solo con pruebas automáticas.
