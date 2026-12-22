"""Original cutaway interiors for the campus RPG."""
import bpy, os, math
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
src=open(os.path.join(root,'art','build_campus.py')).read().split('# Base and courtyard')[0]
exec(compile(src,'build_campus.py','exec'),globals())
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def export(name):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)
def room():
 clear();cube('Cutaway base',0,0,-.10,5.4,4.6,.20,wood,.05);cube('Wooden parquet',0,0,.03,5.2,4.4,.07,pave)
 for x in range(-2,3):
  for y in range(-2,3):
   cube('Floor tile',x*.98,y*.82,.075,.965,.805,.035,pave if (x+y)%2 else pave2)
 cube('Back wall',0,-2.13,1.15,5.3,.20,2.3,light,.03);cube('Side wall',-2.55,0,1.15,.20,4.4,2.3,cream,.03)
 cube('Window surround',-.8,-2.015,1.37,1.15,.09,.86,wood,.025);cube('Window',-.8,-1.95,1.38,1.02,.055,.74,glass);cube('Window mullion',-.8,-1.91,1.38,.045,.045,.74,light)
 cube('Wall notice board',1.34,-1.98,1.45,1.45,.08,.83,wood,.022);cube('Board cork',1.34,-1.925,1.45,1.31,.025,.70,yellow)
 for i in range(4):cube('Pinned paper',.89+i*.29,-1.9,1.47-(i%2)*.11,.21,.022,.26,white)
def desk(x=0,y=-.15):
 cube('Desk',x,y,.51,1.7,.75,.12,wood,.035)
 for xx in [-.72,.72]:
  for yy in [-.27,.27]:cube('Leg',x+xx,y+yy,.24,.11,.11,.48,wood,.017)
def chair(x,y,c=green):
 cube('Chair seat',x,y,.28,.46,.46,.10,c,.05);cube('Chair back',x,y-.18,.53,.46,.10,.46,c,.035)
 for xx in [-.17,.17]:
  for yy in [-.17,.17]:cube('Chair legs',x+xx,y+yy,.13,.06,.06,.26,wood,.01)
def files(x,y,z):
 for i in range(4):cube('File stack',x+i*.025,y,z+i*.055,.39,.28,.055,[yellow,white,red,glass][i],.008)
def shelf(x,y):
 cube('Book cabinet',x,y,.82,.93,.38,1.63,wood,.02)
 for row in range(3):
  z=.35+row*.46;cube('Shelf',x,y+.035,z-.15,.82,.37,.055,light)
  for j in range(6):cube('Book',x-.34+j*.135,y+.055,z,.105,.30,.25+(j%2)*.065,[red,yellow,glass,green,white,cream][j],.008)
room();desk();chair(0,-.78);chair(0,.60);shelf(2,-1.78);files(.40,-.18,.61)
cube('Computer screen',-.40,-.25,.83,.50,.08,.35,navy,.028);cube('Screen display',-.40,-.195,.83,.42,.018,.28,glass);cube('Keyboard',-.40,0,.59,.40,.21,.045,steel,.01);cube('Rubber stamp',.08,.11,.68,.12,.15,.12,red,.03);export('interior_office')
room();desk(0,-.3);chair(0,-.98);chair(0,.45);shelf(-1.7,-1.75);shelf(1.43,-1.75);files(.48,-.30,.61);export('interior_library')
room();desk(0,-.15);chair(0,-.80);cube('Photocopier',.23,-.15,.86,.80,.57,.52,steel,.06);cube('Print lid',.23,-.15,1.15,.81,.58,.075,navy,.028);cube('Paper tray',.23,.19,.85,.50,.19,.13,white,.015);files(-.50,-.1,.61);shelf(2,-1.78);export('interior_copy')
room();forbidden=False
for x in [-1.25,1.0]:
 cyl('Cafe table',x,-.1,.46,.49,.08,wood,16);cyl('Table leg',x,-.1,.24,.08,.43,wood,12);chair(x,-.75,red);chair(x,.50,yellow);cyl('Chai cup',x,-.1,.56,.065,.12,white,12)
cube('Counter',0,-1.75,.49,2.1,.53,.93,wood,.03);export('interior_canteen')
