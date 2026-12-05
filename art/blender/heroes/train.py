"""Паровозик 'Паровозик': a little toy steam locomotive - green boiler with a smiling
round face, gold bands, tall chimney puffing white steam, red cab and big red wheels."""
import math

import _big_common as bc

GREEN = "#2fbf71"
DGREEN = "#1f9657"
RED = "#ff4d5a"
GOLD = "#ffc83d"
DARK = "#4a3d63"
STEAM = "#ffffff"

CH = (0.0, -0.5)          # chimney x, y
CH_TOP = 1.75
BZ = 0.78                 # boiler axis height


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # chassis
    k.box((0, 0.02, 0.46), (0.86, 2.2, 0.16), DARK, bevel=0.06, parent=body)

    # boiler (axis along Y) with gold bands and a smiling face
    k.cyl((0, -0.32, BZ), 0.46, 1.26, GREEN, axis="Y", bevel=0.13, parent=body)
    for y in (-0.7, -0.05):
        k.torus((0, y, BZ), 0.46, 0.035, GOLD, axis="Y", parent=body)
    k.torus((0, -0.96, BZ), 0.36, 0.03, GOLD, axis="Y", parent=body)
    fy = -0.97
    p["eyes"] = [k.eye((sx * 0.17, fy, BZ + 0.1), 0.13, parent=body, facing=(0, -1, 0))
                 for sx in (-1, 1)]
    k.smile((0, fy - 0.01, BZ - 0.12), 0.24, parent=body, facing=(0, -1, 0))
    for sx in (-1, 1):
        k.blush((sx * 0.29, fy - 0.01, BZ - 0.04), 0.07, parent=body, facing=(0, -1, 0))
    # headlamp on the nose
    k.ball((0, -0.9, BZ + 0.5), (0.1, 0.09, 0.1), "#fff2b0", parent=body, segs=16)
    # steam dome
    k.ball((0, 0.0, BZ + 0.46), (0.17, 0.17, 0.14), GOLD, parent=body, segs=20)

    # chimney
    k.cyl((CH[0], CH[1], 1.3), 0.1, 0.8, RED, axis="Z", bevel=0.03, parent=body)
    k.cone((CH[0], CH[1], CH_TOP - 0.06), 0.1, 0.17, 0.14, RED, axis="Z", parent=body)
    k.cyl((CH[0], CH[1], CH_TOP + 0.03), 0.18, 0.05, GOLD, axis="Z", bevel=0.015, parent=body)

    # cow-catcher
    cc = k.box((0, -1.2, 0.36), (0.74, 0.4, 0.1), RED, bevel=0.04, parent=body)
    cc.rotation_euler.x = math.radians(-28)
    for sx in (-1, 0, 1):
        b = k.box((sx * 0.22, -1.27, 0.33), (0.07, 0.34, 0.06), GOLD, bevel=0.02, parent=body)
        b.rotation_euler.x = math.radians(-28)
    k.box((0, -1.06, 0.5), (0.5, 0.1, 0.1), GOLD, bevel=0.04, parent=body)

    # cab
    cy = 0.66
    k.box((0, cy, 0.92), (0.98, 0.8, 0.84), GREEN, bevel=0.15, parent=body)
    k.box((0, cy, 1.43), (1.14, 1.0, 0.14), RED, bevel=0.07, parent=body)
    k.box((0, cy, 1.54), (0.7, 0.7, 0.1), RED, bevel=0.05, parent=body)
    k.box((0, cy, 0.62), (1.0, 0.82, 0.07), GOLD, bevel=0.03, parent=body)
    for sx in (-1, 1):
        bc.glass(k, (sx * 0.5, cy, 1.0), 0.46, 0.36, facing=(sx, 0, 0), parent=body, depth=0.04)
    # back: round window, star, lamps, bumper
    by = cy + 0.4
    k.torus((0, by, 1.04), 0.17, 0.04, GOLD, axis="Y", parent=body)
    k.cyl((0, by - 0.02, 1.04), 0.17, 0.06, "#a9e4ff", axis="Y", bevel=0.01, parent=body)
    bc.star(k, (0, by + 0.01, 0.76), 0.12, GOLD, facing=(0, 1, 0), parent=body)
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.36, by + 0.01, 0.76), 0.07, RED, facing=(0, 1, 0), parent=body)
    k.box((0, by + 0.1, 0.52), (0.7, 0.14, 0.12), GOLD, bevel=0.05, parent=body)
    # bell on the roof
    k.cone((0, cy + 0.12, 1.68), 0.14, 0.06, 0.16, GOLD, axis="Z", parent=body)
    k.ball((0, cy + 0.12, 1.59), 0.04, DARK, parent=body, segs=10)

    # wheels + side rods
    p["wheels"] = []
    for sx in (-1, 1):
        for wy in (-0.5, 0.5):
            p["wheels"].append(k.wheel((sx * 0.6, wy, 0.38), 0.38, 0.16, tire=RED, hub=GOLD,
                                       parent=body))
        k.capsule((sx * 0.71, -0.5, 0.38), (sx * 0.71, 0.5, 0.38), 0.035, GOLD, parent=body)
        for wy in (-0.5, 0.5):
            k.ball((sx * 0.71, wy, 0.38), 0.06, GOLD, parent=body, segs=12)

    # steam puffs
    p["puffs"] = []
    for i in range(3):
        pv = k.pivot("puff", (CH[0], CH[1], CH_TOP), None)
        R = 0.17
        k.ball((0, 0, 0), R, STEAM, parent=pv, segs=20)
        k.ball((-0.55 * R, 0.0, -0.15 * R), 0.7 * R, STEAM, parent=pv, segs=16)
        k.ball((0.5 * R, 0.05 * R, -0.2 * R), 0.6 * R, STEAM, parent=pv, segs=16)
        p["puffs"].append(pv)
    return p


def _puffs(p, t, lift):
    for i, pv in enumerate(p["puffs"]):
        u = (t + i / 3.0) % 1.0
        z = CH_TOP + 0.12 + 0.4 * u
        s = 0.06 + 0.13 * math.sin(min(1.0, u * 1.25) * math.pi * 0.5)
        if u > 0.75:
            s *= max(0.05, 1 - (u - 0.75) / 0.25 * 0.85)
        pv.location = (CH[0] - 0.05 * u, CH[1] + 0.35 * u, z + lift)
        s /= 0.17
        pv.scale = (s, s, s * 0.85)


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    n = 6 if view == "back" else 4
    f = int(round(t * n))
    s = math.sin(t * math.tau)
    if view == "back":
        for w in p["wheels"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN
        lift = 0.035 * abs(s)
        body.location.z = lift
        body.rotation_euler.y = 0.02 * s
        body.scale = (1, 1, 1)
    else:
        for w in p["wheels"]:
            w.rotation_euler.x = 0
        lift = 0.03 * max(0, s)
        body.location.z = lift
        body.rotation_euler.y = 0
        body.scale = (1 + 0.015 * max(0, -s), 1, 1 + 0.025 * s)
        if f == 3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
    _puffs(p, t, lift)
