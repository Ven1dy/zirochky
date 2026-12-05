"""Ведмедик: round teddy bear with a light muzzle and belly, pink paw pads and a bow."""
import math

import _wild_common as wc

FUR = "#c68642"
LIGHT = "#f4d6a6"
NOSE = "#4a2a26"
PAD = "#ff9fae"
BOW = "#ff4f86"
BOW_DOT = "#ffd1e0"


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, FUR, belly=LIGHT, pad=PAD, body_r=(0.46, 0.43, 0.43))
    head = p["head"]
    hc = (0, -0.02, 1.46)
    hr = (0.58, 0.53, 0.52)
    w.ball(hc, hr, FUR, parent=head)
    # round ears with light inner part (ear pivots so they can flop)
    ears = []
    for sx in (1, -1):
        base, n = wc.surf(hc, hr, wc.head_dir(sx * 42, 52))
        ep = w.pivot("ear", base - n * 0.05, head)
        c = base + n * 0.06
        w.ball(c, (0.19, 0.11, 0.18), FUR, parent=ep)
        w.patch(c + wc.Vector((0, -0.07, -0.01)), (0.11, 0.05, 0.1), LIGHT, parent=ep, thick=0)
        ears.append(ep)
    p["ears"] = ears
    # muzzle + nose + mouth
    mc, mn = wc.surf(hc, hr, wc.head_dir(0, -14))
    mcen = mc - mn * 0.07
    mr = (0.25, 0.16, 0.17)
    w.patch(mcen, mr, LIGHT, parent=head, thick=0.016)
    nc, nn = wc.surf(mcen, mr, wc.head_dir(0, 32))
    w.ball(nc - nn * 0.02, (0.075, 0.05, 0.055), NOSE, parent=head, line=False, segs=16)
    w.ball(nc + wc.Vector((-0.02, -0.035, 0.02)), 0.018, k.flat("#ffffff"), parent=head,
           line=False, segs=10)
    w.head_curve(mcen, mr, [(0, 24), (0, 4)], 0.018, parent=head)
    w.cat_mouth(mcen, mr, 0, 4, 24, 16, 0.018, parent=head)
    w.open_mouth(mcen, mr, 0, -6, 0.075, 0.075, parent=head)
    wc.face(w, p, hc, hr, eye_yaw=29, eye_pitch=10, eye_size=0.165, blush=(50, -6, 0.1))
    # bow on the head, next to the right ear (visible from both views)
    bc, bn = wc.surf(hc, hr, wc.head_dir(18, 50))
    bow = w.pivot("bow", bc, head)
    tilt = wc.Vector((0.94, 0.0, -0.34))
    up = wc.Vector((0.34, 0.0, 0.94))
    for sx in (1, -1):
        lc = bc + bn * 0.07 + tilt * sx * 0.15
        lobe = w.ball(lc, (0.14, 0.075, 0.105), BOW, parent=bow)
        w.rot(lobe, (0, sx * 12 + 20, 0))
        w.ball(lc + bn * 0.07 + tilt * sx * 0.03, 0.026, k.flat(BOW_DOT), parent=bow,
               line=False, segs=10)
    w.ball(bc + bn * 0.1, (0.07, 0.07, 0.065), BOW, parent=bow)
    # little round tail
    tl = w.pivot("tail", (0, 0.44, 0.62), p["torso"])
    w.ball((0, 0.47, 0.62), 0.12, LIGHT, parent=tl)
    p["tails"] = [tl]
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        ph = wc.run_pose(p, t, dict(tail=0.3, ear=0.3))
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.3))
        # friendly wave with the near (screen-left) paw
        arm = p["arms"][0]
        arm.rotation_euler = (-0.3, -1.95 - 0.4 * math.sin(ph * 2), 0)
        p["arms"][1].rotation_euler = (0, 0.15, 0)
