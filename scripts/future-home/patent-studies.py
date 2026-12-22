"""Run from repo root with blender -b -P scripts/future-home/patent-studies.py"""
import bpy as b, math
from mathutils import Vector
for study in ('achiza','magen','yashar'):
 book=study=='magen'
 aid=study=='achiza'
 b.ops.wm.read_factory_settings(use_empty=True)
 s=b.context.scene
 out='public/future-home/'+study+'/'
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
 if aid:
  # Concept bench model. A wooden cylinder stands in for an arm.
  part(green,(0,0,.009),(.26,.16,.018),.006)
  part(gold,(0,0,.019),(.25,.15,.003),.001)
  part(oak,(0,0,.025),(.25,.15,.01),.003)
  for x in (-.09,.09):
   for sign in (-1,1):
    part(green,(x,sign*.036,.046),(.035,.032,.052),.006).rotation_euler.x=-sign*.64
  part(paper,(0,0,.084),(.049,.29),.004).rotation_euler.y=math.pi/2
  for x in (-.065,-.043):
   part(black,(x,0,.084),(.051,.016),.0007).rotation_euler.y=math.pi/2
  part(black,(.021,0,.136),(.06,.053,.009),.001)
  part(black,(.021,0,.157),(.036,.036,.036),.0008)
  part(green,(.021,.063,.081),(.032,.02,.11),.005)
  part(gold,(.021,.063,.131),(.01,.052),.001).rotation_euler.y=math.pi/2
  a=pivot('Guide',(.021,.063,.131))
  for x in (-.027,.027):
   part(green,(x,-.047,.014),(.011,.105,.011),.003,a)
   part(gold,(x,-.065,.008),(.01,.042,.004),.001,a)
  part(green,(0,-.012,.014),(.058,.016,.011),.003,a)
  part(gold,(0,-.096,.014),(.063,.012,.01),.003,a)
  part(oak,(0,-.116,.014),(.042,.034,.009),.003,a)
 elif book:
  # Head case. All dimensions in metres. Rear hinge and knot shelf.
  part(green,(0,0,.002),(.098,.076,.004),.0016)
  part(oak,(0,0,.0045),(.09,.07,.001),.0004)
  part(green,(0,.047,.004),(.052,.021,.008),.002)
  part(oak,(0,.047,.008),(.047,.018,.001),.0005)
  for side in (-1,1):
   part(green,(0,side*.036,.008),(.098,.004,.009),.001)
   for end in (-1,1):
    part(green,(end*.047,side*.027,.008),(.004,.015,.009),.001)
   part(gold,(side*.034,.039,.012),(.003,.019),.0006).rotation_euler.y=math.pi/2
  a=pivot('Shell',(0,.039,.012))
  def lid(m,x,y,z,w,d,h,r=.001):
   return part(m,(x,y-.039,z-.012),(w,d,h),r,a)
  for side in (-1,1):
   lid(green,0,side*.036,.016,.098,.004,.008)
   lid(green,side*.0355,0,.021,.027,.076,.004)
   lid(green,0,side*.03,.021,.044,.016,.004)
   lid(green,side*.023,0,.044,.003,.049,.046)
   lid(green,0,side*.023,.044,.044,.003,.046)
   lid(gold,side*.036,0,.023,.002,.063,.001,.0004)
  lid(green,0,0,.068,.049,.049,.004)
  lid(gold,0,0,.070,.025,.025,.001).rotation_euler.z=math.pi/4
  lid(oak,0,0,.0706,.022,.022,.001).rotation_euler.z=math.pi/4
  lid(gold,0,-.039,.016,.022,.005,.009)
 else:
  # Hairpin and front loop. A short sample slides through the loop.
  for y in (-.003,.003):
   part(green,(0,y,.04),(.038,.002,.05),.0009)
  part(green,(0,0,.065),(.038,.008,.003),.0014)
  for side in (-1,1):
   part(gold,(side*.014,-.007,.039),(.003,.009,.017),.001)
  part(gold,(0,-.011,.039),(.031,.003,.017),.0014)
  part(green,(0,-.0125,.039),(.026,.001,.013),.0004)
  for x in (-.005,0,.005):
   part(gold,(x,-.0132,.04),(.0016,.0006,.007),.00025).rotation_euler.y=-.18
  part(gold,(0,-.0132,.0365),(.012,.0006,.0016),.00025)
  a=pivot('Sample',(0,-.0065,0))
  part(black,(0,0,.047),(.016,.002,.094),.0008,a)
  for x in (-.0076,.0076):
   part(oak,(x,0,.047),(.00025,.0021,.093),.0001,a)
 if book: a.rotation_euler.x=0
 b.ops.export_scene.gltf(filepath=out+'model.glb',export_apply=True)
 part(mat('Studio',(.14,.105,.081)),(0,0,-.012),(20,20,.023))
 s.world=b.data.worlds.new('Soft');s.world.color=(.38,.4,.46)
 target=Vector((0,0,.10 if aid else .056 if book else .047))
 for p,e in [((-.46,-.42,.72),12),((.42,.27,.53),9)]:
  b.ops.object.light_add(type='AREA',location=p);l=b.context.object;l.data.energy=e;l.data.size=.48;l.rotation_euler=(target-l.location).to_track_quat('-Z','Y').to_euler()
 b.ops.object.camera_add();c=s.camera=b.context.object
 s.render.engine='CYCLES';s.cycles.use_denoising=False;s.cycles.samples=10;s.render.resolution_percentage=100;s.render.resolution_x=960;s.render.resolution_y=640
 s.render.image_settings.file_format='WEBP'
 for name,v in [('hero',(.66,-1,.62 if book else .32)),('detail',(-.55,-.8,1.05) if book or aid else (-1,-.42,.46))]:
  if aid: a.rotation_euler.x=0 if name=="hero" else -1.12
  if book: a.rotation_euler.x=0 if name=="hero" else -1.32
  c.location=target+Vector(v)*(.51 if aid else .25 if book else .175);c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
  s.render.filepath=out+name+'.webp';b.ops.render.render(write_still=True)
