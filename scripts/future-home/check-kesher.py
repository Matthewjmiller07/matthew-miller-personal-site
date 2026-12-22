"""Run with blender -b --python-exit-code 1 -P scripts/future-home/check-kesher.py."""
import bpy as b
from math import pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath='public/future-home/kesher/model.glb')
scene=b.context.scene
flap=b.data.objects['KesherFlap']
fixed=b.data.objects['Fixed catch']
moving=b.data.objects['Flap catch']
flap.rotation_mode='XYZ'
def pose(angle):
    flap.rotation_euler.z=angle
    b.context.view_layer.update()
    return (fixed.matrix_world.translation-moving.matrix_world.translation).length
open_distance=pose(0)
closed_distance=pose(pi)
assert open_distance>.045,open_distance
assert .00035<closed_distance<.0015,closed_distance
def hit_shell(o,x,z):
    inv=o.matrix_world.inverted()
    p=inv@Vector((x,-.02,z))
    d=(inv.to_3x3()@Vector((0,1,0))).normalized()
    return o.ray_cast(p,d)[0]
pose(0)
for name in ['Cruciform backing','Cruciform lining']:
    o=b.data.objects[name]
    assert not hit_shell(o,.0035,.026),name
    assert not hit_shell(o,.0035,-.026),name
    assert hit_shell(o,.0035,0),name
pose(pi)
# A ray toward the tail at the middle of the closed flap should first hit the
# flap; with the flap open it should hit the strap instead.
def hit_tail():
    return scene.ray_cast(b.context.evaluated_depsgraph_get(),Vector((.014,-.025,0)),Vector((0,1,0)))[4].name
assert hit_tail().startswith('Flap'),hit_tail()
pose(0)
assert hit_tail().startswith('Threaded strap'),hit_tail()
print(f'KESHER: two open slots, catch centers {open_distance*1000:.1f} mm open / {closed_distance*1000:.2f} mm closed; tail exposed and covered correctly')
