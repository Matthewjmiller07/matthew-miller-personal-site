"""Run from the repository root: blender -b -t 8 -P scripts/future-home/kesher.py.
Meters in GLB; dimensions below are in mm. Concept model, not manufacturing CAD."""
import bpy as b
import math
from mathutils import Vector
from pathlib import Path
from math import pi, sin, cos
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
out=Path("public/future-home/kesher").resolve()
out.mkdir(parents=True,exist_ok=True)

def material(name,col,rough=.45,metal=0):
    m=b.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    return m

leather=material('Black calfskin',(.008,.006,.005),.48)
edge=material('Burnished edges',(.034,.025,.019),.36)
liner=material('Graphite lining',(.013,.011,.010),.62)
strap=material('Black leather strap',(.012,.009,.008),.34)
thread=material('Warm graphite stitching',(.105,.079,.052),.8)
metal=material('Satin nickel',(.36,.37,.36),.29,.88)
emboss=material('Subtle deboss',(.009,.008,.007),.52)
def empty(name,xyz):
    b.ops.object.empty_add(location=Vector(xyz)*.001)
    b.context.object.name=name
    return b.context.object
root=empty('KESHER',(0,0,0))
hinge=empty('KesherFlap',(0,-4,0));hinge.parent=root
def parent_keep(o,par):
    b.context.view_layer.update()
    world=o.matrix_world.copy();o.parent=par;o.matrix_world=world
    return o
def block(name,x,y,z,w,d,h,mat,bev=.4,par=root):
    b.ops.mesh.primitive_cube_add(size=1,location=Vector((x,y,z))*.001)
    o=b.context.object;o.name=name;o.dimensions=Vector((w,d,h))*.001
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if mat:o.data.materials.append(mat)
    if bev:
        mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bev*.001;mod.segments=3;mod.harden_normals=True
    if par:parent_keep(o,par)
    return o
def cut(target,x,y,z,w,d,h):
    o=block('Cutter',x,y,z,w,d,h,None,.5,None)
    b.context.view_layer.objects.active=o
    b.ops.object.modifier_apply(modifier=o.modifiers[0].name)
    mod=target.modifiers.new('Threading slot','BOOLEAN');mod.operation='DIFFERENCE';mod.object=o
    b.context.view_layer.objects.active=target;b.ops.object.modifier_apply(modifier=mod.name)
    b.data.objects.remove(o,do_unlink=True)
# Actual one-piece outline of the cross, with rounded edges and two full-through slots.
def outline_poly(name,pts,y0,y1,mat,par):
    verts=[(x*.001,y*.001,z*.001) for y in [y0,y1] for x,z in pts]
    n=len(pts)
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=b.data.objects.new(name,mesh);s.collection.objects.link(o);o.data.materials.append(mat)
    # Fix normals on the closed prism.
    b.context.view_layer.objects.active=o;o.select_set(True)
    b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT');b.ops.mesh.normals_make_consistent(inside=False);b.ops.object.mode_set(mode='OBJECT');o.select_set(False)
    parent_keep(o,par)
    return o
# Two laminated leather layers over the cross; the left wing is flexible at the fold.
pts=[(-.8,-33),(15,-33),(15,-16),(29,-16),(29,16),(15,16),(15,33),(-8,33),(-8,16),(-.8,16)]
base=outline_poly('Cruciform backing',pts,-.5,1.2,edge,root)
face=outline_poly('Cruciform lining',pts,-2,-.5,liner,root)
for o in [base,face]:
    for z in [-26,26]:cut(o,3.5,0,z,14,10,3.2)
    mod=o.modifiers.new('Rolled edge','BEVEL');mod.width=.00045;mod.segments=3;mod.harden_normals=True
# Fold edge located just above the loose end, so a 180-degree turn brings the
# inner face across it and the two magnetic catches meet.
block('Flexible fold seam',.2,-2.4,0,2.7,3.9,30,leather,.65)
block('Moving flex bridge',-1.0,-2.8,0,2.7,3.3,30,leather,.65,hinge)
block('Flap outer hide',-15,-.5,0,28,2,32,leather,.85,hinge)
block('Flap inner hide',-15,-2,0,27,1.1,31,liner,.45,hinge)
block('Fixed magnet surround',25,-3,0,7.5,1.2,13,leather,.55)
block('Moving magnet surround',-25,-2.9,0,7.5,1.3,13,leather,.55,hinge)
# Thin flush metal discs are visible here as a deliberate concept change.
def disk(name,x,y,z,r,h,mat,par):
    b.ops.mesh.primitive_cylinder_add(vertices=48,radius=r*.001,depth=h*.001,location=Vector((x,y,z))*.001,rotation=(pi/2,0,0))
    o=b.context.object;o.name=name;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    md=o.modifiers.new('Beveled rim','BEVEL');md.width=.00015;md.segments=2
    parent_keep(o,par)
disk('Fixed catch',25,-3.72,0,3,0.44,metal,root)
disk('Flap catch',-25,-3.72,0,3,0.44,metal,hinge)
# Soft pressure pad beneath loose end.
block('Tail grip',14,-2.7,0,12,1.25,27,leather,.55)
block('Flap pressure strip',-14,-3.05,0,12,.55,25,leather,.25,hinge)
# Raised stitching (one merged mesh per part), away from the slots.
def stitches(name,segments,y,par):
    verts=[];faces=[]
    for x,z,a in segments:
        ux,uz=cos(a),sin(a);vx,vz=-uz,ux
        start=len(verts)
        for dy in [-.09,.09]:
            for u,v in [(-.85,-.12),(.85,-.12),(.85,.12),(-.85,.12)]:
                verts.append(((x+u*ux+v*vx)*.001,(y+dy)*.001,(z+u*uz+v*vz)*.001))
        faces.extend([tuple(start+i for i in f) for f in [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]])
    m=b.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    o=b.data.objects.new(name,m);s.collection.objects.link(o);o.data.materials.append(thread);parent_keep(o,par)
def perimeter(points):
    seg=[]
    for (x,z),(u,v) in zip(points,points[1:]+points[:1]):
        length=math.hypot(u-x,v-z);n=max(1,int(length/2.6))
        for i in range(n):
            t=(i+.5)/n;seg.append((x+(u-x)*t,z+(v-z)*t,math.atan2(v-z,u-x)))
    return seg
stitches('Face saddle stitches',perimeter([(1,-31),(13,-31),(13,-14),(27,-14),(27,14),(13,14),(13,31),(-6,31),(-6,14),(1,14)]),-2.12,root)
stitches('Flap saddle stitches',perimeter([(-27,-14),(-3,-14),(-3,14),(-27,14)]),-2.61,hinge)
stitches('Flap reverse stitching',perimeter([(-27,-14),(-3,-14),(-3,14),(-27,14)]),.59,hinge)
# One continuous strap ribbon: enters the top slit, passes behind the cross,
# emerges at the lower slit and bends back into the gripping pad.
# Smooth Catmull-Rom centerline; ribbon is swept with a thickness.
def ribbon(name,points,width,thickness,mat):
    p=[Vector(q) for q in points];samples=[]
    for i in range(len(p)-1):
        a=p[max(0,i-1)];c=p[i];d=p[i+1];e=p[min(len(p)-1,i+2)]
        for k in range(10):
            t=k/10;samples.append(.5*((2*c)+(-a+d)*t+(2*a-5*c+4*d-e)*t*t+(-a+3*c-3*d+e)*t*t*t))
    samples.append(p[-1]);verts=[]
    for i,c in enumerate(samples):
        tang=(samples[min(i+1,len(samples)-1)]-samples[max(i-1,0)]).normalized()
        # Keep the ribbon width aligned with the x-z plane.
        side=Vector((tang.z,0,-tang.x))
        if side.length<.01:side=Vector((1,0,0))
        side.normalize()
        normal=tang.cross(side).normalized()
        for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            q=c+side*u*width/2+normal*v*thickness/2;verts.append(tuple(q*.001))
    faces=[(3,2,1,0)]
    for i in range(len(samples)-1):
        for k in range(4):faces.append((i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k))
    faces.append(tuple(range((len(samples)-1)*4,len(samples)*4)))
    mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=b.data.objects.new(name,mesh);s.collection.objects.link(o);o.data.materials.append(mat)
    md=o.modifiers.new('Leather edge','BEVEL');md.width=.00013;md.segments=2
    parent_keep(o,root);return o
# A representative strap sample, not a diagram of actual arm wrapping.
ribbon('Threaded strap sample',[(3.5,-3,72),(3.5,-3,42),(3.5,-3,31),(3.5,-1.3,26.9),(3.5,2.5,25),(3.5,2.4,0),(3.5,2.5,-25),(3.5,-1.4,-26.5),(3.5,-3,-32),(3.5,-3.2,-43),(6,-3.5,-52),(16,-4,-54),(23,-4,-48),(21,-4,-35),(14,-4.1,-22),(14,-4.1,2),(14,-4.1,16),(15,-4.1,23)],10,1.0,strap)
# Export open model, face +Z in glTF, with no external resources.
b.ops.export_scene.gltf(filepath=str(out/'model.glb'),export_apply=True,export_yup=True,export_texcoords=False)
# Studio renders use material microtexture, and the same model.
for m,scale,strength in [(leather,160,.18),(liner,125,.16),(strap,180,.1)]:
    n=m.node_tree.nodes;l=m.node_tree.links.new
    noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=3
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.00016
    l(n.new('ShaderNodeTexCoord').outputs['Generated'],noise.inputs['Vector']);l(noise.outputs['Fac'],bump.inputs['Height']);l(bump.outputs['Normal'],n.get('Principled BSDF').inputs['Normal'])
wood=material('Walnut desk',(.19,.087,.037),.46)
n=wood.node_tree.nodes;l=wood.node_tree.links.new
tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.5;tex.inputs['Detail'].default_value=3
vec=n.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=(5,120,15)
l(n.new('ShaderNodeTexCoord').outputs['Generated'],vec.inputs[0]);l(vec.outputs[0],tex.inputs['Vector'])
r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(.055,.019,.009,1);r.color_ramp.elements[1].color=(.29,.13,.062,1)
l(tex.outputs['Fac'],r.inputs[0]);l(r.outputs[0],n.get('Principled BSDF').inputs['Base Color'])
linen=material('Natural woven pouch',(.25,.18,.115),.82)
n=linen.node_tree.nodes;l=linen.node_tree.links.new
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=220
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.35;bump.inputs['Distance'].default_value=.00038
l(noise.outputs['Fac'],bump.inputs['Height']);l(bump.outputs['Normal'],n.get('Principled BSDF').inputs['Normal'])
# Rotate concept from its display orientation onto the desk.
root.rotation_euler.x=-pi/2;root.rotation_euler.z=-.16;root.location.z=.004
block('Desk',0,0,-12,700,700,24,wood,1,None)
pouch=block('Folded pouch',-110,40,9,115,125,18,linen,7,None);pouch.rotation_euler.z=.22
pouch2=block('Pouch flap',-111,42,18,111,80,4,linen,2,None);pouch2.rotation_euler.z=.22
# Plain book nearby; no invented sacred text or halachic endorsements.
paper=material('Book pages',(.58,.48,.34),.8)
cover=material('Midnight cloth',(.035,.055,.065),.65)
block('Book pages',133,50,11,120,152,19,paper,2,None)
for z in [1,22]:block('Book cover',133,50,z,125,158,3,cover,1,None)
block('Book spine',70,50,11,4,158,24,cover,1,None)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,col in [((-.22,-.18,.29),2.2,.20,(1,.86,.68)),((.16,.13,.25),1.5,.18,(.76,.88,1)),((.1,-.12,.16),.6,.15,(1,.95,.84))]:
    b.ops.object.light_add(type='AREA',location=loc);a=b.context.object;a.data.energy=power;a.data.size=size;a.data.color=col;aim(a,(0,0,0))
s.world=b.data.worlds.new('Studio');s.world.color=(.035,.035,.035)
b.ops.object.camera_add();cam=s.camera=b.context.object;cam.data.lens=54;cam.data.clip_start=.002
s.render.engine='CYCLES';s.cycles.samples=40;s.cycles.use_denoising=False
s.render.resolution_percentage=100;s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=88
for name,loc,target,angle,w,h in [
    ('hero',(.075,-.17,.252),(-.01,.009,.003),0,1280,800),
    ('open',(.06,-.10,.205),(.003,.002,.002),0,960,800),
    ('closed',(.06,-.10,.205),(.003,.002,.002),180,960,800),
    ('fold',(.12,-.11,.173),(.002,.002,.011),95,960,800)]:
    hinge.rotation_euler.z=math.radians(angle);cam.location=loc;aim(cam,target)
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.filepath=str(out/(name+'.webp'));b.ops.render.render(write_still=True)
