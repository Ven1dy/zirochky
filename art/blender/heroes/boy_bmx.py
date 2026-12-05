"""Boy BMX 'BMX': a sporty boy leaning forward on a small orange/blue BMX with knobby
tyres, mag wheels, pegs and a '7' number plate. Blue helmet with an orange stripe,
visor and goggles, lime T-shirt, knee/elbow pads and a red scarf that flaps in
the wind; legs pedal."""
import math

from mathutils import Vector

import _big_common as bc
import _pets_common as pc
import _rider_common as rc

ORANGE = "#ff7a1a"
LORANGE = "#ffa04d"
BLUE = "#2f80ff"
DBLUE = "#1f55c8"
NAVY = "#34407a"
LIME = "#7bd93a"
RED = "#ff3b4a"
SKIN = "#f7cfa6"
HAIR = "#6b3f24"
WHITE = "#ffffff"
YELLOW = "#ffe14d"
GLASS = "#7fe3ff"
TIRE = "#3b3548"
KNOB = "#4f4866"

BIKE_TURN = math.radians(72)     # 5 spokes / 10 knobs -> 12 deg per frame, seamless
WR = 0.36                        # wheel centre height (knobs touch the ground)
BB = Vector((0, 0.02, 0.36))
CRANK = 0.16
HIP_Y, HIP_Z = 0.3, 0.92
L1, L2 = 0.37, 0.38
LEG_X = 0.12
LEAN = 0.36                      # forward lean of the upper body (rad)
SC = 1.2
HEAD_TURN = 10


def seven_pts(s):
    pts = [(-0.75, 0.9), (0.75, 0.9), (0.75, 0.55), (-0.02, -0.9), (-0.5, -0.9), (0.25, 0.5),
           (-0.75, 0.5)]
    return [(x * s, z * s) for x, z in pts]


def hip_space(p):
    """Point given in the leaning torso's local space -> kid space."""
    return rc.rot_yz(Vector((0, HIP_Y, HIP_Z)) + Vector(p), LEAN, (0, HIP_Y, HIP_Z))


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    body.scale = (SC, SC, SC)
    p["body"] = body
    F = Vector((0, -0.6, WR))
    R = Vector((0, 0.56, WR))
    H = Vector((0, -0.46, 0.9))
    S = Vector((0, 0.25, 0.8))

    p["wheels"] = [rc.spoke_wheel(k, c, body, R=0.265, tire_r=0.085, tire=TIRE, rim=BLUE,
                                  spoke=BLUE, spokes=5, spoke_r=0.034, hub=ORANGE, knobs=10,
                                  knob=KNOB) for c in (F, R)]
    for c in (F, R):        # axle pegs
        for sx in (-1, 1):
            k.cyl(c + Vector((sx * 0.13, 0, 0)), 0.035, 0.11, bc.CHROME, axis="X", bevel=0.012,
                  parent=body)

    # --- frame ---------------------------------------------------------------------
    r = 0.058
    k.capsule(H + Vector((0, 0.02, -0.02)), S + Vector((0, -0.02, 0.0)), r, ORANGE,
              parent=body)                                                       # top tube
    k.capsule(H + Vector((0, 0.0, -0.09)), BB, r * 1.1, ORANGE, parent=body)    # down tube
    k.capsule(BB, S, r, ORANGE, parent=body)                                     # seat tube
    for sx in (-1, 1):
        k.capsule(BB + Vector((sx * 0.05, 0, 0)), R + Vector((sx * 0.07, 0, 0)), r * 0.7,
                  ORANGE, parent=body)                                           # chain stays
        k.capsule(S + Vector((sx * 0.04, 0, -0.04)), R + Vector((sx * 0.07, 0, 0)), r * 0.7,
                  ORANGE, parent=body)                                           # seat stays
        k.capsule(H + Vector((sx * 0.055, 0, -0.1)), F + Vector((sx * 0.07, 0, 0)), r * 0.8,
                  BLUE, parent=body)                                             # fork
    k.cyl(H + Vector((0, 0, -0.03)), 0.072, 0.2, BLUE, axis="Z", bevel=0.02, parent=body)
    bc.star(k, (0.06, -0.12, 0.62), 0.07, YELLOW, facing=(1, 0, 0), parent=body, depth=0.015,
            line=False)
    # seat
    k.capsule(S, S + Vector((0, 0, 0.06)), 0.03, bc.CHROME, parent=body)
    k.ball(S + Vector((0, 0.0, 0.085)), (0.1, 0.17, 0.045), NAVY, parent=body)

    # --- handlebar, number plate ------------------------------------------------------
    k.capsule(H, H + Vector((0, 0.01, 0.12)), 0.035, bc.CHROME, parent=body)
    k.box(H + Vector((0, 0.0, 0.13)), (0.2, 0.09, 0.07), DBLUE, bevel=0.02, parent=body)
    for sx in (-1, 1):
        bc.tube(k, [(sx * 0.07, -0.46, 1.03), (sx * 0.18, -0.44, 1.14), (sx * 0.25, -0.42, 1.24),
                    (sx * 0.29, -0.41, 1.26)], 0.03, BLUE, parent=body)
        k.capsule((sx * 0.28, -0.41, 1.26), (sx * 0.4, -0.39, 1.27), 0.045, bc.DARK, parent=body)
        k.ball((sx * 0.42, -0.39, 1.27), 0.04, ORANGE, parent=body, segs=12)
    k.capsule((-0.19, -0.44, 1.15), (0.19, -0.44, 1.15), 0.027, BLUE, parent=body)
    k.box((0, -0.5, 1.12), (0.32, 0.03, 0.22), YELLOW, bevel=0.06, parent=body)
    bc.prism(k, seven_pts(0.085), 0.02, DBLUE, (0, -0.52, 1.12), facing=(0, -1, 0),
             parent=body, line=False, unshaded=False)

    # --- crank + pedals -------------------------------------------------------------------
    crank = k.pivot("crank", BB, body)
    k.cyl((0.08, 0, 0), 0.12, 0.025, BLUE, axis="X", bevel=0.008, parent=crank)
    bc.star(k, (0.097, 0, 0), 0.085, ORANGE, facing=(1, 0, 0), parent=crank, depth=0.012,
            line=False)
    for sx, up in ((1, 1), (-1, -1)):
        k.capsule((sx * 0.1, 0, 0), (sx * 0.12, 0, up * CRANK), 0.024, bc.CHROME, parent=crank)
        k.box((sx * 0.17, 0, up * CRANK), (0.12, 0.09, 0.035), bc.DARK, bevel=0.01, parent=crank)
    p["crank"] = crank

    # --- boy ------------------------------------------------------------------------------
    kid = k.pivot("kid", (0, 0, 0), body)
    p["kid"] = kid
    torso = k.pivot("torso", (0, HIP_Y, HIP_Z), kid)
    torso.rotation_euler.x = LEAN
    k.ball((0, 0.0, 0.04), (0.19, 0.18, 0.12), NAVY, parent=torso)               # shorts
    k.ball((0, -0.01, 0.27), (0.2, 0.17, 0.24), LIME, parent=torso)              # T-shirt
    k.torus((0, -0.01, 0.06), 0.18, 0.03, LIME, parent=torso, line=False)        # shirt hem
    bc.prism(k, seven_pts(0.08), 0.02, WHITE, (0, 0.165, 0.3), facing=(0, 1, 0), parent=torso,
             line=False, unshaded=False)                                         # back number
    bc.star(k, (0, -0.18, 0.3), 0.06, YELLOW, facing=(0, -1, 0), parent=torso, depth=0.02,
            line=False)
    k.torus((0, -0.01, 0.48), 0.1, 0.045, RED, parent=torso)                     # scarf ring
    k.ball((0, 0.1, 0.49), (0.06, 0.05, 0.05), RED, parent=torso, segs=16)       # knot

    def scarf_seg(i, pv):
        w = 0.13 - i * 0.025
        k.box((0, 0.08, 0), (w, 0.17, 0.035), RED, bevel=0.014, parent=pv)
    p["scarf"] = [rc.flap_chain(k, (sx * 0.04, 0.12, 0.49), 0.16, 3, scarf_seg, torso)
                  for sx in (-1, 1)]
    for sx, ch in zip((-1, 1), p["scarf"]):
        ch[0].rotation_euler.z = sx * 0.4

    # head (upright, on top of the leaning torso)
    hc = hip_space((0, 0, 0.78))
    k.capsule(hip_space((0, 0, 0.45)), hc + Vector((0, 0, -0.2)), 0.07, SKIN, parent=kid)
    head = k.pivot("head", hc, kid)
    p["head"] = head
    k.ball((0, 0, 0), 0.28, SKIN, parent=head)
    hair = k.mat(HAIR, gloss=False)
    for sx in (-1, 1):
        k.ball((sx * 0.275, 0.03, -0.02), (0.05, 0.04, 0.06), SKIN, parent=head, segs=12)
        k.ball((sx * 0.18, 0.16, -0.04), 0.1, hair, parent=head, line=False, segs=16)
    k.ball((0, 0.17, -0.06), (0.18, 0.13, 0.13), hair, parent=head, line=False)
    for x in (-0.08, 0.02, 0.12):          # spiky tufts at the nape
        k.cone((x, 0.25, -0.13), 0.05, 0.0, 0.1, hair, parent=head, segs=12).rotation_euler.x = 2.4
    # helmet
    k.ball((0, 0.05, 0.13), (0.315, 0.325, 0.235), BLUE, parent=head)
    bc.tube(k, rc.helmet_arc((0, 0.05, 0.13), (0.315, 0.325, 0.235), 0.0, 0.25, 2.75),
            0.05, ORANGE, parent=head)
    for sx in (-1, 1):
        bc.tube(k, rc.helmet_arc((0, 0.05, 0.13), (0.315, 0.325, 0.235), sx * 0.42, 0.5, 2.6,
                                 out=0.004), 0.018, WHITE, parent=head, line=False)
    k.ball((0, -0.25, 0.115), (0.23, 0.1, 0.035), ORANGE, parent=head)          # visor
    strap = k.torus((0, 0.05, 0.19), 0.3, 0.024, bc.DARK, parent=head, line=False)
    strap.scale = (1.0, 1.04, 1.0)
    for sx in (-1, 1):
        g = k.ball((0, 0, 0), (0.075, 0.04, 0.06), WHITE, parent=head, segs=16)
        bc.orient(g, (sx * 0.095, -0.255, 0.225), (sx * 0.3, -1, 0.5))
        gl = k.ball((0, 0, 0), (0.055, 0.03, 0.043), k.flat(GLASS), parent=head, line=False,
                    segs=16)
        bc.orient(gl, (sx * 0.097, -0.272, 0.232), (sx * 0.3, -1, 0.5))
        k.ball((sx * 0.08, -0.3, 0.25), 0.014, k.flat(WHITE), parent=head, line=False, segs=8)
        k.capsule((sx * 0.25, -0.06, 0.03), (sx * 0.2, -0.12, -0.2), 0.014, bc.DARK,
                  parent=head, line=False)                                        # chin strap
    # face
    p["eyes"] = [k.eye((sx * 0.105, -0.242, -0.01), 0.086, parent=head,
                       facing=(sx * 0.35, -1, 0.0), look=(0.5, 0.0)) for sx in (-1, 1)]
    for sx in (-1, 1):     # determined little brows
        k.capsule((sx * 0.06, -0.262, 0.088), (sx * 0.15, -0.245, 0.1), 0.013, k.flat(k.EYE),
                  parent=head, line=False)
    bc.mouth(k, (0, -0.272, -0.095), 0.11, parent=head, facing=(0, -1, -0.25), depth=0.02)
    for sx in (-1, 1):
        k.blush((sx * 0.175, -0.205, -0.075), 0.048, parent=head, facing=(sx * 0.6, -1, 0))

    # arms: shoulder -> grip (computed from the leaning torso)
    p["arms"] = []
    for sx in (-1, 1):
        sh = hip_space((sx * 0.19, 0.0, 0.42))
        grip = Vector((sx * 0.32, -0.4, 1.27))
        pv = k.pivot("arm", sh, kid)
        pv.rotation_mode = "QUATERNION"
        v = grip - sh
        k.ball((0, 0, 0), 0.08, LIME, parent=pv, segs=16)
        k.capsule((0, 0, 0), v * 0.3, 0.065, LIME, parent=pv)
        k.capsule(v * 0.25, v, 0.045, SKIN, parent=pv)
        k.ball(v * 0.55, 0.055, RED, parent=pv, segs=12)                          # elbow pad
        k.ball(v, 0.065, DBLUE, parent=pv, segs=16)                               # glove
        p["arms"].append((pv, v))

    # legs
    p["legs"] = []
    for sx in (-1, 1):
        x = sx * LEG_X
        th = k.pivot("thigh", (x, HIP_Y, HIP_Z), kid)
        k.capsule((0, 0, 0), (0, 0, -L1 * 0.5), 0.082, NAVY, parent=th)
        k.capsule((0, 0, -L1 * 0.35), (0, 0, -L1), 0.055, SKIN, parent=th)
        sh = k.pivot("shin", (x, 0, 0), kid)
        k.capsule((0, 0, 0), (0, 0, -L2), 0.055, SKIN, parent=sh)
        k.ball((0, -0.035, -0.03), (0.075, 0.06, 0.09), RED, parent=sh, segs=16)  # knee pad
        k.cyl((0, 0, -L2 + 0.07), 0.062, 0.08, WHITE, axis="Z", bevel=0.015, parent=sh)
        ft = k.pivot("foot", (x, 0, 0), kid)
        k.ball((0, -0.035, 0.01), (0.08, 0.135, 0.075), BLUE, parent=ft)
        k.box((0, -0.04, -0.045), (0.14, 0.26, 0.035), WHITE, bevel=0.012, parent=ft)
        k.ball((0, -0.1, 0.05), (0.04, 0.05, 0.02), ORANGE, parent=ft, line=False, segs=10)
        p["legs"].append((sx, th, sh, ft))
    return pc.snapshot(p)


def pose(k, p, view, t):
    pc.restore(p)
    body = p["body"]
    T = math.tau
    if view == "back":
        phi = t * T
        for w in p["wheels"]:
            w.rotation_euler.x = t * BIKE_TURN
        body.location.z = 0.02 * abs(math.sin(t * T))
        p["kid"].location.z = 0.015 * math.sin(t * T * 2)
        p["head"].rotation_euler = (-0.05, 0.06 * math.sin(t * T), math.radians(HEAD_TURN))
        for j, ch in enumerate(p["scarf"]):
            for i, pv in enumerate(ch):
                pv.rotation_euler.x = 0.35 * math.sin(T * t * 2 - i * 1.1 + j * 1.5) - \
                    (0.15 if i == 0 else 0)
    else:
        phi = 0.5
        s = math.sin(t * T)
        body.location.z = 0.025 * max(0, s)
        p["kid"].location.z = 0.02 * s
        p["head"].rotation_euler = (-0.08, -0.12 + 0.05 * s, 0)
        for j, ch in enumerate(p["scarf"]):
            for i, pv in enumerate(ch):
                pv.rotation_euler.x = -0.5 + 0.15 * math.sin(T * t - i) if i == 0 else \
                    0.15 * math.sin(T * t - i)
        # fist pump with the right (+x, camera side) arm
        pv, v = p["arms"][1]
        swing = math.sin(t * T * 2)
        target = Vector((0.35, -0.2 - 0.1 * swing, 0.9)).normalized()
        pv.rotation_quaternion = v.normalized().rotation_difference(target)
        if abs(t - 0.75) < 1e-3:
            pc.blink(p["eyes"])
    p["crank"].rotation_euler.x = phi
    rc.pedal_legs(p["legs"], phi, BB, CRANK, HIP_Y, HIP_Z, L1, L2, p["kid"].location.z)
