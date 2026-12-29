# Informe final: H10 Puerta de la IA con límites

## Qué se hizo

- **La puerta (`server/src/server/ai/`):** todo envío a la IA pasa por un solo sitio, que lo para si la IA está apagada, si falta la clave, si hay un término sensible, si el texto es demasiado largo o si se llegaría al tope de gasto.
- **El gasto:** antes de llamar se apunta el coste máximo posible en `eventos.jsonl` y, al terminar, lo sustituye el real. Avisa a 5 € y para a 10 €.
- **En pantalla:** la franja de abajo muestra el gasto del mes y el botón para apagar o encender la IA.
- **Pedido durante la historia:** `server` ordenado en carpetas (`interviews/`, `events/`, `ai/`) y `npm run dev`, que ahora espera al servidor antes de abrir la interfaz.

**La app aún no llama a la IA:** H11 y H12 usarán esta puerta.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests | Pasan: 308 de servidor (1 omitida), 394 de interfaz y 19 de `scripts/` |
| Lint, formato y tipos | `ruff`, `pyright`, ESLint y Prettier pasan |
| Build | Pasa |
| Comprobación manual (la mía) | La franja y los avisos en un navegador, con datos inventados, de 480 a 1400 px. El arranque nuevo, en una copia aparte con el servidor real y una interfaz simulada |
| Revisión crítica | [`h10-revision-critica.md`](h10-revision-critica.md): 3 problemas, 2 resueltos y 1 aceptado como límite conocido |
| Revisión de código | [`h10-revision-codigo.md`](h10-revision-codigo.md), [`-tramos-1-2`](h10-revision-codigo-tramos-1-2.md) y [`-final`](h10-revision-codigo-final.md): 17 hallazgos, resueltos; tres de ellos dejan un límite conocido |
| Revisión de CodeRabbit en la PR #10 | 12 avisos en dos tandas: 7 arreglados (2026-12-28 y 2026-12-29) y 5 descartados con motivo, abajo |
| Revisión manual de la persona | [`h10-revision-manual.md`](h10-revision-manual.md): 5 de 5 bien (2026-12-28) |

Criterios cubiertos: A3, A7 y A8. El aviso de A7 con los términos y las piezas se comprueba en la respuesta del servidor; en pantalla llega con H12.

Horas reales: unas 11 h del 26 al 28 de diciembre, según `node scripts/hours.mjs`, sin contar el plan del día 25. Estimadas: 4 h.

## Qué NO se pudo comprobar

- **Una llamada real a Anthropic.** No se ha hecho ninguna: todo se probó con una IA falsa (0 €).
- **Los arreglos de los avisos de CodeRabbit, por un revisor nuevo.** Los han comprobado las pruebas y quien los escribió.

## Decisiones y trade-offs

- **El gasto se reserva antes de llamar.** Si la app se cierra a mitad, el coste máximo cuenta para el tope, aunque lo cobrado sea menos.
- **Sin términos sensibles en la lista no se envía nada.** Obliga a rellenarla antes de usar la IA.
- **Un término es una palabra entera:** `orion` para `orion_prod`, pero no `OrionAPI`.
- **`config.json` manda sobre el botón.** Con `ai_enabled: false`, el botón no puede encender la IA.
- **1 dólar se cuenta como 1 euro,** sin impuestos.
- **Modelo de prueba:** Haiku 5.5 en `low`. El previsto es Sonnet 5.6, y se decide con evaluaciones (ADR-003).
- **Pruebas de esta misma historia adaptadas:** cuatro fijaban la regla antigua del gasto. En las anteriores a H10 solo cambian importaciones y una ruta.
- **Límite conocido:** si la respuesta llega a trozos, la llamada puede pasar del tiempo máximo.

## Avisos de CodeRabbit

- **Arreglados:** enlaces con paréntesis en la dirección o en el título, que podían esconder un término; repetir el filtro de privacidad justo antes de enviar; dos cambios del interruptor a la vez; aviso antiguo que seguía en pantalla; y mes del gasto siempre en hora UTC.
- **Arreglados en la segunda tanda (2026-12-29):** un término cortado por un enlace con los paréntesis codificados (`%28`), que había dejado de detectarse con el primer arreglo, o con más de dos niveles de paréntesis en la dirección; ahora se admiten hasta 32.
- **Descartados:**
  - margen al contar tokens: con un texto de casi 100.000 tokens, el tope podría pasarse unos céntimos;
  - respuesta atrasada en la interfaz: exige pulsar dos veces «IA sin datos», y se corrige al recargar;
  - tres detalles en guiones de revisiones ya hechas.
- **No es fuera de alcance:** actualizar `BACKLOG.md` y `ROADMAP.md` era el paso 6 del plan.

## Fuera de alcance detectado

- **Para H11 y H12:** refrescar el gasto tras cada uso de la IA, y leer los términos del error 409, porque `putJson` convierte todo 409 en `SaveConflict`.
- **Sprint:** S3 suma 19 h y la capacidad es de 17 h; falta decidir si H15 sigue.

## Documentación actualizada

`ARCHITECTURE.md`, `SPEC.md`, `BRAND.md`, `DESARROLLO.md`, `BACKLOG.md`, `ROADMAP.md`, `ADR-003` y `PLAN-ACTUAL.md`. Nuevo: `server/src/server/ai/README.md`, con los diagramas de la carpeta.
