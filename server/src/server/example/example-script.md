## A1 Quién soy

Soy **ingeniera de software** con *cuatro años* de experiencia en aplicaciones web. Me interesa pasar a un perfil de [arquitectura](#B1) donde pueda ==decidir cómo se conectan las piezas==.

## A2 Mi trayectoria en una frase

Empecé en soporte, pasé a desarrollo y ahora diseño soluciones. Lo que une todo es que **entiendo el problema antes de programar**.

## A3 Por qué este puesto

> Busco un sitio donde la ingeniería y el producto se hablen de verdad.

Tres motivos:

- Impacto directo en el cliente.
- Equipos pequeños con decisiones técnicas propias.
- Trabajo con [IA aplicada](#C2) y no solo con prototipos.

## B1 Qué es la arquitectura para mí

Es **decidir qué no se va a hacer** y dejarlo escrito. Cada decisión lleva sus alternativas (ver [ADR](#B2)).

## B2 Decisiones de arquitectura (ADR)

1. Contexto: qué problema hay.
2. Alternativas con pros y contras.
3. Elección y consecuencias.

Ejemplo: elegí *un monolito modular* antes que microservicios porque el equipo era de ==tres personas==.

## B3 Monolito modular frente a microservicios

Un monolito modular se despliega como una pieza pero se divide por dentro en módulos con límites claros.

- **Ventaja:** menos coste operativo.
- **Riesgo:** los límites se erosionan si nadie los vigila.
- *Cuándo cambiaría:* si dos equipos necesitan desplegar a ritmos distintos.

## B4 Decisión de la caché

Puse una caché de lectura con ==caducidad corta== porque los datos cambian poco. Si falla, la aplicación **sigue funcionando** con el dato real (ver [fallos](#B5)).

## B5 Cómo trato los fallos

> Un fallo que no se ve es peor que uno que se nota.

1. Validar en los bordes.
2. Reintentar solo operaciones que se pueden repetir sin efectos dobles.
3. Avisar con un mensaje que diga qué hacer.

## B6 Pruebas

Cada criterio de aceptación es una prueba. Uso pruebas rápidas en la base y pocas pruebas de extremo a extremo para los recorridos críticos.

## B7 Calidad del código

- Nombres del dominio.
- Funciones cortas.
- Sin comentarios que expliquen lo que ya dice el código.

## C1 Un proyecto del que estoy orgullosa

Rehíce un proceso manual de **facturas** que tardaba *horas* y lo dejé en minutos. Lo importante no fue la tecnología, fue [entender el proceso real](#A2).

## C2 IA aplicada

Uso la IA como **copiloto**: propone y una persona decide. La calidad se mide aparte con un conjunto de casos cerrado. Más detalle en [riesgos de la IA](#C3).

## C3 Riesgos de la IA

- La IA puede inventar datos: exijo que cada afirmación cite su fuente.
- Puede filtrar información sensible: filtro antes de enviar.
- Puede salir cara: pongo un ==tope de coste== y un interruptor para apagarla.

## C4 Un error que cometí

Subí un cambio sin probar el caso vacío y rompió una pantalla. Aprendí a **escribir primero el caso límite**. Desde entonces, cada historia lleva su tabla de casos (ver [pruebas](#B6)).

## C5 Cómo trabajo con otras personas

> Prefiero un desacuerdo a tiempo que una sorpresa en la entrega.

Pido revisiones pequeñas, explico las decisiones y acepto que me *cuestionen*.

## D1 ¿Cuál es tu mayor debilidad?

Tiendo a **querer cerrar todo** antes de enseñarlo. Lo corrijo enseñando versiones tempranas.

## D2 ¿Dónde te ves en cinco años?

Diseñando sistemas y **formando a otras personas**. Quiero responsabilidad sobre decisiones de [arquitectura](#B1).

## D3 ¿Alguna pregunta para nosotros?

- ¿Cómo se toman las decisiones técnicas?
- ¿Cómo miden que algo ha funcionado?
- ¿Qué se aprendió del último proyecto que salió mal?
