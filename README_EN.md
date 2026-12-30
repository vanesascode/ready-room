English | [Español](README.md)

<p align="center">
  <img src="docs/assets/banner_en.svg" width="100%" alt="Ready Room, with a window onto a ringed planet: study, take notes and arrive with the answer at hand. Built with Python 3.13, FastAPI, Vue 3, TipTap and TypeScript.">
</p>

A personal app for **studying** and for **preparing interviews**, in equal parts. I take notes while I learn and, building on them, I write, practise and look up my interview script. It runs entirely on your own computer.

> **Status:** in progress. You can already write, search, link and look things up, in both notes and scripts. The AI review and the mock questions are designed but not built yet. The app's interface and its documentation are in Spanish.

## What I use it for

| 50% studying | 50% preparing interviews |
|---|---|
| I take notes on what I learn, organise them into pieces and link the concepts together | I write my answers, practise them and keep them at hand during the interview |

They go together because preparing an interview starts with studying.

## Before and after

**Before:** my script lived in a Google Doc, comfortable to write in but slow to search, or in a hand-made web page, quick to look things up in but awkward to edit. In the middle of an interview it took me 2 to 4 seconds to reach each answer, so I ended up relying on memory.

**Now:** I study, write and look things up in the same place. Each topic or answer is a piece with its own coloured button, and I get to it with one click, with the search box or by jumping from another piece.

<sub>The 2-4 seconds are my own estimate. The goal is to get down to 1 second, and it has yet to be measured.</sub>

<p align="center">
  <img src="docs/assets/demo.gif" width="720" alt="Demo with made-up data. A note about SQL indexes is written and the word caché (cache) is linked to its explanation; from the link, the app jumps to that piece. Then the piece Un reto técnico (A technical challenge) is dragged to the top of the outline and the text changes order. A click on another piece leads to it. Next the app launches into interview mode, the word reto (challenge) is searched, the app goes to that answer and a link leads to the explanation of the cache. Finally it goes back to editing and the colour palette is changed by clicking the bars of the frame: first Voyager, then Lower Decks PADD.">
</p>

<details>
<summary>See a still screenshot</summary>
<p align="center">
  <img src="docs/assets/demo-final.png" width="720" alt="The app in edit mode: the outline of coloured pieces on the left and the text on the right.">
</p>
</details>

## What it does

| Action | What it is for |
|---|---|
| **Write** | Text with formatting, lists, tables and colours. It saves itself, with backups. |
| **Search** | Finds a word across the whole text as you type it. |
| **Link** | Connects two concepts or answers and jumps from one to the other. |
| **Reorder** | Drag a piece in the outline and its text moves with it. |
| **Launch** | Interview mode: removes the editing buttons and leaves only what you need to read. |

## Inspiration: the bridge of a starship

**Why Ready Room?** It is Captain Picard's office, next to the bridge: where he reads, thinks and prepares before going out to act. This app is mine.

I'm a Trekkie, and studying is far more motivating when it feels like being on the bridge of the Enterprise.

The design is inspired by **LCARS** (*Library Computer Access/Retrieval System*), the interface of Starfleet's computers that Michael Okuda created for *Star Trek: The Next Generation*. Its curved bars, coloured pills and black background are those of Captain Picard's ship, the Enterprise-D.

To see it in action, [TheLCARS.com](https://www.thelcars.com/) opens with Commander Chakotay using an LCARS panel in *Star Trek: Voyager*.

It is not just decoration. LCARS imagines a computer that you ask something and it takes you to the answer, and that is exactly what I need when I study and when I am interviewed:

| On the ship | In the app |
|---|---|
| The computer's library | My notes and my scripts, divided into pieces |
| The coloured panels | The outline: each piece is a button, one click away |
| Preparing before the mission | Studying, writing and linking concepts |
| Launching | Interview mode: no editing controls, just the essentials |

I also like what lies behind it: a crew that explores out of curiosity, learns from what it doesn't know and arrives prepared. That is how I want to walk into an interview.

<sub>A fan's personal, non-profit project, not affiliated with the owners of Star Trek. Star Trek, LCARS and related names are trademarks of their owners.</sub>

## How it was built

```mermaid
flowchart LR
  A["Browser<br>Vue + TipTap"] <--> B["Local server<br>FastAPI"]
  B <--> C[("Your files<br>Markdown")]
  B -.-> D["AI<br>not built yet"]
  classDef lilac fill:#b9a2f1,stroke:#b9a2f1,color:#0b0a0f
  classDef orange fill:#ffa252,stroke:#ffa252,color:#0b0a0f
  classDef amber fill:#ffc04b,stroke:#ffc04b,color:#0b0a0f
  classDef pending fill:#17131d,stroke:#daa7d3,color:#f3ebf5,stroke-dasharray:5 5
  class A lilac
  class B orange
  class C amber
  class D pending
```

| Decision | Why |
|---|---|
| [Local app](docs/adr/ADR-001-app-local-web.md), no cloud and no accounts | My notes, script and CV stay on my disk, and hosting it costs €0 |
| [Markdown in files](docs/adr/ADR-002-formato-y-almacenamiento.md), no database | I can read and copy my texts even if the app doesn't work |
| [Python and Vue](docs/adr/ADR-005-stack-y-calidad.md) | Python for its AI evaluation tools; Vue with TipTap for the editor |
| [AI rules in the code](docs/adr/ADR-004-p1-y-p4-por-mecanismo.md), not only in the prompt (designed) | Asking a model not to make things up is no guarantee: the server will check every quote |
| [Logic separate from design](docs/ARCHITECTURE.md) | I can change the look without touching the rules or their tests |

**Method:** first the problem, then the specification and finally the code, developed with AI agents. I decide, try the app and merge. The same automatic checks run on every commit and every PR.

## Getting started

```bash
npm run dev     # opens the app at http://127.0.0.1:5173
npm run check   # checks the code
```

The first time, follow the [installation guide](docs/DESARROLLO.md) (in Spanish).

## Licence

Source available for non-commercial use, under the [PolyForm Noncommercial 1.0.0](LICENSE) licence. You may use, copy and modify it for studying, for personal projects or in non-profit organisations, keeping the licence and the authorship notice. You may not sell it or put it to commercial use.

The licence does not cover the Star Trek trademarks, which belong to their owners, or the Oswald, Inter and JetBrains Mono typefaces, which have [their own licence](web/public/fonts) (OFL).
