import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = os.path.join(ROOT, "public", "future-home", "shomer")
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metallic=0.0, roughness=0.45):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


IVORY = material("Warm ivory polymer", (0.74, 0.73, 0.67), 0.0, 0.36)
TEAL = material("Tactile teal slider", (0.035, 0.28, 0.29), 0.05, 0.28)
BRASS = material("Encapsulated magnet", (0.67, 0.39, 0.11), 0.82, 0.2)
CHARCOAL = material("Sensor insert", (0.035, 0.045, 0.052), 0.05, 0.31)
STEEL = material("Refrigerator steel", (0.57, 0.62, 0.64), 0.72, 0.24)
GASKET = material("Door gasket", (0.035, 0.042, 0.045), 0.0, 0.5)
GLASS = material("Shelf glass", (0.28, 0.53, 0.58), 0.05, 0.14)
WOOD = material("Kitchen oak", (0.33, 0.16, 0.065), 0.0, 0.42)
GREEN = material("Herb jar", (0.20, 0.38, 0.16), 0.0, 0.42)


def box(name, size, location, mat, bevel=0.002, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new("Soft manufactured edge", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def cylinder(name, radius, depth, location, mat, rotation=(0, 0, 0), parent=None, vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Soft rim", "BEVEL")
    bevel.width = min(radius, depth) * 0.12
    bevel.segments = 3
    if parent:
        obj.parent = parent
    return obj


def torus(name, major, minor, location, mat, rotation=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=48, minor_segments=10, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_switch(export_root):
    fixed = bpy.data.objects.new("Housing", None)
    bpy.context.collection.objects.link(fixed)
    fixed.parent = export_root

    # Low profile housing, open at the right so the slider can cross the appliance sensor.
    box("HousingBase", (0.096, 0.010, 0.058), (0, 0.005, 0), IVORY, 0.004, fixed)
    box("HousingLeftRail", (0.010, 0.020, 0.058), (-0.043, 0.015, 0), IVORY, 0.003, fixed)
    box("HousingBackRail", (0.083, 0.020, 0.009), (-0.001, 0.015, -0.0245), IVORY, 0.003, fixed)
    box("HousingFrontRail", (0.083, 0.020, 0.009), (-0.001, 0.015, 0.0245), IVORY, 0.003, fixed)
    box("HousingBridge", (0.032, 0.006, 0.040), (-0.025, 0.026, 0), IVORY, 0.003, fixed)

    # Calibration ridges described and drawn in Figs. 3 and 4.
    for i in range(12):
        x = -0.029 + i * 0.0046
        box(f"TrackRidge{i+1:02d}", (0.0012, 0.0022, 0.026), (x, 0.012, 0), CHARCOAL, 0.0004, fixed)

    # A small appliance jamb and reed-sensor marker are included in the model to explain placement.
    box("ApplianceJamb", (0.022, 0.014, 0.076), (0.059, 0.007, 0), STEEL, 0.003, fixed)
    box("EmbeddedSensor", (0.008, 0.004, 0.029), (0.058, 0.016, 0), CHARCOAL, 0.002, fixed)

    slider = bpy.data.objects.new("Slider", None)
    bpy.context.collection.objects.link(slider)
    slider.parent = export_root
    slider.location.x = 0.014
    box("SliderTongue", (0.076, 0.0075, 0.031), (0, 0.025, 0), TEAL, 0.003, slider)
    box("SliderGrip", (0.009, 0.018, 0.043), (0.034, 0.032, 0), TEAL, 0.003, slider)
    for i in range(17):
        x = -0.031 + i * 0.0037
        box(f"GripRib{i+1:02d}", (0.0011, 0.0024, 0.034), (x, 0.0301, 0), IVORY, 0.00035, slider)
    cylinder("Magnet", 0.0082, 0.004, (0.019, 0.032, 0), BRASS, rotation=(math.pi / 2, 0, 0), parent=slider)
    torus("MagnetBezel", 0.0096, 0.0011, (0.019, 0.0342, 0), IVORY, rotation=(math.pi / 2, 0, 0), parent=slider)
    return fixed, slider


def camera_at(location, target, lens=55):
    bpy.ops.object.camera_add(location=location)
    cam = bpy.context.object
    cam.data.lens = lens
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def setup_render():
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 192
    scene.cycles.use_denoising = False
    scene.cycles.adaptive_threshold = 0.018
    scene.cycles.max_bounces = 7
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 960
    scene.render.resolution_percentage = 50 if os.environ.get('SHOMER_DRAFT') else 100
    if os.environ.get('SHOMER_DRAFT'):
        scene.cycles.samples = 16
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.quality = 90
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new("Studio world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (0.42, 0.48, 0.56, 1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value = 0.26
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -0.65
    scene.render.image_settings.color_depth = '8'



def area(name, loc, target, power, size, color=(1, 1, 1), size_y=None):
    bpy.ops.object.light_add(type='AREA', location=loc)
    light = bpy.context.object
    light.name = name
    light.data.energy = power
    light.data.color = color
    light.data.shape = 'RECTANGLE' if size_y else 'DISK'
    light.data.size = size
    if size_y:
        light.data.size_y = size_y
    light.rotation_euler = (Vector(target) - light.location).to_track_quat('-Z', 'Y').to_euler()
    return light


def textured(name, shade, metallic, roughness, scale, stretch, accent, strength=0.12):
    """Small procedural grain and variation, used in the render set only."""
    m = material(name, shade, metallic, roughness)
    n, links = m.node_tree.nodes, m.node_tree.links
    p = n.get('Principled BSDF')
    coord = n.new('ShaderNodeTexCoord')
    mapping = n.new('ShaderNodeVectorMath')
    mapping.operation = 'MULTIPLY'
    mapping.inputs[1].default_value = stretch
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 2
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .17
    ramp.color_ramp.elements[0].color = (*shade, 1)
    ramp.color_ramp.elements[1].position = .83
    ramp.color_ramp.elements[1].color = (*accent, 1)
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = .0005
    links.new(coord.outputs['Generated'], mapping.inputs[0])
    links.new(mapping.outputs[0], noise.inputs['Vector'])
    links.new(noise.outputs['Fac'], ramp.inputs[0])
    links.new(ramp.outputs[0], p.inputs['Base Color'])
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs[0], p.inputs['Normal'])
    return m


def sphere(name, size, loc, m, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    o.data.materials.append(m)
    for poly in o.data.polygons:
        poly.use_smooth = True
    if parent:
        o.parent = parent
    return o


def group(name, parent=None):
    g = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(g)
    if parent:
        g.parent = parent
    return g


def text_label(name, text, loc, size, m, parent, rotation=(math.pi / 2, 0, math.pi)):
    # Face the appliance front (+Y), with up along +Z.
    bpy.ops.object.text_add(location=loc, rotation=rotation)
    o = bpy.context.object
    o.name = name
    o.data.body = text
    o.data.align_x = 'CENTER'
    o.data.size = size
    o.data.extrude = .00008
    o.data.materials.append(m)
    o.parent = parent
    return o


def render(path, cam_location, target, lens=58):
    if os.environ.get('SHOMER_RENDER_ONLY') and os.environ['SHOMER_RENDER_ONLY'] != path:
        return
    old = bpy.context.scene.camera
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    camera_at(cam_location, target, lens)
    render_dir = os.environ.get('SHOMER_RENDER_DIR', OUT)
    os.makedirs(render_dir, exist_ok=True)
    bpy.context.scene.render.filepath = os.path.join(render_dir, path)
    bpy.ops.render.render(write_still=True)


export_root = bpy.data.objects.new("SHOMER", None)
bpy.context.collection.objects.link(export_root)
fixed, slider = add_switch(export_root)

# Export the explanatory product assembly before adding photographic set dressing.
bpy.ops.object.select_all(action='DESELECT')
export_root.select_set(True)
for child in export_root.children_recursive:
    child.select_set(True)
bpy.context.view_layer.objects.active = export_root
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "model.glb"),
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_materials='EXPORT',
)

setup_render()

# Build a complete, full-scale French-door refrigerator in a kitchen. The GLB above
# remains the compact, operable accessory rather than a dollhouse-scale appliance.
set_root = group('KitchenSet')
fridge = group('French door refrigerator', set_root)
stainless = textured('Brushed stainless steel', (.31, .34, .36), .86, .28, 55, (1, 1, .07), (.48, .50, .51), .17)
trim = material('Satin metal handles', (.37, .40, .41), .85, .24)
white = material('Warm white enamel liner', (.83, .84, .83), 0.0, .34)
soft_gray = material('Shelf trim', (.62, .66, .68), .1, .36)
dark = material('Appliance shadow and seal', (.029, .037, .043), 0, .64)
cool_glass = material('Tinted tempered glass', (.65, .83, .86), .03, .16)
cool_glass.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value = .66
drawer_clear = material('Translucent crisper and door bins', (.70, .83, .85), 0, .25)
drawer_clear.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value = .42
navy = material('Deep blue paper', (.055, .17, .29), 0, .65)
cream = material('Cream carton', (.86, .79, .62), 0, .65)
juice = material('Orange juice', (.73, .28, .025), 0, .33)
red = material('Red apple', (.55, .035, .018), 0, .27)
apple = material('Green apple', (.32, .46, .07), 0, .4)
leaf = material('Leaf green', (.08, .27, .045), 0, .49)
yellow = material('Lemon', (.85, .58, .045), 0, .44)
glass_jar = material('Jar glass', (.52, .65, .58), .05, .12)
glass_jar.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value = .62

# Cabinet shell: real cavity, deep shelves and a separate freezer drawer.
box('Left insulated side', (.052, .725, 1.79), (-.435, -.015, .945), stainless, .009, fridge)
box('Right insulated side', (.052, .725, 1.79), (.435, -.015, .945), stainless, .009, fridge)
box('Cabinet rear', (.82, .055, 1.79), (0, -.345, .945), white, .008, fridge)
box('Insulated roof', (.92, .725, .064), (0, -.015, 1.802), stainless, .011, fridge)
box('Freezer body', (.82, .68, .59), (0, -.012, .372), dark, .008, fridge)
box('Divider above freezer', (.82, .690, .055), (0, -.001, .696), white, .008, fridge)
for x in (-.402, .402):
    box('Molded inner liner', (.018, .65, 1.08), (x, -.003, 1.238), white, .008, fridge)
box('Cavity ceiling', (.79, .65, .045), (0, -.001, 1.757), white, .008, fridge)
box('Upper front frame', (.82, .072, .090), (0, .326, 1.752), white, .009, fridge)
for x in (-.414, .414):
    box('Side front frame', (.05, .072, 1.06), (x, .326, 1.23), white, .006, fridge)
box('Rear air duct', (.18, .043, .61), (0, -.302, 1.35), soft_gray, .018, fridge)
for i in range(8):
    box('Rear air vent', (.107, .004, .011), (0, -.278, 1.17+i*.045), dark, .003, fridge)

for z in (1.53, 1.27, 1.01):
    box('Tempered shelf', (.785, .57, .009), (0, -.016, z), cool_glass, .002, fridge)
    box('Shelf aluminum edge', (.79, .026, .021), (0, .275, z), trim, .003, fridge)
    for x in (-.397, .397):
        box('Shelf rail', (.015, .59, .026), (x, -.016, z-.01), white, .003, fridge)

# Two translucent produce drawers. The front has a recessed pull and clear lip.
for x in (-.197, .197):
    box('Crisper floor', (.376, .51, .025), (x, -.012, .74), white, .007, fridge)
    box('Crisper front', (.37, .025, .213), (x, .25, .838), drawer_clear, .018, fridge)
    box('Crisper pull', (.21, .031, .024), (x, .265, .920), soft_gray, .005, fridge)
    for dx in (-.175, .175):
        box('Crisper side', (.017, .51, .17), (x+dx, -.003, .82), drawer_clear, .005, fridge)

# Freezer drawer, sealed top joint, toe kick and handle.
box('Freezer black perimeter', (.914, .105, .61), (0, .352, .373), dark, .013, fridge)
box('Freezer brushed front', (.893, .099, .592), (0, .411, .373), stainless, .021, fridge)
box('Freezer handle', (.64, .033, .037), (0, .486, .59), trim, .014, fridge)
for x in (-.29, .29):
    box('Freezer handle mount', (.039, .05, .031), (x, .46, .59), trim, .008, fridge)
box('Recessed toe kick', (.87, .060, .055), (0, .305, .045), dark, .006, fridge)
for x in (-.34, .34):
    cylinder('Adjustable refrigerator foot', .028, .045, (x, .18, .026), dark, parent=fridge)

# Left French door is closed; right door opens on a full hinge, exposing molded bins.
box('Closed left door seal', (.451, .095, 1.102), (-.229, .352, 1.246), dark, .012, fridge)
box('Closed left stainless door', (.441, .105, 1.095), (-.231, .412, 1.246), stainless, .018, fridge)
box('Left door vertical handle', (.031, .043, .61), (-.055, .493, 1.28), trim, .014, fridge)
for z in (.994, 1.565):
    box('Handle standoff', (.034, .051, .031), (-.055, .462, z), trim, .006, fridge)
text_label('Neutral appliance brand', 'ATELIER', (-.315, .467, 1.727), .017, trim, fridge)

door = group('Open right French door', fridge)
box('Right door outer steel', (.449, .092, 1.096), (-.224, .047, 0), stainless, .019, door)
box('Molded white door interior', (.424, .045, 1.064), (-.224, -.016, 0), white, .016, door)
for x in (-.421, -.027):
    box('Vertical magnetic gasket', (.015, .022, 1.045), (x, -.046, 0), dark, .007, door)
for z in (-.522, .522):
    box('Horizontal magnetic gasket', (.401, .021, .015), (-.224, -.046, z), dark, .006, door)
for z in (-.37, -.07, .245):
    box('Molded bin bottom', (.36, .135, .029), (-.224, -.091, z), white, .008, door)
    box('Clear door bin front', (.36, .018, .085), (-.224, -.153, z+.052), drawer_clear, .006, door)
    box('Door bin upper lip', (.361, .024, .018), (-.224, -.157, z+.096), soft_gray, .005, door)
    for x in (-.393, -.055):
        box('Door bin return', (.017, .13, .092), (x, -.09, z+.052), drawer_clear, .005, door)
box('Right door vertical handle', (.031, .043, .61), (-.397, .123, 0.035), trim, .014, door)
for z in (-.25, .32):
    box('Right handle standoff', (.034, .05, .031), (-.397, .093, z), trim, .006, door)
door.location = (.453, .354, 1.246)
door.rotation_euler.z = math.radians(-139)
for z in (.725, 1.765):
    cylinder('Upper door hinge', .024, .022, (.45, .353, z), trim, parent=fridge)


def bottle(name, x, y, base, h, radius, body, cap, parent, label=None):
    cylinder(name+' body', radius, h*.78, (x, y, base+h*.39), body, parent=parent, vertices=40)
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=radius, radius2=radius*.46, depth=h*.15, location=(x,y,base+h*.855))
    shoulder = bpy.context.object
    shoulder.name = name+' shoulder'
    shoulder.data.materials.append(body)
    shoulder.parent = parent
    cylinder(name+' cap', radius*.51, h*.075, (x, y, base+h*.967), cap, parent=parent, vertices=32)
    if label:
        cylinder(name+' paper label', radius+.0006, h*.35, (x,y,base+h*.40), label, parent=parent, vertices=40)


def carton(name, x, y, z, w, h, base, label, parent):
    box(name, (w, w*.85, h), (x, y, z+h/2), base, .004, parent)
    box(name+' paper graphics', (w*.94, .001, h*.43), (x, y+w*.425+.001, z+h*.48), label, .002, parent)
    box(name+' folded top', (w*.94, w*.37, .018), (x,y,z+h+.007), base, .003, parent)
    cylinder(name+' screw top', w*.14, .013, (x+w*.18,y,z+h+.015), white, parent=parent, vertices=24)


# Ordinary groceries at correct scale, upright on shelves rather than stray cylinders.
carton('Milk carton', .09, -.06, 1.541, .091, .175, cream, navy, fridge)
text_label('Milk label', 'MILK', (.09, -.019, 1.612), .016, white, fridge)
bottle('Juice bottle', .27, -.10, 1.541, .189, .041, juice, navy, fridge, cream)
for x, y, name in ((.08, .09, 'Yogurt'), (.18, .09, 'Yogurt'), (.28, .09, 'Yogurt')):
    cylinder(name, .038, .063, (x,y,1.313), cream, parent=fridge, vertices=40)
    cylinder(name+' blue foil lid', .040, .005, (x,y,1.347), navy, parent=fridge, vertices=40)
box('Leftover container', (.22,.19,.095), (.14,-.12,1.33), drawer_clear, .018, fridge)
box('Leftover container lid', (.23,.20,.013), (.14,-.12,1.381), leaf, .008, fridge)
box('Egg carton', (.20,.14,.065), (.19,-.07,1.057), cream, .018, fridge)
for i in range(3):
    for j in range(2):
        sphere('Egg', (.025,.025,.033), (.122+i*.069,-.102+j*.064,1.101), cream, fridge)
for i,(x,y) in enumerate(((.11,.05),(.22,.02),(.30,.10),(.12,-.10),(.28,-.09))):
    m = red if i%2 else apple
    sphere('Apple in crisper', (.037,.038,.036), (x,y,.789), m, fridge)
    cylinder('Apple stem', .0028, .016, (x,y,.829), WOOD, parent=fridge, vertices=12)
for i in range(6):
    sphere('Lemon in left crisper', (.037,.027,.027), (-.33+(i%3)*.10,-.10+(i//3)*.10,.791), yellow, fridge)

# Door contents are attached to the hinged door in its own coordinate system.
bottle('Door bottle', -.31,-.086,-.355,.205,.036,juice,navy,door,cream)
bottle('Sparkling bottle', -.15,-.085,-.355,.223,.033,glass_jar,trim,door,cream)
bottle('Dressing', -.32,-.091,-.055,.141,.035,cream,leaf,door,navy)
bottle('Mustard jar', -.20,-.084,-.055,.117,.038,yellow,dark,door,cream)
bottle('Jam jar', -.11,-.085,-.055,.109,.034,red,trim,door,cream)
for x in (-.30,-.18):
    cylinder('Small dairy pot', .036,.065,(x,-.08,.292),cream,parent=door,vertices=40)
    cylinder('Dairy pot foil lid', .038,.006,(x,-.08,.326),navy,parent=door,vertices=40)

# Architectural environment: matte oak, stone countertop, tile grooves and a floor.
oak = textured('Natural oak grain', (.30,.15,.066), 0, .43, 4.5, (2.5, 12, .13), (.48,.29,.13), .23)
oak_floor = textured('Wide washed oak floor', (.33,.23,.14), 0, .55, 4.3, (.13, 12, 1), (.46,.34,.22), .15)
stone = textured('Honed ivory quartz', (.60,.58,.52), 0, .52, 32, (1,1,1), (.76,.74,.67), .11)
plaster = textured('Warm plaster wall', (.63,.59,.52), 0, .75, 15, (1,1,1), (.69,.65,.58), .10)
sage = material('Sage painted cabinetry', (.20,.29,.25), 0, .49)
tile = material('Cream ceramic backsplash', (.75,.73,.66), 0, .31)
box('Back wall', (6.8,.12,3.1), (0,-.63,1.55), plaster, .002, set_root)
box('Floor under boards', (7,6.0,.07), (0,1.9,-.052), oak_floor, .001, set_root)
for i in range(17):
    for j in range(3):
        box('Oak plank', (2.24,.296,.012), (-2.26+j*2.25+(i%2)*.08,-.52+i*.30,-.006), oak_floor, .0015,set_root)

for side, xs in ((-1,(-.82,-1.42,-2.02)), (1,(1.13,1.73,2.33))):
    for x in xs:
        box('Base cabinet box', (.59,.61,.865), (x,-.074,.46), oak, .006, set_root)
        box('Sage slab cabinet door', (.567,.041,.768), (x,.254,.49), sage,.008,set_root)
        box('Brushed cabinet pull', (.22,.027,.021), (x,.291,.79), trim,.006,set_root)
        box('Cabinet toe kick', (.59,.043,.087), (x,.214,.06), dark,.003,set_root)
        box('Stone counter', (.60,.68,.046), (x,-.062,.931), stone,.004,set_root)
        for row in range(5):
            for col in range(3):
                box('Ceramic backsplash tile', (.196,.019,.098), (x-.20+col*.20,-.557,1.010+row*.103), tile,.002,set_root)
        box('Upper oak cabinet', (.59,.36,.69), (x,-.30,1.89), oak,.007,set_root)
        box('Upper cabinet face', (.565,.032,.665), (x,-.096,1.89), oak,.005,set_root)
        box('Upper cabinet finger pull', (.17,.019,.019), (x,-.069,1.595), trim,.005,set_root)

# A ceramic fruit bowl and cutting board lend scale without distracting from the fridge.
cylinder('Stoneware fruit bowl base', .125,.045,(-1.00,.04,.98),cream,parent=set_root,vertices=48)
torus('Fruit bowl rim', .122,.013,(-1.00,.04,1.01),cream,parent=set_root)
for i,(x,y) in enumerate(((-1.05,.04),(-.95,.07),(-1.01,-.025))):
    sphere('Counter lemon',(.045,.035,.035),(x,y,1.041),yellow,set_root)
box('Oak cutting board',(.32,.23,.026),(1.44,.03,.971),oak,.014,set_root)

# Mount at real scale against the frame, close to the depicted magnetic sensor.
export_root.location = (.185,.366,1.752)

# The inspector can now open the complete refrigerator, with the same named Slider
# joint. Export only the fridge and accessory, not the room or lights. Rotate the
# group for a +Z-facing, Y-up glTF, then restore the scene for photography.
context = group('Installed SHOMER refrigerator')
fridge.parent = context
export_root.parent = context
context.rotation_euler.z = math.pi
slider.location.x = .014
bevels = []
steel_slots = []
interactive_steel = material('Interactive satin stainless', (.42, .46, .48), .54, .32)
for obj in fridge.children_recursive:
    if obj.type == 'MESH':
        for index, m in enumerate(obj.data.materials):
            if m == stainless:
                steel_slots.append((obj, index))
                obj.data.materials[index] = interactive_steel
    for mod in obj.modifiers:
        if mod.type == 'BEVEL' and mod.width < .012:
            bevels.append((mod, mod.segments))
            mod.segments = 1
bpy.ops.object.select_all(action='DESELECT')
context.select_set(True)
for obj in context.children_recursive:
    obj.select_set(True)
bpy.context.view_layer.objects.active = context
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'fridge.glb'), export_format='GLB',
                         use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT')
for mod, segments in bevels:
    mod.segments = segments
for obj, index in steel_slots:
    obj.data.materials[index] = stainless
fridge.parent = set_root
export_root.parent = None
bpy.data.objects.remove(context, do_unlink=True)
if os.environ.get('SHOMER_CONTEXT_ONLY'):
    raise SystemExit(0)

slider.location.x = .030
key = area('Window key', (-2.8,2.7,2.85), (0,0,1.1), 650, 2.0, (1,.92,.82), 2.7)
fill = area('Large front fill', (1.10,3.0,2.30), (0,.10,1.2), 215, 2.4, (.84,.92,1), 1.8)
top = area('Overhead softbox', (.1,-.05,2.92), (0,.1,.7), 210, 1.65, (1,.90,.76))
interior_bounce = area('Daylight reflected into open refrigerator', (.28,.62,1.32), (.12,-.15,1.37), 6, .31, (.89,.94,1))

# The hero establishes the entire appliance and the open French door before a close crop.
render('hero.webp', (1.28,4.25,2.05), (.10,.06,1.01), 46)

# Installed working shot: an actual door frame, gasket, shelf, and contents surround the switch.
detail = area('Close-up bounce', (-.25,1.0,1.95), (.185,.366,1.752), 7, .42, (1,.96,.89))
detail_interior = area('Photographer bounce through open door', (.12,.78,1.52), (.12,-.1,1.58), 12, .35, (.95,.98,1))
render('working.webp', (.36,.98,1.712), (.185,.34,1.666), 55)

# Open/exploded product study, with subdued studio lighting and a neutral backdrop.
for obj in set_root.children_recursive:
    obj.hide_render = True
for light in (key,fill,top,detail,detail_interior,interior_bounce):
    light.hide_render = True
export_root.location = (0,0,0)
slider.location.x = .015
slider.location.y = .064
slider.rotation_euler.z = math.radians(-7)
studio = material('Soft warm studio backdrop', (.19,.22,.22), 0, .58)
box('Studio background', (.50,.015,.40), (0,-.016,0), studio,.01)
area('Studio key', (-.17,.28,.31), (0,.04,0), 5.5, .25, (1,.91,.81))
area('Studio fill', (.19,.28,.03), (0,.03,0), 3.0, .22, (.80,.91,1))
area('Studio rim', (.03,.06,-.19), (0,.03,0), 2.0, .15, (1,.96,.87))
render('open.webp', (.20,.29,.17), (.005,.040,0), 54)

print(os.path.join(OUT, "model.glb"))
