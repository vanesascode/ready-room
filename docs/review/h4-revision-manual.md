# Revisión manual: H4 Medir

Fecha: 2026-12-29 · Revisa: Vanesa · Estado: cerrada (2026-12-29), 1 de 1 bien

Ya probaste, y salió bien, que se apuntan las piezas que abres (2026-12-28) y que `npm run measure` da las cifras correctas (2026-12-29). No hace falta repetirlo. Quedaba una prueba, la de abajo.

## 1️⃣ Cómo arrancar

Se usa la carpeta de prueba `ready-room-h4`, así no se toca la tuya. Esta vez el servidor y la interfaz van en dos ventanas, para poder parar solo el servidor.

1. 💻 Para la app si está abierta (Ctrl+C).
2. 💻 **Ventana 1, el servidor.** En Git Bash:

```bash
cd /c/Users/vanesa/Documents/learning-2027/ready-room/server
export DATA_DIR="$(cygpath -m "$LOCALAPPDATA/Temp/ready-room-h4")"
uv run server
```

3. 💻 **Ventana 2, la interfaz.** Abre otra ventana de Git Bash:

```bash
cd /c/Users/vanesa/Documents/learning-2027/ready-room/web
npm run dev
```

4. 🌐 Abre `http://127.0.0.1:5173/?entrevista=ejemplo`.

> Al terminar: Ctrl+C en las dos ventanas y ciérralas. Puedes borrar a mano las carpetas `ready-room-h4` y `ready-room-h4-medir`.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- **Tiempo:** cuenta desde la pregunta hasta el primer «Aquí está» de esa misma pregunta.
- **Eventos:** se añaden al final y no cambian los anteriores. La pantalla no puede apuntar gasto ni tocar el interruptor de la IA.
- **Cuentas:** media, máximo y cuántas pasan de 2 s, también con un simulacro a medias o un fichero dañado.
- 👀 **Lo que las pruebas no ven y verás tú:** qué pasa al parar el servidor de verdad.

## 3️⃣ Camino normal

Hecho en los puntos de control de los pasos 2 y 3.

## 4️⃣ Si algo falla

### 🔴 Prueba 1: el servidor se para mientras escribes · criterio 2

1. En la ventana 1, pulsa Ctrl+C. No cierres la ventana ni recargues la página.
2. En la app, escribe una palabra en el guion.
3. Espera a que salga el aviso «No se puede guardar».
4. En la ventana 1, lanza otra vez `uv run server`.
5. Espera unos 10 segundos.
6. En una tercera ventana de Git Bash, mira el final del fichero:

```bash
tail -n 3 "$LOCALAPPDATA/Temp/ready-room-h4/eventos.jsonl"
```

➜ 👀 Debes ver: la app vuelve a poner «Guardado», tu palabra sigue ahí y en el fichero hay una sola línea nueva con `save_failed`.

☑ ✅ bien   ☐ ❌ mal

## 5️⃣ Lo que no se pudo comprobar

- El simulacro de verdad: las preguntas y «Aquí está» llegan con H11.
- El disco lleno de verdad.
