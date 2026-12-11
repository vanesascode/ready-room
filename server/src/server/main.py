import sys

import uvicorn

from server.app import create_app
from server.config import HOST, PORT, ConfigError


def main() -> None:
    try:
        app = create_app()
    except ConfigError as error:
        print(f"Cannot start: {error}", file=sys.stderr)
        raise SystemExit(1) from error
    uvicorn.run(app, host=HOST, port=PORT)
