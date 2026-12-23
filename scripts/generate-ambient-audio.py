#!/usr/bin/env python3
"""Generate seamless-loop stereo meditation soundscapes + Tibetan singing bowl.

Uses FFmpeg's native C audio DSP filters to synthesize warm, non-harsh,
copyright-free ambient meditation tracks with equal-power crossfaded loops.

Outputs:
  static/bell.mp3
  static/music/singing-bowls.mp3
  static/music/evening-rain.mp3
  static/music/calm-ocean.mp3
  static/music/forest-stream.mp3
  static/music/zen-melody.mp3
  static/music/night-stillness.mp3
"""

from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
MUSIC = STATIC / "music"
MUSIC.mkdir(parents=True, exist_ok=True)


def run_ffmpeg(filter_complex: str, out_path: Path, bitrate: str = "128k") -> None:
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-filter_complex",
        filter_complex,
        "-map",
        "[out]",
        "-c:a",
        "libmp3lame",
        "-b:a",
        bitrate,
        "-ar",
        "44100",
        "-ac",
        "2",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)


def seamless_loop(label: str, total_dur: int, xfade: int) -> str:
    """Take a (total_dur + xfade)s track and crossfade head & tail for a click-free loop."""
    return (
        f"[{label}]asplit=2[a][b];"
        f"[a]atrim=start={xfade}:end={total_dur + xfade},asetpts=PTS-STARTPTS[main];"
        f"[b]atrim=start=0:end={xfade},asetpts=PTS-STARTPTS[head];"
        f"[main][head]acrossfade=d={xfade}:c1=tri:c2=tri,"
        f"alimiter=limit=0.88:level=false[out]"
    )


def generate_bell() -> None:
    # Authentic Tibetan singing bowl physics: fundamental 216Hz (432Hz tuning),
    # slight stereo binaural beat (216Hz L / 217.4Hz R), bronze partials 2.756x & 5.404x.
    expr_l = (
        "(0.55*sin(2*PI*216*t)*exp(-0.48*t)"
        " + 0.24*sin(2*PI*432*t)*exp(-0.75*t)"
        " + 0.16*sin(2*PI*595.3*t)*exp(-1.25*t)"
        " + 0.06*sin(2*PI*1167.3*t)*exp(-2.4*t))"
        " * min(1, t/0.025)"
    )
    expr_r = (
        "(0.55*sin(2*PI*217.4*t)*exp(-0.48*t)"
        " + 0.24*sin(2*PI*433.6*t)*exp(-0.75*t)"
        " + 0.16*sin(2*PI*596.8*t)*exp(-1.25*t)"
        " + 0.06*sin(2*PI*1169.0*t)*exp(-2.4*t))"
        " * min(1, t/0.025)"
    )
    fc = (
        f"aevalsrc='{expr_l}|{expr_r}':s=44100:d=7.5,"
        f"lowpass=f=2400,aecho=0.8:0.75:65|140:0.25|0.15,"
        f"afade=t=out:st=6.2:d=1.3,volume=0.85,alimiter=limit=0.9:level=false[out]"
    )
    run_ffmpeg(fc, STATIC / "bell.mp3", bitrate="160k")


def generate_singing_bowls() -> None:
    dur, xf = 90, 6
    raw_d = dur + xf
    # Periodic warm Tibetan bowls every 12s cycling harmonics (216, 270, 324, 162 Hz) over a whisper drone
    b1 = (
        "0.22*sin(2*PI*216*mod(t,12))*exp(-0.42*mod(t,12))*min(1,mod(t,12)/0.05)"
        " + 0.09*sin(2*PI*595*mod(t,12))*exp(-1.1*mod(t,12))*min(1,mod(t,12)/0.04)"
    )
    b2 = (
        "0.18*sin(2*PI*270*mod(t+6,12))*exp(-0.45*mod(t+6,12))*min(1,mod(t+6,12)/0.05)"
        " + 0.07*sin(2*PI*324*mod(t+6,12))*exp(-0.6*mod(t+6,12))*min(1,mod(t+6,12)/0.05)"
    )
    drone = "(0.10*sin(2*PI*108*t) + 0.07*sin(2*PI*162*t))*(0.85 + 0.15*sin(2*PI*0.06*t))"
    expr_l = f"{drone} + {b1} + 0.85*({b2})"
    expr_r = (
        "(0.10*sin(2*PI*108.4*t) + 0.07*sin(2*PI*162.5*t))*(0.85 + 0.15*cos(2*PI*0.06*t))"
        f" + 0.85*({b1}) + {b2}"
    )
    fc = (
        f"aevalsrc='{expr_l}|{expr_r}':s=44100:d={raw_d},"
        f"lowpass=f=2200,highpass=f=55,"
        f"aecho=0.85:0.8:90|190|340:0.28|0.18|0.10,volume=0.85[raw];"
        + seamless_loop("raw", dur, xf)
    )
    run_ffmpeg(fc, MUSIC / "singing-bowls.mp3")


def generate_evening_rain() -> None:
    dur, xf = 90, 6
    raw_d = dur + xf
    fc = (
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=101,"
        f"highpass=f=320,lowpass=f=2600,equalizer=f=1200:t=q:w=1.2:g=-3,"
        f"tremolo=f=0.12:d=0.14,volume=0.38[rain_l];"
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=202,"
        f"highpass=f=340,lowpass=f=2500,equalizer=f=1300:t=q:w=1.2:g=-3,"
        f"tremolo=f=0.10:d=0.14,volume=0.38[rain_r];"
        f"[rain_l][rain_r]amerge=inputs=2[rain_st];"
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=303,"
        f"lowpass=f=280,highpass=f=45,tremolo=f=0.11:d=0.18,volume=0.45[warm_l];"
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=404,"
        f"lowpass=f=280,highpass=f=45,tremolo=f=0.10:d=0.18,volume=0.45[warm_r];"
        f"[warm_l][warm_r]amerge=inputs=2[warm_st];"
        f"[rain_st][warm_st]amix=inputs=2:normalize=0,aecho=0.8:0.7:45:0.18,volume=0.75[raw];"
        + seamless_loop("raw", dur, xf)
    )
    run_ffmpeg(fc, MUSIC / "evening-rain.mp3")


def generate_calm_ocean() -> None:
    dur, xf = 90, 8
    raw_d = dur + xf
    # Slow 10.5s tide swell on filtered brown+pink surf with slight L/R phase offset
    fc = (
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=501,"
        f"lowpass=f=520,highpass=f=40,tremolo=f=0.11:d=0.68,volume=0.62[surf_l];"
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=502,"
        f"lowpass=f=500,highpass=f=40,tremolo=f=0.10:d=0.68,volume=0.62[surf_r];"
        f"[surf_l][surf_r]amerge=inputs=2[surf];"
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=503,"
        f"bandpass=f=950:w=700,tremolo=f=0.11:d=0.75,volume=0.14[foam_l];"
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=504,"
        f"bandpass=f=920:w=700,tremolo=f=0.10:d=0.75,volume=0.14[foam_r];"
        f"[foam_l][foam_r]amerge=inputs=2[foam];"
        f"[surf][foam]amix=inputs=2:normalize=0,lowpass=f=1800,aecho=0.8:0.75:80:0.20,volume=0.82[raw];"
        + seamless_loop("raw", dur, xf)
    )
    run_ffmpeg(fc, MUSIC / "calm-ocean.mp3")


def generate_forest_stream() -> None:
    dur, xf = 90, 6
    raw_d = dur + xf
    # Gentle mountain wind swells + warm soft babbling stream
    fc = (
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=601,"
        f"bandpass=f=420:w=360,tremolo=f=0.12:d=0.52,volume=0.40[wind_l];"
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=602,"
        f"bandpass=f=460:w=360,tremolo=f=0.10:d=0.52,volume=0.40[wind_r];"
        f"[wind_l][wind_r]amerge=inputs=2[wind];"
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=603,"
        f"bandpass=f=1350:w=900,tremolo=f=0.45:d=0.22,volume=0.18[stream_l];"
        f"anoisesrc=color=pink:s=44100:d={raw_d}:seed=604,"
        f"bandpass=f=1500:w=900,tremolo=f=0.38:d=0.22,volume=0.18[stream_r];"
        f"[stream_l][stream_r]amerge=inputs=2[stream];"
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=605,"
        f"lowpass=f=220,highpass=f=45,volume=0.25[bed];"
        f"[bed]pan=stereo|c0=c0|c1=c0[bed_st];"
        f"[wind][stream][bed_st]amix=inputs=3:normalize=0,lowpass=f=2500,aecho=0.85:0.75:60|130:0.22|0.12,volume=0.82[raw];"
        + seamless_loop("raw", dur, xf)
    )
    run_ffmpeg(fc, MUSIC / "forest-stream.mp3")


def generate_zen_melody() -> None:
    dur, xf = 90, 8
    raw_d = dur + xf
    # 432Hz warm pentatonic drone pad (C3=128.43, G3=192.43, D4=288.33, E4=323.63, A4=432.0)
    # Slow breathing swells + delicate soft bell chimes every 9s
    pad_l = (
        "0.22*sin(2*PI*128.43*t)*(0.75 + 0.25*sin(2*PI*0.05*t))"
        " + 0.16*sin(2*PI*192.43*t)*(0.70 + 0.30*sin(2*PI*0.04*t + 1.1))"
        " + 0.11*sin(2*PI*288.33*t)*(0.55 + 0.45*sin(2*PI*0.033*t + 2.3))"
        " + 0.08*sin(2*PI*323.63*t)*(0.50 + 0.50*sin(2*PI*0.028*t + 0.5))"
        " + 0.07*sin(2*PI*432.0*mod(t,9))*exp(-0.55*mod(t,9))*min(1,mod(t,9)/0.08)"
    )
    pad_r = (
        "0.22*sin(2*PI*128.80*t)*(0.75 + 0.25*cos(2*PI*0.05*t))"
        " + 0.16*sin(2*PI*192.95*t)*(0.70 + 0.30*cos(2*PI*0.04*t + 0.9))"
        " + 0.11*sin(2*PI*288.90*t)*(0.55 + 0.45*cos(2*PI*0.033*t + 2.0))"
        " + 0.08*sin(2*PI*324.20*t)*(0.50 + 0.50*cos(2*PI*0.028*t + 0.7))"
        " + 0.07*sin(2*PI*513.74*mod(t+4.5,9))*exp(-0.60*mod(t+4.5,9))*min(1,mod(t+4.5,9)/0.08)"
    )
    fc = (
        f"aevalsrc='{pad_l}|{pad_r}':s=44100:d={raw_d},"
        f"lowpass=f=1800,highpass=f=60,"
        f"aecho=0.88:0.82:110|240|410:0.32|0.22|0.12,volume=0.80[raw];"
        + seamless_loop("raw", dur, xf)
    )
    run_ffmpeg(fc, MUSIC / "zen-melody.mp3")


def generate_night_stillness() -> None:
    dur, xf = 90, 8
    raw_d = dur + xf
    # Deep velvety pre-sleep ambient drone (108Hz + 162Hz + 216Hz) + soft warm night air
    drone_l = (
        "0.24*sin(2*PI*108.0*t)*(0.78 + 0.22*sin(2*PI*0.04*t))"
        " + 0.14*sin(2*PI*162.0*t)*(0.72 + 0.28*sin(2*PI*0.03*t + 1.5))"
        " + 0.06*sin(2*PI*216.0*t)*(0.65 + 0.35*sin(2*PI*0.025*t + 3.0))"
    )
    drone_r = (
        "0.24*sin(2*PI*108.5*t)*(0.78 + 0.22*cos(2*PI*0.04*t))"
        " + 0.14*sin(2*PI*162.6*t)*(0.72 + 0.28*cos(2*PI*0.03*t + 1.3))"
        " + 0.06*sin(2*PI*216.8*t)*(0.65 + 0.35*cos(2*PI*0.025*t + 2.8))"
    )
    fc = (
        f"aevalsrc='{drone_l}|{drone_r}':s=44100:d={raw_d},lowpass=f=900[pad];"
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=701,lowpass=f=240,highpass=f=40,volume=0.22[air_l];"
        f"anoisesrc=color=brown:s=44100:d={raw_d}:seed=702,lowpass=f=240,highpass=f=40,volume=0.22[air_r];"
        f"[air_l][air_r]amerge=inputs=2[air];"
        f"[pad][air]amix=inputs=2:normalize=0,aecho=0.85:0.8:120|260:0.25|0.15,volume=0.85[raw];"
        + seamless_loop("raw", dur, xf)
    )
    run_ffmpeg(fc, MUSIC / "night-stillness.mp3")


def main() -> None:
    jobs = [
        ("bell.mp3", generate_bell),
        ("singing-bowls.mp3", generate_singing_bowls),
        ("evening-rain.mp3", generate_evening_rain),
        ("calm-ocean.mp3", generate_calm_ocean),
        ("forest-stream.mp3", generate_forest_stream),
        ("zen-melody.mp3", generate_zen_melody),
        ("night-stillness.mp3", generate_night_stillness),
    ]
    for name, fn in jobs:
        fn()
        path = STATIC / name if name == "bell.mp3" else MUSIC / name
        print(f"OK {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
