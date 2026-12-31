"""Build MESILA in metres. Run: blender -b -t 8 -P build-mesila.py -- OUTPUT."""
from math import cos, pi, sin
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils import Vector

output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def material(name, rgb, roughness, metal=0, grain=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*rgb, 1)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    if grain:
        stretches, contrast, distance = grain
        coords = nodes.new("ShaderNodeTexCoord")
        stretch = nodes.new("ShaderNodeVectorMath")
        stretch.operation = "MULTIPLY"
        stretch.inputs[1].default_value = stretches
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 1
        noise.inputs["Detail"].default_value = 3
        ramp = nodes.new("ShaderNodeValToRGB")
        for point, factor in zip(ramp.color_ramp.elements, (1-contrast, 1+contrast)):
            point.color = (*(min(1, factor*c) for c in rgb), 1)
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .28
        bump.inputs["Distance"].default_value = distance
        links.new(coords.outputs["Object"], stretch.inputs[0])
        links.new(stretch.outputs[0], noise.inputs["Vector"])
        links.new(noise.outputs["Fac"], ramp.inputs[0])
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(ramp.outputs[0], shader.inputs["Base Color"])
        links.new(bump.outputs[0], shader.inputs["Normal"])
    return mat


def finish(obj, mat):
    obj.data.materials.append(mat)
    return obj


def bevel(obj, width, angle=.55):
    rounded = obj.modifiers.new("Machined edge radius", "BEVEL")
    rounded.width = width
    rounded.segments = 3
    rounded.limit_method = "ANGLE"
    rounded.angle_limit = angle
    normal = obj.modifiers.new("Weighted edge normals", "WEIGHTED_NORMAL")
    normal.keep_sharp = True
    return obj


def block(name, center, sizes, mat, radius=.001):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = sizes
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return bevel(finish(obj, mat), radius) if radius else finish(obj, mat)


def cylinder(name, at, radius, depth, mat, edge=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=depth, location=at)
    obj = bpy.context.object
    obj.name = name
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return bevel(finish(obj, mat), edge) if edge else finish(obj, mat)


def prism(name, outline, bottom, top, mat):
    n = len(outline)
    coords = [(x, y, z) for z in (bottom, top) for x, y in outline]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2*n))]
    faces.extend((i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n))
    data = bpy.data.meshes.new(name)
    data.from_pydata(coords, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    for face in data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return finish(obj, mat)


def cut(obj, tool):
    bpy.context.view_layer.objects.active = obj
    cutter = obj.modifiers.new("Machined recess", "BOOLEAN")
    cutter.object = tool
    bpy.ops.object.modifier_apply(modifier=cutter.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def empty(name):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    return obj


blue = material("Deep petrol anodised aluminium", (.035, .135, .16), .36, .68)
bronze = material("Champagne anodised aluminium", (.52, .34, .16), .29, .78)
steel = material("Satin stainless fasteners", (.29, .32, .33), .33, .8)
gasket = material("Graphite compression pad", (.033, .036, .032), .74)
paper = material("Unlettered rolled paper sample", (.71, .55, .34), .76)
enamel = material("Warm ivory inlay", (.81, .72, .54), .34)
body = empty("SlideHousing")

# A semicircular front and flat back form the D profile from Figures 4–5.
profile = [(.017*cos(pi*i/40), -.005-.015*sin(pi*i/40)) for i in range(41)]
profile.reverse()
housing = prism("Petrol housing", profile, .0175, .167, blue)
rail_outline = [(-.012, -.002), (.012, -.002), (.009, .001), (-.009, .001)]
channel_outline = [(-.0124, -.0024), (.0124, -.0024), (.0094, .002), (-.0094, .002)]
cut(housing, prism("Dovetail channel cutter", channel_outline, .015, .171, blue))
cut(housing, cylinder("Blind bore cutter", (0, -.0116, .078), .0052, .125, blue))
housing.parent = body
bevel(housing, .0006)
rail = prism("Fixed dovetail rail", rail_outline, .009, .160, bronze)
bevel(prism("Fixed D profile end stop", profile, 0, .017, bronze), .0007)
cylinder("Compression pad over the bore", (0, -.0116, .01715), .0054, .0005, gasket, .00012)
for z in (.038, .134):
    screw = cylinder("Flush slotted screw", (0, -.0018, z), .0025, .0011, steel)
    screw.rotation_euler.x = pi/2
    slot = block("Screwdriver slot cutter", (0, -.00236, z), (.0038, .00055, .00054), steel, 0)
    cut(screw, slot)
    bpy.ops.object.select_all(action="DESELECT")
    screw.select_set(True)
    bpy.context.view_layer.objects.active = screw
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    screw.rotation_euler.y = .42
    bevel(screw, .00009)
    hole = cylinder("Screw seat cutter", (0, -.00216, z), .00265, .0012, steel)
    hole.rotation_euler.x = pi/2
    cut(rail, hole)
bevel(rail, .00025)

# Three ivory inlay strokes following the curve of the housing.
for points in (
    [(-.006, .139), (-.005, .133), (-.001, .127), (.004, .126), (.007, .133), (.008, .140)],
    [(-.001, .126), (.001, .132), (.001, .142)],
):
    path = bpy.data.curves.new("Inlay path", "CURVE")
    path.dimensions = "3D"
    path.bevel_depth = .00075
    path.bevel_resolution = 3
    path.use_fill_caps = True
    stroke = path.splines.new("POLY")
    stroke.points.add(len(points)-1)
    for point, (x,z) in zip(stroke.points, points):
        surface = -.005-.015*(1-(x/.017)**2)**.5
        point.co = (x, surface-.00035, z, 1)
    mark = bpy.data.objects.new("Ivory shin inlay", path)
    bpy.context.collection.objects.link(mark)
    mark.data.materials.append(enamel)
    mark.parent = body
    bpy.ops.object.select_all(action="DESELECT")
    mark.select_set(True)
    bpy.context.view_layer.objects.active = mark
    bpy.ops.object.convert(target="MESH")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(output/"model.glb"), export_format="GLB", use_selection=True)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 80
scene.cycles.use_denoising = False
scene.render.resolution_x = 1280
scene.render.resolution_y = 850
scene.world.color = (.22, .22, .22)
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.file_format = "PNG"


def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z", "Y").to_euler()


def softbox(name, at, target, power, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = power
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    aim(obj, target)


def shot(name, at, target, focal_length):
    camera.location = at
    aim(camera, target)
    camera.data.lens = focal_length
    scene.render.filepath = str(output/(name+".png"))
    bpy.ops.render.render(write_still=True)
    subprocess.run(["magick", scene.render.filepath, "-quality", "88", str(output/(name+".webp"))], check=True)
    Path(scene.render.filepath).unlink()


bpy.ops.object.camera_add()
camera = bpy.context.object
scene.camera = camera
oak = material("Quarter-sawn white oak", (.43, .251, .131), .44, grain=((390, 420, 13), .36, .00024))
paint = material("Warm lime plaster", (.75, .69, .57), .79, grain=((290, 290, 290), .12, .00018))
door = material("Muted forest door paint", (.054, .126, .108), .54, grain=((55, 55, 26), .12, .0002))
backdrop = block("Lime plaster wall", (.312, .073, .07), (.52, .13, .82), paint)
casing = block("Oak door casing", (0, .019, .074), (.124, .037, .78), oak)
stop = block("Oak stepped door stop", (-.060, .021, .073), (.025, .075, .78), oak, .002)
door_face = block("Painted entry door", (-.244, .045, .075), (.34, .077, .78), door, .002)
door_stile = block("Raised door stile", (-.129, -.0005, .075), (.075, .018, .78), door, .003)
softbox("Doorway daylight", (-.38, -.34, .52), (0, 0, .1), 35, .33, (1,.87,.72))
softbox("Hall bounce", (.3, -.25, .2), (0, 0, .09), 7, .38, (.72,.84,1))
softbox("Low strip reflection", (.16, -.15, -.14), (0, 0, .02), 4, .23, (1,.91,.79))
shot("hero", (.14, -.47, .23), (-.024, -.004, .083), 63)
body.location.z = .056
shot("working", (.113, -.231, .028), (.001, -.003, .041), 82)

# An exploded bench photograph shows the fixed stop, slide, bore and sample together.
for prop in (casing, stop, door_face, door_stile, backdrop):
    bpy.data.objects.remove(prop, do_unlink=True)
studio = material("Honed grey limestone", (.095,.114,.12), .75, grain=((177,177,177), .15,.00039))
block("Limestone display slab", (0,.0386,.067), (.65,.073,.62), studio)
body.location = (.063, .0071, -.009)
cylinder("Rolled sample", (.032, -.00215, .059), .00425, .089, paper, .0002)
for index in range(2):
    cylinder("Rolled paper layer", (.032, -.00215, .104 + index*.00012), .0028 - index*.0007, .00013, gasket if index==1 else paper)
shot("open", (.122, -.345, -.092), (.025, -.01, .079), 47)
