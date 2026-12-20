"""Build KAVUA from the repository root.

    blender -b -t 8 -P scripts/future-home/kavua.py

Metres in the exported GLB. This is a product interpretation of the layered
adapter and controller in WO 2025/037196 A1 / IL 305577 B2, not manufacturing
CAD, a tested appliance, or a statement of safety or halachic approval.
"""
import bpy as b
import math
from math import pi
from mathutils import Vector
from pathlib import Path

b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
out = Path("public/future-home/kavua").resolve()
out.mkdir(parents=True, exist_ok=True)

def material(name, color, rough=.45, metal=0, emission=None):
    m = b.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if emission:
        p.inputs['Emission Color'].default_value = (*emission, 1)
        p.inputs['Emission Strength'].default_value = 2.2
    return m

glass = material('Smoked glass', (.018, .024, .027), .18)
graphite = material('Graphite housing', (.028, .034, .035), .32, .12)
iron = material('Ferromagnetic layer', (.065, .073, .075), .28, .8)
copper = material('Copper heat spreader', (.48, .16, .055), .24, .88)
ceramic = material('Warm ceramic top', (.64, .57, .45), .68)
steel = material('Brushed stainless steel', (.42, .47, .48), .22, .9)
black = material('Handle polymer', (.018, .021, .021), .52)
amber = material('Status light', (.36, .12, .018), .3, 0, (1, .32, .035))
teal = material('Ready light', (.015, .20, .17), .3, 0, (.02, .8, .55))
cream = material('Marking', (.78, .72, .58), .6)

def empty(name, location=(0, 0, 0), parent=None):
    b.ops.object.empty_add(location=location)
    o = b.context.object
    o.name = name
    o.parent = parent
    return o

root = empty('KAVUA')
lift = empty('PotLift', (0, 0, .049), root)

def keep_parent(o, parent):
    b.context.view_layer.update()
    world = o.matrix_world.copy()
    o.parent = parent
    o.matrix_world = world
    return o

def block(name, xyz, dims, mat, bevel=.003, parent=root):
    b.ops.mesh.primitive_cube_add(size=1, location=xyz)
    o = b.context.object
    o.name = name
    o.dimensions = dims
    b.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    if bevel:
        mod = o.modifiers.new('Rounded edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.harden_normals = True
    if parent:
        keep_parent(o, parent)
    return o

def cylinder(name, xyz, radius, depth, mat, vertices=64, parent=root):
    b.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=xyz)
    o = b.context.object
    o.name = name
    o.data.materials.append(mat)
    mod = o.modifiers.new('Soft rim', 'BEVEL')
    mod.width = min(.0015, depth * .18)
    mod.segments = 3
    mod.harden_normals = True
    if parent:
        keep_parent(o, parent)
    return o

def torus(name, xyz, major, minor, mat, parent=root):
    b.ops.mesh.primitive_torus_add(major_segments=64, minor_segments=8, location=xyz,
                                  major_radius=major, minor_radius=minor)
    o = b.context.object
    o.name = name
    o.data.materials.append(mat)
    if parent:
        keep_parent(o, parent)
    return o

# Portable induction base and a visible copper coil motif. The patent's
# controller is represented by the front rail, status lights and schedule dial.
block('Lower housing', (0, 0, .012), (.43, .34, .024), graphite, .012)
block('Glass surface', (0, .005, .031), (.42, .33, .014), glass, .009)
for radius in (.045, .064, .083, .102):
    torus('Induction coil', (0, .005, .040), radius, .0022, copper)
for x in (-.17, .17):
    for y in (-.125, .125):
        cylinder('Rubber foot', (x, y, -.004), .014, .012, black, 32)

# A shallow front controller remains physically separate from the hot adapter.
block('Dedicated controller', (0, -.171, .040), (.32, .044, .052), graphite, .009)
for x, mat in [(-.092, teal), (-.060, amber)]:
    cylinder('Controller indicator', (x, -.194, .042), .006, .003, mat, 32).rotation_euler.x = pi/2
for x in (.015, .064, .113):
    cylinder('Schedule dial', (x, -.195, .041), .016, .009, black, 48).rotation_euler.x = pi/2
    for a in range(0, 360, 45):
        q = math.radians(a)
        block('Dial tick', (x + math.sin(q)*.020, -.200, .041 + math.cos(q)*.020),
              (.0016, .002, .0045), cream, .0004)

# The disclosed adapter: a ferromagnetic layer beneath a copper/aluminium
# heat-spreading plate. The ceramic top and edge grips are interpretation.
cylinder('Iron adapter layer', (0, .005, .052), .118, .008, iron)
cylinder('Copper spreader layer', (0, .005, .0595), .115, .007, copper)
cylinder('Ceramic contact plate', (0, .005, .0665), .112, .007, ceramic)
for a in (0, pi):
    x, y = math.cos(a)*.126, .005 + math.sin(a)*.126
    block('Cool edge grip', (x, y, .061), (.029, .051, .018), black, .008)

# Representative cookware sample. It moves as one group in the inspector to
# reveal that the adapter stays over the coil when cookware is lifted.
cylinder('Pot base', (0, .005, .077), .086, .010, steel, parent=lift)
cylinder('Pot body', (0, .005, .119), .083, .080, steel, parent=lift)
cylinder('Dark interior', (0, .005, .160), .076, .003, black, parent=lift)
cylinder('Glass lid', (0, .005, .166), .081, .008, glass, parent=lift)
cylinder('Lid grip', (0, .005, .181), .018, .022, black, 48, lift)
for x in (-.105, .105):
    h = block('Pot handle', (x, .005, .130), (.060, .028, .022), black, .009, lift)

# Export before adding the studio environment. glTF exporter converts Blender
# Z-up to the required Y-up and embeds every buffer and material.
b.ops.export_scene.gltf(filepath=str(out/'model.glb'), export_apply=True,
                        export_yup=True, export_texcoords=False,
                        export_normals=True, export_materials='EXPORT')

# Studio counter, backsplash and understated kitchen props for the renders.
stone = material('Limestone counter', (.30, .25, .19), .76)
wood = material('Walnut board', (.16, .055, .020), .58)
paper = material('Recipe pages', (.72, .64, .49), .88)
green = material('Herb leaves', (.045, .19, .08), .82)
block('Counter', (0, 0, -.035), (2.4, 2.1, .07), stone, .004, None)
block('Backsplash', (0, .67, .45), (2.4, .06, .95), stone, .004, None)
board = block('Board', (-.40, .19, .018), (.31, .38, .035), wood, .014, None)
board.rotation_euler.z = -.13
for i, (x, y, r) in enumerate([(-.43,.20,.034),(-.37,.13,.027),(-.48,.09,.023)]):
    cylinder('Ingredient', (x,y,.060), r, .050, green if i==1 else ceramic, 48, None)
book = block('Recipe book', (.38,.18,.038), (.31,.42,.040), paper, .012, None)
book.rotation_euler.z = .11
block('Book spine', (.20,.15,.040), (.035,.42,.050), wood, .006, None).rotation_euler.z=.11

def aim(o, target):
    o.rotation_euler = (Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

for loc, power, size, color in [
    ((-.65,-.65,.85), 90, .55, (1,.80,.61)),
    ((.62,.18,.70), 58, .45, (.64,.80,1)),
    ((0,-.15,.50), 28, .30, (1,.94,.82))]:
    b.ops.object.light_add(type='AREA', location=loc)
    a=b.context.object; a.data.energy=power; a.data.size=size; a.data.color=color
    aim(a,(0,0,.07))

s.world=b.data.worlds.new('Kitchen studio')
s.world.color=(.025,.028,.030)
b.ops.object.camera_add()
cam=s.camera=b.context.object
cam.data.lens=56
cam.data.clip_start=.01
s.render.engine='BLENDER_EEVEE_NEXT'
s.render.resolution_percentage=100
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=90
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=-.7

def render(name, location, target, width, height):
    cam.location=location; aim(cam,target)
    s.render.resolution_x=width; s.render.resolution_y=height
    s.render.filepath=str(out/(name+'.webp'))
    b.ops.render.render(write_still=True)

# Contextual hero in normal working position.
render('hero', (.56,-.72,.54), (0,.01,.075), 1280, 800)
# Raised cookware exposes the permanent adapter and layered edge.
lift.location.z=.175
render('working', (.44,-.57,.42), (0,.01,.105), 1000, 800)
# Exploded materials view: separate disclosed iron and copper layers. This is
# only a render state; the downloadable model remains assembled.
lift.hide_render=True
b.data.objects['Iron adapter layer'].location.z=.081
b.data.objects['Copper spreader layer'].location.z=.105
b.data.objects['Ceramic contact plate'].location.z=.129
render('layers', (.38,-.48,.30), (0,.01,.085), 1000, 800)
