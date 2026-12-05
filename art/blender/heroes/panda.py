"""Панда: round panda cub with black ears, eye patches, arms and legs, holding a
little bamboo sprig."""
import math

import _wild_common as wc

WHITE = "#f4f4f4"
BLACK = "#2b2b2b"
PAD = "#ff9fae"
STALK = "#8fd660"
NODE = "#4f9a3c"
LEAF = "#5cc456"


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, WHITE, belly=None, limb=BLACK, pad=PAD,
                      body_r=(0.47, 0.44, 0.43))
    tor = p["torso"]
    # black shoulder band (classic panda look; breaks up the white back)
    w.ball((0, 0.05, 0.9), (0.445, 0.42, 0.25), BLACK, parent=tor)
    head = p["head"]
    hc = (0, -0.02, 1.46)
    hr = (0.6, 0.54, 0.52)
    w.ball(hc, hr, WHITE, parent=head)
    ears = []
    for sx in (1, -1):
        base, n = wc.surf(hc, hr, wc.head_dir(sx * 44, 50))
        ep = w.pivot("ear", base - n * 0.05, head)
        w.ball(base + n * 0.05, (0.18, 0.12, 0.17), BLACK, parent=ep)
        ears.append(ep)
    p["ears"] = ears
    # eye patches: tilted teardrops, slanting down-outward
    for sx in (1, -1):
        w.decal(hc, hr, sx * 29, 5, (0.19, 0.04, 0.235), k.flat(BLACK), parent=head,
                roll=sx * -30, inset=0.85)
    # small muzzle bump + nose + mouth
    mc, mn = wc.surf(hc, hr, wc.head_dir(0, -15))
    mcen = mc - mn * 0.08
    mr = (0.2, 0.14, 0.13)
    w.patch(mcen, mr, WHITE, parent=head, thick=0.014)
    nc, nn = wc.surf(mcen, mr, wc.head_dir(0, 35))
    w.ball(nc - nn * 0.015, (0.07, 0.045, 0.048), BLACK, parent=head, line=False, segs=16)
    w.ball(nc + wc.Vector((-0.02, -0.03, 0.018)), 0.015, k.flat("#ffffff"), parent=head,
           line=False, segs=10)
    w.open_mouth(mcen, mr, 0, -6, 0.075, 0.07, parent=head)
    wc.face(w, p, hc, hr, eye_yaw=29, eye_pitch=8, eye_size=0.14, blush=(50, -8, 0.1),
            look=(0.0, 0.1), inset=0.15, pupil=0.7,
            closed_col="#f4f4f4")
    # bamboo sprig in the right (+X) paw
    arm = p["arms"][0]
    a = wc.Vector((0.47, -0.3, 0.42))
    b = wc.Vector((0.74, -0.36, 1.16))
    d = (b - a)
    w.capsule(a, b, 0.045, STALK, parent=arm)
    for f in (0.3, 0.62):
        q = a + d * f
        w.ball(q, (0.06, 0.06, 0.03), NODE, parent=arm, line=False, segs=16)
    for (dx, dz, ang) in ((0.22, 0.12, 0), (-0.12, 0.2, 0), (0.08, 0.26, 0)):
        tip = b + wc.Vector((dx, -0.02, dz))
        w.drop(b - d.normalized() * 0.05, tip, 0.075, LEAF, parent=arm, sharp=0.1, flat=0.45,
               thick=0.022)
    # paw wraps the stalk: re-draw the paw on top
    w.ball((0.5, -0.27, 0.6), 0.115, BLACK, parent=arm)
    # little white tail
    tl = w.pivot("tail", (0, 0.45, 0.62), tor)
    w.ball((0, 0.47, 0.62), 0.11, WHITE, parent=tl)
    p["tails"] = [tl]
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        wc.run_pose(p, t, dict(tail=0.3, ear=0.2))
        # keep the bamboo arm a bit raised so the sprig shows over the shoulder
        arm = p["arms"][0]
        e = arm.rotation_euler
        arm.rotation_euler = (e[0] * 0.6 - 0.2, -0.35, 0)
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.3))
        p["arms"][0].rotation_euler = (-0.35 + 0.12 * math.sin(ph), -0.1, 0)
        p["arms"][1].rotation_euler = (-0.3, 0.2 + 0.2 * math.sin(ph * 2), 0)
