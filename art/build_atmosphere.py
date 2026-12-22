"""Original animated atmosphere props for the campus: faceted clouds, pigeons, flag."""
import bpy,os,math,shutil
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
src=open(os.path.join(root,'art','build_campus.py')).read().split('# Base and courtyard')[0];exec(compile(src,'build_campus.py','exec'),globals())
def clear():bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def export(n):
 bpy.ops.object.select_all(action='SELECT');p=os.path.join(out,n+'.glb');bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_apply=True);shutil.copyfile(p,os.path.join(out,'soft',n+'.glb'))
def empty(n,pos=(0,0,0)):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.location=pos;return o
def parent(o,p):
 bpy.context.view_layer.update();m=o.matrix_world.copy();o.parent=p;o.matrix_world=m
cloud1=mat('Cloud warm white',(.98,.97,.86));cloud2=mat('Cloud shadow blue',(.75,.87,.92));gray=mat('Pigeon blue grey',(.37,.49,.56));birdwhite=mat('Pigeon pale feather',(.79,.84,.78));beak=mat('Ochre beak',(.91,.50,.10));flagMat=mat('Campus teal cloth',(.13,.59,.52));flagStripe=mat('Campus gold stripe',(.92,.63,.13));polemat=mat('Metal pole',(.53,.63,.63))
clear()
for x,y,z,r,s in [(-1.15,0,.18,.68,(1.2,.90,.64)),(-.47,.12,.36,.91,(1.10,.95,.81)),(.35,.01,.54,1.07,(1.0,.88,.85)),(1.16,-.02,.25,.68,(1.1,.89,.7)),(.02,-.40,.18,.69,(1.22,.77,.68))]:
 ico('Cloud puff',x,y,z,r,cloud1 if z>.25 else cloud2,s,2)
export('cloud')
clear()
rootb=empty('BirdRoot');body=ico('Pigeon body',0,0,0,.20,gray,(.74,1.4,.86),2);parent(body,rootb)
head=ico('Pigeon head',0,-.19,.07,.115,birdwhite,(.93,.95,1),2);parent(head,rootb)
b=cube('Beak',0,-.29,.045,.055,.08,.045,beak,.005);parent(b,rootb)
# triangular tail and two wing joints, so the wing motion is made in-game.
def poly(n,verts,faces,m):
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(o);material(o,m);return o
parent(poly('Tail',[(0,.15,.01),(-.10,.38,.02),(.10,.38,.02)],[(0,1,2),(2,1,0)],gray),rootb)
for side,n in [(-1,'LeftWing'),(1,'RightWing')]:
 e=empty(n,(side*.11,0,.015));e.parent=rootb
 wing=poly(n+' feather',[(side*.11,-.07,0),(side*.50,-.01,.035),(side*.55,.17,0),(side*.13,.16,.005)],[(0,1,2,3),(3,2,1,0)],birdwhite);parent(wing,e)
export('bird')
clear();cyl('Flag pole',0,0,.83,.027,1.67,polemat,10);cyl('Flag base',0,0,.055,.13,.105,stone,12);ico('Finial',0,0,1.68,.045,yellow,sub=1)
# The subdivided cloth has real vertices for live wave deformation.
verts=[];faces=[]
for i in range(9):
 for j in range(4):verts.append((.04+i*.085,0,1.60-j*.11))
for i in range(8):
 for j in range(3):
  a=i*4+j;faces.append((a,a+4,a+5,a+1))
o=poly('BannerMesh',verts,faces,flagMat);o.data.materials.append(flagStripe)
for i,p in enumerate(o.data.polygons):
 if i%3==2:p.material_index=1
export('flag')
print('ATMOSPHERE COMPLETE')
