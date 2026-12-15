"""Blender 4.3 ortho relief. Units are 100 km. Keep the camera in sync with explore.js."""
import bpy, math, mathutils
from pathlib import Path
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=False
scene.render.resolution_x=1800
scene.render.resolution_y=1200
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.55,.62,.70)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scale=32 if 'true-scale' not in __import__('sys').argv else 1
w,h=901,529
data=np.loadtxt('tiles/mesh.txt')
x,y=np.meshgrid(np.linspace(-2.565,2.565,w),np.linspace(-1.584,1.584,h))
verts=np.c_[x.ravel(),y.ravel(),data[:,0]*.00001*scale].tolist()
colors=data[:,1:].tolist()
grid=np.arange(w*h).reshape(h,w)
i=grid[:-1,:-1].ravel()
faces=np.c_[i,i+1,i+w+1,i+w].tolist()
edge=np.r_[grid[0,:-1],grid[:-1,-1],grid[-1,:0:-1],grid[:0:-1,0]].tolist()
start=len(verts)
for j,v in enumerate(edge):
    verts.append([*verts[v][:2],-.28])
    colors.append([.44,.26,.13])
    k=(j+1)%len(edge)
    faces.append([edge[k],v,start+j,start+k])
mesh=bpy.data.meshes.new('Southern Levant')
mesh.from_pydata(verts,[],faces)
obj=bpy.data.objects.new('Relief',mesh)
scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name='Altitude',type='FLOAT_COLOR',domain='POINT')
attr.data.foreach_set('color',np.c_[np.array(colors)**2.2,np.ones(len(colors))].astype('f').ravel())
mat=bpy.data.materials.new('Hypsometry')
mat.use_nodes=True
nodes=mat.node_tree.nodes
col=nodes.new('ShaderNodeVertexColor')
col.layer_name='Altitude'
mat.node_tree.links.new(col.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
obj.data.materials.append(mat)
bpy.ops.object.light_add(type='SUN',location=(-5,-2,4))
sun=bpy.context.object
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
sun.data.energy=4
sun.data.angle=.09
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=6
cam.rotation_euler=(math.radians(46),0,math.radians(-16))
cam.location=cam.rotation_euler.to_matrix() @ mathutils.Vector((0,0,10))
scene.render.filepath=str(Path(f'tiles/relief{scale}.png').resolve())
bpy.ops.render.render(write_still=True)

# Convert with Pillow outside Blender after both renders.
