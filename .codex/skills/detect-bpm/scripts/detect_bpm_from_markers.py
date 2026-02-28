#!/usr/bin/env python3
import argparse
import statistics
import subprocess
import sys
from typing import List, Tuple


def run_ffprobe(video_path: str, crop_expr: str, start_sec: float, duration_sec: float | None) -> str:
    lavfi = f"movie={video_path}"
    if start_sec > 0:
        lavfi += f":seek_point={start_sec}"
    lavfi += f",crop={crop_expr},signalstats"

    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-f",
        "lavfi",
        lavfi,
        "-show_entries",
        "frame=pts_time:frame_tags=lavfi.signalstats.YAVG",
        "-of",
        "csv=p=0",
    ]
    if duration_sec is not None:
        cmd.extend(["-read_intervals", f"%+{duration_sec}"])

    return subprocess.check_output(cmd, text=True)


def parse_pts_yavg(csv_text: str) -> Tuple[List[float], List[float]]:
    times: List[float] = []
    yavg: List[float] = []

    for line in csv_text.splitlines():
        line = line.strip()
        if not line:
            continue
        parts = line.split(",")
        if len(parts) != 2:
            continue
        try:
            t = float(parts[0])
            y = float(parts[1])
        except ValueError:
            continue
        times.append(t)
        yavg.append(y)

    return times, yavg


def moving_average(values: List[float], window: int) -> List[float]:
    half = window // 2
    out: List[float] = []
    n = len(values)

    for i in range(n):
        a = max(0, i - half)
        b = min(n, i + half + 1)
        out.append(sum(values[a:b]) / (b - a))

    return out


def estimate_by_autocorrelation(
    residual: List[float],
    frame_dt: float,
    bpm_scale: float,
    bpm_min: float,
    bpm_max: float,
) -> Tuple[float, float, int, float]:
    interval_min = bpm_scale / bpm_max
    interval_max = bpm_scale / bpm_min

    lag_min = max(1, int(round(interval_min / frame_dt)))
    lag_max = max(lag_min + 1, int(round(interval_max / frame_dt)))

    best_lag = lag_min
    best_score = float("-inf")

    n = len(residual)
    for lag in range(lag_min, min(lag_max + 1, n - 2)):
        s = 0.0
        for i in range(n - lag):
            s += residual[i] * residual[i + lag]
        if s > best_score:
            best_score = s
            best_lag = lag

    interval_sec = best_lag * frame_dt
    bpm = bpm_scale / interval_sec
    return bpm, interval_sec, best_lag, best_score


def main() -> int:
    p = argparse.ArgumentParser(description="Estimate BPM from repeated visual markers in video")
    p.add_argument("video", help="Path to video file")
    p.add_argument("--crop", default="iw:20:0:0", help="ffmpeg crop expression (default: iw:20:0:0)")
    p.add_argument("--bars-per-marker", type=float, default=4.0, help="Bars between markers (default: 4)")
    p.add_argument("--beats-per-bar", type=float, default=4.0, help="Beats per bar (default: 4)")
    p.add_argument("--expected-bpm-min", type=float, default=80.0, help="Minimum plausible BPM for filtering")
    p.add_argument("--expected-bpm-max", type=float, default=220.0, help="Maximum plausible BPM for filtering")
    p.add_argument("--start-sec", type=float, default=0.0, help="Analysis start time in seconds")
    p.add_argument("--duration-sec", type=float, default=None, help="Analysis duration in seconds")
    p.add_argument("--smooth-window", type=int, default=121, help="Moving-average window in frames")
    args = p.parse_args()

    if args.expected_bpm_min <= 0 or args.expected_bpm_max <= args.expected_bpm_min:
        print("expected BPM range is invalid", file=sys.stderr)
        return 2
    if args.smooth_window < 3:
        print("smooth-window must be >= 3", file=sys.stderr)
        return 2

    try:
        csv_text = run_ffprobe(args.video, args.crop, args.start_sec, args.duration_sec)
    except subprocess.CalledProcessError as exc:
        print(f"ffprobe failed: {exc}", file=sys.stderr)
        return 2

    times, yavg = parse_pts_yavg(csv_text)
    if len(times) < 20:
        print("Not enough frames to analyze", file=sys.stderr)
        return 2

    dt_series = [times[i] - times[i - 1] for i in range(1, len(times))]
    frame_dt = statistics.median(dt_series)
    if frame_dt <= 0:
        print("Could not infer frame interval", file=sys.stderr)
        return 2

    baseline = moving_average(yavg, args.smooth_window)
    residual = [yavg[i] - baseline[i] for i in range(len(yavg))]

    bpm_scale = 60.0 * args.bars_per_marker * args.beats_per_bar
    bpm, marker_interval, lag, score = estimate_by_autocorrelation(
        residual,
        frame_dt,
        bpm_scale,
        args.expected_bpm_min,
        args.expected_bpm_max,
    )

    print(f"video={args.video}")
    print(f"crop={args.crop}")
    print(f"bars_per_marker={args.bars_per_marker}")
    print(f"beats_per_bar={args.beats_per_bar}")
    print(f"expected_bpm_range={args.expected_bpm_min:.1f}-{args.expected_bpm_max:.1f}")
    print(f"frame_dt_sec={frame_dt:.6f}")
    print(f"selected_lag_frames={lag}")
    print(f"autocorr_score={score:.6f}")
    print(f"marker_interval_sec={marker_interval:.6f}")
    print(f"estimated_bpm={bpm:.3f}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
