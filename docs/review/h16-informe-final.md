# Informe final: H16 Elegir la paleta de colores

## Qué se hizo

- **Siete paletas LCARS para elegir:** Classic, Holodeck (la de siempre y la inicial), Voyager, Nemesis Blue, Picard, Lower Decks y Lower Decks PADD, por orden de estreno y con su año.
- **Se eligen desde el marco:** cualquier barra de color abre la lista donde se pulsa. Suenan dos tonos al abrirla y al cambiar de paleta.
- **Se recuerda la elegida** en el navegador, también en modo entrevista.
- **Pequeños cambios pedidos por el camino:** 5 px entre las piezas y su barra de desplazamiento, GIF del README grabado de nuevo y enlace a TheLCARS.com en los dos README.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| `npm run check` | Pasan las 9 comprobaciones (pruebas, estilo, tipos y compilación); 415 pruebas de interfaz |
| Comprobación manual (la mía) | En un navegador, con datos inventados: las once barras a varios tamaños, recargar, modo entrevista, teclado, y seguir escribiendo tras cambiar de paleta |
| Revisión crítica | [`h16-revision-critica.md`](h16-revision-critica.md): 2 problemas, 1 arreglado y 1 aceptado como excepción |
| Revisión de código | [`h16-revision-codigo.md`](h16-revision-codigo.md): 6 hallazgos, 4 arreglados y 2 descartados por Vanesa |
| Revisión manual de la persona | [`h16-revision-manual.md`](h16-revision-manual.md): 4 de 4 bien (2026-12-30) |

Criterios cubiertos: R18 y A25.

Horas reales: sin medir por separado. `node scripts/hours.mjs` cuenta 8,5 h el 29 de diciembre, pero incluyen H4 y H11.

## Qué NO se pudo comprobar

- Firefox, Safari y pantallas táctiles.
- Que los colores sean los originales de la serie: lo dice TheLCARS.com.

## Decisiones y trade-offs

- **Los colores del resaltado cambian con la paleta** (Vanesa, 2026-12-30). El plan los dejaba fijos; al probarlo, prefirió que combinaran. Los nombres del menú son los de Holodeck, así que «Rosa» puede verse naranja. Las dos revisiones son anteriores a este cambio, que solo toca `style.css`.
- **Sin botón que lo anuncie** (Vanesa, 2026-12-29): es un guiño, y se salta a sabiendas lo habitual. Las barras se iluminan al pasar por encima, una excepción a `BRAND.md`.
- **Contraste mínimo de 4,5 en las paletas nuevas,** con una excepción de 4,26 en dos textos de Classic (Vanesa, 2026-12-30).
- **Con el contexto abierto, las dos barras de debajo de «+ Pieza» no responden** (Vanesa, 2026-12-30).
- **Sonido propio:** no se usan los ficheros de TheLCARS.com, porque su licencia no permite enlazarlos sin permiso.

## Fuera de alcance detectado

La captura fija del README («Ver una captura fija») es anterior a la franja de la IA.

## Documentación actualizada

`BRAND.md`, `SPEC.md`, `ARCHITECTURE.md`, `BACKLOG.md`, `ROADMAP.md`, `PLAN-ACTUAL.md` y los dos README.
