"""Bunny 'Зайчик': white chibi bunny, long ears with pink insides, fluffy pompom tail, hops."""
import math

import _pets_common as pc

FUR = "#fff7ef"
PINKY = "#ffb3c8"
NOSE = "#ff8fab"
BOW = "#b99cff"


def build(k):
    p = {}
    hips = k.pivot("hips", (0, 0, 0))
    body = k.pivot("body", (0, 0.06, 0.12), hips)        # squash/stretch origin near the ground
    bc, br = (0, 0.0, 0.32), (0.36, 0.37, 0.36)
    k.ball(bc, br, FUR, parent=body)
    k.ball((0, -0.17, 0.27), (0.25, 0.2, 0.26), "#ffffff", parent=body)   # fluffy chest
    # pompom tail: a little cloud of balls
    tail = k.pivot("tail", (0, 0.36, 0.3), body)
    for (x, y, z, r) in ((0, 0.04, 0, 0.12), (-0.07, 0.02, 0.06, 0.08), (0.07, 0.02, 0.06, 0.08),
                         (-0.07, 0.03, -0.05, 0.08), (0.07, 0.03, -0.05, 0.08), (0, 0.07, 0.07, 0.08)):
        k.ball((x, y, z), r, "#ffffff", parent=tail)

    # front paws
    paws = []
    for s in (-1, 1):
        pp = k.pivot("paw", (s * 0.17, -0.22, 0.4), body)
        k.capsule((0, 0, 0), (s * 0.02, -0.04, -0.16), 0.075, FUR, parent=pp)
        paws.append(pp)
    # big hind feet with pink pads
    feet = []
    for s in (-1, 1):
        fp = k.pivot("foot", (s * 0.22, 0.12, 0.16), hips)
        k.ball((s * 0.02, 0.0, 0.0), (0.15, 0.17, 0.16), FUR, parent=fp)      # haunch
        k.ball((0, -0.12, -0.1), (0.12, 0.23, 0.07), FUR, parent=fp)          # long foot
        k.ball((0, -0.08, -0.165), (0.07, 0.12, 0.02), k.flat(PINKY), parent=fp, line=False, segs=16)
        for tx in (-1, 0, 1):
            k.ball((tx * 0.05, -0.27, -0.14), (0.024, 0.024, 0.018), k.flat(PINKY), parent=fp,
                   line=False, segs=10)
        feet.append(fp)

    # head
    head = k.pivot("head", (0, -0.06, 0.6), body)
    hc, hr = (0, -0.04, 0.34), (0.46, 0.41, 0.4)
    k.ball(hc, hr, FUR, parent=head)
    for s in (-1, 1):
        pc.lock(k, hc, hr, s * 62, -32, (0.16, 0.12, 0.11), FUR, head, sink=0.09)   # cheeks
        pc.lock(k, hc, hr, s * 9, -19, (0.07, 0.06, 0.055), "#ffffff", head, sink=0.03)
    np_, nn = pc.surf(hc, hr, 0, -11)
    k.ball(np_ + nn * 0.04, (0.048, 0.03, 0.033), k.mat(NOSE), parent=head)
    for s in (-1, 1):
        q = pc.surf(hc, hr, s * 5.5, -23)
        k.smile(q[0] + q[1] * 0.045, 0.06, head, facing=(0, -1, 0.1), thick=0.0095)
    eyes, _ = pc.face(k, head, hc, hr, eye_az=30, eye_el=2, eye=0.11, blush_az=47, blush_el=-16,
                      blush=0.075, mouth=None, iris="#c06090")
    # long ears with pink insides (flattened), each on a pivot
    ears = []
    for s in (-1, 1):
        ep = k.pivot("ear", (s * 0.15, 0.0, 0.66), head)
        ep.rotation_euler = (pc.rad(6), pc.rad(s * 9), 0)
        shp = k.pivot("earshape", (0, 0, 0), ep)
        shp.scale = (1, 0.55, 1)
        k.capsule((0, 0, 0), (0, 0, 0.5), 0.11, FUR, parent=shp)
        k.capsule((0, -0.1, 0.06), (0, -0.1, 0.46), 0.065, k.mat(PINKY, gloss=False), parent=shp,
                  line=False)
        ears.append(ep)
    # a little bow at the base of the right ear
    bow = k.pivot("bow", (0.27, -0.15, 0.62), head)
    bow.rotation_euler = (0, pc.rad(-30), 0)
    shp = k.pivot("bowshape", (0, 0, 0), bow)
    shp.scale = (1, 0.5, 1)
    for s in (-1, 1):
        k.cone((s * 0.085, 0, 0), 0.09, 0.015, 0.16, BOW, axis="X", parent=shp)
    k.ball((0, -0.02, 0), 0.045, "#9a7cf0", parent=bow)

    p.update(hips=hips, body=body, head=head, ears=ears, feet=feet, paws=paws, tail=tail,
             eyes=eyes)
    pc.scale_hero(k, 1.1)
    return pc.snapshot(p)


def pose(k, p, view, t):
    pc.restore(p)
    T = math.tau
    if view == "back":
        u = (t - 0.06) % 1.0
        if 0.0 <= u < 0.62:
            a = u / 0.62
            h = 0.27 * math.sin(math.pi * a)
            vel = math.cos(math.pi * a)          # +1 rising, -1 falling
        else:
            a = (u - 0.62) / 0.38
            h = 0.0
            vel = 0.0
        p["hips"].location.z += h
        if h > 0:
            st = 0.1 * vel
            p["body"].scale = (1 - st * 0.4, 1 - st * 0.4, 1 + st)
            # push-off: feet stretched back (soles to the camera); landing: feet forward
            for f in p["feet"]:
                pc.rot(f, x=55 * vel if vel > 0 else 30 * vel)
                f.location.z += 0.05 * (1 - abs(vel))
            for pw in p["paws"]:
                pc.rot(pw, x=-60 + 30 * vel)
            for i, e in enumerate(p["ears"]):
                s = -1 if i == 0 else 1
                pc.rot(e, x=(40 * vel if vel > 0 else 8 * vel), y=s * (10 - 12 * vel))
            pc.rot(p["body"], x=10 * vel)
        else:
            sq = 0.12 * math.sin(math.pi * a)
            p["body"].scale = (1 + sq * 0.45, 1 + sq * 0.45, 1 - sq)
            for i, e in enumerate(p["ears"]):
                s = -1 if i == 0 else 1
                pc.rot(e, x=12 * math.sin(math.pi * a), y=s * 22 * math.sin(math.pi * a))
            for pw in p["paws"]:
                pc.rot(pw, x=-20)
        pc.rot(p["head"], z=22, y=-6)
        for i, e in enumerate(p["ears"]):
            pc.rot(e, y=(-1 if i == 0 else 1) * 12)
        pc.rot(p["tail"], y=15 * math.sin(T * t))
    else:
        s = math.sin(T * t)
        p["body"].scale = (1 - 0.012 * s, 1 - 0.012 * s, 1 + 0.03 * s)
        pc.rot(p["head"], y=6 * s, z=-4)
        # one ear flops on frame 1, both twitch on frame 3
        if abs(t - 0.25) < 1e-3:
            pc.rot(p["ears"][1], x=25, y=25)
        if abs(t - 0.75) < 1e-3:
            pc.rot(p["ears"][0], y=-8)
            pc.rot(p["ears"][1], y=8)
        pc.rot(p["tail"], y=12 * s)
        pc.rot(p["paws"][1], x=-35 - 15 * s)
        if abs(t - 0.5) < 1e-3:
            pc.blink(p["eyes"])
