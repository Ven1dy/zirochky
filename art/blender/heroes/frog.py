"""Жабка: round little frog with eyes on top of the head, a big happy grin, a pale
belly and spots on the back. Its run is a bouncy hop cycle."""
import math

import _wild_common as wc

GREEN = "#62d26f"
BELLY = "#eef7a0"
SPOT = "#3fae55"
PAD = "#c8f07a"
TOE = "#f6ffb8"


def build(k):
    w = wc.W(k)
    p = {}
    mover = w.pivot("mover", (0, 0, 0))
    tor = w.pivot("torso", (0, 0, 0.3), mover)
    bc, br = (0, 0.04, 0.56), (0.47, 0.44, 0.4)
    w.ball(bc, br, GREEN, parent=tor)
    w.patch((0, -0.16, 0.52), (0.34, 0.3, 0.3), BELLY, parent=tor, thick=0.014)
    for (yw, pt, s) in ((160, 40, 0.09), (200, 28, 0.07), (180, 10, 0.06)):
        w.decal(bc, br, yw, pt, (s, 0.03, s * 0.85), k.flat(SPOT), parent=tor, inset=0.6)
    # hind legs (pivot at the hip): big thigh + flat webbed foot
    legs = []
    for sx in (1, -1):
        lp = w.pivot("leg", (sx * 0.3, 0.12, 0.36), mover)
        w.ball((sx * 0.4, 0.06, 0.24), (0.17, 0.25, 0.17), GREEN, parent=lp)
        w.ball((sx * 0.44, -0.13, 0.06), (0.16, 0.2, 0.06), GREEN, parent=lp)
        w.patch((sx * 0.44, -0.1, 0.012), (0.11, 0.13, 0.02), PAD, parent=lp, thick=0.0)
        for tx, ty in ((-0.1, -0.27), (0.0, -0.32), (0.1, -0.27)):
            w.ball((sx * 0.44 + tx, ty, 0.05), (0.05, 0.05, 0.04), TOE, parent=lp, segs=12,
                   line=False)
        legs.append(lp)
    # front legs
    arms = []
    for sx in (1, -1):
        ap = w.pivot("arm", (sx * 0.33, -0.2, 0.7), tor)
        w.capsule((sx * 0.33, -0.2, 0.68), (sx * 0.38, -0.3, 0.38), 0.085, GREEN, parent=ap)
        w.ball((sx * 0.39, -0.34, 0.35), (0.1, 0.1, 0.05), GREEN, parent=ap)
        for tx in (-0.06, 0.0, 0.06):
            w.ball((sx * 0.39 + tx, -0.43, 0.35), 0.035, TOE, parent=ap, segs=12, line=False)
        arms.append(ap)
    # head: wide and flat, eyes on top in bumps
    head = w.pivot("head", (0, -0.02, 0.86), tor)
    hc, hr = (0, -0.05, 1.12), (0.62, 0.5, 0.38)
    w.ball(hc, hr, GREEN, parent=head)
    w.decal(hc, hr, 0, 75, (0.09, 0.03, 0.07), k.flat(SPOT), parent=head, inset=0.6)
    w.decal(hc, hr, 180, 50, (0.12, 0.03, 0.09), k.flat(SPOT), parent=head, inset=0.6)
    w.decal(hc, hr, 150, 25, (0.07, 0.03, 0.06), k.flat(SPOT), parent=head, inset=0.6)
    eyes = []
    closed = []
    for sx in (1, -1):
        ec = (sx * 0.29, -0.1, 1.4)
        w.ball(ec, 0.22, GREEN, parent=head)
        eyes.append(w.eye(ec, 0.22, sx * 12, 12, 0.17, parent=head, inset=0.15, pupil=0.66))
        closed.append(w.happy_eye(ec, 0.22, sx * 12, 12, 0.17, parent=head))
    p["eyes"] = eyes
    p["closed"] = closed
    # big happy grin with a little tongue, nostrils, cheeks
    w.open_mouth(hc, hr, 0, -20, 0.25, 0.11, parent=head)
    w.smile(hc, hr, 0, -15, 34, 9, 0.018, parent=head)
    for sx in (1, -1):
        n, nn = wc.surf(hc, hr, wc.head_dir(sx * 9, 8))
        w.ball(n - nn * 0.01, (0.025, 0.02, 0.018), k.flat("#2f7a3d"), parent=head, line=False,
               segs=10)
        w.blush(hc, hr, sx * 46, -14, 0.09, parent=head)
    p.update(mover=mover, torso=tor, head=head, legs=legs, arms=arms)
    return wc.finish(p)


# hop keyframes (6 frames): body height, squash (z scale), leg swing, leg splay,
# arm swing, torso lean
HOP = [
    (0.00, 0.84, 0.0, 0.10, 0.1, 0.05),   # crouch
    (0.20, 1.14, 1.0, 0.00, 0.5, 0.20),   # launch: legs push back
    (0.40, 1.08, 1.3, -0.05, -0.8, 0.10),  # flying: legs trail, arms reach forward
    (0.30, 1.00, 0.7, 0.10, -1.0, -0.05),  # falling: legs come forward
    (0.03, 0.82, -0.25, 0.30, -0.3, 0.0),  # land: squash, splayed
    (0.00, 0.94, -0.05, 0.15, 0.0, 0.03),  # settle
]


def pose(k, p, view, t):
    wc.reset_rig(p)
    if view == "back":
        f = int(round(t * 6)) % 6
        z, sq, leg, splay, arm, lean = HOP[f]
        m = p["mover"]
        m.location.z = z
        m.scale = (1 + (1 - sq) * 0.6, 1 + (1 - sq) * 0.6, sq)
        p["torso"].rotation_euler = (lean, 0, 0)
        for leg_o in p["legs"]:
            side = 1 if leg_o["rest"][0] > 0 else -1
            leg_o.rotation_euler = (leg, side * -splay, 0)
        for a in p["arms"]:
            side = 1 if a["rest"][0] > 0 else -1
            a.rotation_euler = (arm, side * -0.15, 0)
        p["head"].rotation_euler = (math.radians(-18) + (0.06 if f in (1, 2) else -0.04),
                                    math.radians(5), math.radians(64))
    else:
        ph, frame = wc.idle_pose(p, t, dict(bob=0.05, squash=0.05, tilt=7))
        if frame == 1:
            p["mover"].location.z = 0.06
