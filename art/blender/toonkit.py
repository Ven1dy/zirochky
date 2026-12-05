"""Shared toon-sprite kit for the game's heroes.

Every hero is a small Python file in art/blender/heroes/<id>.py that defines
    build(k)        -> dict of the hero's parts (Blender objects); called once
    pose(k, parts, view, t) -> poses the parts for animation time t in [0, 1)
where k is this module. Run it with
    blender --background --factory-startup --python art/blender/render_hero.py -- <id> [preview]

Conventions (shared by all heroes so they line up in the game):
  * metres-ish units; ground is z = 0; the hero stands centred on x = 0, y = 0
  * the hero's FRONT (face, headlights) points to -Y; up is +Z
  * size: about 1.7 wide, up to ~2.3 tall, cars about 2.4 long
  * build with k.mat(...) toon materials and finish every visible mesh with
    k.outline(obj) (inverted-hull sticker outline) -- k helpers do this for you.
"""

import json
import sys
import math
import os

import bpy
from mathutils import Vector

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT_DIR = os.path.join(ROOT, "assets", "heroes")

INK = "#3a2b4d"
EYE = "#2a2140"
RES = 384            # sprite size in pixels (square)
ORTHO = 3.3          # camera ortho scale (world units across the sprite)
OUTLINE = 0.032      # outline thickness, world units (~4 px)
BACK_FRAMES = 6      # driving / running away from the camera
FRONT_FRAMES = 4     # menu idle loop, facing the camera

# views: (camera elevation deg, yaw deg of the hero, look-at height)
VIEWS = {
    "back": (27.0, 180.0, 0.95),
    "front": (16.0, -24.0, 0.95),
}

_mats = {}


# ---------------------------------------------------------------------------
# colours / materials
# ---------------------------------------------------------------------------

def lin(hexstr):
    """'#rrggbb' -> linear RGBA tuple (Blender colour sockets are linear)."""
    h = hexstr.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def mat(hexstr, shade=0.74, gloss=True, name=None):
    """Flat cartoon material: lit colour = hexstr exactly, one soft-purple shadow band,
    optional small bright highlight band. Cached per (colour, options)."""
    key = (hexstr, round(shade, 3), gloss)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name or ("toon_" + hexstr.lstrip("#")))
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    n = nt.nodes
    L = nt.links
    out = n.new("ShaderNodeOutputMaterial")
    emit = n.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
    diff = n.new("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = (1, 1, 1, 1)
    s2r = n.new("ShaderNodeShaderToRGB")
    L.new(diff.outputs[0], s2r.inputs[0])
    bw = n.new("ShaderNodeRGBToBW")
    L.new(s2r.outputs["Color"], bw.inputs[0])

    base = lin(hexstr)
    tint = (0.80, 0.74, 0.95)
    dark = (base[0] * shade * tint[0], base[1] * shade * tint[1], base[2] * shade * tint[2], 1.0)
    hi = tuple(min(1.0, c + (1.0 - c) * 0.35) for c in base[:3]) + (1.0,)

    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    e = ramp.color_ramp.elements
    e[0].position = 0.0
    e[0].color = dark
    e[1].position = 0.16
    e[1].color = base
    if gloss:
        h = e.new(0.82)
        h.color = hi
    L.new(bw.outputs[0], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], emit.inputs["Color"])
    L.new(emit.outputs[0], out.inputs[0])
    _mats[key] = m
    return m


def ink_mat():
    if "ink" in _mats:
        return _mats["ink"]
    m = bpy.data.materials.new("ink")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = lin(INK)
    nt.links.new(emit.outputs[0], out.inputs[0])
    m.use_backface_culling = True
    _mats["ink"] = m
    return m


def flat(hexstr):
    """Unshaded flat colour (for pupils, eye whites, decals)."""
    key = ("flat", hexstr)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new("flat_" + hexstr.lstrip("#"))
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = lin(hexstr)
    nt.links.new(emit.outputs[0], out.inputs[0])
    _mats[key] = m
    return m


# ---------------------------------------------------------------------------
# scene
# ---------------------------------------------------------------------------

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    sc = bpy.context.scene
    try:
        sc.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = RES
    sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0
    try:
        sc.eevee.taa_render_samples = 16
    except AttributeError:
        pass
    sc.render.filter_size = 1.2

    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.5, 0.5, 0.55, 1)
        bg.inputs[1].default_value = 0.0
    sc.world = world

    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.0
    sun.use_shadow = False
    so = bpy.data.objects.new("sun", sun)
    sc.collection.objects.link(so)
    # from the camera's upper-left, slightly in front of the hero
    so.rotation_euler = (math.radians(50), math.radians(-28), math.radians(-38))

    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = ORTHO
    cam.clip_start = 0.1
    cam.clip_end = 100
    co = bpy.data.objects.new("cam", cam)
    sc.collection.objects.link(co)
    sc.camera = co

    root = bpy.data.objects.new("hero_root", None)
    sc.collection.objects.link(root)
    return root


def place_camera(view):
    elev, _yaw, look_z = VIEWS[view]
    co = bpy.context.scene.camera
    e = math.radians(elev)
    dist = 20.0
    target = Vector((0, 0, look_z))
    co.location = target + Vector((0, -math.cos(e) * dist, math.sin(e) * dist))
    co.rotation_euler = (math.radians(90) - e, 0, 0)


def anchor_pixel(view):
    """Pixel (x, y from top-left) where world origin (ground under the hero) lands."""
    from bpy_extras.object_utils import world_to_camera_view
    place_camera(view)
    bpy.context.view_layer.update()
    sc = bpy.context.scene
    p = world_to_camera_view(sc, sc.camera, Vector((0, 0, 0)))
    return (p.x * RES, (1.0 - p.y) * RES)


# ---------------------------------------------------------------------------
# geometry helpers. All return the object; parent is the hero root unless given.
# ---------------------------------------------------------------------------

def _root():
    return bpy.data.objects["hero_root"]


def _finish(obj, material, parent, line=True, smooth=True):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    obj.parent = parent if parent is not None else _root()
    if line:
        outline(obj)
    return obj


def outline(obj, thickness=OUTLINE):
    """Inverted-hull outline. Apply object scale BEFORE calling (helpers do), or the
    line gets stretched. Safe to call once per object."""
    if obj.modifiers.get("ink"):
        return obj
    if ink_mat().name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(ink_mat())
    sx = max(1e-4, (abs(obj.scale.x) + abs(obj.scale.y) + abs(obj.scale.z)) / 3.0)
    md = obj.modifiers.new("ink", "SOLIDIFY")
    md.thickness = thickness / sx
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_rim = False
    md.material_offset = len(obj.data.materials) - 1
    md.material_offset_rim = len(obj.data.materials) - 1
    return obj


def _new_mesh_obj(op, **kw):
    op(**kw)
    obj = bpy.context.active_object
    return obj


def _apply_scale(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def ball(loc, size, color, parent=None, line=True, segs=32, shade=0.74, gloss=True):
    """Ellipsoid. size = radius (float) or (rx, ry, rz)."""
    if isinstance(size, (int, float)):
        size = (size, size, size)
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_uv_sphere_add, segments=segs, ring_count=segs // 2,
                        radius=1.0, location=loc)
    obj.scale = size
    _apply_scale(obj)
    m = color if isinstance(color, bpy.types.Material) else mat(color, shade, gloss)
    return _finish(obj, m, parent, line)


def box(loc, size, color, bevel=0.15, parent=None, line=True, shade=0.74, gloss=True, segs=4):
    """Rounded box. size = full (x, y, z) dimensions; bevel = corner radius."""
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_cube_add, size=1.0, location=loc)
    obj.scale = size
    _apply_scale(obj)
    if bevel > 0:
        b = min(bevel, min(size) * 0.49)
        md = obj.modifiers.new("bev", "BEVEL")
        md.width = b
        md.segments = segs
        md.limit_method = "NONE"
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier="bev")
    m = color if isinstance(color, bpy.types.Material) else mat(color, shade, gloss)
    return _finish(obj, m, parent, line, smooth=bevel > 0)


def cyl(loc, radius, depth, color, axis="Z", bevel=0.05, parent=None, line=True, segs=32,
        shade=0.74, gloss=True):
    """Cylinder along axis 'X', 'Y' or 'Z' with softened edges. Good for wheels."""
    rot = {"X": (0, math.radians(90), 0), "Y": (math.radians(90), 0, 0), "Z": (0, 0, 0)}[axis]
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_cylinder_add, vertices=segs, radius=radius,
                        depth=depth, location=loc, rotation=rot)
    if bevel > 0:
        md = obj.modifiers.new("bev", "BEVEL")
        md.width = min(bevel, depth * 0.45, radius * 0.45)
        md.segments = 3
        md.limit_method = "ANGLE"
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier="bev")
    m = color if isinstance(color, bpy.types.Material) else mat(color, shade, gloss)
    obj = _finish(obj, m, parent, line, smooth=True)
    # flat caps look better with auto smooth-ish shading: keep caps flat
    for p in obj.data.polygons:
        if len(p.vertices) > 4:
            p.use_smooth = False
    return obj


def cone(loc, r1, r2, depth, color, axis="Z", parent=None, line=True, segs=32, shade=0.74, gloss=True):
    rot = {"X": (0, math.radians(90), 0), "Y": (math.radians(90), 0, 0), "Z": (0, 0, 0)}[axis]
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_cone_add, vertices=segs, radius1=r1, radius2=r2,
                        depth=depth, location=loc, rotation=rot)
    m = color if isinstance(color, bpy.types.Material) else mat(color, shade, gloss)
    return _finish(obj, m, parent, line)


def capsule(a, b, radius, color, parent=None, line=True, shade=0.74, gloss=True):
    """Rounded limb from point a to point b."""
    a = Vector(a)
    b = Vector(b)
    d = b - a
    ln = max(d.length, 1e-4)
    mid = (a + b) * 0.5
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_uv_sphere_add, segments=24, ring_count=12,
                        radius=1.0, location=mid)
    obj.scale = (radius, radius, ln * 0.5 + radius)
    _apply_scale(obj)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    m = color if isinstance(color, bpy.types.Material) else mat(color, shade, gloss)
    return _finish(obj, m, parent, line)


def torus(loc, major, minor, color, axis="Z", parent=None, line=True, shade=0.74, gloss=True):
    rot = {"X": (0, math.radians(90), 0), "Y": (math.radians(90), 0, 0), "Z": (0, 0, 0)}[axis]
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_torus_add, major_radius=major, minor_radius=minor,
                        location=loc, rotation=rot, major_segments=32, minor_segments=12)
    m = color if isinstance(color, bpy.types.Material) else mat(color, shade, gloss)
    return _finish(obj, m, parent, line)


def eye(loc, size, parent=None, facing=(0, -1, 0), pupil=0.62, look=(0, 0)):
    """Big cute eye: white flattened ball with dark pupil and two highlights, placed at
    loc and facing direction `facing` (outward normal of the surface). Returns an empty
    that holds the parts (scale its z to 0.1 for a blink)."""
    f = Vector(facing).normalized()
    holder = bpy.data.objects.new("eye", None)
    bpy.context.scene.collection.objects.link(holder)
    holder.parent = parent if parent is not None else _root()
    holder.location = Vector(loc)
    holder.rotation_mode = "QUATERNION"
    holder.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(f)
    # local frame: -Y is outward, X right, Z up
    white = ball((0, 0, 0), (size, size * 0.45, size * 1.1), flat("#ffffff"), parent=holder)
    lx, lz = look
    pup = ball((lx * size * 0.25, -size * 0.30, lz * size * 0.25 - size * 0.05),
               (size * pupil, size * 0.3, size * pupil * 1.1), flat(EYE), parent=holder, line=False)
    h1 = ball((-size * 0.22 + lx * size * 0.2, -size * 0.52, size * 0.25), size * 0.2,
              flat("#ffffff"), parent=holder, line=False, segs=16)
    h2 = ball((size * 0.2 + lx * size * 0.2, -size * 0.5, -size * 0.22), size * 0.09,
              flat("#ffffff"), parent=holder, line=False, segs=12)
    return holder


def smile(loc, width, parent=None, facing=(0, -1, 0), thick=None):
    """Curved smile line (a half torus) on a surface facing `facing`."""
    f = Vector(facing).normalized()
    t = thick or width * 0.12
    obj = _new_mesh_obj(bpy.ops.mesh.primitive_torus_add, major_radius=width * 0.5, minor_radius=t,
                        location=(0, 0, 0), major_segments=32, minor_segments=8)
    # keep only the lower half of the ring (in local XZ after rotation)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    kill = [v for v in bm.verts if v.co.y < -width * 0.08]
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    obj.rotation_mode = "QUATERNION"
    # torus lies in XY; turn it so the ring is in XZ (smile curve opening upward)
    from mathutils import Quaternion
    q_to_xz = Quaternion((1, 0, 0), math.radians(-90))
    obj.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(f) @ q_to_xz
    obj.location = Vector(loc)
    return _finish(obj, flat(EYE), parent, line=False)


def blush(loc, size, parent=None, facing=(0, -1, 0)):
    f = Vector(facing).normalized()
    obj = ball(loc, (size, size * 0.25, size * 0.65), flat("#ff8fa3"), parent=parent, line=False, segs=16)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(f)
    return obj


def pivot(name, loc, parent=None):
    """Empty to group parts that rotate together (wheels, legs, head, tail)."""
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.parent = parent if parent is not None else _root()
    e.location = Vector(loc)
    return e


def wheel(loc, radius, width, tire="#3b3548", hub="#f2f2f7", parent=None):
    """Chunky cartoon wheel on axis X, with a hub cap. Returns a pivot (spin with rotation_euler.x)."""
    p = pivot("wheel", loc, parent)
    cyl((0, 0, 0), radius, width, tire, axis="X", bevel=radius * 0.35, parent=p)
    side = 1 if loc[0] >= 0 else -1
    cyl((side * width * 0.42, 0, 0), radius * 0.52, width * 0.3, hub, axis="X", bevel=0.03, parent=p)
    # little bolt marks so spinning is visible
    for i in range(4):
        a = i * math.pi / 2
        ball((side * width * 0.56, math.cos(a) * radius * 0.3, math.sin(a) * radius * 0.3),
             radius * 0.07, flat("#9a95ab"), parent=p, line=False, segs=10)
    return p


# ---------------------------------------------------------------------------
# rendering
# ---------------------------------------------------------------------------

def render_hero(hero_id, build_fn, pose_fn, preview=False):
    root = reset()
    parts = build_fn(sys.modules[__name__]) or {}
    out = os.path.join(OUT_DIR, hero_id)
    if preview:
        out = os.path.join(out, "_preview")
    os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    meta = {"res": RES, "ortho": ORTHO, "views": {}}
    for view, count in (("back", BACK_FRAMES), ("front", FRONT_FRAMES)):
        elev, yaw, _ = VIEWS[view]
        root.rotation_euler = (0, 0, math.radians(yaw))
        meta["views"][view] = {"frames": count, "anchor": anchor_pixel(view)}
        frames = [0] if preview else range(count)
        for f in frames:
            pose_fn(sys.modules[__name__], parts, view, f / count)
            bpy.context.view_layer.update()
            sc.render.filepath = os.path.join(out, "%s_%d.png" % (view, f))
            bpy.ops.render.render(write_still=True)
    with open(os.path.join(out, "meta.json"), "w") as fh:
        json.dump(meta, fh, indent=1)
    return out
