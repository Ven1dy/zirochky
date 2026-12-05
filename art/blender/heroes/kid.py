"""Kid 'Малюк': chibi toddler in a pink outfit, brown hair with a top knot, blue sneakers."""
import math

import _pets_common as pc

PINK = "#ff8fab"
PINK_D = "#e8668b"
SKIN = "#f7cfa6"
HAIR = "#8a5232"
SHOE = "#4a9dff"
WHITE = "#ffffff"
STAR = "#ffd23f"
TIE = "#ff4f86"
BAG = "#7cc8ff"
BAG_D = "#4fa8f0"


def build(k):
    p = {}
    hips = k.pivot("hips", (0, 0, 0))
    torso = k.pivot("torso", (0, 0, 0.32), hips)

    # --- body (pink top + darker shorts) ---
    k.ball((0, 0, 0.33), (0.33, 0.29, 0.34), PINK, parent=torso)
    k.ball((0, 0, 0.08), (0.31, 0.275, 0.17), PINK_D, parent=torso)
    k.torus((0, 0, 0.6), 0.15, 0.045, WHITE, parent=torso)
    sp, sn = pc.surf((0, 0, 0.33), (0.33, 0.29, 0.34), 0, 8)
    pc.star_decal(k, sp, sn, 0.11, STAR, torso, depth=0.03)
    # little backpack with a star
    k.box((0, 0.31, 0.36), (0.36, 0.16, 0.32), BAG, bevel=0.07, parent=torso)
    k.box((0, 0.34, 0.47), (0.37, 0.14, 0.12), BAG_D, bevel=0.05, parent=torso)
    pc.star_decal(k, (0, 0.39, 0.32), (0, 1, 0), 0.08, STAR, torso, depth=0.025)
    for s in (-1, 1):
        k.capsule((s * 0.13, 0.22, 0.54), (s * 0.15, 0.0, 0.62), 0.035, BAG_D, parent=torso)

    # --- arms ---
    p["arms"] = []
    for s in (-1, 1):
        a = k.pivot("arm", (s * 0.29, 0, 0.52), torso)
        k.capsule((0, 0, 0), (s * 0.07, 0, -0.2), 0.085, PINK, parent=a)
        k.ball((s * 0.085, 0, -0.29), 0.085, SKIN, parent=a)
        p["arms"].append(a)

    # --- head ---
    head = k.pivot("head", (0, 0, 0.62), torso)
    hc, hr = (0, 0, 0.46), (0.5, 0.45, 0.46)
    k.ball(hc, hr, SKIN, parent=head)

    hcap = ((0, 0.03, 0.5), (0.535, 0.5, 0.5))
    hairm = k.mat(HAIR, gloss=False)
    pc.sliced_ball(k, hcap[0], hcap[1], hairm,
                   [((0, -0.3, 0.3), (0, -0.62, -0.78)),     # face opening
                    ((0, 0, -0.2), (0, -0.55, -1.0))],       # nape / ears
                   parent=head, segs=64)
    for s in (-1, 1):
        pc.lock(k, hcap[0], hcap[1], s * 74, 14, (0.15, 0.07, 0.25), hairm, head, spin=s * 10,
                sink=0.045)
    for az, el, sz, sp in ((-30, 31, 0.16, 30), (4, 34, 0.18, -15), (36, 29, 0.14, -35)):
        pc.lock(k, hcap[0], hcap[1], az, el, (sz, sz * 0.45, sz * 0.75), hairm, head, spin=sp,
                sink=0.035)
    sp, sn = pc.surf(hcap[0], hcap[1], -38, 48)
    shine = k.ball((0, 0, 0), (0.12, 0.03, 0.05), k.flat("#c08454"), parent=head, line=False)
    pc.orient(shine, sn)
    shine.location = sp
    shine.rotation_quaternion = shine.rotation_quaternion @ pc.Quaternion((0, 1, 0), pc.rad(-30))
    knot = k.pivot("knot", (0, 0.06, 0.9), head)
    k.ball((0, 0, 0.13), 0.15, k.mat(HAIR, gloss=False), parent=knot)
    k.torus((0, 0, 0.02), 0.085, 0.045, TIE, parent=knot)
    eyes, _ = pc.face(k, head, hc, hr, eye_az=25, eye_el=-9, eye=0.12, blush_az=42, blush_el=-20,
                      blush=0.08, mouth_el=-27, mouth_w=0.11, mouth_h=0.08, iris="#8a5a3a")

    # --- legs ---
    p["legs"] = []
    p["knees"] = []
    for s in (-1, 1):
        hp = k.pivot("hip", (s * 0.14, 0, 0.42), hips)
        k.capsule((0, 0, 0), (0, 0, -0.12), 0.095, SKIN, parent=hp)
        kn = k.pivot("knee", (0, 0, -0.13), hp)
        k.capsule((0, 0, 0), (0, 0, -0.1), 0.085, SKIN, parent=kn)
        k.torus((0, 0, -0.12), 0.07, 0.035, WHITE, parent=kn)
        k.ball((0, -0.04, -0.2), (0.11, 0.16, 0.09), SHOE, parent=kn)
        k.ball((0, -0.04, -0.255), (0.118, 0.168, 0.04), WHITE, parent=kn)
        k.ball((0, -0.16, -0.22), (0.075, 0.05, 0.05), WHITE, parent=kn)
        p["legs"].append(hp)
        p["knees"].append(kn)

    p.update(hips=hips, torso=torso, head=head, knot=knot, eyes=eyes)
    return pc.snapshot(p)


def pose(k, p, view, t):
    pc.restore(p)
    T = math.tau
    if view == "back":
        ph = t + 1.0 / 12.0
        hips_ang = []
        for i, (hp, kn) in enumerate(zip(p["legs"], p["knees"])):
            pl = ph + (0.5 if i == 1 else 0.0)
            hang = -32 * math.cos(T * pl)
            swing = pc.bump(math.sin(T * (pl - 0.5)))
            pc.rot(hp, x=hang)
            pc.rot(kn, x=100 * swing ** 0.8)
            hp.location.z += 0.05 * swing
            hips_ang.append(hang)
        for i, a in enumerate(p["arms"]):
            s = -1 if i == 0 else 1
            pc.rot(a, x=-hips_ang[i] * 1.4, y=-s * 14)
        c = math.cos(2 * T * ph)
        p["hips"].location.z += 0.035 * (1 - c)
        sq = 0.04 * c
        p["torso"].scale = (1 + sq * 0.5, 1 + sq * 0.5, 1 - sq)
        pc.rot(p["torso"], x=7, z=5 * math.sin(T * ph))
        pc.rot(p["head"], z=72, y=-8 + 3 * math.sin(T * ph), x=-10)
        pc.rot(p["knot"], x=10 * c, y=6 * math.sin(T * ph))
    else:
        s = math.sin(T * t)
        p["torso"].scale = (1 - 0.012 * s, 1 - 0.012 * s, 1 + 0.025 * s)
        pc.rot(p["head"], y=6 * s, z=-6)
        pc.rot(p["knot"], y=-8 * s)
        # wave with the arm nearest the camera (+X side)
        pc.rot(p["arms"][1], y=-150 + 16 * math.cos(2 * T * t), x=-10)
        pc.rot(p["arms"][0], y=8)
        if abs(t - 0.5) < 1e-3:
            pc.blink(p["eyes"])
