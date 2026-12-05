"""Politsiia: white-and-blue police car with a flashing red/blue light bar."""
import math

from mathutils import Vector

import _cars_common as cc

WHITE = "#f7f8fb"
BLUE = "#2f63e0"
GOLD = "#ffcc33"
TAU = math.tau

LIGHTS = {
    "red": ("#ff5468", "#b0283f", "#ffb3bd"),
    "blue": ("#4fa8ff", "#2a4aa6", "#b8dcff"),
}


def strip(k, cab, face, a0, a1, b0, b1, color, parent, line=False, out=0.0):
    return cc.on_face(k, cab, face, cc.rrect(a1 - a0, b1 - b0, 0.02, (a0 + a1) / 2, (b0 + b1) / 2),
                      0.02, color, parent=parent, line=line, out=out, embed=0.01)


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    LB = dict(c=(0, 0, 0.64), s=(1.46, 2.34, 0.64), bevel=0.2)
    CB = dict(c=(0, 0.12, 1.18), s=(1.28, 1.3, 0.52), tx=0.14, ty=0.3, lean=0.03, bevel=0.22)
    cc.shaped_box(k, LB, WHITE, parent=body)
    cc.shaped_box(k, CB, WHITE, parent=body)
    # blue skirt
    cc.shaped_box(k, dict(c=(0, 0, 0.45), s=(1.49, 2.37, 0.3), bevel=0.14), BLUE, parent=body)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.ball((sx * 0.62, sy * 0.78, 0.7), (0.17, 0.46, 0.26), WHITE, parent=body)

    # glass
    cc.window(k, CB, "front", 0.1, parent=body)
    cc.window(k, CB, "back", 0.1, parent=body)
    for f in ("left", "right"):
        cc.window(k, CB, f, 0.1, parent=body, shine=False, a1=-0.04)
        cc.window(k, CB, f, 0.1, parent=body, shine=False, a0=0.04)

    # blue stripe + gold star badge on the doors, stripe on the back
    for f in ("left", "right"):
        strip(k, LB, f, -0.98, 0.98, 0.0, 0.13, k.flat(BLUE), body)
        cc.on_face(k, LB, f, cc.star_pts(0.15, 0.5, 0.0, 0.065), 0.03, GOLD, parent=body,
                   embed=-0.005, out=0.0)
    strip(k, LB, "back", -0.56, 0.56, 0.02, 0.15, k.flat(BLUE), body)

    # light bar
    k.box((0, 0.14, 1.455), (0.96, 0.28, 0.07), "#3b3548", bevel=0.03, parent=body)
    k.box((0, 0.14, 1.52), (0.16, 0.2, 0.1), "#e6e3f0", bevel=0.04, parent=body)
    p["domes"] = {}
    p["rays"] = {}
    for name, sx in (("red", -1), ("blue", 1)):
        c = (sx * 0.27, 0.14, 1.53)
        p["domes"][name] = k.box(c, (0.34, 0.24, 0.16), k.mat(LIGHTS[name][1]), bevel=0.075, parent=body)
        rp = k.pivot("glow_" + name, c, body)
        cc.prism(k, cc.burst_pts(0.4, 0.62, 9), 0.02, k.flat(LIGHTS[name][2]), (0, 0.16, 0.05),
                 (1, 0, 0), (0, 0, 1), parent=rp, line=False)
        cc.prism(k, cc.burst_pts(0.29, 0.6, 9, rot=0.17), 0.02, k.flat(LIGHTS[name][0]),
                 (0, 0.14, 0.05), (1, 0, 0), (0, 0, 1), parent=rp, line=False)
        p["rays"][name] = rp

    # face
    p["eyes"] = []
    _, u, v, *_ = cc.face_frame(CB, "front")
    for sx in (-1, 1):
        loc, n = cc.face_point(CB, "front", sx * 0.23, 0.01, 0.03)
        p["eyes"].append(cc.cute_eye(k, tuple(loc), 0.16, parent=body, facing=tuple(n)))
        o, n = cc.face_point(CB, "front", sx * 0.42, -0.11, 0.03)
        cc.blush(k, o, u, v, 0.08, 0.045, parent=body)
    _, u, v, *_ = cc.face_frame(LB, "front")
    for sx in (-1, 1):
        cc.round_light(k, (sx * 0.45, -1.17, 0.74), 0.13, parent=body)
    cc.mouth(k, cc.face_point(LB, "front", 0, 0.08)[0], u, v, 0.38, parent=body)
    cc.bumper(k, -1.17, 0.36, 1.3, color=BLUE, parent=body)

    # mirrors
    for sx in (-1, 1):
        k.capsule((sx * 0.54, -0.4, 0.98), (sx * 0.7, -0.43, 1.02), 0.025, cc.DARK, parent=body, line=False)
        k.ball((sx * 0.74, -0.43, 1.03), (0.08, 0.06, 0.07), BLUE, parent=body)

    # rear
    _, u, v, *_ = cc.face_frame(LB, "back")
    for sx in (-1, 1):
        o, n = cc.face_point(LB, "back", sx * 0.47, -0.08)
        cc.prism(k, cc.rrect(0.2, 0.13, 0.05), 0.03, cc.WHITE, o, u, v, parent=body, embed=0.01)
        cc.prism(k, cc.rrect(0.15, 0.085, 0.035), 0.05, k.flat("#ff2a4a"), o, u, v, parent=body,
                 line=False)
        cc.prism(k, cc.ellipse(0.02, 0.013, -0.04, 0.015), 0.06, k.flat(cc.WHITE), o, u, v,
                 parent=body, line=False)
    o, n = cc.face_point(LB, "back", 0, -0.12)
    cc.prism(k, cc.rrect(0.4, 0.17, 0.045), 0.03, cc.WHITE, o, u, v, parent=body, embed=0.01)
    cc.prism(k, cc.star_pts(0.065), 0.04, k.flat(BLUE), o, u, v, parent=body, line=False, embed=-0.01)
    cc.bumper(k, 1.17, 0.36, 1.3, color=BLUE, parent=body)
    p["exhaust"] = cc.exhaust(k, 0.38, 1.24, 0.24, parent=body, length=0.17)
    p["puffs"] = [cc.puff(k), cc.puff(k)]

    p["wheels"] = [cc.toy_wheel(k, (sx * 0.72, sy * 0.78, 0.39), 0.39, 0.32, hub="#3d8bff")
                   for sx in (-1, 1) for sy in (-1, 1)]
    return p


def set_light(k, p, which):
    for name, dome in p["domes"].items():
        on = name == which
        lit, dark, glow = LIGHTS[name]
        dome.data.materials[0] = k.flat(lit) if on else k.mat(dark)
        s = 1.12 if on else 1.0
        dome.scale = (s, s, s)
        r = p["rays"][name]
        r.scale = (1, 1, 1) if on else (0.001, 0.001, 0.001)


def pose(k, p, view, t):
    body = p["body"]
    for r in p["rays"].values():
        cc.billboard(r, view)
    w = t * TAU
    cc.set_eyes(p["eyes"], "open")
    count = 6 if view == "back" else 4
    frame = int(round(t * count))
    set_light(k, p, "red" if frame % 2 == 0 else "blue")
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
        if frame == 3:
            cc.set_eyes(p["eyes"], "blink")
