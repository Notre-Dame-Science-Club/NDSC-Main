# Run in a disposable Blender background session with NDC_Dhaka_Campus_v3.blend.
# Uses six existing cameras, never saves the modified scene.
import bpy, math, os, sys
from mathutils import Vector
s=bpy.context.scene
if '--' not in sys.argv or sys.argv[-1] == '--':
    raise ValueError('Supply a panorama output directory after --')
output = os.path.abspath(sys.argv[-1])
os.makedirs(output, exist_ok=True)
for c in bpy.data.collections:
    if c.name.startswith('11 '): c.hide_render=True
s.render.engine='CYCLES'
s.render.use_compositing=False
s.render.use_sequencer=False
s.render.use_border=False
s.render.use_persistent_data=True
s.cycles.samples=6
s.cycles.max_bounces=4
s.cycles.diffuse_bounces=2
s.cycles.use_denoising=True
s.cycles.use_adaptive_sampling=False
s.render.resolution_x=3200
s.render.resolution_y=1600
s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG'
s.render.image_settings.quality=94
s.render.film_transparent=False
for key,num in [('quad','01'),('arcade','02'),('court','10'),('canteen','07'),('aerial','06'),('garden','03')]:
    cam=next(o for o in s.objects if o.type=='CAMERA' and o.name.startswith(num+' '))
    s.camera=cam
    forward=cam.matrix_world.to_quaternion() @ Vector((0,0,-1))
    print('view',key,cam.location,forward,'angle',math.degrees(math.asin(forward.z)),flush=True)
    cam.rotation_mode='XYZ'
    cam.rotation_euler=(math.pi/2,0,math.atan2(-forward.x,forward.y))
    cam.data.type='PANO'
    cam.data.panorama_type='EQUIRECTANGULAR'
    s.render.filepath=os.path.join(output,key+'.jpg')
    bpy.ops.render.render(write_still=True)
