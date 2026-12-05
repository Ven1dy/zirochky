"""Bike 'Велик': purple kid's bicycle with training wheels, a basket and grip
streamers, ridden by a little kid in a helmet whose legs pedal."""
import math

from mathutils import Vector

import _big_common as bc

PURPLE = "#7d5cff"
LPURPLE = "#a58cff"
SKIN = "#f7cfa6"
HELMET = "#ff4d6d"
SHIRT = "#ffd23f"
SHORTS = "#4aa3df"
SHOE = "#ff3b4a"
PACK = "#ff9f1c"
HAIR = "#8a4b2a"
WHITE = "#ffffff"
BAND = "#4a3d63"

BIKE_TURN = math.radians(180)    # wheel turn per back loop (4 spokes -> 30 deg/frame)
BB = Vector((0, 0.0, 0.42))      # bottom bracket (crank centre)
CRANK = 0.15
HIP_Y, HIP_Z = 0.25, 0.97
L1, L2 = 0.37, 0.38
LEG_X = 0.13
SC = 1.2                         # the whole bike + kid is built at 1/SC and scaled up


def bike_wheel(k, loc, parent):
    p = k.pivot("bwheel", loc, parent)
    k.torus((0, 0, 0), 0.34, 0.065, bc.TIRE, axis="X", parent=p)
    k.torus((0, 0, 0), 0.275, 0.022, WHITE, axis="X", parent=p)
    for i in range(4):
        a = i * math.pi / 2
        e = (0, -math.sin(a) * 0.27, math.cos(a) * 0.27)
        k.capsule((0, 0, 0), e, 0.028, SHIRT, parent=p)
    k.cyl((0, 0, 0), 0.07, 0.12, bc.CHROME, axis="X", bevel=0.02, parent=p)
    return p


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    body.scale = (SC, SC, SC)
    p["body"] = body
    F = Vector((0, -0.66, 0.4))
    R = Vector((0, 0.62, 0.4))
    H = Vector((0, -0.5, 0.9))
    S = Vector((0, 0.26, 0.86))

    p["wheels"] = [bike_wheel(k, F, body), bike_wheel(k, R, body)]

    # --- frame ---------------------------------------------------------------
    r = 0.05
    k.capsule(H, BB, r, PURPLE, parent=body)                                   # down tube
    k.capsule(BB, S, r, PURPLE, parent=body)                                   # seat tube
    k.capsule(H + Vector((0, 0.02, -0.04)), S + Vector((0, -0.02, -0.04)), r * 0.9, PURPLE,
              parent=body)                                                     # top tube
    for sx in (-1, 1):
        k.capsule(BB + Vector((sx * 0.05, 0, 0)), R + Vector((sx * 0.06, 0, 0)), r * 0.7,
                  PURPLE, parent=body)                                         # chain stays
        k.capsule(S + Vector((sx * 0.04, 0, -0.06)), R + Vector((sx * 0.06, 0, 0)), r * 0.7,
                  PURPLE, parent=body)                                         # seat stays
        k.capsule(H + Vector((sx * 0.05, 0, -0.08)), F + Vector((sx * 0.06, 0, 0)), r * 0.75,
                  PURPLE, parent=body)                                         # fork
    k.cyl(H + Vector((0, 0, 0.02)), 0.065, 0.16, LPURPLE, axis="Z", bevel=0.02, parent=body)
    # fenders
    bc.tube(k, bc.arc_pts(F, 0.45, -0.5, 1.25, 14), 0.04, LPURPLE, parent=body)
    bc.tube(k, bc.arc_pts(R, 0.45, -1.5, 0.45, 14), 0.04, LPURPLE, parent=body)
    # chain guard on the visible (+x) side
    k.box((0.085, 0.3, 0.42), (0.03, 0.7, 0.17), LPURPLE, bevel=0.012, parent=body)
    bc.star(k, (0.1, 0.3, 0.42), 0.06, SHIRT, facing=(1, 0, 0), parent=body, depth=0.015,
            line=False)
    # seat
    k.capsule(S, S + Vector((0, 0, 0.08)), 0.03, bc.CHROME, parent=body)
    k.ball(S + Vector((0, -0.02, 0.1)), (0.13, 0.17, 0.05), BAND, parent=body)
    # rear rack + reflector
    k.box((0, 0.6, 0.86), (0.2, 0.36, 0.04), LPURPLE, bevel=0.015, parent=body)
    k.capsule((0, 0.75, 0.86), R + Vector((0, 0.05, 0)), 0.025, LPURPLE, parent=body)
    bc.round_light(k, (0, 0.8, 0.8), 0.06, "#ff3b4a", facing=(0, 1, 0), parent=body, depth=0.05)
    # handlebar, grips, bell
    top = Vector((0, -0.47, 1.12))
    k.capsule(H, top, 0.03, bc.CHROME, parent=body)
    bar = [(-0.32, -0.36, 1.18), (-0.2, -0.43, 1.13), (0, -0.47, 1.12), (0.2, -0.43, 1.13),
           (0.32, -0.36, 1.18)]
    bc.tube(k, bar, 0.025, bc.CHROME, parent=body)
    p["streamers"] = []
    for sx in (-1, 1):
        k.capsule((sx * 0.28, -0.37, 1.16), (sx * 0.38, -0.33, 1.2), 0.04, "#ff6fb5",
                  parent=body)
        st = k.pivot("streamer", (sx * 0.42, -0.32, 1.21), body)
        for j, col in enumerate(("#ff6fb5", SHIRT, "#3fd0c9")):
            off = (j - 1) * 0.025
            k.capsule((0, 0, off), (sx * 0.04, 0.16, off - 0.12), 0.016, col, parent=st,
                      line=False)
        p["streamers"].append(st)
    k.cyl((-0.15, -0.45, 1.17), 0.045, 0.04, bc.CHROME, axis="Z", bevel=0.01, parent=body)
    k.ball((-0.15, -0.45, 1.19), 0.042, SHIRT, parent=body, segs=12)
    # basket with a toy star + headlight
    k.box((0, -0.74, 1.0), (0.36, 0.24, 0.22), "#ffb3d1", bevel=0.05, parent=body)
    for z in (0.95, 1.04):
        k.box((0, -0.865, z), (0.34, 0.02, 0.025), WHITE, bevel=0.0, parent=body, line=False)
    k.box((0, -0.74, 1.12), (0.4, 0.28, 0.04), WHITE, bevel=0.02, parent=body)
    bc.star(k, (0.05, -0.72, 1.24), 0.11, SHIRT, facing=(0, -1, 0), parent=body, depth=0.04)
    k.ball((-0.09, -0.74, 1.16), 0.07, "#3cb44a", parent=body, segs=16)
    bc.round_light(k, (0, -0.87, 0.86), 0.055, "#fff6c2", facing=(0, -1, 0), parent=body,
                   depth=0.05)

    # --- training wheels -------------------------------------------------------
    p["twheels"] = []
    for sx in (-1, 1):
        k.capsule(R + Vector((sx * 0.06, 0.02, 0)), (sx * 0.28, 0.66, 0.16), 0.022, bc.CHROME,
                  parent=body)
        p["twheels"].append(bc.wheel(k, (sx * 0.33, 0.66, 0.15), 0.15, 0.09, hub=SHIRT,
                                     parent=body, treads=8, tread_h=0.02))

    # --- crank + pedals --------------------------------------------------------
    crank = k.pivot("crank", BB, body)
    k.cyl((0.08, 0, 0), 0.13, 0.025, bc.CHROME, axis="X", bevel=0.008, parent=crank)
    bc.star(k, (0.098, 0, 0), 0.08, PURPLE, facing=(1, 0, 0), parent=crank, depth=0.01,
            line=False)
    for sx, up in ((1, 1), (-1, -1)):
        k.capsule((sx * 0.1, 0, 0), (sx * 0.12, 0, up * CRANK), 0.022, bc.CHROME, parent=crank)
        k.box((sx * 0.16, 0, up * CRANK), (0.1, 0.07, 0.03), BAND, bevel=0.01, parent=crank)
    p["crank"] = crank

    # --- kid ------------------------------------------------------------------
    kid = k.pivot("kid", (0, 0, 0), body)
    p["kid"] = kid
    k.ball((0, 0.22, 1.0), (0.2, 0.19, 0.12), SHORTS, parent=kid)                    # shorts
    k.ball((0, 0.15, 1.22), (0.2, 0.17, 0.25), SHIRT, parent=kid)                    # torso
    bc.star(k, (0, -0.02, 1.24), 0.07, "#ff6fb5", facing=(0, -1, 0.3), parent=kid,
            depth=0.02, line=False)
    # backpack
    k.box((0, 0.36, 1.24), (0.3, 0.16, 0.32), PACK, bevel=0.07, parent=kid)
    k.box((0, 0.45, 1.18), (0.2, 0.06, 0.14), "#ffb547", bevel=0.03, parent=kid)
    bc.star(k, (0, 0.485, 1.19), 0.05, WHITE, facing=(0, 1, 0), parent=kid, depth=0.012,
            line=False)
    for sx in (-1, 1):
        k.capsule((sx * 0.1, 0.3, 1.38), (sx * 0.12, 0.3, 1.1), 0.02, "#d97a10", parent=kid,
                  line=False)
    # neck + head
    hc = Vector((0, -0.01, 1.71))
    head = k.pivot("head", hc, kid)
    p["head"] = head
    k.ball((0, 0, 0), 0.27, SKIN, parent=head)
    for sx in (-1, 1):
        k.ball((sx * 0.265, 0.03, -0.02), (0.05, 0.04, 0.06), SKIN, parent=head, segs=12)
        k.ball((sx * 0.17, 0.17, -0.02), 0.08, HAIR, parent=head, line=False, segs=12)
    k.ball((0, 0.2, -0.05), (0.18, 0.12, 0.13), HAIR, parent=head, line=False)
    # helmet
    k.ball((0, 0.05, 0.12), (0.3, 0.31, 0.22), HELMET, parent=head)
    k.capsule((0, -0.2, 0.22), (0, 0.28, 0.2), 0.045, WHITE, parent=head)          # stripe
    for sx in (-1, 1):
        k.capsule((sx * 0.15, -0.16, 0.24), (sx * 0.17, 0.24, 0.22), 0.025, "#ffd0da",
                  parent=head, line=False)
    k.ball((0, -0.23, 0.07), (0.21, 0.09, 0.035), HELMET, parent=head)             # visor
    # face
    p["eyes"] = [k.eye((sx * 0.105, -0.232, 0.0), 0.084, parent=head,
                       facing=(sx * 0.35, -1, 0.0), look=(0.5, 0.0)) for sx in (-1, 1)]
    bc.mouth(k, (0, -0.264, -0.085), 0.1, parent=head, facing=(0, -1, -0.25), depth=0.02)
    for sx in (-1, 1):
        k.blush((sx * 0.17, -0.2, -0.07), 0.045, parent=head, facing=(sx * 0.6, -1, 0))

    # arms: shoulder -> grip; right arm (+x) can wave in the menu
    p["arms"] = []
    for sx in (-1, 1):
        sh = Vector((sx * 0.18, 0.1, 1.36))
        grip = Vector((sx * 0.3, -0.36, 1.17))
        pv = k.pivot("arm", sh, kid)
        pv.rotation_mode = "QUATERNION"
        v = grip - sh
        el = v * 0.45
        k.ball((0, 0, 0), 0.075, SHIRT, parent=pv, segs=16)
        k.capsule((0, 0, 0), el, 0.058, SHIRT, parent=pv)
        k.capsule(el, v, 0.045, SKIN, parent=pv)
        k.ball(v, 0.06, SKIN, parent=pv, segs=16)
        p["arms"].append((pv, v))

    # legs: thigh pivot at hip, shin pivot placed at the knee every frame
    p["legs"] = []
    for sx in (-1, 1):
        x = sx * LEG_X
        th = k.pivot("thigh", (x, HIP_Y, HIP_Z), kid)
        k.capsule((0, 0, 0), (0, 0, -L1 * 0.45), 0.085, SHORTS, parent=th)
        k.capsule((0, 0, -L1 * 0.3), (0, 0, -L1), 0.055, SKIN, parent=th)
        sh = k.pivot("shin", (x, 0, 0), kid)
        k.capsule((0, 0, 0), (0, 0, -L2), 0.055, SKIN, parent=sh)
        k.cyl((0, 0, -L2 + 0.05), 0.06, 0.05, WHITE, axis="Z", bevel=0.015, parent=sh)
        ft = k.pivot("foot", (x, 0, 0), kid)
        k.ball((0, -0.04, 0.0), (0.075, 0.13, 0.065), SHOE, parent=ft)
        k.box((0, -0.04, -0.045), (0.13, 0.25, 0.03), WHITE, bevel=0.012, parent=ft)
        p["legs"].append((sx, th, sh, ft))
    return p


def _ik(hy, hz, py, pz):
    dy, dz = py - hy, pz - hz
    d = math.hypot(dy, dz)
    d = min(d, L1 + L2 - 1e-3)
    uy, uz = dy / max(d, 1e-6), dz / max(d, 1e-6)
    ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)
    a = -math.acos(max(-1.0, min(1.0, ca)))
    ky = hy + L1 * (uy * math.cos(a) - uz * math.sin(a))
    kz = hz + L1 * (uy * math.sin(a) + uz * math.cos(a))
    return ky, kz


def _aim(dy, dz):
    return math.atan2(dy, -dz)


def pose(k, p, view, t):
    body = p["body"]
    for e in p["eyes"]:
        e.scale = (1, 1, 1)
    for pv, v in p["arms"]:
        pv.rotation_quaternion = (1, 0, 0, 0)
    if view == "back":
        phi = t * math.tau
        for w in p["wheels"]:
            w.rotation_euler.x = -t * BIKE_TURN
        for w in p["twheels"]:
            w.rotation_euler.x = -t * bc.WHEEL_TURN * 2
        body.location.z = 0.02 * abs(math.sin(t * math.tau))
        body.scale = (SC, SC, SC)
        p["kid"].location.z = 0.015 * math.sin(t * math.tau * 2)
        p["head"].rotation_euler = (0, 0.06 * math.sin(t * math.tau), 0)
        for st in p["streamers"]:
            st.rotation_euler.x = 0.5 + 0.25 * math.sin(t * math.tau * 2)
    else:
        phi = 0.5
        for w in p["wheels"] + p["twheels"]:
            w.rotation_euler.x = 0
        s = math.sin(t * math.tau)
        body.location.z = 0.025 * max(0, s)
        body.scale = (SC, SC, SC)
        p["kid"].location.z = 0.02 * s
        p["head"].rotation_euler = (0, -0.12 + 0.05 * s, 0)
        for st in p["streamers"]:
            st.rotation_euler.x = 0.15 * math.sin(t * math.tau)
        # wave with the right (+x, camera side) arm
        pv, v = p["arms"][1]
        swing = math.sin(t * math.tau * 2)
        target = Vector((0.5 + 0.25 * swing, -0.35, 0.8)).normalized()
        pv.rotation_quaternion = v.normalized().rotation_difference(target)
        if abs(t - 0.75) < 1e-3:
            for e in p["eyes"]:
                e.scale = (1, 1, 0.1)
    p["crank"].rotation_euler.x = phi
    # legs follow the pedals
    for sx, th, sh, ft in p["legs"]:
        a = phi + (0 if sx > 0 else math.pi)
        py = BB.y - math.sin(a) * CRANK
        # pedal position in the kid's space (the kid bobs on the seat)
        pz = BB.z + math.cos(a) * CRANK + 0.05 - p["kid"].location.z
        ky, kz = _ik(HIP_Y, HIP_Z, py, pz)
        th.rotation_euler.x = _aim(ky - HIP_Y, kz - HIP_Z)
        sh.location.y, sh.location.z = ky, kz
        sh.rotation_euler.x = _aim(py - ky, pz - kz)
        ft.location.y, ft.location.z = py, pz
