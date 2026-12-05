"""Shared helpers for the bicycle-rider heroes (girl_bike, boy_bmx).

Pedalling IK legs, spoked wheels, flowers, flapping chains. Builds on toonkit (k)
and _big_common (bc); positions are LOCAL to the given parent."""
import math

from mathutils import Vector

import _big_common as bc


def rot_yz(p, a, origin=(0, 0, 0)):
    """Rotate point p about the X axis through origin by a (positive tips +Z toward -Y)."""
    o = Vector(origin)
    v = Vector(p) - o
    y = v.y * math.cos(a) - v.z * math.sin(a)
    z = v.y * math.sin(a) + v.z * math.cos(a)
    return o + Vector((v.x, y, z))


def ik(L1, L2, hy, hz, py, pz):
    """Knee (y, z) for a 2-bone leg from hip (hy, hz) to foot (py, pz), knee forward."""
    dy, dz = py - hy, pz - hz
    d = math.hypot(dy, dz)
    d = min(d, L1 + L2 - 1e-3)
    uy, uz = dy / max(d, 1e-6), dz / max(d, 1e-6)
    ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)
    a = -math.acos(max(-1.0, min(1.0, ca)))
    ky = hy + L1 * (uy * math.cos(a) - uz * math.sin(a))
    kz = hz + L1 * (uy * math.sin(a) + uz * math.cos(a))
    return ky, kz


def aim(dy, dz):
    """rotation_euler.x that points a limb built along -Z in the direction (dy, dz)."""
    return math.atan2(dy, -dz)


def pedal_legs(legs, phi, bb, crank, hip_y, hip_z, L1, L2, kid_dz=0.0, foot_up=0.05):
    """Pose (sx, thigh, shin, foot) legs so the feet sit on the pedals at crank angle phi."""
    for sx, th, sh, ft in legs:
        a = phi + (0 if sx > 0 else math.pi)
        py = bb.y - math.sin(a) * crank
        pz = bb.z + math.cos(a) * crank + foot_up - kid_dz
        ky, kz = ik(L1, L2, hip_y, hip_z, py, pz)
        th.rotation_euler.x = aim(ky - hip_y, kz - hip_z)
        sh.location.y, sh.location.z = ky, kz
        sh.rotation_euler.x = aim(py - ky, pz - kz)
        ft.location.y, ft.location.z = py, pz


def flower(k, loc, facing, petal, center="#ffd23f", size=0.06, n=5, parent=None, line=True):
    """Flat cartoon flower (n round petals + centre) facing `facing`. Returns its pivot."""
    pv = k.pivot("flower", loc, parent)
    bc.orient(pv, loc, facing)
    for i in range(n):
        a = math.pi / 2 + i * math.tau / n
        k.ball((math.cos(a) * size * 1.05, 0, math.sin(a) * size * 1.05),
               (size * 0.72, size * 0.32, size * 0.72), petal, parent=pv, line=line, segs=16)
    k.ball((0, -size * 0.25, 0), (size * 0.55, size * 0.35, size * 0.55), center, parent=pv,
           line=line, segs=16)
    return pv


def spoke_wheel(k, loc, parent, R=0.34, tire_r=0.065, tire="#3b3548", rim="#ffffff",
                spoke="#ffd23f", spokes=4, spoke_r=0.028, hub="#dfe4f0", wall=None,
                knobs=0, knob="#4f4866", rim_r=None):
    """Bicycle wheel along X: torus tyre, rim ring, visible spokes, hub; optional
    white wall ring and knobby tread blocks. Returns its pivot (spin rotation_euler.x)."""
    p = k.pivot("bwheel", loc, parent)
    k.torus((0, 0, 0), R, tire_r, tire, axis="X", parent=p)
    if wall:
        for sx in (-1, 1):
            k.torus((sx * tire_r * 0.55, 0, 0), R - tire_r * 0.45, tire_r * 0.3, wall, axis="X",
                    parent=p, line=False)
    rr = rim_r if rim_r is not None else R - tire_r - 0.01
    k.torus((0, 0, 0), rr, 0.022, rim, axis="X", parent=p)
    for i in range(spokes):
        a = i * math.tau / spokes
        e = (0, -math.sin(a) * rr, math.cos(a) * rr)
        k.capsule((0, 0, 0), e, spoke_r, spoke, parent=p)
    for i in range(knobs):
        a = i * math.tau / knobs
        o = k.box((0, 0, 0), (tire_r * 1.7, tire_r * 0.9, tire_r * 0.7), knob, bevel=0.012,
                  parent=p)
        o.rotation_mode = "XYZ"
        o.rotation_euler = (a, 0, 0)
        rk = R + tire_r * 0.78
        o.location = (0, -math.sin(a) * rk, math.cos(a) * rk)
    k.cyl((0, 0, 0), 0.07, 0.12, hub, axis="X", bevel=0.02, parent=p)
    return p


def flap_chain(k, start, seg_len, n, make_seg, parent):
    """Chain of n pivots along +Y from start; make_seg(i, pivot) builds segment i
    (from local y=0 to y=seg_len). Returns the list of pivots (rotate them to flap)."""
    out = []
    par = k.pivot("flap", start, parent)
    for i in range(n):
        if i > 0:
            par = k.pivot("flap", (0, seg_len, 0), out[-1])
        make_seg(i, par)
        out.append(par)
    return out


def helmet_arc(c, r, side, u0, u1, n=14, out=0.01):
    """Points of a front-to-back stripe on a helmet ellipsoid (centre c, radii r).
    side in [-1, 1] shifts the stripe sideways (fraction of the x radius); u runs from
    the front (0) over the top (pi/2) to the back (pi)."""
    pts = []
    sx = max(-0.95, min(0.95, side))
    k = math.sqrt(1 - sx * sx)
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n
        d = Vector((sx, -math.cos(u) * k, math.sin(u) * k))
        nrm = Vector((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
        pts.append(Vector((c[0] + r[0] * d.x, c[1] + r[1] * d.y, c[2] + r[2] * d.z)) + nrm * out)
    return pts
