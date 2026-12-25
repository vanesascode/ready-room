# Revisión crítica: H1 Esqueleto andante

Fecha: 2026-12-10 · Historia: H1 (incidencia #2) · Diff: rama `historia/h1-esqueleto`, sin commit

## 1. Patrón y alcance

- Archivo parecido que imité: no había código en el repo (proyecto nuevo). Seguí las decisiones de `docs/ARCHITECTURE.md` secciones 7 y 8, y tomé el hook y el `check` del repo de las skills (`.githooks/pre-commit`, `scripts/check-skills.sh`).
- Patrón nuevo que introduje (y por qué): ninguno fuera de lo decidido. La configuración con `pydantic-settings` y `server/.env` la pidió la usuaria (2026-12-10). El guardián del hook es un script de Node en lugar de bash para que funcione igual en Windows y en Linux.
- Archivos tocados fuera de lo pedido: `docs/ARCHITECTURE.md` (filas "Idioma del código" e "Integración continua"), `CLAUDE.md` (regla de idioma) y, en el repo de skills, `build-implementation/SKILL.md` y la plantilla `WORKSPACE-GUIDE`. Los pidió la usuaria el 2026-12-10 junto con el paso 2. `.gitattributes` y `.gitignore` son necesarios para el hook y el repo limpio.

## 2. Dónde falla

- **Servidor sin DATA_DIR, vacía, inexistente, relativa o que apunta a un fichero:** no arranca, sale con 1 y dice por qué (`server/src/server/config.py:30-44`). Probado (sección 7).
- **Dos servidores a la vez:** el segundo falla con "puerto en uso" (puerto fijo 8000, `config.py:7`). Pasó de verdad durante el desarrollo; está en el README.
- **Puerto duplicado (arreglado el 2026-12-11):** el 8000 estaba escrito en `config.py` y en el `proxy` de `web/vite.config.ts`; si se cambiaba uno y no el otro, la pantalla decía "No se puede conectar con el servidor" sin más pista. Ahora la dirección del servidor (`apiHost` y `apiPort`) está solo en `server-address.json`, en la raíz, y la leen `config.py` y `vite.config.ts`. Comprobado: con el puerto en 8123, el servidor arrancó en 8123 y la interfaz lo alcanzó a través del proxy; vuelto a 8000.
- **Carga y tamaño:** H1 no lee ficheros ni hace trabajo; no hay límite de memoria ni de concurrencia que probar.
- **Hook:** si `node` no está en el PATH, el commit se rechaza (falla cerrado, verificado por el revisor independiente).

## 3. Suposiciones ocultas

- **Ruta relativa en `DATA_DIR`** (la encontré yo al hacer esta revisión): `DATA_DIR=.` apuntaba a una carpeta distinta según desde dónde se arrancara (`server/` o `server/src/`). **Arreglado:** ahora se exige ruta absoluta (`config.py:38`), con 1 prueba nueva.
- **Un fichero en lugar de una carpeta:** daba el mensaje engañoso "no existe". **Arreglado:** mensaje propio (`config.py:44`), con 1 prueba nueva.
- **Comillas en `.env`:** con `DATA_DIR="C:\Users\..."` los `\v`, `\t` se leen como códigos de escape y la ruta sale rota (probado: `C:\Usersanesa\...`). Sin comillas funciona, y un comentario al final de la línea se ignora. **Arreglado:** el `.env.example` y el README dicen "absoluta y sin comillas".
- **Saltos de línea:** Git de la usuaria tiene `core.autocrlf=true`. **Arreglado** con `.gitattributes` (`* text=auto eol=lf`), hallazgo 1 de la segunda opinión.
- **Entorno:** se asume `uv`, `node` 24 y `git` en el PATH. Está en el README ("Qué necesitas").
- **Variable de entorno frente a `.env`:** gana la variable real. Probado (`test_env_variable_wins_over_env_file`).

## 4. Simplicidad

Si tuviera que dejarlo en la mitad de código, sobraría:
- `app.state.data_dir` (`server/src/server/app.py:10`): hoy nada lo lee; se guarda para H9, que es la primera historia que usa la carpeta. Lo dejo porque el criterio "no arranca sin `DATA_DIR`" depende de que `create_app` la valide.
- En `scripts/guard-commit.mjs`, la regla de prefijo `WORD_RULES` y el conjunto `WORDS` se solapan. Se mantienen los dos para que `cvss.md` (prefijo) siga bloqueado como `cv*` por decisión de la usuaria, sin falsos positivos con `resumen.md`.
- `scripts/dev.mjs` (47 líneas) es lo más largo para lo que hace: parar el árbol de procesos en Windows exige `taskkill`.

## 5. Mapa de zonas sensibles (lo que la persona lee)

| Zona | Archivo:línea | Qué hace |
|---|---|---|
| Datos privados (qué carpeta se usa) | `server/src/server/config.py:30-44` | Lee `DATA_DIR` y valida que sea una carpeta absoluta que existe |
| Exposición en red | `server/src/server/main.py:15`, `server-address.json` | El servidor escucha solo en `127.0.0.1`; `test_listens_on_localhost_only` lo vigila |
| Exposición en red (desarrollo) | `web/vite.config.ts` (`server.host`) | Vite escucha solo en `127.0.0.1` |
| Datos privados (no subir al repo) | `scripts/guard-commit.mjs:53-62` | Rechaza ficheros personales o con secretos por nombre y carpeta |
| Datos privados (no subir al repo) | `.gitignore:7` | Ignora `.env` |
| Secretos | `server/.env.example` | Plantilla sin valores; el `.env` real no se sube |
| Permisos de la CI | `.github/workflows/check.yml:9-10` | `contents: read`, sin secretos ni escritura |
| Llamadas externas | ninguna | H1 no llama a ningún servicio externo |

## 6. Entradas y secretos

- Dónde se valida lo que viene de fuera: solo hay una entrada, `DATA_DIR` (`server/src/server/config.py:19-44`): valor vacío o en blanco = falta; ruta relativa, inexistente o fichero = error. `/api/health` no recibe datos.
- Secretos: H1 no usa ninguno (no hay clave de IA todavía). `/api/health` solo devuelve `{"status": "ok"}`. Los mensajes de error muestran la ruta de `DATA_DIR`, que es una ruta local de la propia usuaria. El `.env` está ignorado por Git y bloqueado por el hook (`git check-ignore server/.env` lo confirma).

## 7. Evidencia de casos límite

| Caso | Prueba o comando | Salida real (resumen) |
|---|---|---|
| Entrada vacía | `test_blank_data_dir_fails` y `test_missing_data_dir_fails_and_says_so` | Pasan: `ConfigError` con "DATA_DIR" |
| Datos corruptos (ruta de fichero) | `test_data_dir_that_is_a_file_fails` y ejecución real con un fichero | `DATA_DIR points to a file, not a folder` |
| Ruta relativa | `test_relative_data_dir_fails` y `DATA_DIR=.` real | `DATA_DIR must be an absolute path, got: .` |
| Carpeta inexistente | `test_nonexistent_data_dir_fails` | `does not exist` |
| Fallo de red o servidor caído (interfaz) | `web/src/__tests__/App.test.ts` y comprobación real en el navegador | "No se puede conectar con el servidor". La prueba cubre el rechazo de red; una respuesta 500 pasa por la misma rama (`web/src/health.ts`) pero no tiene prueba propia |
| Permisos insuficientes | No aplica: H1 no lee ni escribe nada dentro de `DATA_DIR`, solo comprueba que existe |
| Arranque sin `DATA_DIR` | `main()` en `test_main_without_data_dir_exits_with_error` y arranque real sin `.env` | Código de salida 1 y mensaje "Cannot start: DATA_DIR is missing…" |
| El servidor solo escucha en localhost | `test_listens_on_localhost_only`; cambié `host=HOST` por `"0.0.0.0"` a propósito | La prueba falla con el cambio y pasa al devolverlo |
| Fichero personal en un commit | repo temporal con commits reales | Rechazado (0 commits); `.env.example` y `fixtures/` aceptados |
| `check` con un fallo real | ficheros malos a propósito en servidor y web | 3 de 8 fallan y sale con 1; al quitarlos, pasan todas |

Resultado actual de `npm run check`: 9 de 9 en verde.

## 8. Diff en 5 líneas

| Archivo | Nuevo o modificado | Responsabilidad |
|---|---|---|
| `server/src/server/{config,app,main}.py` | n | Configuración y validación de `DATA_DIR`, aplicación FastAPI con `/api/health`, arranque en 127.0.0.1 |
| `server-address.json` | n | Dirección del servidor (host y puerto), única fuente para el servidor y para el proxy de Vite |
| `web/src/{App.vue,health.ts,main.ts}` | n | Pantalla que llama a `/api/health` y muestra el estado |
| `scripts/{check,dev,guard-commit}.mjs` | n | Comprobaciones, arranque conjunto y guardián del hook |
| `.githooks/pre-commit`, `.github/workflows/check.yml`, `.gitattributes`, `.gitignore` | n | Hook, CI y ajustes del repo |
| `docs/*`, `README.md`, `CLAUDE.md` | m | Estado del proceso, arquitectura, plan y documentación de uso |

Duplicados o lógica mezclada: ninguno (el puerto estaba en dos sitios y se unificó en `server-address.json`). No hay lógica de negocio mezclada: H1 no tiene.

## 9. Segunda opinión cruzada

No era obligatoria por tamaño ni por tocar datos o IA, pero H1 guarda las reglas de privacidad del hook y la usuaria la pidió. Revisor: agente nuevo con contexto limpio, que recibió solo el cambio y los criterios · Pasó `review-code`. Hallazgos: 8, ninguno HIGH. Informe y decisiones: `docs/review/h1-review-code.md`. Los comentarios `REVIEW CLAUDE` ya se retiraron del código.

| Nº | Hallazgo | Gravedad | Estado |
|---|---|---|---|
| 1 | Saltos de línea CRLF rompen `check` en un clon nuevo de Windows | media | arreglado (`.gitattributes`) |
| 2 | El guardián solo miraba el principio del nombre | media | arreglado |
| 3 | Excepción de la etiqueta demasiado ancha | media | arreglado |
| 4 | Rutas con espacios o acentos en el aviso | baja | arreglado |
| 5 | `dev` terminaba siempre con 0 y avisaba de obsolescencia | baja | arreglado |
| 6 | La prueba de 127.0.0.1 solo miraba una constante | baja | arreglado |
| 7 | Descripción en español y comentarios que sobraban | baja | arreglado |
| 8 | Hook sin permiso de ejecución en Linux/macOS; `check` mira el disco, no lo preparado | baja | descartado por la usuaria: solo afectaría a clones fuera de Windows y la CI ejecuta `check` igualmente |

## 10. Regla de 3 minutos antes de fusionar (para la persona)

1. Leer solo: `server/src/server/config.py` (el esquema de datos de H1), `server/tests/test_health.py`, `web/src/__tests__/App.test.ts` y la sección 5 de este informe.
2. Ejecutar `npm run check`, y provocar un caso de error a propósito: borra o renombra `server/.env`, ejecuta `uv run server` dentro de `server/` y comprueba que sale con el mensaje "Cannot start: DATA_DIR is missing…".
3. Si no sabes por qué existe algo (por ejemplo, `app.state.data_dir` o el taskkill de `dev.mjs`), pregúntalo antes de fusionar: está explicado en la sección 4.
