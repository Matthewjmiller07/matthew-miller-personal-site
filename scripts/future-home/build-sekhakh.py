"""Build the SEKHACH sukkah and render its three views with Blender 4.3+.

Run blender -b -t 8 -P scripts/future-home/build-sekhakh.py from the repository.
"""
from math import cos, sin, radians
from os import environ
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[2] / 'public/future-home/sekhakh'
rng = Random(121)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)


def material(name, color, roughness=.55, metal=0, grain=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    if grain:
        links = mat.node_tree.links
        coordinates = nodes.new('ShaderNodeTexCoord')
        direction = nodes.new('ShaderNodeVectorMath')
        direction.operation = 'MULTIPLY'
        direction.inputs[1].default_value = grain
        links.new(coordinates.outputs['Object'], direction.inputs[0])
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 13
        links.new(direction.outputs['Vector'], noise.inputs['Vector'])
        ramp = nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*(c * .52 for c in color), 1)
        ramp.color_ramp.elements[1].color = (*(c * 1.22 for c in color), 1)
        links.new(noise.outputs['Fac'], ramp.inputs[0])
        links.new(ramp.outputs[0], shader.inputs['Base Color'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .18
        bump.inputs['Distance'].default_value = .007
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs[0], shader.inputs['Normal'])
    return mat


def cube(name, location, size, mat, bevel=.003, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.parent = parent
    obj.location = location
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        modifier = obj.modifiers.new('Rounded edges', 'BEVEL')
        modifier.width, modifier.segments = bevel, 2
        obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return obj


def rod(name, start, end, radius, mat, parent=None, vertices=12):
    axis = Vector(end) - Vector(start)
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=axis.length)
    obj = bpy.context.object
    obj.name, obj.parent = name, parent
    obj.location = Vector(start) + axis / 2
    obj.rotation_euler = axis.to_track_quat('Z', 'Y').to_euler()
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


frame = material('Olive powder coat', (.074, .104, .074), .35, .45)
rail = material('Anodised support channels', (.23, .27, .24), .3, .73)
pin = material('Silicon bronze hinge pins', (.53, .32, .12), .29, .64)
canvas = material('Flax sailcloth', (.56, .49, .36), .94, grain=(23, 23, 23))
cedar = material('Oiled cedar', (.34, .17, .067), .53, grain=(.35, 6, 13))
bamboo = [material('Bamboo tone ' + str(i), (.42 + i*.067, .25 + i*.043, .10 + i*.020),
                   .54, grain=(11, .37, 13)) for i in range(5)]
black = material('Dark hardware', (.032, .041, .032), .43, .4)

for x in (-1.13, 1.13):
    for y in (-1.10, 1.10):
        cube('Square upright', (x, y, 1.055), (.073, .073, 2.11), frame, .007)
        cube('Foot plate', (x, y, .014), (.19, .18, .028), frame)
    cube('Sliding rail', (x, 0, 2.135), (.091, 2.32, .066), frame)
    cube('Inset runner', (x, 0, 2.173), (.041, 2.24, .014), rail)
    for y in (-1.07, 1.07):
        cube('Rail stop', (x, y, 2.19), (.067, .051, .043), pin)
    cube('Side textile', (x, 0, 1.075), (.017, 2.09, 1.88), canvas, .007)
    for y in (-1.048, 1.048):
        cube('Stitched side hem', (x * .992, y, 1.075), (.023, .018, 1.89), canvas)
for y in (-1.10, 1.10):
    cube('End cross member', (0, y, 2.106), (2.32, .064, .064), frame)
cube('Back textile', (0, 1.103, 1.075), (2.15, .017, 1.88), canvas, .006)
for z in (.14, 2.004):
    cube('Bottom or top fabric hem', (0, 1.092, z), (2.16, .021, .024), canvas)

COUNT, PITCH, BACK, HEIGHT = 6, .34, 1.02, 2.22
panels = []
for i in range(COUNT):
    panel = bpy.data.objects.new('RoofPanel' + str(i + 1), None)
    bpy.context.collection.objects.link(panel)
    panels.append(panel)
    for x in (-1.083, 1.083):
        # Vertical flanges cradle the wooden edges. Bamboo assemblies have no fasteners into the metal.
        cube('Support shoe', (x, -PITCH/2, -.018), (.102, .325, .036), rail, parent=panel)
        for offset in (-.047, .047):
            cube('Gravity saddle flange', (x + offset, -PITCH/2, .003), (.012, .318, .031), rail, parent=panel)
        hinge_z = .0
        rod('Hinge barrel', (x-.059, 0, hinge_z), (x+.059, 0, hinge_z), .021, black, panel)
        rod('Bronze pivot head', (x-.065, 0, hinge_z), (x+.065, 0, hinge_z), .012, pin, panel)
    for y in (-.022, -PITCH+.022):
        cube('Cedar cassette stretcher', (0, y, .022), (2.21, .028, .037), cedar, parent=panel)
    for x in (-1.05, 1.05):
        cube('Loose cassette end', (x, -PITCH/2, .015), (.069, .285, .031), cedar, parent=panel)
    for j in range(67):
        x = (j-33)*.0306 + rng.uniform(-.003, .003)
        rod('Bamboo slat', (x, -.031, .034), (x+rng.uniform(-.004,.004), -PITCH+.031, .034),
            rng.uniform(.008,.012), rng.choice(bamboo), panel, vertices=6)


def pose(angle):
    for i, panel in enumerate(panels):
        panel.location = (0, BACK-i*PITCH*cos(angle), HEIGHT+(i % 2)*PITCH*sin(angle))
        panel.rotation_euler.x = (-1 if i % 2 == 0 else 1) * angle


OUT.mkdir(parents=True, exist_ok=True)
pose(0)
product = list(bpy.context.scene.objects)

stone = material('Limestone pavers', (.45, .39, .30), .9, grain=(4, 4, 4))
wall = material('Warm lime render', (.63, .57, .46), .83, grain=(3, 3, 3))
oak = material('Patio oak', (.32, .194, .084), .72, grain=(.35, 5, 8))
ceramic = material('Unglazed pottery', (.36, .235, .145), .75)
white = material('Ivory ceramic place settings', (.76, .71, .59), .38)
leaf = material('Olive leaves', (.11, .16, .072), .79)
joints = material('Patio joints', (.19, .171, .144), .91)
cube('Foundation', (0, 0, -.145), (200, 200, .2), joints)
for i in range(-7, 8):
    for j in range(-7, 6):
        cube('Paver', (.63*i, .55*j, -.056), (.622, .542, .11), stone, .008)
cube('Garden wall', (0, 2.48, 1.05), (20, .28, 2.10), wall, .022)
cube('Wall coping', (0, 2.48, 2.11), (20, .36, .082), stone, .013)
for x, y in [(-.53,-.31), (.53,-.31), (-.53,.31), (.53,.31)]:
    cube('Table leg', (x, y, .372), (.055, .055, .74), oak,.005)
for k in range(8):
    cube('Tabletop slat', (0, (k-3.5)*.101, .766), (1.28, .098, .048), oak)
for x in (-.59, .59):
    for y in (-.19, .19):
        cube('Bench leg', (x-.03, y-.75, .21), (.073, .044, .42), oak)
for j in range(4):
    cube('Bench seat', (-.11, -.75+(j-1.5)*.088, .432), (1.32,.085,.039), oak)
for x in (-.41, .41):
    rod('Ceramic plate', (x,-.15,.792), (x,-.15,.801), .104, white, vertices=48)
    rod('Side plate', (x,-.15,.801), (x,-.15,.806), .074, white, vertices=40)
for x, y, scale in [(1.71,1.21,1), (-1.69,.76,.84)]:
    rod('Terracotta pot', (x,y,.015), (x,y,.33*scale), .18*scale, ceramic, vertices=24)
    rod('Planter rim', (x,y,.31*scale), (x,y,.34*scale), .195*scale, ceramic, vertices=24)
    for k in range(12):
        tip = (x+rng.uniform(-.38,.38)*scale, y+rng.uniform(-.38,.38)*scale, rng.uniform(.68,1.33)*scale)
        root = (x,y,.32*scale)
        rod('Olive branch', root, tip, .005, cedar, vertices=6)
        for j in range(6):
            point = Vector(root).lerp(Vector(tip), .38+j*.11)
            for side in (-1,1):
                twig = (point.x+side*rng.uniform(.037,.077), point.y+rng.uniform(-.05,.05), point.z+.055)
                rod('Leaf', point, twig, .013, leaf, vertices=5)

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 86
scene.render.resolution_x, scene.render.resolution_y = 1440, 960
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
world = scene.world
world.use_nodes = True
world.node_tree.nodes.get('Background').inputs[0].default_value = (.58, .67, .82, 1)
world.node_tree.nodes.get('Background').inputs[1].default_value = .39
bpy.ops.object.light_add(type='SUN', rotation=(radians(28), radians(-31), radians(-37)))
bpy.context.object.data.energy = 2.45
bpy.context.object.data.angle = radians(8)
bpy.ops.object.light_add(type='AREA', location=(1,-4.2,4.2))
fill=bpy.context.object
fill.rotation_euler=(Vector((0,0,1.1))-fill.location).to_track_quat('-Z','Y').to_euler()
fill.data.energy, fill.data.shape, fill.data.size = 430, 'DISK', 4.0
bpy.ops.object.camera_add()
camera = bpy.context.object
scene.camera = camera


def shot(name, location, target, lens):
    if environ.get('ROOF_SHOT', name) != name:
        return
    camera.location = location
    camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.lens = lens
    scene.render.filepath = str(OUT / name)
    bpy.ops.render.render(write_still=True)


shot('hero.webp', (4.65,-5.85,3.72), (0,0,1.17), 48)
pose(radians(45))
shot('detail.webp', (2.19,-.30,3.03), (.94,.52,2.31), 65)
pose(radians(73))
shot('open.webp', (3.90,-5.25,4.95), (0,.02,1.50), 51)


# Collapse the roof and frame into one mesh per moving panel or fixed frame.
# Keep the empty origins so the viewer can pose the train without moving the frame.
pose(0)
groups = [(parent, [obj for obj in product if obj.type == 'MESH' and obj.parent == parent])
          for parent in [None, *panels]]
for parent, group in groups:
    bpy.ops.object.select_all(action='DESELECT')
    for obj in group:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    combined = bpy.context.object
    combined.name = 'Sukkah frame and walls' if parent is None else parent.name + ' assembly'

bpy.ops.object.select_all(action='DESELECT')
for obj in bpy.context.scene.objects:
    if obj in panels or obj.name in {'Sukkah frame and walls', *(p.name + ' assembly' for p in panels)}:
        obj.select_set(True)
if not environ.get('ROOF_SHOT'):
    bpy.ops.export_scene.gltf(filepath=str(OUT / 'model.glb'), export_format='GLB', use_selection=True)
