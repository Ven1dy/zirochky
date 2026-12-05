"""Girl scooter 'Даринка': a little girl in a sky-blue star helmet, brown bouncy pigtails
with yellow bows, a pink star T-shirt, a mint tutu skirt and yellow sneakers, riding a
purple kick scooter with light-up pastel wheels and handlebar streamers. She kicks the
road with one foot (kick / lift / return), pigtails and streamers flap; idle: she stands
on the deck and waves."""
import math

from mathutils import Vector

import _big_common as bc
import _pets_common as pc

PURPLE = "#a66bff"
PURPLE_D = "#7f45e0"
PURPLE_L = "#c9a6ff"
GLOW1 = "#8ff4ff"      # light-up tyre
GLOW2 = "#ff9fd8"
YELLOW = "#ffd23f"
MINT = "#3fd6b0"
PINK = "#ff6fae"
SKIN = "#f7cfa6"
HAIR = "#8a5a3c"
HELMET = "#5fd0f0"
HELMET_D = "#3fa8d6"
SHOE = "#ffd23f"
WHITE = "#ffffff"

S = 1.2
KO = Vector((0, 0.1, 0.14))            # kid pivot offset (stands on the deck)
HIP = Vector((0.0, 0.0, 0.64))         # hip height in kid-local space (x added per leg)
LEG_X = 0.1
L1 = L2 = 0.41
DECK_TOP = 0.14
FOOT = 0.06                            # foot pivot height above its support
FW = Vector((0, -0.6, 0.2))            # front wheel centre
RW = Vector((0, 0.78, 0.2))           # rear wheel centre
WR_F, WR_R = 0.2, 0.2


def glow_wheel(k, c, R, parent, name):
    p = k.pivot(name, c, parent)
    k.torus((0, 0, 0), R, 0.072, k.flat(GLOW1 if name == "fw" else GLOW2), axis="X", parent=p)
    k.torus((0, 0, 0), R - 0.07, 0.018, WHITE, axis="X", parent=p, line=False)
    for i, col in enumerate((PINK, YELLOW, MINT)):
        a = i * math.tau / 3
        e = (0, -math.sin(a) * (R - 0.07), math.cos(a) * (R - 0.07))
        k.capsule((0, 0, 0), e, 0.026, col, parent=p)
    k.cyl((0, 0, 0), 0.06, 0.13, PURPLE_L, axis="X", bevel=0.02, parent=p)
    return p


def ik3(H, F, pole=Vector((0, -1, 0))):
    """Knee position for a 2-bone leg from H to F with the knee bending toward pole."""
    d = F - H
    D = min(d.length, L1 + L2 - 1e-3)
    u = d.normalized()
    a = (L1 * L1 - L2 * L2 + D * D) / (2 * D)
    h = math.sqrt(max(L1 * L1 - a * a, 0.0))
    perp = pole - u * pole.dot(u)
    perp = perp.normalized()
    return H + u * a + perp * h, H + u * D


def aim(obj, v):
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(Vector(v).normalized())


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    p["body"] = body

    # --- scooter -------------------------------------------------------------------
    p["fw"] = glow_wheel(k, FW, WR_F, body, "fw")
    p["rw"] = glow_wheel(k, RW, WR_R, body, "rw")
    k.box((0, 0.14, DECK_TOP - 0.03), (0.32, 1.02, 0.06), PURPLE, bevel=0.025, parent=body)
    k.box((0, 0.14, DECK_TOP + 0.003), (0.24, 0.88, 0.012), PURPLE_D, bevel=0.0, parent=body,
          line=False)
    bc.star(k, (0, 0.52, DECK_TOP + 0.01), 0.07, YELLOW, facing=(0, 0, 1), up=(0, -1, 0),
            parent=body, depth=0.012, line=False)
    # neck from the deck up to the stem, fork, stem, handlebar
    k.box((0, -0.4, 0.2), (0.2, 0.22, 0.16), PURPLE, bevel=0.04, parent=body)
    for sx in (-1, 1):
        k.capsule((sx * 0.07, -0.52, 0.5), (sx * 0.07, -0.6, 0.2), 0.03, PURPLE_D, parent=body)
    k.capsule((0, -0.5, 0.2), (0, -0.42, 1.0), 0.04, PURPLE, parent=body)
    k.cyl((0, -0.5, 0.44), 0.055, 0.1, bc.CHROME, axis="Z", bevel=0.02, parent=body)
    k.capsule((-0.4, -0.4, 1.04), (0.4, -0.4, 1.04), 0.028, bc.CHROME, parent=body)
    k.cyl((0, -0.42, 1.0), 0.05, 0.1, PURPLE_D, axis="Z", bevel=0.02, parent=body)
    # rear fender + brake + light
    bc.tube(k, bc.arc_pts(RW, WR_R + 0.09, -0.15, 1.45, 12), 0.035, PURPLE, parent=body)
    bc.tube(k, [(0, 0.62, 0.16), (0, 0.67, 0.3), (0, 0.78, 0.44)], 0.02, PURPLE_D, parent=body,
            line=False)
    bc.round_light(k, (0, 1.0, 0.36), 0.055, "#ff3b4a", facing=(0, 1, 0), parent=body,
                   depth=0.05)
    # handlebar grips + streamers
    p["streamers"] = []
    for sx in (-1, 1):
        k.capsule((sx * 0.3, -0.4, 1.04), (sx * 0.43, -0.4, 1.04), 0.045, YELLOW, parent=body)
        st = k.pivot("streamer", (sx * 0.45, -0.4, 1.04), body)
        for j, col in enumerate((PINK, MINT, YELLOW, PURPLE_L)):
            off = (j - 1.5) * 0.024
            k.capsule((0, 0, off), (sx * 0.14, 0.42, off - 0.14), 0.022, col, parent=st,
                      line=False)
        p["streamers"].append(st)
    k.ball((0, -0.43, 1.0 + 0.1), (0.07, 0.04, 0.045), PINK, parent=body, segs=16)   # bell

    # --- girl ------------------------------------------------------------------------
    kid = k.pivot("kid", KO, body)
    p["kid"] = kid
    tc, tr = Vector((0, -0.03, 0.9)), Vector((0.19, 0.16, 0.22))
    k.ball(tc, tr, PINK, parent=kid)                                                # T-shirt
    k.cone((0, 0.0, 0.72), 0.3, 0.17, 0.26, MINT, parent=kid)                       # tutu
    k.torus((0, 0.0, 0.6), 0.29, 0.03, "#8ff0d8", parent=kid)                       # hem
    k.torus((0, -0.03, 1.08), 0.1, 0.028, WHITE, parent=kid)                        # collar
    for az, el in ((0, 6), (180, 8)):                                               # shirt stars
        sp, sn = pc.surf(tc, tr, az, el)
        bc.star(k, sp + sn * 0.006, 0.085, YELLOW, facing=sn, up=(0, 0, 1), parent=kid,
                depth=0.02, line=False)
    # puffy back bow on the skirt (reads from behind)
    sash = k.pivot("sash", (0, 0.22, 0.8), kid)
    p["sash"] = sash
    for sx in (-1, 1):
        o = k.ball((sx * 0.08, 0.02, 0.01), (0.085, 0.035, 0.055), YELLOW, parent=sash)
        o.rotation_euler.y = math.radians(sx * 15)
    k.ball((0, 0.04, 0), 0.04, "#ffe680", parent=sash, segs=16)

    # head
    hc = Vector((0, -0.06, 1.37))
    head = k.pivot("head", hc, kid)
    p["head"] = head
    k.ball((0, 0, 0), 0.29, SKIN, parent=head)
    hairm = k.mat(HAIR, gloss=False)
    k.ball((0, 0.07, -0.03), (0.28, 0.26, 0.25), hairm, parent=head)                # back hair
    for sx in (-1, 1):
        k.ball((sx * 0.28, 0.03, -0.02), (0.05, 0.04, 0.06), SKIN, parent=head, segs=12)
        k.ball((sx * 0.24, -0.1, -0.02), (0.07, 0.08, 0.1), hairm, parent=head, segs=16)
    for x, s in ((-0.1, 0.07), (0.1, 0.07), (0.0, 0.08)):                           # fringe
        k.ball((x, -0.235, 0.09), (s, 0.04, 0.05), hairm, parent=head, line=False, segs=12)
    # pigtails with bows (bounce)
    p["tails"] = []
    for sx in (-1, 1):
        tp = k.pivot("tail", (sx * 0.25, 0.12, 0.0), head)
        for (ox, oy, oz, r) in ((0.06, 0.02, 0.0, 0.085), (0.13, 0.04, -0.07, 0.085),
                                (0.18, 0.05, -0.16, 0.08), (0.2, 0.05, -0.25, 0.065)):
            k.ball((sx * ox, oy, oz), r, hairm, parent=tp, segs=20)
        bow = k.pivot("bow", (sx * 0.05, 0.09, 0.07), tp)
        pc.orient(bow, (sx * 0.4, 0.75, 0.5))
        for sz in (-1, 1):
            o = k.ball((0, 0, sz * 0.07), (0.06, 0.028, 0.08), YELLOW, parent=bow, segs=16)
            o.rotation_euler.y = math.radians(sz * 12)
        k.ball((0, -0.02, 0), 0.04, "#ffe680", parent=bow, segs=16)
        p["tails"].append((sx, tp))
    # helmet with stars
    hcen, hrad = Vector((0, 0.054, 0.129)), Vector((0.322, 0.333, 0.236))
    k.ball(hcen, hrad, HELMET, parent=head)
    k.ball((0, -0.247, 0.075), (0.225, 0.095, 0.038), HELMET_D, parent=head)        # visor
    for az, el, sz in ((0, 62, 0.075), (-48, 38, 0.06), (48, 38, 0.06), (180, 50, 0.07),
                       (135, 24, 0.055), (-135, 24, 0.055), (92, 8, 0.05), (-92, 8, 0.05)):
        sp, sn = pc.surf(hcen, hrad, az, el)
        bc.star(k, sp + sn * 0.004, sz, YELLOW, facing=sn, up=(0, 0, 1), parent=head,
                depth=0.014, line=False)
    for sx in (-1, 1):                                                              # strap
        k.capsule((sx * 0.25, -0.06, 0.03), (sx * 0.2, -0.12, -0.2), 0.014, HELMET_D,
                  parent=head, line=False)
    # face
    p["eyes"] = [k.eye((sx * 0.113, -0.249, 0.0), 0.09, parent=head,
                       facing=(sx * 0.35, -1, 0.0), look=(0.5, 0.0)) for sx in (-1, 1)]
    for sx in (-1, 1):
        k.capsule((sx * 0.17, -0.235, 0.06), (sx * 0.215, -0.215, 0.1), 0.014, k.flat(k.EYE),
                  parent=head, line=False)
    bc.mouth(k, (0, -0.284, -0.095), 0.1, parent=head, facing=(0, -1, -0.25), depth=0.02)
    for sx in (-1, 1):
        k.blush((sx * 0.18, -0.215, -0.075), 0.05, parent=head, facing=(sx * 0.6, -1, 0))

    # arms: puff sleeve + forearm -> grip (grip is in world space, converted to kid-local)
    p["arms"] = []
    for sx in (-1, 1):
        sh = Vector((sx * 0.17, -0.03, 1.04))
        grip = Vector((sx * 0.37, -0.4, 1.04)) - KO
        pv = k.pivot("arm", sh, kid)
        pv.rotation_mode = "QUATERNION"
        v = grip - sh
        k.ball((0, 0, 0), 0.075, PINK, parent=pv, segs=16)
        k.capsule((0, 0, 0), v * 0.35, 0.05, PINK, parent=pv)
        k.capsule(v * 0.3, v, 0.042, SKIN, parent=pv)
        k.ball(v, 0.058, SKIN, parent=pv, segs=16)
        p["arms"].append((pv, v))

    # legs: bare legs, white socks, yellow sneakers
    p["legs"] = []
    for sx in (-1, 1):
        x = sx * LEG_X
        th = k.pivot("thigh", (x, HIP.y, HIP.z), kid)
        th.rotation_mode = "QUATERNION"
        k.capsule((0, 0, 0), (0, 0, -L1), 0.062, SKIN, parent=th)
        sh = k.pivot("shin", (x, 0, 0), kid)
        sh.rotation_mode = "QUATERNION"
        k.capsule((0, 0, 0), (0, 0, -L2 * 0.9), 0.055, SKIN, parent=sh)
        k.capsule((0, 0, -L2 * 0.62), (0, 0, -L2 + 0.04), 0.065, WHITE, parent=sh)
        ft = k.pivot("foot", (x, 0, 0), kid)
        k.ball((0, -0.04, 0.0), (0.08, 0.13, 0.07), SHOE, parent=ft)
        k.box((0, -0.04, -0.05), (0.14, 0.26, 0.03), WHITE, bevel=0.012, parent=ft)
        k.ball((0, -0.13, 0.015), (0.05, 0.03, 0.03), WHITE, parent=ft, line=False, segs=10)
        p["legs"].append((sx, th, sh, ft))

    pc.scale_hero(k, S)
    return pc.snapshot(p)


def place_leg(leg, foot_w, bob, tilt=0.0):
    """Put a leg's foot at the world point foot_w (pre-scale space)."""
    sx, th, sh, ft = leg
    H = Vector((sx * LEG_X, HIP.y, HIP.z))
    F = foot_w - KO - Vector((0, 0, bob))
    K, F = ik3(H, F)
    aim(th, K - H)
    sh.location = K
    aim(sh, F - K)
    ft.location = F
    ft.rotation_euler.x = tilt


def sm(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def pose(k, p, view, t):
    pc.restore(p)
    T = math.tau
    legs = {l[0]: l for l in p["legs"]}
    stand_foot = Vector((-LEG_X, 0.12, DECK_TOP + FOOT))
    if view == "back":
        for w in p["fw"], p["rw"]:
            w.rotation_euler.x = t * T
        bob = 0.02 * math.sin(t * T * 2)
        p["kid"].location.z += bob
        # kick cycle for the right leg: push back on the ground, lift, swing forward
        u = t
        if u < 0.4:
            s = u / 0.4
            y, z, tilt = -0.05 + 0.5 * s, FOOT, 0.5 * sm((s - 0.6) / 0.4)
        elif u < 0.6:
            s = sm((u - 0.4) / 0.2)
            y, z, tilt = 0.45 + 0.05 * s, FOOT + 0.36 * s, 0.5 + 0.4 * s
        else:
            s = sm((u - 0.6) / 0.4)
            y, z, tilt = 0.5 - 0.55 * s, FOOT + 0.36 * (1 - s * s), 0.9 * (1 - s)
        kick = Vector((0.25 - 0.03 * (1 - abs(2 * u - 1)), y, z))
        place_leg(legs[1], kick, bob, tilt)
        place_leg(legs[-1], stand_foot, bob)
        pc.rot(p["head"], z=14 + 4 * math.sin(t * T), y=-3 * math.sin(t * T), x=-4)
        for sx, tp in p["tails"]:
            pc.rot(tp, y=sx * (12 + 18 * math.sin(t * T * 2 + 0.6)), x=8)
        for st in p["streamers"]:
            st.rotation_euler.x = 0.5 + 0.25 * math.sin(t * T * 2)
            st.rotation_euler.z = 0.1 * math.sin(t * T * 2 + 1)
        pc.rot(p["sash"], z=7 * math.sin(t * T * 2))
        p["kid"].rotation_euler.z = 0.05 * math.sin(t * T)
    else:
        s = math.sin(t * T)
        bob = 0.015 * s
        p["kid"].location.z += bob
        for w in p["fw"], p["rw"]:
            w.rotation_euler.x = 0.0
        place_leg(legs[-1], stand_foot, bob)
        place_leg(legs[1], Vector((LEG_X, 0.26, DECK_TOP + FOOT)), bob)
        pc.rot(p["head"], y=-7 + 4 * s, z=-4)
        for sx, tp in p["tails"]:
            pc.rot(tp, y=sx * (6 + 10 * math.sin(t * T * 2)))
        for st in p["streamers"]:
            st.rotation_euler.x = 0.2 * s
        pc.rot(p["sash"], z=5 * s)
        pv, v = p["arms"][1]
        swing = math.sin(t * T * 2)
        target = Vector((0.5 + 0.2 * swing, -0.5, 0.8)).normalized()
        pv.rotation_quaternion = v.normalized().rotation_difference(target)
        if abs(t - 0.75) < 1e-3:
            pc.blink(p["eyes"])
