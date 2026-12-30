# Roadmap: Ready Room

Fecha: 2026-12-07 · Responsable: Vanesa · Estado: aprobado (Vanesa, 2026-12-07)
Reglas del proyecto: [CONSTITUTION.md](CONSTITUTION.md)

**Para qué es la app:** estudiar (tomar apuntes mientras se aprende) y preparar entrevistas, a partes iguales. Ver el propósito en la constitución.

## Estado actual

- **Funcionalidad en curso:** F1, piloto de Ready Room
- **Fase:** Construcción en curso (desde 2026-12-10). SP1 hecho: Markdown con TipTap se confirma, ADR-002 sin cambios (PR #16). H1 hecha el 2026-12-11 (esqueleto andante: servidor, interfaz, `check`, hook de commit, CI y README), revisada con `review-code` y fusionada (PR #18, con sus Actions en verde). H2 (leer el guion) hecha y fusionada el 2026-12-12 (PR #20), con tres pasadas de `review-code`, revisión crítica ([`h2-revision-critica.md`](review/h2-revision-critica.md)), [informe final](review/h2-informe-final.md) y tu revisión manual ([`h2-revision-manual.md`](review/h2-revision-manual.md)) hecha. H3 (buscar) hecha el 2026-12-14, con segunda opinión de `review-code` ([`h3-revision-codigo.md`](review/h3-revision-codigo.md), 6 hallazgos: los 2 medios arreglados, los 4 bajos pendientes de decidir), revisión crítica ([`h3-revision-critica.md`](review/h3-revision-critica.md)) [informe final](review/h3-informe-final.md) y tu revisión manual ([`h3-revision-manual.md`](review/h3-revision-manual.md)) hecha, con todo en «bien». H6 (gestionar piezas) hecha el 2026-12-18 y en revisión en la PR #28, con revisión crítica ([`h6-revision-critica.md`](review/h6-revision-critica.md)), segunda opinión de `review-code` en dos tandas ([`h6-revision-codigo.md`](review/h6-revision-codigo.md) y [`h6-revision-codigo-tramos-2-3.md`](review/h6-revision-codigo-tramos-2-3.md), 8 hallazgos resueltos), [informe final](review/h6-informe-final.md) y tu revisión manual ([`h6-revision-manual.md`](review/h6-revision-manual.md)) en «bien». H5 (editar y guardar) hecha el 2026-12-15, con revisión crítica ([`h5-revision-critica.md`](review/h5-revision-critica.md)), segunda opinión de `review-code` en dos pasadas ([`h5-revision-codigo.md`](review/h5-revision-codigo.md), 10 hallazgos: arreglados salvo un límite conocido), [informe final](review/h5-informe-final.md) y tu revisión manual ([`h5-revision-manual.md`](review/h5-revision-manual.md)) hecha con tus ficheros reales, con todo en «bien». Demo urgente fusionada el 2026-12-21 (PR #29) y `web/src` reorganizado por funcionalidad (PR #30). H7 (dar formato) hecha y fusionada el 2026-12-22 (PR #31): botones K, •, ❝, Subrayar y Resaltar con colores de la paleta, sin botón de negrita (Ctrl+B); A15 y A19 en verde; spec y BRAND al día; sin revisiones por decisión tuya, para pasar a H8. H8 (enlazar conceptos) hecha y fusionada el 2026-12-23 (PR #32): botón «Enlazar» con lista de piezas y Ctrl+K; en edición, un clic en el enlace abre un menú para ir a la pieza (por su título), cambiar el destino o quitarlo; los enlaces a piezas que ya no existen se ven rojos y tachados; subrayar pasa a la letra S; A17, A18 y A23 en verde; spec al día. H9 (contexto y configuración) hecha y fusionada el 2026-12-24 (PR #33): cambio de guion desde el título (añadido por Vanesa), pestañas de contexto, CV y oferta, `config.json`, iconos en la barra y arreglos del editor para guiones con código; spec, arquitectura y BRAND al día. Antes, spec cerrada y revisada (2026-12-09): aprobados `SPEC.md` (con enlaces, formato y gestión de piezas), `BRAND.md` (estilo LCARS), prototipo, `ARCHITECTURE.md`, ADR-001, 002, 004 y 005, y ADR-003 como decisión provisional (se decide tras medir)
- **Siguiente paso:** cerrar H10 (puerta de la IA con límites, [#2](https://github.com/vanesascode/ready-room/issues/2)), construida el 2026-12-26 y en revisión. H4 (medir, [#1](https://github.com/vanesascode/ready-room/issues/1)) está construida y revisada (2026-12-29); su PR espera a que se fusione H10. Después van H11, H12 y H13. H15 (importar un guion) se aplaza por decisión de Vanesa (2026-12-28) y el sprint baja de 19 a 16 h, con 17 h de capacidad. El README visual está hecho (2026-12-25) y el proyecto pasa a llamarse Ready Room, con repositorio público nuevo. La sangría con Tab está hecha y fusionada el 2026-12-25 (PR #34). Los 4 hallazgos bajos de H3 están arreglados (2026-12-17); `BACKLOG.md` guarda la lista en «Pendientes de historias hechas». Orden de los sprints en `BACKLOG.md`.
- **Próxima puerta:** puerta 2 (Go / Revisar / Parar), 2027-01-11
- **Última actualización:** 2026-12-30 (H16, elegir la paleta de colores, construida y en revisión: la pidió Vanesa fuera del plan, con H11 en pausa; antes, 2026-12-29: H4 construida y revisada; antes, 2026-12-28: H15 aplazada; H10 construida, con las revisiones hechas; pendiente de fusionar; antes, 2026-12-25: sangría con Tab fusionada en la PR #34; README visual hecho y repositorio público; el objetivo de la app incluye estudiar; antes, el mismo día: H9 fusionada en la PR #33; antes, 2026-12-24: H9 construida y en revisión en la PR #33; antes, el mismo día: H8 fusionada en la PR #32 y H9 en curso; antes, 2026-12-23: H8 hecha y en revisión en la PR #32; antes, 2026-12-22: H7 fusionada en la PR #31; H8 en curso, tramo 1 en revisión; antes, el mismo día: H7 hecha y en revisión en la PR #31; spec y BRAND al día con la demo; siguiente, H8; antes, 2026-12-21: demo urgente fusionada en la PR #29: subrayar y resaltar, modo entrevista, tablas y «Leer», adelantados; reorganización de `web/src` por funcionalidad en curso, sin cambiar lo que hace la app; antes, 2026-12-18: H6 hecha y en revisión en la PR #28, con tu revisión manual 16 de 16 en «bien»; antes, 2026-12-17: hallazgos bajos de H3 arreglados; enlaces de H2 corregidos; H5 hecha el 2026-12-15)

## Funcionalidades

Estados: `Idea` · `Discover` · `Brief` · `Spec` · `Backlog` · `Build` · `Piloto` · `Go` · `Revisar` · `Parar`.

| ID | Funcionalidad | Hipótesis o valor (una línea) | Depende de | Estado | Condición para empezar | Documentos |
|---|---|---|---|---|---|---|
| F1 | Editor, esquema clicable, búsqueda, contexto, revisión con IA y simulacro v1 (un guion, en español) | Tiempo para llegar a una sección de 2-4 s a ≤ 1 s y 0 idas al Doc | — | Build (SP1, H1, H2, H3, H5, H6, H7, H8 y H9 hechas) | Spec, backlog y construcción del 2026-12-08 al 2026-12-31 | Internos |
| F2 | Respuesta escrita en el chat (Wispr Flow) con feedback breve de la IA | Practicar respondiendo con feedback mejora las respuestas sin añadir ida al Doc | F1 (Go) | Idea | Go de F1 (ya decidido como siguiente paso) | — |
| F3 | Varias entrevistas a la vez y guion en dos idiomas | Preparar una segunda entrevista (por ejemplo, otra oferta) en la misma app | F1 (Go) | Idea | Go de F1 y aparición de una segunda entrevista | — |
| F4 | Escucha en vivo con sugerencia automática de la pieza | Localizar la pieza sin teclear | F1 (Go) y resolver el audio | Idea | Búsqueda manual funcionando y pregunta de audio y consentimiento resuelta (ver P7) | — |

## Siguiente funcionalidad en detalle

La siguiente tras F1 es F2. Va ahora porque Vanesa ya la fijó como el paso siguiente tras el Go y porque reutiliza el chat y el contexto del simulacro. Queda abierta una pregunta de Discover para F2: qué datos de la respuesta escrita recibe la IA (límite de P1 y P4 de la constitución).

## Descartado o aplazado

| Qué | Motivo | Condición para reabrir |
|---|---|---|
| Sincronización con Google Docs | Decisión: no se hará. Reintroduciría dos fuentes de verdad | Ninguna |
| IA que redacta respuestas nuevas en directo | Si se hiciera, sería un chat aparte de solo lectura. La entrevista evalúa entender, no leer | Cuando Vanesa decida que lo quiere |
| Importación de ficheros (guion antiguo, CV y oferta en `.md`, `.txt`, PDF o Word) | Decisión de Vanesa (2026-12-07): el guion nuevo se escribe en la app; el contexto se pega como texto | Al empezar la fase siguiente a F1 |
| Calidad de la IA medida con 5 contradicciones plantadas (H14, A10) y elección de modelo (ADR-003) | No cabe en las 45 h de construcción con margen; el brief dice que no bloquea el Go (2026-12-09) | En los días 1 a 4 del piloto, o antes si sobran horas al cerrar S3 |
| Importar un guion con un botón (H15) | No cabe en S3 (decisión de Vanesa, 2026-12-28) | Después del piloto, o antes si sobran horas |
| Colaboración o compartir con terceros | No pedido; choca con P6 | Si quiere que alguien revise el guion (cambiaría P6) |

## Registro de replanificación

| Fecha | Qué lo provocó | Qué cambió en el roadmap | Constitución respetada | Mejoras de proceso propuestas | Decisión |
|---|---|---|---|---|---|
| 2026-12-07 | Creación del roadmap y de la constitución (modo crear) | Se listan F1 a F4 a partir de Discover §5 y del brief §2 | — (aún no hay construcción que comprobar) | — | Aprobada por Vanesa (2026-12-07), junto con `CONSTITUTION.md` |
| 2026-12-25 | Vanesa usa la app también para estudiar y tomar apuntes | El propósito pasa a ser estudiar y preparar entrevistas a partes iguales. No se añaden ni se quitan funcionalidades | Sí: P1 a P7 no cambian. Queda abierto cómo distinguirá la IA un apunte de la experiencia real (`DISCOVERY.md` §8) | — | Pedida por Vanesa (2026-12-25) |
