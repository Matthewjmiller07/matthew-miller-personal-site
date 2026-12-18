"""Run from repo root with blender -b -P scripts/future-home/shul.py"""
import bpy as b, math
from mathutils import Vector
for book in (False,True):
 b.ops.wm.read_factory_settings(use_empty=True)
 s=b.context.scene
 out='public/future-home/'+('amud' if book else 'yad')+'/'
 def mat(name,color,metal=0):
  m=b.data.materials.new(name);m.diffuse_color=(*color,1);m.metallic=metal;m.roughness=.36;return m
 oak=mat('Walnut',(.24,.081,.032));gold=mat('Brass',(.82,.47,.14),.66);green=mat('Enamel',(.016,.105,.096));black=mat('Leather',(.013,.014,.018));paper=mat('Ivory',(.94,.8,.54))
 def part(m,p,d,r=.003,parent=None):
  if len(d)==2:b.ops.mesh.primitive_cylinder_add(vertices=64,radius=d[0],depth=d[1])
  else:b.ops.mesh.primitive_cube_add()
  o=b.context.object
  if len(d)==3:o.dimensions=d
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  o.parent=parent;o.location=p;o.data.materials.append(m)
  mod=o.modifiers.new('Round','BEVEL');mod.width=r;mod.segments=3
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
  return o
 def pivot(name,p):
  b.ops.object.empty_add(location=p);o=b.context.object;o.name=name;return o
 w=.36 if book else .24
 for z,h,m in [(.006,.012,green),(.013,.002,gold),(.024,.02,oak)]:part(m,(0,0,z),(w,.18,h),min(h/3,.006))
 if book:
  for x in [-.125,.125]:
   part(green,(x,.022,.114),(.023,.036,.16))
   part(gold,(x,.022,.184),(.024,.049)).rotation_euler.y=math.pi/2
  a=pivot('BookTilt',(0,.022,.184))
  part(oak,(0,0,0),(.39,.021,.278),.008,a)
  part(gold,(0,-.032,-.119),(.38,.05,.009),.003,a)
  part(green,(0,-.016,-.002),(.335,.009,.224),.003,a)
  for sign in (-1,1):
   x=sign*.081
   part(paper,(x,-.031,-.002),(.16,.022,.213),.005,a)
   for i in range(18):
    part(oak,(x+(.024 if i%6==0 else 0),-.0423,.08-i*.0095),(.075 if i%6==0 else .123,.0006,.001),.0002,a)
   part(gold,(sign*.15,-.049,-.087),(.009,.009,.063),.004,a)
  part(green,(.008,-.044,-.017),(.008,.002,.24),.001,a)
  a.rotation_euler.x=-.32
 else:
  a=pivot('Reel',(-.04,0,.035))
  for z,h,r,m in [(.007,.014,.069,green),(.028,.027,.056,black),(.045,.007,.069,green),(.05,.004,.065,gold),(.054,.005,.061,oak),(.059,.006,.016,gold)]:
   part(m,(0,0,z),(r,h),.0015,a)
  for z,r,h,m in [(.069,.009,.03,gold),(.09,.015,.03,green)]:
   part(m,(.041,0,z),(r,h),.003,a)
  for y in [-.074,-.038]:
   part(gold,(.076,y,.059),(.008,.05))
   part(green,(.076,y,.062),(.013,.04))
  part(black,(.073,-.056,.063),(.226,.003,.024),.001)
  part(gold,(.076,-.056,.087),(.016,.059,.006))
 b.ops.export_scene.gltf(filepath=out+'model.glb',export_apply=True)
 part(mat('Studio',(.14,.105,.081)),(0,0,-.012),(20,20,.023))
 s.world=b.data.worlds.new('Soft');s.world.color=(.38,.4,.46)
 target=Vector((0,0,.16 if book else .05))
 for p,e in [((-.46,-.42,.72),12),((.42,.27,.53),9)]:
  b.ops.object.light_add(type='AREA',location=p);l=b.context.object;l.data.energy=e;l.data.size=.48;l.rotation_euler=(target-l.location).to_track_quat('-Z','Y').to_euler()
 b.ops.object.camera_add();c=s.camera=b.context.object
 s.render.engine='CYCLES';s.cycles.use_denoising=False;s.cycles.samples=16;s.render.resolution_percentage=100;s.render.resolution_x=960;s.render.resolution_y=640
 s.render.image_settings.file_format='WEBP'
 for name,v in [('hero',(.46,-1,.48 if book else .76)),('detail',(-.62,-.6,1.14))]:
  c.location=target+Vector(v)*(.72 if book else .44);c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
  s.render.filepath=out+name+'.webp';b.ops.render.render(write_still=True)
