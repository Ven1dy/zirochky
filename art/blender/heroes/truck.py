"""Truck 'Вантажівка': chunky blue toy dump truck carrying a heap of colourful
toy blocks, a big star on the tailgate."""
import math

import _big_common as bc

BLUE = "#4aa3df"
DBLUE = "#2f7fc0"
WHITE = "#ffffff"
YEL = "#ffd23f"
BAND = "#4a3d63"
BLOCKS = ["#ff4d5a", "#ffd23f", "#3cb44a", "#ff9f1c", "#7d5cff", "#ff6fb5", "#3fd0c9"]


def _light(hexstr, a=0.45):
    h = hexstr.lstrip("#")
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    return "#%02x%02x%02x" % tuple(int(v + (255 - v) * a) for v in c)


def block(k, loc, s, col, rot, parent, kind="cube"):
    pv = k.pivot("block", loc, parent)
    pv.rotation_euler = rot
    lt = _light(col)
    if kind == "cube":
        k.box((0, 0, 0), (s, s, s), col, bevel=s * 0.16, parent=pv)
        # lighter inset panel on the visible faces (toy block look)
        for f in ((0, 0, 1), (0, -1, 0), (0, 1, 0), (1, 0, 0), (-1, 0, 0)):
            c = (f[0] * s * 0.5, f[1] * s * 0.5, f[2] * s * 0.5)
            r = s * 0.3
            pts = [(-r, -r), (r, -r), (r, r), (-r, r)]
            bc.prism(k, pts, 0.025, lt, c, facing=f, parent=pv, line=False, unshaded=False)
    elif kind == "cyl":
        k.cyl((0, 0, 0), s * 0.5, s * 0.9, col, axis="Z", bevel=s * 0.1, parent=pv)
        k.cyl((0, 0, s * 0.45), s * 0.26, 0.04, lt, axis="Z", bevel=0.01, parent=pv, line=False)
    elif kind == "roof":
        pts = [(-s * 0.55, -s * 0.35), (s * 0.55, -s * 0.35), (0, s * 0.45)]
        bc.prism(k, pts, s * 0.8, col, (0, 0, 0), facing=(0, -1, 0), parent=pv, unshaded=False)
    elif kind == "ball":
        k.ball((0, 0, 0), s * 0.5, col, parent=pv)
        k.torus((0, 0, 0), s * 0.5, s * 0.06, WHITE, axis="Y", parent=pv, line=False)
        k.torus((0, 0, 0), s * 0.5, s * 0.06, WHITE, axis="X", parent=pv, line=False)
    elif kind == "star":
        bc.star(k, (0, 0, 0), s * 0.6, col, facing=(0, -1, 0), parent=pv, depth=s * 0.25)
    return pv


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- chassis + cab ------------------------------------------------------
    k.box((0, 0.1, 0.45), (1.4, 2.5, 0.3), BAND, bevel=0.1, parent=body)
    k.box((0, -0.92, 0.96), (1.62, 0.92, 1.22), BLUE, bevel=0.3, parent=body)           # cab
    k.box((0, -0.92, 1.56), (1.2, 0.6, 0.06), WHITE, bevel=0.03, parent=body)            # roof cap
    for x in (-0.36, -0.12, 0.12, 0.36):
        k.ball((x, -1.2, 1.55), 0.05, "#ffb000", parent=body, segs=16)                  # roof lights
    for sx in (-1, 1):
        bc.glass(k, (sx * 0.815, -0.95, 1.25), 0.5, 0.38, facing=(sx, 0, 0), parent=body,
                 depth=0.04)
        bc.star(k, (sx * 0.82, -0.95, 0.8), 0.13, YEL, facing=(sx, 0, 0), parent=body)
        bc.mirror(k, (sx * 0.98, -1.2, 1.2), sx, parent=body)
        # exhaust stacks behind the cab
        k.cyl((sx * 0.62, -0.42, 1.25), 0.06, 0.9, bc.CHROME, axis="Z", bevel=0.02, parent=body)
        k.cyl((sx * 0.62, -0.42, 1.72), 0.075, 0.06, BAND, axis="Z", bevel=0.02, parent=body)
        # side step under the cab door
        k.box((sx * 0.8, -0.95, 0.42), (0.12, 0.5, 0.06), bc.CHROME, bevel=0.02, parent=body)

    # front face
    fy = -1.38
    bc.glass(k, (0, fy, 1.22), 1.3, 0.46, facing=(0, -1, 0), parent=body, depth=0.06,
             shine=False)
    p["eyes"] = bc.face(k, body, (-0.3, fy - 0.04, 1.22), (0.3, fy - 0.04, 1.22), 0.2,
                        mouth_loc=(0, fy - 0.04, 0.68), mouth_w=0.38,
                        blush=[(-0.42, fy - 0.06, 0.8), (0.42, fy - 0.06, 0.8)],
                        blush_size=0.09, brows=False)
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.56, fy, 0.66), 0.11, "#fff6c2", facing=(0, -1, 0), parent=body)
    k.box((0, fy - 0.06, 0.38), (1.56, 0.16, 0.16), bc.CHROME, bevel=0.07, parent=body)
    bc.plate(k, (0, fy - 0.15, 0.38), facing=(0, -1, 0), parent=body, w=0.26, h=0.11,
             star_color=BLUE)

    # --- dump bed -----------------------------------------------------------
    bed = k.pivot("bed", (0, 0, 0), body)
    k.box((0, 0.48, 0.66), (1.62, 1.78, 0.14), DBLUE, bevel=0.05, parent=bed)            # floor
    for sx in (-1, 1):
        k.box((sx * 0.76, 0.48, 0.97), (0.1, 1.78, 0.62), BLUE, bevel=0.045, parent=bed)
        k.box((sx * 0.76, 0.48, 1.29), (0.16, 1.82, 0.08), WHITE, bevel=0.035, parent=bed)
        # side stripe
        k.box((sx * 0.815, 0.48, 0.78), (0.02, 1.6, 0.07), YEL, bevel=0.01, parent=bed,
              line=False)
        for y in (0.08, 0.48, 0.88):
            bc.star(k, (sx * 0.82, y, 1.02), 0.12, WHITE if y != 0.48 else YEL,
                    facing=(sx, 0, 0), parent=bed, depth=0.02)
    k.box((0, -0.38, 1.04), (1.62, 0.1, 0.78), BLUE, bevel=0.045, parent=bed)             # bulkhead
    k.box((0, -0.38, 1.44), (1.66, 0.18, 0.08), WHITE, bevel=0.035, parent=bed)
    k.box((0, -0.5, 1.47), (1.2, 0.3, 0.06), BLUE, bevel=0.03, parent=bed)                # cab guard
    ry = 1.34
    k.box((0, ry, 0.97), (1.62, 0.1, 0.62), BLUE, bevel=0.045, parent=bed)                # tailgate
    k.box((0, ry, 1.29), (1.66, 0.16, 0.08), WHITE, bevel=0.035, parent=bed)
    bc.prism(k, bc.ellipse_pts(0.27, 0.27, 28), 0.03, WHITE, (0, ry + 0.06, 0.98),
             facing=(0, 1, 0), parent=bed, unshaded=False)
    bc.star(k, (0, ry + 0.085, 0.98), 0.24, YEL, facing=(0, 1, 0), parent=bed, depth=0.04)
    for sx in (-1, 1):
        k.cyl((sx * 0.6, ry + 0.06, 0.7), 0.04, 0.14, BAND, axis="X", bevel=0.01, parent=bed)

    # the heap of toy blocks
    blocks = []
    S = 0.42
    specs = [
        ((-0.43, 1.02, 1.0), S, 0, (0, 0, 0.12), "cube"),
        ((0.0, 1.04, 1.0), S, 1, (0, 0, -0.1), "cube"),
        ((0.43, 1.0, 1.0), S, 2, (0, 0, 0.2), "cube"),
        ((-0.43, 0.52, 1.0), S, 4, (0, 0, -0.15), "cube"),
        ((0.43, 0.52, 1.0), S, 3, (0, 0, 0.1), "cube"),
        ((-0.4, 0.0, 1.0), S, 6, (0, 0, 0.05), "cube"),
        ((0.4, 0.0, 1.0), S, 5, (0, 0, -0.1), "cube"),
        ((0.0, 0.3, 1.0), S, 0, (0, 0, 0.0), "cube"),
        ((-0.22, 0.8, 1.43), S, 5, (0, 0, 0.35), "cube"),
        ((0.24, 0.78, 1.43), S, 6, (0, 0, -0.25), "cube"),
        ((0.0, 0.2, 1.42), 0.4, 3, (0, 0, 0.0), "roof"),
        ((0.02, 0.62, 1.8), 0.36, 0, (0, 0, 0.6), "ball"),
        ((-0.32, 0.32, 1.38), 0.34, 1, (0, 0, 0.0), "star"),
    ]
    ballcols = ["#ff4d5a"]
    for loc, s, ci, rot, kind in specs:
        col = BLOCKS[ci]
        blocks.append(block(k, loc, s, col, rot, bed, kind))
    p["blocks"] = blocks
    p["block_base"] = [tuple(b.location) for b in blocks]

    # rear: lights, bumper, plate, mud flaps
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.58, ry + 0.02, 0.44), 0.09, "#ff3b4a", facing=(0, 1, 0),
                       parent=body)
        k.box((sx * 0.74, 1.12, 0.3), (0.36, 0.04, 0.34), BAND, bevel=0.03, parent=body)
        bc.star(k, (sx * 0.74, 1.145, 0.3), 0.08, WHITE, facing=(0, 1, 0), parent=body,
                depth=0.015, line=False)
    k.box((0, ry + 0.05, 0.36), (1.0, 0.14, 0.14), bc.CHROME, bevel=0.06, parent=body)
    bc.plate(k, (0, ry + 0.13, 0.38), facing=(0, 1, 0), parent=body, w=0.28, h=0.13,
             star_color=BLUE)

    p["wheels"] = [bc.wheel(k, (sx * 0.74, y, 0.38), 0.38, 0.38, hub=YEL, ring=WHITE)
                   for sx in (-1, 1) for y in (-0.9, 0.78)]
    return p


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    # blocks jiggle a little (each with its own phase)
    for i, (b, base) in enumerate(zip(p["blocks"], p["block_base"])):
        ph = t * math.tau + i * 1.7
        b.location = (base[0], base[1], base[2] + 0.025 * max(0.0, math.sin(ph)))
    if view == "back":
        for w in p["wheels"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN
        body.location.z = 0.035 * abs(math.sin(t * math.tau))
        body.rotation_euler.y = 0.015 * math.sin(t * math.tau)
        body.scale = (1, 1, 1)
    else:
        for w in p["wheels"]:
            w.rotation_euler.x = 0
        s = math.sin(t * math.tau)
        body.location.z = 0.03 * max(0, s)
        body.rotation_euler.y = 0
        body.scale = (1 + 0.015 * max(0, -s), 1, 1 + 0.025 * s)
        if abs(t - 0.75) < 1e-3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
