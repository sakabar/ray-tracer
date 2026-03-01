---
name: detect-bpm
description: Estimate BPM from repeated visual timing markers in video files, then convert marker interval to BPM using bar-count assumptions. Use when a user asks to infer tempo from a movie where guide lines, flashes, or UI cues appear at regular musical boundaries (for example every 4 bars).
---

# Detect BPM

## Overview

Use this skill to estimate song BPM from periodic visual markers in a video. Prefer the bundled script for repeatable measurement instead of manual counting.

## Workflow

1. Confirm the marker rule from the user.
- Example: a white horizontal line appears every 4 bars.

2. Run the marker-based detector script.

```bash
python3 scripts/detect_bpm_from_markers.py /path/to/video.mov --bars-per-marker 4 --crop "iw:20:0:0"
```

3. Report BPM with assumptions.
- State `bars_per_marker`, `beats_per_bar`, and crop region used.
- If results are unstable, test 2-3 crop regions and report the consistent value.

## Commands

- Basic detection:

```bash
python3 scripts/detect_bpm_from_markers.py /path/to/video.mov
```

- If marker is not at the very top, move crop window downward:

```bash
python3 scripts/detect_bpm_from_markers.py /path/to/video.mov --crop "iw:12:0:80"
```

- If marker appears every 2 bars:

```bash
python3 scripts/detect_bpm_from_markers.py /path/to/video.mov --bars-per-marker 2
```

## Troubleshooting

- If BPM is unstable, adjust `--crop` and compare 2-3 nearby regions.
- If BPM looks half or double, verify marker frequency assumption (`--bars-per-marker`).
- If BPM is outside expected genre range, tune `--expected-bpm-min` and `--expected-bpm-max`.
- If sections have tempo changes, add `--start-sec` and `--duration-sec` to analyze one segment.

## References

- Calculation details: `references/method.md`
