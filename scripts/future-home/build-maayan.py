"""Build the MA’AYAN countertop water dispenser. Run with Blender --background."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

output = Path(sys.argv[sys.argv.index("--") + 1])
output.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def surface(name, color, roughness, metallic=0):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return material


sage = surface("Sage powder coat", (.23, .31, .26), .33, .18)
charcoal = surface("Charcoal silicone", (.025, .032, .031), .53)
steel = surface("Satin stainless", (.53, .59, .62), .29, .8)
brass = surface("Brushed bronze", (.52, .30, .123), .31, .74)
copper = surface("Copper plumbing", (.51, .205, .091), .29, .75)
white = surface("Ivory markings", (.89, .86, .73), .34)
water = surface("Reservoir water in section", (.042, .37, .51), .24, .19)
empty = surface("Reservoir section interior", (.045, .08, .087), .42)
ceramic = surface("Glazed cream porcelain", (.77, .66, .49), .27)
tea = surface("Tea", (.28, .10, .022), .16)
oak = surface("Oak countertop", (.49, .31, .166), .52)
tile = surface("Ivory glazed tile", (.70, .68, .61), .44)
grout = surface("Warm grout", (.46, .43, .38), .82)
linen = surface("Oat linen", (.64, .54, .42), .84)


def box(name, location, dimensions, material, radius=.003, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    if radius:
        bevel = obj.modifiers.new("Edge radius", "BEVEL")
        bevel.width = radius
        bevel.segments = 3
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    obj.parent = parent
    return obj


def group(name, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj


def tube(name, points, radius, material, parent=None, sides=20):
    coordinates = list(map(Vector, points))
    vertices = []
    for index, point in enumerate(coordinates):
        tangent = (coordinates[min(index + 1, len(coordinates) - 1)] -
                   coordinates[max(index - 1, 0)]).normalized()
        reference = Vector((0, 1, 0)) if abs(tangent.y) < .9 else Vector((1, 0, 0))
        cross = tangent.cross(reference).normalized()
        other = tangent.cross(cross)
        for side in range(sides):
            angle = side * math.tau / sides
            vertices.append(point + radius * (math.cos(angle) * cross + math.sin(angle) * other))
    faces = [(n, n + sides, n + sides + 1, n + 1)
             for n in range(len(vertices) - sides) if n % sides != sides - 1]
    for n in range(sides - 1, len(vertices) - sides, sides):
        faces.append((n, n + sides, n + 1, n - sides + 1))
    faces.extend((tuple(range(sides)), tuple(reversed(range(len(vertices) - sides, len(vertices))))))
    obj = mesh(name, vertices, faces, material)
    obj.parent = parent
    return obj


def mesh(name, vertices, faces, material):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    for polygon in data.polygons:
        polygon.use_smooth = len(polygon.vertices) == 4
    return obj


def vessel(name, profile, location, material):
    count = 48
    vertices = [(r * math.cos(j * math.tau / count), r * math.sin(j * math.tau / count), z)
                for r, z in profile for j in range(count)]
    faces = [(i + j, i + (j + 1) % count, i + count + (j + 1) % count, i + count + j)
             for i in range(0, len(vertices) - count, count) for j in range(count)]
    obj = mesh(name, vertices, faces, material)
    obj.location = location
    return obj


def label(name, message, position, size, material, parent=None):
    letter = bpy.data.curves.new(name, "FONT")
    letter.body = message
    letter.size = size
    letter.space_character = 1.15
    letter.align_x = "CENTER"
    letter.align_y = "CENTER"
    obj = bpy.data.objects.new(name, letter)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler.x = math.pi / 2
    obj.data.materials.append(material)
    obj.parent = parent
    return obj


# Countertop cabinet. The left cavity and right reservoir share a top cap and drip tray.
box("Rubber plinth", (0, 0, .008), (.297, .236, .016), charcoal, .006)
box("Drip tray surround", (0, 0, .027), (.310, .250, .031), sage, .008)
box("Drip tray basin", (-.068, -.059, .044), (.150, .111, .006), charcoal, .007)
for n in range(10):
    box("Drip grille", (-.132 + n * .0142, -.059, .048), (.004, .094, .003), steel, .001)
box("Back shell", (0, .080, .178), (.305, .079, .272), sage, .012)
box("Recess liner", (-.066, .038, .169), (.146, .008, .235), charcoal, .005)
box("Left side shell", (-.143, -.027, .1675), (.022, .138, .253), sage, .010)
box("Right side shell", (.143, -.027, .1675), (.025, .139, .253), sage, .010)
box("Canopy seam", (0, -.003, .293), (.306, .222, .008), charcoal, .004)
box("Rounded canopy", (0, -.003, .321), (.311, .238, .052), sage, .015)
tube("Spout", [(-.070, .035, .217), (-.070, -.055, .217), (-.070, -.066, .214),
               (-.070, -.073, .204), (-.070, -.073, .185)], .009, steel)
box("Nozzle collar", (-.070, -.073, .185), (.022, .022, .009), brass, .006)
box("Dispense paddle", (-.068, .027, .150), (.049, .014, .087), steel, .005)
box("Paddle insert", (-.068, .017, .152), (.037, .006, .067), charcoal, .003)
label("MAAYAN wordmark", "M A ' A Y A N", (-.054, -.1223, .320), .015, white)
box("Status inset", (.086, -.121, .322), (.083, .006, .022), charcoal, .007)
label("Status mark", "RESERVE", (.086, -.1243, .322), .008, white)

# Sectioned reservoir: the side outlet is at B, above the retained water and lower heater.
# The section and dashboard graphics are explanatory design choices.
box("Lower service bay", (.079, -.041, .104), (.113, .076, .104), charcoal, .008)
box("Section body", (.079, -.041, .222), (.113, .076, .115), steel, .008)
box("Section liner", (.079, -.080, .222), (.095, .005, .098), empty, .004)
reserve = group("DrawVolume", (.079, -.084, .219))
box("Dispensable water above level B", (0, 0, .0225), (.083, .004, .045), water, .001, reserve)
box("Retained water below level B", (.079, -.084, .198), (.083, .005, .042), water, .001)
box("Level B datum", (.080, -.087, .219), (.086, .002, .0015), white, .0003)
tube("Side outlet at level B", [(.044, -.093, .219), (.023, -.093, .219), (.020, -.085, .219),
                              (.020, .043, .219), (.012, .043, .218), (-.070, .035, .217)], .004, copper)
tube("Refill line", [(.080, -.061, .270), (.080, -.061, .288), (.117, -.061, .288)], .004, copper)
gate = group("RefillGate", (.080, -.088, .272))
box("Inlet isolation valve", (.080, -.084, .272), (.020, .019, .015), brass, .003)
box("Valve position mark", (0, -.006, 0), (.002, .002, .013), white, .0002, gate)
for index, z in enumerate((.185, .197)):
    tube("Constant input heater" if index == 0 else "Weekday heater",
         [(.059, -.088, z), (.066, -.089, z), (.101, -.089, z), (.107, -.088, z)], .0023,
         brass if index == 0 else steel)
cover = group("ReservoirCover")
box("Removable fascia", (.078, -.112, .168), (.130, .019, .243), sage, .010, cover)
box("Service pull", (.079, -.123, .174), (.035, .006, .013), charcoal, .004, cover)
for index in range(5):
    box("Air slot", (.080, -.122, .073 + index * .006), (.073, .002, .0018), charcoal, .0006, cover)
label("Level B label", "B", (.129, -.088, .219), .009, white)
label("Inlet label", "IN", (.110, -.089, .272), .007, white)
for x in (.028, .130):
    for z in (.062, .274):
        box("Fascia locator", (x, -.086, z), (.004, .008, .004), brass, .001)

# Export the appliance without scene props, in metres with the spout facing glTF +Z.
bpy.ops.export_scene.gltf(filepath=str(output / "model.glb"), export_format="GLB",
                          export_yup=True, export_animations=False)

vessel("Porcelain tea cup", [(0, .001), (.027, .001), (.031, .006), (.033, .022), (.038, .064),
         (.037, .071), (.034, .071), (.031, .025), (.027, .010), (0, .010)], (-.069, -.075, .049), ceramic)
handle = [(-.036 + .019 * math.sin(i * math.pi / 18), -.075, .080 + .025 * math.cos(i * math.pi / 18))
          for i in range(19)]
tube("Cup handle", handle, .0047, ceramic)
vessel("Tea surface", [(0, .056), (.033, .056)], (-.069, -.075, .049), tea)
box("Countertop", (0, 0, -.031), (2.85, 1.00, .061), oak, .008)
box("Wall behind tile", (0, .33, .42), (2.8, .070, .85), grout)
for row in range(6):
    for column in range(-5, 6):
        box("Glazed backsplash", (column * .204 + row % 2 * .103, .288, row * .101 + .051),
            (.201, .015, .098), tile, .0015)

# Stretch a procedural grain along the countertop. This material is outside the GLB.
nodes = oak.node_tree.nodes
links = oak.node_tree.links
coords = nodes.new("ShaderNodeTexCoord")
stretch = nodes.new("ShaderNodeVectorMath")
stretch.operation = "MULTIPLY"
stretch.inputs[1].default_value = (6, 580, 80)
noise = nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 1
noise.inputs["Detail"].default_value = 3
ramp = nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (.225, .119, .052, 1)
ramp.color_ramp.elements[1].color = (.48, .306, .15, 1)
links.new(coords.outputs["Generated"], stretch.inputs[0])
links.new(stretch.outputs[0], noise.inputs["Vector"])
links.new(noise.outputs["Fac"], ramp.inputs[0])
links.new(ramp.outputs[0], nodes.get("Principled BSDF").inputs["Base Color"])
cloth = box("Folded tea towel", (-.244, -.039, .004), (.128, .142, .009), linen, .004)
cloth.rotation_euler.z = -.14
for index in range(3):
    seam = box("Tea towel stitching", (-.298 + index * .004, -.030, .009),
               (.0009, .125, .0008), white, .0002)
    seam.rotation_euler.z = -.14

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 62
scene.cycles.use_denoising = False
scene.render.threads_mode = "FIXED"
scene.render.threads = 8
scene.world.color = (.23, .23, .23)
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = -.8
scene.render.image_settings.file_format = "PNG"
camera_data = bpy.data.cameras.new("Product camera")
camera = bpy.data.objects.new("Product camera", camera_data)
bpy.context.collection.objects.link(camera)
scene.camera = camera


def aim(obj, at):
    obj.rotation_euler = (Vector(at) - obj.location).to_track_quat("-Z", "Y").to_euler()


def light(name, location, color, energy, width, height):
    data = bpy.data.lights.new(name, "AREA")
    data.color = color
    data.energy = energy
    data.shape = "RECTANGLE"
    data.size = width
    data.size_y = height
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim(obj, (0, 0, .12))


light("Window left", (-.58, -.37, .71), (1, .84, .67), 78, .50, .36)
light("Soft front bounce", (.42, -.55, .49), (.72, .84, 1), 44, .45, .36)
light("Canopy reflection", (.12, .15, .68), (1, .94, .83), 32, .36, .40)


def render(name, location, at, lens, width=1200, height=800):
    if len(sys.argv) > sys.argv.index("--") + 2 and name not in sys.argv[sys.argv.index("--") + 2:]:
        return
    camera.location = location
    aim(camera, at)
    camera.data.lens = lens
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = str(output / (name + ".png"))
    bpy.ops.render.render(write_still=True)


render("hero", (.53, -.95, .56), (-.022, -.010, .172), 55)
render("detail", (-.26, -.72, .37), (-.065, -.065, .164), 83, 1100, 820)
for obj in cover.children:
    obj.hide_render = True
reserve.scale.z = .001
gate.rotation_euler.y = math.pi / 2
render("section", (.17, -.72, .38), (.058, -.074, .211), 99, 1100, 820)
