"""Build TENUA: blender -b -t 8 -P build-tenua.py -- OUTPUT_DIRECTORY."""
import bpy
import math
from pathlib import Path
import sys
from mathutils import Vector

arguments = sys.argv[sys.argv.index("--") + 1:]
output = Path(arguments[0]).resolve()
selected_views = set(arguments[1:])
output.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def material(name, color, roughness, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    surface = mat.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Metallic"].default_value = metallic
    surface.inputs["Roughness"].default_value = roughness
    return mat


def finish(obj, name, mat, parent):
    obj.name = name
    obj.data.materials.append(mat)
    obj.parent = parent
    return obj


def soften(obj, width, segments):
    modifier = obj.modifiers.new("Machined edges", "BEVEL")
    modifier.width = width
    modifier.segments = segments
    normals = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = True


def box(name, point, dimensions, mat, parent=None, bevel=0.001):
    bpy.ops.mesh.primitive_cube_add(size=1, location=point)
    obj = bpy.context.object
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        soften(obj, bevel, 2)
    return finish(obj, name, mat, parent)


def rod(name, start, end, radius, mat, parent=None, radius_end=None, vertices=16):
    start, end = Vector(start), Vector(end)
    direction = end - start
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices, radius1=radius, radius2=radius if radius_end is None else radius_end,
        depth=direction.length, location=(start + end) / 2,
    )
    obj = bpy.context.object
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return finish(obj, name, mat, parent)


def empty(name, parent, point):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = point
    return obj


def revolved(name, profile, point, mat, parent, segments, depth_axis=False):
    vertices = []
    for radius, depth in profile:
        for index in range(segments):
            angle = math.tau * index / segments
            planar = (radius * math.cos(angle), radius * math.sin(angle))
            vertices.append((planar[0], depth, planar[1]) if depth_axis else (*planar, depth))
    faces = []
    for row in range(len(profile)):
        for column in range(segments):
            following = (column + 1) % segments
            other_row = (row + 1) % len(profile)
            quad = (row*segments+column, row*segments+following,
                    other_row*segments+following, other_row*segments+column)
            faces.append(quad[::-1] if depth_axis else quad)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = point
    for face in mesh.polygons:
        face.use_smooth = True
    normals = obj.modifiers.new("Weighted rim normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = True
    return finish(obj, name, mat, parent)


ink = material("Blackened bronze hoops", (.043, .082, .080), .31, .76)
brass = material("Satin honey brass", (.54, .284, .105), .3, .73)
gold = material("Polished pivot buttons", (.62, .37, .15), .24, .83)
ceramic = material("Warm ivory ceramic", (.74, .69, .57), .3)
wax = material("Natural cream wax", (.83, .71, .51), .37)
wick = material("Charcoal cotton wick", (.064, .04, .025), .87)

radius = .237
rail_y = .060
frame = empty("RockingFrame", None, (0, 0, radius))
for side in (-1, 1):
    hoop = [
        (.228,-.003),(.230,-.005),(.235,-.005),(.237,-.003),
        (.237,.003),(.235,.005),(.230,.005),(.228,.003),
    ]
    revolved("Blackened bronze hoop", hoop, (0, side*rail_y, 0), ink, frame, 96, True)
    box("Brass anchor rail", (0,side*rail_y,0), (.462,.013,.012), brass, frame)
    for end in (-1,1):
        rod("Rail mount", (end*.226,side*.051,0), (end*.226,side*.067,0), .0052, gold, frame)
for angle in (-math.pi/2, math.pi/3, 2*math.pi/3):
    x,z = .232*math.cos(angle), .232*math.sin(angle)
    rod("Hoop cross tie", (x,-.06,z), (x,.06,z), .0052, ink, frame)
rod("Balance weight", (0,-.048,-.218), (0,.048,-.218), .014, ink, frame, vertices=24)
hangers = []
for index in range(9):
    x = (index-4)*.047
    hanger = empty(f"CandleSupport{index+1}", frame, (x,0,0))
    hangers.append(hanger)
    for side in (-1,1):
        rod("Pivot pin", (x,side*.052,0), (x,side*.072,0), .0022, gold, frame)
        rod("Pivot shoulder", (x,side*.065,0), (x,side*.073,0), .0041, gold, frame)
        rod("Hanger arm", (0,side*.053,0), (0,side*.008,-.085), .0018, brass, hanger)
    revolved("Ceramic drip cup", [
        (.001,-.096),(.013,-.096),(.015,-.093),(.015,-.088),
        (.013,-.086),(.011,-.086),(.010,-.091),(.001,-.091),
    ], (0,0,0), ceramic, hanger, 24)
    rod("Candle socket", (0,0,-.091), (0,0,-.079), .0081, brass, hanger, vertices=24)
    height = .071 if index == 4 else .039
    rod("Wax taper", (0,0,-.080), (0,0,height), .0064, wax, hanger, .0054, 24)
    rod("Cotton wick", (0,0,height-.001), (.0012,0,height+.0038), .00052, wick, hanger, vertices=10)

bpy.ops.export_scene.gltf(filepath=str(output / "model.glb"), export_format="GLB", export_yup=True)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 34
scene.cycles.use_denoising = False
scene.render.resolution_x = 1280
scene.render.resolution_y = 864
scene.render.resolution_percentage = 100
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.59,.68,.79,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = .34
scene.view_settings.view_transform = "AgX"

oak = material("Oiled oak", (.28,.16,.078), .49)
nodes = oak.node_tree.nodes
links = oak.node_tree.links
mapping = nodes.new("ShaderNodeVectorMath")
mapping.operation = "MULTIPLY"
mapping.inputs[1].default_value = (3.5,75,22)
links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"], mapping.inputs[0])
grain = nodes.new("ShaderNodeTexNoise")
grain.inputs["Scale"].default_value = 6
grain.inputs["Detail"].default_value = 2
links.new(mapping.outputs[0], grain.inputs["Vector"])
color = nodes.new("ShaderNodeValToRGB")
color.color_ramp.elements[0].position = .18
color.color_ramp.elements[0].color = (.102,.047,.021,1)
color.color_ramp.elements[1].position = .82
color.color_ramp.elements[1].color = (.31,.166,.078,1)
links.new(grain.outputs["Fac"],color.inputs[0])
links.new(color.outputs[0],nodes["Principled BSDF"].inputs["Base Color"])
bump = nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = .17
bump.inputs["Distance"].default_value = .0007
links.new(grain.outputs["Fac"],bump.inputs["Height"])
links.new(bump.outputs[0],nodes["Principled BSDF"].inputs["Normal"])

plaster = material("Olive limewash", (.165,.215,.165), .88)
sand = material("Sand linen", (.47,.366,.255), .93)
linen_nodes = sand.node_tree.nodes
linen_links = sand.node_tree.links
weave = linen_nodes.new("ShaderNodeTexNoise")
weave.inputs["Scale"].default_value = 390
linen_bump = linen_nodes.new("ShaderNodeBump")
linen_bump.inputs["Strength"].default_value = .31
linen_bump.inputs["Distance"].default_value = .001
linen_links.new(weave.outputs["Fac"], linen_bump.inputs["Height"])
linen_links.new(linen_bump.outputs[0], linen_nodes["Principled BSDF"].inputs["Normal"])
book = material("Indigo cloth binding", (.034,.076,.121), .87)
paper = material("Warm book paper", (.67,.56,.42), .91)
glazed = material("Salt-glazed stoneware", (.26,.31,.29), .23)

box("Oak sideboard top", (0,0,-.025), (2.1,1.1,.05), oak, bevel=.009)
box("Limewash wall", (0,.57,.58), (3,.08,1.25), plaster)
box("Folded linen", (.41,.10,.007), (.22,.27,.014), sand, bevel=.005)
box("Book bottom board", (-.38,.19,.003), (.185,.14,.006), book)
box("Book block", (-.38,.19,.018), (.176,.129,.025), paper, bevel=.0011)
box("Book top board", (-.38,.19,.034), (.185,.14,.006), book)
box("Book spine", (-.38,.125,.018), (.185,.012,.036), book, bevel=.004)
revolved("Thrown stoneware bowl", [
    (.012,.004),(.052,.004),(.056,.009),(.080,.032),(.091,.069),
    (.091,.075),(.087,.077),(.084,.074),(.080,.050),(.066,.023),(.040,.012),(.012,.012),
], (.38,.31,0), glazed, None, 64)

def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat("-Z", "Y").to_euler()


def area(name, point, size, watts, color, target):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = watts
    data.shape = "DISK"
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = point
    aim(obj,target)


area("Window", (-.78,-.38,.86), .78, 65, (1,.88,.72), (0,0,.16))
area("Bounce card", (.60,-.78,.35), .65, 23, (.71,.84,1), (0,0,.23))
area("Rear light", (.36,.39,.78), .49, 38, (1,.74,.49), (0,0,.24))
lens = bpy.data.cameras.new("Product camera")
camera = bpy.data.objects.new("Product camera", lens)
bpy.context.collection.objects.link(camera)
scene.camera = camera
scene.render.image_settings.file_format = "PNG"

def render(name, point, target, focal_length):
    if selected_views and name not in selected_views:
        return
    lens.lens = focal_length
    camera.location = point
    aim(camera,target)
    scene.render.filepath = str(output / (name + ".png"))
    bpy.ops.render.render(write_still=True)

render("hero", (.43,-1.20,.56), (0,.020,.225), 55)
render("detail", (.24,-.50,.33), (.068,-.005,.218), 75)

# Rotate about the hoop's center and counter-rotate each support about its axle.
angle = math.radians(18)
frame.rotation_euler.y = angle
for hanger in hangers:
    hanger.rotation_euler.y = -angle
render("working", (.34,-1.18,.39), (0,0,.231), 56)
