"""Five original stylized cutaway interiors for encounter scenes.
The camera views from the open +X/+Y corner in Blender coordinates.
The player stands at (.55,1.15), the staff character at (-.94,-.70).
Each shell preserves the old 5.4 x 4.6 footprint and renderer layer names.
"""
import bpy,bmesh,math,os
from mathutils import Vector,Euler
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf')

def material(n,c,r=.8):
    m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;return m
cream=material('Ivory trim',(.94,.85,.64));white=material('Warm paper',(.98,.94,.81));wood=material('Warm walnut',(.32,.15,.075));oak=material('Honey oak',(.64,.36,.16))
black=material('Chocolate charcoal',(.05,.067,.075));navy=material('Deep blue',(.055,.14,.30));teal=material('Petrol green',(.055,.36,.31))
red=material('Rust red',(.60,.17,.08));gold=material('Brass yellow',(.92,.57,.10));sage=material('Potted foliage',(.16,.40,.18));leaf=material('Fresh sage',(.32,.57,.21))
glass=material('Daylit blue glass',(.28,.60,.72),.35);reflection=material('Window light',(.57,.84,.92),.4)
grey=material('Silver metal',(.46,.54,.55));char=material('Computer charcoal',(.07,.10,.13))
yellow=material('Manila folder',(.87,.62,.21));pink=material('Coral file',(.76,.34,.26));purple=material('Plum file',(.32,.17,.42))
paperline=material('Printed ink',(.20,.25,.27));chalk=material('Chalk',(.92,.93,.82))
floor1=material('Warm parquet',(.65,.42,.22));floor2=material('Light parquet',(.74,.51,.28));floor3=material('Medium parquet',(.58,.39,.23))
stone=material('Pale terrazzo',(.69,.69,.58));stone2=material('Light terrazzo',(.80,.79,.67));stone3=material('Muted terrazzo',(.60,.65,.58))
files=[navy,teal,red,yellow,pink,purple,white]
soft=False;groups={};group='Furniture and paperwork'
def emit(v,f,m):
    a=groups.setdefault(group,([],[],[],[]));vs,fs,ms,mats=a;i=len(vs);vs.extend(v);fs.extend(tuple(i+j for j in q) for q in f)
    if m not in mats:mats.append(m)
    ms.extend([mats.index(m)]*len(f))
def box(x,y,z,w,d,h,m,b=0,rz=0,rx=0):
    a,b_,c=w/2,d/2,h/2
    v=[(-a,-b_,-c),(a,-b_,-c),(a,b_,-c),(-a,b_,-c),(-a,-b_,c),(a,-b_,c),(a,b_,c),(-a,b_,c)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    if b and (not soft or b>=.028):
        bm=bmesh.new();q=[bm.verts.new(p) for p in v]
        for t in f:bm.faces.new([q[i] for i in t])
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(b,w*.22,d*.22,h*.22),segments=1 if soft else 2,affect='EDGES')
        bm.verts.index_update();v=[tuple(i.co) for i in bm.verts];f=[tuple(j.index for j in face.verts) for face in bm.faces];bm.free()
    R=Euler((rx,0,rz)).to_matrix();vs=[]
    for p in v:
        u=R@Vector(p);vs.append((x+u.x,y+u.y,z+u.z))
    emit(vs,f,m)
def cylinder(x,y,z,r,h,m,axis='z',n=16,bevel=.012):
    if soft:n=min(10,n)
    b=min(bevel,r*.25,h*.22);rs=[(-h/2,r-b),(-h/2+b,r),(h/2-b,r),(h/2,r-b)] if b else [(-h/2,r),(h/2,r)]
    v=[]
    for zz,rr in rs:
        for i in range(n):
            a=math.pi*2*i/n;u=rr*math.cos(a);vv=rr*math.sin(a);p=(u,vv,zz) if axis=='z' else (u,zz,vv)
            v.append((x+p[0],y+p[1],z+p[2]))
    f=[tuple(reversed(range(n))),tuple((len(rs)-1)*n+j for j in range(n))]
    for k in range(len(rs)-1):
        for i in range(n):f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    if axis=='y':f=[tuple(reversed(q)) for q in f]
    emit(v,f,m)
def letter(txt,x,y,z,w,h,m=white):
    c=bpy.data.curves.new('Office wall lettering','FONT');c.body=txt;c.font=font;c.align_x='CENTER';c.align_y='CENTER';c.size=1;c.resolution_u=2
    o=bpy.data.objects.new('Enamel lettering',c);bpy.context.collection.objects.link(o);o.rotation_euler=(math.pi/2,0,math.pi);o.location=(x,y,z)
    bpy.context.view_layer.update();d=o.dimensions;sc=min(w/max(.01,d.x),h/max(.01,d.z));o.scale=(sc,sc,sc)
    bpy.context.view_layer.update();ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=bpy.data.meshes.new_from_object(ev)
    emit([tuple(o.matrix_world@v.co) for v in mesh.vertices],[tuple(p.vertices) for p in mesh.polygons],m)
    bpy.data.meshes.remove(mesh);bpy.data.objects.remove(o,do_unlink=True);bpy.data.curves.remove(c)
def export(name):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    objects=[]
    for n,(vs,fs,ms,mats) in groups.items():
        m=bpy.data.meshes.new(n);m.from_pydata(vs,[],fs);m.update();o=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(o)
        for a in mats:m.materials.append(a)
        for p,i in zip(m.polygons,ms):p.material_index=i
        o.select_set(True);objects.append(o)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,'soft' if soft else '',name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)
    print('Encounter room',name,'soft' if soft else 'GPU',sum(len(v[0]) for v in groups.values()),flush=True)
def room(accent,wall,wood_floor=True,rug=True,darkfloor=False):
    global groups,group
    groups={};group='Cutaway base';
    box(0,0,-.10,5.4,4.6,.20,accent,.06)
    group='Parquet floor'
    box(0,0,.026,5.20,4.40,.07,wood if wood_floor else stone,.016)
    group='Floor tile parquet'
    if wood_floor:
        for row in range(10):
            for col in range(6):
                x=-2.16+col*.864;y=-1.98+row*.44
                box(x,y,.075,.852,.429,.025,[floor1,floor2,floor3][(row*5+col*7)%3])
    else:
        for row in range(7):
            for col in range(8):
                x=-2.275+col*.65;y=-1.886+row*.628
                box(x,y,.075,.639,.616,.025,[stone,stone2,stone3][(col*5+row*7)%3])
    if rug:
        # A large rug grounds the room and guides attention to the encounter.
        box(-.12,.32,.098,3.0,2.36,.022,cream,.010)
        box(-.12,.32,.114,2.87,2.22,.017,accent,.008)
        box(-.12,.32,.125,2.63,1.98,.010,wall)
        for i in [-1,1]:
            box(-.12,.32+i*.88,.132,2.54,.035,.005,accent)
            box(-.12+i*1.26,.32,.132,.034,1.76,.005,accent)
    group='Back wall'
    box(0,-2.13,1.14,5.30,.20,2.30,wall,.035)
    box(0,-2.13,2.30,5.30,.23,.11,cream,.026)
    box(0,-2.008,.16,5.12,.085,.21,accent,.016)
    group='Side wall'
    box(-2.55,0,1.14,.20,4.4,2.30,wall,.035)
    box(-2.55,0,2.30,.23,4.4,.11,cream,.026)
    box(-2.43,0,.16,.085,4.36,.21,accent,.016)
    group='Furniture and paperwork'
    # Deeply framed daylight window, facing into the open room.
    box(-1.28,-2.002,1.48,1.54,.10,1.05,wood,.026)
    box(-1.28,-1.94,1.48,1.42,.043,.92,glass,.025)
    box(-1.28,-1.91,1.48,.045,.038,.92,cream,.008)
    box(-1.28,-1.905,1.48,1.42,.038,.043,cream,.008)
    for dx in [-.55,.15]:box(-1.28+dx,-1.909,1.63,.074,.012,.49,reflection,0,0,.0)
    box(-1.28,-1.93,.944,1.62,.28,.10,cream,.023)
    # Curtain rod and neatly bundled curtains.
    cylinder(-2.03,-1.82,2.07,.038,.075,gold,'y',12)
    cylinder(-.53,-1.82,2.07,.038,.075,gold,'y',12)
    box(-1.28,-1.83,2.07,1.67,.045,.045,wood,.008)
    for x in [-1.93,-.63]:
        box(x,-1.86,1.58,.22,.11,.83,accent,.029)
        box(x,-1.795,1.34,.24,.032,.055,cream,.011)
    # Picture rail, wall lamp and room cutaway edge trim.
    box(0,-1.997,2.14,5.06,.051,.058,cream,.012)
    box(-2.413,0,2.14,.051,4.26,.058,cream,.012)
def chair(x,y,c=teal,angle=0,arm=False):
    # chair faces +Y at angle zero; camera x+/y+ sees its contours.
    def p(u,v,z):return (x+math.cos(angle)*u-math.sin(angle)*v,y+math.sin(angle)*u+math.cos(angle)*v,z)
    box(*p(0,0,.35),.50,.49,.12,c,.050,angle)
    box(*p(0,-.19,.64),.50,.13,.52,c,.045,angle)
    for xx in [-.19,.19]:
        for yy in [-.18,.18]:box(*p(xx,yy,.19),.065,.065,.29,wood,.012,angle)
    if arm:
        for xx in [-.26,.26]:
            box(*p(xx,0,.48),.085,.43,.08,wood,.025,angle)
            box(*p(xx,.13,.40),.052,.05,.18,wood,.007,angle)
def desk(x=-.26,y=.08,c=wood,style='normal',width=2.22):
    h=.78
    box(x,y,h,width,.77,.14,c,.05)
    if style=='executive':
        box(x,y,.44,width-.16,.48,.56,c,.039)
        box(x,y+.253,.43,width-.29,.045,.44,oak,.020)
        for xx in [x-.69,x+.69]:box(xx,y+.279,.43,.07,.038,.46,cream,.009)
    elif style=='service':
        box(x,y,.43,width-.13,.64,.57,c,.043)
        for xx in [x-.72,x,x+.72]:
            box(xx,y+.33,.43,.61,.032,.44,cream,.016)
            box(xx,y+.352,.43,.47,.016,.32,teal,.013)
    else:
        for xx in [x-width/2+.12,x+width/2-.12]:
            for yy in [y-.28,y+.28]:box(xx,yy,.39,.11,.10,.62,c,.023)
        box(x,y+.24,.47,width-.22,.09,.38,c,.024)
        box(x+width/2-.31,y,.48,.49,.60,.48,c,.022)
        for i in range(3):
            z=.30+i*.156;box(x+width/2-.31,y+.315,z,.43,.042,.12,oak,.012)
            box(x+width/2-.31,y+.353,z,.15,.045,.022,gold,.008)
    return h+.07
def papers(x,y,z,count=3,rot=0,color=white):
    for i in range(count):box(x+i*.011,y-i*.007,z+i*.018,.34,.24,.018,color,0,rot+i*.035)
    if count:
        for i in range(4):box(x+.025,y-.072+i*.043,z+count*.018,.23 if i!=3 else .15,.010,.006,paperline,0,rot)
def stack(x,y,z,n=4):
    for i in range(n):
        box(x+i*.012,y,z+i*.07,.40,.31,.064,files[i%len(files)],.011,.02*(i%2))
        box(x+i*.012,y+.158,z+i*.07,.27,.012,.040,white,.003)
        box(x+i*.07-.05,y-.06,z+i*.07+.034,.085,.09,.005,white)
def pen(x,y,z,c=navy):
    box(x,y,z,.27,.025,.022,c,.004,.50)
    box(x+.11,y+.06,z,.058,.026,.024,gold,.006,.50)
def cup(x,y,z,c=cream):
    cylinder(x,y,z+.055,.075,.11,c,n=16,bevel=.013)
    cylinder(x,y,z+.111,.061,.012,wood,n=16,bevel=.003)
    # Small ear.
    box(x+.085,y,z+.065,.075,.037,.05,c,.018)
def stamp(x,y,z):
    box(x,y,z+.036,.16,.13,.065,red,.016)
    cylinder(x,y,z+.095,.042,.105,wood,n=12,bevel=.005)
def computer(x,y,z,monitor=True):
    if monitor:
        box(x,y,z+.022,.33,.24,.044,char,.015)
        box(x,y,z+.176,.08,.065,.26,grey,.013)
        box(x,y,z+.38,.58,.075,.38,char,.04,0,-.09)
        box(x,y+.045,z+.39,.51,.026,.30,glass,.02,0,-.09)
        for i in range(3):box(x+.02,y+.062,z+.34+i*.072,.29,.010,.021,white)
        box(x,y+.31,z+.025,.47,.18,.045,char,.014)
        for i in range(4):
            for j in range(7 if soft else 9):box(x-.18+j*.04,y+.24+i*.039,z+.05,.033,.029,.007,grey)
    else:
        box(x,y,z+.025,.48,.32,.05,char,.018)
        box(x,y-.12,z+.22,.48,.045,.33,char,.021,0,-.23)
        box(x,y-.087,z+.23,.42,.014,.27,glass,.01,0,-.23)
        box(x,y+.05,z+.055,.39,.15,.012,grey,.009)
def cabinet(x,y,z0=.10,w=1.0,h=1.25,c=oak,open_shelf=True):
    box(x,y,z0+h/2,w,.46,h,c,.035)
    if open_shelf:
        box(x,y+.24,z0+h/2,w-.09,.025,h-.09,wood,.01)
        for row in range(3):
            z=z0+.13+row*h/3
            box(x,y+.285,z-.08,w-.10,.31,.065,cream,.013)
            for j in range(6):
                hh=.22+(j%3)*.037
                xx=x-w/2+.13+j*(w-.26)/5
                box(xx,y+.31,z+hh/2-.04,.105,.22,hh,files[(j+row*2)%len(files)],.010)
                box(xx,y+.426,z+hh/2-.04,.062,.012,.075,white,.003)
    else:
        for i in range(4):
            z=z0+.18+i*(h-.28)/3
            box(x,y+.25,z,w-.095,.04,.24,cream,.012)
            box(x,y+.285,z,.23,.042,.035,gold,.008)
        box(x,y,z0+h+.035,w+.05,.52,.07,oak,.014)
def plant(x,y,z=.10,sz=1):
    cylinder(x,y,z+.16*sz,.17*sz,.32*sz,red,n=12,bevel=.022)
    cylinder(x,y,z+.31*sz,.181*sz,.055*sz,cream,n=12,bevel=.012)
    for i in range(5):
        a=i*2*math.pi/5;xx=x+math.cos(a)*.12*sz;yy=y+math.sin(a)*.12*sz
        box(xx,yy,z+.43*sz,.10*sz,.17*sz,.29*sz,leaf if i%2 else sage,.042,a,.30)
def wall_board(txt,x,z,w,h,c=teal,sub=None):
    box(x,-1.992,z,w,.08,h,oak,.028)
    box(x,-1.941,z,w-.09,.025,h-.09,c,.016)
    letter(txt,x,-1.921,z+(h*.15 if sub else 0),w-.18,h*.31,white)
    if sub:
        letter(sub,x,-1.917,z-h*.21,w-.16,h*.17,cream)
def notice(x,z,c=yellow,n=5,w=1.62,h=.90):
    box(x,-1.992,z,w,.075,h,wood,.025)
    box(x,-1.944,z,w-.08,.024,h-.08,c,.013)
    for i in range(n):
        xx=x-w*.33+(i%3)*w*.31;zz=z+.14-(i//3)*.34;col=[white,cream,pink,white,yellow][i%5]
        box(xx,-1.918,zz,.30,.027,.33,col,.009,0,(i%3-1)*.07)
        cylinder(xx,-1.890,zz+.105,.022,.035,red,'y',10,.002)
        for j in range(3):box(xx,-1.897,zz-.065+j*.062,.19,.008,.013,paperline)
def clock(x,z):
    cylinder(x,-1.963,z,.22,.075,wood,'y',20,.017)
    cylinder(x,-1.916,z,.181,.025,white,'y',20,.008)
    for a in range(4):
        theta=a*math.pi/2;box(x+math.cos(theta)*.145,-1.897,z+math.sin(theta)*.145,.018,.015,.023,black)
    box(x,-1.889,z+.045,.020,.014,.11,black);box(x+.045,-1.889,z,.10,.014,.019,black);cylinder(x,-1.879,z,.024,.02,gold,'y',10,.004)
def certificate(x,z,w=.60,h=.40):
    box(x,-1.987,z,w,.075,h,wood,.018)
    box(x,-1.941,z,w-.07,.025,h-.07,cream,.008)
    box(x,-1.923,z+.08,.25,.016,.035,navy)
    for i in range(3):box(x,-1.921,z+.01-i*.055,.30-i*.04,.014,.014,paperline)
    cylinder(x+w*.29,-1.920,z-h*.245,.055,.022,gold,'y',12,.004)
def campus_trophy(x,y,z):
    box(x,y,z+.028,.19,.18,.056,wood,.018)
    cylinder(x,y,z+.10,.053,.11,gold,n=12,bevel=.01)
    cylinder(x,y,z+.21,.105,.14,gold,n=16,bevel=.022)
    cylinder(x,y,z+.28,.10,.025,cream,n=16,bevel=.005)
    for sign in [-1,1]:box(x+sign*.11,y,z+.22,.075,.035,.08,gold,.019)
def receipt_tray(x,y,z,c=navy):
    box(x,y,z+.025,.40,.30,.050,c,.014)
    for xx in [-.19,.19]:box(x+xx,y,z+.065,.035,.30,.09,c,.012)
    box(x,y-.13,z+.065,.37,.035,.09,c,.012)
    papers(x,y-.015,z+.053,3)
# Room palettes and exact layouts. No furnishing covers either actor's standing square.
def faculty():
    accent=material('Faculty sage teal',(.10,.33,.28));wall=material('Faculty warm plaster',(.78,.69,.49))
    room(accent,wall,True,True);z=desk(-.25,.12,oak)
    chair(-.95,-1.43,accent,arm=True);chair(1.71,.95,accent,angle=-.20);computer(-.65,.02,z,False);papers(.33,.10,z,4,.09);pen(.34,.32,z+.08);cup(-1.09,.26,z,cream);stack(.68,-.07,z,3)
    cabinet(1.83,-1.72,w=1.04,h=1.65,c=wood);plant(-2.03,1.72,.1,1.09)
    wall_board('OFFICE HOURS',.80,1.64,1.60,.75,accent,'MON - FRI');clock(2.08,2.0);certificate(.03,2.05,.53,.37)
    # Academic notes on the pinboard, specimen and an exam paper stack.
    notice(.85,1.02,cream,3,1.49,.51);papers(1.85,-1.66,1.80,4,.0)
    export('interior_faculty')
def hod():
    accent=material('HOD executive plum',(.28,.12,.34));wall=material('HOD warm mauve',(.70,.57,.54))
    room(accent,wall,True,True);z=desk(-.22,.12,wood,'executive',2.45)
    chair(-.95,-1.43,accent,arm=True);chair(1.66,.88,accent,arm=True,angle=-.25)
    computer(-.59,-.02,z,True);papers(.38,.09,z,3,.03);stamp(.74,.28,z);cup(-1.19,.19,z)
    cabinet(1.82,-1.68,w=1.03,h=1.58,c=wood,open_shelf=False);campus_trophy(1.55,-1.70,1.76);campus_trophy(2.03,-1.70,1.76)
    plant(-2.03,1.76,.1,1.35);wall_board('DEPARTMENT',.76,1.68,1.47,.64,accent,'HEAD OF DEPT')
    for x in [.23,.85,1.45]:certificate(x,1.04,.51,.36)
    clock(2.14,2.0)
    export('interior_hod')
def coordinator():
    accent=material('Coordinator orange',(.72,.33,.09));wall=material('Coordinator honey plaster',(.92,.74,.47))
    room(accent,wall,False,True);z=desk(-.22,.12,oak,'normal',2.28)
    chair(-.95,-1.43,teal,arm=True);chair(1.72,.96,teal,angle=-.20)
    computer(-.64,.02,z,False);stack(.22,-.02,z,5);papers(.49,.31,z,2,.08);pen(.62,.34,z+.04);cup(-1.13,.25,z,cream)
    cabinet(1.84,-1.70,w=1.04,h=1.25,c=teal,open_shelf=False);receipt_tray(1.63,-1.66,1.46,red)
    plant(-2.03,1.72,.10,1.0);notice(.87,1.45,yellow,6,1.85,1.03);wall_board('EVENT DESK',.84,2.05,1.69,.35,teal)
    # Mini event bunting hung above the notice board, a playful campus office.
    for i in range(6):
        x=-.1+i*.32;y=-1.868;zz=2.22-math.sin(i*math.pi/5)*.10
        emit([(x-.13,y,zz),(x+.13,y,zz),(x,y,zz-.15)],[(0,1,2)],files[i])
    campus_trophy(2.07,-1.70,1.44)
    export('interior_coordinator')
def accounts():
    accent=material('Accounts service green',(.055,.37,.23));wall=material('Accounts mint plaster',(.69,.80,.57))
    room(accent,wall,False,False);z=desk(-.15,.14,accent,'service',2.42)
    chair(-.95,-1.43,accent)
    # Distinct service counter register and receipt devices.
    box(-.82,-.04,z+.067,.51,.36,.132,grey,.024);box(-.82,-.14,z+.18,.49,.19,.13,char,.020)
    for i in range(4):
        for j in range(5):box(-1.00+j*.09,.02+i*.055,z+.147,.065,.045,.016,cream,.006)
    box(-.82,-.23,z+.29,.37,.055,.17,char,.017)
    box(-.82,-.197,z+.29,.31,.016,.118,teal,.008)
    box(.30,.04,z+.095,.40,.28,.18,grey,.033);box(.30,.12,z+.18,.32,.084,.045,char,.009)
    papers(.30,.19,z+.21,1);receipt_tray(.76,-.015,z,navy);stamp(.64,.29,z);papers(-.20,.32,z,2)
    for i in range(3):cylinder(-.17+i*.10,.04,z+.019,.04,.025,gold,n=12,bevel=.004)
    cabinet(1.86,-1.73,w=1.04,h=1.35,c=accent,open_shelf=False);plant(-2.03,1.73,.10,1.0)
    for i in range(2):chair(1.83,.62+i*.68,accent,angle=math.pi/2)
    wall_board('ACCOUNTS',.78,1.70,1.62,.65,accent,'FEES / REFUNDS');notice(.75,1.06,cream,3,1.50,.57);clock(2.08,2.0)
    export('interior_accounts')
def registrar():
    accent=material('Registrar deep cobalt',(.10,.25,.48));wall=material('Registrar chalk blue plaster',(.65,.75,.76))
    room(accent,wall,False,True);z=desk(-.23,.12,oak,'normal',2.38)
    chair(-.95,-1.43,accent,arm=True);chair(1.72,.98,accent,angle=-.20)
    computer(-.72,.0,z,True);receipt_tray(.10,-.02,z,accent);receipt_tray(.57,-.02,z,red);stamp(.44,.29,z);papers(-.15,.30,z,3);pen(.05,.34,z+.05)
    cabinet(1.84,-1.70,w=1.04,h=1.66,c=accent);cabinet(-1.98,1.16,w=.95,h=.88,c=accent,open_shelf=False)
    stack(-2.00,1.16,1.06,5);plant(2.03,1.76,.10,.92)
    wall_board('STUDENT RECORDS',.82,1.73,1.83,.65,accent,'REGISTRAR OFFICE');notice(.74,1.03,white,3,1.67,.55);clock(2.12,2.0)
    export('interior_registrar')
for soft in [False,True]:
    faculty();hod();coordinator();accounts();registrar()
print('ENCOUNTER INTERIORS COMPLETE')
