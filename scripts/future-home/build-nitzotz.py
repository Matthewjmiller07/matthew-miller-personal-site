import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = os.path.join(ROOT, "public", "future-home", "nitzotz")
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, metallic=0.0, roughness=0.4, emission=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = roughness
    if emission:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = 2.2
    return m


IVORY = mat("Ivory ceramic", (0.72, 0.69, 0.61), 0.0, 0.28)
TEAL = mat("Deep teal shell", (0.025, 0.20, 0.21), 0.15, 0.25)
INK = mat("Disabled touch glass", (0.012, 0.025, 0.032), 0.12, 0.14)
BRASS = mat("Warm brass", (0.62, 0.35, 0.09), 0.82, 0.2)
AMBER = mat("Sabbath status", (0.72, 0.22, 0.025), 0.1, 0.25, (1.0, 0.18, 0.01))
GREEN = mat("Automatic status", (0.04, 0.48, 0.27), 0.05, 0.25, (0.02, 0.7, 0.18))
COPPER = mat("Copper conductor", (0.55, 0.20, 0.055), 0.9, 0.18)
WALL = mat("Plaster wall", (0.62, 0.55, 0.45), 0.0, 0.72)
WOOD = mat("Walnut console", (0.23, 0.10, 0.035), 0.0, 0.35)


def box(name, size, loc, material, bevel=0.003, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new("Manufactured edge", "BEVEL")
        b.width = bevel
        b.segments = 3
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def cyl(name, radius, depth, loc, material, rotation=(math.pi / 2, 0, 0), parent=None, vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rotation)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(material)
    b = o.modifiers.new("Soft rim", "BEVEL")
    b.width = min(radius, depth) * 0.12
    b.segments = 3
    if parent:
        o.parent = parent
    return o


def add_socket(parent, x):
    box("SocketRecess", (0.056, 0.010, 0.062), (x, 0.033, 0.010), INK, 0.010, parent)
    # Israeli Type H geometry: earth above, two angled live/neutral apertures below.
    cyl("EarthPort", 0.0052, 0.006, (x, 0.040, 0.025), INK, parent=parent)
    for dx in (-0.015, 0.015):
        p = cyl("PowerPort", 0.0052, 0.006, (x + dx, 0.040, -0.008), INK, parent=parent)
        p.rotation_euler.y = math.radians(-12 if dx < 0 else 12)
    cyl("StatusRing", 0.009, 0.003, (x, 0.044, -0.034), GREEN, parent=parent)


root = bpy.data.objects.new("NITZOTZ", None)
bpy.context.collection.objects.link(root)
box("BackBox", (0.205, 0.035, 0.128), (0, 0, 0), TEAL, 0.014, root)
box("FacePlate", (0.193, 0.018, 0.116), (0, 0.026, 0), IVORY, 0.012, root)
add_socket(root, -0.050)
add_socket(root, 0.050)

# The central strip makes the patent's disabled touch interface legible in product form.
box("TouchGlass", (0.023, 0.008, 0.088), (0, 0.041, 0), INK, 0.005, root)
for z in (-0.026, 0.0, 0.026):
    cyl("TouchIndicator", 0.0032, 0.003, (0, 0.047, z), AMBER if z == 0 else GREEN, parent=root)

shield = bpy.data.objects.new("InterfaceShield", None)
bpy.context.collection.objects.link(shield)
shield.parent = root
shield.location.z = 0.0
box("ShieldBody", (0.031, 0.006, 0.048), (0, 0.050, 0.0), TEAL, 0.006, shield)
box("ShieldGrip", (0.014, 0.004, 0.010), (0, 0.054, -0.015), BRASS, 0.003, shield)

# Open-side interpretation for the detail render: relay, controller and separated sensor paths.
inside = bpy.data.objects.new("InternalAssembly", None)
bpy.context.collection.objects.link(inside)
inside.parent = root
inside.hide_viewport = True
inside.hide_render = True
box("ControlBoard", (0.105, 0.009, 0.068), (0, -0.025, 0), INK, 0.004, inside)
for x in (-0.034, 0.0, 0.034):
    box("Relay", (0.022, 0.018, 0.026), (x, -0.016, 0.010), TEAL, 0.003, inside)
for x in (-0.050, 0.050):
    cyl("Conductor", 0.006, 0.032, (x, -0.015, -0.027), COPPER, rotation=(0, 0, 0), parent=inside)


def camera(loc, target, lens=58):
    bpy.ops.object.camera_add(location=loc)
    c = bpy.context.object
    c.data.lens = lens
    c.rotation_euler = (Vector(target) - c.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = c


scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.render.resolution_x = 1400
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.quality = 90
scene.world = bpy.data.worlds.new("Warm studio")
scene.world.color = (0.022, 0.018, 0.015)
scene.view_settings.look = 'AgX - Medium High Contrast'

for loc, energy, size in [((0.4, 0.45, 0.38), 80, 0.45), ((-0.35, 0.25, 0.12), 42, 0.3), ((0.0, -0.2, 0.32), 54, 0.25)]:
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object
    l.data.energy = energy
    l.data.size = size
    l.rotation_euler = (Vector((0, 0, 0)) - l.location).to_track_quat('-Z', 'Y').to_euler()

# Export only the interactive product, with internals included but normally tucked behind the face.
inside.hide_viewport = False
inside.hide_render = False
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True)
for o in root.children_recursive:
    o.select_set(True)
bpy.context.view_layer.objects.active = root
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "model.glb"), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT')
inside.hide_render = True


def render(name, loc, target, lens=58):
    if scene.camera:
        bpy.data.objects.remove(scene.camera, do_unlink=True)
    camera(loc, target, lens)
    scene.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)


# Contextual wall installation above a small console.
box("Wall", (0.62, 0.025, 0.54), (0, -0.055, 0.02), WALL, 0.006)
box("Console", (0.48, 0.22, 0.035), (0, 0.005, -0.21), WOOD, 0.006)
root.location = (0.04, 0.0, 0.035)
render("hero.webp", (0.34, 0.42, 0.27), (0.025, 0.0, 0.0), 61)

# Working view: Sabbath interface shield closes over the central touch strip.
shield.location.z = 0.020
render("working.webp", (0.27, 0.34, 0.19), (0.02, 0.02, 0.025), 72)

# Open/detail view: the shell, electronics and face separate into three readable layers.
for o in bpy.context.scene.objects:
    if o.name in {"Wall", "Console"}:
        o.hide_render = True
inside.hide_render = False
root.location = (0, 0, 0)
root.children[0].location.x -= 0.085
for o in root.children:
    if o != root.children[0] and o not in {inside, shield}:
        o.location.x += 0.085
for o in inside.children:
    o.location.y += 0.065
render("open.webp", (0.30, 0.36, 0.23), (0.015, 0.0, 0), 68)

print(os.path.join(OUT, "model.glb"))
