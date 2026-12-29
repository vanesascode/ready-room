# Cómo funciona la carpeta `ai/`

Todo envío a la IA pasa por `gateway.py`, la puerta: pide ayuda a los demás ficheros y decide si se llama. Las reglas completas están en [`docs/ARCHITECTURE.md`](../../../../docs/ARCHITECTURE.md).

## Quién usa a quién

```
   PANTALLA (franja de abajo)               H11 y H12 (aún no existen)
   ver el gasto · apagar/encender           pedirán preguntas y análisis
              │                                         │
              ▼                                         │
           app.py                                       │
              │ status() · set_enabled()                │ ask()
              ▼                                         ▼
 ┌──────────────────────────── ai/ ─────────────────────────────────┐
 │                                                                  │
 │                    gateway.py  · LA PUERTA                       │
 │           │              │              │              │         │
 │           ▼              ▼              ▼              ▼         │
 │       switch.py   privacy_filter.py  cost_guard.py  llm_client.py│
 │       ¿encendida?  ¿hay términos     ¿cabe en el    único que    │
 │                    sensibles?        tope? ¿cuánto  habla con    │
 │                                      ha costado?    la IA        │
 │                                                        │         │
 │       errors.py: convierte cada «no» en una            │         │
 │       respuesta para la pantalla                       │         │
 └────────────────────────────────────────────────────────┼─────────┘
                                                          ▼
                                                      Anthropic
```

Fuera de la carpeta, la puerta usa dos ficheros de la carpeta de datos:

- **`config.json`** (con `app_config.py`): términos sensibles, límites e IA permitida o no. Solo lo lee.
- **`eventos.jsonl`** (con `events/event_log.py`): el gasto y si la IA se apagó con el botón. Lo lee y añade líneas.

## Qué pasa en cada petición

```
 ask()
   │
   ├─ 1. ¿Hay otra en marcha?         gateway.py         sí → ai_busy
   ├─ 2. ¿IA encendida?               switch.py          no → ai_disabled
   ├─ 3. ¿Hay clave?                  gateway.py         no → ai_not_configured
   ├─ 4. ¿Lista de términos vacía?    privacy_filter.py  sí → no_sensitive_terms
   │     ¿Aparece alguno?                                sí → sensitive_terms
   ├─ 5. ¿Tope ya alcanzado?          cost_guard.py      sí → cost_limit
   │
   ├─ 6. Contar los tokens            llm_client.py  → Anthropic
   ├─ 7. ¿Demasiado largo?            gateway.py         sí → too_large
   ├─ 8. ¿Sigue encendida?            switch.py          no → ai_disabled
   │     ¿Algún término nuevo?        privacy_filter.py  sí → sensitive_terms
   │     ¿Cabe el coste máximo?       cost_guard.py      no → cost_limit
   │
   ├─ 9. Apuntar el coste máximo      eventos.jsonl  (ai_call_started)
   ├─ 10. Llamar a la IA              llm_client.py  → Anthropic
   └─ 11. Apuntar el coste real       eventos.jsonl  (ai_call)
```

- **El primer «no» para todo.** `errors.py` convierte los códigos de la derecha en la respuesta.
- **Los textos no salen antes del paso 6,** cuando ya han pasado el filtro de privacidad. En el paso 4, un término ya confirmado de forma expresa no para el envío.
- **Si la IA está saturada, falla o responde mal,** se repite una vez desde el paso 2, si queda tiempo.
