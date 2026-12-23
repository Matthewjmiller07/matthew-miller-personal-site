"""Build the OR illuminated-mezuzah study and its three product renders."""
import math
import os
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = os.path.join(ROOT, "public", "future-home", "or")
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.materials, bpy.data.curves, bpy.data.meshes, bpy.data.cameras, bpy.data.lights):
        pass


def mat(name, color, metallic=0.0, roughness=0.45, transmission=0.0, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = roughness
    if transmission:
        p.inputs["Transmission Weight"].default_value = transmission
        p.inputs["Alpha"].default_value = 0.30
        m.surface_render_method = "DITHERED"
    if emission:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m


def box(name, loc, scale, material, bevel=0.003, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = (scale[0] / 2, scale[1] / 2, scale[2] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("Soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 4
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def cyl(name, loc, radius, depth, material, rotation=(math.pi / 2, 0, 0), parent=None, vertices=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rotation)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    bevel = o.modifiers.new("Edge roll", "BEVEL")
    bevel.width = min(radius * 0.12, 0.0015)
    bevel.segments = 3
    return o


def uv_sphere(name, loc, scale, material, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def add_product():
    product = bpy.data.objects.new("OR_Mezuzah", None)
    bpy.context.collection.objects.link(product)

    walnut = mat("Smoked walnut", (0.15, 0.055, 0.026), roughness=0.30)
    brass = mat("Brushed brass", (0.72, 0.42, 0.12), metallic=0.86, roughness=0.24)
    glass = mat("Amber acrylic", (0.55, 0.23, 0.055), roughness=0.12, transmission=0.72)
    parchment = mat("Parchment", (0.78, 0.62, 0.38), roughness=0.88)
    pcb = mat("Circuit board", (0.035, 0.22, 0.13), roughness=0.40)
    black = mat("Battery shell", (0.018, 0.022, 0.027), metallic=0.12, roughness=0.32)
    glow = mat("Warm signal", (1.0, 0.28, 0.04), roughness=0.18, emission=(1.0, 0.18, 0.025), strength=14)

    base = box("DoorpostBase", (0, 0.12, 0), (0.052, 0.265, 0.016), walnut, 0.007, product)
    box("UpperCap", (0, 0.244, 0.018), (0.046, 0.023, 0.030), brass, 0.005, product)
    box("LowerCap", (0, 0.006, 0.018), (0.046, 0.026, 0.030), brass, 0.005, product)

    # The patent's parchment housing: a clear tube clipped to a battery carrier.
    cyl("Parchment", (0, 0.132, 0.025), 0.0095, 0.195, parchment, parent=product)
    cyl("LightGuide", (0, 0.132, 0.025), 0.015, 0.205, glass, parent=product)

    # Rear controller board and two visible contacts echo Figures 2–5.
    board = box("ControllerBoard", (0, 0.104, 0.012), (0.033, 0.088, 0.005), pcb, 0.001, product)
    for y in (0.075, 0.105, 0.135):
        box("BoardComponent", (-0.007, y, 0.016), (0.008, 0.012, 0.004), black, 0.001, product)
    for x in (-0.012, 0.012):
        cyl("Contact", (x, 0.054, 0.016), 0.0026, 0.004, brass, rotation=(0, 0, 0), parent=product, vertices=32)

    signal = bpy.data.objects.new("SignalGlow", None)
    bpy.context.collection.objects.link(signal)
    signal.parent = product
    uv_sphere("SignalLens", (0, 0.244, 0.034), (0.012, 0.006, 0.012), glow, signal)
    box("SignalButton", (0, 0.252, 0.020), (0.018, 0.006, 0.010), brass, 0.003, signal)

    # Removable housing is the named moving part used by the web inspector.
    pack = bpy.data.objects.new("BatteryPack", None)
    bpy.context.collection.objects.link(pack)
    pack.parent = product
    box("BatteryBody", (0, 0.055, -0.012), (0.044, 0.096, 0.021), black, 0.005, pack)
    for x in (-0.011, 0.011):
        cyl("Cell", (x, 0.055, -0.024), 0.008, 0.070, brass, parent=pack, vertices=32)
    for x in (-0.021, 0.021):
        box("Clip", (x, 0.091, 0.003), (0.005, 0.050, 0.010), brass, 0.001, pack)
    box("LockTongue", (0, 0.112, 0.003), (0.016, 0.019, 0.009), brass, 0.002, pack)

    # Small light source inside the guide, deliberately separated from the scroll.
    uv_sphere("LED", (0, 0.227, 0.025), (0.006, 0.004, 0.006), glow, product)
    return product


def world_and_floor():
    world = bpy.context.scene.world
    world.color = (0.025, 0.025, 0.025)
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.025, 0.035, 0.055, 1)
    bg.inputs["Strength"].default_value = 0.34

    oak = mat("Entry oak", (0.27, 0.12, 0.055), roughness=0.62)
    plaster = mat("Warm plaster", (0.55, 0.49, 0.40), roughness=0.91)
    stone = mat("Stone floor", (0.19, 0.20, 0.21), roughness=0.76)
    box("Floor", (0, 0, -0.025), (5.5, 5.5, 0.05), stone, 0)
    box("Wall", (0, 1.1, 1.4), (5.5, 0.10, 2.8), plaster, 0)
    box("DoorJamb", (0.88, 0.78, 1.1), (0.25, 0.32, 2.2), oak, 0.01)
    box("Lintel", (0, 0.78, 2.13), (2.0, 0.32, 0.16), oak, 0.01)
    box("Door", (0.0, 0.86, 1.05), (1.55, 0.09, 2.05), mat("Blue door", (0.025, 0.13, 0.17), roughness=0.40), 0.01)
    box("Console", (-1.45, 0.25, 0.45), (1.1, 0.42, 0.08), oak, 0.01)
    for x in (-1.85, -1.05):
        box("ConsoleLeg", (x, 0.25, 0.22), (0.07, 0.07, 0.45), oak, 0.006)
    # ordinary entryway details: bowl and folded mail
    brass = bpy.data.materials["Brushed brass"]
    cyl("KeyBowl", (-1.42, 0.25, 0.51), 0.12, 0.025, brass, rotation=(0, 0, 0))
    paper = mat("Paper", (0.80, 0.72, 0.57), roughness=0.90)
    box("Envelope", (-1.18, 0.22, 0.51), (0.23, 0.13, 0.006), paper, 0.002).rotation_euler.z = -0.17


def light_scene():
    bpy.ops.object.light_add(type="AREA", location=(2.8, -2.8, 3.8))
    key = bpy.context.object
    key.name = "Window light"
    key.data.energy = 900
    key.data.shape = "DISK"
    key.data.size = 2.2
    key.rotation_euler = (math.radians(28), 0, math.radians(145))
    bpy.ops.object.light_add(type="AREA", location=(-2.2, -1.5, 2.0))
    fill = bpy.context.object
    fill.data.energy = 450
    fill.data.size = 1.8
    fill.rotation_euler = (math.radians(70), 0, math.radians(-50))
    bpy.ops.object.light_add(type="POINT", location=(0.88, 0.20, 1.44))
    practical = bpy.context.object
    practical.data.color = (1.0, 0.25, 0.055)
    practical.data.energy = 45
    practical.data.shadow_soft_size = 0.22


def camera_at(location, target, lens=52):
    cam = bpy.data.objects.get("Camera")
    if not cam:
        bpy.ops.object.camera_add()
        cam = bpy.context.object
        cam.name = "Camera"
    cam.location = location
    cam.data.lens = lens
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam


def render(name, location, target, lens=52):
    camera_at(location, target, lens)
    scene = bpy.context.scene
    scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)


def setup_render():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_depth = "8"
    scene.render.fps = 24
    scene.world.color = (0.02, 0.02, 0.02)
    scene.use_nodes = True
    tree = scene.node_tree
    tree.nodes.clear()
    rl = tree.nodes.new("CompositorNodeRLayers")
    glare = tree.nodes.new("CompositorNodeGlare")
    glare.glare_type = "FOG_GLOW"
    glare.quality = "HIGH"
    glare.threshold = 0.8
    glare.size = 6
    comp = tree.nodes.new("CompositorNodeComposite")
    tree.links.new(rl.outputs["Image"], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], comp.inputs["Image"])


def export_model(product):
    # Export only the product hierarchy, in metres, with Y up and front +Z.
    bpy.ops.object.select_all(action="DESELECT")
    product.select_set(True)
    for child in product.children_recursive:
        child.select_set(True)
    bpy.context.view_layer.objects.active = product
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, "model.glb"),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
    )


def main():
    reset()
    product = add_product()
    # Blender is Z-up; this parent rotation makes the authored local Y axis
    # vertical before the glTF exporter converts the scene to glTF Y-up.
    product.rotation_euler.x = math.pi / 2
    export_model(product)
    world_and_floor()
    light_scene()
    setup_render()

    # Place the product against the entry jamb for the contextual hero.
    product.location = (0.71, 0.57, 1.26)
    render("hero", (1.62, -1.58, 1.55), (0.62, 0.57, 1.28), 66)

    if os.environ.get("OR_HERO_ONLY") == "1":
        return

    # Detail: readable materials, light guide, and button.
    render("detail", (1.16, -0.22, 1.52), (0.71, 0.57, 1.37), 72)

    # Exploded working view: reveal the removable battery housing, board and tube.
    pack = bpy.data.objects["BatteryPack"]
    guide = bpy.data.objects["LightGuide"]
    parchment = bpy.data.objects["Parchment"]
    board = bpy.data.objects["ControllerBoard"]
    pack.location.y = -0.13
    guide.location.x = -0.085
    parchment.location.x = -0.085
    board.location.x = 0.080
    render("open", (1.32, -0.34, 1.43), (0.70, 0.56, 1.29), 66)


if __name__ == "__main__":
    main()
