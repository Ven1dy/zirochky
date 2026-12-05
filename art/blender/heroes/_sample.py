"""Quick pipeline test hero: a simple cute car."""
import math


def build(k):
    p = {}
    body = k.pivot("body", (0, 0, 0))
    k.box((0, 0, 0.62), (1.5, 2.3, 0.62), "#ff4d5a", bevel=0.28, parent=body)
    k.box((0, 0.15, 1.12), (1.2, 1.2, 0.6), "#ff4d5a", bevel=0.25, parent=body)
    k.box((0, -0.47, 1.12), (1.05, 0.08, 0.42), "#a9e4ff", bevel=0.04, parent=body)
    k.eye((-0.26, -0.53, 1.14), 0.17, parent=body)
    k.eye((0.26, -0.53, 1.14), 0.17, parent=body)
    k.smile((0, -1.16, 0.62), 0.4, parent=body)
    p["body"] = body
    p["wheels"] = [k.wheel((sx * 0.72, sy * 0.75, 0.36), 0.36, 0.34, parent=None)
                   for sx in (-1, 1) for sy in (-1, 1)]
    return p


def pose(k, p, view, t):
    for w in p["wheels"]:
        w.rotation_euler.x = -t * math.tau
    p["body"].location.z = 0.03 * math.sin(t * math.tau * 2)
