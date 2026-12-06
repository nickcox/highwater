"""Local, opt-in tokenizer benchmark tooling (schema version 1)."""

SCHEMA_VERSION = 1


class BenchError(Exception):
    """An operator-facing error that must not contain corpus text."""
