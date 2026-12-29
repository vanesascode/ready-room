# Instalar, arrancar y desarrollar

Todo lo que hace falta para usar la app en tu ordenador y trabajar en el código. La presentación del proyecto está en el [README](../README.md).

## Qué necesitas

| Herramienta | Versión | Para qué |
|---|---|---|
| [Node.js](https://nodejs.org) | 24 LTS | La interfaz y los scripts |
| [uv](https://docs.astral.sh/uv/) | reciente | El servidor: instala Python 3.13 y las dependencias por ti |
| Git | reciente | El hook de commit |

## Primera vez

Desde la raíz del repo:

```bash
cd server && uv sync && cd ..
cd web && npm ci && cd ..
git config core.hooksPath .githooks
```

El último comando activa el hook de commit. Hay que repetirlo **una vez en cada clon** del repo (Git no activa los hooks por su cuenta). Ver [El hook de commit](#el-hook-de-commit).

### La carpeta de datos

El guion, el CV, la oferta y la configuración **no van en el repo**: viven en una carpeta tuya, y el servidor se niega a arrancar si no sabe cuál es.

1. Crea la carpeta donde quieras, fuera del repo.
2. Copia `server/.env.example` como `server/.env` y pon la ruta (absoluta y sin comillas):

   ```
   DATA_DIR=C:\ruta\a\tu\carpeta-de-datos
   ```

3. Opcional, para la IA: pon tu clave de Anthropic en `ANTHROPIC_API_KEY`, en el mismo fichero. Sin ella, la app funciona igual y la IA no se llama. Pon también un límite de gasto en la consola de Anthropic.

`server/.env` está en `.gitignore`: no se sube. Una variable de entorno `DATA_DIR` del sistema, si existe, gana sobre el fichero.

**Cómo se organiza dentro:** una carpeta por entrevista, y en cada una su guion en un fichero llamado exactamente `guion.md`.

```
carpeta-de-datos\
  config.json
  ejemplo\guion.md
  mi-prueba\guion.md
  mi-prueba\contexto.md, cv.md, oferta.md
```

- Solo tienes que crear `guion.md`. La app crea `contexto.md`, `cv.md` y `oferta.md` cuando los rellenas con el botón «Contexto», y guarda copias del guion en `backups\`. Cualquier otro fichero (`borrador.md`, `guion2.md`…) lo ignora, sin avisar.
- El nombre de la carpeta es el nombre de la entrevista: letras, números, guiones y guion bajo, sin espacios.
- Una pieza del guion es un título `## 7 Título`: un número entero que no se repite, y después el título.

**`config.json`:** los ajustes de la IA. La app lo crea la primera vez que arranca y después solo lo lee; se cambia con un editor de texto. Se vuelve a leer antes de cada envío, así que no hace falta reiniciar.

| Ajuste | Qué es | Valor inicial |
|---|---|---|
| `sensitive_terms` | Palabras que nunca deben enviarse a la IA, entre comillas y separadas por comas. Vacía, no se envía nada | `[]` |
| `ai_enabled` | IA permitida (`true`) o apagada (`false`). Con `false`, el botón de la app no puede encenderla | `true` |
| `cost_warning_eur` | Euros al mes a los que avisa | `5` |
| `cost_limit_eur` | Euros al mes a los que se bloquea | `10` |

El gasto del mes y el botón para apagar o encender la IA están en la franja de abajo. El análisis y el simulacro, que son los que la usan, aún no están construidos: hoy la app no hace ninguna llamada. Si el fichero tiene un error, la app no arranca y dice qué falla, sin mostrar tus palabras; si el error aparece con la app abierta, no se envía nada y la franja pone «IA sin datos»: púlsalo para ver qué falla y en qué línea.

**`eventos.jsonl`:** lo escribe la app, con un evento en cada línea: las piezas que abres, los guardados que fallan, las copias creadas y el coste de cada llamada a la IA. Nunca guarda texto del guion, solo el nombre de la carpeta y el número de la pieza. No lo edites: si una línea se estropea, la IA se para hasta que la corrijas, porque sin ella no se puede saber cuánto llevas gastado.

## Arrancar

```bash
npm run dev
```

Arranca el servidor (`http://127.0.0.1:8000`) y la interfaz (`http://127.0.0.1:5173`) a la vez; Ctrl+C los para. Abre la interfaz y debe poner "Servidor conectado".

Por separado, si solo quieres una parte: `uv run server` dentro de `server/`, o `npm run dev` dentro de `web/`. El servidor responde en `GET /api/health`.

Si falla con "puerto en uso", hay otro servidor abierto en el 8000: ciérralo.

### Leer un guion

1. **Datos de ejemplo:** `npm run seed:example` crea la entrevista `ejemplo` en tu carpeta de datos, con un guion ficticio de 18 piezas. Si ya existe, no la toca y lo dice.
2. **Qué entrevista se abre:** la que indique la dirección con `?entrevista=` y el nombre de la carpeta, por ejemplo `http://127.0.0.1:5173/?entrevista=mi-prueba`. Sin nada, abre la última que abriste en ese navegador; la primera vez, o si ya no existe, la primera por orden alfabético. La parte de la dirección antes del `?` no elige nada.
3. **Cuál has abierto y cómo cambiar:** su nombre es el título de la cabecera. Haz clic en él para ver los demás guiones y elegir otro; lo que tengas sin guardar se guarda antes.

Para añadir otro guion, crea otra carpeta con su `guion.md`: aparece en la lista al abrirla.

### Medir los simulacros

```bash
npm run measure
```

Lee `eventos.jsonl` y, de cada simulacro, da la media, el máximo y cuántas preguntas pasan de 2 s. Si está a medias, lo dice. Funciona con la app abierta o cerrada. Hasta que exista el simulacro (H11), responde que no hay nada que medir.

## Comprobar el código

```bash
npm run check
```

Ejecuta, una tras otra, todas las comprobaciones, y al final lista las que han fallado:

- **Servidor:** `ruff` (estilo y formato), `pyright` (tipos) y `pytest`.
- **Interfaz:** ESLint, Prettier, tipos y construcción (`vue-tsc` y `vite build`), y Vitest.
- **Scripts:** las pruebas del guardián del hook.

Lo ejecutan igual el hook de commit y la CI de GitHub.

## El hook de commit

Antes de cada `git commit`, `.githooks/pre-commit` ejecuta:

1. **El guardián** (`scripts/guard-commit.mjs`), que rechaza el commit si:
   - incluye un fichero que parece personal por su nombre o por el de cualquiera de sus carpetas: `guion`, `cv`, `oferta`, `offer`, `resume`, `curriculum`, `terminos`, `sensitive`, `secret(s)` o `credential(s)` (solos o dentro del nombre, como en `mi-guion.md`), además de `config.json`, `.env` o `.env.*` (menos `.env.example`), claves (`.pem`, `.key`, `.p12`, `.pfx`) y `id_rsa`;
   - añade un comentario `REVIEW CLAUDE` sin resolver en cualquier fichero que no sea Markdown (`.md`, donde sí se puede hablar de la etiqueta).

   Los ejemplos ficticios caben dentro de `spikes/*/fixtures/`, `server/tests/fixtures/` o `web/tests/fixtures/`.
2. **`npm run check`**.

Si algo falla, el commit no se hace y el mensaje dice qué arreglar. No uses `--no-verify`: la CI de GitHub vuelve a ejecutar `check` en cada PR.

## Cómo está organizado

| Carpeta | Qué hay |
|---|---|
| `server/` | Servidor FastAPI (Python, gestionado con `uv`) |
| `server-address.json` | Host y puerto del servidor: lo leen el servidor y el proxy de la interfaz, para no repetirlo |
| `web/` | Interfaz Vue con Vite y TypeScript |
| `scripts/` | `dev.mjs` (arranque), `check.mjs` (comprobaciones) y `guard-commit.mjs` (guardián del hook) |
| `.githooks/` | El hook `pre-commit` |
| `.github/workflows/` | `check.yml` (CI) y `estado-del-proceso.yml` (exige actualizar el roadmap) |
| `docs/` | Documentos del proyecto: roadmap, spec, arquitectura, backlog y plan en curso |
| `spikes/` | Pruebas de concepto ya terminadas, con su resultado en `docs/adr/` |

Todo el código va en inglés; la documentación, en español. Para saber en qué punto está el proyecto, lee el bloque "Estado actual" de [`ROADMAP.md`](ROADMAP.md). [`CLAUDE.md`](../CLAUDE.md) indica dónde está cada cosa, incluidas las reglas para trabajar en el repo.
