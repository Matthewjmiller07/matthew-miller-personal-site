"""Render DAA and export its metre-scale model. Run with Blender in background mode."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


OUTPUT = Path(sys.argv[sys.argv.index("--") + 1])
OUTPUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def surface(name, color, roughness, metal=0):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    return material


def grain(material, scale, colors, strength):
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    tex = nodes.new("ShaderNodeTexCoord")
    stretch = nodes.new("ShaderNodeVectorMath")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = scale
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1
    noise.inputs["Detail"].default_value = 3
    ramp = nodes.new("ShaderNodeValToRGB")
    for step, color in zip(ramp.color_ramp.elements, colors):
        step.color = (*color, 1)
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = .00025
    links.new(tex.outputs["Object"], stretch.inputs[0])
    links.new(stretch.outputs[0], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], ramp.inputs[0])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    shader = nodes.get("Principled BSDF")
    links.new(ramp.outputs[0], shader.inputs["Base Color"])
    links.new(bump.outputs[0], shader.inputs["Normal"])


ceramic = surface("Petrol glazed stoneware", (.033, .128, .14), .26)
brass = surface("Satin warm bronze", (.55, .315, .107), .29, .8)
steel = surface("Satin nickel", (.51, .55, .56), .31, .82)
wax = surface("Honey beeswax", (.87, .56, .247), .32)
wick = surface("Braided linen wick", (.14, .092, .059), .78)
foot = surface("Unglazed foot", (.246, .164, .112), .71)


def mesh(name, vertices, faces, material, location=(0, 0, 0), bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.data.materials.append(material)
    if bevel:
        rounded = obj.modifiers.new("Rounded edges", "BEVEL")
        rounded.width = bevel
        rounded.segments = 3
        normals = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
    return obj


def lathe(name, profile, material, location=(0, 0, 0), steps=56):
    vertices = [(r * math.cos(t * math.tau / steps), r * math.sin(t * math.tau / steps), z)
                for r, z in profile for t in range(steps)]
    faces = [(a + t, a + (t + 1) % steps, a + (t + 1) % steps + steps, a + t + steps)
             for a in range(0, len(vertices) - steps, steps) for t in range(steps)]
    obj = mesh(name, vertices, faces, material, location)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def plate(name, outline, thickness, basis, material, parent=None, bevel=.0004):
    vertices = [basis(u, v, d) for d in (-thickness / 2, thickness / 2) for u, v in outline]
    n = len(outline)
    faces = [tuple(reversed(range(n))), tuple(range(n, n * 2))]
    faces.extend((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))
    obj = mesh(name, vertices, faces, material, bevel=bevel)
    obj.parent = parent
    return obj


def box(name, location, dimensions, material, bevel):
    x, y, z = (size / 2 for size in dimensions)
    obj = plate(name, [(-x, -y), (x, -y), (x, y), (-x, y)], 2 * z, lambda u, v, d: (u, v, d), material, bevel=bevel)
    obj.location = location
    return obj


def pivot(name, location):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj


def spring():
    vertices = []
    steps = 136
    for i in range(steps + 1):
        t = i / steps
        angle = t * math.tau * 10
        r = .0034
        for j in range(7):
            section = j * math.tau / 7
            radius = r + .00047 * math.sin(section)
            vertices.append(((t - .5) * .021 + .00047 * math.cos(section),
                             radius * math.cos(angle), radius * math.sin(angle)))
    faces = [(i * 7 + j, i * 7 + (j + 1) % 7, (i + 1) * 7 + (j + 1) % 7, (i + 1) * 7 + j)
             for i in range(steps) for j in range(7)]
    obj = mesh("Torsion spring", vertices, faces, steel, (0, 0, .103))
    for face in obj.data.polygons:
        face.use_smooth = True


lathe("Stoneware candlestick", [
    (.0001, .002), (.043, .002), (.046, .004), (.048, .008), (.048, .012), (.047, .016),
    (.044, .019), (.038, .022), (.026, .024), (.019, .029), (.016, .041), (.016, .056),
    (.018, .067), (.021, .074), (.021, .079), (.020, .082), (.017, .083), (.014, .081),
    (.013, .065), (.012, .063), (.0001, .063),
], ceramic)
lathe("Dry stoneware foot", [
    (.0001, .002), (.043, .002), (.043, .0003), (.040, 0), (.037, .001), (.0001, .001),
], foot)
lathe("Bronze drip tray", [
    (.0001, .082), (.032, .082), (.036, .083), (.040, .085), (.042, .088), (.043, .092),
    (.042, .094), (.040, .094), (.038, .089), (.035, .087), (.018, .086), (.0001, .086),
], brass)
lathe("Insert collar", [
    (.010, .066), (.012, .066), (.013, .068), (.013, .082), (.010, .083), (.010, .066),
], steel)
for side in (-1, 1):
    plate("Fixed hinge cheek", [(-.018, .087), (.018, .087), (.014, .094), (.008, .127),
          (.005, .131), (-.005, .131), (-.008, .127), (-.014, .094)], .0018,
          lambda y, z, d: (side * .01665 + d, y, z), brass)
shaft = lathe("Hinge pin", [(.0001, -.019), (.0026, -.019), (.0026, .019), (.0001, .019)],
              steel, (0, 0, .103), steps=24)
shaft.rotation_euler.y = math.pi / 2
for side in (-1, 1):
    cap = lathe("Hinge cap", [(.0001, -.00075), (.004, -.00075), (.004, .00075),
                (.0032, .0013), (.0001, .0013)], brass, (side * .0185, 0, .103), steps=24)
    cap.rotation_euler.y = side * math.pi / 2
    slot = box("Pin slot", (side * .01984, 0, .103), (.00018, .0044, .0007), foot, .00005)
    slot.rotation_euler.x = side * .37
spring()

jaw_parts = []
for side, name in ((-1, "FrontJaw"), (1, "RearJaw")):
    jaw = pivot(name, (0, 0, .103))
    jaw_parts.append((side, jaw))
    for end in (-1, 1):
        plate("Pivot arm", [(-.004, -.002), (-.003, .004), (.002, .006),
              (.010, .002), (.013, -.006), (.013, -.011), (.009, -.011), (.002, -.005)],
              .0014, lambda u, v, d: (end * .015 + d, side * u, v), steel, jaw)
    outline = [(-.015, -.011), (-.015, .029), (-.013, .033), (.013, .033), (.015, .029),
               (.015, -.011), (.009, -.011), (.009, .014), (.006, .020),
               (-.006, .020), (-.009, .014), (-.009, -.011)]
    if side < 0:
        outline.reverse()
    plate("Windowed jaw", outline, .00125, lambda x, z, d: (x, side * .0125 + d, z),
          steel, jaw)
    plate("Folded lip", [(-.013, .0089), (.013, .0089), (.013, .0129), (-.013, .0129)],
          .00125, lambda x, y, d: (x, side * y, .0328 + d), steel, jaw)

candle = pivot("CandleHeight", (0, 0, .109))
taper = lathe("Beeswax taper", [
    (.0001, 0), (.0118, 0), (.0122, .001), (.0120, .012), (.0105, .085),
    (.0100, .132), (.0094, .150), (.0086, .156), (.0065, .1575), (.0001, .158),
], wax)
taper.parent = candle
stem = lathe("Wick", [(.0001, 0), (.0007, 0), (.00067, .0075), (.0001, .0075)],
             wick, (0, 0, .265), steps=14)

bpy.ops.export_scene.gltf(filepath=str(OUTPUT / "model.glb"), export_format="GLB",
                          export_cameras=False, export_lights=False, export_yup=True)
product = list(bpy.context.scene.objects)

oak = surface("White oak tabletop", (.29, .134, .055), .46)
grain(oak, (9, 390, 48), [(.175, .079, .034), (.49, .286, .145)], .24)
plaster = surface("Warm mineral plaster", (.48, .445, .365), .86)
grain(plaster, (30, 30, 30), [(.34, .32, .265), (.56, .54, .48)], .18)
linen = surface("Oatmeal linen", (.54, .465, .337), .94)
grain(linen, (2070, 1850, 1700), [(.35, .30, .212), (.66, .59, .473)], .3)
paper = surface("Ivory paper edges", (.62, .565, .445), .7)
cloth = surface("Russet book cloth", (.143, .037, .022), .85)
box("White oak table", (0, 0, -.032), (1.65, 1.02, .064), oak, .008)
box("Plaster wall", (0, .69, .26), (4.0, .09, 2), plaster, .008)
box("Linen runner", (0, .19, .0008), (1.34, .24, .0016), linen, .0007)
for i in range(13):
    box("Stitched hem thread", (-.31 + i * .012, .071, .00165), (.008, .00078, .0004), paper, .00012)
book = box("Book pages", (.208, .257, .014), (.16, .22, .023), paper, .002)
for name, z, size in [("Book cover", .028, (.17, .229, .004)), ("Book back", .003, (.17, .229, .004)),
                      ("Book spine", .015, (.008, .228, .026))]:
    piece = box(name, (.127 if name == "Book spine" else .208, .257, z), size, cloth, .0017)
    piece.rotation_euler.z = -.09
book.rotation_euler.z = -.09

second = []
for obj in product:
    if obj.parent:
        continue
    clone = obj.copy()
    bpy.context.collection.objects.link(clone)
    clone.location += Vector((-.159, .134, .0016))
    second.append(clone)
    for child in obj.children:
        copy = child.copy()
        bpy.context.collection.objects.link(copy)
        copy.parent = clone
        second.append(copy)


def softbox(name, location, aim, power, size, color):
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = power
    data.shape = "DISK"
    data.size = size
    data.color = color
    light = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(light)
    light.location = location
    light.rotation_euler = (Vector(aim) - light.location).to_track_quat("-Z", "Y").to_euler()


softbox("Window", (-.38, -.4, .66), (0, 0, .11), 49, .39, (1, .87, .73))
softbox("White reflector", (.43, -.23, .36), (0, 0, .12), 11, .36, (.76, .87, 1))
softbox("Window reflection", (.19, .43, .55), (0, 0, .1), 31, .27, (1, .94, .85))
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 60
scene.cycles.use_denoising = False
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.36, .43, .56, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = .27
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = -.24
scene.render.resolution_x = 1280
scene.render.resolution_y = 820
scene.render.image_settings.file_format = "PNG"
bpy.ops.object.camera_add()
camera = bpy.context.object
scene.camera = camera
camera.data.lens = 51
camera.data.clip_start = .003


def shot(name, eye, target):
    camera.location = eye
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(OUTPUT / (name + ".png"))
    bpy.ops.render.render(write_still=True)


shot("hero", (.33, -.662, .328), (-.045, .044, .137))
for obj in second:
    obj.hide_render = True
shot("detail", (.17, -.218, .173), (.001, 0, .124))
for side, jaw in jaw_parts:
    jaw.rotation_euler.x = side * .263
candle.scale = (.79, .79, .105)
stem.location.z = .1255
stem.scale.z = 1.48
shot("closed", (.209, -.162, .231), (0, 0, .114))
