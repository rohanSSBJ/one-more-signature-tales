"""Render polished dialogue portraits of the actual original 3D assets."""
import bpy, os, glob
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
pattern='avatar_*.glb'
only=os.environ.get('SIG_PORTRAIT_ONLY')
if only:pattern=only+'.glb'
for path in sorted(glob.glob(os.path.join(out,pattern))):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=path)
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False
 scene.world.use_nodes=True
 background=scene.world.node_tree.nodes.get('Background')
 background.inputs['Color'].default_value=(.2,.25,.32,1);background.inputs['Strength'].default_value=.28
 # Size and angle of softboxes preserve sculpted cheek/eye contours.
 for loc,energy,size,c in [((-2.2,-3.0,3.5),170,2.6,(1,.94,.86)),((2.5,-2,2.1),85,2.9,(.84,.93,1)),((0,2.0,3.1),135,2.4,(1,.85,.71))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=energy;l.data.size=size;l.data.color=c;l.rotation_euler=(Vector((0,0,1.35))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(.58,-4.0,1.52));cam=bpy.context.object;cam.rotation_euler=(Vector((0,-.025,1.28))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=1.11;scene.camera=cam
 scene.render.resolution_x=272;scene.render.resolution_y=272;scene.render.resolution_percentage=100;scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='Standard';scene.view_settings.look='Medium High Contrast' if 'Medium High Contrast' in [e.identifier for e in scene.view_settings.bl_rna.properties['look'].enum_items] else 'None';scene.view_settings.exposure=-.12
 scene.render.filepath=os.path.join(out,os.path.basename(path).replace('.glb','_portrait.png'))
 bpy.ops.render.render(write_still=True)
print('PORTRAITS COMPLETE')
