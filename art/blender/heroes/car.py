"""Mashynka: friendly little red beetle-ish hatchback."""
import math

import _cars_common as cc

RED = "#ff4d5a"
TAIL = "#ff1f55"


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    LB = dict(c=(0, 0, 0.66), s=(1.36, 2.2, 0.58), tx=0.06, bevel=0.21)
    CB = dict(c=(0, 0.16, 1.22), s=(1.24, 1.3, 0.6), tx=0.17, ty=0.36, lean=0.05, bevel=0.26)
    cc.shaped_box(k, LB, RED, parent=body)
    cc.shaped_box(k, CB, RED, parent=body)

    # puffy fenders over the wheels
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.ball((sx * 0.58, sy * 0.76, 0.72), (0.21, 0.47, 0.27), RED, parent=body)

    # glass
    cc.window(k, CB, "front", 0.11, parent=body)
    cc.window(k, CB, "back", 0.11, parent=body)
    for f in ("left", "right"):
        cc.window(k, CB, f, 0.11, parent=body, shine=False, a1=-0.04)
        cc.window(k, CB, f, 0.11, parent=body, shine=False, a0=0.04)

    # face: eyes in the windshield
    p["eyes"] = []
    for sx in (-1, 1):
        loc, n = cc.face_point(CB, "front", sx * 0.22, 0.02, 0.03)
        p["eyes"].append(cc.cute_eye(k, tuple(loc), 0.165, parent=body, facing=tuple(n)))
    for sx in (-1, 1):
        o, n = cc.face_point(CB, "front", sx * 0.4, -0.13, 0.03)
        _, u, v, *_ = cc.face_frame(CB, "front")
        cc.blush(k, o, u, v, 0.09, 0.05, parent=body)

    # front: headlights, grille smile, bumper
    for sx in (-1, 1):
        cc.round_light(k, (sx * 0.42, -1.1, 0.72), 0.13, parent=body)
    o, u, v, *_ = cc.face_frame(LB, "front")
    cc.mouth(k, cc.face_point(LB, "front", 0, 0.04)[0], u, v, 0.4, parent=body)
    cc.bumper(k, -1.1, 0.38, 1.2, parent=body)

    # side mirrors (little ears)
    for sx in (-1, 1):
        k.capsule((sx * 0.5, -0.33, 0.95), (sx * 0.66, -0.36, 1.0), 0.025, cc.DARK, parent=body, line=False)
        k.ball((sx * 0.7, -0.36, 1.01), (0.08, 0.06, 0.07), RED, parent=body)

    # side heart decals
    for f in ("left", "right"):
        cc.on_face(k, LB, f, cc.heart_pts(0.17, 0, -0.08), 0.02, k.flat(cc.WHITE), parent=body,
                   line=False)

    # rear: heart tail lights, plate with star, bumper, exhaust
    for sx in (-1, 1):
        o, n = cc.face_point(LB, "back", sx * 0.43, 0.08, 0.0)
        _, u, v, *_ = cc.face_frame(LB, "back")
        cc.prism(k, cc.heart_pts(0.2), 0.03, cc.WHITE, o, u, v, parent=body, embed=0.01)
        cc.prism(k, cc.heart_pts(0.145, 0, 0.012), 0.05, k.flat(TAIL), o, u, v, parent=body, line=False,
                 bevel=0.012, embed=-0.0)
        cc.prism(k, cc.ellipse(0.026, 0.018, -0.045, 0.07), 0.065, k.flat(cc.WHITE), o, u, v,
                 parent=body, line=False, embed=-0.01)
    o, n = cc.face_point(LB, "back", 0, -0.1, 0.0)
    _, u, v, *_ = cc.face_frame(LB, "back")
    cc.prism(k, cc.rrect(0.42, 0.19, 0.05), 0.03, "#fffbea", o, u, v, parent=body, embed=0.01)
    cc.prism(k, cc.star_pts(0.07), 0.04, k.flat("#ffb71a"), o, u, v, parent=body, line=False,
             embed=-0.01)
    cc.bumper(k, 1.1, 0.38, 1.2, parent=body)
    p["exhaust"] = cc.exhaust(k, 0.36, 1.17, 0.25, parent=body, length=0.17)
    p["puffs"] = [cc.puff(k), cc.puff(k)]

    # antenna with a star
    p["antenna"] = cc.antenna(k, (-0.34, 0.45, 1.45), 0.14, parent=body)

    p["wheels"] = [cc.toy_wheel(k, (sx * 0.72, sy * 0.76, 0.4), 0.4, 0.34, hub="#ffd23f")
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
        body.rotation_euler = (0, 0.02 * math.cos(w), 0)
        body.scale = (1, 1, 1)
        p["antenna"].rotation_euler = (0.22 * math.sin(w - 1.0), 0, 0)
        for i, pf in enumerate(p["puffs"]):
            cc.pose_puff(pf, p["exhaust"], t, i * 0.5)
    else:
        for wh in p["wheels"]:
            wh.rotation_euler.x = 0
        sq = math.sin(w)
        body.location = (0, 0, 0.02 * (sq + 1) * 0.5)
        body.rotation_euler = (0, 0, 0)
        body.scale = (1 - 0.015 * sq, 1 - 0.015 * sq, 1 + 0.03 * sq)
        p["antenna"].rotation_euler = (0.18 * math.sin(w - 1.2), 0, 0)
        for pf in p["puffs"]:
            pf.scale = (0.001, 0.001, 0.001)
        if abs(t - 0.75) < 1e-6:
            cc.set_eyes(p["eyes"], "blink")


TAU = math.tau
