"""Duck 'Качка': round yellow chibi duckling, orange bill and webbed feet, flapping wings."""
import math

import _pets_common as pc

YEL = "#ffe14a"
BELLY = "#fff2a6"
BILL = "#ff9a2e"
BILL_D = "#f07a1a"


def build(k):
    p = {}
    hips = k.pivot("hips", (0, 0, 0))
    body = k.pivot("body", (0, 0, 0.18), hips)
    bc, br = (0, 0.06, 0.34), (0.42, 0.45, 0.38)
    k.ball(bc, br, YEL, parent=body)
    k.ball((0, -0.16, 0.28), (0.3, 0.26, 0.27), BELLY, parent=body)
    # perky tail tuft
    tail = k.pivot("tail", (0, 0.44, 0.44), body)
    shp = k.pivot("tailshape", (0, 0, 0), tail)
    shp.rotation_euler.x = pc.rad(-50)
    shp.scale = (1, 0.6, 1)
    k.cone((0, 0, 0.06), 0.15, 0.02, 0.26, YEL, parent=shp)
    # wings
    wings = []
    for s in (-1, 1):
        wp = k.pivot("wing", (s * 0.39, 0.06, 0.44), body)
        w = k.ball((s * 0.04, 0.05, -0.1), (0.075, 0.2, 0.15), YEL, parent=wp)
        w.rotation_euler.x = pc.rad(-28)
        for i in range(3):
            k.ball((s * 0.06, 0.13 + i * 0.03, -0.2 + i * 0.045), (0.05, 0.07, 0.05), YEL, parent=wp)
        wings.append(wp)

    # head
    head = k.pivot("head", (0, -0.08, 0.6), body)
    hc, hr = (0, -0.04, 0.37), (0.42, 0.38, 0.38)
    k.ball(hc, hr, YEL, parent=head)
    # tuft on top
    tuft = k.pivot("tuft", (0, -0.04, 0.73), head)
    for pts in (((0, 0, 0), (-0.03, -0.02, 0.12), (-0.1, 0.0, 0.17)),
                ((0, 0, 0), (0.02, 0.02, 0.15), (0.09, 0.05, 0.19)),
                ((0, 0, 0), (0.0, 0.05, 0.1), (0.0, 0.12, 0.13))):
        pc.chain(k, pts, 0.04, YEL, tuft, taper=0.75)
    # happy open bill
    bp, bn = pc.surf(hc, hr, 0, -16)
    bill = k.pivot("bill", bp, head)
    pc.orient(bill, (0, -1, 0.05))
    k.ball((0, -0.06, 0.02), (0.17, 0.13, 0.06), BILL, parent=bill)
    k.ball((0, -0.04, -0.05), (0.12, 0.1, 0.045), BILL_D, parent=bill)
    k.ball((0, -0.06, -0.025), (0.1, 0.08, 0.03), k.flat(pc.MOUTH), parent=bill, line=False)
    k.ball((0, -0.08, -0.045), (0.06, 0.05, 0.022), k.flat(pc.TONGUE), parent=bill, line=False)
    for s in (-1, 1):
        k.ball((s * 0.045, -0.16, 0.06), (0.016, 0.012, 0.01), k.flat(BILL_D), parent=bill,
               line=False, segs=10)
    eyes, _ = pc.face(k, head, hc, hr, eye_az=32, eye_el=8, eye=0.1, blush_az=52, blush_el=-12,
                      blush=0.07, mouth=None, iris="#4a6fd0")

    # legs with webbed feet
    legs = []
    for s in (-1, 1):
        lp = k.pivot("leg", (s * 0.16, 0.06, 0.22), hips)
        k.capsule((0, 0, 0), (0, 0, -0.15), 0.05, BILL, parent=lp)
        k.ball((0, -0.08, -0.185), (0.12, 0.15, 0.035), BILL, parent=lp)
        for tx in (-1, 0, 1):
            k.ball((tx * 0.07, -0.2 - (0.02 if tx == 0 else 0), -0.185), (0.045, 0.05, 0.034), BILL,
                   parent=lp, line=False)
        legs.append(lp)

    p.update(hips=hips, body=body, head=head, tuft=tuft, wings=wings, legs=legs, tail=tail,
             eyes=eyes)
    pc.scale_hero(k, 1.15)
    return pc.snapshot(p)


def pose(k, p, view, t):
    pc.restore(p)
    T = math.tau
    if view == "back":
        ph = t + 1.0 / 12.0
        for i, lp in enumerate(p["legs"]):
            pl = ph + (0.5 if i == 1 else 0.0)
            swing = pc.bump(math.sin(T * (pl - 0.5)))
            pc.rot(lp, x=-30 * math.cos(T * pl) + 45 * swing)
            lp.location.z += 0.12 * swing
        c = math.cos(2 * T * ph)
        roll = math.sin(T * ph)
        p["hips"].location.z += 0.04 * (1 - c)
        sq = 0.05 * c
        p["body"].scale = (1 + sq * 0.5, 1 + sq * 0.5, 1 - sq)
        pc.rot(p["body"], y=10 * roll, x=8, z=-6 * roll)
        for i, w in enumerate(p["wings"]):
            s = -1 if i == 0 else 1
            pc.rot(w, y=-s * (40 + 35 * c))
        pc.rot(p["head"], z=58, y=-10 - 4 * roll, x=-10)
        pc.rot(p["tuft"], x=12 * c, y=8 * roll)
        pc.rot(p["tail"], y=20 * roll)
    else:
        s = math.sin(T * t)
        p["body"].scale = (1 - 0.012 * s, 1 - 0.012 * s, 1 + 0.03 * s)
        pc.rot(p["head"], y=7 * s, z=-6)
        pc.rot(p["tuft"], y=-10 * s)
        for i, w in enumerate(p["wings"]):
            sd = -1 if i == 0 else 1
            pc.rot(w, y=-sd * (10 + 22 * max(0.0, math.cos(2 * T * t))))
        pc.rot(p["tail"], y=15 * s)
        if abs(t - 0.5) < 1e-3:
            pc.blink(p["eyes"])
