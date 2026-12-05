"""Морозиво (ice-cream van): pastel pink van with a giant ice-cream cone on the roof,
striped awning over the serving window, sprinkles, eyes in the windshield and a heart on
the rear doors. Wheels spin, the cone and cherry wobble, front view bounces and blinks."""
import math
import random

import _big_common as bc

PINK = "#ff9ecf"
PINK_D = "#ff7fb8"
MINT = "#9ef0d0"
CREAM = "#fff3d6"
WAFFLE = "#e8b05a"
WAFFLE_D = "#c98a3a"
CHERRY = "#ff3b4a"
SPR = ["#ffd23f", "#6ec6ff", "#9ef0d0", "#ffffff", "#b58cff"]
RED = "#ff3b4a"
AMBER = "#ffcf33"


def heart_pts(s):
    pts = []
    for i in range(32):
        t = -math.tau * i / 32
        x = 16 * math.sin(t) ** 3
        z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x * s / 17.0, (z - 2) * s / 17.0))
    return pts


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- van body -----------------------------------------------------------
    k.box((0, 0.2, 0.46), (1.4, 2.1, 0.22), "#4a3d63", bevel=0.08, parent=body)          # chassis
    k.box((0, 0.2, 0.97), (1.5, 2.16, 1.0), PINK, bevel=0.26, parent=body)               # box
    k.box((0, 0.2, 1.47), (1.0, 1.6, 0.07), MINT, bevel=0.03, parent=body)               # roof pad
    # mint belt line on the sides, behind/under windows
    for sx in (-1, 1):
        k.box((sx * 0.745, 0.2, 0.66), (0.04, 2.0, 0.07), MINT, bevel=0.02, parent=body)

    # --- front --------------------------------------------------------------
    bc.glass(k, (0, -0.88, 1.13), 1.26, 0.42, facing=(0, -1, 0), parent=body, depth=0.06,
             shine=False)
    p["eyes"] = bc.face(k, body, (-0.3, -0.93, 1.13), (0.3, -0.93, 1.13), 0.19,
                        mouth_loc=(0, -1.13, 0.68), mouth_w=0.36,
                        blush=[(-0.5, -1.0, 0.82), (0.5, -1.0, 0.82)], blush_size=0.09,
                        brows=False)
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.52, -1.0, 0.62), 0.1, "#fff6c2", facing=(0, -1, 0), parent=body)
    k.box((0, -1.06, 0.4), (1.46, 0.14, 0.14), bc.CHROME, bevel=0.07, parent=body)
    bc.plate(k, (0, -1.13, 0.41), facing=(0, -1, 0), parent=body, w=0.26, h=0.11,
             star_color="#ff6fae")

    # --- side serving window + awning ----------------------------------------
    for sx in (-1, 1):
        x = sx * 0.76
        bc.glass(k, (x, 0.3, 1.0), 0.8, 0.36, facing=(sx, 0, 0), parent=body, depth=0.05,
                 shine=(sx > 0))
        k.box((sx * 0.84, 0.3, 0.8), (0.2, 0.9, 0.05), CREAM, bevel=0.02, parent=body)   # counter
        for i in range(7):
            y = 0.3 + (i - 3) * 0.135
            a = k.box((sx * 0.87, y, 1.27), (0.28, 0.135, 0.05), MINT if i % 2 else "#ffffff",
                      bevel=0.02, parent=body)
            a.rotation_euler.y = sx * 0.5
        # scalloped front edge
        for i in range(7):
            y = 0.3 + (i - 3) * 0.135
            k.ball((sx * 0.98, y, 1.18), 0.06, MINT if i % 2 else "#ffffff", parent=body, segs=14)
        # stray window-side mirror
        bc.mirror(k, (sx * 0.9, -0.75, 1.1), sx, parent=body, color=PINK_D, stalk_color=PINK_D)

    # sprinkles on the sides, behind the window and on the hood front
    rnd = random.Random(5)
    for sx in (-1, 1):
        for _ in range(16):
            y = rnd.uniform(-0.7, 0.9)
            z = rnd.uniform(0.74, 1.4) if abs(y - 0.3) > 0.5 else rnd.uniform(0.74, 0.84)
            if abs(y - 0.3) < 0.5 and z > 0.9:
                continue
            s = k.ball((sx * 0.752, y, z), (0.012, 0.05, 0.016), k.flat(rnd.choice(SPR)),
                       parent=body, line=False, segs=10)
            s.rotation_euler.x = rnd.uniform(0, math.pi)

    # --- rear ---------------------------------------------------------------
    ry = 1.28
    for sx in (-1, 1):
        k.box((sx * 0.3, ry + 0.01, 0.97), (0.56, 0.04, 0.88), "#ffb6dc", bevel=0.05,
              parent=body)
    k.box((0, ry + 0.035, 0.97), (0.02, 0.02, 0.88), PINK_D, bevel=0.0, parent=body, line=False)
    bc.prism(k, heart_pts(0.36), 0.03, "#ffffff", (0, ry + 0.06, 1.0), facing=(0, 1, 0),
             parent=body, line=True, name="heart")
    bc.prism(k, heart_pts(0.26), 0.03, "#ff5fa3", (0, ry + 0.085, 1.0), facing=(0, 1, 0),
             parent=body, line=False, name="heart2")
    for sx in (-1, 1):
        k.ball((sx * 0.07, ry + 0.07, 0.96), 0.03, "#ffffff", parent=body, segs=10)
        bc.round_light(k, (sx * 0.58, ry + 0.02, 0.7), 0.09, RED, facing=(0, 1, 0), parent=body)
        bc.round_light(k, (sx * 0.58, ry + 0.02, 1.2), 0.07, AMBER, facing=(0, 1, 0), parent=body)
    k.box((0, ry + 0.07, 0.4), (1.46, 0.14, 0.14), bc.CHROME, bevel=0.07, parent=body)
    bc.plate(k, (0, ry + 0.04, 0.6), facing=(0, 1, 0), parent=body, w=0.28, h=0.13,
             star_color="#ff6fae")
    # little bell on the rear door roof edge
    bell = k.pivot("bell", (0, ry - 0.02, 1.45), body)
    k.cone((0, 0, 0.08), 0.1, 0.03, 0.14, "#ffd23f", parent=bell, segs=20)
    k.ball((0, 0, 0.0), 0.035, "#ffd23f", parent=bell, segs=12)
    p["bell"] = bell

    # --- roof ice-cream -----------------------------------------------------
    cone_p = k.pivot("cone", (0, 0.25, 1.5), body)
    p["cone"] = cone_p
    cone_p.scale = (0.82, 0.82, 0.82)
    k.cone((0, 0, 0.2), 0.05, 0.27, 0.4, WAFFLE, parent=cone_p, segs=24)
    for z, r in ((0.12, 0.13), (0.24, 0.2)):                      # waffle ribs
        k.torus((0, 0, z), r, 0.018, WAFFLE_D, parent=cone_p, line=False)
    k.torus((0, 0, 0.4), 0.27, 0.03, WAFFLE_D, parent=cone_p)
    k.ball((0, 0, 0.58), 0.3, MINT, parent=cone_p)
    k.torus((0, 0, 0.5), 0.3, 0.035, "#ffffff", parent=cone_p, line=False)
    for a in (0.3, 1.9, 3.6, 5.0):                                # drips
        k.ball((math.cos(a) * 0.29, math.sin(a) * 0.29, 0.46), 0.05, MINT, parent=cone_p,
               segs=12, line=False)
    k.ball((0, 0, 0.8), 0.25, PINK_D, parent=cone_p)
    k.ball((0, 0, 0.99), 0.18, "#fff3d6", parent=cone_p)
    for _ in range(14):                                          # sprinkles on scoops
        a = rnd.uniform(0, math.tau)
        zz = rnd.choice((0.6, 0.82))
        rr = 0.3 if zz < 0.7 else 0.25
        cz = rnd.uniform(-0.1, 0.12)
        rr2 = math.sqrt(max(rr * rr - cz * cz, 0.0001)) + 0.005
        s = k.ball((math.cos(a) * rr2, math.sin(a) * rr2, zz + cz), 0.022, k.flat(rnd.choice(SPR)),
                   parent=cone_p, line=False, segs=8)
    cherry = k.pivot("cherry", (0, 0, 1.12), cone_p)
    p["cherry"] = cherry
    k.ball((0, 0, 0.07), 0.095, CHERRY, parent=cherry)
    k.capsule((0, 0, 0.12), (0.05, 0, 0.27), 0.012, "#3f8f3a", parent=cherry, line=False)

    # --- wheels -------------------------------------------------------------
    p["wheels"] = [bc.wheel(k, (sx * 0.72, y, 0.36), 0.36, 0.34, hub=MINT)
                   for sx in (-1, 1) for y in (-0.5, 0.85)]
    return p


def pose(k, p, view, t):
    body = p["body"]
    s = math.sin(t * math.tau)
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    bc.set_vis(bc.descendants(p["bell"]), view == "back")
    if view == "back":
        for w in p["wheels"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN
        body.location.z = 0.035 * abs(s)
        body.rotation_euler.y = 0.015 * s
        body.scale = (1, 1, 1)
        p["cone"].rotation_euler = (0.04 * math.cos(t * math.tau), 0.09 * s, 0)
        p["cherry"].rotation_euler = (0.25 * math.sin(t * math.tau * 2 + 1.0), 0.0, 0)
        p["bell"].rotation_euler.y = 0.4 * math.sin(t * math.tau * 2)
    else:
        for w in p["wheels"]:
            w.rotation_euler.x = 0
        body.location.z = 0.03 * max(0, s)
        body.rotation_euler.y = 0
        body.scale = (1 + 0.015 * min(0, s) * -1, 1, 1 + 0.025 * s)
        p["cone"].rotation_euler = (0.03 * math.cos(t * math.tau), 0.1 * s, 0)
        p["cherry"].rotation_euler = (0.3 * math.sin(t * math.tau + 1.0), 0, 0)
        p["bell"].rotation_euler.y = 0.3 * s
        if abs(t - 0.75) < 1e-3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
