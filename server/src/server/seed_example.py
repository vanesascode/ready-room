import sys
from pathlib import Path

from server.config import ConfigError, load_data_dir
from server.interviews.script_store import SCRIPT_FILE

EXAMPLE_ID = "ejemplo"
EXAMPLE_SCRIPT = Path(__file__).parent / "example" / "example-script.md"


def seed_example(data_dir: Path) -> Path:
    folder = data_dir / EXAMPLE_ID
    folder.mkdir(exist_ok=True)
    target = folder / SCRIPT_FILE
    with target.open("xb") as script:
        script.write(EXAMPLE_SCRIPT.read_bytes())
    return target


def main() -> None:
    try:
        target = seed_example(load_data_dir())
    except ConfigError as error:
        print(f"Cannot seed: {error}", file=sys.stderr)
        raise SystemExit(1) from error
    except FileExistsError as error:
        print(
            f"Nothing was written: {error.filename} already exists and is left untouched.",
            file=sys.stderr,
        )
        raise SystemExit(1) from error
    print(f"Created {target}")
