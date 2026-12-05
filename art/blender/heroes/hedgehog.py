"""Їжачок: little hedgehog with a dome of soft brown spine-drops on its back and head,
beige face and belly, pointy snout with a shiny black nose, tiny round ears, and a red apple
with a leaf (plus a small yellow leaf) riding on the spines."""
import math

import _wild_common as wc
from mathutils import Vector

BEIGE = "#f3d7b0"
BELLY = "#fff0d6"
SPINE = "#8a5a3c"
SPINE_L = "#a8704a"
SPINE_D = "#74482e"
FOOT = "#b8835a"
PAD = "#ff9fae"
NOSE = "#241a30"
APPLE = "#e8323c"
LEAF = "#5ec26a"
YELLOW = "#ffc93c"

DC = (0, 0.17, 0.84)         # spine dome centre (absolute rest coords)
DR = (0.56, 0.47, 0.5)       # spine dome radii
SPINE_COLS = [SPINE, SPINE_L, SPINE_D]


def _spine(w, c, r, yaw, pitch, rad, ln, color, parent, sink=0.07):
    base, n = wc.surf(c, r, wc.head_dir(yaw, pitch))
    base = base - n * sink
    d = (n * 0.8 + Vector((0, 1, -0.3))).normalized()
    return w.drop(base, base + d * ln, rad, color, parent=parent, sharp=0.5, thick=0.026)


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, BEIGE, belly=BELLY, limb=BEIGE, pad=PAD, foot_col=FOOT,
                      body_r=(0.44, 0.41, 0.42),
                      belly_c=(0, -0.2, 0.7), belly_r=(0.3, 0.26, 0.32))
    tor = p["torso"]
    head = p["head"]

    # ---- spine dome on the back: smooth brown dome + shingle rows of big spines ----
    w.ball(DC, DR, SPINE, parent=tor, gloss=False)
    rows = []
    for ri, (pitch, n, half) in enumerate(((-12, 9, 104), (12, 8, 98), (36, 7, 88), (60, 5, 70),
                                           (82, 1, 0))):
        rp = w.pivot("spinerow", DC, tor)
        rows.append(rp)
        yaws = [180] if n == 1 else [180 - half + 2 * half * i / (n - 1) + (ri % 2) * 4 for i in range(n)]
        for yw in yaws:
            _spine(w, DC, DR, yw, pitch, 0.17, 0.38, SPINE_COLS[ri % 2], rp)
    p["extra"] = rows


    # ---- apple with leaf on the back, little yellow leaf on the side ----
    ab, an = wc.surf(DC, DR, wc.head_dir(180, 24))
    ac = ab + an * 0.15
    ap = w.pivot("apple", ac, tor)
    w.ball(ac, (0.25, 0.24, 0.23), APPLE, parent=ap)
    w.ball(ac + Vector((-0.07, 0.1, 0.1)), (0.045, 0.03, 0.06), k.flat("#ffb3b8"), parent=ap,
           line=False, segs=12)
    w.cyl(ac + Vector((0.0, 0.0, 0.25)), 0.03, 0.12, "#6b4426", parent=ap, bevel=0.01, segs=12)
    w.drop(ac + Vector((0.01, 0, 0.27)), ac + Vector((0.27, 0.02, 0.4)), 0.11, LEAF, parent=ap,
           sharp=0.15, flat=0.5, roll=math.pi / 2, thick=0.022)
    p["apple"] = ap
    lb, ln_ = wc.surf(DC, DR, wc.head_dir(180 + 62, 40))
    w.drop(lb, lb + (ln_ + Vector((0.5, 0.5, 0.45))).normalized() * 0.34, 0.1, YELLOW, parent=tor,
           sharp=0.15, flat=0.45, roll=0.4, thick=0.022)
    p["extra"] = rows + [ap]

    # ---- head: brown spiky top + beige face ----
    hc = (0, 0.0, 1.46)
    hr = (0.56, 0.5, 0.5)
    w.ball(hc, hr, SPINE, parent=head, gloss=False)
    fc = (0, -0.14, 1.42)
    fr = (0.5, 0.42, 0.45)
    w.ball(fc, fr, BEIGE, parent=head, shade=1.18)
    # head spines: a fringe on the crown + shingle rows down the back of the head
    hspec = [(58, yw, 'f') for yw in (-52, -26, 0, 26, 52)]
    for ri, (pt, ys) in enumerate(((38, (180, 150, 210, 120, 240)), (62, (180, 145, 215)),
                                   (84, (180,)))):
        hspec += [(pt, yw, ri) for yw in ys]
    for pt, yw, tag in hspec:
        base, n = wc.surf(hc, hr, wc.head_dir(yw, pt))
        base = base - n * 0.06
        if tag == 'f':
            d = (n * 0.8 + Vector((0, 0.5, 0.0))).normalized()
            col = SPINE_L
        else:
            d = (n * 0.8 + Vector((0, 1, -0.3))).normalized()
            col = SPINE_COLS[tag % 2]
        w.drop(base, base + d * 0.27, 0.15, col, parent=head, sharp=0.5, thick=0.026)
    # tiny round ears peeking out at the sides
    ears = []
    for sx in (1, -1):
        b, n = wc.surf(hc, hr, wc.head_dir(sx * 64, 26))
        ep = w.pivot("ear", b - n * 0.03, head)
        w.ball(b + n * 0.03, (0.12, 0.09, 0.12), BEIGE, parent=ep)
        w.ball(b + n * 0.085, (0.07, 0.04, 0.07), k.flat("#f5a8a0"), parent=ep, line=False,
               segs=12)
        ears.append(ep)
    p["ears"] = ears

    # ---- pointy snout + shiny nose (nose pivot sniffs) ----
    sb = Vector((0, -0.38, 1.34))
    w.drop(sb, Vector((0, -0.76, 1.3)), 0.19, k.mat(BEIGE, 1.18), parent=head, sharp=0.25, thick=0.026)
    np_ = w.pivot("nose", (0, -0.78, 1.3), head)
    w.ball((0, -0.78, 1.3), (0.075, 0.07, 0.065), NOSE, parent=np_, segs=20)
    w.ball((-0.025, -0.83, 1.335), 0.022, k.flat("#ffffff"), parent=np_, line=False, segs=10)
    p["nose"] = np_
    p["extra"] = p["extra"] + [np_]
    # smile under the snout
    w.smile(fc, fr, 0, -34, 20, 9, 0.016, parent=head)
    wc.face(w, p, fc, fr, eye_yaw=34, eye_pitch=14, eye_size=0.17, blush=(58, -8, 0.09))

    p["closed"] = p["closed"]
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    rows = [o for o in p["extra"] if o.name.startswith("spinerow")]
    ap = p["apple"]
    nose = p["nose"]
    if view == "back":
        ph = wc.run_pose(p, t, dict(kick=1.4, bob=0.1, squash=0.06, ear=0.2, head_turn=24.0,
                                    head_tilt=-14.0, arm=0.8))
        a = abs(math.sin(ph))
        for i, r in enumerate(rows):
            r.rotation_euler = (0.06 * math.sin(ph * 2 - i * 0.5), 0, 0.04 * math.sin(ph - i * 0.4))
        ap.location.z = ap["rest"][2] + 0.05 * math.sin(ph * 2 - 0.8)
        ap.rotation_euler = (0.1 * math.sin(ph * 2 - 1.2), 0.1 * math.sin(ph), 0)
    else:
        ph, frame = wc.idle_pose(p, t, dict(tilt=5.0))
        for i, r in enumerate(rows):
            r.rotation_euler = (0.04 * math.sin(ph * 2 - i * 0.5), 0, 0.03 * math.sin(ph - i * 0.4))
        ap.location.z = ap["rest"][2] + 0.03 * math.sin(ph * 2 - 0.8)
        nose.rotation_euler = (0.1 * math.sin(ph * 4), 0.18 * math.sin(ph * 4 + 1.0), 0)
        nose.scale = (1 + 0.08 * math.sin(ph * 4), 1, 1 + 0.08 * math.sin(ph * 4))
        for i, a_ in enumerate(p["arms"]):
            side = 1 if a_["rest"][0] > 0 else -1
            a_.rotation_euler = (-0.45, side * 0.25, 0)
