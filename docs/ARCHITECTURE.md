# ARCHITECTURE: Ready Room

Fecha: 2026-12-27 (H10: cuándo se lee `config.json` en la sección 4, contratos de la IA en la 5, interruptor en la 6 y dónde está el modelo en la 8; antes, 2026-12-25, sección 1: la app sirve para estudiar y para preparar entrevistas; antes, 2026-12-24, H9: lista de guiones y lectura de los textos de contexto en el contrato de la sección 5, reglas de `config.json` en la sección 4 y carpetas `interviews/` y `context/` en la sección 8; antes, 2026-12-21: la interfaz se organiza en carpetas por funcionalidad, sección 8; antes, 2026-12-17: el guardado admite `backup` para forzar una copia fechada antes de borrar una pieza, contrato de la sección 5, historia H6; antes, 2026-12-14: la `revision` del guardado pasa a ser una huella del texto, contrato de la sección 5 y patrón de la sección 8, historia H5; antes, 2026-12-14: principio de lógica separada del diseño, sección 8; antes, 2026-12-12: nota sobre servicios externos de la PR) · Responsable: Vanesa · Estado: aprobado (Vanesa, 2026-12-08)
Sustituye a: la versión del 2026-12-21 (ver el historial de git; el cambio del 2026-12-24 añade lo que H9 construyó y el contrato no nombraba), la del 2026-12-17 (ver el historial de git; el cambio del 2026-12-21 añade cómo se organiza `web/src` y actualiza la deuda conocida de `App.vue`), la del 2026-12-14 (el cambio del 2026-12-17 solo añade el campo opcional `backup` al guardado del guion), archive/ARCHITECTURE-2026-12-08-3.md (versión con ESLint y Prettier), archive/ARCHITECTURE-2026-12-08-2.md (versión con hook de commit), archive/ARCHITECTURE-2026-12-08.md (versión con pyright) y antes archive/ARCHITECTURE-2026-12-07.md. Cambio del 2026-12-14: nuevo principio de lógica separada del diseño (sección 8). Cambios del 2026-12-08: comprobador de tipos de Python, de mypy a pyright, hook de commit que ejecuta `check`, y en la interfaz TypeScript 6.x en lugar de 7 y ESLint con Prettier en lugar de Biome (ADR-005)
Etiquetas: `[Verificado]` (visto en un documento aprobado o en una prueba), `[Doc]` (fuente externa sin comprobar en el código), `[Propuesta]`, `[Supuesto]`.

## 1. Contexto

Una aplicación web local para una sola persona (Vanesa), que la usa a partes iguales para estudiar (tomar apuntes) y para preparar entrevistas. Los apuntes y los guiones se guardan igual, así que no hay componentes distintos para cada uso. Se ejecuta en su equipo, se abre en una ventana de navegador (junto a la videollamada, durante una entrevista) y guarda todo en ficheros de su disco. La única conexión externa es la API de IA de Anthropic, que se usa solo al pulsar "Analizar guion" y al preparar un simulacro. No hay cuentas, ni nube, ni sincronización con Google Docs (constitución P3 y P6).

## 2. Diagrama de componentes

```
                 Vanesa (ventana de navegador, localhost)
                              |
                     HTTP JSON (localhost)
                              |
        +---------------------v----------------------+
        |           Servidor local (Python/FastAPI)  |
        |                                            |
        |  ScriptStore  ContextStore  AnalysisService|
        |       |            |        SimulacroSvc   |
        |       +-----+------+            |          |
        |             |                   |          |
        |       AIGateway <---------------+          |
        |  (PrivacyFilter, CostGuard, LLMClient)     |
        |       CitationVerifier (función pura)      |
        |             |                              |
        |           EventLog (append-only)           |
        +-------+-------+----------------------------+
                |       |
        lee/escribe     HTTPS (clave en variable de entorno)
        ficheros              |
                |             v
        Carpeta de datos   API de IA (Anthropic)
        (Markdown, JSON)
```

## 3. Componentes

| Componente | Responsabilidad (una frase) | Lo que NO hace | Origen |
|---|---|---|---|
| Interfaz web (Vue y TipTap) | Muestra el esquema, el texto, la búsqueda, el chat del simulacro y el informe, y lleva el cronómetro del simulacro | No guarda datos por sí misma, no habla con la IA, no decide permisos | `[Propuesta]` |
| ScriptStore | Lee y guarda el guion en Markdown (con autosave y copias fechadas) y deriva piezas, esquema y enlaces | No llama a la IA ni deja que nadie que no sea el editor escriba el guion | `[Propuesta]` |
| ContextStore | Guarda CV, oferta y contexto de la entrevista (texto editable) | No analiza ni interpreta su contenido | `[Propuesta]` |
| AnalysisService | **Es quien hace el análisis para mejorar el texto:** orquesta el caso de uso "Analizar guion": lee guion, CV, oferta y contexto (solo lectura), pide el envío a AIGateway, pasa el resultado a CitationVerifier, guarda el análisis y lo devuelve a la interfaz | No llama a la IA directamente, no modifica el guion, no decide qué se puede enviar (eso es de AIGateway) | `[Propuesta]` |
| AIGateway | Envía a la IA lo que le pide un servicio y devuelve la respuesta ya validada contra el esquema. Se compone de tres piezas pequeñas: **PrivacyFilter** (bloquea si hay un término sensible), **CostGuard** (suma el coste y aplica el aviso de 5 € y el bloqueo de 10 €) y **LLMClient** (única pieza que usa el SDK de Anthropic). El tamaño del texto lo comprueba la propia puerta | No sabe qué es un análisis; del guion solo conoce sus piezas, para decir dónde está un término sensible (H10, 2026-12-26); no verifica citas; no guarda nada salvo sus eventos, a través de EventLog | `[Propuesta]` (ADR-003 y ADR-004) |
| CitationVerifier | Función pura: dado un hallazgo y las fuentes, comprueba que cada cita existe literalmente; descarta los hallazgos sin cita válida y avisa para registrar `citation_rejected` | No llama a la IA, no lee ni escribe ficheros | `[Propuesta]` (ADR-004) |
| SimulacroSvc | Genera la lista fija de 10 preguntas desde el contexto, sin guion, y la guarda | No evalúa respuestas (el piloto no las recibe) | `[Propuesta]` |
| EventLog | Añade eventos fechados (navegación, preguntas, gasto, bloqueos, notas) a un fichero de solo añadir | No edita ni borra eventos | `[Propuesta]` |

## 4. Propiedad del dato

| Entidad | Dueño único | Dónde se guarda | Quién la lee | Quién la escribe |
|---|---|---|---|---|
| Guion (Markdown) | ScriptStore | `<datos>/<entrevista>/guion.md` y copias en `backups/` | Interfaz, AIGateway (solo lectura) | Solo el editor, a través de ScriptStore. **Nunca la IA** |
| CV, oferta, contexto | ContextStore | `<datos>/<entrevista>/{cv,oferta,contexto}.md` | Interfaz, AIGateway, SimulacroSvc (solo contexto) | Vanesa, desde la interfaz |
| Análisis y sus hallazgos | AnalysisService | `<datos>/<entrevista>/analisis/<fecha>.json` | Interfaz | AnalysisService (una vez generado no se edita) |
| Veredicto de un hallazgo (útil o inútil) | EventLog | Evento `finding_verdict` | Interfaz | Vanesa |
| Lista de preguntas del simulacro | SimulacroSvc | `<datos>/<entrevista>/simulacros/<id>.json` (inmutable) | Interfaz | SimulacroSvc (solo al crear) |
| Eventos (tiempos, gasto, bloqueos, notas) | EventLog | `<datos>/eventos.jsonl` | Interfaz, scripts de medida | EventLog |
| Configuración | Servidor | `<datos>/config.json` (términos sensibles, interruptor de IA, umbrales de coste) | Servidor, interfaz | Vanesa |
| Clave de la IA | Variable de entorno `ANTHROPIC_API_KEY` | Fuera de ficheros y de git | AIGateway | Vanesa |

Datos derivados (no se guardan): piezas, esquema, índice de búsqueda, enlaces de concepto, tiempo hasta la pieza de cada pregunta, gasto del mes (se calculan leyendo `guion.md` y `eventos.jsonl`).

Carpeta de datos fuera del repo, configurable con `DATA_DIR` `[Propuesta]`; nunca se sube a git.

**`config.json` (H9, 2026-12-24):** `sensitive_terms` (lista de textos), `ai_enabled`, `cost_warning_eur` y `cost_limit_eur`. El servidor lo crea al arrancar con valores iniciales (lista vacía, `true`, 5 y 10) si no existe, y nunca lo reescribe. Si falta un ajuste, vale el inicial. Si el fichero no es válido, o tiene un ajuste desconocido o repetido, el servidor no arranca y dice qué falla sin mostrar los términos: ignorarlo dejaría creer que un término está protegido sin estarlo. Desde H10 (2026-12-26) se lee al arrancar y otra vez antes de cada envío a la IA, así que un término nuevo protege sin reiniciar; si entonces no es válido, no se envía nada. El modelo no está aquí, sino en el código (sección 8).

## 5. Contratos

### Interfaz -> Servidor (HTTP JSON en localhost)

| Endpoint | Para qué |
|---|---|
| `GET /api/entrevistas` | Lista las carpetas con `guion.md`, en orden alfabético |
| `GET /api/entrevistas/:id/guion` | Devuelve el Markdown del guion y las piezas derivadas |
| `PUT /api/entrevistas/:id/guion` | Guarda el guion (autosave) |
| `GET /api/entrevistas/:id/{cv,oferta,contexto}` | Devuelve el texto y su `revision`; vacío si aún no existe |
| `PUT /api/entrevistas/:id/{cv,oferta,contexto}` | Guarda el texto correspondiente. Lleva `revision`, y una antigua recibe 409, igual que el guion |
| `POST /api/entrevistas/:id/analisis` | Pide un análisis completo |
| `POST /api/entrevistas/:id/simulacros` | Crea un simulacro (10 preguntas) |
| `POST /api/eventos` | Registra un evento de la interfaz: `section_opened`, `question_shown`, `found_marked`, `save_failed` o `note` (el veredicto llega con H12). 204 si se guarda; 422 con cualquier otro, incluidos los de gasto e interruptor. Si un `save_failed` no llega, la interfaz lo reenvía cada 5 s mientras la página siga abierta; lleva la hora en la que llega |
| `GET /api/gasto` | Gasto del mes, estado del techo y si la IA está encendida |
| `PUT /api/ia` | Apaga o enciende la IA (`{"enabled": false}`); devuelve lo mismo que `GET /api/gasto`. 409 `ai_disabled_in_config` si está apagada en `config.json` |

```
Nombre:           Interfaz -> Servidor, guardar guion
Protocolo:        HTTP, JSON, solo en localhost
Endpoint:         PUT /api/entrevistas/{id}/guion
Autenticación:    Ninguna (solo escucha en 127.0.0.1; un solo usuario)
Idempotencia:     Guardar el mismo contenido dos veces deja el mismo estado; cada petición lleva "revision",
                  la huella (SHA-256 en hexadecimal) del texto que la pestaña cargó o guardó por última vez; el servidor
                  rechaza el guardado si no coincide con la del guion en disco (evita pisar con una pestaña vieja
                  o con un cambio hecho a mano en guion.md)
Reintentos:       La interfaz reintenta con espera creciente (1, 2, 4 s, máximo 5) y mantiene el texto en memoria
Timeout:          5 s
Si no hay config: Si falta DATA_DIR, el servidor no arranca y lo dice
Copia forzada:    "backup": true (opcional, por defecto false) obliga a guardar una copia fechada del guion anterior aunque la última tenga menos de 5 minutos;
                  la interfaz lo envía al guardar justo después de borrar una pieza (H6)
Ejemplo petición: {"revision": "9f2c…e41a", "markdown": "## 7 Decisión de la caché\n...", "backup": false}
Ejemplo respuesta:{"revision": "b7d0…03cf", "pieces": [{"id": "7", "title": "Decisión de la caché"}], "guardadoEn": "2026-12-09T10:15:02Z"}
Errores:          409 revisión antigua (la huella no coincide); 507 disco lleno; 500 fallo de escritura (la interfaz muestra aviso y conserva el texto)
Origen:           [Propuesta]
```

```
Nombre:           Interfaz -> Servidor, analizar guion
Protocolo:        HTTP, JSON, solo en localhost
Endpoint:         POST /api/entrevistas/{id}/analisis
Autenticación:    Ninguna (localhost)
Idempotencia:     Si ya hay un análisis en curso para la entrevista, devuelve su id en vez de lanzar otro (un doble clic no cobra dos veces)
Reintentos:       El servidor reintenta una vez ante 429, 5xx o salida inválida; la interfaz no reintenta sola
Timeout:          90 s de espera máxima, reintento incluido (el objetivo es 60 s)
Si no hay config: Sin ANTHROPIC_API_KEY, devuelve 503 "IA no configurada" y no hace nada más
Ejemplo petición: {}
Ejemplo respuesta:{"analisisId": "2026-12-09T10-20-00", "estado": "en_curso"}
Errores:          {"detail", "code"}. 409 sensitive_terms (con "findings": términos y piezas) o no_sensitive_terms (lista vacía);
                  402 cost_limit; 413 too_large; 503 ai_not_configured, ai_disabled o ai_busy (ya hay otra llamada en curso);
                  502 ai_refused o ai_failed; 500 config_not_valid, event_log o unknown_price
Origen:           [Propuesta]
```

### Servidor (AIGateway) -> API de IA

```
Nombre:           AIGateway -> Anthropic
Protocolo:        HTTPS, API de mensajes del proveedor (SDK oficial de Anthropic para Python)
Endpoint:         el de mensajes del SDK; modelo según ADR-003 (identificador en el código, en llm_client.py, junto a sus límites)
Autenticación:    Clave en ANTHROPIC_API_KEY (variable de entorno)
Idempotencia:     Cada llamada lleva un id propio: `ai_call_started` antes de llamar y `ai_call` al terminar; reintento solo ante 429, 5xx o salida inválida
Reintentos:       Una vez, con espera de 2 s
Timeout:          90 s (análisis), 15 s (preguntas), en total: conteo, espera y reintento incluidos.
                  Una llamada cortada no se reintenta, porque puede que ya se haya cobrado.
                  Límite conocido: si la respuesta llegara a trozos, podría pasarse de ese tiempo
Si no hay config: No llama; devuelve 503 a la interfaz
Ejemplo petición: {"model": "<id de la tarea>", "max_tokens": 8000, "system": "<reglas: citar fuente literal; no afirmar experiencia no respaldada; idioma de la entrevista>",
                   "messages": [{"role": "user", "content": "<guion, CV, oferta y contexto, cada uno con su etiqueta de fuente>"}]}
Ejemplo respuesta:{"hallazgos": [{"tipo": "contradiccion", "piezas": ["7", "12"], "resumen": "La decisión de la caché se explica con dos justificaciones distintas",
                   "citas": [{"fuente": "guion", "texto": "Elegí Redis porque..."}, {"fuente": "guion", "texto": "Usamos Redis por decisión del equipo..."}]}]}
Errores:          429 límite de tasa; 5xx error del proveedor; salida que no cumple el esquema (se reintenta una vez y se descarta)
Origen:           [Propuesta] (la forma exacta de la petición se comprueba en la documentación oficial en la historia del esqueleto)
```

Cada hallazgo debe llevar al menos una cita con fuente y texto literal; el servidor comprueba que el texto existe en esa fuente (ADR-004).

## 6. Permisos, límites y trazabilidad

Fuente única de permisos: no hay roles; un usuario con acceso a su equipo. El servidor solo escucha en `127.0.0.1`. La regla importante es de **escritura**: solo el editor (ScriptStore) escribe `guion.md`; el código de la IA no tiene ninguna ruta de escritura sobre él (P2).

Auditoría: `eventos.jsonl` registra, con fecha: `section_opened`, `question_shown`, `found_marked`, `finding_verdict`, `ai_call_started` (coste máximo posible, reservado antes de llamar), `ai_call` (modelo, tokens, coste real, duración), `cost_block` (el tope ha parado una llamada), `privacy_block`, `kill_switch`, `citation_rejected`, `save_failed`, `backup_created`, `note`. Solo se añaden eventos; no se editan ni se borran. Los análisis y las listas de preguntas son ficheros que no se sobrescriben.

Límites no negociables y kill-switch (brief §4):
- La IA nunca modifica el guion: sin ruta de escritura (A5).
- Nunca afirma experiencia no respaldada: citas verificadas; sin cita válida no se muestra (A6).
- Kill-switch: un botón **"Apagar IA"** (o `ai_enabled: false` en `config.json`, que manda sobre el botón) bloquea toda llamada a la IA. Se usa si se envía un dato interno, si hay texto perdido sin recuperar o si la IA afirma dos veces algo no respaldado. Lo activa Vanesa; se registra con un evento `kill_switch`.
- Feedback rápido: atajo de teclado que añade una nota fechada de una línea a `eventos.jsonl` y a `notas-piloto.md`.

Métrica principal (tiempo hasta llegar a la pieza): se calcula con los eventos `question_shown` y `found_marked` de la misma pregunta, separados por `section_opened` (A2). El tiempo lo mide el navegador en milisegundos y va en `found_marked` (`elapsed_ms`), porque la fecha de los eventos no lleva decimales (decisión de Vanesa, 2026-12-28). Si una pregunta se marca dos veces, cuenta la primera. `npm run measure` da la media, el máximo y cuántas pasan de 2 s, con las centésimas hacia arriba para que 2,001 s no parezca 2,00 s.

Techo de coste (brief §5): el servidor suma el coste real de cada `ai_call` y el coste máximo de cada `ai_call_started` que no llegó a terminar (por ejemplo, si se cerró la app a mitad). Al llegar a 5 € del mes muestra un aviso; al llegar a 10 € **bloquea** las llamadas hasta el mes siguiente o hasta que Vanesa suba el techo a propósito, y registra cada llamada parada con `cost_block`. El coste sale de los tokens que devuelve Anthropic por el precio escrito en `cost_guard.py`; 1 $ cuenta como 1 €, sin impuestos, y el mes va en hora UTC. Además, el límite de gasto se configura en la consola del proveedor (prerrequisito del brief).

## 7. Stack y entorno

Todo es un proyecto nuevo (no hay patrón de repo que heredar). Las versiones salen de búsquedas web del 2026-12-07 en fuentes que a veces se contradicen: son `[Doc]` y **se confirman al instalar (`npm view` para la interfaz, el gestor de paquetes de Python para el servidor)** (regla de Build). Las ADR-001 y ADR-005 recogen el porqué.

| Aspecto | Elección | Por qué | Origen |
|---|---|---|---|
| Versiones de lo elegido | Interfaz: Node.js 26 LTS (fuentes en conflicto; si no, 24 LTS), TypeScript 6.0.x (se mantiene en 6.x por compatibilidad con typescript-eslint y el resto del tooling mientras madura el soporte a la API de TypeScript 7.1; decisión del 2026-12-08; según la fuente, typescript-eslint 8.71.2 declara `typescript >=4.8.4 <6.1.0`, así que la versión exacta se comprueba al instalar; fuente: https://fabwaseem.com/blog/typescript-eslint-does-not-support-ts-7, publicada el 2026-11-11, `[Doc]`), Vite 8.4, Vue 3 (versión por comprobar con `npm view`), TipTap 3.x con `@tiptap/markdown`, Vitest 5. ESLint, Prettier, `typescript-eslint` y `eslint-plugin-vue`: sin versión escrita, se comprueban al instalar. Servidor y evaluación (Python): sin versión escrita; se comprueban al instalar uv, FastAPI, el SDK de Anthropic, pandas, Plotly, pytest, ruff y pyright | Versión más reciente encontrada, con fecha 2026-12-07; el tipo de fuente (páginas de paquetes y blogs oficiales, algunas con caché) no permite marcarlo `[Verificado]` | `[Doc]` |
| Lenguaje y framework | Servidor en Python con FastAPI; interfaz en TypeScript con Vue, Vite y TipTap | Python aporta herramientas de evaluación y datos y prepara las fases siguientes (ADR-005) | `[Propuesta]` |
| Paquetes y tipos | Python con `uv` (versión de Python, entorno y `uv.lock`); los tipos de la interfaz se generan desde el esquema OpenAPI del servidor y `check` falla si están desactualizados | Una sola fuente del contrato HTTP; entorno reproducible (ADR-005) | `[Propuesta]` |
| Almacenamiento | Ficheros Markdown y JSON en una carpeta de datos (ADR-002) | Copia de seguridad legible, una sola fuente de verdad | `[Propuesta]` |
| Despliegue y entorno | Local, sin despliegue; un comando arranca el servidor y sirve la interfaz (ADR-001) | Coste 0, datos en el equipo | `[Propuesta]` |
| Secretos y configuración | `ANTHROPIC_API_KEY` en variable de entorno; `config.json` sin secretos | Nada de secretos en ficheros | `[Propuesta]` |
| Idioma del código | Todo el código en inglés: identificadores, rutas de API (`/api/health`), claves JSON, mensajes de error, nombres de ficheros y de pruebas. La conversación y los documentos van en español; los textos de la interfaz son producto y se deciden con la usuaria. Decidido por Vanesa el 2026-12-10 | Convención habitual; evita mezclar idiomas en el código | `[Propuesta]` |
| Calidad: linter y formato | Servidor: ruff y pyright. Interfaz: ESLint (con `typescript-eslint` y `eslint-plugin-vue`) y Prettier. Decisión de Vanesa del 2026-12-08, en lugar de la propuesta inicial de Biome | Estándar con soporte maduro de las plantillas de Vue; TypeScript 6.0.x por compatibilidad con typescript-eslint mientras madura el soporte a la API de TypeScript 7.1 | `[Propuesta]` |
| Calidad: pruebas | pytest (servidor y evaluación), Vitest (interfaz) y Playwright desde pytest (interfaz y comprobaciones de la sección 9 de la spec) | Playwright ya se usa para la prueba de usabilidad | `[Propuesta]` |
| Hook de commit | Hook de Git `pre-commit` que ejecuta el comando `check`; vive versionado en el repo y se activa con un comando (`git config core.hooksPath`), de modo que funciona en cualquier clon. Decidido por Vanesa el 2026-12-08 | Aplica los checks de forma mecánica: nadie, ni el agente, los salta sin `--no-verify`, que la guía de Build prohíbe | `[Propuesta]` |
| Integración continua | GitHub Actions: `check.yml` ejecuta en cada PR (y en cada push a `main`) el mismo comando `npm run check` que el hook, en Ubuntu con Node 24 y la versión de Python de `server/.python-version`; y `estado-del-proceso.yml` exige actualizar el "Estado actual" del roadmap cuando una PR toca el plan o el backlog. Decidido por Vanesa el 2026-12-10 (antes: ninguna) | El hook se puede saltar con `--no-verify` y no actúa sobre las PRs abiertas por la API; la CI es la red de seguridad. Para que obligue de verdad, la rama `main` debe exigir PR y estos dos checks | `[Propuesta]` |
| Servicios externos en las PR | **GitGuardian** (busca claves y contraseñas en los commits de la PR) y **CodeRabbit** (revisor automático con IA: resumen, encaje con la incidencia y comentarios). No son nuestros: están activados en la cuenta o el repo de GitHub, no tienen fichero en el repo y sus avisos **no bloquean** la fusión salvo que `main` los exija. Se leen como datos: se verifican en el código y decide Vanesa (decidido el 2026-12-12) | `[Verificado]` |
| Observabilidad | `eventos.jsonl` (también para el coste de IA) | Mide la métrica principal y el gasto | `[Propuesta]` |

## 8. Patrones y principios

No hay repo previo, así que no se hereda ningún patrón. Qué patrones usa el sistema y por qué, en lenguaje llano. Son `[Propuesta]`. No se usan DDD, Clean Architecture, microservicios ni CQRS: la complejidad de una app personal con una pantalla no lo justifica.

| Patrón | ¿Lo usamos? | Dónde y por qué en términos sencillos |
|---|---|---|
| **Monolito modular** | Sí | Un solo programa en el servidor, que se arranca y se despliega como una pieza, pero por dentro dividido en módulos, cada uno con su carpeta y su interfaz pública. Un módulo solo usa a otro a través de esa interfaz y nunca lee los ficheros de otro (la tabla de propiedad del dato de la sección 4 es la regla). La interfaz Vue es un proyecto aparte, pero el servidor la sirve, de modo que sigue siendo una sola unidad. Se puede comprobar con una herramienta que falle si un módulo importa lo que no debe (por ejemplo `import-linter`, por confirmar al construir) |
| **Capas (N-Tier)** | Sí, en tres capas lógicas | Interfaz (lo que ves), servicios (las reglas y los casos de uso) y ficheros (los datos). Cada capa solo habla con la de al lado. Físicamente son solo dos piezas en tu equipo (el navegador y el servidor local), más la API de IA fuera; por eso es "en capas" y no "distribuido en niveles" |
| **Transaction Script** | Sí | Cada acción de Vanesa es un procedimiento corto que hace todo el recorrido de principio a fin: "Analizar" = leer, comprobar, enviar, verificar, guardar. No hay objetos con reglas complejas dentro; es simple y se lee de arriba abajo. Es el patrón adecuado mientras las reglas sean pocas |
| **Gateway sobre ficheros** (parecido a *Table Data Gateway*) | Sí, con matices | `ScriptStore` y `ContextStore` son el único sitio que sabe cómo se guarda un guion o un CV (en ficheros Markdown). El resto del código no abre ficheros: pide al "portero". El patrón original habla de tablas de una base de datos; aquí son ficheros, así que es el mismo remedio con otro almacén |
| **Gateway a un sistema externo** | Sí | `AIGateway` es la única puerta a la API de IA. Si cambia el proveedor o el SDK, se cambia una sola pieza |
| **Registro de eventos de solo añadir** (*append-only log*) | Sí | `EventLog` solo añade líneas, nunca edita ni borra; sirve para auditar y medir. No es *event sourcing* (el estado no se reconstruye desde los eventos) |
| **Bloqueo optimista** (*Optimistic Offline Lock*) | Sí | La `revision` (huella del texto) al guardar evita que una pestaña vieja, o un cambio hecho a mano, se pise sin avisar (error 409) |

### Lógica separada del diseño (decidido por Vanesa el 2026-12-14)

**Qué se decide:** la lógica de negocio (buscar, derivar piezas, estado de la pantalla, medir) no depende de cómo se ve. El estilo LCARS es una capa visual que se puede cambiar o sustituir sin tocar esa lógica ni sus pruebas.

**Por qué:** en fases futuras la usuaria podrá elegir entre varios diseños. Si la lógica o sus pruebas conocen colores, clases CSS o la forma de una píldora, cada diseño nuevo obligará a rehacerlas.

**Cómo se aplica:**
- Los módulos de lógica (`search.ts`, `pieces.ts`, `script.ts`) no importan CSS ni nombran colores, tokens ni clases. Las pruebas de lógica solo comprueban datos y comportamiento: qué piezas salen, cuál está activa, qué mensaje se muestra.
- Ninguna prueba comprueba colores, tamaños ni reglas de `style.css`. Si un cambio de diseño rompe una prueba, la prueba estaba mal puesta.
- Cuando un detalle estético obligaría a acoplarse a la lógica, se sacrifica el detalle. Ejemplo: al buscar, las píldoras del esquema no mantienen su color; se colorean según la lista que se muestra.
- Los componentes de la interfaz reciben datos ya calculados y los pintan; no deciden reglas.

**Corregido el 2026-12-14 (PR #22):** los colores de las píldoras viven solo en `style.css`, el esquema calcula su posición sin depender del CSS y las pruebas seleccionan por `data-testid`, `data-piece` y `aria-current`.

**Deuda conocida, sin corregir todavía:** la regla de pieza activa (con su margen de 8 px) ya no está en `App.vue`, sino en `outline/useOutlineNavigation.ts`, pero sigue leyendo posiciones de la pantalla. Las barras LCARS ya son componentes propios (`layout/`), aunque llevan el estilo LCARS dentro. Separar del todo diseño y estructura queda para cuando haga falta un segundo diseño.

### Organización del servidor por módulos (decidido por Vanesa el 2026-12-26)

- **Carpetas de `server/src/server`:** `interviews/` (guion, contexto, CV y oferta), `events/` (el registro `eventos.jsonl`) y `ai/` (la puerta de la IA: privacidad, gasto, interruptor y cliente de Anthropic). El análisis, las citas y el simulacro tendrán la suya al construirse.
- **Sueltos en la raíz:** el arranque y las rutas (`main.py`, `app.py`), los ajustes (`config.py`, `app_config.py`), el guion de ejemplo y lo que usan varios módulos: `file_lock.py` (el candado de ficheros) e `interview_id.py` (qué nombres de carpeta valen).
- **Las pruebas** de `server/tests` siguen las mismas carpetas; las generales quedan sueltas.

### Organización de la interfaz por funcionalidad (decidido por Vanesa el 2026-12-21)

**Qué se decide:** `web/src` se organiza con el mismo criterio que el servidor (monolito modular): una carpeta por funcionalidad, con su código y sus pruebas juntos.

**Por qué:** con todos los ficheros en una sola carpeta y un `App.vue` de 711 líneas que lo hacía casi todo, costaba saber dónde estaba cada cosa.

**Cómo se aplica:**
- **Carpetas:** `api/` (hablar con el servidor y guardar), `editor/` (el texto y sus reglas), `pieces/` (crear, mover, borrar y fusionar piezas), `outline/` (el esquema y la pieza abierta), `search/`, `read-aloud/`, `interview/` (despegar y aterrizar), `interviews/` (la lista de guiones y el cambio de uno a otro), `context/` (las pestañas de contexto, CV y oferta), `ai/` (el gasto y el interruptor de la IA), `palettes/` (elegir la paleta de colores y recordarla; los colores están en `style.css`), `events/` (apuntar lo que pasa en `eventos.jsonl`), `layout/` (las barras y los avisos de la pantalla) y `shared/` (lo que usan varias).
- **Dentro de cada carpeta:** la lógica pura en ficheros `.ts` sin Vue; la lógica de pantalla en un composable `useAlgo.ts` (estado y acciones de esa funcionalidad); lo que se ve en componentes `.vue`.
- **`App.vue` solo une las partes:** llama a los composables, pasa los datos a los componentes y no tiene reglas propias.
- **Cada prueba va junto a lo que comprueba**, aunque abra la app entera (por ejemplo, las del guardado automático en `api/`).
- No se usan Clean Architecture ni Feature-Sliced Design: para unas 3.000 líneas, sus capas serían más estructura que código.

### Principios SOLID

| Principio | Cómo lo seguimos | Dónde se queda corto |
|---|---|---|
| **S: una sola responsabilidad** | Cada componente se describe en una frase y tiene un "lo que NO hace". Por eso se separó `AnalysisService` (qué hace el análisis), `AIGateway` (cómo se habla con la IA) y `CitationVerifier` (cómo se comprueban las citas) | Dentro de `AIGateway` hay tres piezas pequeñas (`PrivacyFilter`, `CostGuard`, `LLMClient`); se mantienen separadas en el código aunque compartan componente |
| **O: abierto a ampliar, cerrado a cambiar** | Los umbrales de coste están en `config.json`. El modelo de cada tarea está en el código (`llm_client.py`), junto a su precio y sus límites: uno sin precio conocido se rechaza, porque no se podría controlar su gasto. Un tipo nuevo de hallazgo o un evento nuevo se añade sin tocar el resto | Es modesto: no hay arquitectura de plugins, no hace falta |
| **L: sustitución** | `LLMClient` tiene una interfaz pequeña; una versión falsa (para pruebas) o la de otro modelo se puede poner en su lugar sin que el resto lo note. Así la evaluación de ADR-003 ejecuta el mismo código con Sonnet y con Haiku | — |
| **I: interfaces pequeñas** | `AnalysisService` recibe una vista de solo lectura del guion, no el `ScriptStore` completo: no puede escribirlo aunque quisiera (refuerza P2) | — |
| **D: depender de abstracciones** | Los servicios dependen de la interfaz de `LLMClient` y de los stores, no del SDK de Anthropic ni de rutas de ficheros; se les pasan al crearlos | Sin un contenedor de dependencias: basta con pasarlos a mano |

## 9. Decisiones

| ADR | Decisión | Estado |
|---|---|---|
| [ADR-001](adr/ADR-001-app-local-web.md) | Aplicación web local | aceptada (Vanesa, 2026-12-07) |
| [ADR-002](adr/ADR-002-formato-y-almacenamiento.md) | Markdown en ficheros con TipTap | aceptada (Vanesa, 2026-12-07) |
| [ADR-003](adr/ADR-003-modelo-de-ia.md) | Anthropic; Sonnet 5.6 previsto para el trabajo real y Haiku 5.5 mientras se prueba, a medir | provisional (Vanesa, 2026-12-07); la decisión final se toma tras la evaluación |
| [ADR-004](adr/ADR-004-p1-y-p4-por-mecanismo.md) | Citas verificadas y filtro de envío | aceptada (Vanesa, 2026-12-07) |
| [ADR-005](adr/ADR-005-stack-y-calidad.md) | Stack: Python (FastAPI) + Vue/TipTap y herramientas de calidad | aceptada (Vanesa, 2026-12-07) |

## 10. Pendientes y discrepancias detectadas

| Tema | Detalle | Responsable |
|---|---|---|
| Versiones | Fuentes que se contradicen en Node, Tiptap y otras; las de Python no están escritas; todas se confirman al instalar | Vanesa (historia del esqueleto) |
| Ruta de los repos y de los datos | Sin elegir; ver pregunta abierta Q1 de la spec | Vanesa |
| Forma exacta de la petición a la IA | Se comprueba en la documentación oficial al construir AIGateway | Vanesa |
| Brief §5 | El coste unitario objetivo propuesto en ADR-003 debe anotarse en el brief tras tu aprobación | Vanesa |
