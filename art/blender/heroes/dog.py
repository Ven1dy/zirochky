"""Dog 'Песик': floppy-eared chibi puppy with darker ear patches, wagging tail, pink tongue."""
import math

import _pets_common as pc

FUR = "#e0a15a"
DARK = "#b06a32"
CREAM = "#fff1dc"
NOSE = "#3a2b4d"
COLLAR = "#ff4d6a"
TAG = "#ffd23f"


def build(k):
    q = pc.quad(k, FUR, CREAM, paw=CREAM)
    torso, head = q["torso"], q["head"]

    hc, hr = (0, -0.12, 0.34), (0.46, 0.4, 0.4)
    k.ball(hc, hr, FUR, parent=head)
    # eye patch around the camera-side eye
    pc.lock(k, hc, hr, 30, 3, (0.17, 0.06, 0.18), DARK, head, sink=0.045)
    # muzzle, nose, mouth, tongue
    mp, mn = pc.surf(hc, hr, 0, -24)
    mc = mp + mn * 0.0
    mr = (0.2, 0.14, 0.14)
    k.ball(mc, mr, CREAM, parent=head)
    np_, nn = pc.surf(mc, mr, 0, 28)
    k.ball(np_ + nn * 0.01, (0.07, 0.05, 0.05), k.mat(NOSE), parent=head)
    op, on = pc.surf(mc, mr, 0, -22)
    pc.open_mouth(k, op + on * 0.004, on, 0.075, 0.06, head, tongue=False)
    tongue = k.pivot("tongue", op + on * 0.02 + pc.Vector((0, 0, -0.03)), head)
    k.ball((0, -0.01, -0.04), (0.05, 0.03, 0.06), pc.TONGUE, parent=tongue)
    eyes, _ = pc.face(k, head, hc, hr, eye_az=30, eye_el=4, eye=0.105, blush_az=50, blush_el=-16,
                      blush=0.075, mouth=None, iris="#7a4a2a")
    # floppy ears
    ears = []
    for s in (-1, 1):
        ep = k.pivot("ear", (s * 0.3, 0.02, 0.71), head)
        k.ball((0, 0, 0), (0.1, 0.1, 0.07), k.mat(DARK, gloss=False), parent=ep)
        e = k.ball((s * 0.08, 0, -0.15), (0.07, 0.12, 0.22), k.mat(DARK, gloss=False), parent=ep)
        e.rotation_euler.y = pc.rad(s * 18)
        ears.append(ep)
    # a little hair tuft
    for i, (x, z, r) in enumerate(((-0.05, 0.76, 0.06), (0.04, 0.78, 0.07))):
        k.ball((x, -0.14, z), (r, r * 0.8, r * 1.1), FUR, parent=head)
    # collar with a star tag
    k.torus((0, -0.06, 0.0), 0.22, 0.05, COLLAR, parent=head)
    pc.star_decal(k, (0, -0.3, -0.06), (0, -1, -0.2), 0.065, TAG, head, depth=0.025)

    # tail
    tail = q["tail"]
    pc.chain(k, [(0, 0, 0), (0, 0.08, 0.16), (0, 0.06, 0.34)], 0.075, FUR, tail)
    k.ball((0, 0.04, 0.42), (0.085, 0.085, 0.1), CREAM, parent=tail)
    tail.rotation_euler.x = pc.rad(-10)

    q.update(eyes=eyes, ears=ears, tongue=tongue)
    pc.scale_hero(k, 1.2)
    return pc.snapshot(q)


def pose(k, q, view, t):
    pc.restore(q)
    T = math.tau
    if view == "back":
        ph, c = pc.quad_run(q, t, kick=48, lift=0.12, amp=30)
        pc.rot(q["head"], z=50, y=-12, x=-8 + 3 * c)
        for i, e in enumerate(q["ears"]):
            s = -1 if i == 0 else 1
            pc.rot(e, y=-s * (30 + 22 * c), x=-6)
        pc.rot(q["tail"], y=32 * math.sin(T * ph * 2))
        pc.rot(q["tongue"], y=10 * math.sin(T * ph))
    else:
        s = math.sin(T * t)
        q["torso"].scale = (1 - 0.01 * s, 1 - 0.01 * s, 1 + 0.03 * s)
        q["hips"].location.z += 0.01 * s
        pc.rot(q["head"], y=8 * s, z=-4)
        pc.rot(q["tail"], y=28 * math.cos(2 * T * t))
        for i, e in enumerate(q["ears"]):
            sd = -1 if i == 0 else 1
            pc.rot(e, y=-sd * 6 * s)
        if abs(t - 0.25) < 1e-3:
            pc.rot(q["ears"][1], y=-25)
        if abs(t - 0.5) < 1e-3:
            pc.blink(q["eyes"])
