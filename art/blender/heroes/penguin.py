"""Пінгвін: round baby penguin -- dark back, white tummy and face, orange beak and
feet, flapping flippers, a waddle-run and a cosy red scarf."""
import math

import _wild_common as wc

DARK = "#2b2b2b"
WHITE = "#fbfbff"
ORANGE = "#ffa62b"
ORANGE_D = "#ff8a1f"
SCARF = "#ff4d6d"
STRIPE = "#ffe066"


def build(k):
    w = wc.W(k)
    p = {}
    mover = w.pivot("mover", (0, 0, 0))
    tor = w.pivot("torso", (0, 0, 0.3), mover)
    bc, br = (0, 0.02, 0.62), (0.5, 0.46, 0.52)
    w.ball(bc, br, DARK, parent=tor)
    w.patch((0, -0.17, 0.58), (0.38, 0.32, 0.42), WHITE, parent=tor, thick=0.014)
    # tail nub
    w.drop((0, 0.38, 0.36), (0, 0.52, 0.3), 0.1, DARK, parent=tor, sharp=0.65, flat=1.5)
    # feet: short legs, flat orange feet
    legs = []
    for sx in (1, -1):
        lp = w.pivot("leg", (sx * 0.22, 0.0, 0.22), mover)
        w.capsule((sx * 0.22, 0.0, 0.22), (sx * 0.23, -0.02, 0.1), 0.09, ORANGE_D, parent=lp)
        w.ball((sx * 0.24, -0.12, 0.06), (0.17, 0.22, 0.065), ORANGE, parent=lp)
        for tx in (-0.08, 0.0, 0.08):
            w.ball((sx * 0.24 + tx, -0.3, 0.05), (0.055, 0.06, 0.045), ORANGE, parent=lp,
                   line=False, segs=12)
        w.patch((sx * 0.24, -0.08, 0.012), (0.12, 0.15, 0.02), "#ffd07a", parent=lp, thick=0.0)
        legs.append(lp)
    # flippers (pivot at the shoulder; flap = rotation about Y)
    arms = []
    for sx in (1, -1):
        ap = w.pivot("arm", (sx * 0.44, 0.02, 0.86), tor)
        w.drop((sx * 0.44, 0.02, 0.88), (sx * 0.64, 0.02, 0.4), 0.15, DARK, parent=ap,
               sharp=0.45, flat=0.55, roll=math.pi / 2)
        arms.append(ap)
    # head
    head = w.pivot("head", (0, -0.02, 1.0), tor)
    hc, hr = (0, -0.02, 1.42), (0.56, 0.52, 0.5)
    w.ball(hc, hr, DARK, parent=head)
    # white face mask (heart-ish: two lobes around the eyes + chin)
    for sx in (1, -1):
        w.decal(hc, hr, sx * 24, 2, (0.26, 0.06, 0.3), k.mat(WHITE), parent=head, inset=0.75)
    w.decal(hc, hr, 0, -18, (0.3, 0.06, 0.2), k.mat(WHITE), parent=head, inset=0.75)
    # beak
    b0, bn = wc.surf(hc, hr, wc.head_dir(0, -6))
    w.drop(b0 - bn * 0.06, b0 + bn * 0.16 + wc.Vector((0, 0, -0.02)), 0.1, ORANGE, parent=head,
           sharp=0.3, flat=1.3)
    wc.face(w, p, hc, hr, eye_yaw=27, eye_pitch=10, eye_size=0.15, blush=(46, -10, 0.085),
            inset=0.2, pupil=0.68, parent=head)
    # baby feather tuft on top
    top, tn = wc.surf(hc, hr, wc.head_dir(0, 88))
    for (dx, ln, r) in ((-0.13, 0.17, 0.05), (0.0, 0.24, 0.06), (0.13, 0.17, 0.05)):
        b = top + wc.Vector((dx * 0.5, 0.02, -0.04))
        w.drop(b, b + wc.Vector((dx, 0.05, ln)), r, DARK, parent=head, sharp=0.25)
    # tiny smile under the beak
    w.smile(hc, hr, 0, -20, 9, 4, 0.016, parent=head)
    # scarf: ring around the neck + a fluttering end at the back
    w.torus((0, -0.01, 1.0), 0.4, 0.1, SCARF, parent=tor)
    for ang in (-50, 0, 50, 130, 180, 230):
        a = math.radians(ang)
        w.ball((math.sin(a) * 0.49, -0.01 - math.cos(a) * 0.49, 1.03), (0.035, 0.035, 0.035),
               k.flat(STRIPE), parent=tor, line=False, segs=12)
    sp = w.pivot("scarf", (0.18, 0.4, 0.98), tor)
    w.capsule((0.18, 0.4, 0.98), (0.26, 0.56, 0.7), 0.075, SCARF, parent=sp)
    w.ball((0.26, 0.56, 0.66), (0.09, 0.05, 0.06), SCARF, parent=sp)
    w.ball((0.22, 0.5, 0.82), (0.07, 0.06, 0.025), k.flat(STRIPE), parent=sp, line=False,
           segs=12)
    p.update(mover=mover, torso=tor, head=head, legs=legs, arms=arms, extra=[sp])
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    sp = p["extra"][0]
    if view == "back":
        ph = wc.run_pose(p, t, dict(kick=0.9, fwd=0.2, lift=0.13, bob=0.07, roll=0.2, sway=0.06,
                                    lean=0.08, head_turn=72, head_tilt=-24, arm=0.0))
        s = math.sin(ph)
        # flippers flap out and back
        for i, a in enumerate(p["arms"]):
            side = 1 if a["rest"][0] > 0 else -1
            a.rotation_euler = (0.25, side * -(0.25 + 0.45 * abs(math.sin(ph))), 0)
        # waddle: legs also splay outward with each step
        for i, leg in enumerate(p["legs"]):
            side = 1 if leg["rest"][0] > 0 else -1
            v = s if i == 0 else -s
            leg.rotation_euler = (leg.rotation_euler[0], side * -0.18 * max(0.0, v), 0)
        sp.rotation_euler = (-0.6 - 0.3 * abs(math.sin(ph * 1.0 + 0.8)), 0, 0.3 * math.sin(ph))
    else:
        ph, frame = wc.idle_pose(p, t, dict(tilt=7))
        for i, a in enumerate(p["arms"]):
            side = 1 if a["rest"][0] > 0 else -1
            a.rotation_euler = (0, side * -(0.15 + 0.5 * max(0.0, math.sin(ph * 2))), 0)
        sp.rotation_euler = (-0.1, 0, 0.1 * math.sin(ph))
