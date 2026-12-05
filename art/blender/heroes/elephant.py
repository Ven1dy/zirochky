"""Слоник: baby elephant - soft blue-grey, huge floppy pink-lined ears, a curvy trunk
raised in an S (trumpeting), hair tuft, blush, little tufted tail."""
import math

import _wild_common as wc

SKIN = "#9fb6d9"
BELLY = "#c4d3ec"
PINK = "#ffa9c0"
TUFT = "#6f86b3"
NAIL = "#f6eef2"

# trunk: segment length, radii, rest S-curve angles (rad about X; negative curls up)
SEG_L = 0.19
SEG_R = [0.150, 0.138, 0.126, 0.115, 0.105, 0.098]
S_ANG = [0.2, -0.3, -0.75, -0.55, 0.0, 0.4]
TRUNK_BASE = (0, -0.50, 1.22)


def build(k):
    w = wc.W(k)
    p = wc.chibi_body(w, SKIN, belly=BELLY, pad=PINK, beans=False, paw_r=0.0,
                      body_r=(0.47, 0.44, 0.43), foot_r=(0.21, 0.25, 0.12), leg_r=0.16,
                      foot_col=SKIN)
    head = p["head"]
    hc = (0, -0.02, 1.42)
    hr = (0.55, 0.52, 0.52)
    w.ball(hc, hr, SKIN, parent=head)

    # toenails on the feet
    for leg in p["legs"]:
        sxx = 1 if leg.location.x > 0 else -1
        for dx in (-0.07, 0.0, 0.07):
            w.ball((sxx * 0.26 + dx, -0.29, 0.07), (0.04, 0.025, 0.04), k.flat(NAIL), parent=leg,
                   line=False, segs=10)

    # huge ears hinged at the sides of the head; swing about Z
    ears = []
    for sx in (1, -1):
        hing, n = wc.surf(hc, hr, wc.head_dir(sx * 78, 12))
        ep = w.pivot("ear", hing, head)
        ec = hing + wc.Vector((sx * 0.25, 0.10, 0.07))
        w.ball(ec, (0.29, 0.055, 0.42), SKIN, parent=ep)
        w.patch(ec + wc.Vector((sx * 0.01, -0.045, -0.01)), (0.21, 0.03, 0.33), PINK, parent=ep,
                thick=0)
        ears.append(ep)
    p["ears"] = ears

    # hair tuft
    for yaw, ln in ((-16, 0.16), (0, 0.22), (16, 0.16)):
        b, n = wc.surf(hc, hr, wc.head_dir(0, 78))
        base = b + wc.Vector((0, 0.0, -0.06))
        tip = base + wc.Vector((math.sin(math.radians(yaw)) * 0.3, 0.0, ln + 0.05))
        w.drop(base, tip, 0.06, TUFT, parent=head, sharp=0.3)

    # trunk: chain of pivots (each a child of the previous), segment extends along -Y
    chain = []
    parent = head
    pos = wc.Vector(TRUNK_BASE)
    for i, r in enumerate(SEG_R):
        pv = w.pivot("trunk%d" % i, pos, parent)
        nxt = pos + wc.Vector((0, -SEG_L, 0))
        w.capsule(pos + wc.Vector((0, 0.02 if i == 0 else 0.0, 0)), nxt, r, SKIN, parent=pv)
        if i == 0:
            w.ball(pos + wc.Vector((0, 0.04, 0.0)), (0.2, 0.12, 0.17), SKIN, parent=pv, line=False)
        chain.append(pv)
        parent = pv
        pos = nxt
    # tip: pink end with nostril dots
    w.ball(pos + wc.Vector((0, 0.0, 0.0)), (0.1, 0.07, 0.1), PINK, parent=parent)
    for sx in (1, -1):
        w.ball(pos + wc.Vector((sx * 0.035, -0.05, 0.0)), 0.02, k.flat(wc.EYE), parent=parent,
               line=False, segs=8)
    p["trunk"] = chain
    for c in chain:
        c.rotation_mode = "XYZ"

    # face
    wc.face(w, p, hc, hr, eye_yaw=34, eye_pitch=12, eye_size=0.16, blush=(54, -8, 0.1))
    w.smile(hc, hr, -36, -24, 12, 7, 0.017, parent=head)
    # little tuft tail
    tl = w.pivot("tail", (0, 0.43, 0.55), p["torso"])
    w.capsule((0, 0.43, 0.55), (0, 0.55, 0.38), 0.045, SKIN, parent=tl)
    tl2 = w.pivot("tail2", (0, 0.55, 0.38), tl)
    w.ball((0, 0.57, 0.31), (0.07, 0.07, 0.1), TUFT, parent=tl2)
    p["tails"] = [tl, tl2]
    wc.finish(p)
    wc.remember(p["trunk"])
    return p


def _ears(p, a_fn):
    for i, ear in enumerate(p["ears"]):
        sx = 1 if ear["rest"][0] > 0 else -1
        ear.rotation_euler = (0, 0, sx * a_fn(i))


def _trunk(p, extra):
    for i, seg in enumerate(p["trunk"]):
        seg.rotation_euler = (S_ANG[i] + extra[i], 0, 0)


def pose(k, p, view, t):
    wc.reset_rig(p)
    for s in p["trunk"]:
        s.rotation_euler = (0, 0, 0)
    if view == "back":
        ph = wc.run_pose(p, t, dict(tail=0.45, ear=0.0, head_turn=8.0, head_tilt=-14.0))
        _ears(p, lambda i: 0.85 + 0.3 * math.sin(ph * 2 - 1.2 + 0.4 * i))
        _trunk(p, [0.05 * math.sin(ph * 2 - 0.5 * j) * (1 + j * 0.4) for j in range(6)])
        # side-to-side sway of the whole trunk
        for j, seg in enumerate(p["trunk"]):
            seg.rotation_euler = (seg.rotation_euler[0], 0, 0.12 * math.sin(ph - 0.5 * j))
    else:
        ph, frame = wc.idle_pose(p, t, dict(tail=0.4))
        _ears(p, lambda i: 0.5 + 0.22 * math.sin(ph * 2 - 0.8 + 0.5 * i))
        # trumpet: starts low at the muzzle, droops forward, then curls up and out to the side
        lift = 0.5 + 0.5 * math.sin(ph - 0.6)
        pit = [0.6, 0.4, -0.2, -0.9, -0.9, 0.4]
        yaw = [0.75, 1.0, 0.5, 0.0, 0.0, 0.0]
        for j, seg in enumerate(p["trunk"]):
            seg.rotation_euler = (pit[j] - (0.12 * lift if 2 <= j <= 4 else 0.0)
                                  + (0.2 * lift if j == 5 else 0.0), 0,
                                  yaw[j] + 0.05 * math.sin(ph * 2 - 0.5 * j))
