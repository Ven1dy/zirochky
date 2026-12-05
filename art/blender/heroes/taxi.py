"""Taksi: chunky yellow taxi with a checker band and a roof sign."""
import math

import _cars_common as cc

YEL = "#ffd23f"
INKSQ = "#2a2140"
TAU = math.tau


def checker(k, cab, face, a0, a1, b0, rows, sq, parent, out=0.0, start=0):
    """Checker strip on a face: dark backing + white squares."""
    n = int(round((a1 - a0) / sq))
    a1 = a0 + n * sq
    cc.on_face(k, cab, face, [(a0, b0), (a1, b0), (a1, b0 + rows * sq), (a0, b0 + rows * sq)], 0.02,
               k.flat(INKSQ), parent=parent, line=False, out=out, embed=0.01)
    for r in range(rows):
        for i in range(n):
            if (i + r + start) % 2:
                continue
            x = a0 + i * sq
            y = b0 + r * sq
            cc.on_face(k, cab, face, [(x, y), (x + sq, y), (x + sq, y + sq), (x, y + sq)], 0.025,
                       k.flat(cc.WHITE), parent=parent, line=False, out=out, embed=-0.002)


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    LB = dict(c=(0, 0, 0.65), s=(1.44, 2.3, 0.66), bevel=0.17)
    CB = dict(c=(0, 0.1, 1.2), s=(1.32, 1.36, 0.5), tx=0.1, ty=0.2, lean=0.02, bevel=0.17)
    cc.shaped_box(k, LB, YEL, parent=body)
    cc.shaped_box(k, CB, YEL, parent=body)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.ball((sx * 0.62, sy * 0.78, 0.72), (0.16, 0.46, 0.25), YEL, parent=body)

    # glass
    cc.window(k, CB, "front", 0.1, parent=body)
    cc.window(k, CB, "back", 0.1, parent=body)
    for f in ("left", "right"):
        cc.window(k, CB, f, 0.1, parent=body, shine=False, a1=-0.04)
        cc.window(k, CB, f, 0.1, parent=body, shine=False, a0=0.04)

    # roof sign
    k.box((0, 0.14, 1.5), (0.7, 0.3, 0.2), "#fff8e6", bevel=0.06, parent=body)
    SIGN = dict(c=(0, 0.14, 1.5), s=(0.7, 0.3, 0.2))
    for f in ("front", "back"):
        checker(k, SIGN, f, -0.28, 0.28, -0.06, 2, 0.06, body, start=0)
    k.ball((0, 0.14, 1.62), (0.09, 0.07, 0.05), "#ff9a3d", parent=body)

    # checker band on the sides and the back
    for f in ("left", "right"):
        checker(k, LB, f, -0.84, 0.84, 0.0, 2, 0.08, body)
    checker(k, LB, "back", -0.56, 0.56, 0.0, 2, 0.08, body)

    # eyes, blush
    p["eyes"] = []
    _, u, v, *_ = cc.face_frame(CB, "front")
    for sx in (-1, 1):
        loc, n = cc.face_point(CB, "front", sx * 0.24, 0.01, 0.03)
        p["eyes"].append(cc.cute_eye(k, tuple(loc), 0.16, parent=body, facing=tuple(n)))
        o, n = cc.face_point(CB, "front", sx * 0.44, -0.11, 0.03)
        cc.blush(k, o, u, v, 0.08, 0.045, parent=body)

    # front face
    _, u, v, *_ = cc.face_frame(LB, "front")
    for sx in (-1, 1):
        cc.round_light(k, (sx * 0.46, -1.15, 0.73), 0.14, parent=body)
    cc.mouth(k, cc.face_point(LB, "front", 0, 0.08)[0], u, v, 0.4, parent=body)
    cc.bumper(k, -1.15, 0.36, 1.3, parent=body)

    # mirrors
    for sx in (-1, 1):
        k.capsule((sx * 0.56, -0.42, 1.0), (sx * 0.72, -0.45, 1.04), 0.025, cc.DARK, parent=body, line=False)
        k.ball((sx * 0.76, -0.45, 1.05), (0.08, 0.06, 0.07), YEL, parent=body)

    # rear
    _, u, v, *_ = cc.face_frame(LB, "back")
    for sx in (-1, 1):
        o, n = cc.face_point(LB, "back", sx * 0.47, -0.1)
        cc.prism(k, cc.ellipse(0.1, 0.1, 0, 0, 28), 0.03, cc.WHITE, o, u, v, parent=body, embed=0.01)
        cc.prism(k, cc.ellipse(0.072, 0.072, 0, 0, 28), 0.05, k.flat("#ff2a4a"), o, u, v,
                 parent=body, line=False)
        cc.prism(k, cc.ellipse(0.02, 0.015, -0.025, 0.03), 0.06, k.flat(cc.WHITE), o, u, v,
                 parent=body, line=False)
    o, n = cc.face_point(LB, "back", 0, -0.12)
    cc.prism(k, cc.rrect(0.4, 0.17, 0.045), 0.03, cc.WHITE, o, u, v, parent=body, embed=0.01)
    cc.prism(k, cc.star_pts(0.065), 0.04, k.flat("#ffb71a"), o, u, v, parent=body, line=False,
             embed=-0.01)
    cc.bumper(k, 1.15, 0.36, 1.3, parent=body)
    p["exhaust"] = cc.exhaust(k, 0.38, 1.22, 0.24, parent=body, length=0.17)
    p["puffs"] = [cc.puff(k), cc.puff(k)]

    p["wheels"] = [cc.toy_wheel(k, (sx * 0.72, sy * 0.78, 0.39), 0.39, 0.32, hub="#ff4d5a")
                   for sx in (-1, 1) for sy in (-1, 1)]
    return p


def pose(k, p, view, t):
    body = p["body"]
    w = t * TAU
    cc.set_eyes(p["eyes"], "open")
    if view == "back":
        for wh in p["wheels"]:
            wh.rotation_euler.x = math.radians(60) * t
        body.location = (0, 0, 0.022 * math.sin(w))
        body.rotation_euler = (0, 0.022 * math.cos(w), 0)
        body.scale = (1, 1, 1)
        for i, pf in enumerate(p["puffs"]):
            cc.pose_puff(pf, p["exhaust"], t, i * 0.5)
    else:
        for wh in p["wheels"]:
            wh.rotation_euler.x = 0
        sq = math.sin(w)
        body.location = (0, 0, 0.02 * (sq + 1) * 0.5)
        body.rotation_euler = (0, 0, 0)
        body.scale = (1 - 0.015 * sq, 1 - 0.015 * sq, 1 + 0.03 * sq)
        for pf in p["puffs"]:
            pf.scale = (0.001, 0.001, 0.001)
        if abs(t - 0.75) < 1e-6:
            cc.set_eyes(p["eyes"], "blink")
