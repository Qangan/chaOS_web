#!/usr/bin/env python3
"""Validate the floppy image shipped to QEMU and the web app."""

from pathlib import Path
import sys


def main() -> None:
    image = Path(sys.argv[1]).read_bytes()
    if len(image) != 1440 * 1024:
        raise SystemExit(f"expected a 1.44 MiB floppy image, got {len(image)} bytes")
    if image[510:512] != b"\x55\xaa":
        raise SystemExit("missing x86 boot signature at offset 510")
    if not any(image[512:4096]):
        raise SystemExit("floppy image does not contain a kernel payload")
    print("floppy image structure OK")


if __name__ == "__main__":
    main()
