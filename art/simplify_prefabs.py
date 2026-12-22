import bpy,os,glob
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
for file in glob.glob(os.path.join(root,'dist','assets',('avatar_*.glb' if os.environ.get('SIG_AVATARS_ONLY') else '*.glb'))):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=file)
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and len(o.data.polygons)>48:
            m=o.modifiers.new('Software renderer simplification','DECIMATE');m.ratio=.24
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(root,'dist','assets','soft',os.path.basename(file)),export_format='GLB',use_selection=True,export_apply=True)
