"""Мавпочка: playful little monkey - warm brown fur, peach heart-shaped face and belly,
big round side ears, a long tail with a spiral curl and a yellow banana in one hand."""
import math

import _wild_common as wc

FUR = "#b07040"
PEACH = "#f6d2a8"
EAR_IN = "#f9b9a0"
NOSE = "#5a3220"
BAN = "#ffd93a"
BAN_TIP = "#6b4a22"
V = wc.Vector


def banana(w, k, parent0, hand):
    """Curved banana held in the fist, vertical, bending toward the front."""
    parent = w.pivot("banana", hand, parent0)
    pts = []
    n = 7
    for i in range(n):
        s = i / (n - 1) * 2 - 1           # -1..1
        pts.append(V((hand[0], hand[1] - 0.12 * (1 - s * s) + 0.0, hand[2] + s * 0.32)))
    for i in range(n - 1):
        r = 0.095 - 0.012 * abs((i + 0.5) / (n - 1) * 2 - 1)
        w.capsule(pts[i], pts[i + 1], r, BAN, parent=parent)
    w.ball(pts[0] + V((0, 0, -0.03)), 0.05, BAN_TIP, parent=parent, segs=12)
    w.ball(pts[-1] + V((0, 0.0, 0.035)), (0.045, 0.045, 0.05), BAN_TIP, parent=parent, segs=12)
    # fist wraps the middle
    w.ball((hand[0], hand[1] + 0.02, hand[2] - 0.02), 0.115, FUR, parent=parent)
    return parent


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, FUR, belly=PEACH, pad=PEACH, body_r=(0.43, 0.4, 0.42),
                      beans=False, paw_col=FUR)
    head = p["head"]
    hc = (0, -0.02, 1.45)
    hr = (0.56, 0.5, 0.5)
    w.ball(hc, hr, FUR, parent=head)
    # big round side ears with peach insides
    ears = []
    for sx in (1, -1):
        base, n = wc.surf(hc, hr, wc.head_dir(sx * 84, 8))
        ep = w.pivot("ear", base - n * 0.05, head)
        c = base + n * 0.1
        w.ball(c, (0.1, 0.21, 0.21), FUR, parent=ep)
        w.patch(c + V((sx * 0.06, -0.02, 0)), (0.05, 0.14, 0.14), EAR_IN, parent=ep, thick=0.012)
        ears.append(ep)
    p["ears"] = ears
    # heart-shaped peach face mask: two upper lobes around the eyes + lower muzzle
    for sx in (1, -1):
        c, n = wc.surf(hc, hr, wc.head_dir(sx * 22, 10))
        w.patch(c - n * 0.08, (0.21, 0.12, 0.2), PEACH, parent=head, thick=0.012)
    mc, mn = wc.surf(hc, hr, wc.head_dir(0, -12))
    mcen = mc - mn * 0.09
    mr = (0.29, 0.17, 0.24)
    w.patch(mcen, mr, PEACH, parent=head, thick=0.012)
    nc, nn = wc.surf(mcen, mr, wc.head_dir(0, 38))
    w.ball(nc - nn * 0.02, (0.06, 0.04, 0.04), NOSE, parent=head, line=False, segs=12)
    # wide grin
    w.smile(mcen, mr, 0, -6, 38, 22, 0.02, parent=head)
    w.open_mouth(mcen, mr, 0, -22, 0.085, 0.07, parent=head)
    wc.face(w, p, hc, hr, eye_yaw=22, eye_pitch=14, eye_size=0.17, blush=(50, -8, 0.09))
    # tufts of hair on top
    for sx, a in ((0, 0), (1, 14), (-1, -14)):
        tc, tn = wc.surf(hc, hr, wc.head_dir(sx * 10, 74))
        w.drop(tc - tn * 0.05, tc + tn * 0.17 + V((sx * 0.03, 0, 0)), 0.07, FUR, parent=head)
    # long tail: nested pivots curling into a spiral (in the Y/Z plane)
    pts = []
    pos = V((0, 0.36, 0.48))
    step = 0.23
    phi = 0.2
    for i in range(10):
        pts.append(V(pos))
        if i < 3:
            th = 0.1 + 0.45 * i
            d = V((0, math.cos(th), math.sin(th)))
        else:
            d = V((-math.sin(phi), 0.0, math.cos(phi)))
            phi += 0.4 + 0.2 * (i - 3)
        pos = pos + d * step
        step *= 0.96
    pts.append(V(pos))
    tails = []
    par = p["torso"]
    for i in range(len(pts) - 1):
        tp = w.pivot("tail", pts[i], par)
        r = 0.09 - 0.0055 * i
        w.capsule(pts[i], pts[i + 1], r, FUR if i < 8 else PEACH, parent=tp)
        w.ball(pts[i + 1], r, FUR if i < 8 else PEACH, parent=tp)
        tails.append(tp)
        par = tp
    p["tails"] = tails
    # banana in the right hand (arm 0)
    hand = (0.48, -0.2, 0.64)
    p["extra"] = banana(w, k, p["arms"][0], hand)
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        wc.run_pose(p, t, dict(tail=0.16, ear=0.2, ear_axis="y", arm=1.0, tail_lag=0.5))
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.14, bob=0.04))
        p["arms"][0].rotation_euler = (-0.25, -2.0 - 0.3 * math.sin(ph * 2), 0)
        p["arms"][1].rotation_euler = (0, 0.15, 0)
        p["extra"].rotation_euler = (0, 2.0 + 0.3 * math.sin(ph * 2), 0)
