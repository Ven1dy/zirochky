"""Лисичка: orange fox cub with dark-tipped pointy ears, white muzzle/chest and a big
fluffy tail with a white tip."""
import math

import _wild_common as wc

FUR = "#ff7a3c"
WHITE = "#fff6ea"
DARK = "#5a3142"
PAD = "#ff9fae"
INNER = "#ffc2b0"


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, FUR, belly=WHITE, pad=PAD, foot_col=DARK, paw_col=DARK,
                      body_r=(0.43, 0.41, 0.42),
                      belly_c=(0, -0.2, 0.72), belly_r=(0.29, 0.25, 0.32))
    head = p["head"]
    hc = (0, -0.02, 1.45)
    hr = (0.58, 0.52, 0.5)
    w.ball(hc, hr, FUR, parent=head)
    # white lower face (cheeks + muzzle) and cheek fluff tufts
    w.patch((0, -0.2, 1.31), (0.42, 0.34, 0.25), WHITE, parent=head, thick=0.0)
    for sx in (1, -1):
        b, n = wc.surf(hc, hr, wc.head_dir(sx * 66, -22))
        w.drop(b - n * 0.14, b + n * 0.07 + wc.Vector((0, 0, -0.07)), 0.12, WHITE,
               parent=head, sharp=0.35)
    # snout
    sc = (0, -0.42, 1.3)
    w.ball(sc, (0.17, 0.16, 0.12), WHITE, parent=head)
    w.ball((0, -0.575, 1.335), (0.06, 0.04, 0.045), DARK, parent=head, line=False, segs=16)
    w.ball((-0.018, -0.61, 1.35), 0.014, k.flat("#ffffff"), parent=head, line=False, segs=10)
    w.head_curve(sc, (0.17, 0.16, 0.12), [(0, 22), (0, -2)], 0.016, parent=head)
    w.open_mouth(sc, (0.17, 0.16, 0.12), 0, -6, 0.085, 0.075, parent=head)
    # pointy ears (pivots so they can flop) with inner part and dark tips
    ears = []
    for sx in (1, -1):
        d = wc.head_dir(sx * 36, 50)
        base, n = wc.surf(hc, hr, d)
        ep = w.pivot("ear", base - n * 0.05, head)
        up = (n + wc.Vector((sx * 0.1, 0.05, 0.5))).normalized()
        b0 = base - n * 0.1
        tip = b0 + up * 0.5
        w.drop(b0, tip, 0.25, FUR, parent=ep, sharp=0.1, flat=0.6, roll=math.pi / 2)
        w.drop(b0 + up * 0.37, tip + up * 0.012, 0.09, DARK, parent=ep, sharp=0.2, flat=0.68,
               roll=math.pi / 2)
        w.drop(b0 + up * 0.08 + wc.Vector((0, -0.07, 0)), b0 + up * 0.36 + wc.Vector((0, -0.07, 0)),
               0.15, INNER, parent=ep, sharp=0.12, flat=0.3, roll=math.pi / 2, line=False)
        ears.append(ep)
    p["ears"] = ears
    wc.face(w, p, hc, hr, eye_yaw=29, eye_pitch=8, eye_size=0.165, blush=(48, -10, 0.09))
    # big fluffy tail: 3-segment chain curling up, white tip
    tor = p["torso"]
    t0 = w.pivot("tail0", (0, 0.36, 0.55), tor)
    w.ball((0, 0.5, 0.56), (0.15, 0.18, 0.15), FUR, parent=t0)
    t1 = w.pivot("tail1", (0, 0.6, 0.6), t0)
    w.drop((0, 0.66, 0.66), (0, 0.9, 1.3), 0.29, FUR, parent=t1, sharp=0.5)
    t2 = w.pivot("tail2", (0, 0.84, 1.12), t1)
    w.drop((0, 0.85, 1.12), (0, 0.97, 1.48), 0.215, WHITE, parent=t2, sharp=0.3)
    p["tails"] = [t0, t1, t2]
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        wc.run_pose(p, t, dict(tail=0.3, ear=0.2, tail_lag=0.6, tail_base=0.65))
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.3, tail_base=-0.45))
        # paws together in front, a little sway
        for i, a in enumerate(p["arms"]):
            side = 1 if a["rest"][0] > 0 else -1
            a.rotation_euler = (-0.5, side * 0.25, 0)
