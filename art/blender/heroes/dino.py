"""Динозавр: chubby baby dino with orange/yellow back spikes and a chunky tail."""
import math

import _wild_common as wc

GREEN = "#6bcb77"
BELLY = "#e6f7b0"
SPIKE_A = "#ff9f3c"
SPIKE_B = "#ffd447"
CLAW = "#fff4d6"


def build(k):
    w = wc.W(k)
    p = {}
    mover = w.pivot("mover", (0, 0, 0))
    torso = w.pivot("torso", (0, 0, 0.4), mover)
    # body + belly
    w.ball((0, 0.04, 0.7), (0.46, 0.43, 0.42), GREEN, parent=torso)
    w.patch((0, -0.17, 0.67), (0.32, 0.28, 0.32), BELLY, parent=torso)
    # back spikes on the body
    for i, (pt, s) in enumerate([(62, 0.19), (35, 0.18), (8, 0.15)]):
        base, nrm = wc.surf((0, 0.04, 0.7), (0.46, 0.43, 0.42), wc.head_dir(180, pt))
        base = base - nrm * 0.04
        w.drop(base, base + nrm * s * 1.5, s * 0.8, SPIKE_A if i % 2 == 0 else SPIKE_B,
               parent=torso, flat=0.85, sharp=0.3)
    # tail: 3-segment chain going back and curling up
    t0 = w.pivot("tail0", (0, 0.36, 0.6), torso)
    w.ball((0, 0.5, 0.56), (0.25, 0.28, 0.22), GREEN, parent=t0)
    t1 = w.pivot("tail1", (0, 0.7, 0.6), t0)
    w.ball((0, 0.74, 0.64), (0.17, 0.2, 0.17), GREEN, parent=t1)
    w.drop((0, 0.7, 0.74), (0, 0.8, 0.94), 0.11, SPIKE_B, parent=t1, flat=0.85, sharp=0.3)
    t2 = w.pivot("tail2", (0, 0.86, 0.72), t1)
    w.drop((0, 0.86, 0.7), (0, 1.0, 1.0), 0.13, GREEN, parent=t2, sharp=0.35)
    w.drop((0, 0.93, 0.84), (0, 1.04, 1.04), 0.08, SPIKE_A, parent=t2, flat=0.85, sharp=0.3)
    p["tails"] = [t0, t1, t2]
    # legs
    legs = []
    for sx in (1, -1):
        lp = w.pivot("leg", (sx * 0.25, 0.02, 0.38), mover)
        w.capsule((sx * 0.25, 0.02, 0.36), (sx * 0.26, 0.0, 0.16), 0.145, GREEN, parent=lp)
        w.ball((sx * 0.26, -0.07, 0.11), (0.19, 0.23, 0.12), GREEN, parent=lp)
        w.patch((sx * 0.26, -0.02, 0.035), (0.15, 0.17, 0.05), "#ffcf7a", parent=lp, thick=0.012)
        for cx in (-0.08, 0, 0.08):
            w.ball((sx * 0.26 + cx * 1.1, -0.28, 0.08), (0.04, 0.04, 0.035), CLAW, parent=lp,
                   line=False, segs=12)
        legs.append(lp)
    p["legs"] = legs
    # tiny arms
    arms = []
    for sx in (1, -1):
        ap = w.pivot("arm", (sx * 0.36, -0.12, 0.84), torso)
        w.capsule((sx * 0.37, -0.13, 0.82), (sx * 0.47, -0.22, 0.66), 0.095, GREEN, parent=ap)
        arms.append(ap)
    p["arms"] = arms
    # head
    head = w.pivot("head", (0, -0.02, 1.0), torso)
    hc = (0, -0.02, 1.47)
    hr = (0.56, 0.52, 0.5)
    w.ball(hc, hr, GREEN, parent=head)
    sc = (0, -0.3, 1.32)
    sr = (0.4, 0.33, 0.27)
    w.ball(sc, sr, GREEN, parent=head)
    w.patch((0, -0.33, 1.25), (0.3, 0.25, 0.16), BELLY, parent=head, thick=0.0)
    # nostrils
    for sx in (1, -1):
        n, nn = wc.surf(sc, sr, wc.head_dir(sx * 16, 22))
        w.ball(n - nn * 0.01, (0.03, 0.02, 0.022), k.flat("#2f6b3a"), parent=head, line=False,
               segs=10)
    # smile on the snout
    w.smile(sc, sr, 0, -4, 30, 10, 0.022, parent=head)
    w.open_mouth(sc, sr, 0, -12, 0.11, 0.08, parent=head)
    # eyes
    eyes = [w.eye(hc, hr, sx * 30, 7, 0.185, parent=head) for sx in (1, -1)]
    p["eyes"] = eyes
    p["closed"] = [w.happy_eye(hc, hr, sx * 30, 7, 0.185, parent=head) for sx in (1, -1)]
    for sx in (1, -1):
        w.blush(hc, hr, sx * 50, -6, 0.09, parent=head)
    # head spikes along the crown and back of the head
    for i, (pt, s) in enumerate([(68, 0.17), (100, 0.21), (132, 0.19), (162, 0.15)]):
        d = wc.head_dir(0, pt)
        base, nrm = wc.surf(hc, hr, d)
        base = base - nrm * 0.05
        w.drop(base, base + nrm * s * 1.45, s * 0.8, SPIKE_A if i % 2 else SPIKE_B,
               parent=head, flat=0.85, sharp=0.3)
    p.update(mover=mover, torso=torso, head=head)
    wc.remember(mover, torso, head, legs, arms, p["tails"])
    return p


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        wc.run_pose(p, t, dict(tail=0.5, arm=0.7))
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.3, tail_base=-0.35))
        # little happy arm flap
        for i, a in enumerate(p["arms"]):
            side = 1 if a["rest"][0] > 0 else -1
            a.rotation_euler = (-0.3 - 0.25 * math.sin(ph), side * -0.4 * (1 + math.sin(ph * 2)) * 0.5, 0)
