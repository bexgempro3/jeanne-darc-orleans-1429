#!/usr/bin/env python3
"""
Event-synced 3-stem stereo audio mix for Jeanne d'Arc & Les Tourelles (120.0s, 48 kHz).
Combines real CC0 Freesound recordings (fetched via sfx.mjs) with physical-modeling
synthesis from dsp.py.
"""

import json
import os
import sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))

from dsp import (
    SR,
    add,
    bp,
    brown,
    bus,
    compress,
    duck,
    env_ar,
    env_exp,
    fade,
    hp,
    limit,
    load_wav,
    lp,
    make_rng,
    modal,
    noise,
    norm,
    pink,
    plucked,
    room,
    samples,
    saturate,
    save_wav,
    stereo_wide,
    sweep,
    swept_bp,
    time_axis,
)


def try_load(rel_path, pitch=1.0, mono=False):
    p = os.path.join(ROOT, rel_path)
    if os.path.exists(p):
        try:
            sig = load_wav(p, target_sr=SR, mono=mono, pitch=pitch)
            return hp(sig, 65.0)
        except Exception as exc:
            print(f"[warn] failed loading {rel_path}: {exc}")
    return None


def tile_loop(sig, total_dur, xfade=0.35):
    """Seamlessly tile a stereo/mono clip across total_dur seconds with crossfades."""
    n_total = samples(total_dur)
    out = np.zeros((n_total, 2), dtype=np.float64)
    st = sig if sig.ndim == 2 else stereo_wide(sig, 12.0)
    xf = min(samples(xfade), len(st) // 3)
    step = max(1, len(st) - xf)
    pos = 0
    while pos < n_total:
        chunk = st.copy()
        if pos > 0 and xf > 1:
            w = np.linspace(0.0, 1.0, xf)[:, None]
            chunk[:xf] *= w
        end = min(n_total, pos + len(chunk))
        take = end - pos
        if pos > 0 and xf > 1:
            out[pos : min(n_total, pos + xf)] *= np.linspace(1.0, 0.0, min(xf, take))[:, None]
        out[pos:end] += chunk[:take]
        pos += step
    return out


def build_event_sound(e, rng, clips):
    kind = e["type"]
    p_var = float(rng.uniform(0.92, 1.08))

    if kind.startswith("cut_"):
        # Soft breathy camera air transition
        dur = 0.42
        air = swept_bp(pink(dur, rng), (480.0, 170.0), bw_ratio=0.4)
        return fade(air * env_ar(dur, 0.08, 0.28), 0.03, 0.08) * 0.24

    if kind in ("banner_snap", "banner_unfurl", "banner_wind"):
        dur = 1.6 if kind != "banner_snap" else 0.9
        air = swept_bp(pink(dur, rng), (260.0, 760.0), bw_ratio=0.45) * env_ar(dur, 0.12, 0.65)
        snap = bp(noise(0.18, rng), 300, 1800) * env_exp(0.18, 0.035)
        out = air * 0.55
        out[: len(snap)] += snap * 0.45
        if clips["wind"] is not None:
            w = fade(clips["wind"][: samples(dur)], 0.1, 0.35)
            w_mono = np.mean(w, axis=1) if w.ndim == 2 else w
            out[: len(w_mono)] += w_mono * 0.45
        return norm(out) * 0.72

    if kind == "bow_twang":
        tw = plucked(0.38, freq=185.0 * p_var, decay=0.988, brightness=0.55, rng=rng)
        rel = hp(noise(0.06, rng), 1800) * env_exp(0.06, 0.012)
        tw[: len(rel)] += rel * 0.5
        return norm(tw) * 0.85

    if kind == "arrow_whoosh":
        dur = 0.36
        sig = swept_bp(pink(dur, rng), (2800.0 * p_var, 520.0), bw_ratio=0.35)
        return norm(sig * env_ar(dur, 0.04, 0.18)) * 0.85

    if kind in ("wood_hit", "plank_drop", "ladder_slam"):
        exc = hp(noise(0.04, rng), 600) * env_exp(0.04, 0.005)
        res = modal(exc, [(145 * p_var, 0.12, 1.0), (340 * p_var, 0.07, 0.7), (780, 0.03, 0.4)], tail_sec=0.55)
        thump = lp(brown(0.25, rng), 190) * env_exp(0.25, 0.05)
        res[: len(thump)] += thump * 0.85
        res = norm(res) * 0.65
        if clips["wood"] is not None:
            cw = fade(clips["wood"], 0.004, 0.06)
            n = min(len(res), len(cw))
            cw_m = np.mean(cw[:n], axis=1) if cw.ndim == 2 else cw[:n]
            res[:n] += norm(cw_m) * 0.65
        return norm(res) * 0.9

    if kind == "bombard_boom":
        dur = 2.4
        t = time_axis(dur)
        sub = sweep(115.0 * np.exp(-t * 2.8) + 28.0) * env_exp(dur, 0.48)
        crack = bp(noise(0.35, rng), 450, 2600) * env_exp(0.35, 0.06)
        roar = lp(brown(dur, rng), 320) * env_exp(dur, 0.72)
        sig = sub * 0.75 + roar * 0.65
        sig[: len(crack)] += crack * 0.55
        if clips["boom"] is not None:
            cb = fade(clips["boom"][: samples(dur)], 0.005, 0.4)
            cb_m = np.mean(cb, axis=1) if cb.ndim == 2 else cb
            sig[: len(cb_m)] += norm(cb_m) * 0.75
        return fade(norm(saturate(sig, 1.5)), 0.004, 0.35) * 0.95

    if kind == "march_step":
        dur = 2.6
        out = np.zeros(samples(dur), dtype=np.float64)
        for k in range(8):
            st = k * 0.31 + float(rng.uniform(-0.02, 0.02))
            step_exc = lp(pink(0.08, rng), 900) * env_exp(0.08, 0.018)
            clink = modal(hp(noise(0.02, rng), 1800) * env_exp(0.02, 0.003), [(1400, 0.05, 0.3), (2600, 0.03, 0.2)], tail_sec=0.15)
            idx = int(st * SR)
            if idx + len(clink) < len(out):
                out[idx : idx + len(step_exc)] += step_exc * 0.65
                out[idx : idx + len(clink)] += clink * 0.25
        return fade(norm(out), 0.02, 0.25) * 0.7

    if kind == "volley_arrows":
        dur = 1.6
        out = np.zeros(samples(dur), dtype=np.float64)
        for k in range(6):
            off = int((k * 0.22 + rng.uniform(0.0, 0.08)) * SR)
            w = swept_bp(pink(0.26, rng), (3100 * rng.uniform(0.9, 1.15), 620), bw_ratio=0.35) * env_ar(0.26, 0.03, 0.14)
            thud = modal(hp(noise(0.03, rng), 700) * env_exp(0.03, 0.004), [(210, 0.06, 0.8), (580, 0.03, 0.4)], tail_sec=0.22)
            if off + len(w) < len(out):
                out[off : off + len(w)] += norm(w) * 0.5
            t_off = off + int(0.18 * SR)
            if t_off + len(thud) < len(out):
                out[t_off : t_off + len(thud)] += norm(thud) * 0.55
        return fade(norm(out), 0.02, 0.2) * 0.85

    if kind == "armor_pierce":
        wh = swept_bp(pink(0.18, rng), (3400, 900), bw_ratio=0.3) * env_ar(0.18, 0.01, 0.08)
        exc = hp(noise(0.025, rng), 1500) * env_exp(0.025, 0.002)
        plate = modal(exc, [(940, 0.16, 1.0), (1860, 0.09, 0.75), (3150, 0.05, 0.5)], tail_sec=0.65)
        body = lp(brown(0.22, rng), 240) * env_exp(0.22, 0.045)
        out = np.zeros(samples(0.85), dtype=np.float64)
        out[: len(wh)] += norm(wh) * 0.55
        hit_at = int(0.11 * SR)
        out[hit_at : hit_at + len(plate)] += norm(plate) * 0.85
        out[hit_at : hit_at + len(body)] += norm(body) * 0.75
        return fade(norm(out), 0.005, 0.12) * 0.95

    if kind == "silence_drop":
        t = time_axis(0.5)
        drop = sweep(96.0 * np.exp(-t * 2.5) + 32.0) * env_exp(0.5, 0.14)
        return fade(norm(drop), 0.02, 0.15) * 0.45

    if kind == "heartbeat_low":
        dur = 1.1
        out = np.zeros(samples(dur), dtype=np.float64)
        for offset, g in [(0.0, 0.85), (0.36, 0.65)]:
            t = time_axis(0.28)
            th = sweep(68.0 * np.exp(-t * 5.0) + 34.0) * env_exp(0.28, 0.065)
            i0 = int(offset * SR)
            out[i0 : i0 + len(th)] += th * g
        return norm(out) * 0.62

    if kind == "charge_surge":
        dur = 2.6
        t = time_axis(dur)
        horn = (sweep(146.83, dur) + 0.65 * sweep(220.0, dur) + 0.35 * sweep(293.66, dur))
        horn = lp(saturate(horn * 0.45, 1.6), 920.0) * env_ar(dur, 0.45, 0.95)
        crowd = bp(pink(dur, rng), 220, 1200) * env_ar(dur, 0.35, 0.8)
        return fade(norm(horn * 0.72 + crowd * 0.45), 0.08, 0.35) * 0.82

    if kind == "shield_clash":
        dur = 1.4
        out = np.zeros(samples(dur), dtype=np.float64)
        for k in range(5):
            idx = int((k * 0.24 + rng.uniform(0, 0.06)) * SR)
            exc = hp(noise(0.02, rng), 1100) * env_exp(0.02, 0.0025)
            clang = modal(exc, [(680 * rng.uniform(0.9, 1.1), 0.12, 0.8), (1540, 0.07, 0.6), (2950, 0.04, 0.4)], tail_sec=0.38)
            if idx + len(clang) < len(out):
                out[idx : idx + len(clang)] += norm(clang) * 0.6
        return fade(norm(out), 0.01, 0.18) * 0.8

    if kind == "fire_roar":
        dur = 6.5
        bed = bp(brown(dur, rng), 75, 420) * env_ar(dur, 1.0, 1.6)
        if clips["fire"] is not None:
            cf = tile_loop(clips["fire"], dur, 0.25)
            cf_m = np.mean(cf, axis=1)
            bed += norm(cf_m) * env_ar(dur, 0.8, 1.4) * 0.85
        return fade(norm(bed), 0.25, 0.6) * 0.78

    if kind == "timber_crack":
        dur = 1.3
        out = np.zeros(samples(dur), dtype=np.float64)
        for k in range(4):
            idx = int((k * 0.22 + rng.uniform(0, 0.07)) * SR)
            snap = bp(noise(0.14, rng), 650, 3800) * env_exp(0.14, 0.025)
            wood = modal(snap[: samples(0.04)], [(220, 0.12, 0.8), (610, 0.06, 0.6)], tail_sec=0.35)
            if idx + len(wood) < len(out):
                out[idx : idx + len(wood)] += norm(wood) * 0.75
        return fade(norm(out), 0.01, 0.15) * 0.88

    if kind == "bridge_collapse":
        dur = 2.4
        rumble = lp(brown(dur, rng), 260) * env_ar(dur, 0.05, 1.2)
        exc = hp(noise(0.15, rng), 500) * env_exp(0.15, 0.03)
        splinter = modal(exc, [(130, 0.35, 1.0), (310, 0.22, 0.75), (720, 0.1, 0.5)], tail_sec=1.2)
        out = rumble * 0.7
        out[: len(splinter)] += norm(splinter) * 0.8
        if clips["explode"] is not None:
            ce = fade(clips["explode"][: samples(dur)], 0.005, 0.4)
            ce_m = np.mean(ce, axis=1) if ce.ndim == 2 else ce
            out[: len(ce_m)] += norm(ce_m) * 0.85
        return fade(norm(saturate(out, 1.35)), 0.01, 0.35) * 0.96

    if kind == "heavy_splash":
        dur = 2.6
        sub = lp(brown(0.65, rng), 210) * env_exp(0.65, 0.15)
        spray = bp(pink(dur, rng), 350, 4200) * env_ar(dur, 0.03, 1.3)
        out = spray * 0.65
        out[: len(sub)] += sub * 0.85
        if clips["splash"] is not None:
            cs = fade(clips["splash"][: samples(dur)], 0.005, 0.45)
            cs_m = np.mean(cs, axis=1) if cs.ndim == 2 else cs
            out[: len(cs_m)] += norm(cs_m) * 0.9
        return fade(norm(out), 0.008, 0.35) * 0.95

    if kind == "retreat_distant":
        dur = 3.8
        tramp = bp(pink(dur, rng), 180, 950) * env_ar(dur, 0.6, 1.4)
        return fade(norm(lp(tramp, 1100)), 0.3, 0.8) * 0.45

    if kind == "end_bell":
        dur = 4.2
        exc = hp(noise(0.02, rng), 1200) * env_exp(0.02, 0.003)
        bell = modal(
            exc,
            [(220.0, 2.6, 1.0), (440.0, 1.9, 0.55), (523.25, 1.5, 0.38), (659.25, 1.2, 0.25), (880.0, 0.8, 0.18)],
            tail_sec=dur,
        )
        return fade(norm(bell), 0.005, 0.8) * 0.52

    return None


def build_living_ambience(dur, rng, clips):
    n = samples(dur)
    t = time_axis(dur)

    # 1. Base Loire River & Valley Wind Bed
    if clips["river"] is not None:
        river = tile_loop(clips["river"], dur, 0.5)
    else:
        river = stereo_wide(bp(pink(dur, rng), 220, 1800) * 0.45 + lp(brown(dur, rng), 240) * 0.35, 14.0)

    if clips["wind"] is not None:
        wind = tile_loop(clips["wind"], dur, 0.6)
    else:
        wind = stereo_wide(swept_bp(pink(dur, rng), 320 + 140 * np.sin(t * 0.4), bw_ratio=0.45), 18.0)

    bed = norm(river) * 0.55 + norm(wind) * 0.32

    # 2. Fire ambience swell during dusk battle & fire-barge (t = 74 .. 104s)
    if clips["fire"] is not None:
        fire = tile_loop(clips["fire"], dur, 0.35)
        fire_env = np.clip((t - 73.0) / 5.0, 0.0, 1.0) * np.clip((106.0 - t) / 4.0, 0.0, 1.0)
        bed += norm(fire) * 0.45 * fire_env[:, None]

    # 3. Deliberate silence breathing dip at S5 (61.0 .. 62.6s)
    dip = 1.0 - 0.90 * np.exp(-np.power((t - 61.8) / 0.65, 4))
    bed *= dip[:, None]

    return fade(bed, 0.4, 0.9)


def main():
    ev_path = os.path.join(ROOT, "audio/events.json")
    ev_data = json.load(open(ev_path))
    dur = float(ev_data["dur"])
    events = ev_data["ev"]
    lead_in = 0.45  # matches --offset-sec passed to vtt.mjs

    rng = make_rng(1429)
    vo, fx, amb = bus(dur), bus(dur), bus(dur)

    # 1. Narration voice stem
    narr_path = os.path.join(ROOT, "audio/narration.wav")
    narr = compress(load_wav(narr_path, target_sr=SR, mono=True), threshold=0.28, ratio=3.0)
    add(vo, narr, at_sec=lead_in, gain=0.95, pan=0.0)

    # 2. Load real CC0 recordings if present
    clips = {
        "river": try_load("assets/sfx/river_amb.wav"),
        "fire": try_load("assets/sfx/fire_crackle.wav"),
        "wind": try_load("assets/sfx/wind_gust.wav"),
        "wood": try_load("assets/sfx/wood_impact.wav"),
        "explode": try_load("assets/sfx/wood_explode.wav"),
        "splash": try_load("assets/sfx/water_splash.wav"),
        "boom": try_load("assets/sfx/distant_boom.wav"),
    }

    # 3. Event-locked foley
    matched = 0
    for e in events:
        sig = build_event_sound(e, rng, clips)
        if sig is not None:
            matched += 1
            pan = float(e.get("pan", rng.uniform(-0.28, 0.28)))
            gain = float(e.get("v", 1.0)) * 0.58
            add(fx, sig, at_sec=float(e["t"]), gain=gain, pan=pan)

    fx = room(fx, size=0.52, mix=0.26, predelay=0.018, damp=0.55, seed=1429)

    # 4. Living stereo ambience ducked under narration
    amb_bed = build_living_ambience(dur, rng, clips)
    amb = duck(amb_bed * 0.24, vo, amount=0.50, threshold=0.02, hold=0.22, smooth=0.18)

    mix = limit(vo + fx + amb, ceiling=0.94)
    out_wav = os.path.join(ROOT, "audio/mix.wav")
    save_wav(out_wav, mix, SR)

    db = lambda b: 20.0 * np.log10(np.sqrt(np.mean(b**2)) + 1e-9)
    print(f"events {matched}/{len(events)} | vo {db(vo):.1f}dB | fx {db(fx):.1f}dB | amb {db(amb):.1f}dB")


if __name__ == "__main__":
    main()
