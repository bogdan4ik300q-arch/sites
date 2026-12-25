#!/usr/bin/env python3
"""Validate text files and subtitle timing before publishing."""

from __future__ import annotations

import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TEXT_SUFFIXES = {
    ".css",
    ".csv",
    ".html",
    ".js",
    ".json",
    ".md",
    ".srt",
    ".txt",
    ".vtt",
    ".yaml",
    ".yml",
}
SKIP_DIRS = {".git", "video", "node_modules", ".venv"}
VARIATION_SELECTORS = {chr(codepoint) for codepoint in range(0xFE00, 0xFE10)}
EXTRA_SUSPICIOUS = {
    "\u00ad",  # soft hyphen
    "\u200b",  # zero width space
    "\u200c",  # zero width non-joiner
    "\u200d",  # zero width joiner
    "\u200e",  # left-to-right mark
    "\u200f",  # right-to-left mark
    "\u202a",  # left-to-right embedding
    "\u202b",  # right-to-left embedding
    "\u202c",  # pop directional formatting
    "\u202d",  # left-to-right override
    "\u202e",  # right-to-left override
    "\u2060",  # word joiner
    "\ufeff",  # zero width no-break space
}


def is_suspicious(character: str) -> bool:
    if character in VARIATION_SELECTORS or character in EXTRA_SUSPICIOUS:
        return True
    return unicodedata.category(character) == "Cf"


def scan_text_files() -> list[str]:
    errors: list[str] = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            errors.append(f"{path.relative_to(ROOT)}: not valid UTF-8")
            continue

        for line_number, line in enumerate(text.splitlines(), start=1):
            for column, character in enumerate(line, start=1):
                if is_suspicious(character):
                    errors.append(
                        f"{path.relative_to(ROOT)}:{line_number}:{column}: "
                        f"suspicious U+{ord(character):04X} "
                        f"({unicodedata.name(character, 'UNKNOWN')})"
                    )
    return errors


def validate_srt() -> list[str]:
    errors: list[str] = []
    path = ROOT / "script.srt"
    if not path.exists():
        return ["script.srt: missing"]

    text = path.read_text(encoding="utf-8")
    cues = re.findall(
        r"(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})",
        text,
    )
    if not cues:
        return ["script.srt: no cues found"]

    if cues[0][0] != "00:00:00,000":
        errors.append(f"script.srt: first cue starts at {cues[0][0]}, expected 00:00:00,000")
    if cues[-1][1] != "00:07:00,000":
        errors.append(f"script.srt: last cue ends at {cues[-1][1]}, expected 00:07:00,000")

    previous_end = -1.0
    for start, end in cues:
        start_seconds = srt_time_to_seconds(start)
        end_seconds = srt_time_to_seconds(end)
        if start_seconds < previous_end:
            errors.append(f"script.srt: overlapping cue at {start}")
        if end_seconds <= start_seconds:
            errors.append(f"script.srt: non-positive cue duration at {start}")
        previous_end = end_seconds

    return errors


def srt_time_to_seconds(value: str) -> float:
    hours, minutes, seconds_ms = value.split(":")
    seconds, milliseconds = seconds_ms.split(",")
    return (
        int(hours) * 3600
        + int(minutes) * 60
        + int(seconds)
        + int(milliseconds) / 1000
    )


def main() -> int:
    errors = scan_text_files()
    errors.extend(validate_srt())

    if errors:
        print("VALIDATION FAILED")
        for error in errors:
            print(f"- {error}")
        return 1

    print("OK: no suspicious Unicode; script.srt spans 00:00:00,000 -> 00:07:00,000")
    return 0


if __name__ == "__main__":
    sys.exit(main())
