#!/usr/bin/env python3
"""
Iceberg Cross-Section — procedural 3D scene builder (Blender / bpy).

Builds a stylized iceberg that spans above AND below a waterline, a
semi-transparent water surface, a low-poly ship for scale, seabirds,
underwater particles, gradient world (warm sunset -> cold deep blue),
keyframed traveling camera (macro at waterline -> descent along the
underwater mass -> wide pull-back scale reveal).

Usage:
    blender --background --python build_iceberg.py
Saves: ../iceberg_scene.blend  (relative to this script's folder)
"""
import bpy
import math
import os
import random
from mathutils import Vector, noise as mnoise

random.seed(20261205)
mnoise.seed_set(20261205)

HERE = os.path.dirname(os.path.abspath(__file__))
BLEND_OUT = os.path.join(HERE, "..", "iceberg_scene.blend")

FPS = 24
FRAME_END = 288  # 12 seconds

# ----------------------------------------------------------------------------
# helpers
# ----------------------------------------------------------------------------

def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = FRAME_END
    return scene


def set_input(node, names, value):
    """Set a shader input trying several version-dependent names."""
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return True
    return False


def link_input(node, names, socket):
    for n in names:
        if n in node.inputs:
            node.id_data.links.new(socket, node.inputs[n])
            return True
    return False


def principled(mat):
    nt = mat.node_tree
    return next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')


def make_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    return mat


# ----------------------------------------------------------------------------
# iceberg — ring-stack procedural mesh with fractal angular noise
# ----------------------------------------------------------------------------

# (z, radius) profile control points: tip -> waterline bulge -> deep root
PROFILE = [
    (8.2, 0.15), (7.4, 1.15), (6.2, 2.1), (4.6, 3.1), (2.8, 4.0),
    (1.2, 4.7), (0.0, 5.25), (-2.0, 6.1), (-4.5, 6.6), (-8.0, 6.2),
    (-12.0, 5.4), (-16.0, 4.4), (-20.0, 3.1), (-23.0, 1.7), (-24.6, 0.25),
]


def profile_radius(z):
    if z >= PROFILE[0][0]:
        return PROFILE[0][1]
    for (z0, r0), (z1, r1) in zip(PROFILE, PROFILE[1:]):
        if z1 <= z <= z0:
            t = (z - z1) / (z0 - z1)
            t = t * t * (3 - 2 * t)  # smoothstep
            return r1 + (r0 - r1) * t
    return PROFILE[-1][1]


def berg_color(z, cavity):
    """Vertex color: snowy white above water -> deep cyan below."""
    if z > 1.2:
        base = (0.93, 0.96, 1.0)
    elif z > -3.0:
        t = (1.2 - z) / 4.2
        base = (0.93 - 0.35 * t, 0.96 - 0.28 * t, 1.0 - 0.10 * t)
    else:
        t = min(1.0, (-3.0 - z) / 18.0)
        base = (0.58 - 0.30 * t, 0.68 - 0.22 * t, 0.90 - 0.12 * t)
    shade = 1.0 - 0.35 * cavity
    return (base[0] * shade, base[1] * shade, base[2] * shade, 1.0)


def build_iceberg():
    rings, segs = 84, 128
    z_top, z_bot = PROFILE[0][0], PROFILE[-1][0]
    verts, faces, colors = [], [], []
    jrng = random.Random(4242)

    for i in range(rings):
        # denser rings near the waterline for a crisper shoreline
        t = i / (rings - 1)
        z = z_top + (z_bot - z_top) * (t ** 1.12)
        r_base = profile_radius(z)
        cx = 1.3 * math.sin(z * 0.055 + 0.4)   # gentle lean with depth
        cy = 0.9 * math.cos(z * 0.045)
        a_off = (math.pi / segs) if (i % 2) else 0.0  # brick offset kills the grid
        for j in range(segs):
            a = 2.0 * math.pi * j / segs + a_off
            p = Vector((math.cos(a) * 2.4, math.sin(a) * 2.4, z * 0.55))
            n1 = mnoise.fractal(p, 0.9, 2.2, 4)          # large craggy lumps
            n2 = mnoise.fractal(p * 3.4, 1.1, 2.2, 3)    # sharp detail
            r = r_base * (1.0 + 0.26 * n1 + 0.13 * n2) * jrng.uniform(0.97, 1.03)
            zj = z + jrng.uniform(-0.09, 0.09)
            verts.append((cx + r * math.cos(a), cy + r * math.sin(a), zj))
            cavity = max(0.0, -n1) + 0.5 * max(0.0, -n2)
            colors.append(berg_color(z, min(1.0, cavity)))

    for i in range(rings - 1):
        for j in range(segs):
            j2 = (j + 1) % segs
            a = i * segs + j
            b = i * segs + j2
            c = (i + 1) * segs + j2
            d = (i + 1) * segs + j
            faces.append((a, b, c, d))

    mesh = bpy.data.meshes.new("IcebergMesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = False  # faceted crystalline ice, not melted wax
    col = mesh.color_attributes.new(name="Col", type='FLOAT_COLOR', domain='POINT')
    for idx, c in enumerate(colors):
        col.data[idx].color = c

    obj = bpy.data.objects.new("Iceberg", mesh)
    bpy.context.collection.objects.link(obj)

    mat = make_material("IceMat")
    bsdf = principled(mat)
    nt = mat.node_tree
    vcol = nt.nodes.new('ShaderNodeVertexColor')
    vcol.layer_name = "Col"
    link_input(bsdf, ["Base Color"], vcol.outputs["Color"])
    set_input(bsdf, ["Roughness"], 0.38)
    set_input(bsdf, ["Specular IOR Level", "Specular"], 0.35)
    obj.data.materials.append(mat)

    # gentle bobbing so nothing is ever static
    obj.keyframe_insert("location", frame=1)
    obj.location.z = 0.16
    obj.rotation_euler.z = 0.006
    obj.keyframe_insert("location", frame=144)
    obj.keyframe_insert("rotation_euler", frame=144)
    obj.location.z = 0.0
    obj.rotation_euler.z = 0.0
    obj.keyframe_insert("location", frame=FRAME_END)
    obj.keyframe_insert("rotation_euler", frame=FRAME_END)
    return obj


def build_floes():
    """Small satellite ice chunks floating at the waterline."""
    mat = make_material("FloeMat")
    bsdf = principled(mat)
    set_input(bsdf, ["Base Color"], (0.88, 0.93, 1.0, 1.0))
    set_input(bsdf, ["Roughness"], 0.45)
    spots = [(11, 6, 1.6), (-13, 3, 2.2), (8, -12, 1.2), (-9, -10, 1.4), (16, -4, 0.9)]
    for k, (x, y, s) in enumerate(spots):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=s, location=(x, y, -0.25 * s))
        ob = bpy.context.object
        ob.name = f"Floe{k}"
        ob.scale = (1.0, 0.8, 0.45)
        for v in ob.data.vertices:
            n = mnoise.noise(v.co * 0.8 + Vector((k * 7.0, 0, 0)))
            v.co += v.co.normalized() * n * 0.22 * s
        for poly in ob.data.polygons:
            poly.use_smooth = True
        ob.data.materials.append(mat)
        ob.keyframe_insert("location", frame=1)
        ob.location.z += 0.12
        ob.keyframe_insert("location", frame=120 + k * 20)
        ob.location.z -= 0.12
        ob.keyframe_insert("location", frame=FRAME_END)


# ----------------------------------------------------------------------------
# water surface + foam ring
# ----------------------------------------------------------------------------

def build_water():
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = "WaterSurface"
    # subdivide for the wave modifier
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.subdivide(number_cuts=110)
    bpy.ops.object.mode_set(mode='OBJECT')

    mat = make_material("WaterMat")
    nt = mat.node_tree
    bsdf = principled(mat)
    set_input(bsdf, ["Base Color"], (0.03, 0.22, 0.33, 1.0))
    set_input(bsdf, ["Roughness"], 0.12)
    set_input(bsdf, ["Metallic"], 0.0)
    # mix with transparent so the underwater mass reads through the surface
    mix = nt.nodes.new('ShaderNodeMixShader')
    transp = nt.nodes.new('ShaderNodeBsdfTransparent')
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    mix.inputs[0].default_value = 0.42
    nt.links.new(transp.outputs[0], mix.inputs[1])
    nt.links.new(bsdf.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    mat.use_backface_culling = False
    try:
        mat.shadow_method = 'NONE'  # transparent surface must not cast
    except Exception:
        pass
    try:
        mat.blend_method = 'BLEND'          # Eevee <= 4.1
    except Exception:
        pass
    try:
        mat.surface_render_method = 'BLENDED'  # Eevee Next >= 4.2
    except Exception:
        pass
    ob.data.materials.append(mat)

    wave = ob.modifiers.new("Swell", 'WAVE')
    wave.height = 0.10
    wave.width = 3.2
    wave.narrowness = 1.8
    wave.speed = 0.14
    wave.use_x = wave.use_y = True
    return ob


def build_foam_ring():
    bpy.ops.mesh.primitive_torus_add(major_radius=6.1, minor_radius=0.5,
                                     major_segments=64, minor_segments=8,
                                     location=(0.4, 0.2, 0.02))
    ob = bpy.context.object
    ob.name = "FoamRing"
    ob.scale = (1.0, 1.0, 0.10)
    mat = make_material("FoamMat")
    bsdf = principled(mat)
    set_input(bsdf, ["Base Color"], (0.95, 0.98, 1.0, 1.0))
    set_input(bsdf, ["Roughness"], 0.9)
    set_input(bsdf, ["Alpha"], 0.38)
    try:
        mat.blend_method = 'BLEND'
    except Exception:
        pass
    try:
        mat.surface_render_method = 'BLENDED'
    except Exception:
        pass
    ob.data.materials.append(mat)
    ob.keyframe_insert("scale", frame=1)
    ob.scale = (1.05, 1.05, 0.10)
    ob.keyframe_insert("scale", frame=144)
    ob.scale = (1.0, 1.0, 0.10)
    ob.keyframe_insert("scale", frame=FRAME_END)
    return ob


# ----------------------------------------------------------------------------
# ship (low-poly, procedural from boxes/cylinder)
# ----------------------------------------------------------------------------

def box(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        ob.data.materials.append(mat)
    return ob


def build_ship():
    root = bpy.data.objects.new("Ship", None)
    bpy.context.collection.objects.link(root)

    hull_mat = make_material("HullMat")
    set_input(principled(hull_mat), ["Base Color"], (0.55, 0.12, 0.08, 1.0))
    set_input(principled(hull_mat), ["Roughness"], 0.6)
    white_mat = make_material("ShipWhite")
    set_input(principled(white_mat), ["Base Color"], (0.92, 0.93, 0.95, 1.0))
    set_input(principled(white_mat), ["Roughness"], 0.5)
    dark_mat = make_material("ShipDark")
    set_input(principled(dark_mat), ["Base Color"], (0.05, 0.05, 0.06, 1.0))
    set_input(principled(dark_mat), ["Roughness"], 0.7)

    hull = box("Hull", (0, 0, 0.55), (3.6, 0.85, 0.55), hull_mat)
    # taper the bow: pull +x verts inward and up
    for v in hull.data.vertices:
        if v.co.x > 1.8:
            t = (v.co.x - 1.8) / 1.8
            v.co.y *= (1.0 - 0.75 * t)
            if v.co.z < 0.55:
                v.co.z += 0.5 * t
    cabin = box("Cabin", (-0.7, 0, 1.55), (1.1, 0.62, 0.5), white_mat)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.26, depth=1.1, location=(0.9, 0, 1.6))
    funnel = bpy.context.object
    funnel.name = "Funnel"
    funnel.data.materials.append(dark_mat)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=2.6, location=(-2.4, 0, 2.0))
    mast = bpy.context.object
    mast.name = "Mast"
    mast.data.materials.append(dark_mat)

    for ob in (hull, cabin, funnel, mast):
        ob.parent = root
    root.location = (30, -20, -0.25)
    root.rotation_euler.y = 0.0
    root.rotation_euler.z = math.radians(-8)
    root.scale = (0.85, 0.85, 0.85)
    # bobbing
    root.keyframe_insert("location", frame=1)
    root.location.z = 0.14
    root.rotation_euler.x = 0.01
    root.keyframe_insert("location", frame=130)
    root.keyframe_insert("rotation_euler", frame=130)
    root.location.z = 0.0
    root.rotation_euler.x = 0.0
    root.keyframe_insert("location", frame=FRAME_END)
    root.keyframe_insert("rotation_euler", frame=FRAME_END)
    return root


# ----------------------------------------------------------------------------
# seabirds + underwater particles
# ----------------------------------------------------------------------------

def build_birds():
    mat = make_material("BirdMat")
    set_input(principled(mat), ["Base Color"], (0.9, 0.92, 0.95, 1.0))
    set_input(principled(mat), ["Roughness"], 0.8)
    birds = []
    for k in range(2):
        root = bpy.data.objects.new(f"Bird{k}", None)
        bpy.context.collection.objects.link(root)
        bpy.ops.mesh.primitive_cone_add(radius1=0.16, radius2=0.02, depth=1.1,
                                        rotation=(math.radians(90), 0, 0))
        body = bpy.context.object
        body.name = f"Bird{k}Body"
        body.data.materials.append(mat)
        body.parent = root
        wings = []
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cube_add(location=(0, side * 0.75, 0.05))
            w = bpy.context.object
            w.name = f"Bird{k}Wing{side}"
            w.scale = (0.28, 0.8, 0.03)
            bpy.ops.object.transform_apply(scale=True)
            # move geometry so the wing pivots at the body
            for v in w.data.vertices:
                v.co.y -= side * 0.0
            w.data.materials.append(mat)
            w.parent = root
            wings.append((w, side))
        # flap: keyframe wing rotation every 6 frames from a sine
        for f in range(1, FRAME_END + 1, 6):
            ang = math.sin(f * 0.32 + k * 1.7) * 0.55
            for w, side in wings:
                w.rotation_euler.x = side * ang
                w.keyframe_insert("rotation_euler", frame=f)
        # circular flight path above the water
        cx, cy, cz, rad = 2.0, -4.0, 7.5 + k * 1.3, 9.0 + k * 2.5
        for f in range(1, FRAME_END + 1, 24):
            a = 0.35 + f * 0.012 + k * 2.1
            root.location = (cx + rad * math.cos(a), cy + rad * math.sin(a), cz + 0.4 * math.sin(f * 0.05 + k))
            root.rotation_euler.z = -a - math.pi / 2 + math.pi
            root.keyframe_insert("location", frame=f)
            root.keyframe_insert("rotation_euler", frame=f)
        birds.append(root)
    return birds


def build_particles():
    """One mesh holding many tiny octahedra = drifting plankton/snow."""
    random.seed(99)
    verts, faces = [], []
    count = 180
    for i in range(count):
        x = random.uniform(-20, 20)
        y = random.uniform(-20, 20)
        z = random.uniform(-22.5, -0.8)
        s = random.uniform(0.04, 0.10)
        base = len(verts)
        verts += [(x, y, z + s), (x + s, y, z), (x, y + s, z),
                  (x - s, y, z), (x, y - s, z), (x, y, z - s)]
        faces += [(base, base + 1, base + 2), (base, base + 2, base + 3),
                  (base, base + 3, base + 4), (base, base + 4, base + 1),
                  (base + 5, base + 2, base + 1), (base + 5, base + 3, base + 2),
                  (base + 5, base + 4, base + 3), (base + 5, base + 1, base + 4)]
    mesh = bpy.data.meshes.new("ParticleMesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    ob = bpy.data.objects.new("MarineSnow", mesh)
    bpy.context.collection.objects.link(ob)
    mat = make_material("SnowMat")
    bsdf = principled(mat)
    set_input(bsdf, ["Base Color"], (0.75, 0.88, 1.0, 1.0))
    set_input(bsdf, ["Emission Color", "Emission"], (0.35, 0.5, 0.7, 1.0))
    set_input(bsdf, ["Emission Strength"], 0.35)
    set_input(bsdf, ["Roughness"], 0.9)
    try:
        mat.shadow_method = 'NONE'
    except Exception:
        pass
    ob.data.materials.append(mat)
    ob.keyframe_insert("location", frame=1)
    ob.location.y = 1.6
    ob.location.x = 0.8
    ob.keyframe_insert("location", frame=FRAME_END)
    return ob


# ----------------------------------------------------------------------------
# world gradient, lights, camera
# ----------------------------------------------------------------------------

def build_world(scene):
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    tex = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tex.outputs["Normal"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    # Z of view direction: -1 (looking down, deep) .. +1 (sky)
    stops = [
        (0.00, (0.004, 0.03, 0.10, 1.0)),   # deep water
        (0.30, (0.010, 0.13, 0.26, 1.0)),   # mid blue
        (0.47, (0.050, 0.30, 0.40, 1.0)),   # teal near surface
        (0.52, (0.980, 0.55, 0.22, 1.0)),   # sunset band
        (0.60, (0.450, 0.28, 0.30, 1.0)),   # dusk mauve
        (1.00, (0.100, 0.10, 0.22, 1.0)),   # upper sky
    ]
    ramp.color_ramp.elements[0].position = stops[0][0]
    ramp.color_ramp.elements[0].color = stops[0][1]
    ramp.color_ramp.elements[1].position = stops[-1][0]
    ramp.color_ramp.elements[1].color = stops[-1][1]
    for pos, col in stops[1:-1]:
        el = ramp.color_ramp.elements.new(pos)
        el.color = col
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0


def build_lights():
    # warm sunset sun
    bpy.ops.object.light_add(type='SUN', location=(30, -25, 18))
    sun = bpy.context.object
    sun.name = "SunsetSun"
    sun.data.energy = 3.2
    sun.data.color = (1.0, 0.52, 0.24)
    sun.data.angle = 0.12
    sun.rotation_euler = (math.radians(58), math.radians(-12), math.radians(-38))

    # cold underwater area fill
    bpy.ops.object.light_add(type='AREA', location=(16, -14, -10))
    area = bpy.context.object
    area.name = "DeepFill"
    area.data.energy = 900.0
    area.data.color = (0.25, 0.5, 0.95)
    area.data.shape = 'DISK'
    area.data.size = 30.0
    area.rotation_euler = (math.radians(120), 0, math.radians(30))

    # deep point for gradient falloff — no shadow (cube shadow maps are
    # brutally expensive under software GL)
    bpy.ops.object.light_add(type='POINT', location=(-14, 8, -17))
    pt = bpy.context.object
    pt.name = "DeepPoint"
    pt.data.energy = 500.0
    pt.data.color = (0.1, 0.3, 0.8)
    pt.data.shadow_soft_size = 4.0
    pt.data.use_shadow = False


def build_camera(scene):
    target = bpy.data.objects.new("CamTarget", None)
    bpy.context.collection.objects.link(target)
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.name = "HeroCam"
    scene.camera = cam
    con = cam.constraints.new('TRACK_TO')
    con.target = target
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'

    # (frame, cam pos, target pos, focal length) — descent keeps >= 19u
    # horizontal distance from the berg axis so the mass reads as a wall
    # beside the camera, never a frame-filling blur.
    keys = [
        (1,   (12.0, -16.5, 3.6),  (0.0, 0.0, 4.6),   52.0),
        (55,  (11.0, -15.0, 1.2),  (0.0, 0.0, 2.4),   50.0),
        (105, (14.5, -18.5, -3.0), (2.5, 0.0, -2.5),  47.0),
        (165, (17.0, -21.0, -11.5), (3.0, 0.0, -9.5), 43.0),
        (225, (26.0, -36.0, -10.0), (0.4, 0.0, -8.0), 38.0),
        (288, (54.0, -74.0, -3.0), (0.4, 0.0, -6.5),  33.0),
    ]
    for f, cpos, tpos, focal in keys:
        cam.location = cpos
        cam.keyframe_insert("location", frame=f)
        target.location = tpos
        target.keyframe_insert("location", frame=f)
        cam.data.lens = focal
        cam.data.keyframe_insert("lens", frame=f)
    cam.data.clip_end = 1200.0
    return cam


# ----------------------------------------------------------------------------
# main
# ----------------------------------------------------------------------------

def main():
    scene = clean_scene()
    scene.render.resolution_x = 540
    scene.render.resolution_y = 960
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'

    # Eevee quality-of-life settings (defensive across versions)
    try:
        scene.eevee.taa_render_samples = 8
        scene.eevee.use_soft_shadows = True
        scene.eevee.shadow_cube_size = '512'
        scene.eevee.shadow_cascade_size = '512'
    except Exception as e:
        print("eevee settings note:", e)
    try:
        scene.cycles.samples = 96
        scene.cycles.use_denoising = False  # apt build lacks OIDN
    except Exception as e:
        print("cycles settings note:", e)

    build_world(scene)
    build_iceberg()
    build_floes()
    build_water()
    # NOTE: foam ring removed — at macro distance its near arc crossed the
    # frame like a plank; the waterline reads cleanly without it.
    build_ship()
    build_birds()
    build_particles()
    build_lights()
    build_camera(scene)

    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(BLEND_OUT))
    print("SAVED:", os.path.abspath(BLEND_OUT))
    print("BLENDER VERSION:", bpy.app.version_string)


if __name__ == "__main__":
    main()
