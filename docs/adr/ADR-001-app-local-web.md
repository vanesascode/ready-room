# ADR-001: Aplicación web local (servidor y navegador en tu equipo)

Fecha: 2026-12-07 · Estado: aceptada (Vanesa, 2026-12-07)

## Contexto

La app es de un solo usuario (constitución P6), se usa en una ventana pequeña junto a la videollamada, nunca compartida, y la clave de la IA no puede estar en el navegador. El techo de coste es 10 € al mes (el objetivo, 5 €), y la construcción dura del 2026-12-08 al 2026-12-31.

## Opciones consideradas

1. **Aplicación web local:** un servidor pequeño en tu PC que sirve la interfaz en `localhost` y guarda los ficheros en disco. Se abre en una ventana de navegador (o instalada como ventana propia). Ventaja: coste 0, la clave de IA queda en el servidor, es lo más rápido de construir y los datos no salen del equipo salvo la llamada a la IA. Coste: hay que arrancar el servidor antes de usarla.
2. **Aplicación de escritorio (Electron o Tauri):** ventana propia sin navegador. Ventaja: se siente como una app. Coste: más trabajo de empaquetado y actualización, sin ganancia para la hipótesis del piloto.
3. **Alojada en la nube (con cuenta):** ventaja: accesible desde cualquier sitio. Coste: cuenta, despliegue, coste mensual, y el guion y el CV en un servidor ajeno, contra P4 y P6.

## Decisión

Opción 1. Es la más simple que cumple las restricciones. La interfaz y el servidor viven en un solo repo.

## Consecuencias

- Positivas: coste 0 de infraestructura; datos en tu disco; sin cuentas ni compartición.
- Negativas o riesgos: hay que arrancar el servidor (un comando, o un acceso directo). Si el navegador cierra la pestaña, se pierde la sesión del simulacro en curso; los datos guardados no se pierden.

## Cuándo reabrirla

Si el arranque manual estorba en la práctica diaria (entonces, empaquetar como escritorio), o si aparece la necesidad de usarla desde otro equipo.
