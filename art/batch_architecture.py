"""Merge static architecture geometry into few material batches for smooth GPU rendering."""
import os,bpy
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
for name in ['faculty','hod','coordinator','accounts','registrar','library','hostel','copy','canteen','gate']:
 path=os.path.join(root,'dist','assets',name+'.glb')
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=path)
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 bpy.ops.object.select_all(action='DESELECT')
 for o in meshes:o.select_set(True)
 bpy.context.view_layer.objects.active=meshes[0];bpy.ops.object.join()
 o=bpy.context.object;o.name=name+' batched architecture'
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_apply=True)
print('ARCHITECTURE BATCHED')
