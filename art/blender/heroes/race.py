"""Honochna: low, wide blue race car with a bubble canopy, spoiler, stripes and a big "1"."""
import math

from mathutils import Vector

import _cars_common as cc

BLUE = "#3d8bff"
YEL = "#ffd23f"
TAU = math.tau


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # wedge body: vertical rear, sloping nose
    MB = dict(c=(0, 0.05, 0.45), s=(1.24, 2.4, 0.4), tx=0.12, ty=0.25, lean=0.3, bevel=0.13)
    cc.shaped_box(k, MB, BLUE, parent=body)
    # muscular fender pods
    for sx in (-1, 1):
        k.ball((sx * 0.6, -0.84, 0.47), (0.2, 0.4, 0.17), BLUE, parent=body)
        k.ball((sx * 0.6, 0.78, 0.54), (0.23, 0.48, 0.22), BLUE, parent=body)

    # racing stripes: over the top and down the nose
    for sx in (-1, 1):
        k.box((sx * 0.12, 0.38, 0.652), (0.1, 1.42, 0.02), k.flat(cc.WHITE), bevel=0.0, parent=body,
              line=False)
        o, u, v, s, hb, ht = cc.face_frame(MB, "front")
        a0, a1 = (0.07, 0.17) if sx > 0 else (-0.17, -0.07)
        cc.on_face(k, MB, "front", [(a0, -s / 2 + 0.1), (a1, -s / 2 + 0.1), (a1, s / 2 - 0.02),
                                    (a0, s / 2 - 0.02)], 0.02, k.flat(cc.WHITE), parent=body,
                   line=False, embed=0.005)

    # bubble canopy with eyes
    CAN_C, CAN_R = (0, 0.2, 0.66), (0.42, 0.64, 0.38)
    k.ball(CAN_C, CAN_R, cc.GLASS, parent=body)
    k.torus((0, 0.2, 0.655), 0.43, 0.035, cc.DARK, parent=body, line=False)
    # glass shine
    pt, n = cc.ell_point(CAN_C, CAN_R, -0.2, 0.9, side=-1, out=0.005)
    u, v = cc.surface_frame(n)
    cc.prism(k, cc.ellipse(0.035, 0.09, 0, 0), 0.02, k.flat(cc.WHITE), pt, u, v, parent=body,
             line=False)
    p["eyes"] = []
    for sx in (-1, 1):
        pt, n = cc.ell_point(CAN_C, CAN_R, sx * 0.17, 0.78, side=-1, out=0.02)
        n = Vector((n.x * 0.4, n.y, n.z * 0.6)).normalized()
        p["eyes"].append(cc.cute_eye(k, tuple(pt), 0.15, parent=body, facing=tuple(n)))
    for sx in (-1, 1):
        pt, n = cc.ell_point(CAN_C, CAN_R, sx * 0.3, 0.64, side=-1, out=0.004)
        u, v = cc.surface_frame(n)
        cc.blush(k, pt, u, v, 0.07, 0.04, parent=body)

    # nose: grin + headlights
    o, u, v, s, hb, ht = cc.face_frame(MB, "front")
    pt, n = cc.face_point(MB, "front", 0, 0.02)
    cc.mouth(k, pt, u, v, 0.42, parent=body, depth=0.5)
    for sx in (-1, 1):
        pt, n = cc.face_point(MB, "front", sx * 0.38, 0.05, 0.0)
        cc.prism(k, cc.ellipse(0.09, 0.075), 0.04, "#fff4b8", pt, u, v, parent=body, embed=0.01)
        cc.prism(k, cc.ellipse(0.025, 0.02, -0.03, 0.025), 0.05, k.flat(cc.WHITE), pt, u, v,
                 parent=body, line=False, embed=-0.01)
    # front splitter
    k.box((0, -1.17, 0.27), (1.2, 0.2, 0.06), YEL, bevel=0.03, parent=body)

    # big "1" roundels on the sides
    for f in ("left", "right"):
        cc.on_face(k, MB, f, cc.ellipse(0.17, 0.17, 0.05, -0.02, 32), 0.02, cc.WHITE, parent=body,
                   embed=0.01, out=0.0)
        cc.on_face(k, MB, f, cc.one_pts(0.24, 0.05, -0.02), 0.03, k.flat("#1d3f9a"), parent=body,
                   line=False, embed=-0.005)

    # rear wing with "1" badge
    k.box((0, 1.14, 1.0), (1.56, 0.36, 0.09), BLUE, bevel=0.04, parent=body)
    for sx in (-1, 1):
        k.box((sx * 0.12, 1.14, 1.047), (0.1, 0.36, 0.01), k.flat(cc.WHITE), bevel=0, parent=body,
              line=False)
        k.box((sx * 0.8, 1.14, 0.95), (0.07, 0.44, 0.3), YEL, bevel=0.03, parent=body)
        k.box((sx * 0.34, 1.1, 0.8), (0.08, 0.14, 0.34), cc.DARK, bevel=0.03, parent=body)
    k.cyl((0, 1.33, 1.0), 0.16, 0.04, cc.WHITE, axis="Y", bevel=0.012, parent=body)
    cc.prism(k, cc.one_pts(0.22), 0.03, k.flat("#1d3f9a"), (0, 1.35, 1.0), (-1, 0, 0), (0, 0, 1),
             parent=body, line=False)

    # rear: round tail lights, diffuser, twin exhausts
    _, u, v, *_ = cc.face_frame(MB, "back")
    for sx in (-1, 1):
        pt, n = cc.face_point(MB, "back", sx * 0.4, 0.02)
        cc.prism(k, cc.ellipse(0.1, 0.1, 0, 0, 28), 0.03, cc.WHITE, pt, u, v, parent=body, embed=0.01)
        cc.prism(k, cc.ellipse(0.072, 0.072, 0, 0, 28), 0.05, k.flat("#ff2a4a"), pt, u, v,
                 parent=body, line=False)
        cc.prism(k, cc.ellipse(0.02, 0.015, -0.025, 0.03), 0.06, k.flat(cc.WHITE), pt, u, v,
                 parent=body, line=False)
    k.box((0, 1.24, 0.29), (0.9, 0.14, 0.1), cc.DARK, bevel=0.03, parent=body)
    p["exhausts"] = [cc.exhaust(k, sx * 0.14, 1.3, 0.32, parent=body, r=0.06, length=0.2)
                     for sx in (-1, 1)]
    p["puffs"] = [cc.puff(k) for _ in range(2)]

    p["wheels"] = [cc.toy_wheel(k, (sx * 0.7, -0.84, 0.33), 0.33, 0.3, hub=YEL) for sx in (-1, 1)]
    p["wheels"] += [cc.toy_wheel(k, (sx * 0.72, 0.78, 0.41), 0.41, 0.4, hub=YEL) for sx in (-1, 1)]
    return p


def pose(k, p, view, t):
    body = p["body"]
    w = t * TAU
    cc.set_eyes(p["eyes"], "open")
    if view == "back":
        cc.set_eyes(p["eyes"], "hidden")
        for wh in p["wheels"]:
            wh.rotation_euler.x = math.radians(60) * t
        body.location = (0, 0, 0.015 * math.sin(2 * w))
        body.rotation_euler = (0, 0.015 * math.sin(w), 0)
        body.scale = (1, 1, 1)
        for i, pf in enumerate(p["puffs"]):
            cc.pose_puff(pf, p["exhausts"][i], t, i * 0.5, drift=(0.04, 0.5, 0.12), size=0.15)
    else:
        for wh in p["wheels"]:
            wh.rotation_euler.x = 0
        sq = math.sin(w)
        body.location = (0, 0, 0.015 * (sq + 1) * 0.5)
        body.rotation_euler = (0, 0, 0)
        body.scale = (1 - 0.012 * sq, 1 - 0.012 * sq, 1 + 0.03 * sq)
        for pf in p["puffs"]:
            pf.scale = (0.001, 0.001, 0.001)
        if abs(t - 0.75) < 1e-6:
            cc.set_eyes(p["eyes"], "blink")
