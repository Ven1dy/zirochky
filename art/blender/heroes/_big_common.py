"""Shared helpers for the big-vehicle heroes (bus, fire, truck, tractor, bike).

All positions are LOCAL to the given parent (the kit parents without inverse).
2D shapes are drawn in a local frame where X is right, Z is up and -Y points
out of the surface (same convention as toonkit.eye)."""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

INK = "#3a2b4d"
TIRE = "#3b3548"
GLASS = "#a9e4ff"
SKIN = "#f7cfa6"
WHITE = "#ffffff"
CHROME = "#dfe4f0"
DARK = "#4a3d63"

# wheels: one loop of the 6-frame back cycle turns them by WHEEL_TURN radians;
# all wheel decorations repeat every 45 or 90 degrees so the loop is seamless and
# each frame steps 15 degrees (a third of a tread period -> reads as rolling forward)
WHEEL_TURN = math.radians(90)


# ---------------------------------------------------------------------------
# orientation helpers
# ---------------------------------------------------------------------------

def basis(facing, up=None):
    """Rotation matrix whose local -Y = facing, local Z = up (default world Z, or
    -Y for surfaces facing straight up/down so decals point to the vehicle front)."""
    f = Vector(facing).normalized()
    if up is None:
        up = (0, 0, 1) if abs(f.z) < 0.9 else (0, -1, 0)
    u = Vector(up).normalized()
    r = u.cross(f).normalized()
    u = f.cross(r).normalized()
    m = Matrix((r, -f, u)).transposed()
    return m


def orient(obj, loc, facing, up=None):
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = basis(facing, up).to_quaternion()
    obj.location = Vector(loc)
    return obj


def _link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# 2D shapes -> thin prisms
# ---------------------------------------------------------------------------

def prism(k, pts, depth, color, loc, facing=(0, -1, 0), up=None, parent=None, line=True,
          unshaded=True, name="prism"):
    """Extrude the 2D polygon pts [(x, z), ...] (counter-clockwise seen from outside)
    by depth along the facing axis. The front face sits at loc + facing*depth/2."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    d = depth * 0.5
    fr = [bm.verts.new((x, -d, z)) for x, z in pts]
    bk = [bm.verts.new((x, d, z)) for x, z in pts]
    bm.faces.new(fr)
    bm.faces.new(list(reversed(bk)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((fr[i], bk[i], bk[j], fr[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new(name, me))
    orient(obj, loc, facing, up)
    m = color if isinstance(color, bpy.types.Material) else (k.flat(color) if unshaded else k.mat(color))
    return k._finish(obj, m, parent, line, smooth=False)


def star_pts(r_out, r_in=None, n=5, rot=0.0):
    r_in = r_in if r_in is not None else r_out * 0.48
    pts = []
    for i in range(n * 2):
        a = math.pi / 2 + rot + i * math.pi / n
        r = r_out if i % 2 == 0 else r_in
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def ellipse_pts(rx, rz, n=24, a0=0.0, a1=math.tau):
    full = abs(a1 - a0 - math.tau) < 1e-6
    cnt = n if full else n + 1
    out = []
    for i in range(cnt):
        a = a0 + (a1 - a0) * i / (n if not full else n)
        out.append((rx * math.cos(a), rz * math.sin(a)))
    return out


def star(k, loc, size, color="#ffd23f", facing=(0, -1, 0), up=None, parent=None, depth=0.03,
         line=True):
    return prism(k, star_pts(size), depth, color, loc, facing, up, parent, line, unshaded=False,
                 name="star")


# ---------------------------------------------------------------------------
# faces
# ---------------------------------------------------------------------------

def mouth(k, loc, width, parent=None, facing=(0, -1, 0), depth=0.03, line=None):
    """Big open happy 'D' mouth with a pink tongue."""
    R = width * 0.5
    H = R * 0.9
    pts = [(R * math.cos(a), H * math.sin(a))
           for a in [math.pi + math.pi * i / 16 for i in range(17)]]
    # gentle upward curve of the top lip
    top = [(R * (1 - 2 * i / 8), H * 0.12 * math.sin(math.pi * i / 8)) for i in range(1, 8)]
    pts = pts + top
    if line is None:
        line = width > 0.2           # tiny mouths: the ink shell would swamp them
    m = prism(k, pts, depth, "#5a2346" if line else "#4a1d3c", loc, facing, None, parent,
              line=line, name="mouth")
    # tongue: bottom part of the mouth
    tp = []
    for i in range(13):
        a = math.radians(212 + (328 - 212) * i / 12)
        tp.append((0.86 * R * math.cos(a), 0.86 * H * math.sin(a)))
    x1, z1 = tp[-1]
    x0, z0 = tp[0]
    for i in range(1, 8):
        u = i / 8
        x = x1 + (x0 - x1) * u
        z = z1 + (z0 - z1) * u + H * 0.22 * math.sin(math.pi * u)
        tp.append((x, z))
    f = Vector(facing).normalized()
    tl = Vector(loc) + f * (depth * 0.6)
    prism(k, tp, depth * 0.5, "#ff7a93", tl, facing, None, parent, line=False, name="tongue")
    return m


def smile_line(k, loc, width, parent=None, facing=(0, -1, 0), thick=None):
    """Thin curved smile (U shape) made of a tube along an arc."""
    t = thick or width * 0.09
    R = width * 0.5
    pts = []
    n = 14
    for i in range(n + 1):
        a = math.radians(200 + 140 * i / n)
        pts.append(Vector((R * math.cos(a), 0, R * math.sin(a) + R * 0.6)))
    me = bpy.data.meshes.new("smile")
    bm = bmesh.new()
    ring = 8
    rings = []
    for i, p in enumerate(pts):
        if i == 0:
            tan = (pts[1] - pts[0]).normalized()
        elif i == len(pts) - 1:
            tan = (pts[-1] - pts[-2]).normalized()
        else:
            tan = (pts[i + 1] - pts[i - 1]).normalized()
        side = Vector((0, 1, 0))
        nrm = tan.cross(side).normalized()
        rr = []
        for j in range(ring):
            ang = math.tau * j / ring
            v = p + (nrm * math.cos(ang) + side * math.sin(ang)) * t
            rr.append(bm.verts.new(v))
        rings.append(rr)
    for r0, r1 in zip(rings[:-1], rings[1:]):
        for j in range(ring):
            jj = (j + 1) % ring
            bm.faces.new((r0[j], r0[jj], r1[jj], r1[j]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new("smile", me))
    orient(obj, loc, facing)
    return k._finish(obj, k.flat(k.EYE), parent, line=False)


def face(k, parent, eye_l, eye_r, eye_size, mouth_loc=None, mouth_w=0.36, blush=None,
         blush_size=0.1, facing=(0, -1, 0), look=(0.6, 0.05), brows=True):
    """Two big eyes (+ brows), optional open mouth and blush spots. Returns eye holders."""
    eyes = [k.eye(eye_l, eye_size, parent=parent, facing=facing, look=look),
            k.eye(eye_r, eye_size, parent=parent, facing=facing, look=look)]
    f = Vector(facing).normalized()
    if brows:
        for e, sgn in ((eye_l, -1), (eye_r, 1)):
            c = Vector(e) + Vector((0, 0, eye_size * 1.45)) + f * (eye_size * 0.1)
            r = basis(facing)
            right = r.col[0]
            a = c - right * eye_size * 0.42 + Vector((0, 0, -eye_size * 0.06 * 1))
            b = c + right * eye_size * 0.42 + Vector((0, 0, eye_size * 0.0))
            mid = c + Vector((0, 0, eye_size * 0.12))
            k.capsule(a, mid, eye_size * 0.09, k.flat(k.EYE), parent=parent, line=False)
            k.capsule(mid, b, eye_size * 0.09, k.flat(k.EYE), parent=parent, line=False)
    if mouth_loc is not None:
        mouth(k, mouth_loc, mouth_w, parent=parent, facing=facing)
    if blush:
        for bl in blush:
            k.blush(bl, blush_size, parent=parent, facing=facing)
    return eyes


# ---------------------------------------------------------------------------
# vehicle parts
# ---------------------------------------------------------------------------

def glass(k, loc, w, h, facing=(0, -1, 0), parent=None, depth=0.06, shine=True, color=GLASS,
          bevel=0.04):
    """Window pane w x h on a surface facing `facing` (axis aligned) with diagonal shine."""
    f = Vector(facing)
    if abs(f.x) > 0.5:
        size = (depth, w, h)
    elif abs(f.z) > 0.5:
        size = (w, h, depth)
    else:
        size = (w, depth, h)
    g = k.box(loc, size, color, bevel=bevel, parent=parent)
    if shine:
        sk = h * 0.35
        x0 = -w * 0.38
        sw = min(w * 0.14, 0.09)
        hh = h * 0.36
        pl = Vector(loc) + f.normalized() * (depth * 0.5 + 0.004)
        for xo, ww in ((x0, sw), (x0 + sw * 1.7, sw * 0.5)):
            pts = [(xo, -hh), (xo + ww, -hh), (xo + ww + sk, hh), (xo + sk, hh)]
            prism(k, pts, 0.01, WHITE, pl, facing, None, parent, line=False, name="shine")
    return g


def round_light(k, loc, r, color, facing=(0, -1, 0), parent=None, rim=CHROME, depth=0.07):
    """Round lamp with a chrome rim and a glint, on an axis aligned surface."""
    f = Vector(facing).normalized()
    ax = "X" if abs(f.x) > 0.5 else ("Z" if abs(f.z) > 0.5 else "Y")
    L = Vector(loc)
    k.cyl(L, r * 1.28, depth, rim, axis=ax, bevel=0.02, parent=parent)
    lens = k.cyl(L + f * depth * 0.35, r, depth, color, axis=ax, bevel=r * 0.3, parent=parent)
    rr = basis(facing)
    right, up = rr.col[0], rr.col[2]
    k.ball(L + f * depth * 0.95 - right * r * 0.35 + up * r * 0.35, r * 0.22, k.flat(WHITE),
           parent=parent, line=False, segs=12)
    return lens


def plate(k, loc, facing=(0, 1, 0), parent=None, w=0.34, h=0.17, color="#fff3c4",
          star_color="#ff9f1c"):
    """Licence plate with a star."""
    f = Vector(facing).normalized()
    if abs(f.x) > 0.5:
        size = (0.04, w, h)
    else:
        size = (w, 0.04, h)
    k.box(loc, size, color, bevel=0.03, parent=parent)
    star(k, Vector(loc) + f * 0.025, h * 0.36, star_color, facing, None, parent, depth=0.02,
         line=False)
    # little bolts
    rr = basis(facing)
    right = rr.col[0]
    for s in (-1, 1):
        k.ball(Vector(loc) + f * 0.022 + right * s * w * 0.36, 0.018, k.flat("#b8b2c8"),
               parent=parent, line=False, segs=8)


def wheel(k, loc, radius, width, hub="#ffd23f", parent=None, side=None, tire=TIRE, treads=8,
          tread_h=None, bolts=4, ring=WHITE, lug=False, tread="#4f4866"):
    """Chunky toy wheel along X with tread nubs (so rolling reads from behind) and a
    coloured hub with bolts on the outer side. Returns its pivot (spin rotation_euler.x)."""
    p = k.pivot("wheel", loc, parent)
    k.cyl((0, 0, 0), radius * 0.95, width, tire, axis="X", bevel=radius * 0.3, parent=p)
    th = tread_h or radius * 0.12
    for i in range(treads):
        a = i * math.tau / treads
        if lug:
            # tractor chevron lugs: two slanted bars meeting in the middle (a V)
            for sgn in (-1, 1):
                o = k.box((0, 0, 0), (width * 0.52, radius * 0.15, th * 2.0), tread, bevel=0.03,
                          parent=p)
                o.rotation_mode = "QUATERNION"
                o.rotation_quaternion = (Matrix.Rotation(a, 4, "X") @
                                         Matrix.Rotation(sgn * math.radians(25), 4, "Z")
                                         ).to_quaternion()
                off = Matrix.Rotation(a, 4, "X") @ Vector((sgn * width * 0.24, -sgn * 0.05, radius * 0.93))
                o.location = off
        else:
            o = k.box((0, 0, 0), (width * 0.86, radius * 0.3, th * 2.0), tread, bevel=0.03, parent=p)
            o.rotation_mode = "XYZ"
            o.rotation_euler = (a, 0, 0)
            o.location = (0, -math.sin(a) * radius * 0.92, math.cos(a) * radius * 0.92)
    if side is None:
        side = 1 if loc[0] >= 0 else -1
    sx = side * width * 0.5
    # white ring + coloured cap + chrome nut + bolts
    k.cyl((sx, 0, 0), radius * 0.62, 0.06, ring, axis="X", bevel=0.02, parent=p)
    k.cyl((sx + side * 0.03, 0, 0), radius * 0.47, 0.06, hub, axis="X", bevel=0.02, parent=p)
    k.ball((sx + side * 0.06, 0, 0), (0.05, radius * 0.17, radius * 0.17), CHROME, parent=p,
           segs=16)
    for i in range(bolts):
        a = i * math.tau / bolts + math.pi / 4
        k.ball((sx + side * 0.065, math.cos(a) * radius * 0.31, math.sin(a) * radius * 0.31),
               radius * 0.065, k.flat("#ffffff"), parent=p, line=False, segs=10)
    return p


def mirror(k, loc, side, parent=None, color=DARK, stalk_color=DARK):
    """Side mirror on a little stalk ('ears')."""
    L = Vector(loc)
    k.capsule(L + Vector((-side * 0.16, 0.0, -0.05)), L + Vector((-side * 0.02, 0, 0)), 0.025,
              stalk_color, parent=parent)
    k.box(L + Vector((side * 0.02, 0, 0.0)), (0.07, 0.12, 0.2), color, bevel=0.03, parent=parent)
    k.box(L + Vector((side * 0.02, -0.065, 0.0)), (0.05, 0.02, 0.15), GLASS, bevel=0.01,
          parent=parent, line=False)


def head(k, loc, r, hair, facing=(0, -1, 0), parent=None, face_on=True, skin=SKIN):
    """Small passenger head peeking out of a window: ball + hair cap + dot eyes + smile."""
    L = Vector(loc)
    f = Vector(facing).normalized()
    k.ball(L, r, skin, parent=parent)
    rr = basis(facing)
    right, up = rr.col[0], rr.col[2]
    # hair cap: a flattened ball pushed up and back
    k.ball(L + up * r * 0.32 - f * r * 0.12, (r * 1.04, r * 1.04, r * 0.78), hair, parent=parent,
           line=False)
    if face_on:
        for s in (-1, 1):
            k.ball(L + f * r * 0.9 + right * s * r * 0.36 + up * r * 0.0, r * 0.14,
                   k.flat(k.EYE), parent=parent, line=False, segs=10)
            k.ball(L + f * r * 0.7 + right * s * r * 0.62 - up * r * 0.3, (r * 0.18, r * 0.1, r * 0.11),
                   k.flat("#ff8fa3"), parent=parent, line=False, segs=10)
        smile_line(k, L + f * r * 0.93 - up * r * 0.42, r * 0.6, parent=parent, facing=facing,
                   thick=r * 0.07)


def tube(k, pts, thick, color, parent=None, line=True, ring=10, caps=True, name="tube"):
    """Round tube along a polyline of 3D points (local to parent)."""
    pts = [Vector(p) for p in pts]
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    prev_n = None
    for i, p in enumerate(pts):
        if i == 0:
            tan = (pts[1] - pts[0]).normalized()
        elif i == len(pts) - 1:
            tan = (pts[-1] - pts[-2]).normalized()
        else:
            tan = (pts[i + 1] - pts[i - 1]).normalized()
        ref = Vector((1, 0, 0)) if abs(tan.x) < 0.9 else Vector((0, 0, 1))
        if prev_n is None:
            nrm = tan.cross(ref).normalized()
        else:
            nrm = (prev_n - tan * prev_n.dot(tan)).normalized()
        prev_n = nrm
        bi = tan.cross(nrm).normalized()
        rings.append([bm.verts.new(p + (nrm * math.cos(math.tau * j / ring) +
                                         bi * math.sin(math.tau * j / ring)) * thick)
                      for j in range(ring)])
    for r0, r1 in zip(rings[:-1], rings[1:]):
        for j in range(ring):
            jj = (j + 1) % ring
            bm.faces.new((r0[j], r0[jj], r1[jj], r1[j]))
    if caps:
        bm.faces.new(rings[0])
        bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new(name, me))
    m = color if isinstance(color, bpy.types.Material) else k.mat(color)
    return k._finish(obj, m, parent, line, smooth=True)


def arc_pts(center, radius, a0, a1, n=16, axis="X"):
    """Points on an arc around `axis` through center; angle 0 = +Z, increasing toward -Y."""
    c = Vector(center)
    out = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        if axis == "X":
            out.append(c + Vector((0, -math.sin(a) * radius, math.cos(a) * radius)))
        else:
            out.append(c + Vector((math.sin(a) * radius, 0, math.cos(a) * radius)))
    return out


def arc_band(k, center, x0, x1, r_in, r_out, a0, a1, color, parent=None, n=20, line=True):
    """Curved mudguard: a thick band around the X axis through center (y, z given by
    center), between x0..x1 and radii r_in..r_out, from angle a0 to a1 (0 = up,
    positive toward -Y / the front)."""
    cy, cz = center[1], center[2]
    me = bpy.data.meshes.new("band")
    bm = bmesh.new()
    rows = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        sy, sz = -math.sin(a), math.cos(a)
        rows.append([bm.verts.new((x, cy + sy * r, cz + sz * r))
                     for x, r in ((x0, r_in), (x1, r_in), (x1, r_out), (x0, r_out))])
    for r0, r1 in zip(rows[:-1], rows[1:]):
        for j in range(4):
            jj = (j + 1) % 4
            bm.faces.new((r0[j], r0[jj], r1[jj], r1[j]))
    bm.faces.new(rows[0])
    bm.faces.new(list(reversed(rows[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    obj = _link(bpy.data.objects.new("band", me))
    md = obj.modifiers.new("bev", "BEVEL")
    md.width = min(0.02, (r_out - r_in) * 0.4)
    md.segments = 2
    md.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="bev")
    m = color if isinstance(color, bpy.types.Material) else k.mat(color)
    obj = k._finish(obj, m, parent, line, smooth=True)
    return obj


def set_vis(objs, on):
    for o in objs:
        o.hide_render = not on
        o.hide_viewport = not on


def descendants(obj):
    out = []
    for c in obj.children:
        out.append(c)
        out.extend(descendants(c))
    return out


def squash(body, t_amp, z_amp=0.0):
    """Scale body pivot (at ground) for squash & stretch."""
    body.scale = (1 - t_amp * 0.5, 1 - t_amp * 0.5, 1 + t_amp)
