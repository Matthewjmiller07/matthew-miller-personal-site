"""Build MILUI from an original lathe profile, based on US20250221561A1 Fig. 2.

Run with Blender in background, passing the asset directory after --.
PNG renders are converted to WebP by the caller.
"""
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.exposure = -1.0
cm = 0.01


def material(name, color, roughness=.37, metallic=0, grain=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    if grain:
        direction, dark, light, relief = grain
        coords = nodes.new('ShaderNodeTexCoord')
        scale = nodes.new('ShaderNodeVectorMath')
        scale.operation = 'MULTIPLY'
        scale.inputs[1].default_value = direction
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 1
        noise.inputs['Detail'].default_value = 3
        ramp = nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*dark, 1)
        ramp.color_ramp.elements[1].color = (*light, 1)
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .22
        bump.inputs['Distance'].default_value = relief
        links = mat.node_tree.links
        for source, target in [
            (coords.outputs['Generated'], scale.inputs[0]),
            (scale.outputs[0], noise.inputs['Vector']),
            (noise.outputs['Fac'], ramp.inputs['Fac']),
            (noise.outputs['Fac'], bump.inputs['Height']),
            (ramp.outputs['Color'], shader.inputs['Base Color']),
            (bump.outputs['Normal'], shader.inputs['Normal']),
        ]:
            links.new(source, target)
    return mat


ink = material('Petrol-blue satin enamel', (.027, .129, .145), .31, .18)
steel = material('Brushed stainless steel', (.56, .63, .67), .27, .83)
brass = material('Satin champagne aluminum', (.62, .41, .20), .31, .74)
ring = material('Red tamper-band material', (.42, .028, .021), .43)
gasket = material('Charcoal elastomer', (.027, .031, .028), .53)
wine = material('Red grape juice surface', (.136, .007, .024), .16)
foil = material('Matte peel-seal foil', (.68, .66, .54), .35, .71)
oak = material('Oiled oak with long grain', (.24, .10, .038), .42, grain=(
    (5, 105, 8), (.09, .033, .012), (.32, .156, .062), .00016))
linen = material('Oat linen', (.58, .49, .37), .84, grain=(
    (310, 310, 15), (.39, .319, .223), (.66, .57, .43), .00011))
plaster = material('Warm plaster', (.52, .43, .33), .83)
paper = material('Warm white paper', (.69, .60, .43), .71)
book = material('Forest cloth book cover', (.035, .078, .049), .76)
ceramic = material('Speckled cream stoneware', (.61, .55, .43), .39, grain=(
    (130, 130, 130), (.30, .24, .16), (.74, .67, .55), .00008))


def part(name):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    return obj


def mesh(name, verts, faces, mat, parent=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(cm * value for value in v) for v in verts], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat)
    return obj


def lathe(name, profile, mat, parent=None, flutes=0, segments=72):
    verts, faces = [], []
    for radius, z in profile:
        for i in range(segments):
            angle = 2 * math.pi * i / segments
            r = radius + flutes * (1 - math.cos(24 * angle)) / 2
            verts.append((r * math.cos(angle), r * math.sin(angle), z))
    for j in range(len(profile)):
        a, b = j * segments, ((j + 1) % len(profile)) * segments
        for i in range(segments):
            n = (i + 1) % segments
            faces.append((a + i, a + n, b + n, b + i))
    obj = mesh(name, verts, faces, mat, parent)
    for polygon in obj.data.polygons:
        polygon.use_smooth = abs(polygon.normal.z) < .998
    return obj


def disk(name, radius, z, mat, group=None, height=.055):
    return lathe(name, [(.0001,z), (radius-.03,z), (radius,z+.02),
                        (radius,z+height-.02), (radius-.03,z+height), (.0001,z+height)], mat, group)


def box(name, dims, pos, mat, bevel=.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(cm*x for x in pos))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = tuple(cm*x for x in dims)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    modifier = obj.modifiers.new('Rounded edges', 'BEVEL')
    modifier.width = cm*bevel
    modifier.segments = 3
    obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    return obj


def connector_thread(name, radius, z, parent, inward=False):
    verts, faces = [], []
    offsets = [(0,-.07), (.105 if not inward else -.105,-.027),
               (.105 if not inward else -.105,.027), (0,.07)]
    turns, steps = 1.8, 99
    for i in range(steps + 1):
        t = i / steps
        a = t * turns * 2 * math.pi
        ramp = min(1, 14*t, 14*(1-t))
        for radial, h in offsets:
            r = radius + radial*ramp
            verts.append((r*math.cos(a), r*math.sin(a), z+.66*t+h))
    for i in range(steps):
        for j in range(4):
            n = (j+1) % 4
            faces.append((4*i+j,4*i+n,4*(i+1)+n,4*(i+1)+j))
    faces.extend([(3,2,1,0), tuple(range(4*steps,4*steps+4))])
    return mesh(name, verts, faces, brass, parent)


upper = part('TopUpCup')
lower = part('TopUpBase')
cap = part('CupLid')
lid_seal = part('ReservePeelSeal')

# Inner and outer profiles close around a real cavity. The bottom coupling is
# separate from the liquid boundary, so exposed threads do not enter the bowl.
lathe('Deep-drawn cup', [
    (.0001,5.28),(1.48,5.28),(1.85,5.34),(2.18,5.50),(2.55,5.79),(2.87,6.18),
    (3.13,6.69),(3.34,7.28),(3.46,7.92),(3.52,8.55),(3.55,9.43),(3.53,9.53),
    (3.46,9.58),(3.38,9.56),(3.34,9.50),(3.34,9.42),(3.32,8.55),(3.25,7.97),
    (3.13,7.34),(2.94,6.80),(2.70,6.34),(2.42,6.00),(2.08,5.74),(1.72,5.60),
    (1.43,5.55),(.0001,5.55)], steel, upper)
lathe('Enamel body', [
    (1.77,5.36),(2.21,5.49),(2.58,5.78),(2.91,6.17),(3.17,6.69),(3.38,7.29),
    (3.50,7.92),(3.56,8.56),(3.58,9.18),(3.57,9.24),(3.52,9.27),(3.49,9.21),
    (3.48,8.57),(3.42,7.94),(3.32,7.31),(3.11,6.73),(2.85,6.22),(2.52,5.83),
    (2.18,5.56),(1.78,5.42)], ink, upper)
lathe('Internally threaded socket', [
    (1.91,4.42),(2.02,4.43),(2.18,4.52),(2.20,5.22),(2.27,5.52),(2.20,5.58),
    (2.06,5.52),(1.94,5.30),(1.90,5.11)], brass, upper)
connector_thread('Internal thread',1.91,4.51,upper,True)
disk('Juice in cup', 3.315, 8.56, wine, upper)

lathe('Inverted reserve chamber', [
    (2.99,.16),(3.16,.19),(3.25,.38),(3.23,.68),(3.14,1.15),(3.03,1.77),
    (2.80,2.43),(2.49,3.03),(2.13,3.53),(1.87,4.06),(1.75,4.57),(1.72,5.23),
    (.0001,5.23),(.0001,4.97),(1.52,4.97),(1.58,4.41),(1.72,3.92),
    (1.95,3.43),(2.27,2.93),(2.57,2.35),(2.79,1.72),(2.91,1.09),(2.98,.49)], brass, lower)
lathe('Grip at reserve opening', [
    (3.05,.17),(3.20,.17),(3.27,.26),(3.28,.57),(3.23,.64),(3.06,.64)], ink, lower,
    flutes=.04,segments=96)
lathe('Male threaded neck', [(1.71,4.19),(1.80,4.19),(1.81,5.17),
                            (1.77,5.24),(1.68,5.25)], brass, lower)
connector_thread('External thread',1.80,4.45,lower)
band = lathe('Tamper band', [(1.96,4.09),(2.12,4.09),(2.14,4.16),(2.14,4.42),
                            (2.11,4.47),(1.96,4.46)], ring, lower)
reserve_juice = disk('Juice in reserve',2.65,2.12,wine,lower)
disk('Reserve peel seal',3.12,.14,foil,lid_seal)
tab = box('Foil pull tab', (.65,.93,.043),(0,-3.17,.16),foil,.025)
tab.parent = lid_seal

lathe('Grippy cup lid', [
    (3.54,9.18),(3.65,9.18),(3.74,9.30),(3.75,9.76),(3.71,9.87),
    (3.62,9.95),(3.44,9.97),(3.48,9.82),(3.57,9.72),(3.52,9.38)
], ink, cap, flutes=.06, segments=96)
disk('Lid face',3.61,9.89,ink,cap,height=.12)
lathe('Lid gasket below lip', [(3.51,9.24),(3.60,9.24),(3.63,9.29),
                             (3.60,9.34),(3.51,9.34)], gasket, cap)
lathe('Lid medallion', [(2.38,10.008),(2.41,10.008),(2.43,10.025),
                      (2.40,10.035),(2.38,10.023)], brass, cap)

bpy.ops.object.text_add(location=(0, 0, .10013))
stamp = bpy.context.object
stamp.name = 'MILUI lid mark'
stamp.data.body = 'M I L U I'
stamp.data.size = .006
stamp.data.align_x = 'CENTER'
stamp.data.align_y = 'CENTER'
stamp.data.materials.append(brass)
stamp.parent = cap
bpy.ops.object.convert(target='MESH')

product = set(scene.objects)
# Export before adding the photo set. All product parts share the same origin.
bpy.ops.object.select_all(action='DESELECT')
for obj in product:
    obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'model.glb'), export_format='GLB',
                         use_selection=True, export_apply=True, export_yup=True)

# Dining table, runner, handmade saucer, linen napkin and a closed benching book.
box('Dining table', (155,92,5),(0,8,-2.52),oak,.45)
box('Linen table runner',(24,100,.14),(0,8,.05),linen,.06)
saucer = lathe('Turned drip saucer',[(.0001,0),(6.15,0),(6.38,.04),(6.58,.16),
    (6.67,.34),(6.66,.49),(6.56,.57),(6.42,.49),(5.96,.26),(.0001,.25)],ceramic)
saucer.location.z = .0013
for obj in (upper,lower,cap,lid_seal):
    obj.location.z = .0024
saucer.scale = (1.12,1.12,1)
b = box('Linen napkin',(16,21,.42),(-17,3,.21),linen,.19)
b.rotation_euler.z = .11
b = box('Benching book pages',(10.6,14.6,1.16),(14,12,.67),paper,.08)
b.rotation_euler.z = -.22
for z in (.10,1.30):
    b = box('Cloth-bound cover',(11,15,.19),(14,12,z),book,.08)
    b.rotation_euler.z = -.22
for x,y in [(-12,15),(-17,17)]:
    candlestick = lathe('Turned candlestick',[(.001,0),(2.2,0),(2.2,.22),(1.74,.38),
        (.96,.7),(.46,2.3),(.45,6.6),(.68,7),(1.04,7.2),(1.02,7.5),(.001,7.5)], brass)
    candlestick.location = (cm*x,cm*y,0)
    candle = disk('Unlit ivory taper',.76,7.48,paper,height=7.5)
    candle.location = candlestick.location
    wick = disk('Cotton wick',.075,14.95,gasket,height=.37)
    wick.location = candlestick.location
box('Dining room plaster',(190,3,80),(0,49,39),plaster,.10)


def aim(obj, target):
    obj.rotation_euler = (Vector(tuple(cm*x for x in target)) - obj.location).to_track_quat('-Z','Y').to_euler()


def light(name, pos, target, power, width, color):
    data = bpy.data.lights.new(name,'AREA')
    data.energy, data.shape, data.size, data.color = power,'DISK',cm*width,color
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location = tuple(cm*x for x in pos)
    aim(obj,target)


light('Late afternoon window',(-32,-16,45),(0,0,3),18,37,(1,.88,.73))
light('Sky from opposite wall',(14,35,25),(0,0,3),14,27,(.77,.88,1))
light('White bounce card',(20,-21,16),(0,0,4),5,27,(1,.95,.87))
world = bpy.data.worlds.new('Room ambient')
world.use_nodes = True
world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .19
scene.world = world
camera = bpy.data.objects.new('Product camera', bpy.data.cameras.new('Product camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.clip_start = .001
camera.data.lens = 55
scene.render.resolution_x, scene.render.resolution_y = 1080, 720


def draw(name, pos, target, lens):
    camera.location = tuple(cm*x for x in pos)
    camera.data.lens = lens
    aim(camera,target)
    scene.render.filepath = str(out/(name + '.png'))
    bpy.ops.render.render(write_still=True)


draw('hero',(20,-40,23),(0,0,4.5),55)

# Exploded product view isolates the mechanical connection.
upper.location.z = .033
cap.location.z = .033
upper.rotation_euler.z = cap.rotation_euler.z = math.radians(32)
draw('detail',(13,-29,12),(0,0,6.3),72)

# In use, the reserve has been flipped upright, the foil peeled, and the
# cup lid removed. Both upright vessels are supported by the saucer.
upper.location = (-.029,0,-.04165)
cap.location = (.022,-.092,-.0904)
lower.rotation_euler.x = math.pi
lower.location = (.052,0,.056)
lid_seal.location = (.099,-.061,.003)
lid_seal.rotation_euler = (.2,.18,-.58)
saucer.scale = (1.68,1.32,1)
draw('open',(14,-31,34),(1,-1,2.7),55)
