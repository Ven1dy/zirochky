"""Unicorn 'Єдиноріг': pale lilac chibi foal with a golden spiral horn, chunky rainbow mane and
a big rainbow tail, pink hooves, sparkly lashed eyes and little star decals on the hip."""
import math

import _pets_common as pc

BODY = "#f7f0ff"
BELLY = "#ffffff"
HOOF = "#ff8fc0"
GOLD = "#ffc933"
RAINBOW = ["#ff5a6e", "#ff9a3c", "#ffe03f", "#5fd66a", "#4fb6ff", "#a678ff"]
STAR = "#ffd23f"


def rb(i):
    return RAINBOW[i % len(RAINBOW)]


def build(k):
    q = pc.quad(k, BODY, BELLY, paw=HOOF, pad=HOOF, body=(0.34, 0.44, 0.32), leg_r=0.1,
                paw_size=(0.115, 0.14, 0.09), neck=(0, -0.26, 0.7), tail=(0, 0.5, 0.7))
    torso, head = q["torso"], q["head"]
    br = (0.34, 0.44, 0.32)

    hc, hr = (0, -0.1, 0.36), (0.44, 0.4, 0.4)
    k.ball(hc, hr, BODY, parent=head)
    # muzzle
    mp, mn = pc.surf(hc, hr, 0, -26)
    mr = (0.19, 0.14, 0.13)
    k.ball(mp, mr, BODY, parent=head)
    for s in (-1, 1):
        p, n = pc.surf(mp, mr, s * 22, 0)
        k.ball(p + n * 0.0, (0.022, 0.016, 0.03), k.flat("#c58fd8"), parent=head, line=False, segs=10)
    op, on = pc.surf(mp, mr, 0, -32)
    k.smile(op + on * 0.01, 0.1, head, facing=on, thick=0.012)
    eyes, _ = pc.face(k, head, hc, hr, eye_az=29, eye_el=5, eye=0.125, blush_az=50, blush_el=-16,
                      blush=0.08, mouth=None, iris="#b86bff", lash=0.022)

    # pointy ears
    ears = []
    for s in (-1, 1):
        ep = k.pivot("ear", (s * 0.26, 0.0, 0.7), head)
        ep.rotation_euler = (pc.rad(-6), pc.rad(s * 14), 0)
        shp = k.pivot("earshape", (0, 0, 0), ep)
        shp.scale = (1, 0.6, 1)
        k.cone((0, 0, 0.06), 0.1, 0.02, 0.24, BODY, parent=shp)
        k.cone((0, -0.05, 0.05), 0.06, 0.01, 0.16, k.mat("#ffb6d8", gloss=False), parent=shp, line=False)
        ears.append(ep)

    # golden spiral horn
    horn = k.pivot("horn", (0, -0.2, 0.72), head)
    horn.rotation_euler.x = pc.rad(-16)
    k.cone((0, 0, 0.2), 0.085, 0.012, 0.46, GOLD, parent=horn)
    for i in range(4):
        z = 0.06 + i * 0.1
        r = 0.082 - i * 0.017
        k.torus((0, 0, z), r, 0.016, "#ff9a1f", parent=horn, line=False)

    # forelock + back-of-head mane (rainbow tufts)
    mane = k.pivot("mane", (0, 0, 0), head)
    fl = [(-0.12, -0.3, 0.7, 0), (0.0, -0.33, 0.74, 2), (0.12, -0.3, 0.7, 4)]
    for x, y, z, c in fl:
        k.ball((x, y, z), (0.09, 0.08, 0.1), rb(c), parent=mane)
    # tufts down the back of the head and the neck
    for i in range(7):
        z = 0.78 - i * 0.12
        y = 0.14 + i * 0.05
        sx = 0.07 if i % 2 == 0 else -0.07
        r = 0.13 - i * 0.004
        k.ball((sx, y, z), (r, r * 0.85, r * 0.95), rb(i), parent=mane)
        k.ball((-sx * 0.8, y + 0.02, z - 0.05), (r * 0.9, r * 0.8, r * 0.9), rb(i + 3), parent=mane)

    # rainbow tail: fan of curling strands
    tail = q["tail"]
    for ci in range(6):
        dx = (ci - 2.5) * 0.052
        pts = [(dx * 0.5, 0, 0), (dx * 0.7, 0.08, 0.2), (dx * 0.9, 0.2, 0.36), (dx * 1.0, 0.36, 0.38),
               (dx * 1.3, 0.5, 0.24), (dx * 1.8, 0.56, 0.04), (dx * 2.4, 0.56, -0.16)]
        pc.chain(k, pts, 0.068, rb(ci), tail, taper=0.7)
        k.ball(pts[-1], 0.05, rb(ci), parent=tail)
    tail.rotation_euler.x = pc.rad(-6)

    # star decals on the hip (back view) and sides
    for s, (az, el, sz, col) in ((1, (160, 28, 0.09, "#ff7ab8")), (-1, (205, 14, 0.07, STAR))):
        p, n = pc.surf((0, 0, 0), br, az, el)
        pc.star_decal(k, p + n * 0.0, n, sz, col, torso, depth=0.02)
    p, n = pc.surf((0, 0, 0), br, 110, 10)
    pc.star_decal(k, p, n, 0.08, "#ff7ab8", torso, depth=0.02)
    p, n = pc.surf((0, 0, 0), br, -110, 10)
    pc.star_decal(k, p, n, 0.07, STAR, torso, depth=0.02)

    q.update(eyes=eyes, ears=ears, mane=mane, horn=horn)
    pc.scale_hero(k, 1.15)
    return pc.snapshot(q)


def pose(k, q, view, t):
    pc.restore(q)
    T = math.tau
    if view == "back":
        ph, c = pc.quad_run(q, t, kick=40, lift=0.12, amp=30)
        pc.rot(q["head"], z=40, y=-8, x=-6 + 3 * c)
        for i, e in enumerate(q["ears"]):
            s = -1 if i == 0 else 1
            pc.rot(e, y=-s * (10 + 14 * c), x=-6)
        pc.rot(q["mane"], y=8 * math.sin(T * ph * 2))
        pc.rot(q["tail"], y=18 * math.sin(T * ph * 2), x=8 * c)
    else:
        s = math.sin(T * t)
        q["torso"].scale = (1 - 0.01 * s, 1 - 0.01 * s, 1 + 0.03 * s)
        q["hips"].location.z += 0.015 * s
        pc.rot(q["head"], y=9 * s, z=-3)
        pc.rot(q["mane"], y=5 * math.cos(T * t))
        pc.rot(q["tail"], y=14 * math.cos(2 * T * t), x=-30 + 4 * s)
        for i, e in enumerate(q["ears"]):
            sd = -1 if i == 0 else 1
            pc.rot(e, y=-sd * 6 * s)
        if abs(t - 0.5) < 1e-3:
            pc.blink(q["eyes"])
