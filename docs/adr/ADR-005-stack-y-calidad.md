# ADR-005: Stack y herramientas de calidad

Fecha: 2026-12-07 · Estado: aceptada (Vanesa, 2026-12-07)

## Contexto

Proyecto nuevo, sin patrón de repo que seguir. Una sola persona, construcción de tres semanas, uso local (ADR-001), Markdown en ficheros (ADR-002). El servidor es fino (guarda ficheros, aplica P1 y P4 y llama a la IA), pero la parte de IA (evaluación de modelos, medición del gasto, fases posteriores con audio) es donde más pesa el ecosistema.

## Opciones consideradas

1. **TypeScript de punta a punta (Vue con Vite, Fastify, TipTap, Biome, Vitest, Playwright).** Ventaja: un solo lenguaje y una sola cadena de herramientas. Coste: menos herramientas de evaluación y de análisis de datos.
2. **Python (FastAPI) en el servidor y Vue con TipTap en la interfaz.** Ventaja: ecosistema de evaluación y datos (ver Decisión). Coste: dos lenguajes, porque el editor y la interfaz son JavaScript/TypeScript.
3. **Python de punta a punta, con un framework de interfaz en Python (por ejemplo Streamlit o NiceGUI).** Ventaja: un solo lenguaje, el más rápido para arrancar y toda la parte de datos y evaluación en el mismo sitio. Coste: el editor de texto enriquecido con enlaces internos a piezas, la tecla Espacio del simulacro y el documento continuo con esquema sincronizado (reglas R11 y R13 de la spec) son difíciles o no están soportados en esos frameworks; habría que rehacer el prototipo aprobado y se pierde el control fino de la interfaz que pide `BRAND.md` (sin animaciones, foco visible, temas claro y oscuro). Se descarta salvo que el editor se sustituya por texto plano.

## Decisión

**Opción 2**, decidida por Vanesa el 2026-12-07.

- **Servidor:** Python con FastAPI. La interfaz es Vue 3 con Vite y TipTap, en TypeScript (decisión de Vanesa, 2026-12-07).
- **Framework de la interfaz: Vue.** Se compararon Vue y React; el editor TipTap tiene soporte oficial para ambos, así que no obligaba a ninguno.

  | | Vue | React |
  |---|---|---|
  | Qué es | Framework con enrutador y gestión de estado oficiales (Vue Router, Pinia) | Biblioteca de interfaz; enrutador y estado se eligen aparte |
  | Pros | Curva de aprendizaje más suave; menos código y menos decisiones para una app pequeña; componentes en un solo fichero (plantilla, lógica y estilos); reactividad integrada | Mayor ecosistema, más bibliotecas de componentes y más ejemplos; se transfiere a otras plataformas (móvil) |
  | Contras | Menor ecosistema; menos componentes de terceros | Más piezas que elegir y mantener; errores típicos de los hooks (dependencias de efectos, valores obsoletos); más código repetitivo |
  | TipTap | Soporte oficial | Soporte oficial |
  | Coste de cambiar de uno a otro más tarde | Reescribir los componentes de la interfaz; el editor, el contrato con el servidor, el prototipo y las pruebas no cambian | Igual |

  **Decisión:** Vue, porque el proyecto es pequeño, una persona lo mantiene y pesa más escribir poco código y tomar pocas decisiones que el tamaño del ecosistema. **Cuándo recomendaría React:** si se suman colaboradores que ya lo conocen.
- **Se consideró Fastify (TypeScript) para el servidor** por estas razones, que siguen siendo ciertas: un solo lenguaje de punta a punta, una sola cadena de herramientas, un servidor que solo guarda ficheros y llama a la API, y que el SDK oficial de Anthropic existe también en TypeScript con las mismas funciones. **Se elige Python** porque aporta más herramientas de evaluación y de datos (abajo) y porque se adelanta a las fases posteriores.
- **Herramientas de evaluación y datos que aporta Python** (todas `[Propuesta]`, versiones por comprobar al instalar):
  - **pandas**: tablas de resultados por modelo y ejemplo, recuento de fallos y de dónde fallan, lectura de `eventos.jsonl` para la métrica y el coste.
  - **Plotly Express (`px`)**: gráficos interactivos (fallos por modelo, latencia, coste) que se abren como un HTML local, sin servicio externo.
  - **Jupyter**: cuaderno para explorar los resultados de la evaluación.
  - **Pydantic**: valida el JSON de la IA y sirve de esquema. La guía de Anthropic recomienda `messages.parse()` para validar la respuesta contra un esquema; que acepte modelos de Pydantic directamente se comprueba al construir AIGateway.
  - **pytest**: pruebas de unidad y de la evaluación; las repeticiones de cada ejemplo son parametrizadas.
  - **ruff** (lint y formato) y **pyright** (tipos) para el servidor. Cambio del 2026-12-08, decidido por Vanesa: la propuesta inicial era mypy, elegido por ser el más conocido y sin comparar alternativas. Se cambia a pyright porque Vanesa usa VS Code con Pylance, cuyo motor es pyright, y así el editor y el comando `check` dan el mismo resultado. Además suele ser más rápido, deduce mejor los tipos y funciona con Pydantic y FastAPI sin plugin (se apoya en `dataclass_transform`). Contras: necesita Node (ya está en el stack por Vue), tiene menos plugins que mypy y puede dar muchos avisos al principio. Se descartó por ahora `ty` (Astral) y `pyrefly` (Meta), que en esta fecha se consideran tempranos `[Supuesto]`, a comprobar. Reabrir si pyright da falsos positivos persistentes con Pydantic o si cambia el editor.
- **Evaluación del ADR-003 en un script propio de Python en el repo, sin LangSmith.** Con pandas y Plotly se obtiene la tabla de fallos y los gráficos en local, sin cuenta ni servicio de terceros. LangSmith se reconsidera si aparece la necesidad de ver trazas de llamadas reales o comparar muchas versiones de prompts; entonces se añade sin rehacer nada, porque su SDK es de Python.
- **Qué se adelanta con Python** (fases posteriores, F2 en adelante): la escucha en vivo y la transcripción de audio (F4), donde casi todas las bibliotecas de voz y de procesado de audio están en Python; la búsqueda semántica sobre las piezas del guion con embeddings, si la búsqueda por texto se queda corta; el análisis de las métricas y del coste a lo largo del tiempo con pandas; y reutilizar la misma evaluación como prueba de regresión cuando cambie el modelo o el prompt. 
- **SDK nativo de Anthropic, no la capa compatible con OpenAI.** Las funciones que usamos son propias de la API de Anthropic y la capa compatible no las ofrece, según tu búsqueda (`[Doc]`, a confirmar en la documentación oficial al construir AIGateway):

  | Función | Capa compatible con OpenAI | SDK nativo | Qué significa para la app |
  |---|---|---|---|
  | Caché de prompts | No soportada | Sí (`cache_control`) | El mismo guion y contexto se envían en varias pasadas; la lectura de caché cuesta una fracción del precio normal |
  | Citas nativas | No soportadas | Sí | Ver la nota de abajo: la verificación de P1 no depende de ellas |
  | Control de razonamiento | Limitado (ignora `reasoning_effort`, error con `adaptive`, no devuelve el razonamiento) | Completo (`output_config.effort`, razonamiento adaptativo) | Subir el esfuerzo para contradicciones sutiles y bajarlo para tareas simples |
  | Salidas estructuradas | Parcial (ignora `strict`, rechaza `json_object` o `text`) | Garantizadas (`output_config.format`) | JSON fiable con incoherencia, cita y sugerencia |
  | PDF y archivos | No soportados (error 400) | Sí | Posible en el futuro (guiones o dosieres en PDF) |

  Para sostenerlo: la guía de Anthropic para desarrolladores que usa el agente indica no sustituir su SDK por una capa compatible. **No incluye esa tabla**: la tabla es de tu búsqueda. La ventaja de la capa compatible con OpenAI es poder cambiar de proveedor sin tocar código; aquí se descarta porque el modelo se elige midiendo y las funciones propias importan. El riesgo de dependencia queda acotado: solo el componente `AIGateway` llama al SDK, así que cambiar de proveedor sería reescribir ese fichero.
- **Nota sobre citas (relacionada con ADR-004):** según la guía de Anthropic, las citas nativas no se pueden usar a la vez que la salida estructurada. Por eso la verificación literal de cada cita (P1) la hace el servidor sobre el CV y el guion, y no depende de la función de citas del proveedor.
- **Reglas de los modelos actuales a tener en cuenta (de la misma guía):** Sonnet 5.5 y Haiku 5.5 rechazan valores de `temperature` distintos del defecto (la evaluación repite cada ejemplo precisamente por eso); Sonnet 5.5 rechaza forzar el uso de una herramienta (el JSON se obtiene con salida estructurada); y se recomienda activar el modelo de respaldo ante rechazos de seguridad (`fallbacks`), que se decide al construir AIGateway.
- **Despliegue:** ninguno (se ejecuta en local). **Secretos:** `ANTHROPIC_API_KEY` como variable de entorno, nunca en ficheros ni en el repo. **Hook de commit (decidido por Vanesa el 2026-12-08):** un hook de Git `pre-commit` simple que ejecuta el comando `check`; se versiona en el repo y se activa con `git config core.hooksPath`, para que funcione en cualquier clon. Se descartaron por ahora un gestor de hooks (el paquete `pre-commit`: una herramienta más y encaja peor con Biome y Vitest) y no tener hook (depende de acordarse). El hook se puede saltar con `--no-verify`, que `build-implementation` prohíbe (`references/quality-gates.md`); la red de seguridad contra eso es la integración continua, a reconsiderar cuando el repo esté en GitHub. **Integración continua:** ninguna en el piloto; un comando local `check` (por ejemplo `make check`) que ejecuta lint, tipos, pruebas del servidor, pruebas de la interfaz y construcción.
- **Pruebas de la interfaz:** Playwright, usado desde Python con pytest para mantener un solo ejecutor de pruebas `[Propuesta]`. ESLint, Prettier y Vitest solo para el código de la interfaz.
- **Lint y formato de la interfaz: ESLint con `typescript-eslint` y `eslint-plugin-vue`, y Prettier** (decisión de Vanesa, 2026-12-08). La propuesta inicial era Biome, elegido por rapidez y para no depender de la API del compilador de TypeScript 7, sin comparar alternativas. Se cambia porque ESLint con `eslint-plugin-vue` y Prettier cubren las plantillas de Vue con más madurez que Biome (cuyo soporte de Vue es parcial `[Doc]`, a comprobar), y porque **TypeScript se mantiene en 6.x** por compatibilidad con typescript-eslint y el ecosistema de tooling mientras madura el soporte a la API de TypeScript 7.1. Fuente (`[Doc]`, artículo del 2026-11-11, no verificado en el repositorio oficial): https://fabwaseem.com/blog/typescript-eslint-does-not-support-ts-7. Según ella, TypeScript 7.0 no incluye API programática (prevista para 7.1) y `typescript-eslint` 8.71.2 declara `typescript >=4.8.4 <6.1.0`, por lo que se fija **6.0.x**; el seguimiento está en el issue 10940 de typescript-eslint. Estado a comprobar antes de construir, porque el artículo es de hace casi un mes. Contras: dos herramientas con su configuración (se evitan conflictos con `eslint-config-prettier`) y más lentitud que Biome, aceptable en un proyecto pequeño. Reabrir si Biome da soporte completo a las plantillas de Vue o si el trabajo de configuración estorba, y reconsiderar TypeScript 7.x cuando una versión de typescript-eslint declare soporte.
- **Gestor de paquetes de Python: `uv`** (decisión de Vanesa, 2026-12-07). Gestiona la versión de Python, el entorno virtual y las dependencias con un fichero de bloqueo (`uv.lock`) en el repo. Los comandos de `check` se ejecutan con `uv run`. La versión de `uv` y la de Python se comprueban en la fuente oficial al instalar.
- **Tipos de la interfaz: se generan desde el esquema del servidor** (decisión de Vanesa, 2026-12-07). FastAPI publica el esquema OpenAPI a partir de los modelos Pydantic; de ahí se generan los tipos de TypeScript de la interfaz, de modo que el contrato HTTP tiene una sola fuente y no se escribe a mano. La herramienta de generación se elige y se comprueba (versión y fuente) en la historia del esqueleto; `check` falla si los tipos generados están desactualizados respecto al esquema.
- **Versiones:** las de la interfaz (Node, TypeScript, Vite, Vue, TipTap) están en `ARCHITECTURE.md` §7 como `[Doc]`. Las de Python y sus paquetes (uv, FastAPI, SDK de Anthropic, pandas, Plotly, pytest, ruff, pyright) **no se han escrito**: se comprueban en la fuente oficial al instalar, con fecha, como exige `build-implementation`.

## Consecuencias

- Positivas: ecosistema de evaluación y datos completo y local; práctica de Python; camino natural hacia el audio y la búsqueda semántica en fases posteriores; la IA queda aislada en un solo componente.
- Negativas o riesgos: dos lenguajes y dos cadenas de herramientas (Python y TypeScript); más arranque en la primera historia; el contrato HTTP entre interfaz y servidor debe ser estricto; se mitiga generando los tipos de la interfaz desde el esquema del servidor y haciendo fallar `check` si están desactualizados.

## Cuándo reabrirla

Si el esqueleto andante (interfaz, servidor, pruebas) no funciona junto en pocas horas, si mantener dos lenguajes estorba más de lo que aporta, o si se decide mover el servidor entero a un solo lenguaje.
