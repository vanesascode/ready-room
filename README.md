[English](README_EN.md) | Español

<p align="center">
  <img src="docs/assets/banner_es.svg" width="100%" alt="Ready Room, con una ventana a un planeta con anillo: estudia, toma apuntes y llega con la respuesta a mano. Hecho con Python 3.13, FastAPI, Vue 3, TipTap y TypeScript.">
</p>

Una app personal para **estudiar** y para **preparar entrevistas**, a partes iguales. Tomo apuntes mientras aprendo y, con esa base, escribo, practico y consulto el guion de la entrevista. Corre entera en tu ordenador.

> **Estado:** en construcción. Ya se puede escribir, buscar, enlazar y consultar, tanto apuntes como guiones. La revisión con IA y el simulacro de preguntas están diseñados, pero aún no construidos.

## Para qué la uso

| 50 % estudiar | 50 % preparar entrevistas |
|---|---|
| Tomo apuntes de lo que aprendo, los ordeno en piezas y enlazo los conceptos entre sí | Escribo mis respuestas, las practico y las tengo a mano durante la entrevista |

Van juntas porque para preparar una entrevista primero hay que estudiar.

## Antes y después

**Antes:** mi guion vivía en un Google Doc, cómodo para escribir pero lento para encontrar algo, o en una web hecha a mano, rápida para consultar pero incómoda de editar. En plena entrevista tardaba entre 2 y 4 segundos en llegar a cada respuesta, así que acababa tirando de memoria.

**Ahora:** estudio, escribo y consulto en el mismo sitio. Cada tema o respuesta es una pieza con su botón de color, y llego a ella con un clic, con el buscador o saltando desde otra pieza.

<sub>Los 2-4 segundos son una estimación mía. El objetivo es bajar a 1 segundo, y está por medir.</sub>

<p align="center">
  <img src="docs/assets/demo.gif" width="720" alt="Demostración con datos inventados. Se escribe un apunte sobre índices en SQL y se enlaza la palabra caché con su explicación; desde el enlace, la app salta a esa pieza. Después se arrastra la pieza Un reto técnico al principio del esquema y el texto cambia de orden. Un clic en otra pieza lleva a ella. Luego se despega al modo entrevista, se busca la palabra reto, la app llega a esa respuesta y un enlace lleva a la explicación de la caché. Por último se vuelve a la edición y se cambia la paleta de colores pulsando las barras del marco: primero Voyager y después Lower Decks PADD.">
</p>

<details>
<summary>Ver una captura fija</summary>
<p align="center">
  <img src="docs/assets/demo-final.png" width="720" alt="La app en modo edición: el esquema de piezas de colores a la izquierda y el texto a la derecha.">
</p>
</details>

## Qué hace

| Acción | Para qué sirve |
|---|---|
| **Escribir** | Texto con formato, listas, tablas y colores. Se guarda solo, con copias de seguridad. |
| **Buscar** | Encuentra una palabra en todo el texto mientras la escribes. |
| **Enlazar** | Une dos conceptos o respuestas y salta de una a otra. |
| **Ordenar** | Arrastra una pieza en el esquema y el texto se mueve con ella. |
| **Despegar** | Modo entrevista: quita los botones de edición y deja solo lo que necesitas para leer. |

## Inspiración: el puente de una nave estelar

**¿Por qué Ready Room?** Es el despacho del capitán Picard, junto al puente: donde lee, piensa y se prepara antes de salir a actuar. Esta app es el mío.

Soy una trekkie, y estudiar motiva mucho más si parece que estás en el puente de la Enterprise.

El diseño se inspira en **LCARS** (*Library Computer Access/Retrieval System*), la interfaz de los ordenadores de la Flota Estelar que Michael Okuda creó para *Star Trek: La nueva generación*. Sus barras curvas, sus píldoras de colores y su fondo negro son los de la nave del capitán Picard, la Enterprise-D.

Para verlo en acción, [TheLCARS.com](https://www.thelcars.com/) abre con el comandante Chakotay usando un panel LCARS en *Star Trek: Voyager*.

No es solo decoración. LCARS imagina un ordenador al que preguntas algo y te lleva a la respuesta, y eso es justo lo que necesito cuando estudio y cuando me entrevistan:

| En la nave | En la app |
|---|---|
| La biblioteca del ordenador | Mis apuntes y mis guiones, divididos en piezas |
| Los paneles de colores | El esquema: cada pieza es un botón, a un clic |
| Prepararse antes de la misión | Estudiar, escribir y enlazar conceptos |
| Despegar | El modo entrevista: fuera los controles de edición, solo lo imprescindible |

También me gusta lo que hay detrás: una tripulación que explora por curiosidad, que aprende de lo que no conoce y que llega preparada. Así quiero ir yo a una entrevista.

<sub>Proyecto personal de una fan, sin ánimo de lucro ni relación con los titulares de Star Trek. Star Trek, LCARS y los nombres relacionados son marcas de sus propietarios.</sub>

## Cómo se hizo

```mermaid
flowchart LR
  A["Navegador<br>Vue + TipTap"] <--> B["Servidor local<br>FastAPI"]
  B <--> C[("Tus ficheros<br>Markdown")]
  B -.-> D["IA<br>por construir"]
  classDef lilac fill:#b9a2f1,stroke:#b9a2f1,color:#0b0a0f
  classDef orange fill:#ffa252,stroke:#ffa252,color:#0b0a0f
  classDef amber fill:#ffc04b,stroke:#ffc04b,color:#0b0a0f
  classDef pending fill:#17131d,stroke:#daa7d3,color:#f3ebf5,stroke-dasharray:5 5
  class A lilac
  class B orange
  class C amber
  class D pending
```

| Decisión | Por qué |
|---|---|
| [App local](docs/adr/ADR-001-app-local-web.md), sin nube ni cuentas | Los apuntes, el guion y el CV se quedan en mi disco, y alojarla cuesta 0 € |
| [Markdown en ficheros](docs/adr/ADR-002-formato-y-almacenamiento.md), sin base de datos | Puedo leer y copiar mis textos aunque la app no funcione |
| [Python y Vue](docs/adr/ADR-005-stack-y-calidad.md) | Python por sus herramientas para evaluar IA; Vue con TipTap por el editor |
| [Reglas de la IA en el código](docs/adr/ADR-004-p1-y-p4-por-mecanismo.md), no solo en las instrucciones (diseñado) | Pedirle a un modelo que no invente no es una garantía: el servidor comprobará cada cita |
| [Lógica separada del diseño](docs/ARCHITECTURE.md) | Puedo cambiar el aspecto sin tocar las reglas ni sus pruebas |

**Método:** primero el problema, después la especificación y al final el código, desarrollado con agentes de IA. Yo decido, pruebo la app y fusiono. Las mismas comprobaciones automáticas se ejecutan en cada commit y en cada PR.

## Arranque

```bash
npm run dev     # abre la app en http://127.0.0.1:5173
npm run check   # comprueba el código
```

La primera vez, sigue la [guía de instalación](docs/DESARROLLO.md).

## Licencia

Código disponible para uso no comercial, con la licencia [PolyForm Noncommercial 1.0.0](LICENSE). Puedes usarlo, copiarlo y modificarlo para estudiar, para proyectos personales o en entidades sin ánimo de lucro, conservando la licencia y el aviso de autoría. No puedes venderlo ni darle un uso comercial.

La licencia no cubre las marcas de Star Trek, que son de sus propietarios, ni las tipografías Oswald, Inter y JetBrains Mono, que tienen [su propia licencia](web/public/fonts) (OFL).
