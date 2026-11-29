#!/usr/bin/env python3
"""Check that the linked image fits the boot sector's fixed read limit."""

from pathlib import Path
import sys


def main() -> None:
    payload = Path(sys.argv[1]).read_bytes()
    if len(payload) < 512 or payload[510:512] != b"\x55\xaa":
        raise SystemExit("missing x86 boot signature at offset 510")
    if len(payload) > 100000:
        raise SystemExit(f"kernel image is {len(payload)} bytes; boot loader reads at most 100000")
    print(f"boot payload: {len(payload)} bytes")


if __name__ == "__main__":
    main()
