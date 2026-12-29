from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from server.interview_id import INTERVIEW_ID_PATTERN

InterviewId = Annotated[str, Field(pattern=f"^{INTERVIEW_ID_PATTERN}$")]
PieceId = Annotated[str, Field(pattern=r"^[0-9]+$")]
SimulationId = Annotated[str, Field(pattern=r"^[A-Za-z0-9_-]+$")]


class _ClientEvent(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", frozen=True)

    interview: InterviewId


class SectionOpened(_ClientEvent):
    event: Literal["section_opened"]
    piece: PieceId


class QuestionShown(_ClientEvent):
    event: Literal["question_shown"]
    simulation: SimulationId
    question: Annotated[int, Field(ge=1)]


class FoundMarked(_ClientEvent):
    event: Literal["found_marked"]
    simulation: SimulationId
    question: Annotated[int, Field(ge=1)]
    elapsed_ms: Annotated[int, Field(ge=0)]


class SaveFailed(_ClientEvent):
    event: Literal["save_failed"]
    text: Literal["guion", "contexto", "cv", "oferta"]
    reason: Literal["error", "conflict"]


class Note(_ClientEvent):
    event: Literal["note"]
    text: Annotated[str, Field(min_length=1, max_length=1000)]


ClientEvent = Annotated[
    SectionOpened | QuestionShown | FoundMarked | SaveFailed | Note,
    Field(discriminator="event"),
]
