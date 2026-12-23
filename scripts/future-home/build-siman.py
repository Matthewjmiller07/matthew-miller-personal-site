"""SIMAN – independent product study of US20140030413A1.
Run with Blender 4.3+: blender -b --python scripts/future-home/build-siman.py
Optional SIMAN_DRAFT=1, SIMAN_ONLY=hero.webp, SIMAN_OUT=/path.
All geometry is generated from scratch, in metres. +Z in GLB faces the viewer.
"""
import bpy, math, os, random
from mathutils import Vector
from math import sin, cos, pi

OUT=os.environ.get('SIMAN_OUT', os.path.join(os.path.dirname(__file__),'../../public/future-home/siman'))
os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(33)

def mat(name,c,rough=.5,metal=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    return m

def noise_material(name,c1,c2,rough=.55,scale=90,bump_scale=900,bump_strength=.15,bump_dist=.00035):
    m=mat(name,c1,rough); n=m.node_tree.nodes; links=m.node_tree.links; p=n.get('Principled BSDF')
    co=n.new('ShaderNodeTexCoord'); noise=n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=scale; noise.inputs['Detail'].default_value=3.0
    ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.20; ramp.color_ramp.elements[0].color=(*c1,1); ramp.color_ramp.elements[1].position=.80; ramp.color_ramp.elements[1].color=(*c2,1)
    grain=n.new('ShaderNodeTexNoise'); grain.inputs['Scale'].default_value=bump_scale; grain.inputs['Detail'].default_value=2.2; grain.inputs['Roughness'].default_value=.65
    bump=n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=bump_strength; bump.inputs['Distance'].default_value=bump_dist
    for no in [noise,grain]: links.new(co.outputs['Object'],no.inputs['Vector'])
    links.new(noise.outputs['Fac'],ramp.inputs[0]); links.new(ramp.outputs[0],p.inputs['Base Color']); links.new(grain.outputs['Fac'],bump.inputs['Height']); links.new(bump.outputs[0],p.inputs['Normal'])
    return m

D=mat('Pale frozen dough',(.68,.52,.27),.51)
D_render=noise_material('Raw dough – irregular flour and fine pores',(.42,.29,.14),(.68,.54,.32),.49,120,1500,.14,.00024)
D_render.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.04
F=mat('Unbleached parchment',(.85,.76,.57),.83)
PAN=mat('Satin dark baking sheet',(.105,.12,.125),.32,.77)
CREAM=mat('Matte ivory paperboard',(.84,.77,.61),.68)
TEAL=mat('Deep green packaging ink',(.022,.16,.14),.65)
WHITE=mat('Warm white letterpress',(.91,.87,.73),.68)
COPPER=mat('Muted ochre ink',(.65,.31,.085),.63)
FLOUR=mat('Flour speck',(.91,.86,.76),.83)
COUNTER=noise_material('Honed warm stone',(.28,.25,.21),(.38,.35,.29),.56,17,1600,.12,.00028)
BACK=mat('Warm white cabinet',(.74,.72,.66),.67)
LINEN=noise_material('Natural linen weave',(.26,.23,.18),(.50,.45,.36),.96,170,2200,.24,.00038)
WOOD=noise_material('Beech rolling pin',(.40,.24,.12),(.68,.46,.24),.46,31,850,.12,.00022)

def group(name,parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=parent;return o

def box(name,dim,loc,m,bevel=.001,parent=None):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);o.parent=parent
    if bevel:
        b=o.modifiers.new('Rounded manufactured edges','BEVEL');b.width=bevel;b.segments=3
        w=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL')
    return o

def mesh(name,v,f,m,parent=None):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m);o.parent=parent
    for p in me.polygons:p.use_smooth=True
    return o

def curve_tube(name, points, radii, m,parent, rings=28,phase=0):
    """Variable elliptical cross-section swept along an actual crossing braid."""
    v=[];f=[]
    for i,(a,(ry,rz)) in enumerate(zip(points,radii)):
        a=Vector(a); t=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)]); t.normalize()
        u=Vector((0,0,1)).cross(t).normalized(); w=t.cross(u).normalized()
        for j in range(rings):
            ang=2*pi*j/rings; rough=1+.018*sin(6*ang+i*.19+phase)+.012*sin(11*ang-i*.13+phase)
            v.append(tuple(a+u*(ry*cos(ang)*rough)+w*(rz*sin(ang)*rough)))
    for i in range(len(points)-1):
        for j in range(rings):
            a=i*rings+j;b=i*rings+(j+1)%rings;c=b+rings;d=a+rings;f.append((a,b,c,d))
    f.append(tuple(reversed(range(rings))));f.append(tuple(range((len(points)-1)*rings,len(points)*rings)))
    return mesh(name,v,f,m,parent)

def text(name,content,loc,size,m,parent=None,rot=(pi/2,0,0),bold=False):
    bpy.ops.object.text_add(location=loc,rotation=rot);o=bpy.context.object;o.name=name;o.data.body=content;o.data.align_x='CENTER';o.data.size=size;o.data.extrude=.000025;o.data.materials.append(m);o.parent=parent
    if bold:
        for fontpath in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf']:
            if os.path.isfile(fontpath):o.data.font=bpy.data.fonts.load(fontpath,check_existing=True);break
    return o

def pan(parent):
    # Low rimmed tray, separate from dough. The tray is an illustrative display, not a claimed feature.
    box('Tray base',(.439,.222,.005),(0,0,.0025),PAN,.002,parent)
    for y in (-.107,.107):box('Rolled long rim',(.438,.013,.014),(0,y,.009),PAN,.004,parent)
    for x in (-.213,.213):box('Rolled short rim',(.014,.211,.014),(x,0,.009),PAN,.004,parent)
    # Parchment slightly undulates near the corners; mostly sits on tray bottom.
    nx,ny=45,23; v=[];f=[]
    for i in range(nx):
        x=-.202+.404*i/(nx-1)
        for j in range(ny):
            y=-.094+.188*j/(ny-1); edge=max(abs(x)/.202,abs(y)/.094)
            z=.0056+.00024*sin(91*x+47*y)+max(0,(edge-.83)/.17)**2*(.0018+.0009*sin(x*57-y*54))
            v.append((x,y,z))
    for i in range(nx-1):
        for j in range(ny-1):a=i*ny+j;f.append((a,a+ny,a+ny+1,a+1))
    paper=mesh('Parchment liner',v,f,F,parent); solid=paper.modifiers.new('Paper thickness','SOLIDIFY');solid.thickness=.00025

root=group('SIMAN – dough and display tray');pan(root)
loaf=group('Three-strand hand-shaped loaf',root)
# Alternating neighbouring swaps create a real three-strand braid. Outer strand passes above middle.
N=7; positions=[-1,0,1]; tracks=[[] for _ in range(3)]
for k in range(N):
    pair=(-1,0) if k%2==0 else (0,1); a=positions.index(pair[0]);b=positions.index(pair[1]); over=a if k%2==0 else b
    old=positions[:];positions[a],positions[b]=positions[b],positions[a]
    for q in range(21):
        if k and q==0:continue
        t=q/20; s=t*t*(3-2*t); u=(k+t)/N; x=-.164+.310*u
        taper=min(1, .27+u*6.5,.20+(1-u)*5.7); spread=min(1,.28+u*7.3,.16+(1-u)*6.3)
        for j in range(3):
            y=.037*(old[j]*(1-s)+positions[j]*s)*spread+.0028*sin(22*u+1.9*j)*taper
            cross=sin(pi*t)**1.6 if j==a or j==b else 0
            # Soft compressions are not mathematical helices: ropes touch, with distinct overlap shadows.
            z=.008+.025*taper+( .023*cross if j==over else -.007*cross )*taper+.0012*sin(29*u+j)
            ry=.0255*taper*(1+.06*sin(24*u+j*2.1));rz=.0228*taper*(1+.055*sin(21*u+j*1.6))
            tracks[j].append(((x,y,z),(ry,rz)))
for j,track in enumerate(tracks):
    curve_tube('Kneaded dough strand %d'%(j+1),[p for p,r in track],[r for p,r in track],D,loaf,32,j)
# Same dough, visibly separated by a narrow neck/score. Geometry stays in a named pivot.
# 3D interaction lifts/slides this illustrative piece away; it is not a specified halachic quantity.
tab=group('ReminderTab',root)
pts=[];rad=[]
for i in range(37):
    t=i/36;x=.135+.052*t
    s=max(.035,sin(pi*t)**.48); waist=.38+.62*min(1,t*3.8)
    pts.append((x,0.001+.002*sin(pi*t),.010+.014*s*waist));rad.append((.004*(1-t)+.017*s*waist,.003*(1-t)+.014*s*waist))
curve_tube('Scored detachable dough tab',pts,rad,D,tab,32,2.1)
# GLB first: solid materials, no external resources, only product geometry.
if not os.environ.get('SIMAN_SKIP_EXPORT'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [root,*root.children_recursive]:o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'model.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True)
# Render-only surface details, carton and kitchen surroundings.
for o in [*loaf.children_recursive,*tab.children_recursive]:
    if o.type=='MESH':o.data.materials.clear();o.data.materials.append(D_render)
scene=bpy.context.scene
# Flour flecks on parchment, tiny and subtle, not an artificial topping.
v=[];f=[]
for i in range(210):
    x=random.uniform(-.196,.196);y=random.uniform(-.09,.09)
    if abs(x)<.157 and abs(y)<.065 and random.random()<.86:continue
    r=random.uniform(.00016,.00065); z=.006+max(0,(max(abs(x)/.202,abs(y)/.094)-.83)/.17)**2*.0016
    k=len(v);v.extend([(x-r,y,z),(x,y-r,z),(x+r,y,z),(x,y+r,z),(x,y,z+r*.28)]);f.extend([(k,k+1,k+4),(k+1,k+2,k+4),(k+2,k+3,k+4),(k+3,k,k+4)])
mesh('Scattered flour on parchment',v,f,FLOUR,root)
ctx=group('Kitchen context')
box('Kitchen counter', (2.5,1.5,.06),(0,0,-.03),COUNTER,.012,ctx)
# Carton sits behind tray with legible, deliberately non-certifying reminder copy.
pack=group('Illustrative freezer carton',ctx)
box('Carton',(.308,.079,.137),(0,0,.0685),CREAM,.0017,pack)
box('Printed front field',(.302,.0004,.090),(0,-.03965,.090),TEAL,.0003,pack)
box('Front ochre rule',(.302,.00045,.004),(0,-.03995,.043),COPPER,.00015,pack)
text('SIMAN brand','SIMAN',(0,-.0403,.102),.026,WHITE,pack,bold=True)
text('Frozen challah product line','FROZEN CHALLAH DOUGH',(0,-.0403,.076),.0105,WHITE,pack,bold=True)
text('Subline','A reminder before baking',(0,-.0403,.058),.009,WHITE,pack)
text('Reminder copy','Check whether separation applies',(0,-.0403,.020),.009,TEAL,pack)
for x in [-.151,.151]:box('Fold edge',(.0018,.077,.136),(x,0,.069),CREAM,.0004,pack)
# A simple motif: an oval divided by a short score, printed on carton end.
for i in range(3):
    text('Carton side fine rules','—',(.154,-.015+.016*i,.091),.013,TEAL,pack,rot=(pi/2,0,pi/2))
pack.location=(-.046,.165,0);pack.rotation_euler.z=math.radians(-6)
# Natural folded cloth, modeled as a gently undulating patch with folds.
nx,ny=43,32; v=[];f=[]
for i in range(nx):
    u=i/(nx-1);x=-.32+.18*u
    for j in range(ny):
        w=j/(ny-1);y=.09+.15*w;v.append((x,y,.006+.006*sin(8*pi*u+1.8*w)**2+.004*sin(pi*w)**2))
for i in range(nx-1):
    for j in range(ny-1):a=i*ny+j;f.append((a,a+ny,a+ny+1,a+1))
cloth=mesh('Folded linen towel',v,f,LINEN,ctx);sol=cloth.modifiers.new('Cloth thickness','SOLIDIFY');sol.thickness=.0016
# In the distance, ordinary backsplash, nothing decorative crowds the food.
box('Backsplash',(2.5,.022,.58),(0,.48,.29),BACK,.001,ctx)
for x in (-.6,-.3,0,.3,.6):box('Tile seam',(.0013,.001,.58),(x,.467,.29),COUNTER,0,ctx)

def area(name,loc,target,power,size,color,size_y=None):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='RECTANGLE' if size_y else 'DISK';o.data.size=size
    if size_y:o.data.size_y=size_y
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

scene.world=bpy.data.worlds.new('Soft kitchen daylight');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.65,.73,.82,1);bg.inputs[1].default_value=.16
area('Large window',(-.45,-.30,.65),(0,0,.02),17,.38,(1,.92,.81),.54)
area('Cool fill',(.45,-.12,.38),(0,0,.035),3.7,.40,(.79,.88,1),.32)
area('Rear soft highlight',(.10,.35,.56),(0,0,.02),6,.42,(1,.97,.86))
scene.render.engine='CYCLES';scene.cycles.samples=128;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.032;scene.cycles.max_bounces=6
scene.render.resolution_x=1320;scene.render.resolution_y=880;scene.render.resolution_percentage=45 if os.environ.get('SIMAN_DRAFT') else 100
if os.environ.get('SIMAN_DRAFT'):scene.cycles.samples=30
scene.render.image_settings.file_format='WEBP';scene.render.image_settings.quality=88;scene.render.image_settings.color_mode='RGB';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-1.05

def render(name,loc,target,lens):
    if os.environ.get('SIMAN_ONLY') not in (None,'',name):return
    if scene.camera:bpy.data.objects.remove(scene.camera,do_unlink=True)
    bpy.ops.object.camera_add(location=loc);o=bpy.context.object;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=lens;scene.camera=o;scene.render.filepath=os.path.join(OUT,name);bpy.ops.render.render(write_still=True)

render('hero.webp',(.15,-.57,.48),(0,.035,.049),44)
# Close-up shows the unbaked braid and scored end in raking light.
render('detail.webp',(.27,-.23,.20),(.095,.0,.023),56)
# In this still, a small adjacent tab is visibly detached, on the tray rather than floating.
tab.location.x=.012;tab.location.y=-.058
render('working.webp',(.31,-.49,.47),(.005,0,.025),52)
