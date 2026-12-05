"""Girl trike 'Трёхколёсик': a little girl in a cat-ear helmet, ginger curly pigtails
with bows, a lilac polka-dot dress and pink rain boots, on a sunny yellow tricycle.
She pedals the big front wheel (pedals on its hub); a teddy rides in the bucket on
the rear deck between the two small back wheels."""
import math

from mathutils import Vector

import _big_common as bc
import _pets_common as pc

YELLOW = "#ffc61a"
YELLOW_L = "#ffe066"
LILAC = "#b58cff"
LILAC_D = "#8f63ff"
HELMET = "#ff7eb9"
EAR_IN = "#ffd0e4"
SKIN = "#f7cfa6"
HAIR = "#e8823a"
BOOT = "#ff5c8a"
BUCKET = "#5fd3e8"
BUCKET_D = "#2f9fbf"
TEDDY = "#c98a54"
TEDDY_L = "#f3d7b0"
WHITE = "#ffffff"
SEAT = "#4a3d63"

S = 1.3                           # built at 1/S, scaled up with scale_hero
F = Vector((0, -0.5, 0.36))       # front hub = crank centre
CRANK = 0.13
HIP_Y, HIP_Z = 0.0, 0.66
L1, L2 = 0.37, 0.38
LEG_X = 0.13
RW_Y, RW_X, RW_R = 0.5, 0.38, 0.18


def front_wheel(k, parent):
    p = k.pivot("fwheel", F, parent)
    k.torus((0, 0, 0), 0.3, 0.06, bc.TIRE, axis="X", parent=p)
    k.torus((0, 0, 0), 0.245, 0.02, WHITE, axis="X", parent=p)
    # three spokes in different colours: a full turn per loop never aliases
    for i, col in enumerate(("#ff6fb5", LILAC_D, "#3fd0c9")):
        a = i * math.tau / 3
        e = (0, -math.sin(a) * 0.245, math.cos(a) * 0.245)
        k.capsule((0, 0, 0), e, 0.03, col, parent=p)
    k.cyl((0, 0, 0), 0.075, 0.14, YELLOW_L, axis="X", bevel=0.02, parent=p)
    return p


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    p["fwheel"] = front_wheel(k, body)

    # --- frame ---------------------------------------------------------------
    k.cyl((0, -0.46, 0.88), 0.06, 0.15, YELLOW, axis="Z", bevel=0.02, parent=body)  # head tube
    k.box((0, -0.46, 0.8), (0.24, 0.1, 0.06), YELLOW, bevel=0.025, parent=body)      # crown
    for sx in (-1, 1):
        k.capsule((sx * 0.095, -0.46, 0.8), (sx * 0.095, -0.5, 0.36), 0.035, YELLOW,
                  parent=body)                                                       # fork
    main = [(0, -0.43, 0.84), (0, -0.28, 0.76), (0, -0.14, 0.64), (0, 0.0, 0.53),
            (0, 0.16, 0.43), (0, 0.33, 0.36)]
    bc.tube(k, main, 0.055, YELLOW, parent=body)
    # rear deck + axle + brackets
    k.box((0, RW_Y, 0.34), (0.6, 0.4, 0.06), YELLOW, bevel=0.025, parent=body)
    k.capsule((-RW_X + 0.04, RW_Y, RW_R), (RW_X - 0.04, RW_Y, RW_R), 0.03, YELLOW_L, parent=body)
    for sx in (-1, 1):
        k.capsule((sx * 0.22, RW_Y, 0.33), (sx * 0.26, RW_Y, RW_R), 0.03, YELLOW, parent=body)
    # step plate with a white star at the very back
    bc.star(k, (0, RW_Y + 0.205, 0.34), 0.05, WHITE, facing=(0, 1, 0), parent=body, depth=0.012,
            line=False)
    # seat
    k.capsule((0, 0.0, 0.52), (0, 0.01, 0.6), 0.03, bc.CHROME, parent=body)
    k.ball((0, 0.02, 0.62), (0.14, 0.16, 0.045), SEAT, parent=body)
    # handlebar
    k.capsule((0, -0.46, 0.93), (0, -0.47, 1.0), 0.03, bc.CHROME, parent=body)
    bar = [(-0.3, -0.38, 1.02), (-0.16, -0.45, 1.0), (0, -0.47, 1.0), (0.16, -0.45, 1.0),
           (0.3, -0.38, 1.02)]
    bc.tube(k, bar, 0.025, bc.CHROME, parent=body)
    p["tassels"] = []
    for sx in (-1, 1):
        k.capsule((sx * 0.23, -0.405, 1.01), (sx * 0.34, -0.37, 1.03), 0.04, LILAC, parent=body)
        st = k.pivot("tassel", (sx * 0.38, -0.36, 1.04), body)
        for j, col in enumerate((LILAC, YELLOW_L, "#ff6fb5")):
            off = (j - 1) * 0.022
            k.capsule((0, 0, off), (sx * 0.04, 0.13, off - 0.1), 0.014, col, parent=st,
                      line=False)
        p["tassels"].append(st)
    # bell + heart badge on the head tube
    k.cyl((0.13, -0.45, 1.03), 0.04, 0.035, YELLOW_L, axis="Z", bevel=0.01, parent=body)
    k.ball((0.13, -0.45, 1.05), 0.035, bc.CHROME, parent=body, segs=12)
    pc.heart_decal(k, (0, -0.525, 0.88), (0, -1, 0), 0.04, "#ff4f86", body)

    # --- rear wheels ------------------------------------------------------------
    p["rwheels"] = [bc.wheel(k, (sx * RW_X, RW_Y, RW_R + 0.005), RW_R, 0.1, hub=LILAC,
                             parent=body, treads=8, tread_h=0.02) for sx in (-1, 1)]

    # --- bucket with a teddy -------------------------------------------------------
    by = RW_Y + 0.02
    k.box((0, by, 0.46), (0.38, 0.3, 0.2), BUCKET, bevel=0.05, parent=body)
    k.box((0, by, 0.555), (0.31, 0.23, 0.02), BUCKET_D, bevel=0.0, parent=body, line=False)
    k.box((0, by + 0.152, 0.46), (0.3, 0.012, 0.03), WHITE, bevel=0.0, parent=body, line=False)
    bc.star(k, (0, by + 0.152, 0.42), 0.04, YELLOW_L, facing=(0, 1, 0), parent=body,
            depth=0.012, line=False)
    ted = k.pivot("teddy", (0, by, 0.54), body)
    p["teddy"] = ted
    k.ball((0, 0.0, 0.07), (0.1, 0.09, 0.1), TEDDY, parent=ted)
    k.ball((0, 0.06, 0.06), (0.06, 0.04, 0.06), TEDDY_L, parent=ted, line=False)
    th = k.pivot("thead", (0, 0.01, 0.22), ted)
    p["thead"] = th
    k.ball((0, 0, 0), 0.1, TEDDY, parent=th)
    for sx in (-1, 1):
        k.ball((sx * 0.075, -0.005, 0.075), 0.04, TEDDY, parent=th, segs=16)
        k.ball((sx * 0.075, 0.025, 0.075), (0.022, 0.012, 0.022), TEDDY_L, parent=th, line=False,
               segs=12)
        k.ball((sx * 0.038, 0.088, 0.02), 0.016, k.flat(k.EYE), parent=th, line=False, segs=10)
        k.ball((sx * 0.06, 0.08, -0.025), (0.018, 0.01, 0.012), k.flat("#ff8fa3"), parent=th,
               line=False, segs=10)
    k.ball((0, 0.085, -0.035), (0.045, 0.03, 0.035), TEDDY_L, parent=th, line=False)
    k.ball((0, 0.11, -0.025), 0.014, k.flat(k.EYE), parent=th, line=False, segs=10)
    # little bow tie
    for sx in (-1, 1):
        k.ball((sx * 0.03, 0.07, 0.13), (0.03, 0.015, 0.022), LILAC_D, parent=ted, line=False,
               segs=12)
    p["tarms"] = []
    for sx in (-1, 1):
        a = k.pivot("tarm", (sx * 0.08, 0.02, 0.1), ted)
        k.capsule((0, 0, 0), (sx * 0.06, 0.08, 0.04), 0.035, TEDDY, parent=a)
        p["tarms"].append(a)

    # --- crank + pedals (on the front hub) ---------------------------------------
    crank = k.pivot("crank", F, body)
    for sx, up in ((1, 1), (-1, -1)):
        k.capsule((sx * 0.1, 0, 0), (sx * 0.115, 0, up * CRANK), 0.022, bc.CHROME, parent=crank)
        k.box((sx * 0.16, 0, up * CRANK), (0.09, 0.07, 0.03), LILAC_D, bevel=0.01, parent=crank)
    p["crank"] = crank

    # --- girl ------------------------------------------------------------------------
    kid = k.pivot("kid", (0, 0, 0), body)
    p["kid"] = kid
    tc, tr = Vector((0, -0.03, 0.9)), Vector((0.19, 0.16, 0.22))
    k.ball(tc, tr, LILAC, parent=kid)                                               # bodice
    k.cone((0, 0.0, 0.72), 0.29, 0.17, 0.26, LILAC, parent=kid)                     # skirt
    k.torus((0, 0.0, 0.6), 0.28, 0.025, WHITE, parent=kid)                          # hem frill
    k.torus((0, -0.03, 1.08), 0.11, 0.03, WHITE, parent=kid)                        # collar
    # polka dots
    dotm = k.flat(WHITE)
    for az, el in ((0, 10), (-40, -20), (40, -20), (-75, 20), (75, 20), (140, 0), (-140, 0),
                   (180, 30), (110, -30), (-110, -30)):
        sp, sn = pc.surf(tc, tr, az, el)
        d = k.ball((0, 0, 0), (0.028, 0.008, 0.028), dotm, parent=kid, line=False, segs=12)
        pc.orient(d, sn)
        d.location = sp
    slope = (0.29 - 0.17) / 0.26
    for i in range(10):
        a = math.radians(i * 36 + (18 if i % 2 else 0))
        hz = 0.65 if i % 2 == 0 else 0.76
        rr = 0.29 + (0.17 - 0.29) * (hz - 0.59) / 0.26
        n = Vector((math.sin(a), -math.cos(a), slope)).normalized()
        d = k.ball((0, 0, 0), (0.03, 0.008, 0.03), dotm, parent=kid, line=False, segs=12)
        pc.orient(d, n)
        d.location = Vector((math.sin(a) * rr, -math.cos(a) * rr, hz)) + n * 0.004
    # big sash bow on the back of the dress
    sash = k.pivot("sash", (0, 0.19, 0.83), kid)
    p["sash"] = sash
    for sx in (-1, 1):
        o = k.ball((sx * 0.085, 0.02, 0.01), (0.09, 0.035, 0.06), YELLOW, parent=sash)
        o.rotation_euler.y = math.radians(sx * 15)
        k.capsule((sx * 0.015, 0.0, -0.02), (sx * 0.07, 0.0, -0.15), 0.026, YELLOW, parent=sash)
    k.ball((0, 0.045, 0), 0.042, YELLOW_L, parent=sash, segs=16)

    # head
    hc = Vector((0, -0.06, 1.37))
    head = k.pivot("head", hc, kid)
    p["head"] = head
    k.ball((0, 0, 0), 0.29, SKIN, parent=head)
    hairm = k.mat(HAIR, gloss=False)
    k.ball((0, 0.07, -0.02), (0.3, 0.27, 0.27), hairm, parent=head)                 # back hair
    for i in range(7):
        a = math.radians(-90 + i * 30)
        k.ball((math.sin(a) * 0.25, 0.08 + math.cos(a) * 0.2, -0.17 - 0.02 * (i % 2)),
               0.075, hairm, parent=head, segs=16)                                 # nape curls
    for sx in (-1, 1):
        k.ball((sx * 0.28, 0.03, -0.02), (0.05, 0.04, 0.06), SKIN, parent=head, segs=12)  # ears
        k.ball((sx * 0.25, -0.1, -0.06), (0.07, 0.08, 0.1), hairm, parent=head, segs=16)  # side
    # pigtails with bows (bounce)
    p["tails"] = []
    for sx in (-1, 1):
        tp = k.pivot("tail", (sx * 0.25, 0.13, -0.05), head)
        for (ox, oy, oz, r) in ((0.08, 0.02, 0.0, 0.095), (0.17, 0.04, -0.02, 0.09),
                                (0.25, 0.05, -0.07, 0.08), (0.29, 0.05, -0.15, 0.065)):
            k.ball((sx * ox, oy, oz), r, hairm, parent=tp, segs=20)
        bow = k.pivot("bow", (sx * 0.1, 0.09, 0.07), tp)
        pc.orient(bow, (sx * 0.25, 0.75, 0.6))
        for sz in (-1, 1):
            o = k.ball((0, 0, sz * 0.075), (0.065, 0.03, 0.085), LILAC_D, parent=bow, segs=16)
            o.rotation_euler.y = math.radians(sz * 12)
        k.ball((0, -0.02, 0), 0.042, LILAC, parent=bow, segs=16)
        p["tails"].append((sx, tp))
    # helmet with cat ears
    hcen, hrad = Vector((0, 0.054, 0.129)), Vector((0.322, 0.333, 0.236))
    k.ball(hcen, hrad, HELMET, parent=head)
    k.ball((0, -0.247, 0.075), (0.225, 0.095, 0.038), HELMET, parent=head)          # visor
    for sx in (-1, 1):
        sp, sn = pc.surf(hcen, hrad, sx * 55, 46)
        ear = k.pivot("ear", sp - sn * 0.03, head)
        ear.rotation_mode = "QUATERNION"
        up = Vector((sx * 0.45, 0.05, 1)).normalized()
        ear.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(up)
        o = k.cone((0, 0, 0.07), 0.1, 0.012, 0.17, HELMET, parent=ear, line=False)
        o.scale = (1, 0.55, 1)
        k._apply_scale(o)
        k.outline(o)
        o = k.cone((0, -0.035, 0.06), 0.065, 0.008, 0.12, EAR_IN, parent=ear, line=False)
        o.scale = (1, 0.3, 1)
        k._apply_scale(o)
    # white dots on the helmet
    for az, el in ((0, 60), (-35, 30), (35, 30), (180, 45), (140, 20), (-140, 20), (90, 10),
                   (-90, 10)):
        sp, sn = pc.surf(hcen, hrad, az, el)
        d = k.ball((0, 0, 0), (0.035, 0.008, 0.035), dotm, parent=head, line=False, segs=12)
        pc.orient(d, sn)
        d.location = sp
    # face
    p["eyes"] = [k.eye((sx * 0.113, -0.249, 0.0), 0.09, parent=head,
                       facing=(sx * 0.35, -1, 0.0), look=(0.5, 0.0)) for sx in (-1, 1)]
    for sx in (-1, 1):
        k.capsule((sx * 0.17, -0.235, 0.06), (sx * 0.215, -0.215, 0.1), 0.014, k.flat(k.EYE),
                  parent=head, line=False)
    bc.mouth(k, (0, -0.284, -0.095), 0.1, parent=head, facing=(0, -1, -0.25), depth=0.02)
    for sx in (-1, 1):
        k.blush((sx * 0.18, -0.215, -0.075), 0.05, parent=head, facing=(sx * 0.6, -1, 0))

    # arms: shoulder -> grip
    p["arms"] = []
    for sx in (-1, 1):
        sh = Vector((sx * 0.17, -0.03, 1.04))
        grip = Vector((sx * 0.27, -0.4, 1.0))
        pv = k.pivot("arm", sh, kid)
        pv.rotation_mode = "QUATERNION"
        v = grip - sh
        el = v * 0.45
        k.ball((0, 0, 0), 0.07, LILAC, parent=pv, segs=16)
        k.capsule((0, 0, 0), el, 0.055, LILAC, parent=pv)
        k.capsule(el, v, 0.042, SKIN, parent=pv)
        k.ball(v, 0.058, SKIN, parent=pv, segs=16)
        p["arms"].append((pv, v))

    # legs: bare legs, tall pink rain boots
    p["legs"] = []
    for sx in (-1, 1):
        x = sx * LEG_X
        th = k.pivot("thigh", (x, HIP_Y, HIP_Z), kid)
        k.capsule((0, 0, 0), (0, 0, -L1), 0.06, SKIN, parent=th)
        sh = k.pivot("shin", (x, 0, 0), kid)
        k.capsule((0, 0, 0), (0, 0, -L2 * 0.45), 0.052, SKIN, parent=sh)
        k.capsule((0, 0, -L2 * 0.4), (0, 0, -L2), 0.068, BOOT, parent=sh)
        k.torus((0, 0, -L2 * 0.4), 0.065, 0.022, BOOT, parent=sh)
        ft = k.pivot("foot", (x, 0, 0), kid)
        k.ball((0, -0.04, 0.0), (0.08, 0.13, 0.07), BOOT, parent=ft)
        k.box((0, -0.04, -0.05), (0.14, 0.25, 0.03), WHITE, bevel=0.012, parent=ft)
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
        for w in p["rwheels"]:
            w.rotation_euler.x = t * T          # 60 deg/frame, 8 treads -> +15 deg steps
        p["body"].location.z = 0.015 * abs(math.sin(t * T))
        p["kid"].location.z = 0.012 * math.sin(t * T * 2)
        pc.rot(p["head"], z=18 + 6 * math.sin(t * T), y=-4 * math.sin(t * T), x=-4)
        for sx, tp in p["tails"]:
            pc.rot(tp, y=sx * (10 + 16 * math.sin(t * T * 2)))
        for st in p["tassels"]:
            st.rotation_euler.x = 0.5 + 0.25 * math.sin(t * T * 2)
        pc.rot(p["teddy"], y=7 * math.sin(t * T), x=-4)
        pc.rot(p["thead"], y=10 * math.sin(t * T + 1.0))
        # teddy waves at the player with one paw
        pc.rot(p["tarms"][0], x=75, y=-25 * math.sin(t * T * 2))
        pc.rot(p["sash"], z=6 * math.sin(t * T * 2))
    else:
        phi = 0.6
        s = math.sin(t * T)
        p["kid"].location.z = 0.015 * s
        pc.rot(p["head"], y=-7 + 4 * s, z=-4)
        for sx, tp in p["tails"]:
            pc.rot(tp, y=sx * (6 + 10 * math.sin(t * T * 2)))
        for st in p["tassels"]:
            st.rotation_euler.x = 0.15 * s
        pc.rot(p["teddy"], y=-6 * s)
        # wave with the right (+x, camera side) arm
        pv, v = p["arms"][1]
        swing = math.sin(t * T * 2)
        target = Vector((0.5 + 0.2 * swing, -0.55, 0.75)).normalized()
        pv.rotation_quaternion = v.normalized().rotation_difference(target)
        if abs(t - 0.75) < 1e-3:
            pc.blink(p["eyes"])
    p["crank"].rotation_euler.x = phi
    p["fwheel"].rotation_euler.x = phi
    for sx, th, sh, ft in p["legs"]:
        a = phi + (0 if sx > 0 else math.pi)
        py = F.y - math.sin(a) * CRANK
        pz = F.z + math.cos(a) * CRANK + 0.05 - p["kid"].location.z
        ky, kz = _ik(HIP_Y, HIP_Z, py, pz)
        th.rotation_euler.x = _aim(ky - HIP_Y, kz - HIP_Z)
        sh.location.y, sh.location.z = ky, kz
        sh.rotation_euler.x = _aim(py - ky, pz - kz)
        ft.location.y, ft.location.z = py, pz
