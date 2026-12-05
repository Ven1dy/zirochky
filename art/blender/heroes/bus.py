"""Bus 'Автобус': chunky orange school bus with a short hood, passengers in the
windows, kids waving out of the back window."""
import math

import _big_common as bc

ORANGE = "#ff9f1c"
CREAM = "#fff3d6"
BAND = "#4a3d63"
RED = "#ff3b4a"
AMBER = "#ffcf33"
HAIRS = ["#6b3e26", "#ffcc4d", "#2f2a3d", "#c8562b", "#8a5a3b"]


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- main shapes -------------------------------------------------------
    k.box((0, 0.2, 0.44), (1.46, 2.3, 0.3), BAND, bevel=0.1, parent=body)            # chassis
    k.box((0, 0.25, 1.07), (1.62, 2.2, 1.42), ORANGE, bevel=0.24, parent=body)       # cabin box
    k.box((0, -1.0, 0.68), (1.38, 0.8, 0.62), ORANGE, bevel=0.24, parent=body)       # hood
    # roof cap + hatches + marker lights
    k.box((0, 0.25, 1.79), (0.98, 1.9, 0.08), "#ffb547", bevel=0.04, parent=body)
    for y in (-0.3, 0.8):
        k.box((0, y, 1.85), (0.5, 0.4, 0.08), CREAM, bevel=0.035, parent=body)
        bc.glass(k, (0, y, 1.89), 0.3, 0.22, facing=(0, 0, 1), parent=body, depth=0.03,
                 shine=False, bevel=0.015)
    # roof stripes
    for sx in (-1, 1):
        k.box((sx * 0.6, 0.25, 1.78), (0.06, 1.7, 0.04), CREAM, bevel=0.02, parent=body, line=False)
    for x in (-0.3, 0, 0.3):
        k.ball((x, -0.82, 1.78), 0.05, AMBER, parent=body, segs=16)
        k.ball((x, 1.33, 1.76), 0.05, RED, parent=body, segs=16)

    # side stripes (rub rails) and the dark window band
    for sx in (-1, 1):
        x = sx * 0.81
        for z in (0.63, 0.86):
            k.box((x, 0.25, z), (0.04, 2.0, 0.05), BAND, bevel=0.02, parent=body)
        k.box((x, 0.25, 1.4), (0.03, 2.02, 0.56), BAND, bevel=0.02, parent=body)
        hood_x = sx * 0.69
        k.box((hood_x, -1.0, 0.68), (0.03, 0.62, 0.05), BAND, bevel=0.02, parent=body, line=False)
        for i, y in enumerate((-0.52, -0.02, 0.48, 0.98)):
            xx = sx * 0.825
            bc.glass(k, (xx, y, 1.4), 0.4, 0.42, facing=(sx, 0, 0), parent=body, depth=0.04,
                     shine=(i % 2 == 0))
            if (i + (sx > 0)) % 2 == 0 or i == 3:
                hb = k.pivot("side_head", (0, 0, 0), body)
                p.setdefault("side_heads", []).append(hb)
                bc.head(k, (sx * 0.8, y, 1.38), 0.13, HAIRS[(i * 2 + (sx > 0)) % len(HAIRS)],
                        facing=(sx, 0, 0), parent=hb)
        bc.mirror(k, (sx * 0.98, -0.78, 1.32), sx, parent=body)
        # front fender headlights
        bc.round_light(k, (sx * 0.5, -1.41, 0.78), 0.11, "#fff6c2", facing=(0, -1, 0),
                       parent=body)

    # --- front face ---------------------------------------------------------
    bc.glass(k, (0, -0.86, 1.31), 1.36, 0.46, facing=(0, -1, 0), parent=body, depth=0.06,
             shine=False)
    k.box((0, -0.9, 1.31), (0.04, 0.02, 0.44), BAND, bevel=0.0, parent=body, line=False)
    p["eyes"] = bc.face(k, body, (-0.3, -0.9, 1.31), (0.3, -0.9, 1.31), 0.2,
                        mouth_loc=(0, -1.41, 0.6), mouth_w=0.4,
                        blush=[(-0.42, -0.93, 1.1), (0.42, -0.93, 1.1)], blush_size=0.09,
                        brows=False)
    # sign above windshield
    k.box((0, -0.86, 1.64), (0.7, 0.05, 0.13), BAND, bevel=0.03, parent=body)
    bc.star(k, (0, -0.89, 1.64), 0.055, AMBER, parent=body, line=False, depth=0.02)
    # bumper
    k.box((0, -1.43, 0.36), (1.5, 0.14, 0.15), bc.CHROME, bevel=0.07, parent=body)
    bc.plate(k, (0, -1.5, 0.37), facing=(0, -1, 0), parent=body, w=0.26, h=0.11)

    # --- rear face ----------------------------------------------------------
    ry = 1.35
    # emergency door (slightly raised panel)
    k.box((0, ry + 0.01, 0.98), (0.6, 0.04, 1.02), "#ffb347", bevel=0.05, parent=body)
    bc.glass(k, (0, ry + 0.03, 1.3), 0.44, 0.34, facing=(0, 1, 0), parent=body, depth=0.04)
    k.box((0, ry + 0.035, 0.97), (0.38, 0.03, 0.05), BAND, bevel=0.01, parent=body)      # handle bar
    bc.plate(k, (0, ry + 0.035, 0.72), facing=(0, 1, 0), parent=body, w=0.3, h=0.15,
             star_color=ORANGE)
    # rear side windows with kids looking back
    p["wave"] = []
    for sx in (-1, 1):
        bc.glass(k, (sx * 0.5, ry + 0.0, 1.31), 0.28, 0.36, facing=(0, 1, 0), parent=body,
                 depth=0.08, shine=False)
        hair = HAIRS[1] if sx < 0 else HAIRS[3]
        bc.head(k, (sx * 0.5, ry + 0.02, 1.27), 0.13, hair, facing=(0, 1, 0), parent=body)
        # tail lights (red + amber stacked)
        bc.round_light(k, (sx * 0.56, ry, 0.94), 0.085, AMBER, facing=(0, 1, 0), parent=body)
        bc.round_light(k, (sx * 0.56, ry, 0.72), 0.1, RED, facing=(0, 1, 0), parent=body)
    # a waving hand for the kid on the left window
    hand = k.pivot("hand", (-0.36, ry + 0.06, 1.24), body)
    k.capsule((0, 0, 0), (0, 0, 0.16), 0.035, ORANGE if False else "#ffd23f", parent=hand)
    k.ball((0, 0, 0.2), 0.05, bc.SKIN, parent=hand, segs=16)
    p["hand"] = hand
    # rear bumper + exhaust
    k.box((0, ry + 0.06, 0.4), (1.52, 0.14, 0.16), bc.CHROME, bevel=0.07, parent=body)
    k.cyl((0.48, ry + 0.06, 0.27), 0.05, 0.2, "#9a95ab", axis="Y", bevel=0.02, parent=body)

    # --- wheels -------------------------------------------------------------
    p["wheels"] = [bc.wheel(k, (sx * 0.74, y, 0.37), 0.37, 0.37, hub=RED)
                   for sx in (-1, 1) for y in (-0.92, 0.85)]
    return p


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    for hb in p["side_heads"]:
        bc.set_vis(bc.descendants(hb), view != "back")
    if view == "back":
        for w in p["wheels"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN
        body.location.z = 0.035 * abs(math.sin(t * math.tau))
        body.rotation_euler.y = 0.015 * math.sin(t * math.tau)
        body.scale = (1, 1, 1)
        p["hand"].rotation_euler.y = 0.5 * math.sin(t * math.tau * 2)
    else:
        for w in p["wheels"]:
            w.rotation_euler.x = 0
        s = math.sin(t * math.tau)
        body.location.z = 0.03 * max(0, s)
        body.rotation_euler.y = 0
        body.scale = (1 + 0.015 * min(0, s) * -1, 1, 1 + 0.025 * s)
        p["hand"].rotation_euler.y = 0
        if abs(t - 0.75) < 1e-3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
