import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = os.path.join(ROOT, "public", "future-home", "shomer")
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metallic=0.0, roughness=0.45):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


IVORY = material("Warm ivory polymer", (0.74, 0.73, 0.67), 0.0, 0.36)
TEAL = material("Tactile teal slider", (0.035, 0.28, 0.29), 0.05, 0.28)
BRASS = material("Encapsulated magnet", (0.67, 0.39, 0.11), 0.82, 0.2)
CHARCOAL = material("Sensor insert", (0.035, 0.045, 0.052), 0.05, 0.31)
STEEL = material("Refrigerator steel", (0.57, 0.62, 0.64), 0.72, 0.24)
GASKET = material("Door gasket", (0.035, 0.042, 0.045), 0.0, 0.5)
GLASS = material("Shelf glass", (0.28, 0.53, 0.58), 0.05, 0.14)
WOOD = material("Kitchen oak", (0.33, 0.16, 0.065), 0.0, 0.42)
GREEN = material("Herb jar", (0.20, 0.38, 0.16), 0.0, 0.42)


def box(name, size, location, mat, bevel=0.002, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new("Soft manufactured edge", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def cylinder(name, radius, depth, location, mat, rotation=(0, 0, 0), parent=None, vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Soft rim", "BEVEL")
    bevel.width = min(radius, depth) * 0.12
    bevel.segments = 3
    if parent:
        obj.parent = parent
    return obj


def torus(name, major, minor, location, mat, rotation=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=48, minor_segments=10, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_switch(export_root):
    fixed = bpy.data.objects.new("Housing", None)
    bpy.context.collection.objects.link(fixed)
    fixed.parent = export_root

    # Low profile housing, open at the right so the slider can cross the appliance sensor.
    box("HousingBase", (0.096, 0.010, 0.058), (0, 0.005, 0), IVORY, 0.004, fixed)
    box("HousingLeftRail", (0.010, 0.020, 0.058), (-0.043, 0.015, 0), IVORY, 0.003, fixed)
    box("HousingBackRail", (0.083, 0.020, 0.009), (-0.001, 0.015, -0.0245), IVORY, 0.003, fixed)
    box("HousingFrontRail", (0.083, 0.020, 0.009), (-0.001, 0.015, 0.0245), IVORY, 0.003, fixed)
    box("HousingBridge", (0.032, 0.006, 0.040), (-0.025, 0.026, 0), IVORY, 0.003, fixed)

    # Calibration ridges described and drawn in Figs. 3 and 4.
    for i in range(12):
        x = -0.029 + i * 0.0046
        box(f"TrackRidge{i+1:02d}", (0.0012, 0.0022, 0.026), (x, 0.012, 0), CHARCOAL, 0.0004, fixed)

    # A small appliance jamb and reed-sensor marker are included in the model to explain placement.
    box("ApplianceJamb", (0.022, 0.014, 0.076), (0.059, 0.007, 0), STEEL, 0.003, fixed)
    box("EmbeddedSensor", (0.008, 0.004, 0.029), (0.058, 0.016, 0), CHARCOAL, 0.002, fixed)

    slider = bpy.data.objects.new("Slider", None)
    bpy.context.collection.objects.link(slider)
    slider.parent = export_root
    slider.location.x = 0.014
    box("SliderTongue", (0.076, 0.0075, 0.031), (0, 0.025, 0), TEAL, 0.003, slider)
    box("SliderGrip", (0.009, 0.018, 0.043), (0.034, 0.032, 0), TEAL, 0.003, slider)
    for i in range(17):
        x = -0.031 + i * 0.0037
        box(f"GripRib{i+1:02d}", (0.0011, 0.0024, 0.034), (x, 0.0301, 0), IVORY, 0.00035, slider)
    cylinder("Magnet", 0.0082, 0.004, (0.019, 0.032, 0), BRASS, rotation=(math.pi / 2, 0, 0), parent=slider)
    torus("MagnetBezel", 0.0096, 0.0011, (0.019, 0.0342, 0), IVORY, rotation=(math.pi / 2, 0, 0), parent=slider)
    return fixed, slider


def camera_at(location, target, lens=55):
    bpy.ops.object.camera_add(location=location)
    cam = bpy.context.object
    cam.data.lens = lens
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def setup_render():
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.quality = 90
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new("Studio world")
    scene.world.color = (0.018, 0.023, 0.027)
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.image_settings.color_depth = '8'

    bpy.ops.object.light_add(type='AREA', location=(0.25, 0.42, 0.34))
    key = bpy.context.object
    key.name = "Key"
    key.data.energy = 52
    key.data.shape = 'DISK'
    key.data.size = 0.35
    key.rotation_euler = (math.radians(24), 0, math.radians(145))
    bpy.ops.object.light_add(type='AREA', location=(-0.30, 0.20, 0.15))
    fill = bpy.context.object
    fill.name = "Fill"
    fill.data.energy = 24
    fill.data.size = 0.26
    fill.rotation_euler = (math.radians(72), 0, math.radians(-55))
    bpy.ops.object.light_add(type='AREA', location=(0.08, 0.03, -0.35))
    rim = bpy.context.object
    rim.name = "Rim"
    rim.data.energy = 34
    rim.data.size = 0.22
    rim.rotation_euler = (math.radians(-72), 0, math.radians(12))


def render(path, cam_location, target, lens=58):
    old = bpy.context.scene.camera
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    camera_at(cam_location, target, lens)
    bpy.context.scene.render.filepath = os.path.join(OUT, path)
    bpy.ops.render.render(write_still=True)


export_root = bpy.data.objects.new("SHOMER", None)
bpy.context.collection.objects.link(export_root)
fixed, slider = add_switch(export_root)

# Export the explanatory product assembly before adding photographic set dressing.
bpy.ops.object.select_all(action='DESELECT')
export_root.select_set(True)
for child in export_root.children_recursive:
    child.select_set(True)
bpy.context.view_layer.objects.active = export_root
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "model.glb"),
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_materials='EXPORT',
)

setup_render()

# Context: the upper jamb of an open refrigerator with a shelf and quiet kitchen cues.
set_root = bpy.data.objects.new("RenderSet", None)
bpy.context.collection.objects.link(set_root)
box("FridgeInterior", (0.47, 0.020, 0.48), (0.00, -0.030, -0.02), IVORY, 0.012, set_root)
box("FridgeTop", (0.47, 0.070, 0.06), (0.00, 0.005, 0.20), IVORY, 0.010, set_root)
box("FridgeDoorEdge", (0.050, 0.11, 0.47), (0.225, 0.025, -0.02), STEEL, 0.008, set_root)
box("BlackGasket", (0.018, 0.015, 0.43), (0.196, 0.086, -0.02), GASKET, 0.006, set_root)
box("GlassShelf", (0.37, 0.012, 0.19), (-0.015, 0.030, -0.14), GLASS, 0.004, set_root)
for i, x in enumerate((-0.12, -0.03, 0.07)):
    cylinder(f"Jar{i}", 0.030, 0.09 + i * 0.015, (x, 0.082, -0.12), GREEN if i == 0 else WOOD, rotation=(math.pi / 2, 0, 0), parent=set_root)

export_root.location = (-0.01, 0.065, 0.115)
export_root.scale = (1.12, 1.12, 1.12)
slider.location.x = 0.018
render("hero.webp", (0.34, 0.40, 0.38), (0.0, 0.045, 0.03), 55)

# Working close-up: slider extended so the magnet sits over the marked sensor.
for obj in set_root.children:
    obj.hide_render = True
export_root.location = (0, 0, 0)
export_root.scale = (1, 1, 1)
slider.location.x = 0.030
box("DetailGround", (0.32, 0.010, 0.23), (0.015, -0.008, 0), WOOD, 0.012, set_root).hide_render = False
render("working.webp", (0.20, 0.25, 0.18), (0.01, 0.018, 0), 72)

# Open/exploded interpretation: slider lifted clear to reveal the tactile track and encapsulated magnet.
slider.location.x = 0.015
slider.location.y = 0.064
slider.rotation_euler.z = math.radians(-7)
render("open.webp", (0.20, 0.27, 0.20), (0.00, 0.026, 0), 68)

print(os.path.join(OUT, "model.glb"))
