"""Tractor 'Трактор': green farm tractor with huge lugged rear wheels, small front
wheels, a glassy cabin and a chimney puffing round smoke clouds."""
import math

import _big_common as bc

GREEN = "#3cb44a"
DGREEN = "#2a8a3a"
YEL = "#ffd23f"
WHITE = "#ffffff"
CREAM = "#fff6dc"
BAND = "#4a3d63"
SMOKE = "#f3f0fa"

EX = (-0.3, -0.86)          # exhaust pipe x, y
EX_TOP = 1.5


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- hood / engine ------------------------------------------------------
    k.box((0, -0.25, 0.6), (0.7, 1.6, 0.3), BAND, bevel=0.1, parent=body)               # frame
    k.box((0, -0.68, 0.82), (0.86, 1.0, 0.62), GREEN, bevel=0.22, parent=body)          # hood
    k.box((0, -0.68, 1.14), (0.5, 0.86, 0.05), YEL, bevel=0.02, parent=body)            # stripe
    fy = -1.18
    # grille + face on the hood front
    k.box((0, fy, 0.8), (0.66, 0.05, 0.5), "#e6f6c8", bevel=0.05, parent=body)
    p["mouth_face"] = bc.mouth(k, (0, fy - 0.03, 0.74), 0.34, parent=body)
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.46, -0.98, 0.98), 0.09, "#fff6c2", facing=(0, -1, 0),
                       parent=body)
        k.blush((sx * 0.25, fy - 0.035, 0.95), 0.07, parent=body)
        # engine side vents
        for i in range(3):
            k.box((sx * 0.43, -0.85 + i * 0.13, 0.86), (0.02, 0.07, 0.24), DGREEN,
                  bevel=0.01, parent=body, line=False)
    k.box((0, fy - 0.08, 0.5), (0.7, 0.14, 0.12), bc.CHROME, bevel=0.05, parent=body)  # bumper
    # exhaust chimney
    k.cyl((EX[0], EX[1], 1.24), 0.055, 0.56, BAND, axis="Z", bevel=0.02, parent=body)
    k.cyl((EX[0], EX[1], EX_TOP - 0.02), 0.075, 0.08, bc.CHROME, axis="Z", bevel=0.02,
          parent=body)

    # --- cabin --------------------------------------------------------------
    cy = 0.32
    k.box((0, cy, 1.05), (1.0, 0.9, 0.5), GREEN, bevel=0.15, parent=body)               # lower
    # four corner posts
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((sx * 0.45, cy + sy * 0.4, 1.53), (0.08, 0.08, 0.66), DGREEN, bevel=0.03,
                  parent=body)
    # glass: front, back, sides
    bc.glass(k, (0, cy - 0.41, 1.53), 0.84, 0.6, facing=(0, -1, 0), parent=body, depth=0.04,
             shine=False)
    bc.glass(k, (0, cy + 0.41, 1.53), 0.84, 0.6, facing=(0, 1, 0), parent=body, depth=0.04)
    for sx in (-1, 1):
        bc.glass(k, (sx * 0.46, cy, 1.53), 0.74, 0.6, facing=(sx, 0, 0), parent=body,
                 depth=0.04)
    # roof
    k.box((0, cy, 1.9), (1.14, 1.04, 0.14), YEL, bevel=0.07, parent=body)
    k.box((0, cy, 1.98), (0.76, 0.66, 0.06), CREAM, bevel=0.03, parent=body)
    for sx in (-1, 1):
        k.ball((sx * 0.42, cy + 0.42, 1.86), 0.045, "#ff3b4a", parent=body, segs=12)
        k.ball((sx * 0.42, cy - 0.42, 1.86), 0.045, "#ffb000", parent=body, segs=12)
    lamp = k.pivot("beacon", (0, 0, 0), body)
    k.cyl((0, cy + 0.1, 2.02), 0.07, 0.05, BAND, axis="Z", bevel=0.01, parent=lamp)
    p["beacon_on"] = [k.ball((0, cy + 0.1, 2.08), (0.07, 0.07, 0.08), k.flat("#ffb000"),
                             parent=lamp, segs=16)]
    p["beacon_off"] = [k.ball((0, cy + 0.1, 2.08), (0.07, 0.07, 0.08), k.mat("#d98a1a"),
                              parent=lamp, segs=16)]
    # face in the windscreen
    p["eyes"] = bc.face(k, body, (-0.19, cy - 0.45, 1.53), (0.19, cy - 0.45, 1.53), 0.17,
                        brows=True)

    # --- fenders over the big wheels ----------------------------------------
    wy, wz, wr = 0.42, 0.58, 0.58
    for sx in (-1, 1):
        x0, x1 = sorted((sx * 0.45, sx * 0.96))
        bc.arc_band(k, (0, wy, wz), x0, x1, wr + 0.06, wr + 0.13, -0.75, 1.45, GREEN,
                    parent=body, n=22)
        # fender support + side panel joining the cabin
        k.box((sx * 0.5, wy, 0.95), (0.06, 0.7, 0.5), DGREEN, bevel=0.03, parent=body)
        # tail light on the back of the fender
        bc.round_light(k, (sx * 0.34, cy + 0.47, 1.1), 0.07, "#ff3b4a", facing=(0, 1, 0),
                       parent=body)
        # little step
        k.box((sx * 0.38, -0.05, 0.62), (0.16, 0.18, 0.05), bc.CHROME, bevel=0.02, parent=body)

    # --- rear: hitch, plate, toolbox ---------------------------------------
    ry = cy + 0.46
    k.box((0, ry - 0.02, 0.88), (0.8, 0.12, 0.3), DGREEN, bevel=0.05, parent=body)
    bc.plate(k, (0, ry + 0.06, 0.9), facing=(0, 1, 0), parent=body, w=0.3, h=0.15,
             star_color=GREEN)
    for sx in (-1, 1):
        k.capsule((sx * 0.22, ry, 0.6), (sx * 0.3, ry + 0.3, 0.42), 0.035, BAND, parent=body)
    k.capsule((0, ry, 0.72), (0, ry + 0.3, 0.6), 0.035, BAND, parent=body)
    k.capsule((-0.3, ry + 0.3, 0.42), (0.3, ry + 0.3, 0.42), 0.03, YEL, parent=body)
    k.torus((0, ry + 0.33, 0.6), 0.05, 0.018, BAND, axis="Y", parent=body)

    # --- wheels -------------------------------------------------------------
    p["big"] = [bc.wheel(k, (sx * 0.7, wy, wz), wr, 0.48, hub=YEL, ring=WHITE, lug=True,
                         treads=8, tread_h=0.06, bolts=4) for sx in (-1, 1)]
    p["small"] = [bc.wheel(k, (sx * 0.5, -0.85, 0.27), 0.27, 0.24, hub=YEL, ring=WHITE,
                           treads=8, tread_h=0.035) for sx in (-1, 1)]

    # --- smoke puffs (animated) ---------------------------------------------
    p["puffs"] = []
    for i in range(3):
        pv = k.pivot("puff", (EX[0], EX[1], EX_TOP), None)
        R = 0.17
        k.ball((0, 0, 0), R, SMOKE, parent=pv, segs=20)
        k.ball((-0.55 * R, 0.0, -0.15 * R), 0.7 * R, SMOKE, parent=pv, segs=16)
        k.ball((0.5 * R, 0.05 * R, -0.2 * R), 0.6 * R, SMOKE, parent=pv, segs=16)
        p["puffs"].append(pv)
    return p


def _puffs(p, t, lift, view):
    body = p["body"]
    for i, pv in enumerate(p["puffs"]):
        u = (t + i / 3.0) % 1.0
        z = EX_TOP + 0.1 + 0.62 * u
        drift = 0.45 * u
        s = 0.06 + 0.13 * math.sin(min(1.0, u * 1.25) * math.pi * 0.5)
        if u > 0.75:
            s *= max(0.05, 1 - (u - 0.75) / 0.25 * 0.85)
        # drifts backwards (+y) as the tractor drives
        pv.location = (EX[0] - 0.08 * u, EX[1] + drift, z + lift)
        s /= 0.17
        pv.scale = (s, s, s * 0.85)


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    n = 6 if view == "back" else 4
    f = int(round(t * n))
    bc.set_vis(p["beacon_on"], f % 2 == 0)
    bc.set_vis(p["beacon_off"], f % 2 == 1)
    if view == "back":
        for w in p["big"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN
        for w in p["small"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN
        lift = 0.035 * abs(math.sin(t * math.tau))
        body.location.z = lift
        body.rotation_euler.y = 0.02 * math.sin(t * math.tau)
        body.scale = (1, 1, 1)
    else:
        for w in p["big"] + p["small"]:
            w.rotation_euler.x = 0
        s = math.sin(t * math.tau)
        lift = 0.03 * max(0, s)
        body.location.z = lift
        body.rotation_euler.y = 0
        body.scale = (1 + 0.015 * max(0, -s), 1, 1 + 0.025 * s)
        if f == 3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
    _puffs(p, t, lift, view)
