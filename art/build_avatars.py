"""Original stylized campus characters with clean continuous sculpted meshes.

The articulation remains compatible with World3D (BodyBob, HeadRig, Left/Right
Arm and Leg). Both true smooth WebGL and topology-preserving low-poly versions
are authored here; no decimation of the face or hands.
"""
import bpy, os, math
from mathutils import Vector, Matrix
from math import sin, cos, pi

root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
assets=os.path.join(root,'dist','assets')
SOFT=False

def mat(name,color,roughness=.65):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=roughness
 return m

def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for mesh in list(bpy.data.meshes):
  if not mesh.users:bpy.data.meshes.remove(mesh)

def group(name,pos=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=pos
 return o

def origin(o):
 p=Vector(o.location)
 while o.parent:
  o=o.parent;p+=o.location
 return p

def make(name,verts,faces,m,parent,smooth=True):
 offset=origin(parent)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([Vector(v)-offset for v in verts],[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.parent=parent
 if m:mesh.materials.append(m)
 for face in mesh.polygons:face.use_smooth=smooth
 return o

def rings(name,rows,m,parent,cx=0,segments=None):
 # sampled rounded silhouettes, continuous shape from bottom to top
 n=segments or (10 if SOFT else 32)
 v=[(cx+rx*cos(i*2*pi/n),cy+ry*sin(i*2*pi/n),z) for z,rx,ry,cy in rows for i in range(n)]
 f=[tuple(reversed(range(n))),tuple((len(rows)-1)*n+i for i in range(n))]
 for j in range(len(rows)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;f.append((a,b,b+n,a+n))
 return make(name,v,f,m,parent)

def ell(name,p,scale,m,parent,rot=(0,0,0),detail=False):
 n=(12 if max(scale)>.13 else 10 if max(scale)>.065 else 8) if SOFT else (24 if detail else 18)
 rows=(6 if max(scale)>.13 else 5 if max(scale)>.065 else 4) if SOFT else (14 if detail else 10)
 R=Matrix.Rotation(rot[2],3,'Z')@Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X')
 p=Vector(p);v=[p+R@Vector((0,0,-scale[2]))];f=[]
 for j in range(1,rows):
  a=-pi/2+j*pi/rows
  for i in range(n):
   b=i*2*pi/n;v.append(p+R@Vector((scale[0]*cos(a)*cos(b),scale[1]*cos(a)*sin(b),scale[2]*sin(a))))
 v.append(p+R@Vector((0,0,scale[2])))
 for i in range(n):f.append((0,1+(i+1)%n,1+i))
 for j in range(rows-2):
  for i in range(n):
   a=1+j*n+i;b=1+j*n+(i+1)%n;f.append((a,b,b+n,a+n))
 last=1+(rows-2)*n
 for i in range(n):f.append((last+i,last+(i+1)%n,len(v)-1))
 return make(name,v,f,m,parent)

def cube(name,p,size,m,parent,rot=(0,0,0),bev=.012):
 a,b,c=(x/2 for x in size);R=Matrix.Rotation(rot[2],3,'Z')@Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X')
 verts=[Vector(p)+R@Vector(v) for v in [(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]]
 o=make(name,verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,parent,False)
 if bev and not SOFT:
  b=o.modifiers.new('Rounded manufactured detail','BEVEL');b.width=min(bev,min(size)*.27);b.segments=3
  o.modifiers.new('Weighted shading','WEIGHTED_NORMAL')
 return o

def tube(name,points,radii,m,parent,segments=None):
 n=segments or (8 if SOFT else 12)
 P=[Vector(p) for p in points];vs=[];fs=[]
 for i,p in enumerate(P):
  tangent=(P[min(len(P)-1,i+1)]-P[max(0,i-1)]).normalized()
  reference=Vector((0,0,1)) if abs(tangent.z)<.87 else Vector((0,1,0))
  right=tangent.cross(reference).normalized();up=tangent.cross(right).normalized()
  rad=radii[i]
  for j in range(n):
   a=j*2*pi/n;vs.append(p+rad*(right*cos(a)+up*sin(a)))
 fs.append(tuple(reversed(range(n))))
 fs.append(tuple((len(P)-1)*n+i for i in range(n)))
 for j in range(len(P)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;fs.append((a,b,b+n,a+n))
 return make(name,vs,fs,m,parent)

def haircap(head,hair,style):
 n=14 if SOFT else 40;rows=5 if SOFT else 14
 v=[];f=[]
 for j in range(rows):
  q=j/(rows-1)
  for i in range(n):
   a=i*2*pi/n
   front=max(0,-sin(a));back=max(0,sin(a))
   edge=1.89-.60*front+.24*back+.09*sin(a*2+.7)*(front**2)
   theta=.018+(edge-.018)*q
   v.append((.306*sin(theta)*cos(a),.013+.280*sin(theta)*sin(a),1.446+.290*cos(theta)))
 for j in range(rows-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;f.append((a,a+n,b+n,b))
 f.append(tuple(range(n)))
 # reversed outward normals corrected by generating ring bottom-to-top semantics
 return make('Continuous tailored hairline',v,f,hair,head)

def mouth_surface(head,lip,tooth,smile=.035):
 n=9 if SOFT else 19
 verts=[];faces=[]
 for i in range(n):
  q=-1+2*i/(n-1);x=.091*q;z=1.235+smile*q*q
  y=-.244+.015*q*q
  h=.014*(1-q*q)+.0015
  verts.extend([(x,y-.003,z-h),(x,y-.003,z+h)])
 for i in range(n-1):faces.append((2*i,2*i+2,2*i+3,2*i+1))
 make('Friendly smile shape',verts,faces,lip,head,True)
 # A restrained sliver of white teeth; corners of smile remain dark.
 verts=[];faces=[]
 for i in range(n):
  q=-.77+1.54*i/(n-1);x=.091*q;z=1.235+smile*q*q;y=-.247+.015*q*q-.001
  h=.007*(1-(q/.78)**2)
  verts.extend([(x,y,z+.004-h),(x,y,z+.007+h*.23)])
 for i in range(n-1):faces.append((2*i,2*i+2,2*i+3,2*i+1))
 make('Smile highlight',verts,faces,tooth,head,True)

skin=mat('Honey warm skin',(.54,.253,.123));skin2=mat('Deep warm skin',(.31,.115,.048))
earwarm=mat('Ear shade',(.40,.146,.067));earwarm2=mat('Ear shade deep',(.24,.071,.030))
hair=mat('Espresso hair',(.037,.015,.008));brown=mat('Dark umber hair',(.019,.009,.005))
goldhair=mat('Auburn hair',(.16,.060,.020));hairshine=mat('Warm hair strands',(.093,.039,.018));silverhair=mat('Salt and pepper',(.20,.18,.15))
eye=mat('Dark pupil',(.011,.012,.013),.24);iris=mat('Amber brown iris',(.14,.060,.019),.25);white=mat('Eye whites',(.95,.92,.86),.34)
lip=mat('Smile',(.23,.047,.029),.72);tooth=mat('Soft ivory',(.92,.86,.74))
denim=mat('Indigo jeans',(.035,.087,.19));coal=mat('Charcoal chinos',(.029,.043,.062));olive=mat('Olive chinos',(.13,.15,.064))
sole=mat('Trainer outsole',(.69,.64,.51));sneaker=mat('Canvas white',(.85,.80,.68));brownshoe=mat('Leather walnut',(.11,.047,.026))
bag=mat('Navy canvas backpack',(.043,.072,.109));zipper=mat('Zipper metal',(.46,.48,.47),.4);navy=mat('Navy jacket',(.022,.071,.16))
teal=mat('Teal identity lanyard',(.026,.38,.37));metal=mat('Brass detailing',(.75,.42,.083),.4);frame=mat('Eyeglass tortoise',(.043,.020,.009))
notebook=mat('Notebook jade',(.024,.24,.13));stitch=mat('Canvas stitching',(.38,.39,.36))

def avatar(name,color,contrast,style,sk=skin):
 clear();shirt=mat(name+' clothing',color);accent=mat(name+' trim',contrast)
 root=group('AvatarRoot');body=group('BodyBob',parent=root);head=group('HeadRig',(0,0,1.29),body)
 # One smooth sculpted silhouette, curved shoulders and a defined waist.
 torso=[(.59,.159,.117,.0),(.63,.207,.141,.0),(.70,.238,.160,.0),(.83,.241,.161,.0),(.96,.259,.155,.0),(1.025,.247,.140,.0),(1.065,.157,.102,.0),(1.074,.108,.086,.0)]
 if style=='friend':torso=[(.59,.176,.13,0),(.65,.214,.141,0),(.76,.183,.135,0),(.91,.229,.17,-.009),(1.00,.242,.146,0),(1.053,.149,.100,0),(1.074,.096,.084,0)]
 rings('Tailored shirt silhouette',torso,shirt,body)
 rings('Smooth neck',[(1.034,.093,.081,0),(1.105,.086,.079,.0),(1.185,.112,.091,-.014)],sk,body)
 # A single chiseled head - no visible intersection seams around jaw/cheeks.
 rows=[(1.128,.085,.098,-.021),(1.15,.146,.139,-.023),(1.183,.198,.182,-.024),(1.24,.240,.222,-.026),(1.31,.269,.239,-.014),(1.39,.282,.248,-.010),(1.47,.283,.248,.002),(1.545,.264,.232,.007),(1.615,.209,.19,.008),(1.665,.143,.127,.009),(1.691,.035,.033,.011)]
 if style=='friend':rows=[(z,rx*(.95 if z<1.34 else .97),ry,cy) for z,rx,ry,cy in rows]
 rings('Smooth sculpted face',rows,sk,head,segments=16 if SOFT else 32)
 hm=brown if style in ['friend','clerk'] else goldhair if style=='senior' else hair
 haircap(head,hm,style)
 # Purposeful hair silhouettes: swept student, curled senior, tied ponytail,
 # side-part lecturer, cardigan clerk with bun, sports cap.
 if style in ['friend','clerk']:
  for side in [-1,1]:
   ell('Long curved sideburn', (side*.244,.005,1.385),(.081,.120,.190),hm,head,(.0,side*.10,0),True)
  ell('Tied hair' if style=='friend' else 'Coiled bun',(.020,.260,1.37),(.132,.143,.205 if style=='friend' else .13),hm,head,(.25,0,0),True)
  ell('Hair clasp',(.020,.345,1.438),(.07,.045,.042),metal,head)
  ell('Swept fringe',(-.12,-.192,1.578),(.183,.092,.086),hm,head,(0,.35,-.16),True)
 elif style=='senior':
  for i,(x,y,z) in enumerate([(-.205,-.055,1.59),(-.121,-.144,1.66),(0,-.164,1.685),(.120,-.126,1.654),(.217,-.056,1.593),(-.02,.018,1.727)]):
   ell('Sculpted coil '+str(i),(x,y,z),(.106,.108,.099),hm,head,(0,.2*i,0),True)
 elif style=='faculty':
  ell('Neat side swept hair',(-.08,-.167,1.604),(.215,.094,.092),hm,head,(0,.28,-.13),True)
  for side in [-1,1]:ell('Grey temple',(side*.265,.005,1.417),(.027,.077,.077),silverhair,head,(0,side*.13,0))
 elif style=='sport':
  ell('Structured cap',(0,-.012,1.611),(.305,.281,.125),shirt,head,detail=True)
  ell('Cap curved brim',(0,-.261,1.535),(.236,.172,.035),accent,head,(.11,0,0),True)
  ell('Cap top button',(0,-.012,1.738),(.027,.025,.025),accent,head)
  cube('Cap athletic crest',(0,-.266,1.62),(.082,.018,.055),tooth,head,bev=.006)
 else:
  ell('Swept crest',(-.081,-.147,1.625),(.211,.122,.109),hm,head,(0,.24,-.15),True)
  ell('Sculpted forelock',(-.185,-.195,1.568),(.128,.097,.078),hm,head,(0,.51,-.14),True)
  ell('Sculpted side sweep',(.137,-.151,1.589),(.145,.105,.081),hm,head,(0,-.18,.13),True)
 # Larger intentional eyes, warm irises, catchlights, defined brows/eyelids.
 for side in [-1,1]:
  ex=side*.105
  ell('Ear',(side*.278,.005,1.355),(.062,.072,.088),sk,head,(0,side*.15,0),True)
  ell('Ear inner',(side*.294,-.033,1.355),(.030,.020,.048),earwarm if sk==skin else earwarm2,head)
  ell('Eyelid outline',(ex,-.225,1.405),(.077,.030,.074),hm,head,(0,side*.06,0),True)
  ell('Bright cartoon eye',(ex,-.243,1.404),(.069,.035,.061),white,head,(0,side*.06,0),True)
  ell('Warm iris',(ex+side*.008,-.272,1.403),(.039,.017,.042),iris,head,detail=True)
  ell('Deep pupil',(ex+side*.008,-.285,1.405),(.023,.011,.025),eye,head,detail=True)
  ell('Bright catchlight',(ex+side*.008-.014,-.296,1.422),(.013,.006,.013),white,head)
  ell('Secondary catchlight',(ex+side*.008+.008,-.295,1.394),(.006,.004,.006),white,head)
  # Curved expressive brow rather than a pasted square.
  points=[(ex-.062,-.250,1.487),(ex-.030,-.266,1.500),(ex+.009,-.269,1.503),(ex+.054,-.249,1.49+(.008 if side==1 else 0))]
  tube('Friendly eyebrow',points,[.011,.019,.020,.012],hm,head)
  if style in ['friend','clerk']:ell('Brass ear stud',(side*.304,-.046,1.302),(.023,.017,.023),metal,head)
 ell('Sculpted nose bridge',(0,-.249,1.345),(.039,.052,.065),sk,head,detail=True)
 ell('Rounded nose tip',(0,-.292,1.318),(.054,.045,.037),sk,head,detail=True)
 mouth_surface(head,lip,tooth,.031 if style=='faculty' else .038)
 if style=='senior':
  # Chin stubble: small neat curved strip, never covers the smile.
  tube('Trimmed chin beard',[(-.105,-.212,1.201),(-.058,-.227,1.170),(0,-.234,1.159),(.058,-.227,1.170),(.105,-.212,1.201)],[.013,.020,.024,.02,.013],hm,head)
 if style in ['faculty','clerk']:
  for side in [-1,1]:
   cx=side*.106
   pts=[(cx+.082*cos(i*2*pi/16),-.301,1.405+.073*sin(i*2*pi/16)) for i in range(17)]
   tube('Rounded eyeglass frame',pts,[.010]*17,frame,head,6 if SOFT else 8)
   tube('Eyeglass temple',[(cx+side*.082,-.301,1.405),(side*.257,-.17,1.405),(side*.291,.008,1.405)],[.010,.009,.007],frame,head)
  tube('Eyeglass bridge',[(-.027,-.307,1.425),(0,-.314,1.437),(.027,-.307,1.425)],[.011]*3,frame,head)
 # Clothes are visually differentiated even at a distance.
 if style=='faculty':
  cube('White shirt panel',(0,-.149,.912),(.226,.035,.27),tooth,body,bev=.012)
  for side in [-1,1]:
   cube('Lapel',(side*.107,-.169,.987),(.098,.053,.175),accent,body,(0,side*.35,0))
  cube('Tie',(0,-.184,.91),(.058,.023,.180),teal,body,bev=.009)
  cube('Tie knot',(0,-.188,1.007),(.067,.025,.049),teal,body,rot=(0,pi/4,0),bev=.007)
 elif style=='clerk':
  for side in [-1,1]:cube('Cardigan collar',(side*.089,-.153,1.01),(.12,.043,.135),accent,body,(0,side*.24,0))
  cube('Cardigan placket',(0,-.166,.840),(.048,.025,.279),accent,body)
  for z in [.73,.82,.91]:ell('Cardigan button',(0,-.184,z),(.018,.01,.018),metal,body)
 elif style=='sport':
  for side in [-1,1]:
   cube('Sports jersey shoulder trim',(side*.149,-.123,.987),(.11,.045,.055),accent,body,(0,-side*.13,0))
  cube('Athletic chest crest',(.093,-.174,.902),(.089,.03,.08),tooth,body)
  for side in [-1,1]:
   cube('Kit stripes',(side*.193,-.112,.805),(.052,.026,.253),accent,body)
 elif style=='student':
  ell('Soft rolled hood',(0,.088,1.043),(.209,.135,.110),accent,body,(.28,0,0),True)
  cube('Hoodie front zip',(0,-.164,.859),(.035,.026,.332),accent,body)
  for side in [-1,1]:
   tube('Hoodie draw cord',[(side*.045,-.147,1.017),(side*.053,-.177,.958),(side*.056,-.181,.925)],[.012,.011,.009],tooth,body)
   cube('Hoodie pocket',(side*.108,-.160,.726),(.132,.043,.104),accent,body,(0,side*.13,0))
 else:
  for side in [-1,1]:cube('Open collar',(side*.076,-.139,1.022),(.104,.038,.092),accent,body,(0,side*.25,0))
  cube('Chest pocket',(.123,-.165,.884),(.094,.026,.069),accent,body)
  if style=='friend':cube('Notebook held close',(.304,-.07,.707),(.170,.062,.230),notebook,body,(0,-.12,-.05));cube('Notebook pages',(.304,-.107,.706),(.153,.020,.222),tooth,body,(0,-.12,-.05))
 if style in ['faculty','clerk']:
  for side in [-1,1]:tube('Identity ribbon',[(side*.084,-.139,1.066),(side*.048,-.180,.903),(0,-.187,.831)],[.014,.012,.011],teal,body)
  cube('Identity badge',(0,-.191,.801),(.136,.035,.10),tooth,body,bev=.006);cube('Badge color stripe',(0,-.213,.824),(.101,.009,.024),teal,body,bev=.002)
 elif style!='sport':
  cube('Rounded campus backpack',(0,.199,.840),(.374,.267,.491),bag,body,bev=.070)
  cube('Backpack accessory pocket',(0,.345,.782),(.284,.088,.209),accent,body,bev=.032)
  cube('Backpack zipper',(0,.392,.818),(.196,.012,.020),zipper,body,bev=.003)
  for side in [-1,1]:
   tube('Contoured backpack strap',[(side*.134,.109,1.058),(side*.152,-.119,1.003),(side*.164,-.165,.857),(side*.158,-.148,.682)],[.032,.029,.027,.023],bag,body)
 # Smooth arm sleeves, forearms, hand mitts; leg tubes retain articulation.
 pants=coal if style in ['faculty','clerk'] else olive if style=='sport' else denim
 for side,label in [(-1,'Left'),(1,'Right')]:
  x=side*.257;arm=group(label+'Arm',(x,0,1.00),body)
  long=style in ['student','faculty','clerk'];cuff=.694 if long else .851
  rings('Rounded sleeve',[(cuff,.068,.070,.004),(cuff+.015,.085,.081,.002),(.934,.103,.093,.0),(1.00,.104,.094,0),(1.025,.070,.07,0)],shirt,arm,cx=x)
  if long:
   rings('Cuff fabric',[(.689,.07,.075,.0),(.721,.076,.077,.002)],accent,arm,cx=x)
  else:
   rings('Sleeve edge',[(.838,.079,.078,0),(.864,.092,.085,0)],accent,arm,cx=x)
  rings('Smooth tapered forearm',[(.622,.050,.050,-.006),(.685,.065,.064,-.005),(.765,.079,.075,0),(.86,.068,.068,0)],sk,arm,cx=x)
  ell('Soft palm',(x,-.015,.619),(.068,.057,.086),sk,arm,(.03,side*.06,0),True)
  ell('Curved thumb',(x-side*.050,-.043,.642),(.034,.037,.050),sk,arm,(.08,side*.23,0))
  if style=='clerk' and side==1:
   rings('Bracelet',[(.687,.072,.070,0),(.707,.072,.070,0)],metal,arm,cx=x,segments=12)
  x=side*.116;leg=group(label+'Leg',(x,0,.626),body)
  rings('Clean trouser silhouette',[(.116,.079,.077,.003),(.143,.084,.081,.002),(.23,.087,.083,0),(.36,.102,.099,0),(.48,.115,.11,0),(.60,.114,.110,0),(.645,.078,.074,0)],pants,leg,cx=x)
  rings('Trouser hem',[(.115,.082,.081,0),(.146,.087,.083,0)],accent if style=='sport' else pants,leg,cx=x,segments=10 if SOFT else 16)
  shoec=brownshoe if style in ['faculty','clerk'] else sneaker
  ell('Rounded shoe upper',(x,-.058,.091),(.106,.169,.075),shoec,leg,(0,side*.03,side*.07),True)
  cube('Rubber outsole',(x,-.057,.036),(.205,.304,.052),sole,leg,(0,0,side*.07),.028)
  if style not in ['faculty','clerk']:
   for y in [-.116,-.061,-.010]:cube('Trainer laces',(x,y,.145),(.110,.018,.012),accent,leg,bev=.003)
 folder=os.path.join(assets,'soft') if SOFT else assets;os.makedirs(folder,exist_ok=True)
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=os.path.join(folder,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)

AVATARS=[
 ('avatar_student',(.79,.075,.022),(.32,.025,.009),'student',skin),
 ('avatar_friend',(.033,.43,.345),(.015,.19,.14),'friend',skin),
 ('avatar_senior',(.32,.079,.58),(.131,.025,.28),'senior',skin2),
 ('avatar_faculty',(.035,.15,.35),(.023,.052,.15),'faculty',skin),
 ('avatar_clerk',(.14,.35,.10),(.045,.15,.042),'clerk',skin2),
 ('avatar_sport',(.88,.38,.021),(.075,.17,.32),'sport',skin)
]
for SOFT in ((True,) if os.environ.get('SIG_SOFT_AVATARS') else (False,True)):
 for names in AVATARS:avatar(*names)
print('ORIGINAL SMOOTH + AUTHORED LOW-POLY AVATARS COMPLETE')
