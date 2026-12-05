"""Shared helpers for the car heroes (car, race, taxi, police).

Everything builds on toonkit (passed in as k). Coordinates follow the kit:
ground z=0, front faces -Y, up +Z. A "cab" dict describes a (possibly tapered)
rounded box so decals / windows can be placed exactly on its faces:
    dict(c=(cx, cy, cz), s=(W, L, H), tx=0, ty=0, lean=0, bevel=0.2)
tx / ty shrink the top face (fraction of width / length), lean shifts the top in +Y.
"""
import math

import bpy
from mathutils import Quaternion, Vector

TAU = math.tau
GLASS = "#a9e4ff"
TIRE = "#3b3548"
LUG = "#615979"
CHROME = "#eceaf4"
DARK = "#2a2140"
WHITE = "#ffffff"


def _m(k, color, shade=0.74, gloss=True):
    return color if isinstance(color, bpy.types.Material) else k.mat(color, shade, gloss)


def face_quat(facing):
    """Quaternion turning local -Y onto `facing` while keeping +Z as up as possible."""
    f = Vector(facing).normalized()
    yaw = math.atan2(f.x, -f.y)
    pitch = math.asin(max(-1.0, min(1.0, f.z)))
    return Quaternion((0, 0, 1), yaw) @ Quaternion((1, 0, 0), -pitch)


def _mesh_obj(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _apply_mod(obj, md):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=md.name)


# ---------------------------------------------------------------------------
# 2D outlines
# ---------------------------------------------------------------------------

def _ccw(pts):
    area = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        area += x1 * y2 - x2 * y1
    return pts if area > 0 else list(reversed(pts))


def rounded(corners, r, n=5):
    """Round every corner of a convex polygon (list of (a, b)) with radius r."""
    out = []
    N = len(corners)
    for i in range(N):
        P = Vector(corners[i])
        A = Vector(corners[i - 1])
        B = Vector(corners[(i + 1) % N])
        d1 = (A - P)
        d2 = (B - P)
        l1, l2 = d1.length, d2.length
        d1.normalize()
        d2.normalize()
        cosang = max(-0.999, min(0.999, d1.dot(d2)))
        ang = math.acos(cosang)
        t = r / math.tan(ang / 2)
        t = min(t, l1 * 0.48, l2 * 0.48)
        rr = t * math.tan(ang / 2)
        T1 = P + d1 * t
        T2 = P + d2 * t
        bis = (d1 + d2).normalized()
        C = P + bis * (rr / math.sin(ang / 2))
        a1 = math.atan2(T1.y - C.y, T1.x - C.x)
        a2 = math.atan2(T2.y - C.y, T2.x - C.x)
        da = (a2 - a1 + math.pi) % TAU - math.pi
        for j in range(n + 1):
            a = a1 + da * j / n
            out.append((C.x + math.cos(a) * rr, C.y + math.sin(a) * rr))
    return out


def rrect(w, h, r, cx=0.0, cy=0.0, n=5):
    return rounded([(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2),
                    (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)], r, n)


def ellipse(rx, ry, cx=0.0, cy=0.0, n=28):
    return [(cx + math.cos(i * TAU / n) * rx, cy + math.sin(i * TAU / n) * ry) for i in range(n)]


def star_pts(r, inner=0.48, cx=0.0, cy=0.0, rot=0.0):
    pts = []
    for i in range(10):
        a = math.pi / 2 + rot + i * math.pi / 5
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return pts


def heart_pts(size, cx=0.0, cy=0.0, n=40):
    pts = []
    for i in range(n):
        t = i * TAU / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x / 17.0 * size, cy + (y + 2.5) / 17.0 * size))
    return pts


def one_pts(h, cx=0.0, cy=0.0):
    """A chunky digit "1" (with base) of height h."""
    s = h
    raw = [(-0.30, -0.50), (0.30, -0.50), (0.30, -0.34), (0.11, -0.34), (0.11, 0.50),
           (-0.06, 0.50), (-0.30, 0.30), (-0.22, 0.17), (-0.09, 0.25), (-0.09, -0.34),
           (-0.30, -0.34)]
    return [(cx + x * s, cy + y * s) for x, y in raw]


# ---------------------------------------------------------------------------
# solids
# ---------------------------------------------------------------------------

def prism(k, pts, thick, color, origin=(0, 0, 0), u=(1, 0, 0), v=(0, 0, 1), parent=None,
          line=True, bevel=0.0, embed=0.0, shade=0.74, gloss=True, smooth=False):
    """Extrude a 2D outline (points in (a, b) = (u, v) coords) along n = u x v.
    The back face sits at origin - n*embed, the front face `thick` further out."""
    pts = _ccw(list(pts))
    o, u, v = Vector(origin), Vector(u).normalized(), Vector(v).normalized()
    n = u.cross(v).normalized()
    back = [o + a * u + b * v - n * embed for a, b in pts]
    front = [p + n * (thick + embed) for p in back]
    N = len(pts)
    faces = [list(range(N - 1, -1, -1)), list(range(N, 2 * N))]
    for i in range(N):
        j = (i + 1) % N
        faces.append([i, j, N + j, N + i])
    obj = _mesh_obj("prism", back + front, faces)
    if bevel > 0:
        md = obj.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = 2
        md.limit_method = "ANGLE"
        _apply_mod(obj, md)
    return k._finish(obj, _m(k, color, shade, gloss), parent, line, smooth=smooth)


def shaped_box(k, cab, color, parent=None, line=True, segs=6, shade=0.74, gloss=True):
    """Rounded box from a cab dict, with optional top taper and lean."""
    cx, cy, cz = cab["c"]
    W, L, H = cab["s"]
    tx, ty, lean = cab.get("tx", 0.0), cab.get("ty", 0.0), cab.get("lean", 0.0)
    verts = []
    for z in (-0.5, 0.5):
        f = z + 0.5
        for x, y in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)):
            verts.append((cx + x * W * (1 - tx * f), cy + y * L * (1 - ty * f) + lean * f, cz + z * H))
    faces = [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    obj = _mesh_obj("cab", verts, faces)
    b = cab.get("bevel", 0.2)
    if b > 0:
        md = obj.modifiers.new("bev", "BEVEL")
        md.width = min(b, min(W, L, H) * 0.49)
        md.segments = segs
        md.limit_method = "NONE"
        _apply_mod(obj, md)
    return k._finish(obj, _m(k, color, shade, gloss), parent, line, smooth=True)


# ---------------------------------------------------------------------------
# faces of a cab
# ---------------------------------------------------------------------------

def face_frame(cab, face):
    """-> origin, u, v, s (slope length), hb (bottom half-extent), ht (top half-extent)."""
    cx, cy, cz = cab["c"]
    W, L, H = cab["s"]
    tx, ty, lean = cab.get("tx", 0.0), cab.get("ty", 0.0), cab.get("lean", 0.0)
    if face == "front":
        bot = Vector((cx, cy - L / 2, cz - H / 2))
        top = Vector((cx, cy + lean - L / 2 * (1 - ty), cz + H / 2))
        u = Vector((1, 0, 0))
        hb, ht = W / 2, W / 2 * (1 - tx)
    elif face == "back":
        bot = Vector((cx, cy + L / 2, cz - H / 2))
        top = Vector((cx, cy + lean + L / 2 * (1 - ty), cz + H / 2))
        u = Vector((-1, 0, 0))
        hb, ht = W / 2, W / 2 * (1 - tx)
    elif face == "right":
        bot = Vector((cx + W / 2, cy, cz - H / 2))
        top = Vector((cx + W / 2 * (1 - tx), cy + lean, cz + H / 2))
        u = Vector((0, 1, 0))
        hb, ht = L / 2, L / 2 * (1 - ty)
    elif face == "left":
        bot = Vector((cx - W / 2, cy, cz - H / 2))
        top = Vector((cx - W / 2 * (1 - tx), cy + lean, cz + H / 2))
        u = Vector((0, -1, 0))
        hb, ht = L / 2, L / 2 * (1 - ty)
    else:
        raise ValueError(face)
    o = (bot + top) * 0.5
    d = top - bot
    return o, u, d.normalized(), d.length, hb, ht


def face_point(cab, face, a, b, out=0.0):
    """World point at (a, b) on a face (+ out along the normal) and the normal."""
    o, u, v, s, hb, ht = face_frame(cab, face)
    n = u.cross(v).normalized()
    return o + u * a + v * b + n * out, n


def face_trap(cab, face, margin, b0=None, b1=None, a0=None, a1=None):
    """Inset trapezoid (CCW (a, b) corners) covering a face; optional clipping in a/b."""
    o, u, v, s, hb, ht = face_frame(cab, face)
    lo = -s / 2 + margin if b0 is None else b0
    hi = s / 2 - margin if b1 is None else b1

    def half(b):
        return hb + (ht - hb) * ((b + s / 2) / s) - margin

    hl, hh = half(lo), half(hi)
    pts = [(-hl, lo), (hl, lo), (hh, hi), (-hh, hi)]
    if a0 is not None or a1 is not None:
        A0 = -1e9 if a0 is None else a0
        A1 = 1e9 if a1 is None else a1
        pts = [(max(A0, -hl), lo), (min(A1, hl), lo), (min(A1, hh), hi), (max(A0, -hh), hi)]
    return pts


def on_face(k, cab, face, pts, thick, color, parent=None, line=True, out=0.0, embed=0.01,
            bevel=0.0, shade=0.74, gloss=True):
    o, u, v, s, hb, ht = face_frame(cab, face)
    n = u.cross(v).normalized()
    return prism(k, pts, thick, color, o + n * out, u, v, parent, line, bevel, embed, shade, gloss)


def window(k, cab, face, margin, parent=None, r=0.07, shine=True, color=GLASS, **clip):
    pts = face_trap(cab, face, margin, **clip)
    g = on_face(k, cab, face, rounded(pts, r), 0.025, color, parent, line=True)
    if shine:
        # two diagonal white streaks in the upper-left of the pane
        o, u, v, s, hb, ht = face_frame(cab, face)
        a_min = min(p[0] for p in pts)
        a_max = max(p[0] for p in pts)
        b_min = min(p[1] for p in pts)
        b_max = max(p[1] for p in pts)
        wa, hbb = a_max - a_min, b_max - b_min
        ca = a_min + wa * 0.28
        cb = b_min + hbb * 0.55
        sk = hbb * 0.32
        streak = [(ca - wa * 0.05 - sk, cb - hbb * 0.32), (ca + wa * 0.05 - sk, cb - hbb * 0.32),
                  (ca + wa * 0.05 + sk * 0.6, cb + hbb * 0.3), (ca - wa * 0.05 + sk * 0.6, cb + hbb * 0.3)]
        on_face(k, cab, face, streak, 0.03, k.flat(WHITE), parent, line=False, embed=-0.005)
        ca2 = ca + wa * 0.15
        streak2 = [(ca2 - wa * 0.02 - sk, cb - hbb * 0.25), (ca2 + wa * 0.02 - sk, cb - hbb * 0.25),
                   (ca2 + wa * 0.02 + sk * 0.5, cb + hbb * 0.22), (ca2 - wa * 0.02 + sk * 0.5, cb + hbb * 0.22)]
        on_face(k, cab, face, streak2, 0.03, k.flat(WHITE), parent, line=False, embed=-0.005)
    return g


# ---------------------------------------------------------------------------
# parts
# ---------------------------------------------------------------------------

def toy_wheel(k, loc, radius, width, hub="#ffd23f", rim=WHITE, parent=None, nlugs=12):
    """Chunky tyre with tread lugs (spin is readable from behind) and a coloured hub
    with 6 dots (readable from the side). Spin with rotation_euler.x (+ = rolling forward).
    Loops cleanly for any multiple of 30 degrees."""
    p = k.pivot("wheel", loc, parent)
    side = 1 if loc[0] >= 0 else -1
    k.cyl((0, 0, 0), radius, width, TIRE, axis="X", bevel=radius * 0.4, parent=p)
    for i in range(nlugs):
        a = i * TAU / nlugs
        lug = k.box((0, math.cos(a) * (radius - 0.025), math.sin(a) * (radius - 0.025)),
                    (width * 0.66, radius * 0.24, 0.07), LUG, bevel=0.02, parent=p, line=False)
        lug.rotation_euler = (a - math.pi / 2, 0, 0)
    k.cyl((side * width * 0.42, 0, 0), radius * 0.64, width * 0.22, rim, axis="X", bevel=0.025, parent=p)
    k.cyl((side * width * 0.5, 0, 0), radius * 0.46, width * 0.18, hub, axis="X", bevel=0.025, parent=p)
    k.ball((side * width * 0.58, 0, 0), (radius * 0.12, radius * 0.17, radius * 0.17), rim, parent=p,
           line=False, segs=16)
    for i in range(6):
        a = i * TAU / 6
        k.ball((side * width * 0.585, math.cos(a) * radius * 0.3, math.sin(a) * radius * 0.3),
               (radius * 0.04, radius * 0.07, radius * 0.07), k.flat(DARK), parent=p, line=False, segs=10)
    return p


def mouth(k, origin, u, v, w, parent=None, depth=0.6, tongue=True, out_dir=None):
    """Open happy 'D' mouth with a pink tongue on a surface frame (origin, u, v)."""
    d = w * depth
    pts = [(-w / 2, 0.0)]
    n = 20
    for i in range(1, n):
        t = math.pi + math.pi * i / n
        pts.append((math.cos(t) * w / 2, math.sin(t) * d))
    pts.append((w / 2, 0.0))
    # slightly curved top lip (smile corners up)
    for i in range(1, 8):
        x = w / 2 - w * i / 8
        pts.append((x, -d * 0.12 * math.sin(math.pi * i / 8)))
    k_m = prism(k, pts, 0.03, k.flat("#5b2346"), origin, u, v, parent, line=True, embed=0.01)
    if tongue:
        tp = ellipse(w * 0.22, d * 0.28, 0, -d * 0.68, 24)
        prism(k, tp, 0.03, k.flat("#ff7e9d"), origin, u, v, parent, line=False, embed=-0.008)
    return k_m


def blush(k, origin, u, v, rx, ry, parent=None):
    return prism(k, ellipse(rx, ry, 0, 0, 24), 0.02, k.flat("#ff8fb0"), origin, u, v, parent,
                 line=False, embed=-0.012)


def round_light(k, loc, r, lens="#fff4b8", ring=CHROME, axis="Y", sign=-1, parent=None, depth=0.08):
    """Round lamp on a face whose normal is sign*axis."""
    off = Vector((0, 0, 0))
    idx = {"X": 0, "Y": 1, "Z": 2}[axis]
    loc = Vector(loc)
    k.cyl(tuple(loc), r, depth, ring, axis=axis, bevel=0.02, parent=parent)
    off[idx] = sign * depth * 0.32
    k.cyl(tuple(loc + off), r * 0.74, depth * 0.5, lens, axis=axis, bevel=0.015, parent=parent,
          line=False, shade=0.85)
    # highlight dot
    hl = loc.copy()
    hl[idx] += sign * depth * 0.62
    hl.z += r * 0.3
    if axis == "Y":
        hl.x += -r * 0.28 * sign
    k.ball(tuple(hl), r * 0.17, k.flat(WHITE), parent=parent, line=False, segs=12)


def puff(k, parent=None):
    """Little cartoon exhaust cloud (pivot; scale it)."""
    p = k.pivot("puff", (0, 0, 0), parent)
    col = "#f4f1ff"
    k.ball((0, 0, 0), 1.0, col, parent=p, segs=20, shade=0.82)
    k.ball((0.75, 0.1, 0.25), 0.68, col, parent=p, segs=16, shade=0.82)
    k.ball((-0.7, 0.15, 0.15), 0.6, col, parent=p, segs=16, shade=0.82)
    return p


def pose_puff(p, base, t, phase, drift=(0.28, 0.42, 0.14), size=0.19):
    q = (t + phase) % 1.0
    sx = 1.0 if base[0] >= 0 else -1.0
    p.location = (base[0] + sx * drift[0] * q, base[1] + drift[1] * q, base[2] + drift[2] * q)
    s = size * (0.25 + 1.6 * q) * (1.0 - q) ** 0.6 + 0.001
    p.scale = (s, s, s)


def antenna(k, base, height, tip_color="#ffd23f", parent=None, rod=CHROME, star=True):
    """Thin antenna with a star (or ball) on top; returns its pivot (wobble with rotation_euler.x)."""
    p = k.pivot("antenna", base, parent)
    k.cyl((0, 0, 0.02), 0.05, 0.05, DARK, parent=p, bevel=0.015)
    k.capsule((0, 0, 0.02), (0, 0, height), 0.018, rod, parent=p)
    if star:
        prism(k, star_pts(0.11), 0.06, tip_color, (0, 0.03, height + 0.06), (-1, 0, 0), (0, 0, 1),
              parent=p, line=True, bevel=0.012)
    else:
        k.ball((0, 0, height + 0.04), 0.06, tip_color, parent=p)
    return p


def bumper(k, y, z, width, color="#d4cfe3", parent=None, depth=0.17, height=0.15):
    return k.box((0, y, z), (width, depth, height), color, bevel=0.07, parent=parent)


def exhaust(k, x, y, z, parent=None, sign=1, r=0.065, length=0.22):
    """Exhaust pipe pointing along sign*Y; returns where puffs start."""
    k.cyl((x, y, z), r, length, CHROME, axis="Y", bevel=0.02, parent=parent)
    k.cyl((x, y + sign * length * 0.5, z), r * 0.62, 0.02, k.flat(DARK), axis="Y", bevel=0,
          parent=parent, line=False)
    return (x, y + sign * (length * 0.5 + 0.08), z + 0.03)


def ell_point(c, r, x, z, side=-1, out=0.0):
    """Point on an ellipsoid (centre c, radii r) at given x, z on the -Y (side=-1) or +Y half,
    plus its outward normal."""
    cx, cy, cz = c
    rx, ry, rz = r
    q = 1.0 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2
    y = cy + side * ry * math.sqrt(max(0.0, q))
    n = Vector(((x - cx) / rx ** 2, (y - cy) / ry ** 2, (z - cz) / rz ** 2)).normalized()
    return Vector((x, y, z)) + n * out, n


def surface_frame(n):
    """u (right as seen from outside) and v (up-ish) for a surface with outward normal n."""
    n = Vector(n).normalized()
    up = Vector((0, 0, 1))
    if abs(n.dot(up)) > 0.95:
        up = Vector((0, 1, 0)) if n.z > 0 else Vector((0, -1, 0))
    u = up.cross(n).normalized()
    v = n.cross(u).normalized()
    return u, v


def burst_pts(r, inner=0.6, n=8, cx=0.0, cy=0.0, rot=0.0):
    pts = []
    for i in range(n * 2):
        a = math.pi / 2 + rot + i * math.pi / n
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return pts


# direction from the hero towards the camera, in hero-local space, per view
CAM_DIR = {
    "back": Vector((0.0, math.cos(math.radians(27)), math.sin(math.radians(27)))),
    "front": Vector((math.cos(math.radians(16)) * math.sin(math.radians(24)),
                     -math.cos(math.radians(16)) * math.cos(math.radians(24)),
                     math.sin(math.radians(16)))),
}


def billboard(obj, view):
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = face_quat(CAM_DIR[view])


def cute_eye(k, loc, size, parent=None, facing=(0, -1, 0)):
    """Kit eye + a hidden happy closed-eye arc for blinking. Returns (eye, lid)."""
    eye = k.eye(tuple(loc), size, parent=parent, facing=tuple(facing))
    lid = k.pivot("lid", tuple(loc), parent)
    lid.rotation_mode = "QUATERNION"
    lid.rotation_quaternion = face_quat(facing)
    R, th, n = size * 0.85, size * 0.24, 16
    pts = []
    for i in range(n + 1):
        a = math.radians(20) + math.radians(140) * i / n
        pts.append((math.cos(a) * R, math.sin(a) * R - size * 0.45))
    for i in range(n, -1, -1):
        a = math.radians(20) + math.radians(140) * i / n
        pts.append((math.cos(a) * (R - th), math.sin(a) * (R - th) - size * 0.45))
    prism(k, pts, 0.03, k.flat(DARK), (0, -size * 0.2, 0), (1, 0, 0), (0, 0, 1), parent=lid,
          line=False)
    lid.scale = (0.001, 0.001, 0.001)
    return (eye, lid)


def set_eyes(eyes, state):
    """state: 'open', 'blink' (happy closed arcs) or 'hidden'."""
    for eye, lid in eyes:
        eye.scale = (1, 1, 1) if state == "open" else (0.001, 0.001, 0.001)
        lid.scale = (1, 1, 1) if state == "blink" else (0.001, 0.001, 0.001)
