# ADR-003: Proveedor y modelo de IA

Fecha: 2026-12-07 · Estado: propuesta; la decisión final se toma tras la evaluación (Vanesa, 2026-12-07). Mientras tanto se aprueba solo como decisión provisional (aprobada así por Vanesa, 2026-12-07)

## Contexto

La IA se usa en dos tareas: el **análisis** del guion completo (contradicciones, huecos, sugerencias con cita) y la **generación de las 10 preguntas del simulacro** desde el contexto. Límites heredados:

- Tolerancias de `DISCOVERY.md` §4: falsos negativos como máximo 1 de 5 contradicciones plantadas; falsos positivos como máximo el 30 % de los avisos; 0 sugerencias con experiencia no respaldada.
- Latencia (confirmada el 2026-12-06): ≤ 5 s por pregunta del simulacro, ≤ 60 s para el análisis completo.
- Coste: techo de 10 € al mes, objetivo de 5 € (brief §5). El coste unitario objetivo se fija aquí (ver abajo).
- Datos: guion, CV, oferta y contexto pueden ir a la IA; no datos confidenciales (P4).

## Opciones consideradas

Proveedor: Anthropic. El guion de tus entrevistas ya se trabaja con Claude, la API da salida estructurada y el tamaño del guion cabe en un solo mensaje. No se ha comparado otro proveedor: se reabre si no cumple (ver abajo).

Candidatos de modelo (identificadores y precios por millón de tokens de entrada y salida, de fuentes secundarias consultadas el 2026-12-07, a confirmar en la página oficial de precios):

| Modelo | Precio entrada / salida | Coste estimado por análisis | Coste estimado por generación de preguntas | Falsos negativos | Falsos positivos | Latencia (típica y peor caso) | Origen |
|---|---|---|---|---|---|---|---|
| `claude-haiku-5-5` | 0,10 $ / 0,50 $ hasta 100 000 tokens por petición; 0,50 $ / 2,50 $ por encima | unos 0,01 $ | menos de 0,01 $ | **pendiente de medir** | **pendiente de medir** | **pendiente de medir** | `[Doc]` precios; el resto, por medir |
| `claude-sonnet-5-5` | 2 $ / 10 $ | unos 0,13 $ | unos 0,02 $ | **pendiente de medir** | **pendiente de medir** | **pendiente de medir** | `[Doc]` precios; el resto, por medir |

Cálculo de coste `[Propuesta]`: un guion de 160 KB son unos 40 000 a 55 000 tokens `[Supuesto]` (se mide con el conteo de tokens de la API), más unos 5 000 de CV, oferta y contexto, y unos 3 000 de salida. Con 50 000 tokens de entrada: Haiku, unos 0,0065 $; Sonnet, unos 0,13 $. La petición debe quedarse bajo 100 000 tokens por la tarifa de Haiku; el servidor lo comprueba antes de enviar.

## Decisión provisional

- **Análisis:** empezar con `claude-sonnet-5-5`, porque la tolerancia a falsos negativos es la más exigente, y medir `claude-haiku-5-5` contra el mismo conjunto de evaluación. Si Haiku cumple, se elige (es unas 20 veces más barato).
- **Generación de preguntas:** `claude-haiku-5-5` salvo que las preguntas medidas sean pobres.
- **Medición (decidido por Vanesa, 2026-12-07):** una evaluación con un **conjunto de datos y una colección de ejemplos**: un guion de prueba inventado (sin datos reales de nadie) con las 5 contradicciones plantadas por Claude, no por Vanesa, más casos sin contradicción para contar falsos positivos. Cada modelo se ejecuta sobre cada ejemplo (varias repeticiones, porque el modelo no responde igual siempre) y el resultado se guarda en una tabla con fecha: qué ejemplo, qué modelo, si acertó, y **dónde falló** (contradicción no vista, hallazgo inventado, cita falsa que el filtro P1 rechazó, sensible no detectado). De ahí salen falsos positivos, falsos negativos, latencia y coste reales, y esta ADR pasa a `aceptada`. La colección se conserva para repetir la prueba al cambiar de modelo. Se ejecuta con un script propio en Python (pandas para la tabla de fallos, Plotly Express para los gráficos, sin LangSmith; ver ADR-005).
- **Coste unitario objetivo** `[Propuesta]`, pendiente de tu aprobación (después se anota en el brief §5 con una fila en su registro): análisis completo ≤ 0,15 $; generación de preguntas ≤ 0,02 $. Con un uso de hasta 30 análisis y 20 simulacros al mes, el gasto queda en unos 5 $ `[Supuesto]` de uso).
- **Sin cascada por confianza:** el volumen es de decenas de llamadas al mes y la tolerancia a errores del análisis es baja; la complejidad no se paga.

## Actualización del 2026-12-26 (Vanesa, H10)

- **Modelo previsto para el trabajo real:** `claude-sonnet-5-6`, que sustituye a `claude-sonnet-5-5` como candidato, al mismo precio (2 $ / 10 $).
- **Mientras se construye y se prueba:** `claude-haiku-5-5` con esfuerzo `low` en las dos tareas, por ser el más barato. Está en `server/src/server/ai/llm_client.py`, con un comentario que lo recuerda.
- **Sin cambios:** la elección final espera a la evaluación. Los precios de los dos modelos se comprobaron en la documentación oficial.

## Consecuencias

- Positivas: coste muy por debajo del techo; si Haiku cumple, casi gratis.
- Negativas o riesgos: los números de precio vienen de fuentes secundarias; los modelos y precios cambian. Hay que registrar en cada llamada el modelo y los tokens para vigilar el gasto real.

## Cuándo reabrirla

Si ningún candidato cumple los umbrales medidos; si cambian los precios o la tarifa por tramos; si el guion crece por encima de 100 000 tokens; o si el gasto real supera los 5 € al mes de forma sostenida.
