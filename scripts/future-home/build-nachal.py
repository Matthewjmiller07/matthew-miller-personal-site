"""Build NACHAL in Blender 4.3+: blender -b -t 8 -P scripts/future-home/build-nachal.py.

Renders are written as PNG next to the GLB for conversion to WebP.
"""
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[2] / 'public/future-home/nachal'


def material(name, color, roughness, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    return mat


def lathe(name, section, mat, start=0, sweep=tau, segments=96, close=False):
    """Revolve an (r, z) section in metres. Partial sections have closed end caps."""
    full = sweep == tau
    rings = segments if full else segments + 1
    points = []
    for i in range(rings):
        a = start + sweep * i / segments
        points.extend((r * cos(a), r * sin(a), z) for r, z in section)
    count = len(section)
    edges = count if close else count - 1
    faces = []
    for i in range(segments):
        a, b = i * count, ((i + 1) % rings) * count
        for k in range(edges):
            end = (k + 1) % count
            faces.append((a + k, b + k, b + end, a + end))
    if full and not close:
        faces.extend([tuple(i * count for i in reversed(range(rings))),
                      tuple(i * count + count - 1 for i in range(rings))])
    if not full:
        faces.extend([tuple(range(count)), tuple(reversed(range((rings-1)*count, rings*count)))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


def cube(name, loc, size, mat, bevel=0.002):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    mod = obj.modifiers.new('Soft edges', 'BEVEL')
    mod.width, mod.segments = bevel, 4
    obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return obj


def material_texture(mat, scale, detail, low, high, bump_strength, distance, stretch=None):
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = detail
    if stretch:
        coords = nodes.new('ShaderNodeTexCoord')
        vector = nodes.new('ShaderNodeVectorMath')
        vector.operation = 'MULTIPLY'
        vector.inputs[1].default_value = stretch
        link(coords.outputs['Object'], vector.inputs[0])
        link(vector.outputs['Vector'], noise.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*low, 1)
    ramp.color_ramp.elements[1].color = (*high, 1)
    link(noise.outputs['Fac'], ramp.inputs[0])
    shader = nodes.get('Principled BSDF')
    link(ramp.outputs['Color'], shader.inputs['Base Color'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = bump_strength
    bump.inputs['Distance'].default_value = distance
    link(noise.outputs['Fac'], bump.inputs['Height'])
    link(bump.outputs[0], shader.inputs['Normal'])


def make_product():
    glaze = material('Glazed porcelain · peacock', (.023, .145, .158), .23)
    steel = material('Satin stainless steel', (.43, .47, .48), .24, .85)
    bronze = material('Satin champagne finish', (.62, .39, .20), .26, .79)
    collector = lathe('Reservoir and stem', [
        (.002, .001), (.027, .001), (.031, .003), (.032, .005), (.031, .007),
        (.025, .009), (.014, .011), (.009, .016), (.007, .024), (.007, .049),
        (.009, .055), (.016, .059), (.023, .061), (.027, .067), (.029, .080),
        (.034, .095), (.040, .104), (.050, .111), (.052, .113), (.053, .114),
        (.053, .116), (.051, .117), (.049, .115), (.048, .112), (.038, .106),
        (.032, .097), (.026, .083), (.022, .070), (.018, .066),
        (.009, .065), (.004, .066), (.004, .079), (.002, .079)
    ], glaze)
    foot = lathe('Bronze foot band', [
        (.0308, .003), (.032, .004), (.0321, .005), (.0318, .006),
        (.031, .0065), (.0306, .005)
    ], bronze, close=True)
    lip = lathe('Bronze collector rim', [
        (.0505, .1148), (.0529, .1148), (.0535, .1156), (.0534, .1164),
        (.0527, .117), (.0508, .1169), (.0504, .116)
    ], bronze, close=True)
    drain = lathe('Drain collar', [
        (.0336, .102), (.0484, .112), (.0505, .1149), (.0493, .115),
        (.0472, .1137), (.0329, .105), (.0328, .103)
    ], steel, close=True)
    for i in range(12):
        lathe('Drain bridge', [
            (.0225, .099), (.034, .102), (.034, .105), (.031, .104),
            (.022, .102), (.0216, .101)
        ], steel, i*tau/12, tau/12 - .09, 7, close=True).parent = drain
    ferrule = lathe('Insert socket', [
        (.0175, .089), (.020, .089), (.0225, .099), (.022, .102),
        (.0194, .103), (.0177, .101)
    ], steel, close=True)
    ferrule.parent = drain
    cup = lathe('WineCup', [
        (.002, .086), (.014, .086), (.0165, .088), (.0175, .091),
        (.018, .100), (.019, .109), (.021, .119), (.025, .132),
        (.029, .142), (.032, .149), (.034, .153), (.0342, .1548),
        (.0335, .156), (.0321, .156), (.0314, .155), (.031, .152),
        (.027, .143), (.023, .134), (.0195, .123), (.017, .113),
        (.0158, .105), (.0145, .097), (.0105, .0935), (.002, .093)
    ], glaze)
    band = lathe('Cup lip trim', [
        (.0334, .1525), (.0343, .153), (.035, .1544), (.0345, .1558),
        (.0335, .1563), (.0323, .1564), (.0316, .1558), (.0316, .155),
        (.0328, .1547)
    ], bronze, close=True)
    band.parent = cup
    return collector, foot, lip, drain, cup


def setup_scene():
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 56
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 780
    scene.render.resolution_percentage = 100
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.43, .47, .53, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .28
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.look = 'AgX - Medium High Contrast'


def area(name, loc, target, power, size, color):
    bpy.ops.object.light_add(type='AREA', location=loc)
    light = bpy.context.object
    light.name = name
    light.rotation_euler = (Vector(target) - light.location).to_track_quat('-Z', 'Y').to_euler()
    light.data.energy, light.data.size, light.data.color = power, size, color


def render(name, loc, target, lens, focus=None):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object
    cam.data.lens = lens
    cam.data.clip_start = .005
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    if focus:
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = (Vector(focus) - cam.location).length
        cam.data.dof.aperture_fstop = 5.6
    scene = bpy.context.scene
    scene.camera = cam
    scene.render.filepath = str(OUT / (name + '.png'))
    bpy.ops.render.render(write_still=True)


def dining_table():
    oak = material('Dining table oak', (.16, .075, .033), .53)
    material_texture(oak, 16, 3, (.046, .018, .007), (.27, .128, .051), .16, .00024, (6, .36, 4))
    cube('Dining tabletop', (0, 0, -.017), (1.25, 1.6, .034), oak, .004)
    wall = material('Warm limestone wall', (.26, .22, .17), .9)
    cube('Dining room wall', (0, .85, .65), (2.5, .10, 1.6), wall)
    linen = material('Natural linen', (.62, .53, .40), .85)
    material_texture(linen, 240, 2, (.34, .26, .18), (.76, .67, .54), .18, .00025)
    napkin = cube('Folded linen napkin', (.164, .045, .004), (.145, .125, .008), linen, .003)
    napkin.rotation_euler.z = -.14
    plate = material('Ivory stoneware', (.64, .59, .49), .31)
    place = lathe('Stoneware place setting', [
        (.002, .002), (.057, .002), (.065, .003), (.089, .012),
        (.104, .0145), (.106, .016), (.105, .018), (.102, .019),
        (.089, .017), (.068, .009), (.002, .008)
    ], plate)
    place.location = (-.145, .115, 0)
    steel = bpy.data.materials['Satin stainless steel']
    knife = cube('Table knife handle', (.145, -.052, .004), (.087, .011, .008), steel, .0035)
    knife.rotation_euler.z = .08
    blade = cube('Knife blade', (.225, -.046, .004), (.082, .015, .003), steel, .0014)
    blade.rotation_euler.z = .08
    vessel = material('Wine bottle · olive', (.023, .038, .015), .24)
    bottle = lathe('Wine bottle', [
        (.002, .002), (.033, .002), (.037, .006), (.038, .014), (.038, .187),
        (.036, .199), (.030, .213), (.020, .228), (.014, .241), (.013, .276),
        (.0145, .278), (.0145, .285), (.002, .285)
    ], vessel)
    bottle.location = (.095, .235, 0)
    label = lathe('Paper wine label', [(.0381, .046), (.0382, .050), (.0382, .113), (.0381, .114)],
                  linen, -2.8, 2.2, 34)
    label.parent = bottle
    area('Window', (-.46, -.36, .52), (0, 0, .08), 23, .33, (1, .90, .78))
    area('Window bounce', (.22, -.22, .32), (0, 0, .11), 8, .24, (.73, .86, 1))
    area('Rear reflection', (.23, .34, .48), (0, 0, .10), 16, .20, (1, .79, .55))


def main():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    OUT.mkdir(parents=True, exist_ok=True)
    base, foot, lip, drain, cup = make_product()
    for obj in bpy.context.scene.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT / 'model.glb'), export_format='GLB',
                              use_selection=True, export_yup=True, export_animations=False)
    setup_scene()
    dining_table()
    wine = material('Red wine', (.085, .007, .014), .18)
    contents = lathe('Wine meniscus', [
        (.002, .094), (.015, .104), (.019, .120), (.025, .138), (.0295, .149),
        (.0295, .150), (.0286, .149), (.002, .149)
    ], wine)
    render('hero', (.245, -.43, .23), (0, .018, .082), 59, (0, 0, .10))

    # Illustrative drops show the flow path, without simulating capture performance.
    for pos, scale in [
        ((.020, -.024, .154), (.002, .0017, .0035)),
        ((.019, -.029, .132), (.002, .002, .003)),
        ((.018, -.031, .112), (.0028, .0025, .001))
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=pos)
        drop = bpy.context.object
        drop.name = 'Illustrative overflow drop'
        drop.scale = scale
        drop.data.materials.append(wine)
        for face in drop.data.polygons:
            face.use_smooth = True
    render('detail', (.138, -.255, .225), (0, 0, .123), 81)

    for obj in list(bpy.context.scene.objects):
        if obj.name.startswith('Illustrative overflow drop') or obj == contents:
            obj.hide_render = True
    # Place all three disassembled pieces on the tabletop with visible contact shadows.
    cup.location = (-.105, -.004, -.086)
    drain.location = (.092, -.012, -.087)
    for name in ('Folded linen napkin', 'Table knife handle', 'Knife blade'):
        bpy.data.objects[name].hide_render = True
    for obj in (base, foot, lip):
        obj.location.y = .018
    bpy.context.scene.cycles.samples = 40
    render('open', (.075, -.425, .309), (-.006, .008, .055), 53)


if __name__ == '__main__':
    main()
