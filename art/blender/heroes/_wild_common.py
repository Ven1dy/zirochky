"""Shared helpers for the wild-animal heroes (dino, bear, frog, fox, panda, penguin).

W(k) wraps the toon kit so a hero can be authored in ABSOLUTE rest-pose coordinates:
every helper converts the given location into the parent pivot's local space (pivots
have identity rotation/scale at build time, so that is just a translation).

Also: rounded "drop" shapes (ears, spikes, snouts), curve tubes projected on a head
(mouths, closed happy eyes, brows), and a generic chibi run cycle / idle loop.
"""
import math

import bpy
import bmesh
from mathutils import Vector, Quaternion

TAU = math.tau
INK = "#3a2b4d"
EYE = "#2a2140"


def absloc(obj):
    v = Vector((0.0, 0.0, 0.0))
    while obj is not None and obj.name != "hero_root":
        v += obj.location
        obj = obj.parent
    return v


def _local(parent, loc):
    if parent is None:
        return Vector(loc)
    return Vector(loc) - absloc(parent)


def head_dir(yaw, pitch):
    """Direction from a head centre: yaw deg (0 = straight ahead -Y, + toward +X),
    pitch deg (+ up)."""
    y = math.radians(yaw)
    p = math.radians(pitch)
    return Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))


def surf(c, r, d):
    """Point on ellipsoid (centre c, radii r) along direction d, and its normal."""
    if isinstance(r, (int, float)):
        r = (r, r, r)
    d = Vector(d).normalized()
    a, b, cz = r
    t = 1.0 / math.sqrt((d.x / a) ** 2 + (d.y / b) ** 2 + (d.z / cz) ** 2)
    p = d * t
    n = Vector((p.x / a ** 2, p.y / b ** 2, p.z / cz ** 2)).normalized()
    return Vector(c) + p, n


class W:
    def __init__(self, k):
        self.k = k

    # -- plain primitives, absolute coords ---------------------------------
    def pivot(self, name, loc, parent=None):
        return self.k.pivot(name, _local(parent, loc), parent)

    def ball(self, loc, size, color, parent=None, line=True, **kw):
        o = self.k.ball(_local(parent, loc), size, color, parent=parent, line=line, **kw)
        return o

    def patch(self, loc, size, color, parent=None, thick=0.018, **kw):
        """Ball with a thinner outline (belly patches, muzzles, inner ears)."""
        o = self.k.ball(_local(parent, loc), size, color, parent=parent, line=False, **kw)
        if thick:
            self.k.outline(o, thick)
        return o

    def capsule(self, a, b, r, color, parent=None, line=True, **kw):
        return self.k.capsule(_local(parent, a), _local(parent, b), r, color, parent=parent,
                              line=line, **kw)

    def box(self, loc, size, color, parent=None, **kw):
        return self.k.box(_local(parent, loc), size, color, parent=parent, **kw)

    def cyl(self, loc, radius, depth, color, parent=None, **kw):
        return self.k.cyl(_local(parent, loc), radius, depth, color, parent=parent, **kw)

    def torus(self, loc, major, minor, color, parent=None, **kw):
        return self.k.torus(_local(parent, loc), major, minor, color, parent=parent, **kw)

    def rot(self, obj, euler_deg):
        obj.rotation_mode = "XYZ"
        obj.rotation_euler = tuple(math.radians(a) for a in euler_deg)
        return obj

    # -- shapes ------------------------------------------------------------
    def drop(self, base, tip, r, color, parent=None, sharp=0.18, line=True, segs=24,
             flat=1.0, thick=None, roll=0.0):
        """Rounded cone / teardrop: round base of radius r at `base`, tapering to a
        softly rounded tip at `tip`. flat < 1 flattens it (ear-like) along local X."""
        base = Vector(base)
        tip = Vector(tip)
        d = tip - base
        ln = max(d.length, 1e-4)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=1.0,
                                             location=(0, 0, 0))
        obj = bpy.context.active_object
        me = obj.data
        for v in me.vertices:
            x, y, z = v.co
            if z > 0:
                f = 1.0 - (1.0 - sharp) * (z ** 0.9)
                v.co = Vector((x * r * f * flat, y * r * f, z * ln))
            else:
                v.co = Vector((x * r * flat, y * r, z * r * 0.9))
        me.update()
        obj.rotation_mode = "QUATERNION"
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        obj.rotation_quaternion = q @ Quaternion((0, 0, 1), roll)
        obj.location = _local(parent, base)
        m = color if isinstance(color, bpy.types.Material) else self.k.mat(color)
        self.k._finish(obj, m, parent, line=False)
        if line:
            self.k.outline(obj, thick or self.k.OUTLINE)
        return obj

    def tube(self, pts, thick, color, parent=None, line=False, flat=True):
        """Tube through absolute points (mouths, brows, closed eyes, stripes)."""
        cu = bpy.data.curves.new("tube", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = thick
        cu.bevel_resolution = 3
        cu.use_fill_caps = True
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            q = _local(parent, p)
            sp.points[i].co = (q.x, q.y, q.z, 1.0)
        obj = bpy.data.objects.new("tube", cu)
        bpy.context.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target="MESH")
        obj = bpy.context.active_object
        if flat:
            m = self.k.flat(color) if isinstance(color, str) else color
        else:
            m = self.k.mat(color) if isinstance(color, str) else color
        obj = self.k._finish(obj, m, parent, line=line)
        for e in pts[:1] + pts[-1:]:      # round caps, children of the tube
            self.ball(e, thick, m, parent=obj, line=False, segs=12)
        return obj

    def head_curve(self, c, r, uv, thick, color=EYE, parent=None, out=0.0, n=14):
        """Tube along (yaw, pitch) points projected onto a head ellipsoid. uv is a
        function s in [0,1] -> (yaw, pitch) or a list of (yaw, pitch)."""
        if callable(uv):
            uvs = [uv(i / (n - 1)) for i in range(n)]
        else:
            uvs = uv
        pts = []
        for yw, pt in uvs:
            p, nrm = surf(c, r, head_dir(yw, pt))
            pts.append(p + nrm * out)
        return self.tube(pts, thick, color, parent=parent)

    def decal(self, c, r, yaw, pitch, size, color, parent=None, roll=0.0, inset=0.5,
              thick=0.0, line=False):
        """Ellipsoid patch lying on a head/body surface at (yaw, pitch): size = (w, depth,
        h); roll (deg) spins it around the surface normal."""
        p, n = surf(c, r, head_dir(yaw, pitch))
        o = self.k.ball((0, 0, 0), size, color, parent=parent, line=line)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = (Vector((0, -1, 0)).rotation_difference(n)
                                 @ Quaternion((0, 1, 0), math.radians(roll)))
        o.location = _local(parent, p - n * size[1] * inset)
        if thick:
            self.k.outline(o, thick)
        return o

    # -- face --------------------------------------------------------------
    def eye(self, c, r, yaw, pitch, size, parent=None, inset=0.35, look=(0, 0), pupil=0.62):
        p, n = surf(c, r, head_dir(yaw, pitch))
        loc = p - n * size * inset
        return self.k.eye(_local(parent, loc), size, parent=parent, facing=n, look=look,
                          pupil=pupil)

    def blush(self, c, r, yaw, pitch, size, parent=None):
        p, n = surf(c, r, head_dir(yaw, pitch))
        return self.k.blush(_local(parent, p - n * size * 0.12), size, parent=parent, facing=n)

    def smile(self, c, r, yaw0, pitch0, half_w, depth, thick, parent=None, color=EYE):
        """U-shaped smile centred at (yaw0, pitch0), half width in deg, dip in deg."""
        return self.head_curve(c, r, lambda s: (yaw0 + (s * 2 - 1) * half_w,
                                                pitch0 - depth * (1 - (s * 2 - 1) ** 2)),
                               thick, color, parent)

    def cat_mouth(self, c, r, yaw0, pitch0, half_w, depth, thick, parent=None, color=EYE):
        """'w' mouth: two little arcs meeting under the nose."""
        a = self.head_curve(c, r, lambda s: (yaw0 - half_w + s * half_w,
                                             pitch0 - depth * math.sin(s * math.pi)),
                            thick, color, parent)
        b = self.head_curve(c, r, lambda s: (yaw0 + s * half_w,
                                             pitch0 - depth * math.sin(s * math.pi)),
                            thick, color, parent)
        return a, b

    def open_mouth(self, c, r, yaw0, pitch0, w, h, parent=None, tongue=True,
                   color="#7a2b45", tongue_col="#ff7d93"):
        """Joyful open 'D' mouth (flat top, round bottom) set into the head surface."""
        p, n = surf(c, r, head_dir(yaw0, pitch0))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0,
                                             location=(0, 0, 0))
        obj = bpy.context.active_object
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 0.02], context="VERTS")
        bm.to_mesh(obj.data)
        bm.free()
        for v in obj.data.vertices:
            v.co = Vector((v.co.x * w, v.co.y * w * 0.5, v.co.z * h))
        obj.data.update()
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(n)
        obj.location = _local(parent, p - n * w * 0.18)
        self.k._finish(obj, self.k.flat(color), parent, line=False)
        self.k.outline(obj, 0.016)
        if tongue:
            tp, tn = surf(c, r, head_dir(yaw0, pitch0 - math.degrees(h * 0.55 / max(r if isinstance(r, (int, float)) else r[2], 0.1))))
            t = self.ball(tp - tn * w * 0.12, (w * 0.55, w * 0.25, h * 0.38), self.k.flat(tongue_col),
                          parent=parent, line=False, segs=16)
        return obj

    def happy_eye(self, c, r, yaw, pitch, size, parent=None, thick=None, color=EYE):
        """Closed '^' eye (used for blinks)."""
        th = thick or size * 0.16
        hw = math.degrees(size * 0.85 / (r if isinstance(r, (int, float)) else r[0]))
        hh = hw * 0.55
        return self.head_curve(c, r, lambda s: (yaw + (s * 2 - 1) * hw,
                                                pitch + hh * (1 - abs(s * 2 - 1) ** 1.3) - hh * 0.3),
                               th, color, parent, out=0.01)


# ---------------------------------------------------------------------------
# rig + animation
# ---------------------------------------------------------------------------

def sx(obj, x=None, y=None, z=None):
    obj.rotation_mode = "XYZ"
    e = obj.rotation_euler
    obj.rotation_euler = (x if x is not None else 0.0, y if y is not None else 0.0,
                          z if z is not None else 0.0)


def reset_rig(p):
    for key in ("mover", "torso", "head", "tail", "extra"):
        for o in _as_list(p.get(key)):
            o.rotation_mode = "XYZ"
            o.rotation_euler = (0, 0, 0)
            o.scale = (1, 1, 1)
            if "rest" in o:
                o.location = Vector(o["rest"])
    for key in ("legs", "arms", "ears", "tails"):
        for o in _as_list(p.get(key)):
            o.rotation_mode = "XYZ"
            o.rotation_euler = (0, 0, 0)
            o.scale = (1, 1, 1)
            if "rest" in o:
                o.location = Vector(o["rest"])
    for e in _as_list(p.get("eyes")):
        e.scale = (1, 1, 1)
    blink(p, False)


def _as_list(v):
    if v is None:
        return []
    if isinstance(v, (list, tuple)):
        out = []
        for x in v:
            out.extend(_as_list(x))
        return out
    return [v]


def remember(*objs):
    """Store rest locations so reset_rig can restore them."""
    for o in _as_list(list(objs)):
        o["rest"] = tuple(o.location)


def _hide(o, h):
    o.hide_render = h
    for ch in o.children_recursive:
        ch.hide_render = h


def blink(p, closed=True):
    for e in _as_list(p.get("eyes")):
        _hide(e, closed)
    for e in _as_list(p.get("closed")):
        _hide(e, not closed)


def run_pose(p, t, c=None):
    """Generic chibi run cycle (back view). p keys: mover, torso, head, legs[L,R],
    arms[L,R], ears[L,R], tails[chain]. c: amplitude overrides."""
    c = dict(dict(phase=math.pi / 6, kick=1.5, fwd=0.15, lift=0.18, arm=0.9, bob=0.08,
                  squash=0.05, roll=0.08, lean=0.12, ear=0.25, ear_axis="x", tail=0.35,
                  head_turn=62.0, head_tilt=-20.0, head_roll=6.0, sway=0.035, tail_base=0.0,
                  arm_out=0.35, tail_lag=0.4), **(c or {}))
    ph = t * TAU + c["phase"]
    s = math.sin(ph)
    a = abs(s)
    mover = p["mover"]
    mover.location.z = c["bob"] * a
    mover.location.x = c["sway"] * s
    sq = c["squash"] * (a - 0.5) * 2.0
    mover.scale = (1 - sq * 0.6, 1 - sq * 0.6, 1 + sq)
    tor = p.get("torso")
    if tor is not None:
        tor.rotation_euler = (c["lean"], c["roll"] * s, 0)
    legs = p.get("legs") or []
    for i, leg in enumerate(legs):
        v = s if i == 0 else -s
        ang = c["kick"] * v if v > 0 else c["fwd"] * v
        leg.rotation_euler = (ang, 0, 0)
        leg.location.z = leg["rest"][2] + c["lift"] * max(0.0, v)
    arms = p.get("arms") or []
    for i, arm in enumerate(arms):
        v = -s if i == 0 else s
        side = 1 if arm["rest"][0] > 0 else -1
        arm.rotation_euler = (c["arm"] * v, side * -(0.2 + c["arm_out"] * max(0.0, v)), 0)
    ears = p.get("ears") or []
    for i, ear in enumerate(ears):
        w = c["ear"] * math.sin(ph * 2 - 1.2)
        if c["ear_axis"] == "x":
            ear.rotation_euler = (-abs(w) - 0.05, 0, 0)
        else:
            side = 1 if ear["rest"][0] > 0 else -1
            ear.rotation_euler = (0, side * w, 0)
    tails = p.get("tails") or []
    for j, tl in enumerate(tails):
        tl.rotation_euler = (0, 0, c["tail"] * (1.0 if j == 0 else 0.55) * math.sin(ph - c["tail_lag"] * j)
                             + (c["tail_base"] if j == 0 else 0))
    head = p.get("head")
    if head is not None:
        head.rotation_euler = (math.radians(c["head_tilt"]) + 0.04 * math.sin(ph * 2),
                               math.radians(c["head_roll"]),
                               math.radians(c["head_turn"]))
    return ph


def idle_pose(p, t, c=None):
    """Generic idle (front view): breathing squash, little bounce, head tilt, blink on
    the third frame, ear twitch, tail wag."""
    c = dict(dict(bob=0.025, squash=0.03, tilt=6.0, tail=0.35, ear=0.2, blink_at=2,
                  frames=4, tail_base=0.0), **(c or {}))
    ph = t * TAU
    s = math.sin(ph)
    mover = p["mover"]
    sq = c["squash"] * math.cos(ph * 2)
    mover.scale = (1 - sq * 0.5, 1 - sq * 0.5, 1 + sq)
    mover.location.z = c["bob"] * max(0.0, math.sin(ph * 2))
    head = p.get("head")
    if head is not None:
        head.rotation_euler = (0, math.radians(c["tilt"]) * s, 0)
    for j, tl in enumerate(p.get("tails") or []):
        tl.rotation_euler = (0, 0, c["tail"] * math.sin(ph - 0.6 * j) + (c["tail_base"] if j == 0 else 0))
    frame = int(round(t * c["frames"])) % c["frames"]
    for i, ear in enumerate(p.get("ears") or []):
        if frame == 1 and i == 0:
            ear.rotation_euler = (-c["ear"], 0, 0)
    blink(p, frame == c["blink_at"])
    return ph, frame


# ---------------------------------------------------------------------------
# generic chibi body (mover > torso > body/arms/head pivot; legs under mover)
# ---------------------------------------------------------------------------

def chibi_body(w, fur, belly=None, limb=None, pad="#ff9fb0", beans=True, arm_col=None,
               body_c=(0, 0.04, 0.7), body_r=(0.45, 0.42, 0.42), belly_c=None, belly_r=None,
               hip_x=0.25, foot_r=(0.19, 0.23, 0.12), leg_r=0.145, arm_r=0.1,
               shoulder=(0.36, -0.1, 0.86), hand=(0.48, -0.2, 0.64), paw_r=0.12,
               neck=(0, -0.02, 1.0), foot_col=None, paw_col=None):
    """Build the shared plush body. Returns the parts dict (mover, torso, head pivot,
    legs, arms, body object)."""
    limb = limb or fur
    arm_col = arm_col or limb
    p = {}
    mover = w.pivot("mover", (0, 0, 0))
    torso = w.pivot("torso", (0, 0, 0.4), mover)
    p["body"] = w.ball(body_c, body_r, fur, parent=torso)
    if belly:
        bc = belly_c or (body_c[0], body_c[1] - body_r[1] * 0.48, body_c[2] - 0.03)
        br = belly_r or (body_r[0] * 0.7, body_r[1] * 0.62, body_r[2] * 0.76)
        p["belly"] = w.patch(bc, br, belly, parent=torso)
    legs = []
    for sx in (1, -1):
        lp = w.pivot("leg", (sx * hip_x, 0.02, 0.38), mover)
        w.capsule((sx * hip_x, 0.02, 0.36), (sx * (hip_x + 0.01), 0.0, 0.16), leg_r, limb, parent=lp)
        fx = sx * (hip_x + 0.01)
        w.ball((fx, -0.07, foot_r[2] - 0.01), foot_r, foot_col or limb, parent=lp)
        # sole pad + toe beans (visible when the foot kicks back toward the camera)
        w.patch((fx, 0.0, 0.03), (foot_r[0] * 0.62, foot_r[1] * 0.55, 0.05), pad, parent=lp,
                thick=0.012)
        if beans:
            for bx, by in ((-0.085, -0.13), (0.0, -0.17), (0.085, -0.13)):
                w.ball((fx + bx * foot_r[0] / 0.19, by * foot_r[1] / 0.23, 0.03),
                       (0.038, 0.038, 0.03), w.k.flat(pad), parent=lp, line=False, segs=12)
        legs.append(lp)
    arms = []
    for sx in (1, -1):
        ap = w.pivot("arm", (sx * shoulder[0], shoulder[1], shoulder[2]), torso)
        a = (sx * shoulder[0], shoulder[1], shoulder[2] - 0.02)
        b = (sx * hand[0], hand[1], hand[2])
        w.capsule(a, b, arm_r, arm_col, parent=ap)
        if paw_r:
            w.ball((sx * hand[0], hand[1], hand[2] - 0.02), paw_r, paw_col or arm_col, parent=ap)
        arms.append(ap)
    head = w.pivot("head", neck, torso)
    p.update(mover=mover, torso=torso, head=head, legs=legs, arms=arms)
    return p


def face(w, p, hc, hr, eye_yaw=28, eye_pitch=9, eye_size=0.17, blush=(52, -6, 0.095),
         parent=None, look=(0, 0), inset=0.3, pupil=0.62, closed_col=EYE):
    head = parent or p["head"]
    p["eyes"] = [w.eye(hc, hr, sx * eye_yaw, eye_pitch, eye_size, parent=head, look=look,
                       inset=inset, pupil=pupil) for sx in (1, -1)]
    p["closed"] = [w.happy_eye(hc, hr, sx * eye_yaw, eye_pitch, eye_size, parent=head,
                               color=closed_col) for sx in (1, -1)]
    if blush:
        p["cheeks"] = [w.blush(hc, hr, sx * blush[0], blush[1], blush[2], parent=head)
                       for sx in (1, -1)]


def finish(p):
    remember(p["mover"], p["torso"], p["head"], p.get("legs"), p.get("arms"), p.get("ears"),
             p.get("tails"), p.get("extra"))
    return p
