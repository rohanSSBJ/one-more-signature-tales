"""Hand-modeled rounded, leafy campus trees with two levels of detail.
No imported art; smooth canopy normals express bright daylight."""
import bpy, math, os, random
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def m(name,c):
 v=bpy.data.materials.new(name);v.diffuse_color=(*c,1);v.use_nodes=True;b=v.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.92;return v
bark=m('honey bark',(.27,.13,.055));branchmat=m('tree branches',(.21,.105,.04))
greens=[m('canopy '+str(i),c) for i,c in enumerate([(.105,.32,.045),(.17,.45,.065),(.24,.50,.075),(.32,.59,.105),(.40,.64,.135)])]
def branch(a,b,r1,r2,detail):
 v=Vector(b)-Vector(a);p=(Vector(a)+Vector(b))/2
 bpy.ops.mesh.primitive_cone_add(vertices=9 if detail else 6,radius1=r1,radius2=r2,depth=v.length,location=p)
 o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();o.name='Tapered branch';o.data.materials.append(bark if r1>.1 else branchmat)
 for f in o.data.polygons:f.use_smooth=True
def crown(loc,s,seed,color,detail):
 random.seed(seed);bpy.ops.mesh.primitive_uv_sphere_add(segments=14 if detail else 9,ring_count=10 if detail else 6,radius=1,location=loc)
 o=bpy.context.object;o.name='Sculpted leafy crown';o.data.materials.append(greens[color])
 for v in o.data.vertices:
  f=1+.055*math.sin(7*v.co.x+2*v.co.z+seed)*math.sin(4*v.co.y+seed);v.co.x*=s[0]*f;v.co.y*=s[1]*f;v.co.z*=s[2]*f
 for f in o.data.polygons:f.use_smooth=True
def tree(name,seed,height,sx,sy,sz,detail):
 clear();random.seed(seed)
 branch((0,0,0),(.014,-.025,height*.80),.13,.052,detail)
 # main volume and three soft, connected leafy lobes, with subtle palette contrast
 crown((0,0,height),(sx,sy,sz),seed,2,detail)
 for i,(dx,dy,dz,k,c) in enumerate([(-.49,.08,-.12,.67,1),(.44,.18,-.14,.66,2),(.02,-.51,-.09,.64,3),(.09,.03,.50,.54,4)]):
  loc=(sx*dx,sy*dy,height+sz*dz);branch((.014,0,height*.57),loc,.055,.024,detail)
  crown(loc,(sx*k,sy*k,sz*k),seed+i+1,c,detail)
 bpy.ops.object.select_all(action='SELECT')
 p=os.path.join(out,('' if detail else 'soft/')+name+'.glb')
 bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_apply=True)
for detail in [True,False]:
 tree('tree',81,1.04,.52,.53,.53,detail)
 tree('tree_tall',42,1.17,.37,.39,.66,detail)
 tree('tree_round',17,1.0,.61,.56,.46,detail)
print('Rounded campus trees complete')
