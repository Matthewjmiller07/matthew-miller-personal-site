"""Rebuild the ZAYIT Blender model and product shots.
blender -b -t 8 -P scripts/future-home/build-zayit.py -- public/future-home/zayit
Convert the three PNGs to WebP before publishing.
"""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
out = Path(args[0])
views = set(args[1:]) or {'hero', 'open', 'detail'}
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False
scene.render.image_settings.file_format = 'PNG'
scene.render.resolution_x = 1280
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'


def material(name, color, roughness, metal=0, texture=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = roughness
    if texture:
        grain, dark, light, relief = texture
        coords = nodes.new('ShaderNodeTexCoord')
        stretch = nodes.new('ShaderNodeVectorMath')
        stretch.operation = 'MULTIPLY'
        stretch.inputs[1].default_value = grain
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Detail'].default_value = 3
        ramp = nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*dark, 1)
        ramp.color_ramp.elements[1].color = (*light, 1)
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .20
        bump.inputs['Distance'].default_value = relief
        links = mat.node_tree.links
        links.new(coords.outputs['Generated'], stretch.inputs[0])
        links.new(stretch.outputs['Vector'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
        links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return mat


green = material('Forest enamel', (.061, .103, .083), .29, .22)
black = material('Dark manifold cradle', (.038, .045, .041), .43, .43)
gold = material('Satin champagne brass', (.56, .36, .15), .25, .77)
steel = material('Brushed stainless steel', (.40, .46, .46), .28, .78)
ink = material('Ivory lettering', (.76, .72, .58), .48)
wick = material('Woven cotton', (.83, .74, .57), .85)
wood = material('Quarter-sawn oak', (.27, .14, .069), .40, texture=(
    (4, 112, 12), (.105, .047, .021), (.32, .18, .089), .00011))
cloth = material('Ecru linen', (.55, .45, .34), .87, texture=(
    (190, 115, 20), (.26, .22, .17), (.56, .49, .39), .00013))
plaster = material('Limewash', (.44, .42, .37), .83, texture=(
    (17, 17, 22), (.34, .32, .28), (.55, .52, .45), .0004))
ceramic = material('Warm stoneware', (.57, .53, .43), .32, texture=(
    (70, 70, 50), (.29, .27, .20), (.69, .64, .54), .0001))
paper = material('Cream page edges', (.67, .57, .42), .75)
book = material('Blue book cloth', (.043, .084, .125), .76)
oil = material('Olive oil surface', (.39, .29, .047), .12, .10)


def group(name, position=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.location = position
    return obj


def soften(obj, radius):
    bevel = obj.modifiers.new('Machined edges', 'BEVEL')
    bevel.width = radius
    bevel.segments = 2
    weighted = obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    weighted.keep_sharp = True


def box(name, dims, position, mat, radius=.001, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.parent = parent
    obj.location = position
    obj.data.materials.append(mat)
    if radius:
        soften(obj, radius)
    return obj


def lathe(name, profile, mat, position=(0, 0, 0), parent=None, steps=32):
    vertices = []
    for radius, height in profile:
        vertices.extend((radius * math.cos(i * math.tau / steps),
                         radius * math.sin(i * math.tau / steps), height) for i in range(steps))
    faces = []
    for row in range(len(profile)):
        a, b = row * steps, ((row + 1) % len(profile)) * steps
        for i in range(steps):
            next_i = (i + 1) % steps
            faces.append((a + i, a + next_i, b + next_i, b + i))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = position
    obj.data.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = abs(poly.normal.z) < .67
    return obj


def pipe(name, outer, inner, length, mat, position, parent=None, across=False):
    obj = lathe(name, [(outer, -length/2), (outer, length/2),
                      (inner, length/2), (inner, -length/2)], mat, position, parent, steps=24)
    if across:
        obj.rotation_euler.y = math.pi/2
    return obj


def bored_stem(parent, length):
    z = length/2
    obj = pipe('Bored rotor stem', .0073, .0039, length, steel, (0, 0, z), parent)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.0038, depth=.025,
                                        location=(parent.location.x, 0, parent.location.z+.007),
                                        rotation=(0, math.pi/2, 0))
    tool = bpy.context.object
    cut = obj.modifiers.new('Cross-drilled side ports', 'BOOLEAN')
    cut.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def lettering(name, text, size, pos, mat, parent=None, front=False):
    curve = bpy.data.curves.new(name, 'FONT')
    curve.body, curve.size, curve.space_character = text, size, 1.2
    curve.align_x = 'CENTER'
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    if front:
        obj.rotation_euler.x = math.pi/2
    obj.data.materials.append(mat)
    return obj


# Port centers and pitch follow the diagram topology. Dimensions and housing are original.
pitch = .048
xs = [(i-4)*pitch for i in range(9)]
port_plane = .022
cover = group('ManifoldCover')
box('Rounded lower plinth', (.449, .079, .009), (0, 0, .0105), green, .004)
box('Brass foot-line', (.434, .072, .0028), (0, 0, .0142), gold, .0011)
box('Rear manifold channel', (.438, .012, .022), (0, .021, .0265), black, .002)
for side in [-1, 1]:
    box('Enamel end cap', (.014, .068, .027), (side*.214, 0, .028), green, .003)
    for y in [-.026, .026]:
        box('Rubber foot', (.038, .017, .006), (side*.18, y, .003), black, .002)
box('Removable front panel', (.419, .008, .025), (0, -.031, .0275), green, .003, cover)
box('Panel edge trim', (.407, .001, .001), (0, -.0352, .020), gold, .0003, cover)
lettering('ZAYIT wordmark', 'Z A Y I T', .0062, (0, -.0352, .028), ink, cover, front=True)

for i, x in enumerate(xs):
    shamash = i == 8
    rotor = group('StopCup' if i == 4 else f'OilCup{i+1}', (x, 0, port_plane-.007))
    length = .026 if shamash else .022
    bored_stem(rotor, length)
    pipe('Brass bearing', .0113, .0077, .005, gold, (x, 0, .039))
    # The deck is split front and rear at the bearing to clear the removable stem.
    for side in [-1, 1]:
        box('Enamel deck', (.048, .026, .006), (x, side*.020, .0409), green, .0007)
    if i+1 < len(xs):
        middle = x + pitch/2
        pipe('Hollow manifold segment', .0053, .0038, pitch-.0146, gold,
             (middle, 0, port_plane), across=True)
        box('Channel support', (.010, .021, .009), (middle, .006, .016), black, .0014)
    top = length + (.034 if shamash else .025)
    width = 1.12 if shamash else 1
    cup_profile = [(r*width, length+h) for r, h in [
        (.006, .0002), (.012, .0002), (.0156, .004), (.0169, .010),
        (.0178, top-length-.002), (.0174, top-length), (.0155, top-length),
        (.015, top-length-.002), (.0142, .010), (.0102, .004), (.0039, .002), (.0039, .0002)]]
    lathe('Spun enamel cup', cup_profile, green, parent=rotor)
    pipe('Brass cup lip', .0179*width, .0154*width, .0016, gold,
         (0, 0, top-.0007), rotor)
    box('Index mark', (.012, .0015, .0016), (0, -.0175*width, top-.006), gold, .00045, rotor)
    pipe('Wick collar', .0042, .0017, .0011, steel, (0, 0, top-.008), rotor)
    wick_top = top-.003
    lathe('Cotton wick', [(.0019, wick_top-.010), (.0019, wick_top), (.0001, wick_top)],
          wick, parent=rotor, steps=16)
    if shamash:
        lettering('Fill mark', 'FILL', .005, (0, -.0199, top-.014), ink, rotor, front=True)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(out/'model.glb'), export_format='GLB',
                          use_selection=True, export_apply=True)

# Set dressing lives outside the exported model.
box('Oak dining table', (1.8, 1.10, .056), (0, .11, -.030), wood, .011)
box('Window sill', (2.4, .19, .043), (0, .58, .14), plaster, .007)
box('Limewashed dining room wall', (3, .08, 1.05), (0, .70, .50), plaster, .004)
def napkin():
    columns, rows = 26, 24
    vertices = []
    for row in range(rows+1):
        v = row/rows
        for column in range(columns+1):
            u = column/columns
            x = (u-.5)*.24 - .115 + .052*v
            y = .131 + v*.18 + .020*u
            z = .0028 + .0019*math.sin(u*math.tau*2 + 1.3*v)**2 + .004*v**3
            vertices.append((x, y, z))
    faces = []
    for row in range(rows):
        for column in range(columns):
            a = row*(columns+1) + column
            faces.append((a, a+1, a+columns+2, a+columns+1))
    mesh = bpy.data.meshes.new('Linen drape')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for face in mesh.polygons:
        face.use_smooth = True
    obj = bpy.data.objects.new('Linen napkin', mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(cloth)
    solid = obj.modifiers.new('Cloth thickness', 'SOLIDIFY')
    solid.thickness = .0007


napkin()
box('Book pages', (.143, .105, .012), (.23, .204, .0127), paper, .0016)
for z in [.0053, .020]:
    box('Cloth binding', (.147, .109, .0026), (.23, .204, z), book, .0013)
box('Bound book spine', (.008, .108, .015), (.158, .204, .013), book, .002)
lathe('Stoneware oil dish', [(.018, .001), (.025, .001), (.033, .008), (.035, .014),
      (.034, .016), (.031, .016), (.029, .012), (.022, .005), (.018, .005)],
      ceramic, (-.269, .095, 0))

world = bpy.data.worlds.new('Muted daylight')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (.56, .65, .78, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = .38


def area(name, pos, target, power, width, height, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.shape = power, 'RECTANGLE'
    data.size, data.size_y, data.color = width, height, color
    lamp = bpy.data.objects.new(name, data)
    scene.collection.objects.link(lamp)
    lamp.location = pos
    lamp.rotation_euler = (Vector(target)-lamp.location).to_track_quat('-Z', 'Y').to_euler()


area('Late-afternoon window', (-.52, .15, .66), (0, 0, .04), 35, .66, .42, (1, .88, .71))
area('White bounce card', (.32, -.47, .40), (0, 0, .04), 12, .44, .32, (.79, .88, 1))
area('Brass edge light', (.37, .34, .40), (0, 0, .04), 14, .28, .42, (1, .94, .84))

camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
scene.collection.objects.link(camera)
scene.camera = camera


def render(name, position, target, focal):
    if name not in views:
        return
    camera.location = position
    camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.lens = focal
    camera.data.clip_start = .001
    scene.render.filepath = str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)


render('hero', (.214, -.557, .286), (0, .025, .039), 47)
for i, x in enumerate(xs):
    if i < 5:
        continue
    height = .015 + (.026+.034 if i == 8 else .022+.025) - .0095
    width = 1.12 if i == 8 else 1
    lathe('Oil meniscus', [(.0001, height-.0003), (.0143*width, height-.0003),
          (.0144*width, height), (.0001, height)], oil, (x, 0, 0))
cover.location.y = -.116
cover.location.z = -.015
stop = bpy.data.objects['StopCup']
stop.rotation_euler.z = -math.pi/2
render('open', (.215, -.623, .300), (0, -.053, .030), 46)
stop.location.z += .028
render('detail', (.119, -.179, .139), (.016, -.005, .048), 55)
