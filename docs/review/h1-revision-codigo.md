# Resumen de la revisión

Cambio revisado: historia H1 "Esqueleto andante", rama `historia/h1-esqueleto` (todo sin commit): `server/`, `web/`, `scripts/`, `.githooks/`, `.github/workflows/check.yml`, `package.json`, `.gitignore`, `.gitattributes`, `README.md`.
Requisitos comparados: tablas "Criterio / Cómo se comprueba" y "Pasos" de `docs/PLAN-ACTUAL.md` (H1, incidencia #2).
Reglas del proyecto contrastadas: `CLAUDE.md`, `docs/CONSTITUTION.md`, `docs/ARCHITECTURE.md` secciones 6 y 7; regla por defecto de build-implementation (sin comentarios nuevos).

## Hallazgos (agrupados por riesgo)

| ID  | File:Line | Level | Finding |
| --- | --- | --- | --- |
| #1  | `.gitattributes:1` | MEDIUM | Con `core.autocrlf=true` un clon nuevo de Windows escribe CRLF y `prettier --check` falla en `web/`, así que `check` y el hook fallan ahí y pasan en la CI de Linux. |
| #2  | `scripts/guard-commit.mjs:7` | MEDIUM | El guardián solo mira el principio del nombre: `mi-guion.md`, `my-cv.pdf`, `job-offer.pdf`, `dir/guion/x.md`, `secrets.json`, `id_rsa` pasan. |
| #3  | `scripts/guard-commit.mjs:32` | MEDIUM | Se permite `REVIEW CLAUDE` en todo `docs/` (también código), en `scripts/guard-commit*` y en `.githooks/`; un marcador en esos ficheros no se bloquea. El README no menciona la excepción. |
| #4  | `scripts/guard-commit.mjs:62` | LOW | Rutas con espacios o acentos salen mal (tabulador, comillas y octal) y las de `docs/` con acento dan falso positivo; una línea añadida `++ ...` se toma por cabecera. |
| #5  | `scripts/dev.mjs:16` | LOW | `npm run dev` sale siempre con código 0 aunque un proceso caiga, e imprime el aviso DEP0190 de Node 24. |
| #6  | `server/tests/test_health.py:28` | LOW | La prueba de "solo 127.0.0.1" solo compara la constante; cambiar `host=` en `uvicorn.run` no la rompe. |
| #7  | `server/pyproject.toml:4` | LOW | Descripción en español (regla: código en inglés) y comentarios nuevos en scripts, workflow y ESLint contra la regla por defecto. |
| #8  | `.githooks/pre-commit:2` | LOW | Sospecha: sin permiso de ejecución en Linux o macOS Git ignora el hook; además `check` corre sobre el disco, no sobre lo preparado. |

Los números de línea son los del comentario `REVIEW CLAUDE` ya insertado, justo encima del código afectado.

## Confianza

- Verificados (código abierto y ejecutado): #1 (Prettier con copia CRLF; autocrlf=true en la config del sistema), #2, #3, #4 (repo temporal en `$TEMP`), #5 (aviso DEP0190 reproducido; el exit 0 se ve en el código), #6 (lectura del test y de `main.py`).
- Sospechas sin confirmar: #8 (permiso de ejecución: falta probar en un clon de Linux). #5, procesos huérfanos en Windows tras Ctrl+C: no probado. #7 es una lectura de reglas, no una ejecución.

## Contraste con los criterios de H1

Todos los criterios tienen su pieza en el diff. Probado: las 5 pruebas del guardián pasan; el hook falla cerrado (sin `node`, con el guardián roto o con `check.mjs` roto sale con 1). Los dos criterios de la PR (Estado del proceso y CI) solo se ven en GitHub. Las versiones de las Actions de `check.yml` (`checkout@v7`, `setup-node@v7`, `setup-uv@v10.4.2`) existen como etiquetas. Servidor: bind a `127.0.0.1` (constante `HOST`, sin prueba real, ver #6), `DATA_DIR` validado (falta, vacío, inexistente) y `/api/health` solo devuelve `{"status":"ok"}`.

## No revisado

- `spikes/`, `docs/prototype/` y la prosa de `docs/` (fuera de alcance; la prosa solo como criterio).
- `server/.env` (local, ignorado, no abierto), `uv.lock`, `package-lock.json`, `.venv`, `node_modules`, `dist`.
- No se ejecutó `npm run check` completo ni `npm run dev`; no se instaló nada; no se hizo commit.
- La CI de GitHub no se puede ejecutar en local.

## Resolución (decidida por la usuaria el 2026-12-10)

Los comentarios `REVIEW CLAUDE` ya están retirados del código.

| # | Decisión | Qué se hizo |
|---|---|---|
| 1 | Arreglar | `.gitattributes`: `* text=auto eol=lf` |
| 2 | Arreglar | El guardián mira el nombre entero y las carpetas; añade secretos y claves |
| 3 | Arreglar | La excepción de la etiqueta pasa a cualquier `.md`; el guardián construye la etiqueta con dos palabras |
| 4 | Arreglar | Rutas sin escapar, sin tabulador final y sin confundir líneas `+++ ` del contenido |
| 5 | Arreglar | `dev` sale con el código del proceso que cae y sin el aviso DEP0190 |
| 6 | Arreglar | La prueba llama a `main()` y comprueba el `host` real |
| 7 | Arreglar | Descripción en inglés; solo quedan comentarios que explican un porqué |
| 8 | No hacer nada | Se acepta: el hook sin permiso de ejecución solo afectaría a clones en Linux o macOS, y la CI ejecuta `check` igualmente. Limitación conocida: `check` mira el disco, no solo lo preparado con `git add` |
