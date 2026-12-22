import bpy, os, glob
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
for path in sorted(glob.glob(os.path.join(out,'avatar_*.glb'))):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=path)
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_denoising=False
 scene.world.color=(.28,.28,.28)
 for loc,energy,size in [((-2,-3,4),400,3),((2,-1,2),220,2),((0,2,3),200,2)]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=energy;l.data.size=size;l.rotation_euler=(Vector((0,0,1.35))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(0,-4.0,1.48));cam=bpy.context.object;cam.rotation_euler=(Vector((0,-.03,1.30))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=1.15;scene.camera=cam
 scene.render.resolution_x=224;scene.render.resolution_y=224;scene.render.resolution_percentage=100;scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='AgX'
 scene.render.filepath=os.path.join(out,os.path.basename(path).replace('.glb','_portrait.png'))
 bpy.ops.render.render(write_still=True)
print('PORTRAITS COMPLETE')
