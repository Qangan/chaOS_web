#!/usr/bin/env python3
"""Boot the real image in headless QEMU and wait for kernel milestones."""

import argparse
from pathlib import Path
import subprocess
import tempfile
import time


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--qemu", default="qemu-system-i386")
    parser.add_argument("image", type=Path)
    args = parser.parse_args()

    with tempfile.TemporaryDirectory() as temp_dir:
        debug_log = Path(temp_dir) / "debugcon.log"
        command = [
            args.qemu,
            "-cpu", "pentium2",
            "-m", "32M",
            "-drive", f"file={args.image.resolve()},if=floppy,format=raw",
            "-boot", "a",
            "-display", "none",
            "-monitor", "none",
            "-serial", "none",
            "-no-reboot",
            "-debugcon", f"file:{debug_log}",
            "-global", "isa-debugcon.iobase=0xe9",
        ]
        process = subprocess.Popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        try:
            deadline = time.monotonic() + 20
            output = ""
            while time.monotonic() < deadline:
                if debug_log.exists():
                    output = debug_log.read_text(errors="replace")
                if "BOOT_OK" in output and "SYSCALL_OK" in output:
                    print("QEMU boot and user-mode syscall OK")
                    return
                if process.poll() is not None:
                    break
                time.sleep(0.1)
            stderr = process.stderr.read().decode(errors="replace") if process.poll() is not None else ""
            raise SystemExit(f"QEMU did not reach boot milestones. Debug output: {output!r}. {stderr}")
        finally:
            process.terminate()
            try:
                process.wait(timeout=3)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()


if __name__ == "__main__":
    main()
