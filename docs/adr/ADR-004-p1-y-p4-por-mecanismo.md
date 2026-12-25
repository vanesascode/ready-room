# ADR-004: Las reglas P1 y P4 se aplican con mecanismos, no con instrucciones al modelo

Fecha: 2026-12-07 · Estado: aceptada (Vanesa, 2026-12-07)

## Contexto

La constitución dice que la IA nunca afirma experiencia no respaldada (P1) y que los datos confidenciales no salen a un servicio de IA (P4). Pedírselo al modelo en el texto de instrucciones no es una garantía: el modelo puede fallar y no hay forma de comprobarlo.

## Opciones consideradas

1. **Solo instrucciones al modelo** ("cita siempre la fuente", "no menciones datos internos"). Ventaja: cero código. Coste: sin garantía; un fallo se descubre tarde, ya en la entrevista.
2. **Mecanismos en el servidor, además de las instrucciones:**
   - **Citas verificables (P1):** cada hallazgo del análisis trae una o más citas con fuente (`guion`, `cv`, `oferta` o `contexto`) y el texto citado literal. El servidor comprueba que ese texto existe en la fuente indicada. Si no existe, el hallazgo se descarta y se anota un evento. Una sugerencia de "qué enfatizar" sin cita válida no se muestra como sugerencia.
   - **Filtro de envío (P4):** antes de enviar nada a la IA, el servidor busca en el texto una lista de **términos sensibles** que mantiene Vanesa (por ejemplo, nombres de sistemas internos). Si encuentra alguno, **no envía**, muestra qué términos y en qué pieza, y espera a que Vanesa los corrija o confirme el envío de forma expresa.
   Ventaja: garantía comprobable y registro de cada bloqueo. Coste: unas pocas líneas de código por regla y una lista que mantener.

## Decisión

Opción 2. Las instrucciones al modelo se mantienen, pero la garantía la dan los mecanismos. Es consistente con el kill-switch del brief: un envío con dato interno o dos afirmaciones no respaldadas que lleguen a la pantalla pausa el piloto.

## Consecuencias

- Positivas: P1 y P4 comprobables con pruebas de aceptación; menos riesgo de que algo falso llegue a una entrevista.
- Negativas o riesgos: la verificación literal puede descartar una cita parafraseada válida (menos hallazgos, no más errores: un falso negativo posible, que se mide en el conjunto de evaluación). La lista de términos sensibles empieza vacía y hay que rellenarla antes del primer análisis.

## Cuándo reabrirla

Si la verificación literal descarta demasiados hallazgos válidos (entonces, comparar por similitud, midiendo el efecto en falsos negativos), o si la lista de términos resulta impracticable de mantener.
