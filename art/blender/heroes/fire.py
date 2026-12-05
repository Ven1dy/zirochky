"""Fire truck 'Пожежна': red cab-over fire engine with a white ladder on top,
flashing light bar, hose reel on the back, white/yellow stripes."""
import math

import _big_common as bc

RED = "#e23b3b"
DRED = "#b82a35"
WHITE = "#ffffff"
YEL = "#ffd23f"
GREY = "#d9dce8"
BAND = "#4a3d63"


def beacon(k, loc, r, on_col, off_col, parent):
    """Dome lamp with an 'on' version (bright + glow) and an 'off' version."""
    base = k.cyl((loc[0], loc[1], loc[2] - r * 0.25), r * 1.1, r * 0.5, BAND, axis="Z",
                 bevel=0.02, parent=parent)
    on = [k.ball(loc, (r, r, r * 1.1), k.flat(on_col), parent=parent, segs=20),
          k.ball((loc[0] - r * 0.3, loc[1] - r * 0.3, loc[2] + r * 0.45), r * 0.28,
                 k.flat(WHITE), parent=parent, line=False, segs=10)]
    # little light rays around the lit lamp
    for i in range(6):
        a = i * math.tau / 6
        d = (math.cos(a), math.sin(a) * 0.35, math.sin(a))
        on.append(k.capsule((loc[0] + d[0] * r * 1.45, loc[1] + d[1] * r * 1.45, loc[2] + d[2] * r * 1.45),
                            (loc[0] + d[0] * r * 2.0, loc[1] + d[1] * r * 2.0, loc[2] + d[2] * r * 2.0),
                            r * 0.12, k.flat(_tint(on_col, 0.35)), parent=parent, line=False))
    off = [k.ball(loc, (r, r, r * 1.1), off_col, parent=parent, segs=20)]
    return on, off


def _tint(hexstr, a=0.55):
    h = hexstr.lstrip("#")
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    c = [int(v + (255 - v) * a) for v in c]
    return "#%02x%02x%02x" % tuple(c)


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- main shapes -------------------------------------------------------
    k.box((0, 0.0, 0.45), (1.46, 2.6, 0.3), BAND, bevel=0.1, parent=body)              # chassis
    k.box((0, -0.93, 0.98), (1.62, 0.92, 1.26), RED, bevel=0.24, parent=body)          # cab
    k.box((0, 0.42, 0.83), (1.62, 1.82, 0.98), RED, bevel=0.2, parent=body)            # body
    k.box((0, 0.42, 1.33), (1.4, 1.6, 0.06), DRED, bevel=0.03, parent=body)            # deck
    # hose bed: folded yellow hose either side of the ladder
    for sx in (-1, 1):
        for i in range(3):
            x = sx * (0.4 + i * 0.1)
            k.capsule((x, -0.3, 1.41), (x, 0.75, 1.41), 0.05, YEL, parent=body)
    # white + yellow stripes all around
    for sx in (-1, 1):
        k.box((sx * 0.815, 0.0, 0.62), (0.03, 2.5, 0.1), WHITE, bevel=0.02, parent=body)
        k.box((sx * 0.82, 0.0, 0.53), (0.03, 2.5, 0.05), YEL, bevel=0.015, parent=body,
              line=False)
        # roller-door compartments on the body side
        for y in (-0.15, 0.42, 0.99):
            k.box((sx * 0.815, y, 0.98), (0.03, 0.48, 0.48), GREY, bevel=0.04, parent=body)
            for z in (0.84, 0.93, 1.02, 1.11):
                k.box((sx * 0.83, y, z), (0.01, 0.4, 0.018), "#a9a6bd", bevel=0.0,
                      parent=body, line=False)
            k.box((sx * 0.835, y, 0.8), (0.02, 0.14, 0.03), BAND, bevel=0.01, parent=body,
                  line=False)
        # cab side window + door star
        bc.glass(k, (sx * 0.815, -1.0, 1.3), 0.5, 0.36, facing=(sx, 0, 0), parent=body,
                 depth=0.04)
        bc.star(k, (sx * 0.82, -0.98, 0.88), 0.13, YEL, facing=(sx, 0, 0), parent=body)
        bc.mirror(k, (sx * 0.98, -1.25, 1.28), sx, parent=body)
        # rear beacons on the body corners
    p["blink_a"], p["blink_b"] = [], []          # alternate sets
    p["dark_a"], p["dark_b"] = [], []

    # light bar on the cab roof
    k.box((0, -0.95, 1.65), (1.0, 0.3, 0.1), BAND, bevel=0.04, parent=body)
    for i, x in enumerate((-0.32, -0.11, 0.11, 0.32)):
        on_col = "#ff2d3d" if x < 0 else "#3d8bff"
        off = DRED if x < 0 else "#2d4f9e"
        on, offs = beacon(k, (x, -0.95, 1.78), 0.09, on_col, k.mat(off), body)
        (p["blink_a"] if x < 0 else p["blink_b"]).extend(on)
        (p["dark_a"] if x < 0 else p["dark_b"]).extend(offs)
    # rear corner beacons
    for sx in (-1, 1):
        on_col = "#ff2d3d" if sx < 0 else "#3d8bff"
        off = DRED if sx < 0 else "#2d4f9e"
        on, offs = beacon(k, (sx * 0.62, 1.22, 1.44), 0.085, on_col, k.mat(off), body)
        (p["blink_b"] if sx < 0 else p["blink_a"]).extend(on)
        (p["dark_b"] if sx < 0 else p["dark_a"]).extend(offs)

    # --- ladder on top ------------------------------------------------------
    lad = k.pivot("ladder", (0, 0, 0), body)
    k.cyl((0, 0.98, 1.42), 0.2, 0.14, "#c9cde0", axis="Z", bevel=0.03, parent=lad)    # turntable
    k.box((0, 0.98, 1.52), (0.32, 0.3, 0.12), RED, bevel=0.05, parent=lad)
    k.box((0, -1.05, 1.78), (0.08, 0.1, 0.16), BAND, bevel=0.02, parent=lad)          # cradle
    zl = 1.62
    for sx in (-1, 1):
        k.box((sx * 0.27, 0.05, zl), (0.07, 2.55, 0.09), WHITE, bevel=0.03, parent=lad)
    for i in range(12):
        y = -1.18 + i * 0.21
        k.cyl((0, y, zl), 0.025, 0.54, "#c9cde0", axis="X", bevel=0.0, parent=lad, line=False)

    # --- front face ---------------------------------------------------------
    fy = -1.39
    bc.glass(k, (0, -1.39, 1.28), 1.34, 0.5, facing=(0, -1, 0), parent=body, depth=0.06,
             shine=False)
    p["eyes"] = bc.face(k, body, (-0.3, -1.43, 1.28), (0.3, -1.43, 1.28), 0.2,
                        mouth_loc=(0, -1.43, 0.7), mouth_w=0.36,
                        blush=[(-0.4, -1.45, 0.82), (0.4, -1.45, 0.82)], blush_size=0.09,
                        brows=False)
    k.box((0, fy - 0.01, 0.92), (1.42, 0.04, 0.08), WHITE, bevel=0.02, parent=body)
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.56, fy, 0.66), 0.11, "#fff6c2", facing=(0, -1, 0), parent=body)
    k.box((0, fy - 0.06, 0.38), (1.56, 0.16, 0.16), bc.CHROME, bevel=0.07, parent=body)
    bc.plate(k, (0, fy - 0.15, 0.38), facing=(0, -1, 0), parent=body, w=0.26, h=0.11,
             star_color=RED)

    # --- rear face ----------------------------------------------------------
    ry = 1.33
    # hose reel: red drum with coiled yellow hose
    reel = k.pivot("reel", (0, ry + 0.12, 1.02), body)
    for sx in (-1, 1):
        k.cyl((sx * 0.33, 0, 0), 0.21, 0.05, DRED, axis="X", bevel=0.015, parent=reel)
    k.cyl((0, 0, 0), 0.1, 0.62, GREY, axis="X", bevel=0.0, parent=reel)
    for i in range(6):
        x = -0.25 + i * 0.1
        k.torus((x, 0, 0), 0.13, 0.048, YEL, axis="X", parent=reel)
    k.capsule((-0.25, 0.02, -0.17), (-0.3, 0.06, -0.32), 0.045, YEL, parent=reel)
    k.cone((-0.31, 0.07, -0.4), 0.035, 0.06, 0.1, bc.CHROME, parent=reel)
    k.box((0, ry, 1.02), (1.0, 0.06, 0.5), BAND, bevel=0.04, parent=body)               # recess
    # stripes + chevron band
    k.box((0, ry + 0.01, 0.62), (1.42, 0.04, 0.1), WHITE, bevel=0.02, parent=body)
    k.box((0, ry + 0.015, 0.53), (1.42, 0.04, 0.05), YEL, bevel=0.015, parent=body, line=False)
    for sx in (-1, 1):
        bc.round_light(k, (sx * 0.6, ry, 0.84), 0.1, "#ff3b4a", facing=(0, 1, 0), parent=body)
        bc.round_light(k, (sx * 0.6, ry, 1.08), 0.075, "#ffb000", facing=(0, 1, 0), parent=body)
    # rear step bumper with yellow/red chevrons
    k.box((0, ry + 0.08, 0.38), (1.5, 0.22, 0.16), GREY, bevel=0.06, parent=body)
    for i in range(6):
        x = -0.55 + i * 0.22
        col = YEL if i % 2 == 0 else RED
        pts = [(-0.06, -0.06), (0.03, -0.06), (0.09, 0.06), (0.0, 0.06)]
        bc.prism(k, pts, 0.02, col, (x, ry + 0.2, 0.38), facing=(0, 1, 0), parent=body,
                 line=False, unshaded=False)
    bc.plate(k, (0, ry + 0.05, 0.72), facing=(0, 1, 0), parent=body, w=0.3, h=0.15,
             star_color=RED)

    # --- wheels -------------------------------------------------------------
    p["wheels"] = [bc.wheel(k, (sx * 0.74, y, 0.37), 0.37, 0.37, hub=YEL, ring=WHITE)
                   for sx in (-1, 1) for y in (-0.92, 0.82)]
    return p


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    n = 6 if view == "back" else 4
    f = int(round(t * n))
    a_on = f % 2 == 0
    bc.set_vis(p["blink_a"], a_on)
    bc.set_vis(p["dark_a"], not a_on)
    bc.set_vis(p["blink_b"], not a_on)
    bc.set_vis(p["dark_b"], a_on)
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
        if f == 3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
