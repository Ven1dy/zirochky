"""Екскаватор 'Digger': chubby toy excavator - bright yellow rounded cab with a face in
the front window, short dark crawler tracks with moving tread bumps, a stubby arm with a
bucket held up in front, a hazard-striped counterweight with lights and an orange beacon."""
import math

import _big_common as bc
from mathutils import Vector

YEL = "#ffb81a"
DYEL = "#e69a00"
ORG = "#ff7a1a"
TRACK = "#454058"
CLEAT = "#6a6280"
BLACK = "#2d2838"
GREY = "#8d86a3"

TX = 0.68            # track x offset
TW = 0.36            # track width
TR = 0.3             # track end radius
TC = 0.7             # track end centre |y|
NB = 14              # tread bumps per track
PER = 4 * TC + 2 * math.pi * TR      # not exactly: straights are 2*TC each
PER = 2 * (2 * TC) + 2 * math.pi * TR
CABX = -0.27
CABY = -0.1
BASE = Vector((0.55, -0.55, 0.98))     # boom pivot (body local)
ELB = Vector((0, -0.55, 0.85))        # elbow relative to boom pivot
WRI = Vector((0, -0.5, -0.5))         # wrist relative to elbow


def _path(u):
    """Point on the track loop at arc length u -> (y, z, tangent angle)."""
    u %= PER
    s = 2 * TC
    a = math.pi * TR
    if u < s:
        return (-TC + u, TR - TR, 0.0)
    u -= s
    if u < a:
        al = -math.pi / 2 + u / TR
        return (TC + TR * math.cos(al), TR + TR * math.sin(al), al + math.pi / 2)
    u -= a
    if u < s:
        return (TC - u, 2 * TR, math.pi)
    u -= s
    al = math.pi / 2 + u / TR
    return (-TC + TR * math.cos(al), TR + TR * math.sin(al), al + math.pi / 2)


def _stripes(k, parent, w, h, loc, n=6):
    """Black diagonal hazard stripes on a +Y facing panel w x h centred at loc."""
    def clip(poly, axis, val, keep_less):
        out = []
        for i in range(len(poly)):
            a, b = poly[i], poly[(i + 1) % len(poly)]
            ina = (a[axis] <= val) if keep_less else (a[axis] >= val)
            inb = (b[axis] <= val) if keep_less else (b[axis] >= val)
            if ina:
                out.append(a)
            if ina != inb:
                t = (val - a[axis]) / (b[axis] - a[axis])
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        return out
    pitch = w / n
    for i in range(n):
        x0 = -w / 2 + i * pitch - h * 0.5
        poly = [(x0, -h / 2), (x0 + pitch / 2, -h / 2), (x0 + pitch / 2 + h, h / 2), (x0 + h, h / 2)]
        poly = clip(poly, 0, w / 2, True)
        if poly:
            poly = clip(poly, 0, -w / 2, False)
        if len(poly) >= 3:
            bc.prism(k, poly, 0.02, BLACK, loc, facing=(0, 1, 0), parent=parent, line=False,
                     name="stripe")


def build(k):
    p = {}
    ground = k.pivot("ground", (0, 0, 0))
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- crawler tracks -----------------------------------------------------
    p["bumps"] = []
    p["rollers"] = []
    for sx in (-1, 1):
        x = sx * TX
        k.box((x, 0, TR), (TW * 0.9, 2 * TC, 2 * TR * 0.86), TRACK, bevel=0.1, parent=ground)
        for sy in (-1, 1):
            k.cyl((x, sy * TC, TR), TR * 0.9, TW * 0.9, TRACK, axis="X", bevel=0.05,
                  parent=ground)
        for i in range(NB):
            o = k.box((0, 0, 0), (TW * 1.04, 0.13, 0.075), CLEAT, bevel=0.025, parent=ground)
            p["bumps"].append((o, x, i))
        # rollers on the outer face
        ox = x + sx * (TW * 0.45 + 0.01)
        for j, yy in enumerate((-TC, 0.0, TC)):
            r = 0.2 if j != 1 else 0.15
            pv = k.pivot("roller", (ox, yy, TR), ground)
            k.cyl((0, 0, 0), r, 0.05, YEL, axis="X", bevel=0.015, parent=pv)
            k.box((sx * 0.03, 0, 0), (0.04, r * 1.5, r * 0.34), DYEL, bevel=0.01, parent=pv)
            k.box((sx * 0.03, 0, 0), (0.04, r * 0.34, r * 1.5), DYEL, bevel=0.01, parent=pv)
            k.ball((sx * 0.05, 0, 0), (0.04, r * 0.3, r * 0.3), bc.CHROME, parent=pv, segs=12)
            p["rollers"].append(pv)

    # --- chassis ------------------------------------------------------------
    k.box((0, 0.05, 0.72), (1.2, 1.5, 0.32), YEL, bevel=0.14, parent=body)
    k.box((0, 0.05, 0.58), (1.28, 1.6, 0.1), BLACK, bevel=0.04, parent=body)     # turntable ring
    # --- cab ----------------------------------------------------------------
    cy = CABY
    k.box((CABX, cy, 1.32), (0.88, 0.92, 0.74), YEL, bevel=0.26, parent=body)
    bc.glass(k, (CABX, cy - 0.45, 1.38), 0.7, 0.5, facing=(0, -1, 0), parent=body, depth=0.05,
             shine=False, bevel=0.1)
    bc.glass(k, (CABX, cy + 0.45, 1.38), 0.7, 0.5, facing=(0, 1, 0), parent=body, depth=0.05,
             bevel=0.1)
    bc.glass(k, (CABX - 0.44, cy, 1.38), 0.6, 0.5, facing=(-1, 0, 0), parent=body, depth=0.05,
             bevel=0.1)
    k.box((CABX, cy, 1.72), (0.98, 1.0, 0.11), DYEL, bevel=0.05, parent=body)    # roof
    # face
    fy = cy - 0.49
    p["eyes"] = [k.eye((CABX + s * 0.19, fy, 1.45), 0.15, parent=body, look=(0.5, 0.05))
                 for s in (-1, 1)]
    bc.smile_line(k, (CABX, fy - 0.02, 1.2), 0.3, parent=body, thick=0.022)
    for s in (-1, 1):
        k.blush((CABX + s * 0.34, fy - 0.01, 1.27), 0.065, parent=body)
    # beacon
    bx, by = CABX - 0.3, cy + 0.2
    k.cyl((bx, by, 1.79), 0.09, 0.05, BLACK, axis="Z", bevel=0.01, parent=body)
    p["beacon_on"] = [k.ball((bx, by, 1.89), (0.1, 0.1, 0.12), k.flat("#ff9a1a"), parent=body,
                             segs=16)]
    p["beacon_off"] = [k.ball((bx, by, 1.89), (0.1, 0.1, 0.12), k.mat("#d9650a"), parent=body,
                              segs=16)]
    # head lamps on the cab roof front
    for s in (-1, 1):
        bc.round_light(k, (CABX + s * 0.34, cy - 0.5, 1.64), 0.06, "#fff6c2", facing=(0, -1, 0),
                       parent=body)

    # --- counterweight / rear ----------------------------------------------
    ry = 0.95
    k.box((0, ry - 0.05, 0.98), (1.24, 0.46, 0.7), DYEL, bevel=0.2, parent=body)
    _stripes(k, body, 0.96, 0.34, (0, ry + 0.19, 0.84), n=8)
    for s in (-1, 1):
        bc.round_light(k, (s * 0.5, ry + 0.17, 1.12), 0.075, "#ff3b4a", facing=(0, 1, 0),
                       parent=body)
    k.cyl((0.32, ry - 0.1, 1.38), 0.05, 0.4, BLACK, axis="Z", bevel=0.02, parent=body)  # exhaust
    k.cyl((0.32, ry - 0.1, 1.6), 0.07, 0.07, bc.CHROME, axis="Z", bevel=0.02, parent=body)

    # --- arm ---------------------------------------------------------------
    boom = k.pivot("boom", BASE, body)
    p["boom"] = boom
    k.box((0, 0.0, 0.0), (0.3, 0.3, 0.3), DYEL, bevel=0.1, parent=body).location = BASE
    k.capsule((0, 0, 0), ELB, 0.1, YEL, parent=boom)
    k.capsule((0.0, -0.05, 0.12), ELB + Vector((0, 0.1, -0.2)), 0.045, bc.CHROME, parent=boom,
              line=False).location.x = 0.0
    stick = k.pivot("stick", ELB, boom)
    p["stick"] = stick
    k.ball((0, 0, 0), 0.14, DYEL, parent=stick)
    k.capsule((0, 0, 0), WRI, 0.085, YEL, parent=stick)
    bucket = k.pivot("bucket", WRI, stick)
    p["bucket"] = bucket
    k.ball((0, 0, 0), 0.09, DYEL, parent=bucket)
    k.box((0, -0.14, -0.1), (0.46, 0.34, 0.3), ORG, bevel=0.1, parent=bucket)
    k.box((0, -0.3, -0.02), (0.46, 0.06, 0.08), ORG, bevel=0.02, parent=bucket)
    for s in (-1, 0, 1):
        k.cone((s * 0.15, -0.34, -0.24), 0.045, 0.012, 0.12, bc.CHROME, axis="Z", parent=bucket)
    return p


def _arm(p, a, b, c):
    p["boom"].rotation_euler.x = a
    p["stick"].rotation_euler.x = b
    p["bucket"].rotation_euler.x = c


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    n = 6 if view == "back" else 4
    f = int(round(t * n))
    tau = t * math.tau
    on = f % 2 == 0
    bc.set_vis(p["beacon_on"], on)
    bc.set_vis(p["beacon_off"], not on)
    for o in p["beacon_on"] + p["beacon_off"]:
        o.scale = (1.15, 1.15, 1.15) if on else (0.9, 0.9, 0.9)
    if view == "back":
        shift = t * (PER / NB)
        body.location = (0.012 * math.sin(tau * 2), 0, 0.02 * abs(math.sin(tau * 3)))
        body.rotation_euler.y = 0.015 * math.sin(tau * 2)
        _arm(p, -0.05 + 0.05 * math.sin(tau), 0.1 * math.sin(tau * 2), 0.12 * math.sin(tau * 3))
        spin = -t * math.radians(120)
    else:
        shift = 0.0
        s = math.sin(tau)
        body.location = (0, 0, 0.012 * max(0, s))
        body.rotation_euler.y = 0
        # arm lifts, bucket waves
        _arm(p, 0.02 + 0.04 * s, 0.05 + 0.12 * s, 0.15 + 0.55 * math.sin(tau + 0.6))
        spin = 0.0
        if f == 3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
    for pv in p["rollers"]:
        pv.rotation_euler.x = spin
    for o, x, i in p["bumps"]:
        y, z, ph = _path(i * PER / NB + shift)
        o.location = (x, y, z)
        o.rotation_euler = (ph, 0, 0)
