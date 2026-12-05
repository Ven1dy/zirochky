"""Girl bike 'Велосипедистка': a girl in a pink dress on a mint step-through city bike
with a wicker basket (flowers + a plush bunny peeking out), a bell and handlebar
ribbons. Big pink helmet with a flower, blonde pigtails + ponytail that bounce,
legs pedal."""
import math

from mathutils import Vector

import _big_common as bc
import _pets_common as pc
import _rider_common as rc

MINT = "#3fd6b0"
LMINT = "#9ff0d8"
PINK = "#ff6fae"
LPINK = "#ffb3d4"
HOTPINK = "#ff4f9a"
SKIN = "#f7cfa6"
HAIR = "#f5b13d"
HAIR_D = "#e0952a"
HELMET = "#ff7ab8"
WHITE = "#ffffff"
YELLOW = "#ffd23f"
LILAC = "#b58cff"
WICKER = "#e3a865"
WICKER_D = "#b9783f"
SADDLE = "#8a4b6a"
SHOE = "#ff5fa2"

BIKE_TURN = math.radians(120)    # 6 spokes -> 20 deg per frame, seamless loop
BB = Vector((0, 0.0, 0.42))
CRANK = 0.15
HIP_Y, HIP_Z = 0.26, 0.98
L1, L2 = 0.38, 0.39
LEG_X = 0.12
SC = 1.2
HEAD_TURN = 12


def heart_pts(s):
    pts = []
    for i in range(28):
        t = math.tau * i / 28
        x = 16 * math.sin(t) ** 3
        z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x * s / 16, z * s / 16))
    return pts


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    body.scale = (SC, SC, SC)
    p["body"] = body
    F = Vector((0, -0.66, 0.4))
    R = Vector((0, 0.62, 0.4))
    H = Vector((0, -0.5, 0.92))
    S = Vector((0, 0.27, 0.84))

    p["wheels"] = [rc.spoke_wheel(k, c, body, spokes=6, spoke_r=0.02, rim=HOTPINK, spoke=WHITE,
                                  wall=WHITE, hub=LPINK) for c in (F, R)]

    # --- step-through frame ------------------------------------------------------
    r = 0.05
    bc.tube(k, [H, H + Vector((0, 0.08, -0.22)), Vector((0, -0.24, 0.5)),
                Vector((0, -0.08, 0.42)), BB], r, MINT, parent=body)              # swoop tube
    bc.tube(k, [H + Vector((0, 0.03, -0.12)), H + Vector((0, 0.16, -0.32)),
                Vector((0, -0.04, 0.53)), Vector((0, 0.12, 0.55))], r * 0.75, MINT,
            parent=body)                                                         # 2nd swoop
    k.capsule(BB, S, r, MINT, parent=body)                                       # seat tube
    for sx in (-1, 1):
        k.capsule(BB + Vector((sx * 0.05, 0, 0)), R + Vector((sx * 0.06, 0, 0)), r * 0.7,
                  MINT, parent=body)                                             # chain stays
        k.capsule(S + Vector((sx * 0.04, 0, -0.06)), R + Vector((sx * 0.06, 0, 0)), r * 0.7,
                  MINT, parent=body)                                             # seat stays
        k.capsule(H + Vector((sx * 0.05, 0, -0.08)), F + Vector((sx * 0.06, 0, 0)), r * 0.75,
                  MINT, parent=body)                                             # fork
    k.cyl(H + Vector((0, 0, 0.02)), 0.065, 0.17, LPINK, axis="Z", bevel=0.02, parent=body)
    # full fenders
    bc.tube(k, bc.arc_pts(F, 0.44, -0.6, 1.3, 14), 0.045, LMINT, parent=body)
    bc.tube(k, bc.arc_pts(R, 0.44, -1.45, 0.5, 14), 0.045, LMINT, parent=body)
    # rear reflector on the fender tail
    bc.round_light(k, (0, 1.0, 0.62), 0.06, "#ff3b4a", facing=(0, 1, 0), parent=body,
                   depth=0.05)
    # chain guard with a heart on the visible (+x) side
    k.box((0.085, 0.3, 0.43), (0.03, 0.7, 0.17), LPINK, bevel=0.012, parent=body)
    bc.prism(k, heart_pts(0.065), 0.015, HOTPINK, (0.104, 0.3, 0.43), facing=(1, 0, 0),
             parent=body, line=False, unshaded=False)
    # spring saddle
    k.capsule(S, S + Vector((0, 0, 0.07)), 0.03, bc.CHROME, parent=body)
    for sx in (-1, 1):
        k.torus(S + Vector((sx * 0.07, 0.08, 0.07)), 0.025, 0.012, bc.CHROME, axis="Z",
                parent=body, line=False)
    k.ball(S + Vector((0, 0.0, 0.1)), (0.15, 0.17, 0.055), SADDLE, parent=body)

    # --- handlebar (swept back cruiser), grips, ribbons, bell ----------------------
    top = Vector((0, -0.5, 1.12))
    k.capsule(H, top, 0.03, bc.CHROME, parent=body)
    bar = [(-0.33, -0.31, 1.2), (-0.26, -0.42, 1.16), (0, -0.5, 1.12), (0.26, -0.42, 1.16),
           (0.33, -0.31, 1.2)]
    bc.tube(k, bar, 0.025, bc.CHROME, parent=body)
    p["streamers"] = []
    for sx in (-1, 1):
        k.capsule((sx * 0.3, -0.36, 1.18), (sx * 0.35, -0.28, 1.21), 0.042, WHITE, parent=body)
        st = k.pivot("streamer", (sx * 0.37, -0.25, 1.22), body)
        for j, col in enumerate((HOTPINK, MINT, YELLOW, LILAC)):
            off = (j - 1.5) * 0.022
            k.capsule((0, 0, off), (sx * 0.06, 0.24, off - 0.15), 0.016, col, parent=st,
                      line=False)
        p["streamers"].append(st)
    k.cyl((-0.17, -0.45, 1.175), 0.05, 0.035, bc.CHROME, axis="Z", bevel=0.01, parent=body)
    k.ball((-0.17, -0.45, 1.2), 0.048, HOTPINK, parent=body, segs=16)
    k.ball((-0.17, -0.45, 1.255), 0.015, bc.CHROME, parent=body, line=False, segs=8)

    # --- wicker basket with flowers and a bunny --------------------------------------
    bx, by, bz = 0.4, 0.28, 0.24
    bcn = Vector((0, -0.77, 1.0))
    k.box(bcn, (bx, by, bz), WICKER, bevel=0.04, parent=body)
    fy = bcn.y - by / 2 - 0.003
    for z in (-0.06, 0.02):
        k.box((0, fy, bcn.z + z), (bx - 0.05, 0.012, 0.022), WICKER_D, bevel=0.0, parent=body,
              line=False)
        for sx in (-1, 1):
            k.box((sx * (bx / 2 + 0.003), bcn.y, bcn.z + z), (0.012, by - 0.05, 0.022), WICKER_D,
                  bevel=0.0, parent=body, line=False)
    for x in (-0.12, -0.04, 0.04, 0.12):
        k.box((x, fy - 0.004, bcn.z - 0.02), (0.018, 0.012, bz - 0.06), WICKER_D, bevel=0.0,
              parent=body, line=False)
    k.box(bcn + Vector((0, 0, bz / 2)), (bx + 0.04, by + 0.04, 0.045), WICKER_D, bevel=0.02,
          parent=body)
    for sx in (-1, 1):
        k.capsule((sx * 0.1, -0.7, 0.88), (sx * 0.06, -0.64, 0.5), 0.016, bc.CHROME,
                  parent=body, line=False)
    # plush bunny peeking out (right half)
    bun = Vector((0.08, -0.78, 1.17))
    k.ball(bun, (0.1, 0.09, 0.085), WHITE, parent=body)
    for sx in (-1, 1):
        ear = k.pivot("ear", bun + Vector((sx * 0.045, 0.01, 0.06)), body)
        ear.rotation_euler.y = -sx * 0.25
        k.ball((0, 0, 0.09), (0.032, 0.022, 0.09), WHITE, parent=ear)
        k.ball((0, -0.016, 0.09), (0.017, 0.012, 0.065), LPINK, parent=ear, line=False, segs=12)
        k.ball(bun + Vector((sx * 0.035, -0.08, 0.01)), 0.014, k.flat(k.EYE), parent=body,
               line=False, segs=10)
        k.ball(bun + Vector((sx * 0.06, -0.065, -0.025)), (0.018, 0.008, 0.011),
               k.flat("#ff8fa3"), parent=body, line=False, segs=8)
    k.ball(bun + Vector((0, -0.088, -0.012)), (0.014, 0.01, 0.01), k.flat(HOTPINK),
           parent=body, line=False, segs=8)
    # flowers (left half)
    for (x, y, z, col, fz) in ((-0.12, -0.82, 1.25, HOTPINK, 0.2), (-0.03, -0.72, 1.3, YELLOW, 0.5),
                               (-0.15, -0.68, 1.22, LILAC, 0.6)):
        k.capsule((x * 0.7, y + 0.04, 1.1), (x, y, z), 0.012, "#3cb44a", parent=body, line=False)
        rc.flower(k, (x, y, z), (0, -1, fz), col, center=YELLOW if col != YELLOW else "#ff8c3a",
                  size=0.042, parent=body)
    k.ball((-0.08, -0.74, 1.15), (0.08, 0.05, 0.035), "#3cb44a", parent=body, segs=12)

    # --- crank + pedals ----------------------------------------------------------------
    crank = k.pivot("crank", BB, body)
    k.cyl((0.08, 0, 0), 0.12, 0.025, bc.CHROME, axis="X", bevel=0.008, parent=crank)
    bc.prism(k, heart_pts(0.06), 0.012, HOTPINK, (0.097, 0, 0), facing=(1, 0, 0), parent=crank,
             line=False, unshaded=False)
    for sx, up in ((1, 1), (-1, -1)):
        k.capsule((sx * 0.1, 0, 0), (sx * 0.12, 0, up * CRANK), 0.022, bc.CHROME, parent=crank)
        k.box((sx * 0.16, 0, up * CRANK), (0.1, 0.07, 0.03), bc.DARK, bevel=0.01, parent=crank)
    p["crank"] = crank

    # --- girl --------------------------------------------------------------------------
    kid = k.pivot("kid", (0, 0, 0), body)
    p["kid"] = kid
    k.ball((0, 0.22, 1.0), (0.18, 0.17, 0.1), LPINK, parent=kid)                    # bloomers
    k.ball((0, 0.16, 1.25), (0.19, 0.16, 0.24), PINK, parent=kid)                   # bodice
    k.cone((0, 0.19, 1.03), 0.29, 0.16, 0.25, PINK, parent=kid)                     # skirt
    k.torus((0, 0.19, 0.91), 0.28, 0.028, WHITE, parent=kid)                        # hem
    for i in range(10):                                                             # polka dots
        a = i * math.tau / 10 + 0.3
        k.ball((math.cos(a) * 0.235, 0.19 + math.sin(a) * 0.235, 0.98), 0.026, k.flat(WHITE),
               parent=kid, line=False, segs=10)
    k.torus((0, 0.13, 1.46), 0.1, 0.035, WHITE, parent=kid)                         # collar
    bc.prism(k, heart_pts(0.06), 0.02, WHITE, (0, 0.0, 1.27), facing=(0, -1, 0.15), parent=kid,
             line=False, unshaded=False)
    # big bow on the back of the dress (reads well from behind)
    bow = Vector((0, 0.34, 1.1))
    for sx in (-1, 1):
        o = k.ball(bow + Vector((sx * 0.1, 0, 0.01)), (0.1, 0.04, 0.065), MINT, parent=kid)
        o.rotation_euler.y = sx * 0.25
        k.capsule(bow + Vector((sx * 0.03, 0.0, -0.02)), bow + Vector((sx * 0.08, 0.02, -0.14)),
                  0.028, MINT, parent=kid)
    k.ball(bow, (0.04, 0.045, 0.04), LMINT, parent=kid, segs=16)

    # head
    hc = Vector((0, 0.0, 1.72))
    head = k.pivot("head", hc, kid)
    p["head"] = head
    k.ball((0, 0, 0), 0.28, SKIN, parent=head)
    hair = k.mat(HAIR, gloss=False)
    for sx in (-1, 1):
        k.ball((sx * 0.275, 0.03, -0.02), (0.05, 0.04, 0.06), SKIN, parent=head, segs=12)
        k.ball((sx * 0.18, 0.16, -0.03), 0.1, hair, parent=head, line=False, segs=16)
    k.ball((0, 0.15, -0.05), (0.17, 0.13, 0.13), hair, parent=head, line=False)
    # fringe peeking under the helmet
    for x, s in ((-0.13, 0.07), (0.0, 0.08), (0.13, 0.07)):
        k.ball((x, -0.215, 0.1), (s, 0.04, 0.05), hair, parent=head, line=False, segs=12)
    # helmet + flower
    k.ball((0, 0.05, 0.13), (0.315, 0.325, 0.235), HELMET, parent=head)
    for sx in (-1, 1):
        bc.tube(k, rc.helmet_arc((0, 0.05, 0.13), (0.315, 0.325, 0.235), sx * 0.45, 0.5, 2.6,
                                 out=0.004), 0.022, LPINK, parent=head, line=False)
    bc.tube(k, rc.helmet_arc((0, 0.05, 0.13), (0.315, 0.325, 0.235), 0.0, 0.3, 2.75), 0.04,
            WHITE, parent=head)
    p["flower"] = rc.flower(k, (0.17, 0.0, 0.33), (0.5, -0.15, 1.0), WHITE, center=YELLOW,
                            size=0.085, parent=head)
    for a in (0.6, 2.2):
        lf = k.ball((0.17 + math.cos(a) * 0.15, math.sin(a) * 0.1, 0.3), (0.06, 0.03, 0.025),
                    "#3cb44a", parent=head, segs=12)
        lf.rotation_euler.z = a
    # chin strap
    for sx in (-1, 1):
        k.capsule((sx * 0.25, -0.06, 0.03), (sx * 0.2, -0.12, -0.2), 0.014, HOTPINK,
                  parent=head, line=False)
    # pigtails at the sides + ponytail at the back (all bounce)
    p["pigtails"] = []
    for sx in (-1, 1):
        pt = k.pivot("pigtail", (sx * 0.27, 0.1, 0.03), head)
        k.ball((0, 0, 0), 0.05, HOTPINK, parent=pt, segs=16)
        k.capsule((sx * 0.04, 0.01, -0.03), (sx * 0.1, 0.04, -0.17), 0.065, hair, parent=pt)
        k.ball((sx * 0.115, 0.05, -0.22), (0.06, 0.055, 0.075), hair, parent=pt, segs=16)
        p["pigtails"].append((sx, pt))
    pony = k.pivot("pony", (0, 0.29, 0.04), head)
    k.ball((0, 0, 0), 0.055, MINT, parent=pony, segs=16)
    k.capsule((0, 0.03, -0.03), (0, 0.06, -0.2), 0.07, hair, parent=pony)
    k.ball((0, 0.07, -0.26), (0.055, 0.05, 0.075), hair, parent=pony, segs=16)
    p["pony"] = pony
    # face
    p["eyes"] = [k.eye((sx * 0.105, -0.242, 0.0), 0.088, parent=head,
                       facing=(sx * 0.35, -1, 0.0), look=(0.5, 0.0)) for sx in (-1, 1)]
    for sx in (-1, 1):   # lashes
        k.capsule((sx * 0.16, -0.235, 0.06), (sx * 0.2, -0.215, 0.09), 0.012, k.flat(k.EYE),
                  parent=head, line=False)
    bc.mouth(k, (0, -0.272, -0.09), 0.1, parent=head, facing=(0, -1, -0.25), depth=0.02)
    for sx in (-1, 1):
        k.blush((sx * 0.175, -0.205, -0.07), 0.05, parent=head, facing=(sx * 0.6, -1, 0))

    # arms: puff sleeve -> grip
    p["arms"] = []
    for sx in (-1, 1):
        sh = Vector((sx * 0.18, 0.12, 1.37))
        grip = Vector((sx * 0.31, -0.34, 1.19))
        pv = k.pivot("arm", sh, kid)
        pv.rotation_mode = "QUATERNION"
        v = grip - sh
        k.ball((0, 0, 0), 0.085, PINK, parent=pv, segs=16)
        k.capsule(v * 0.15, v, 0.045, SKIN, parent=pv)
        k.torus(v * 0.2, 0.045, 0.02, WHITE, parent=pv, line=False)
        k.ball(v, 0.06, SKIN, parent=pv, segs=16)
        p["arms"].append((pv, v))

    # legs
    p["legs"] = []
    for sx in (-1, 1):
        x = sx * LEG_X
        th = k.pivot("thigh", (x, HIP_Y, HIP_Z), kid)
        k.capsule((0, 0, 0), (0, 0, -L1 * 0.4), 0.075, LPINK, parent=th)
        k.capsule((0, 0, -L1 * 0.3), (0, 0, -L1), 0.055, SKIN, parent=th)
        sh = k.pivot("shin", (x, 0, 0), kid)
        k.capsule((0, 0, 0), (0, 0, -L2), 0.055, SKIN, parent=sh)
        k.cyl((0, 0, -L2 + 0.06), 0.062, 0.07, WHITE, axis="Z", bevel=0.015, parent=sh)
        ft = k.pivot("foot", (x, 0, 0), kid)
        k.ball((0, -0.04, 0.0), (0.075, 0.13, 0.065), SHOE, parent=ft)
        k.box((0, -0.04, -0.045), (0.13, 0.25, 0.03), WHITE, bevel=0.012, parent=ft)
        k.ball((0, -0.13, 0.02), (0.05, 0.03, 0.03), WHITE, parent=ft, line=False, segs=10)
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
        # peek over the shoulder so a cheek + eye show from behind
        p["head"].rotation_euler = (0.05, 0.06 * math.sin(t * T), math.radians(HEAD_TURN))
        for st in p["streamers"]:
            st.rotation_euler.x = 0.45 + 0.25 * math.sin(t * T * 2)
            st.rotation_euler.z = 0.1 * math.sin(t * T * 2 + 1)
        b = math.sin(t * T * 2)
        for sx, pt in p["pigtails"]:
            pt.rotation_euler.y = -sx * (0.75 + 0.3 * b)
            pt.rotation_euler.x = 0.5
        p["pony"].rotation_euler = (0.55 + 0.12 * b, 0.4 * math.sin(t * T), 0)
    else:
        phi = 0.5
        s = math.sin(t * T)
        body.location.z = 0.025 * max(0, s)
        p["kid"].location.z = 0.02 * s
        p["head"].rotation_euler = (0, -0.12 + 0.06 * s, 0)
        for st in p["streamers"]:
            st.rotation_euler.x = 0.15 * math.sin(t * T)
        for sx, pt in p["pigtails"]:
            pt.rotation_euler.y = -sx * 0.18 * math.sin(t * T * 2)
        p["pony"].rotation_euler = (0.2, 0.2 * s, 0)
        # wave with the right (+x, camera side) arm
        pv, v = p["arms"][1]
        swing = math.sin(t * T * 2)
        target = Vector((0.5 + 0.25 * swing, -0.35, 0.8)).normalized()
        pv.rotation_quaternion = v.normalized().rotation_difference(target)
        if abs(t - 0.75) < 1e-3:
            pc.blink(p["eyes"])
    p["crank"].rotation_euler.x = phi
    rc.pedal_legs(p["legs"], phi, BB, CRANK, HIP_Y, HIP_Z, L1, L2, p["kid"].location.z)
