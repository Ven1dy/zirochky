"""Shared helpers for the kid & pets heroes (kid, dog, cat, bunny, duck).

Only builds on toonkit (k); nothing here is used by other hero groups.
"""
import math

import bmesh
import bpy
from mathutils import Vector, Quaternion

TAU = math.tau
MOUTH = "#7a2b4a"
TONGUE = "#ff7f9e"
PAD = "#ff9fb8"


# ---------------------------------------------------------------------------
# small math helpers
# ---------------------------------------------------------------------------

def surf(c, r, az, el):
    """Point + outward normal on the ellipsoid centred c, radii r=(rx, ry, rz).
    az = degrees from the face direction (-Y) toward +X, el = degrees up."""
    a = math.radians(az)
    e = math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    p = Vector((c[0] + r[0] * d.x, c[1] + r[1] * d.y, c[2] + r[2] * d.z))
    n = Vector((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
    return p, n


def bump(x):
    """max(0, x)."""
    return x if x > 0 else 0.0


def rad(d):
    return math.radians(d)


def orient(obj, n):
    """Rotate obj so its local -Y points along n (no roll for mostly-forward normals)."""
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(Vector(n).normalized())


# ---------------------------------------------------------------------------
# rest-pose snapshot so pose() can start from a clean state every frame
# ---------------------------------------------------------------------------

def snapshot(parts):
    rest = {}
    for o in bpy.data.objects:
        if o.type == "EMPTY" and o.name != "hero_root":
            rest[o.name] = (o.location.copy(), o.rotation_mode, o.rotation_euler.copy(),
                            o.rotation_quaternion.copy(), o.scale.copy())
    parts["_rest"] = rest
    return parts


def restore(parts):
    for name, (loc, mode, eul, quat, scl) in parts["_rest"].items():
        o = bpy.data.objects[name]
        o.location = loc
        o.rotation_mode = mode
        o.rotation_euler = eul
        o.rotation_quaternion = quat
        o.scale = scl


def rot(obj, x=0.0, y=0.0, z=0.0):
    """Add euler rotation (degrees) to a pivot."""
    obj.rotation_euler.x += rad(x)
    obj.rotation_euler.y += rad(y)
    obj.rotation_euler.z += rad(z)


# ---------------------------------------------------------------------------
# geometry
# ---------------------------------------------------------------------------

def cut_ball(k, loc, size, color, kill, parent=None, line=True, segs=40, shade=0.74, gloss=True):
    """Ellipsoid shell with the vertices removed where kill(unit_dir) is True.
    Good for hair caps / masks (an open hole where the face shows)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=1.0,
                                         location=loc)
    obj = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    dead = [v for v in bm.verts if kill(v.co)]
    bmesh.ops.delete(bm, geom=dead, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    obj.scale = size
    k._apply_scale(obj)
    m = color if isinstance(color, bpy.types.Material) else k.mat(color, shade, gloss)
    return k._finish(obj, m, parent, line)


def half_ball(k, size, color, keep_lower=True, parent=None, line=True, segs=24):
    """Half ellipsoid (flat cap at local z=0), created at the origin of parent."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=1.0,
                                         location=(0, 0, 0))
    obj = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    if keep_lower:
        dead = [v for v in bm.verts if v.co.z > 1e-4]
    else:
        dead = [v for v in bm.verts if v.co.z < -1e-4]
    bmesh.ops.delete(bm, geom=dead, context="VERTS")
    bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=0)
    bm.to_mesh(obj.data)
    bm.free()
    obj.scale = size
    k._apply_scale(obj)
    m = color if isinstance(color, bpy.types.Material) else k.flat(color)
    return k._finish(obj, m, parent, line)


def open_mouth(k, loc, n, w, h, parent, tongue=True, color=MOUTH):
    """Happy open 'D' mouth (flat top, round bottom) with a little tongue."""
    holder = k.pivot("mouth", loc, parent)
    orient(holder, n)
    half_ball(k, (w, w * 0.32, h), color, parent=holder, line=True)
    if tongue:
        k.ball((0, -w * 0.16, -h * 0.58), (w * 0.58, w * 0.2, h * 0.36), k.flat(TONGUE),
               parent=holder, line=False, segs=16)
    return holder


def face(k, parent, c, r, eye_az=27, eye_el=-6, eye=0.12, blush_az=46, blush_el=-24,
         blush=0.085, mouth_el=-30, mouth_w=0.12, mouth_h=0.08, mouth="open", look=(0, 0),
         eye_out=0.0, iris="#6a4bb8", lash=0.0):
    """Eyes, blush and mouth on an ellipsoid head (centre c, radii r) under parent."""
    eyes = []
    for s in (-1, 1):
        p, n = surf(c, r, s * eye_az, eye_el)
        eyes.append(cute_eye(k, p + n * eye_out, eye, parent, n, iris=iris, lash=lash, side=s))
    for s in (-1, 1):
        p, n = surf(c, r, s * blush_az, blush_el)
        k.blush(p + n * 0.004, blush, parent, facing=n)
    p, n = surf(c, r, 0, mouth_el)
    if mouth == "open":
        m = open_mouth(k, p + n * 0.004, n, mouth_w, mouth_h, parent)
    elif mouth == "smile":
        m = k.smile(p + n * 0.01, mouth_w * 1.6, parent, facing=n)
    else:
        m = None
    return eyes, m


def blink(eyes, amount=0.1):
    for e in eyes:
        e.scale.z = amount


def chain(k, pts, radius, color, parent, taper=1.0):
    """Capsules through a list of points (tails, whiskers). radius tapers to radius*taper."""
    objs = []
    nseg = len(pts) - 1
    for i in range(nseg):
        rr = radius * (1.0 + (taper - 1.0) * (i / max(1, nseg - 1)))
        objs.append(k.capsule(pts[i], pts[i + 1], rr, color, parent=parent))
    return objs


def star_decal(k, loc, n, size, color, parent, depth=0.03, line=True):
    """Chunky 5-point star (extruded) lying on a surface with normal n."""
    holder = k.pivot("star", loc, parent)
    orient(holder, n)
    bm = bmesh.new()
    verts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = size if i % 2 == 0 else size * 0.48
        verts.append(bm.verts.new((math.cos(a) * rr, 0.0, math.sin(a) * rr)))
    f = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y -= depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("star")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("star", me)
    bpy.context.scene.collection.objects.link(obj)
    m = color if isinstance(color, bpy.types.Material) else k.mat(color)
    k._finish(obj, m, holder, line, smooth=False)
    return holder


def heart_decal(k, loc, n, size, color, parent, line=False):
    """Little heart made of two balls and a cone-ish ball, flat on a surface."""
    holder = k.pivot("heart", loc, parent)
    orient(holder, n)
    m = k.flat(color)
    for s in (-1, 1):
        k.ball((s * size * 0.5, 0, size * 0.25), (size * 0.58, size * 0.2, size * 0.58), m,
               parent=holder, line=line, segs=16)
    o = k.ball((0, 0, -size * 0.35), (size * 0.62, size * 0.2, size * 0.62), m, parent=holder,
               line=line, segs=16)
    o.rotation_euler.y = rad(45)
    o.scale = (1.0, 1.0, 1.0)
    return holder


def cute_eye(k, loc, size, parent, facing, iris="#6a4bb8", lash=0.0, side=1):
    """Chibi eye: tall dark oval, lighter iris crescent at the bottom, two sparkles.
    Returns the holder empty (scale z ~0.1 to blink)."""
    holder = k.pivot("eye", loc, parent)
    orient(holder, facing)
    k.ball((0, 0, 0), (size * 0.78, size * 0.3, size * 1.05), k.flat(k.EYE), parent=holder,
           line=False, segs=24)
    k.ball((0, -size * 0.05, -size * 0.48), (size * 0.6, size * 0.3, size * 0.45), k.flat(iris),
           parent=holder, line=False, segs=20)
    k.ball((-size * 0.26, -size * 0.34, size * 0.4), (size * 0.3, size * 0.12, size * 0.34),
           k.flat("#ffffff"), parent=holder, line=False, segs=16)
    k.ball((size * 0.3, -size * 0.3, -size * 0.38), size * 0.13, k.flat("#ffffff"),
           parent=holder, line=False, segs=12)
    if lash > 0:
        k.capsule((side * size * 0.6, -size * 0.1, size * 0.7),
                  (side * size * 1.0, -size * 0.05, size * 0.95), lash, k.flat(k.EYE),
                  parent=holder, line=False)
    return holder


def sliced_ball(k, loc, size, color, planes, parent=None, line=True, segs=48, shade=0.74,
                gloss=True):
    """Ellipsoid shell cut cleanly by planes; planes = [(point, normal), ...] given in
    unit-sphere space; the side the normal points to is removed."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=1.0,
                                         location=loc)
    obj = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    for co, no in planes:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                               plane_co=Vector(co), plane_no=Vector(no).normalized(),
                               clear_outer=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.scale = size
    k._apply_scale(obj)
    m = color if isinstance(color, bpy.types.Material) else k.mat(color, shade, gloss)
    return k._finish(obj, m, parent, line)


def lock(k, c, r, az, el, size, color, parent, spin=0.0, sink=0.03, line=True):
    """Flattened ellipsoid lying on an ellipsoid surface (hair locks, patches, pads).
    size = (along-surface width, thickness, along-surface height); spin rotates it
    around the surface normal (degrees)."""
    p, n = surf(c, r, az, el)
    o = k.ball((0, 0, 0), size, color, parent=parent, line=line)
    orient(o, n)
    if spin:
        o.rotation_quaternion = o.rotation_quaternion @ Quaternion((0, 1, 0), rad(spin))
    o.location = p - n * sink
    return o


# ---------------------------------------------------------------------------
# chibi quadruped (dog, cat) rig
# ---------------------------------------------------------------------------

def quad(k, col, belly, paw=None, pad=PAD, body=(0.34, 0.44, 0.32), body_c=(0, 0.1, 0.45),
         leg_r=0.105, front_y=-0.2, back_y=0.36, leg_x=0.17, hip_z=0.36, neck=(0, -0.26, 0.7),
         tail=(0, 0.52, 0.58), paw_size=(0.12, 0.15, 0.09)):
    """Round body, four stubby legs with pink toe-bean pads, pivots for head/tail.
    Front of the animal is -Y. Returns dict of pivots."""
    paw = paw or col
    q = {}
    hips = k.pivot("hips", (0, 0, 0))
    torso = k.pivot("torso", body_c, hips)
    k.ball((0, 0, 0), body, col, parent=torso)
    # belly / chest patch
    k.ball((0, -body[1] * 0.38, -body[2] * 0.22), (body[0] * 0.72, body[1] * 0.62, body[2] * 0.72),
           belly, parent=torso)
    legs = {}
    for name, y, s in (("FL", front_y, 1), ("FR", front_y, -1), ("BL", back_y, 1), ("BR", back_y, -1)):
        lp = k.pivot("leg_" + name, (s * leg_x, y, hip_z), hips)
        foot_z = -hip_z + paw_size[2]
        if name[0] == "B":
            k.ball((s * 0.02, 0.0, 0.02), (0.14, 0.17, 0.15), col, parent=lp)
        k.capsule((0, 0, 0), (0, 0, foot_z + 0.03), leg_r, col, parent=lp)
        k.ball((0, -0.03, foot_z), paw_size, paw, parent=lp)
        # toe bean pad on the sole + 3 little toe beans
        k.ball((0, 0.0, foot_z - paw_size[2] * 0.78), (paw_size[0] * 0.55, paw_size[1] * 0.45, 0.03),
               k.flat(pad), parent=lp, line=False, segs=16)
        for tx in (-1, 0, 1):
            k.ball((tx * paw_size[0] * 0.45, -paw_size[1] * 0.62, foot_z - paw_size[2] * 0.62),
                   (0.026, 0.026, 0.02), k.flat(pad), parent=lp, line=False, segs=10)
        legs[name] = lp
    q.update(hips=hips, torso=torso, legs=legs,
             head=k.pivot("head", neck, hips),
             tail=k.pivot("tail", Vector(tail) - Vector(body_c), torso))
    return q


TROT = {"FL": 0.0, "BR": 0.0, "FR": 0.5, "BL": 0.5}


def quad_run(q, t, phases=TROT, amp=34, lift=0.08, kick=26, bob=0.07, pitch=5, squash=0.05):
    ph = t + 1.0 / 12.0
    for name, lp in q["legs"].items():
        pl = ph + phases[name]
        ang = -amp * math.cos(TAU * pl)
        swing = bump(math.sin(TAU * (pl - 0.5)))
        if name[0] == "B":
            # hind legs: kick back and up early in the swing so the pink pads show
            early = bump(math.sin(TAU * (pl - 0.42) * 1.0))
            ang += kick * early
        rot(lp, x=ang)
        lp.location.z += lift * swing
    c = math.cos(2 * TAU * ph)
    q["hips"].location.z += bob * 0.5 * (1 - c)
    sq = squash * c
    q["torso"].scale = (1 + sq * 0.5, 1 + sq * 0.5, 1 - sq)
    rot(q["torso"], x=pitch * math.sin(TAU * ph))
    return ph, c


def scale_hero(k, S):
    """Scale the whole hero by S about the ground origin while keeping the outline
    thickness the same as the other heroes."""
    root = bpy.data.objects["hero_root"]
    sizer = k.pivot("sizer", (0, 0, 0), root)
    for o in list(root.children):
        if o is not sizer:
            o.parent = sizer
    sizer.scale = (S, S, S)
    for o in bpy.data.objects:
        md = o.modifiers.get("ink") if o.type == "MESH" else None
        if md:
            md.thickness /= S
    return sizer
