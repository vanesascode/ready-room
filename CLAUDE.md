# Ready Room: dónde está cada cosa

App personal con dos usos a partes iguales: estudiar (tomar apuntes) y preparar entrevistas (editar, practicar y consultar el guion). Las rutas son relativas a la raíz de este repo, salvo las que empiezan por `C:\`.

## Estado y trabajo en curso

| Qué | Dónde |
|---|---|
| En qué punto está el proyecto y qué toca ahora | [`docs/ROADMAP.md`](docs/ROADMAP.md), bloque "Estado actual" |
| Plan de la historia en curso | [`docs/PLAN-ACTUAL.md`](docs/PLAN-ACTUAL.md) |
| Historias y sprints | [`docs/BACKLOG.md`](docs/BACKLOG.md) y las incidencias de este repositorio en GitHub |
| Revisiones de cada historia | [`docs/review/`](docs/review/) |

## Reglas

| Qué | Dónde |
|---|---|
| Principios que no se rompen: IA, privacidad y coste | [`docs/CONSTITUTION.md`](docs/CONSTITUTION.md) |
| Idioma del código y herramientas de calidad | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), sección 7 |
| Lógica separada del diseño y organización de `web/src` | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), sección 8 |
| Proceso, aprobaciones, commits, push y PR | `AGENT-PROCESS-GUIDE.md` y `build-implementation/`, en la carpeta de skills |
| Cómo se versiona un documento aprobado | `specify-functional-architecture/references/spec-versioning.md`, en la carpeta de skills |

## Producto y diseño

| Qué | Dónde |
|---|---|
| Qué hace la app | [`docs/SPEC.md`](docs/SPEC.md) |
| Componentes, datos y contratos | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Decisiones técnicas | [`docs/adr/`](docs/adr/) |
| Estilo visual y textos | [`docs/BRAND.md`](docs/BRAND.md) y su [guía de estilo](docs/prototype/style-guide.html) |
| Prototipo | [`docs/prototype/index.html`](docs/prototype/index.html) |

## Código

| Qué | Dónde |
|---|---|
| Instalar, arrancar y comprobar | [`docs/DESARROLLO.md`](docs/DESARROLLO.md) |
| Interfaz (Vue) | `web/` |
| Servidor (FastAPI, Python) | `server/` |
| Arranque, comprobaciones y guardián de commits | `scripts/` y `.githooks/` |

## Fuera del repo

`DISCOVERY.md` y `PILOT-BRIEF.md`, que otros documentos citan, son documentos internos y no se publican.

| Qué | Dónde |
|---|---|
| Carpeta de datos (`DATA_DIR`): guion, CV, oferta y `config.json`. Es privada y nunca se sube al repo | `C:\ruta\a\tu\carpeta-de-datos` |
| Carpeta de skills | `https://github.com/vanesascode/ai-engineering-skills` |
