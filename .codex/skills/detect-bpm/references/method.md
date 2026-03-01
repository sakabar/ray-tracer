# Marker-Based BPM Method

## Formula

Given:
- `marker_interval_sec`: seconds between consecutive visual markers
- `bars_per_marker`: how many bars elapse between markers
- `beats_per_bar`: usually 4 for 4/4

Then:

`BPM = 60 * bars_per_marker * beats_per_bar / marker_interval_sec`

Example:
- marker every 4 bars
- measured interval 6.0 sec
- `BPM = 60 * 4 * 4 / 6.0 = 160`

## Detection Notes

- Extract frame-wise brightness statistic (`YAVG`) over a narrow crop region where the marker passes.
- Remove slow drift with moving average baseline.
- Compute autocorrelation of the residual signal.
- Search lag range implied by expected BPM, then choose the lag with max autocorrelation.
- Convert selected lag to `marker_interval_sec`, then compute BPM with the formula above.

## Quality Checks

- Re-run with nearby crop regions and compare estimates.
- If two plausible BPMs differ by x2, re-check marker periodicity assumption.
- Prefer reporting BPM with a small uncertainty (for example `160 +- 1`).
