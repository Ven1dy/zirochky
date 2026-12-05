"""Робот: friendly little toy robot - sky-blue rounded body, big head with a dark screen face
(glowing cyan eyes, smile, pink blush), springy antenna with a glowing ball, ear bolts,
chest panel with 3 lights, orange wind-up key backpack."""
import math

import _wild_common as wc

BLUE = "#5ac8fa"
WHITE = "#f4f7fb"
ORANGE = "#ff9f2e"
GREY = "#a9b4c6"
SCREEN = "#1d2340"
CYAN = "#7df3ff"
RED = "#ff4a4a"
YELLOW = "#ffe14d"
GREEN = "#5be37d"


def build(k):
    w = wc.W(k)
    p = {}
    mover = w.pivot("mover", (0, 0, 0))
    torso = w.pivot("torso", (0, 0, 0.4), mover)
    # body + waist band + chest panel with three lights
    p["body"] = w.box((0, 0.04, 0.7), (0.8, 0.72, 0.74), BLUE, parent=torso, bevel=0.27)
    w.box((0, 0.04, 0.43), (0.83, 0.75, 0.1), ORANGE, parent=torso, bevel=0.045)
    w.box((0, -0.32, 0.76), (0.5, 0.1, 0.34), WHITE, parent=torso, bevel=0.1)
    for x, c in ((-0.14, RED), (0.0, YELLOW), (0.14, GREEN)):
        w.ball((x, -0.385, 0.76), (0.065, 0.04, 0.065), c, parent=torso, line=False, segs=16)
        w.ball((x - 0.02, -0.405, 0.785), 0.018, k.flat("#ffffff"), parent=torso, line=False, segs=8)
    # legs: grey little springs-ish capsules with big orange shoes
    legs = []
    for sx in (1, -1):
        lp = w.pivot("leg", (sx * 0.25, 0.02, 0.4), mover)
        w.capsule((sx * 0.25, 0.02, 0.38), (sx * 0.25, 0.0, 0.17), 0.13, GREY, parent=lp)
        for z in (0.3, 0.24):
            w.torus((sx * 0.25, 0.01, z), 0.13, 0.025, WHITE, parent=lp, line=False)
        w.ball((sx * 0.26, -0.07, 0.12), (0.2, 0.25, 0.13), ORANGE, parent=lp)
        w.ball((sx * 0.26, -0.2, 0.15), (0.12, 0.07, 0.07), WHITE, parent=lp, line=False, segs=16)
        w.patch((sx * 0.26, 0.0, 0.035), (0.13, 0.14, 0.05), WHITE, parent=lp, thick=0.012)
        legs.append(lp)
    # arms with mitten hands
    arms = []
    for sx in (1, -1):
        ap = w.pivot("arm", (sx * 0.46, -0.02, 0.88), torso)
        w.capsule((sx * 0.46, -0.02, 0.86), (sx * 0.6, -0.12, 0.64), 0.1, WHITE, parent=ap)
        w.ball((sx * 0.46, -0.02, 0.88), 0.14, ORANGE, parent=ap)
        w.ball((sx * 0.6, -0.12, 0.62), 0.14, WHITE, parent=ap)
        w.ball((sx * 0.67, -0.14, 0.66), (0.06, 0.07, 0.08), WHITE, parent=ap)
        arms.append(ap)
    # head
    head = w.pivot("head", (0, -0.02, 1.0), torso)
    hc = (0, -0.02, 1.5)
    w.cyl((0, 0, 1.08), 0.2, 0.14, GREY, parent=head, bevel=0.03)
    w.box(hc, (1.1, 0.95, 0.85), BLUE, parent=head, bevel=0.32)
    w.ball((0, -0.02, 1.9), (0.3, 0.26, 0.08), WHITE, parent=head)
    # dark screen face
    w.box((0, -0.45, 1.5), (0.88, 0.2, 0.6), SCREEN, parent=head, bevel=0.2, gloss=False)
    sy = -0.545
    eyes = []
    for sx in (1, -1):
        ep = w.pivot("eye", (sx * 0.22, sy, 1.55), head)
        w.ball((sx * 0.22, sy, 1.55), (0.125, 0.03, 0.15), k.flat(CYAN), parent=ep, line=False)
        w.ball((sx * 0.22, sy - 0.015, 1.54), (0.085, 0.03, 0.105), k.flat("#d8fcff"), parent=ep,
               line=False, segs=24)
        w.ball((sx * 0.22 - 0.04, sy - 0.04, 1.6), 0.036, k.flat("#ffffff"), parent=ep, line=False, segs=12)
        w.ball((sx * 0.22 + 0.04, sy - 0.04, 1.5), 0.018, k.flat("#ffffff"), parent=ep, line=False, segs=8)
        eyes.append(ep)
    p["eyes"] = eyes
    p["closed"] = []
    for sx in (1, -1):
        x = sx * 0.22
        pts = [(x - 0.11 + 0.22 * s / 8, sy, 1.52 + 0.06 * math.sin(math.pi * s / 8)) for s in range(9)]
        p["closed"].append(w.tube(pts, 0.022, CYAN, parent=head))
    sm = [(-0.13 + 0.26 * s / 10, sy, 1.37 - 0.07 * (1 - (2 * s / 10 - 1) ** 2)) for s in range(11)]
    sm = [(x, y, 1.45 - (1.45 - z) * 1.0 + 0.0) for x, y, z in sm]
    w.tube([(x, y, 1.40 - 0.05 * (1 - ((x / 0.13)) ** 2)) for x, y, z in sm], 0.022, CYAN, parent=head)
    for sx in (1, -1):
        w.ball((sx * 0.34, sy + 0.005, 1.4), (0.07, 0.025, 0.045), k.flat("#ff8fb3"), parent=head,
               line=False, segs=16)
    # ear bolts
    for sx in (1, -1):
        w.cyl((sx * 0.6, -0.02, 1.5), 0.17, 0.12, ORANGE, axis="X", parent=head, bevel=0.04)
        w.cyl((sx * 0.69, -0.02, 1.5), 0.075, 0.06, GREY, axis="X", parent=head, bevel=0.02)
    # antenna: spring + glowing ball
    ant = w.pivot("antenna", (0, 0, 1.93), head)
    for i in range(4):
        w.torus((0, 0, 1.97 + i * 0.05), 0.055, 0.017, GREY, parent=ant, line=False)
    w.cyl((0, 0, 1.97 + 0.1), 0.025, 0.25, GREY, parent=ant, bevel=0, line=False, segs=12)
    w.ball((0, 0, 2.2), 0.13, RED, parent=ant)
    w.ball((-0.03, -0.05, 2.23), 0.05, k.flat(YELLOW), parent=ant, line=False, segs=16)
    w.ball((-0.045, -0.075, 2.255), 0.018, k.flat("#ffffff"), parent=ant, line=False, segs=8)
    # backpack with wind-up key and battery lights
    w.box((0, 0.5, 0.78), (0.5, 0.28, 0.46), ORANGE, parent=torso, bevel=0.12)
    w.box((0, 0.52, 0.55), (0.42, 0.24, 0.08), WHITE, parent=torso, bevel=0.03)
    for x, c in ((-0.16, RED), (0.0, YELLOW), (0.16, GREEN)):
        w.ball((x, 0.655, 0.55), (0.05, 0.035, 0.05), c, parent=torso, line=False, segs=12)
    key = w.pivot("key", (0, 0.68, 0.84), torso)
    w.cyl((0, 0.7, 0.84), 0.04, 0.18, GREY, axis="Y", parent=key, bevel=0.01, segs=16)
    for sx in (1, -1):
        w.ball((sx * 0.15, 0.78, 0.84), (0.11, 0.035, 0.09), YELLOW, parent=key)
    w.ball((0, 0.78, 0.84), 0.055, YELLOW, parent=key)
    p.update(mover=mover, torso=torso, head=head, legs=legs, arms=arms, extra=[ant, key])
    p["antenna"] = ant
    p["key"] = key
    return wc.finish(p)


def pose(k, p, view, t):
    wc.reset_rig(p)
    ant, key = p["antenna"], p["key"]
    if view == "back":
        ph = wc.run_pose(p, t, dict(head_turn=50.0, head_tilt=-12.0, kick=1.4, bob=0.07))
        ant.rotation_euler = (0.25 * math.sin(ph * 2 - 1.0), 0.3 * math.sin(ph - 0.6), 0)
        key.rotation_euler = (0, t * math.tau, 0)
    else:
        ph, frame = wc.idle_pose(p, t, dict(tilt=5.0))
        ant.rotation_euler = (0.2 * math.sin(ph * 2), 0.28 * math.sin(ph), 0)
        key.rotation_euler = (0, -t * math.tau, 0)
        arm = p["arms"][0]
        arm.rotation_euler = (-0.3, -1.95 - 0.4 * math.sin(ph * 2), 0)
        p["arms"][1].rotation_euler = (0, 0.15, 0)
