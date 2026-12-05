"""Порося: cheerful pink piglet with a snout disc, floppy folded ears, a curly corkscrew tail and a mud splotch."""
import math

import _wild_common as wc

PINK = "#ffa8c0"
DEEP = "#f27ea2"
HOOF = "#d35a82"
INNER = "#ff8fb1"
NOSTRIL = "#8f2c52"
MUD = "#a0714f"
FLOWER = "#ffe14a"
PETAL = "#ffffff"


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, PINK, belly="#ffc4d6", pad=DEEP, beans=False, foot_col=HOOF,
                      body_r=(0.5, 0.45, 0.44), leg_r=0.15, arm_r=0.1, paw_r=0.12,
                      paw_col=PINK, foot_r=(0.19, 0.23, 0.12))
    head = p["head"]
    hc = (0, -0.02, 1.46)
    hr = (0.6, 0.54, 0.52)
    w.ball(hc, hr, PINK, parent=head)
    # floppy triangular ears folded forward
    ears = []
    for sx in (1, -1):
        base, n = wc.surf(hc, hr, wc.head_dir(sx * 40, 50))
        ep = w.pivot("ear", base - n * 0.04, head)
        tip = base + wc.Vector((sx * 0.2, -0.2, -0.04))
        w.drop(base + wc.Vector((0, 0.0, 0.05)), tip, 0.17, PINK, parent=ep, sharp=0.2, flat=0.55,
               roll=0.0)
        w.drop(base + wc.Vector((sx * 0.01, -0.05, 0.03)), tip + wc.Vector((-sx * 0.02, -0.02, 0.01)),
               0.09, INNER, parent=ep, sharp=0.2, flat=0.4, line=False)
        ears.append(ep)
    p["ears"] = ears
    # snout disc + nostrils
    sc, sn = wc.surf(hc, hr, wc.head_dir(0, -9))
    snout = w.pivot("snout", sc, head)
    p["extra"] = [snout]
    w.cyl(sc + wc.Vector((0, -0.03, 0)), 0.2, 0.15, DEEP, parent=snout, axis="Y", bevel=0.06)
    for sx in (1, -1):
        w.ball(sc + wc.Vector((sx * 0.068, -0.115, 0.0)), (0.034, 0.02, 0.055), NOSTRIL,
               parent=snout, line=False, segs=12)
    # happy open mouth under the snout
    w.open_mouth(hc, hr, 0, -36, 0.1, 0.085, parent=head)
    wc.face(w, p, hc, hr, eye_yaw=31, eye_pitch=13, eye_size=0.17, blush=(55, -6, 0.1))
    # little flower behind the right ear
    fb, fn = wc.surf(hc, hr, wc.head_dir(18, 62))
    for i in range(5):
        a = i * math.tau / 5
        w.ball(fb + fn * 0.04 + wc.Vector((math.cos(a) * 0.065, 0, math.sin(a) * 0.065)),
               0.04, PETAL, parent=head, line=False, segs=12)
    w.ball(fb + fn * 0.055, 0.04, FLOWER, parent=head, line=False, segs=12)
    # mud splotch on the bum (back view)
    mud = [((0.18, 0.43, 0.8), (0.12, 0.05, 0.1)), ((0.3, 0.36, 0.72), (0.06, 0.04, 0.05)),
           ((0.1, 0.45, 0.68), (0.045, 0.03, 0.04))]
    for c, s in mud:
        w.ball(c, s, k.flat(MUD), parent=p["torso"], line=False, segs=14)
    # curly corkscrew tail: spiral in the XZ plane behind the bum
    tc = wc.Vector((0, 0.5, 0.82))
    tl = w.pivot("tail", tc, p["torso"])
    pts = []
    n = 48
    for i in range(n):
        s = i / (n - 1)
        a = s * math.tau * 1.75 - 0.4
        r = 0.05 + 0.13 * s
        pts.append(tc + wc.Vector((math.sin(a) * r, 0.02 + 0.22 * s, 0.1 + math.cos(a) * r)))
    w.tube(pts, 0.05, PINK, parent=tl, line=True, flat=False)
    p["tails"] = [tl]
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        ph = wc.run_pose(p, t, dict(tail=0.55, ear=0.45, ear_axis="x", bob=0.1, kick=1.4))
        # curly tail springs: squash/stretch it
        tl = p["tails"][0]
        sp = 1.0 + 0.12 * math.sin(ph * 2)
        tl.scale = (1.0, 1.0, sp)
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.4, bob=0.04))
        sn = p["extra"][0]
        sn.scale = (1.0 + 0.1 * math.sin(ph * 3), 1.0, 1.0 - 0.1 * math.sin(ph * 3))
        sn.rotation_euler = (0, 0.12 * math.sin(ph * 3), 0)
        p["arms"][0].rotation_euler = (0, 0.1, 0)
