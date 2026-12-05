"""Cat 'Киця': ginger chibi kitten with stripes, pointy ears, curly tail, whiskers, bell collar."""
import math

import _pets_common as pc

FUR = "#f3a35c"
STRIPE = "#d9722a"
CREAM = "#fff1dc"
PINKY = "#ff9fb8"
COLLAR = "#3fc1c9"
BELL = "#ffd23f"


def build(k):
    q = pc.quad(k, FUR, CREAM, paw=FUR, body=(0.32, 0.44, 0.3), leg_r=0.098,
                paw_size=(0.11, 0.14, 0.085))
    torso, head = q["torso"], q["head"]
    br = (0.32, 0.44, 0.3)
    stripe_m = k.mat(STRIPE, gloss=False)
    # back stripes
    for az, el in ((180, 30), (180, 58), (180, 84)):
        pc.lock(k, (0, 0, 0), br, az, el, (0.2, 0.04, 0.045), stripe_m, torso, sink=0.025, line=False)
    for s in (-1, 1):
        for el in (10, 35):
            pc.lock(k, (0, 0, 0), br, s * 120, el, (0.045, 0.04, 0.12), stripe_m, torso, sink=0.025,
                    line=False)

    hc, hr = (0, -0.1, 0.33), (0.5, 0.4, 0.39)
    k.ball(hc, hr, FUR, parent=head)
    # chubby cheek fluff
    for s in (-1, 1):
        pc.lock(k, hc, hr, s * 72, -30, (0.17, 0.13, 0.12), FUR, head, sink=0.09)
    # forehead stripes
    for az, el, h in ((-16, 44, 0.09), (0, 48, 0.11), (16, 44, 0.09)):
        pc.lock(k, hc, hr, az, el, (0.032, 0.03, h), stripe_m, head, sink=0.022, line=False)
    # stripes on the back of the head
    for az, el, h in ((158, 30, 0.13), (180, 34, 0.15), (202, 30, 0.13)):
        pc.lock(k, hc, hr, az, el, (0.04, 0.03, h), stripe_m, head, sink=0.022, line=False)
    # muzzle puffs, nose, w-mouth
    for s in (-1, 1):
        pf = pc.lock(k, hc, hr, s * 9, -22, (0.085, 0.07, 0.07), CREAM, head, sink=0.035)
        pp = pf.location
        k.smile((pp.x - s * 0.01, pp.y - 0.068, pp.z - 0.02), 0.085, head, facing=(0, -1, 0.15),
                thick=0.014)
    np_, nn = pc.surf(hc, hr, 0, -13)
    nose = k.ball(np_ + nn * 0.035, (0.05, 0.032, 0.034), k.mat(PINKY), parent=head)
    # whiskers
    wm = k.flat(k.EYE)
    for s in (-1, 1):
        for dz, tilt in ((0.02, 0.05), (-0.03, -0.04)):
            a, an = pc.surf(hc, hr, s * 22, -20)
            a = a + an * 0.05 + pc.Vector((0, 0, dz))
            b = a + pc.Vector((s * 0.2, 0.03, tilt))
            k.capsule(a, b, 0.014, wm, parent=head, line=False)
    eyes, _ = pc.face(k, head, hc, hr, eye_az=29, eye_el=4, eye=0.11, blush_az=48, blush_el=-14,
                      blush=0.07, mouth=None, iris="#3faa5e", lash=0.02)
    # pointy ears with pink insides
    ears = []
    for s in (-1, 1):
        ep = k.pivot("ear", (s * 0.27, -0.06, 0.62), head)
        ep.rotation_euler = (pc.rad(-8), pc.rad(s * 10), 0)
        shp = k.pivot("earshape", (0, 0, 0), ep)
        shp.scale = (1, 0.6, 1)
        k.cone((0, 0, 0.09), 0.16, 0.025, 0.3, FUR, parent=shp)
        k.cone((0, -0.075, 0.07), 0.1, 0.012, 0.21, k.mat(PINKY, gloss=False), parent=shp,
               line=False)
        ears.append(ep)
    # collar with a bell
    k.torus((0, -0.05, 0.0), 0.21, 0.045, COLLAR, parent=head)
    bell = k.ball((0, -0.27, -0.06), 0.06, k.mat(BELL), parent=head)
    k.ball((0, -0.32, -0.08), (0.025, 0.012, 0.012), k.flat(k.EYE), parent=head, line=False)

    # curly tail (question mark) with a darker tip and stripe rings
    tail = q["tail"]
    pts = [(0, 0, 0), (0.02, 0.13, 0.16), (0.03, 0.15, 0.36), (-0.07, 0.12, 0.5),
           (-0.19, 0.1, 0.48), (-0.21, 0.1, 0.38)]
    pc.chain(k, pts, 0.062, FUR, tail, taper=0.85)
    k.ball((-0.21, 0.1, 0.37), 0.056, STRIPE, parent=tail)
    for i in (1, 2):
        a = pc.Vector(pts[i])
        k.torus(tuple(a + (pc.Vector(pts[i + 1]) - a) * 0.5), 0.058, 0.014, stripe_m, parent=tail,
                line=False).rotation_euler.x = pc.rad(-20 + 40 * (i - 1))
    tail.rotation_euler.x = pc.rad(-12)

    q.update(eyes=eyes, ears=ears)
    pc.scale_hero(k, 1.2)
    return pc.snapshot(q)


def pose(k, q, view, t):
    pc.restore(q)
    T = math.tau
    if view == "back":
        ph, c = pc.quad_run(q, t, kick=48, lift=0.12, amp=30)
        pc.rot(q["head"], z=60, y=-14, x=-8 + 3 * c)
        for i, e in enumerate(q["ears"]):
            s = -1 if i == 0 else 1
            pc.rot(e, x=-6 * c, y=s * 5 * c)
        pc.rot(q["tail"], y=22 * math.sin(T * ph), x=-8 * c)
    else:
        s = math.sin(T * t)
        q["torso"].scale = (1 - 0.01 * s, 1 - 0.01 * s, 1 + 0.03 * s)
        q["hips"].location.z += 0.01 * s
        pc.rot(q["head"], y=-7 * s, z=-4)
        pc.rot(q["tail"], y=18 * s)
        if abs(t - 0.75) < 1e-3:
            pc.rot(q["ears"][1], x=-18, y=12)
        if abs(t - 0.5) < 1e-3:
            pc.blink(q["eyes"])
