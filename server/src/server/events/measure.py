import sys
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import datetime
from io import TextIOWrapper
from math import ceil

from pydantic import ValidationError

from server.config import ConfigError, load_data_dir
from server.events.client_events import FoundMarked, QuestionShown
from server.events.event_log import Event, EventLogUnreadable, read_events

QUESTIONS = 10
SLOW_MS = 2000


@dataclass
class Simulation:
    started: datetime
    shown: set[int] = field(default_factory=set[int])
    times_ms: dict[int, int] = field(default_factory=dict[int, int])


def collect_simulations(events: Sequence[Event]) -> list[Simulation]:
    simulations: dict[tuple[str, str], Simulation] = {}
    for event in events:
        content = {"event": event.event, **(event.model_extra or {})}
        if event.event == "question_shown":
            shown = QuestionShown.model_validate(content)
            key = (shown.interview, shown.simulation)
            simulation = simulations.setdefault(key, Simulation(event.at))
            simulation.shown.add(shown.question)
        elif event.event == "found_marked":
            found = FoundMarked.model_validate(content)
            simulation = simulations.get((found.interview, found.simulation))
            if simulation is not None and found.question in simulation.shown:
                simulation.times_ms.setdefault(found.question, found.elapsed_ms)
    return list(simulations.values())


def _seconds(milliseconds: float) -> str:
    return f"{ceil(milliseconds / 10) / 100:.2f} s".replace(".", ",")


def describe(simulation: Simulation) -> str:
    times = list(simulation.times_ms.values())
    count = f"{len(times)} preguntas"
    if len(times) < QUESTIONS:
        count = f"a medias: {len(times)} de {QUESTIONS} preguntas"
    title = f"Simulacro del {simulation.started.astimezone():%Y-%m-%d} · {count}"
    if not times:
        return title
    slow = sum(time > SLOW_MS for time in times)
    average = _seconds(sum(times) / len(times))
    return (
        f"{title}\n"
        f"Media: {average} · Máximo: {_seconds(max(times))} · Más de 2 s: {slow}"
    )


def main() -> None:
    if isinstance(sys.stdout, TextIOWrapper):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        simulations = collect_simulations(read_events(load_data_dir()))
    except (ConfigError, EventLogUnreadable) as error:
        print(f"Cannot measure: {error}", file=sys.stderr)
        raise SystemExit(1) from error
    except ValidationError as error:
        print("Cannot measure: a question in the log is not valid", file=sys.stderr)
        raise SystemExit(1) from error
    if not simulations:
        print("Aún no hay simulacros que medir.")
        return
    print("\n\n".join(describe(simulation) for simulation in simulations))


if __name__ == "__main__":
    main()
