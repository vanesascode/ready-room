# Informe final: H5 Editar y guardar

## Qué se hizo

La usuaria pulsa «Editar», escribe en el guion y se guarda solo 1 segundo después de dejar de teclear; el indicador de arriba dice «Guardando…», «Guardado», «No se pudo guardar» o «Guion desactualizado». Si el guardado falla, el texto sigue en pantalla, sale una banda roja con «Reintentar» y se reintenta a 1, 2, 4 y 5 segundos (el último se repite). Si el guion cambió en otra pestaña o a mano en el fichero, el servidor responde 409 y la pestaña avisa con «Recargar», sin guardar más. Al cerrar la pestaña con texto sin guardar, el navegador pregunta. En modo Lectura, y al entrar en Edición sin teclear, no se escribe nada.

En el servidor, cada guardado es atómico (fichero temporal, `fsync` y `os.replace`), con un bloqueo por guion; la revisión es la huella SHA-256 del texto del fichero; el guion anterior se copia a `backups/guion-AAAA-MM-DD-HHMMSS.md` como mucho cada 5 minutos y se conservan las últimas 200.

Archivos tocados (`git status` de la rama `historia/h5-editar-guardar`, sin commit todavía):
- Servidor: `script_store.py` y `app.py` (modificados); `test_script_save.py` y `test_script_put.py` (nuevos); `test_script_endpoint.py` (dos pruebas antiguas actualizadas con tu OK).
- Interfaz: `web/src/save.ts` (nuevo); `script.ts`, `ScriptDocument.vue`, `App.vue` y `style.css` (modificados); `save.test.ts`, `autosave.test.ts` y `editMode.test.ts` (nuevos).
- Documentos: `PLAN-ACTUAL.md`, `ARCHITECTURE.md`, `SPEC.md`, `ROADMAP.md`, `BACKLOG.md`, los de `docs/review/h5-*` y la fusión de las revisiones de código de H2 en `h2-revision-codigo.md`.

## Cómo se verificó

| Comprobación | Resultado |
|---|---|
| Tests (`npm run check`) | Pasa 9 de 9: servidor 98 pruebas (1 omitida), interfaz 92 |
| Lint | `ruff`, ESLint y Prettier sin avisos |
| Build y tipos | `pyright`, `vue-tsc` y `vite build` sin errores (aviso habitual de tamaño de paquete) |
| Comprobación manual (la mía) | Puntos de control de los pasos 4, 5 y 6 con la usuaria; las pruebas automáticas cubren los criterios. No he ejecutado el servidor real con dos procesos ni medido el límite de 5 s |
| Revisión crítica y segunda opinión | [`h5-revision-critica.md`](h5-revision-critica.md) y [`h5-revision-codigo.md`](h5-revision-codigo.md): dos pasadas con agentes nuevos (servidor: 6 hallazgos; interfaz: 4), 5 + 4 arreglados (3 de ellos en parte) y 1 aceptado como límite conocido (dos servidores sobre la misma carpeta) |
| Revisión manual de la persona | [`h5-revision-manual.md`](h5-revision-manual.md): hecha por la usuaria con sus ficheros reales el 2026-12-15, todas las filas en «bien» |

Criterios de aceptación cubiertos: C1 a C6, con pruebas automáticas y la revisión manual.

## Qué NO se pudo comprobar

- El límite de 5 s del guardado (`AbortSignal.timeout`): los relojes simulados no lo controlan; el reintento tras un guardado abortado se prueba en el servidor y en el guardador por separado.
- Dos servidores a la vez sobre la misma carpeta de datos, y el cambio de hora del reloj del equipo: solo por lectura y pruebas con reloj inyectado.
- Más de 200 copias en `backups/` a mano: solo con pruebas automáticas.

## Decisiones y trade-offs

- **Huella del texto en lugar de número de revisión** (decisión 1): sin fichero que sincronizar y detecta ediciones a mano de `guion.md`. Cambió `ARCHITECTURE.md` y `SPEC.md`.
- **Pestaña vieja: solo «Recargar»** (decisión 2), sin «guardar el mío igualmente»: no se pisa a ciegas lo guardado. A petición de la usuaria, el aviso dice que lo escrito en esa pestaña se perderá al recargar.
- **Últimas 200 copias** (decisión 3), no todas: acabarían siendo miles de ficheros. Un error visto tras mucha edición puede no tener ya su copia.
- **Rama `historia/h5-editar-guardar`** (decisión 4).
- **Suposiciones aprobadas:** reintentos 1, 2, 4 y 5 s sin fin con botón «Reintentar»; se guarda siempre el documento entero; el esquema sigue las piezas que devuelve el `PUT`. Las pruebas manuales usaron los ficheros reales de la usuaria; las automáticas, carpetas temporales.
- **Un guardado repetido con el mismo texto no es un conflicto** (arreglo de la segunda opinión): si el servidor ya escribió y la respuesta se perdió, el reintento no te saca del guardado.
- **Prueba existente modificada, con tu OK:** el `PUT` ya no da 405 y el `GET` del guion vacío devuelve `revision`.

## Fuera de alcance detectado

- **Eventos `save_failed` y `backup_created`:** no se registran porque H4 está aplazada hasta antes de H11; se añaden al retomarla.
- **Primer guardado normaliza el Markdown:** el editor puede reescribir el texto de un guion escrito a mano (por ejemplo `*` como `\*`).
- **Copia fechada no atómica:** un corte de luz justo al copiar podría dejar una copia truncada; el guion no se ve afectado.
- **Texto pendiente al desmontar:** no se vuelca; lo cubre el aviso del navegador.
- **Nombres de copia con hora local:** en el cambio de hora de otoño, dos copias podrían compartir nombre (sin prueba).
- **En modo Edición los enlaces no saltan** hasta H8.
- **Capacidad de los sprints:** la tabla de S1 sigue listando H4 y S3 no tiene margen (17 de 17 h); decisión tuya pendiente.
- **Enlaces antiguos en `h2-informe-final.md`** (`h2-critica.md`, `h2.md`): apuntan a nombres que ya no existen.
- **Tamaño de la PR:** el diff completo ronda las 1.400 líneas, muy por encima de lo recomendable (300-400); propuesta de dividirla.

## Documentación actualizada

`ARCHITECTURE.md` (contrato del guardado y patrón de bloqueo optimista), `SPEC.md` (Flujo 2), `PLAN-ACTUAL.md`, `ROADMAP.md` y `BACKLOG.md` (H5 hecha, H4 aplazada, H3 sin datos de PR), y las revisiones de `docs/review/` (la de H2 fusionada en una sola).
