"""Boy MTB 'Горный велик': a boy in a dino-spike helmet and an orange hoodie on a
teal mountain bike with a suspension fork, knobby tyres, a water bottle and a tall
springy safety flag at the back. Legs pedal; he peeks back over his shoulder."""
import math

from mathutils import Vector

import _big_common as bc
import _pets_common as pc

TEAL = "#13b8a6"
TEAL_D = "#0e8c80"
TEAL_L = "#6fe6d6"
DARK = "#4a3d63"
HELMET = "#8ad13b"
SPIKE = "#ffd23f"
HOODIE = "#ff8a1c"
HOODIE_D = "#e86a00"
DENIM = "#3d7fd9"
SKIN = "#f7cfa6"
HAIR = "#6b3f22"
SHOE = "#ff3b4a"
FLAG = "#ff3b4a"
BOTTLE = "#42b4ff"
WHITE = "#ffffff"
KNOB = "#4f4866"

S = 1.2
WHEEL_TURN = math.radians(180)    # per back loop: 30 deg/frame (16 knobs, 5 spokes)
WR = 0.405                        # wheel radius incl. knobs
F = Vector((0, -0.68, WR))
R = Vector((0, 0.6, WR))
BB = Vector((0, 0.0, 0.43))
CRANK = 0.15
HIP_Y, HIP_Z = 0.25, 0.97
L1, L2 = 0.37, 0.38
LEG_X = 0.13
POLE_SEG, POLE_N = 0.33, 4


def mtb_wheel(k, loc, parent):
    p = k.pivot("mwheel", loc, parent)
    k.torus((0, 0, 0), 0.31, 0.085, bc.TIRE, axis="X", parent=p)
    for i in range(16):
        a = i * math.tau / 16
        o = k.box((0, 0, 0), (0.15, 0.06, 0.05), KNOB, bevel=0.015, parent=p)
        o.rotation_euler = (a, 0, 0)
        o.location = (0, -math.sin(a) * 0.38, math.cos(a) * 0.38)
    k.torus((0, 0, 0), 0.235, 0.024, WHITE, axis="X", parent=p)
    for i in range(5):
        a = i * math.tau / 5
        e = (0, -math.sin(a) * 0.235, math.cos(a) * 0.235)
        k.capsule((0, 0, 0), e, 0.024, SPIKE, parent=p)
    k.cyl((0, 0, 0), 0.065, 0.2, bc.CHROME, axis="X", bevel=0.02, parent=p)
    k.cyl((-0.1, 0, 0), 0.12, 0.014, bc.CHROME, axis="X", bevel=0.004, parent=p)   # disc
    for i in range(3):
        a = i * math.tau / 3
        k.ball((-0.11, -math.sin(a) * 0.08, math.cos(a) * 0.08), 0.018, k.flat(DARK), parent=p,
               line=False, segs=10)
    return p


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body
    p["wheels"] = [mtb_wheel(k, F, body), mtb_wheel(k, R, body)]

    # --- frame ---------------------------------------------------------------
    ht0, ht1 = Vector((0, -0.57, 0.84)), Vector((0, -0.53, 1.01))
    k.capsule(ht0, ht1, 0.065, TEAL_D, parent=body)                                 # head tube
    k.capsule((0, -0.55, 0.9), BB, 0.068, TEAL, parent=body)                        # down tube
    k.capsule((0, -0.53, 0.97), (0, 0.19, 0.84), 0.05, TEAL, parent=body)           # top tube
    k.capsule(BB, (0, 0.22, 0.88), 0.05, TEAL, parent=body)                         # seat tube
    for sx in (-1, 1):
        k.capsule(BB + Vector((sx * 0.05, 0, 0)), R + Vector((sx * 0.11, 0, 0)), 0.034, TEAL,
                  parent=body)                                                      # chain stays
        k.capsule((sx * 0.04, 0.2, 0.82), R + Vector((sx * 0.11, 0, 0)), 0.032, TEAL,
                  parent=body)                                                      # seat stays
    # lime stripe decals on the down tube
    for u in (0.3, 0.42):
        c = Vector((0, -0.55, 0.9)).lerp(BB, u)
        k.torus(c, 0.068, 0.012, HELMET, axis="Y", parent=body, line=False).rotation_euler.x = \
            math.radians(90 - 40)
    # suspension fork
    k.box((0, -0.58, 0.79), (0.36, 0.11, 0.07), DARK, bevel=0.03, parent=body)       # crown
    for sx in (-1, 1):
        top = Vector((sx * 0.14, -0.58, 0.79))
        bot = Vector((sx * 0.14, F.y, F.z))
        mid = top.lerp(bot, 0.45)
        k.capsule(top, mid, 0.03, bc.CHROME, parent=body)                           # stanchion
        k.capsule(mid + (top - bot).normalized() * 0.04, bot, 0.045, DARK, parent=body)  # lower
        k.capsule(mid + (top - bot).normalized() * 0.01, mid - (top - bot).normalized() * 0.08,
                  0.049, HELMET, parent=body, line=False)                           # seal band
    # seat
    k.capsule((0, 0.22, 0.88), (0, 0.25, 0.96), 0.03, bc.CHROME, parent=body)
    k.ball((0, 0.24, 0.98), (0.13, 0.18, 0.05), DARK, parent=body)
    # handlebar: flat wide riser bar with lime grips
    k.capsule(ht1, (0, -0.49, 1.11), 0.035, DARK, parent=body)
    bar = [(-0.42, -0.42, 1.16), (-0.2, -0.46, 1.13), (0, -0.48, 1.12), (0.2, -0.46, 1.13),
           (0.42, -0.42, 1.16)]
    bc.tube(k, bar, 0.026, DARK, parent=body)
    for sx in (-1, 1):
        k.capsule((sx * 0.29, -0.445, 1.145), (sx * 0.42, -0.42, 1.16), 0.042, HELMET, parent=body)
    k.cyl((-0.17, -0.47, 1.165), 0.04, 0.035, SPIKE, axis="Z", bevel=0.01, parent=body)  # bell
    k.ball((-0.17, -0.47, 1.185), 0.035, bc.CHROME, parent=body, segs=12)
    bc.round_light(k, (0, -0.64, 1.02), 0.05, "#fff6c2", facing=(0, -1, 0), parent=body,
                   depth=0.05)
    # water bottle on the down tube
    d = (BB - Vector((0, -0.55, 0.9))).normalized()
    nrm = Vector((0, -d.z, d.y)) * -1
    if nrm.z < 0:
        nrm = -nrm
    bcen = Vector((0, -0.55, 0.9)).lerp(BB, 0.45) + nrm * 0.115
    for sx in (-1, 1):
        k.capsule(bcen - d * 0.06 - nrm * 0.07 + Vector((sx * 0.03, 0, 0)),
                  bcen - d * 0.06 + Vector((sx * 0.03, 0, 0)), 0.012, DARK, parent=body,
                  line=False)
    k.capsule(bcen - d * 0.09, bcen + d * 0.09, 0.058, BOTTLE, parent=body)
    k.capsule(bcen - d * 0.15, bcen - d * 0.2, 0.032, WHITE, parent=body)
    k.capsule(bcen - d * 0.01 + Vector((0.0, 0, 0)), bcen + d * 0.03, 0.061, WHITE, parent=body,
              line=False)
    # drivetrain on the visible (+x) side
    k.cyl((0.1, R.y, R.z), 0.07, 0.04, bc.CHROME, axis="X", bevel=0.01, parent=body)  # cassette
    k.box((0.14, R.y + 0.03, R.z - 0.13), (0.04, 0.07, 0.09), DARK, bevel=0.015, parent=body)
    k.capsule((0.1, 0.0, BB.z + 0.12), (0.1, R.y, R.z + 0.07), 0.012, DARK, parent=body,
              line=False)
    k.capsule((0.1, 0.0, BB.z - 0.12), (0.1, R.y, R.z - 0.07), 0.012, DARK, parent=body,
              line=False)

    # --- flag on a springy pole --------------------------------------------------
    base = Vector((-0.15, R.y + 0.06, R.z + 0.08))
    k.capsule(R + Vector((-0.11, 0, 0)), base, 0.025, DARK, parent=body)
    p["pole"] = []
    par = k.pivot("pole0", base, body)
    for i in range(POLE_N):
        if i > 0:
            par = k.pivot("pole%d" % i, (0, 0, POLE_SEG), par)
        col = WHITE if i % 2 == 0 else FLAG
        k.capsule((0, 0, 0), (0, 0, POLE_SEG), 0.02, col, parent=par)
        p["pole"].append(par)
    k.ball((0, 0, POLE_SEG + 0.02), 0.035, SPIKE, parent=par, segs=16)
    flag = k.pivot("flag", (0, 0, POLE_SEG - 0.005), par)
    p["flag"] = flag
    bc.prism(k, [(0, 0), (0, -0.3), (0.22, -0.25), (0.22, -0.05)], 0.02, FLAG, (0, 0, 0),
             facing=(1, 0, 0), parent=flag, name="flag")
    tip = k.pivot("flagtip", (0, 0.22, 0), flag)
    p["flagtip"] = tip
    bc.prism(k, [(0, -0.05), (0, -0.25), (0.25, -0.15)], 0.02, FLAG, (0, 0, 0),
             facing=(1, 0, 0), parent=tip, name="flag")
    bc.star(k, (0.0, 0.13, -0.15), 0.06, SPIKE, facing=(1, 0, 0), parent=flag, depth=0.04,
            line=False)

    # --- crank + pedals --------------------------------------------------------
    crank = k.pivot("crank", BB, body)
    k.cyl((0.09, 0, 0), 0.13, 0.025, DARK, axis="X", bevel=0.008, parent=crank)
    k.cyl((0.1, 0, 0), 0.08, 0.02, TEAL_L, axis="X", bevel=0.006, parent=crank, line=False)
    bc.star(k, (0.112, 0, 0), 0.05, SPIKE, facing=(1, 0, 0), parent=crank, depth=0.01, line=False)
    for sx, up in ((1, 1), (-1, -1)):
        k.capsule((sx * 0.1, 0, 0), (sx * 0.12, 0, up * CRANK), 0.022, bc.CHROME, parent=crank)
        k.box((sx * 0.16, 0, up * CRANK), (0.1, 0.08, 0.03), DARK, bevel=0.01, parent=crank)
    p["crank"] = crank

    # --- boy ------------------------------------------------------------------
    kid = k.pivot("kid", (0, 0, 0), body)
    p["kid"] = kid
    k.ball((0, 0.22, 1.0), (0.2, 0.19, 0.12), DENIM, parent=kid)                     # shorts
    tc = Vector((0, 0.15, 1.22))
    k.ball(tc, (0.2, 0.17, 0.25), HOODIE, parent=kid)                                # hoodie
    k.box((0, -0.005, 1.12), (0.22, 0.04, 0.1), HOODIE_D, bevel=0.03, parent=kid)    # pocket
    k.torus((0, 0.15, 1.0), 0.19, 0.035, HOODIE_D, parent=kid)                       # waistband
    for sx in (-1, 1):
        k.capsule((sx * 0.05, -0.03, 1.4), (sx * 0.06, -0.035, 1.28), 0.013, WHITE, parent=kid,
                  line=False)
    # hood bunched at the back of the neck
    k.ball((0, 0.29, 1.39), (0.2, 0.12, 0.12), HOODIE, parent=kid)
    k.ball((0, 0.33, 1.43), (0.13, 0.07, 0.06), HOODIE_D, parent=kid, line=False)
    # lightning bolt on the back
    bolt = [(0.02, 0.11), (-0.07, 0.11), (-0.02, 0.015), (-0.07, 0.015), (0.05, -0.12),
            (0.01, -0.025), (0.06, -0.025)]
    bc.prism(k, bolt, 0.02, SPIKE, (0, 0.322, 1.2), facing=(0, 1, 0), parent=kid, line=False,
             unshaded=False, name="bolt")

    # head
    hc = Vector((0, -0.01, 1.67))
    head = k.pivot("head", hc, kid)
    p["head"] = head
    k.ball((0, 0, 0), 0.27, SKIN, parent=head)
    hairm = k.mat(HAIR, gloss=False)
    for sx in (-1, 1):
        k.ball((sx * 0.265, 0.03, -0.02), (0.05, 0.04, 0.06), SKIN, parent=head, segs=12)
        k.ball((sx * 0.17, 0.17, -0.02), 0.085, hairm, parent=head, segs=12)
    k.ball((0, 0.2, -0.06), (0.19, 0.12, 0.13), hairm, parent=head)
    k.ball((0, 0.07, 0.0), (0.285, 0.25, 0.25), hairm, parent=head)
    for sx in (-1, 1):                                                              # tufts
        k.ball((sx * 0.2, -0.17, 0.02), (0.06, 0.05, 0.08), hairm, parent=head, segs=12)
    # dino helmet
    hcen, hrad = Vector((0, 0.05, 0.12)), Vector((0.3, 0.31, 0.22))
    k.ball(hcen, hrad, HELMET, parent=head)
    k.ball((0, -0.23, 0.07), (0.21, 0.09, 0.035), HELMET, parent=head)              # visor
    for sx in (-1, 1):
        k.capsule((sx * 0.13, -0.2, 0.24), (sx * 0.16, 0.24, 0.23), 0.022, "#b5ec74",
                  parent=head, line=False)
    for s_deg, size in ((40, 0.66), (66, 0.82), (92, 0.86), (118, 0.82), (144, 0.74), (166, 0.6)):
        sd = math.radians(s_deg)
        nv = Vector((0, -math.cos(sd) / hrad.y, math.sin(sd) / hrad.z)).normalized()
        pos = hcen + Vector((0, -math.cos(sd) * hrad.y, math.sin(sd) * hrad.z))
        sp = k.pivot("spike", pos - nv * 0.03, head)
        sp.rotation_mode = "QUATERNION"
        sp.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(nv)
        o = k.cone((0, 0, 0.065 * size), 0.07 * size, 0.008, 0.14 * size, SPIKE, parent=sp,
                   line=False)
        o.scale = (0.6, 1, 1)
        k._apply_scale(o)
        k.outline(o)
    # face
    p["eyes"] = [k.eye((sx * 0.105, -0.232, 0.0), 0.084, parent=head,
                       facing=(sx * 0.35, -1, 0.0), look=(0.5, 0.0)) for sx in (-1, 1)]
    for sx in (-1, 1):                                                              # brows
        k.capsule((sx * 0.07, -0.25, 0.115), (sx * 0.14, -0.24, 0.125), 0.012, k.flat(k.EYE),
                  parent=head, line=False)
    bc.mouth(k, (0, -0.264, -0.085), 0.1, parent=head, facing=(0, -1, -0.25), depth=0.02)
    for sx in (-1, 1):
        k.blush((sx * 0.17, -0.2, -0.07), 0.045, parent=head, facing=(sx * 0.6, -1, 0))
        for fx, fz in ((0.14, -0.04), (0.18, -0.05), (0.16, -0.075)):                # freckles
            k.ball((sx * fx, -0.235, fz), 0.009, k.flat("#c9784a"), parent=head, line=False,
                   segs=8)

    # arms: shoulder -> grip
    p["arms"] = []
    for sx in (-1, 1):
        sh = Vector((sx * 0.18, 0.1, 1.36))
        grip = Vector((sx * 0.34, -0.43, 1.15))
        pv = k.pivot("arm", sh, kid)
        pv.rotation_mode = "QUATERNION"
        v = grip - sh
        el = v * 0.45
        k.ball((0, 0, 0), 0.075, HOODIE, parent=pv, segs=16)
        k.capsule((0, 0, 0), el, 0.058, HOODIE, parent=pv)
        k.capsule(el, v * 0.88, 0.05, HOODIE, parent=pv)
        k.torus(v * 0.86, 0.045, 0.018, HOODIE_D, axis="Z", parent=pv, line=False)
        k.ball(v, 0.06, SKIN, parent=pv, segs=16)
        p["arms"].append((pv, v))

    # legs
    p["legs"] = []
    for sx in (-1, 1):
        x = sx * LEG_X
        th = k.pivot("thigh", (x, HIP_Y, HIP_Z), kid)
        k.capsule((0, 0, 0), (0, 0, -L1 * 0.6), 0.085, DENIM, parent=th)
        k.torus((0, 0, -L1 * 0.6), 0.075, 0.022, "#6fa6ef", parent=th)              # cuff
        k.capsule((0, 0, -L1 * 0.5), (0, 0, -L1), 0.055, SKIN, parent=th)
        sh = k.pivot("shin", (x, 0, 0), kid)
        k.capsule((0, 0, 0), (0, 0, -L2), 0.055, SKIN, parent=sh)
        k.cyl((0, 0, -L2 + 0.06), 0.062, 0.07, WHITE, axis="Z", bevel=0.015, parent=sh)
        ft = k.pivot("foot", (x, 0, 0), kid)
        k.ball((0, -0.04, 0.0), (0.08, 0.135, 0.068), SHOE, parent=ft)
        k.box((0, -0.04, -0.047), (0.135, 0.26, 0.03), WHITE, bevel=0.012, parent=ft)
        k.ball((0, -0.1, 0.045), (0.04, 0.04, 0.015), WHITE, parent=ft, line=False, segs=10)
        p["legs"].append((sx, th, sh, ft))

    pc.scale_hero(k, S)
    return pc.snapshot(p)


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
    pc.restore(p)
    T = math.tau
    if view == "back":
        phi = t * T
        for w in p["wheels"]:
            w.rotation_euler.x = t * WHEEL_TURN
        p["body"].location.z = 0.012 * abs(math.sin(t * T))
        p["kid"].location.z = 0.015 * math.sin(t * T * 2)
        pc.rot(p["head"], z=72 + 4 * math.sin(t * T), y=-10 + 4 * math.sin(t * T), x=-16)
        pc.rot(p["pole"][0], y=-7)
        for i, seg in enumerate(p["pole"]):
            pc.rot(seg, x=-4 - 3 * math.sin(t * T * 2 - i * 0.9),
                   y=3 * math.sin(t * T - i * 0.8))
        pc.rot(p["flag"], z=60 + 22 * math.sin(t * T * 2))
        pc.rot(p["flagtip"], z=30 * math.sin(t * T * 2 - 1.2))
    else:
        phi = 0.5
        s = math.sin(t * T)
        p["kid"].location.z = 0.012 * s
        pc.rot(p["head"], y=-7 + 3 * s, x=5)
        for i, seg in enumerate(p["pole"]):
            pc.rot(seg, y=3 * math.sin(t * T - i * 0.8), x=-6)
        pc.rot(p["flag"], z=-25 + 12 * s)
        pc.rot(p["flagtip"], z=-18 * math.sin(t * T - 1.0))
        pv, v = p["arms"][1]
        swing = math.sin(t * T * 2)
        target = Vector((0.5 + 0.25 * swing, -0.35, 0.8)).normalized()
        pv.rotation_quaternion = v.normalized().rotation_difference(target)
        if abs(t - 0.75) < 1e-3:
            pc.blink(p["eyes"])
    p["crank"].rotation_euler.x = phi
    for sx, th, sh, ft in p["legs"]:
        a = phi + (0 if sx > 0 else math.pi)
        py = BB.y - math.sin(a) * CRANK
        pz = BB.z + math.cos(a) * CRANK + 0.05 - p["kid"].location.z
        ky, kz = _ik(HIP_Y, HIP_Z, py, pz)
        th.rotation_euler.x = _aim(ky - HIP_Y, kz - HIP_Z)
        sh.location.y, sh.location.z = ky, kz
        sh.rotation_euler.x = _aim(py - ky, pz - kz)
        ft.location.y, ft.location.z = py, pz
