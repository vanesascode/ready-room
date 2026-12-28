# Revisión manual: H10 Puerta de la IA con límites

Fecha: 2026-12-27 · Revisa: Vanesa · Estado: hecha (2026-12-28), 5 de 5 bien

## 1️⃣ Cómo arrancar

Se usa una carpeta de datos de prueba, así no se toca la tuya. No hace falta clave y no se gasta nada.

1. 💻 Para la app si está abierta (Ctrl+C) y, en Git Bash, en la raíz del repo:

```bash
export DATA_DIR="$(cygpath -m "$LOCALAPPDATA/Temp/ready-room-h10")"
mkdir -p "$DATA_DIR"
npm run seed:example
npm run dev
```

2. 🌐 Abre `http://127.0.0.1:5173/?entrevista=ejemplo`.
3. 🗂️ Para editar los ficheros de las pruebas, en otra ventana de Git Bash: `explorer "$(cygpath -w "$LOCALAPPDATA/Temp/ready-room-h10")"`.

> Al terminar: para la app, cierra esa ventana de Git Bash (así se olvida la carpeta de prueba) y borra a mano la carpeta `ready-room-h10`.

## 2️⃣ Ya lo comprueban las pruebas automáticas (no lo repitas)

- **A3** Con un término sensible, la IA apagada o el tope alcanzado, no se llama a la IA.
- **A7** El aviso dice qué términos y en qué piezas están.
- **A8** Aviso a 5 € y bloqueo a 10 €, también al cambiar de mes.
- **Gasto** Si la app se cierra a mitad de una llamada, su coste máximo cuenta para el tope.
- 👀 **Lo que las pruebas no ven y verás tú:** cómo se ve la franja, los avisos y el teclado real.

## 3️⃣ Camino normal

### 🟢 Prueba 1: apagar, reiniciar y encender

1. Pulsa `IA ON` en la franja de abajo.
2. Para la app y arráncala otra vez en la misma ventana, con `npm run dev`.
3. Pulsa `IA OFF`.

➜ 👀 Debes ver: `IA OFF` después de reiniciar, y `IA ON` al final. Ya lo probaste el 2026-12-27; repítelo solo si quieres.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 2: aviso y tope de gasto · A8

1. Abre `eventos.jsonl` y añade al final esta línea, con la fecha de hoy:

```
{"at": "2026-12-27T10:00:00Z", "event": "ai_call", "cost_eur": 5.5}
```

2. Guarda y recarga la página.
3. Cambia `5.5` por `10`, guarda y recarga.

➜ 👀 Debes ver: «5,50 € · cerca del límite» en amarillo y, después, «10,00 € · límite alcanzado» en rojo. Con la ventana estrecha también se lee entero.

☑ ✅ bien   ☐ ❌ mal

### 🟢 Prueba 3: con el teclado

1. Pulsa Esc y después Tab hasta que el botón de la IA tenga un borde ámbar.
2. Pulsa Espacio dos veces.

➜ 👀 Debes ver: `IA OFF` y otra vez `IA ON`.

☑ ✅ bien   ☐ ❌ mal

## 4️⃣ Si algo falla

### 🔴 Prueba 4: `config.json` con un error

1. En `config.json`, borra la primera coma y guarda.
2. Recarga la página y pulsa «IA sin datos».
3. Vuelve a poner la coma, guarda y pulsa otra vez «IA sin datos».

➜ 👀 Debes ver: un aviso que nombra `config.json` y la línea. Al arreglarlo, vuelven el botón y el gasto.

☑ ✅ bien   ☐ ❌ mal

### 🔴 Prueba 5: IA apagada en `config.json` con la app abierta

1. Apaga la IA con el botón.
2. En `config.json`, cambia `"ai_enabled": true` por `false` y guarda. No recargues.
3. Pulsa `IA OFF`.
4. Para dejarla como estaba: vuelve a poner `true`, guarda, recarga la página y pulsa `IA OFF`.

➜ 👀 Debes ver: en el paso 3 sigue en `IA OFF` y un aviso dice que está apagada en `config.json`. En el paso 4 pasa a `IA ON`.

☑ ✅ bien   ☐ ❌ mal

## 5️⃣ Lo que no se pudo comprobar

- **Una llamada real a Anthropic:** cuesta dinero y aún no hay ninguna pantalla que la haga. Llega con H11 y H12.
- **El aviso con los términos y las piezas en pantalla:** llega con el análisis (H12). Aquí solo se comprueba la respuesta del servidor.
