"""Original chunky stylized architecture for the campus simulation.
All buildings preserve the previous horizontal collision footprint and approach side.
Generate detailed beveled WebGL models and a compact faceted CPU mesh in one run.
"""
import bpy,bmesh,os,math
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf')
def mat(name,col,roughness=.8):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=roughness
    return m
ivory=mat('Warm ivory stone',(.91,.79,.53));white=mat('Light cream painted wood',(.96,.90,.71))
stone=mat('Pavement sandstone',(.59,.59,.47));tile=mat('Pale sandstone paver',(.77,.71,.54))
dark=mat('Deep window recess',(.035,.079,.085));glass=mat('Blue petrol glass',(.06,.27,.33),.4)
liteglass=mat('Glazed light reflection',(.22,.52,.63),.4);timber=mat('Warm oak',(.35,.16,.07))
brass=mat('Antique gold',(.91,.54,.10));gold=mat('Light gold',(.99,.78,.31))
black=mat('Charcoal',(.085,.10,.104));green=mat('Shrub leaves',(.12,.38,.19));leaf=mat('Fresh leaves',(.28,.57,.20))
cream=mat('Paper',(.98,.94,.78));brown=mat('Coffee',(.23,.10,.035));metal=mat('Cool steel',(.44,.58,.58))
# Previous actual symmetric X, asymmetric front (-Y) and rear (+Y) limits.
specs={
'faculty':(1.253,1.395,1.030,2,'FACULTY',(.66,.29,.16),(.23,.43,.40),'academic'),
'hod':(1.143,1.340,.975,2,'HOD OFFICE',(.85,.66,.44),(.29,.18,.37),'department'),
'coordinator':(1.018,1.310,.945,1,'COORDINATOR',(.89,.65,.32),(.67,.22,.07),'coordinator'),
'accounts':(1.053,1.335,.970,1,'ACCOUNTS',(.59,.76,.54),(.06,.35,.27),'accounts'),
'registrar':(1.253,1.380,1.015,2,'ADMIN OFFICE',(.84,.64,.38),(.13,.30,.53),'admin'),
'library':(1.473,1.415,1.050,2,'LIBRARY',(.72,.38,.21),(.11,.45,.39),'library'),
'hostel':(1.393,1.365,1.000,3,'HOSTEL',(.86,.60,.38),(.49,.18,.10),'hostel'),
'copy':(.933,1.280,.900,1,'XEROX',(.77,.79,.66),(.08,.31,.60),'copy'),
'canteen':(1.033,1.300,.920,1,'CANTEEN',(.96,.70,.35),(.55,.14,.095),'canteen')
}
soft=False
verts=[];faces=[];mindices=[];materials=[]
def append(v,f,m):
    i=len(verts);verts.extend(v);faces.extend(tuple(i+j for j in face) for face in f)
    if m not in materials:materials.append(m)
    mindices.extend([materials.index(m)]*len(f))
def trans(v,pos=(0,0,0),angle=0):
    x,y,z=v;c=math.cos(angle);s=math.sin(angle)
    return (pos[0]+c*x-s*y,pos[1]+s*x+c*y,pos[2]+z)
def box(x,y,z,w,d,h,m,bevel=0,angle=0):
    a,b,c=w/2,d/2,h/2
    v=[(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    if bevel and (not soft or bevel>=.026):
        bm=bmesh.new();bmv=[bm.verts.new(p) for p in v]
        for q in f:bm.faces.new([bmv[i] for i in q])
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bevel,w*.23,d*.23,h*.23),segments=1 if soft else 3,affect='EDGES')
        bm.verts.index_update();v=[tuple(i.co) for i in bm.verts];f=[tuple(j.index for j in face.verts) for face in bm.faces];bm.free()
    append([trans(p,(x,y,z),angle) for p in v],f,m)
def cylinder(x,y,z,r,h,m,axis='z',n=20,bevel=.015):
    n=min(n,12) if soft else n;vs=[]
    # Chamfered circular edges, preserving exact extrema.
    bz=min(bevel,h*.22,r*.22);rings=[(-h/2,r-bz),(-h/2+bz,r),(h/2-bz,r),(h/2,r-bz)] if bz else [(-h/2,r),(h/2,r)]
    for zz,rr in rings:
        for j in range(n):
            a=j*2*math.pi/n;u,v=math.cos(a)*rr,math.sin(a)*rr
            p=(u,v,zz) if axis=='z' else (u,zz,v) if axis=='y' else (zz,u,v)
            vs.append((x+p[0],y+p[1],z+p[2]))
    fs=[tuple(reversed(range(n))),tuple((len(rings)-1)*n+j for j in range(n))]
    for k in range(len(rings)-1):
        for j in range(n):fs.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
    if axis=='y':fs=[tuple(reversed(f)) for f in fs]
    append(vs,fs,m)
def prism2d(points,x,y,z,depth,m,side=0):
    # Front-facing polygon in X/Z plane. side rotates around vertical world axis.
    n=len(points);v=[trans((a,b,c),(x,y,z),side) for b in [-depth/2,depth/2] for a,c in points]
    fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
    # Polygon in X/Z plane CCW yields -Y normal for first face.
    append(v,fs,m)
def letter(txt,x,y,z,w,h,m=white,angle=0):
    c=bpy.data.curves.new('Painted enamel letters','FONT');c.body=txt;c.font=font;c.align_x='CENTER';c.align_y='CENTER';c.size=1;c.resolution_u=2
    o=bpy.data.objects.new('Physical plaque letters',c);bpy.context.collection.objects.link(o)
    o.rotation_euler=(math.pi/2,0,angle);o.location=(x,y,z)
    bpy.context.view_layer.update();dims=o.dimensions
    scale=min(w/max(dims.x if angle==0 else dims.y,.01),h/max(dims.z,.01));o.scale=(scale,scale,scale)
    bpy.context.view_layer.update();ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=bpy.data.meshes.new_from_object(ev)
    append([tuple(o.matrix_world@v.co) for v in me.vertices],[tuple(p.vertices) for p in me.polygons],m)
    bpy.data.meshes.remove(me);bpy.data.objects.remove(o,do_unlink=True);bpy.data.curves.remove(c)
def archpts(w,h):
    r=w/2;bottom=-h/2;spring=h/2-r
    return [(-r,bottom),(r,bottom)]+[(r*math.cos(math.pi*i/8),spring+r*math.sin(math.pi*i/8)) for i in range(9)]
def arched_window(x,y,z,w,h,angle=0):
    for color,ww,hh,off,depth in [(ivory,w+.09,h+.09,.016,.07),(dark,w,h,.057,.035),(glass,w-.055,h-.045,.083,.022)]:
        xx,yy,_=trans((0,-off,0),(x,y,z),angle);prism2d(archpts(ww,hh),xx,yy,z,depth,color,angle)
    def local(u,off,dz,ww,dd,hh,m):
        xx,yy,zz=trans((u,-off,dz),(x,y,z),angle);box(xx,yy,zz,ww,dd,hh,m,0,angle)
    local(-w*.19,.098,-.025,w*.07,.012,h*.60,liteglass)
    local(0,.10,0,.024,.022,h-.08,ivory)
    local(0,.103,-.04,w-.035,.021,.023,ivory)
    local(0,.105,-h/2-.065,w+.17,.16,.07,ivory)
    local(0,.11,h/2+.064,w+.15,.17,.044,ivory)
def rect_window(x,y,z,w,h,angle=0,color=ivory):
    def local(u,off,dz,ww,dd,hh,m,b=0):
        xx,yy,zz=trans((u,-off,dz),(x,y,z),angle);box(xx,yy,zz,ww,dd,hh,m,b,angle)
    local(0,.028,0,w+.09,.10,h+.09,color,.022)
    local(0,.081,0,w,.033,h,dark,.014)
    local(0,.104,0,w-.055,.020,h-.052,glass,.01)
    local(-w*.30,.118,0,.04,.013,h-.11,liteglass)
    local(0,.122,0,.021,.021,h-.05,color)
    local(0,.124,0,w-.035,.024,.023,color)
    local(0,.105,-h/2-.065,w+.13,.19,.075,color,.015)
def wall_panel(x,y,z,w,depth,h,m,angle=0):box(x,y,z,w,depth,h,m,.022,angle)
def roof_hip(w,front,back,z,raise_,m,flat=False):
    xc=w*.50;yf=-front;yb=back;ym=(yf+yb)/2
    box(0,ym,z-.048,w+.04,front+back+.04,.13,ivory,.026)
    if flat:
        box(0,ym,z+.08,w,front+back,.15,m,.035)
        for y in [yf+.045,yb-.045]:box(0,y,z+.205,w,.10,.18,m,.025)
        for x in [-xc+.055,xc-.055]:box(x,ym,z+.205,.11,front+back-.20,.18,m,.025)
        for y in [yf+.045,yb-.045]:box(0,y,z+.31,w+.012,.13,.055,ivory,.015)
        for x in [-xc+.055,xc-.055]:box(x,ym,z+.31,.14,front+back-.18,.055,ivory,.015)
        return z+.34
    # Broad hip form, chunky cornice, individual standing seams.
    ridge=w*.29
    v=[(-xc,yf,z),(xc,yf,z),(xc,yb,z),(-xc,yb,z),(-ridge,ym,z+raise_),(ridge,ym,z+raise_)]
    append(v,[(0,1,5,4),(3,4,5,2),(0,4,3),(1,2,5),(0,3,2,1)],m)
    # Pale copper roof seams made from thin bands that follow the slope.
    for j in range(1,7):
        x=-ridge+2*ridge*j/7
        for y in [yf,yb]:
            verts2=[(x-.013,y,z+.008),(x+.013,y,z+.008),(x+.012,ym,z+raise_+.012),(x-.012,ym,z+raise_+.012)]
            append(verts2,[(0,1,2,3) if y<ym else (3,2,1,0)],m)
    box(0,ym,z+raise_+.016,2*ridge+.12,.085,.06,m,.025)
    return z+raise_+.045
def plaque(label,front,z,w,color):
    box(0,-front-.11,z,w,.095,.26,ivory,.025);box(0,-front-.164,z,w-.07,.029,.19,color,.016)
    letter(label,0,-front-.183,z,w-.14,.13,white)
def shrub(x,y,z=.13):
    box(x,y,z,.25,.25,.24,timber,.027)
    for dx,dy,dz in [(-.07,-.04,.15),(.08,-.01,.16),(0,.045,.26)]:
        # Rounded conical topiary clusters.
        cylinder(x+dx,y+dy,z+dz,.096,.18,leaf if dz>.2 else green,n=10,bevel=.033)
def steps(front,w=.84):
    for j in range(3):
        box(0,-front-.07-j*.09,.085-j*.025,w+j*.07,.26+j*.04,.12-j*.025,tile,.018)
def entrance(front,h=.82,portico=True,color=dark,shop=False):
    # Doors read as an opening rather than a tiny brown rectangle.
    box(0,-front-.026,.14+h/2,.68,.08,h+.13,ivory,.035)
    box(0,-front-.073,.10+h/2,.57,.034,h+.04,dark,.015)
    for x in [-.14,.14]:
        box(x,-front-.098,.10+h/2,.251,.035,h-.04,glass,.012)
        box(x-.073,-front-.119,.13+h/2,.032,.016,h-.14,liteglass)
        box(x,-front-.126,.21,.245,.028,.14,timber,.011)
    for x in [-.045,.045]:box(x,-front-.138,.49,.019,.035,.12,brass,.007)
    box(0,-front-.12,.10+h/2,.025,.03,h,ivory)
    if portico and not shop:
        for xx in [-.43,.43]:
            box(xx,-front-.26,.12,.17,.18,.12,ivory,.025)
            cylinder(xx,-front-.26,.49,.064,.65,ivory,n=12,bevel=.01)
            box(xx,-front-.26,.82,.16,.17,.075,ivory,.016)
        box(0,-front-.225,.93,1.03,.43,.105,ivory,.033)
        box(0,-front-.225,1.005,1.08,.43,.09,color,.025)
    steps(front)
def awning(front,w,z,m):
    # Real striped curved fabric valance, not an angular giant sign.
    n=9;d=.32
    for j in range(n):
        bx=-w/2+(j+.5)*w/n;col=m if j%2==0 else cream
        v=[(bx-w/n/2,-front+.02,z+.19),(bx+w/n/2,-front+.02,z+.19),(bx+w/n/2,-front-d,z),(bx-w/n/2,-front-d,z),(bx-w/n/2,-front-d,z-.105),(bx+w/n/2,-front-d,z-.105)]
        append(v,[(0,1,2,3),(3,2,5,4)],col)
    for xx in [-w*.47,w*.47]:cylinder(xx,-front-d,.49,.024,.87,timber,n=8,bevel=.004)
def icon_book(x,y,z,scale=1):
    w=.66*scale;d=.38*scale
    # Open pages on a thick green cover; leaf folds and gilded page marks.
    for side in [-1,1]:
        inner=x;outer=x+side*w/2;zn=z+.12*scale
        v=[(inner,y-d/2,z),(outer,y-d/2,zn),(outer,y+d/2,zn),(inner,y+d/2,z),
           (inner,y-d/2,z+.075*scale),(outer,y-d/2,zn+.075*scale),(outer,y+d/2,zn+.075*scale),(inner,y+d/2,z+.075*scale)]
        append(v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],dark)
        v2=[(a,b,c+.084*scale) for a,b,c in v[:4]]
        append(v2,[(0,1,2,3) if side>0 else (3,2,1,0)],cream)
        for j in range(3):
            t=.20+.24*j;xx=x+side*(w/2)*t;zz=z+.086*scale+.12*scale*t
            box(xx,y,zz,.014*scale,d*.62,.011,timber)
def printer_icon(x,y,z,m):
    box(x,y,z+.115,.46,.36,.23,ivory,.055)
    box(x,y,z+.25,.42,.32,.075,m,.027)
    box(x,y-.186,z+.14,.31,.041,.12,dark,.012)
    box(x,y-.225,z+.11,.27,.14,.026,cream,.009)
    box(x,y+.04,z+.31,.26,.25,.035,cream,.009)
    box(x+.145,y-.09,z+.292,.055,.06,.02,brass,.006)
def cup_icon(x,y,z,m):
    cylinder(x,y,z+.13,.15,.24,m,n=20,bevel=.025)
    cylinder(x,y,z+.254,.125,.018,brown,n=20,bevel=.005)
    # chunky handle rendered as a ring lying on front wall plane
    r=.077;rr=.039;n=12;v=[]
    for yy in [y-.036,y+.036]:
        for rad in [r,rr]:
            for j in range(n):
                a=j*2*math.pi/n;v.append((x+.165+rad*math.cos(a),yy,z+.14+rad*math.sin(a)))
    f=[]
    for j in range(n):
        k=(j+1)%n;f.extend([(j,k,n+k,n+j),(2*n+j,3*n+j,3*n+k,2*n+k),(j,2*n+j,2*n+k,k),(n+j,n+k,3*n+k,3*n+j)])
    append(v,f,m)
    cylinder(x,y,z+.025,.24,.05,cream,n=20,bevel=.01)
def coin(x,y,z):
    cylinder(x,y,z,.24,.10,brass,'y',32,.018)
    cylinder(x,y-.056,z,.19,.035,gold,'y',28,.008)
    letter('₹',x,y-.078,z,.22,.25,timber)
def clock(x,y,z,m):
    cylinder(x,y,z,.20,.075,m,'y',24,.012);cylinder(x,y-.045,z,.163,.023,cream,'y',24,.005)
    for i in [0,1,2,3]:
        a=i*math.pi/2;box(x+.14*math.sin(a),y-.063,z+.14*math.cos(a),.018,.013,.024,dark)
    box(x,y-.065,z+.046,.018,.016,.105,dark);box(x+.043,y-.065,z,.09,.016,.018,dark);cylinder(x,y-.076,z,.023,.021,brass,'y',10,.003)
def build(name,spec):
    global verts,faces,mindices,materials
    verts=[];faces=[];mindices=[];materials=[]
    hx,F,B,floors,label,wallrgb,roofrgb,style=spec
    wall=mat(name+' plaster / brick',wallrgb);roof=mat(name+' roof accent',roofrgb)
    brick=mat(name+' subtle facade masonry',tuple(max(.01,v*.86) for v in wallrgb))
    w=2*hx-.42;front=F-.45;back=B-.18;d=front+back;ym=(back-front)/2
    # Collider extents live on a bordered low foundation, original doorway approach remains valid.
    box(0,(B-F)/2,.045,2*hx,B+F,.09,stone,.035)
    box(0,(B-F)/2,.095,2*hx-.075,B+F-.075,.055,tile,.021)
    for xx in [-hx+.19,hx-.19]:
        box(xx,-F+.15,.135,.30,.20,.035,stone,.012)
    floorh=.79;h=floorh*floors
    box(0,ym,h/2+.13,w,d,h,wall,.057)
    box(0,ym,.18,w+.045,d+.045,.16,ivory,.027)
    # Chunky facade quoins and inset masonry. Brick courses are selective accents.
    for side in [-1,1]:
        for yy in [-front+.03,back-.03]:
            for row in range(floors*3):
                z=.35+row*.255
                box(side*(w/2-.06),yy,z,.16,.15,.14,ivory,.014)
    for fl in range(floors):
        z=.56+fl*floorh
        if fl>0:
            box(0,ym,.13+fl*floorh,w+.085,d+.075,.105,ivory,.023)
        # Front facade layout: a legible central entrance at grade, windows above.
        shop=style in ['copy','canteen']
        win=arched_window if style in ['academic','library','department','accounts'] else rect_window
        if shop:
            for s in [-1,1]:
                rect_window(s*(w*.32),-front,z,.34,.42,color=roof)
                box(s*w*.31,-front-.14,.25,.34,.16,.13,roof,.017)
        else:
            for xx in ([-w*.32,w*.32] if fl==0 else [-w*.32,0,w*.32]):
                win(xx,-front,z,.32 if w<1.9 else .39,.45 if fl==0 else .48)
        for side in [-1,1]:
            angle=side*math.pi/2
            for yy in [-front*.48,back*.42]:
                win(side*w/2,yy,z,.34,.47,angle=angle)
        for xx in [-w*.29,w*.29]:
            win(xx,back,z,.34,.44,angle=math.pi)
        # Discrete brick courses in the blank corner bays make the surface feel crafted.
        for i in range(3 if not soft else 2):
            for sign in [-1,1]:
                box(sign*(w/2-.20),-front-.013,.32+fl*floorh+i*.095,.21,.024,.028,brick,.004)
        if style=='hostel' and fl>0:
            for side in [-1,1]:
                # Apartment balconies, rail tops, potted plant detail.
                xx=side*w*.28
                box(xx,-front-.16,.20+fl*floorh,.66,.34,.085,ivory,.022)
                box(xx,-front-.30,.45+fl*floorh,.65,.055,.05,roof,.012)
                for j in range(5):
                    box(xx-.28+j*.14,-front-.30,.34+fl*floorh,.027,.035,.24,roof,.004)
                if not soft:
                    box(xx+.18,-front-.24,.32+fl*floorh,.16,.12,.15,timber,.018)
                    cylinder(xx+.18,-front-.24,.44+fl*floorh,.075,.18,leaf,n=10,bevel=.025)
    shop=style in ['copy','canteen']
    entrance(front,.75,portico=not shop,color=roof,shop=shop)
    if shop:
        awning(front,w-.09,.94,roof)
        # Fascia signs stay on the real storefront, never elevated billboards.
        plaque(label,front,1.19,min(w-.16,1.16),roof)
    else:
        plaque(label,front,1.13,min(w-.14,1.28),roof)
    # Planters on either side of the doorway, kept inside original footprint.
    if w>1.75:
        for s in [-1,1]:shrub(s*(w/2-.15),-front-.20,.17)
    eave=h+.21;fw=w+.20;rf=front+.09;rb=back+.10
    if style in ['copy','canteen','accounts','library','hostel']:
        top=roof_hip(fw,rf,rb,eave,.0,roof,flat=True)
        if style=='copy':
            printer_icon(0,-front*.43,top-.08,roof)
        elif style=='canteen':
            cup_icon(0,-front*.44,top-.10,roof)
        elif style=='accounts':
            box(0,-front*.40,top-.015,.65,.28,.26,roof,.037)
            coin(0,-front*.40-.17,top+.12)
            cylinder(-.31,.19,top-.035,.13,.16,brass,n=20)
            cylinder(-.31,.19,top+.06,.128,.03,gold,n=20)
        elif style=='library':
            # Sculptural book group above a roof terrace, no title board.
            box(0,-front*.36,top-.08,.86,.49,.17,ivory,.025)
            icon_book(0,-front*.36,top+.015,1.18)
            for i,c in enumerate([roof,brass,timber]):
                box(-.55+i*.12,.18,top+.13,.10,.31,.32-i*.035,c,.013)
        else:
            box(0,.27,top-.03,.61,.55,.32,wall,.035)
            box(0,.27,top+.15,.73,.65,.13,roof,.026)
            cylinder(-w*.31,.28,top-.005,.15,.27,metal,n=16,bevel=.02)
    else:
        top=roof_hip(fw,rf,rb,eave,.43 if floors>1 else .34,roof)
        if style in ['academic','admin','department']:
            # Distinct clock tower or cupola integrated into the roof mass.
            xx=0 if style!='department' else w*.25;yy=ym+.11
            box(xx,yy,eave+.22,.51,.46,.55,ivory,.035)
            box(xx,yy,eave+.51,.63,.58,.13,roof,.028)
            cylinder(xx,yy,eave+.61,.17,.13,roof,n=16,bevel=.02)
            clock(xx,yy-.26,eave+.23,roof)
        else:
            box(0,-front*.38,eave+.20,.47,.27,.38,ivory,.026)
            # Embossed clipboard icon on the entry gable, fits the campus scale.
            box(0,-front*.38-.15,eave+.20,.30,.045,.29,roof,.015)
            box(0,-front*.38-.179,eave+.19,.21,.025,.19,cream,.009)
            for i in range(3):box(0,-front*.38-.196,eave+.135+.052*i,.13,.012,.013,roof)
    export(name)
def export(name):
    # One batched mesh with material groups, good culling/render cost in both engines.
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    # Restrict decorative protrusions to the original asset footprint.
    # Keep the approach coordinates and previously verified path graph intact.
    hx,F,B=specs[name][:3] if name in specs else (.94,.225,.225)
    clipped=[(max(-hx,min(hx,x)),max(-F,min(B,y)),z) for x,y,z in verts]
    me=bpy.data.meshes.new(name+' detailed masonry');me.from_pydata(clipped,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    for m in materials:me.materials.append(m)
    for p,i in zip(me.polygons,mindices):p.material_index=i
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    dest=os.path.join(out,'soft' if soft else '',name+'.glb')
    bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB',use_selection=True,export_apply=True)
    print('Campus architecture',name,'soft' if soft else 'GPU',len(verts),len(faces),flush=True)
def gate():
    global verts,faces,mindices,materials
    verts=[];faces=[];mindices=[];materials=[]
    brick=mat('Gateway terracotta',(.57,.20,.11));roof=mat('Green gate enamel',(.04,.25,.17))
    for side in [-1,1]:
        x=side*.72;box(x,0,.09,.44,.45,.18,stone,.035);box(x,0,.72,.32,.32,1.24,brick,.035)
        for i in range(5):box(x,0,.26+i*.21,.34,.34,.055,ivory,.012)
        box(x,0,1.35,.44,.45,.13,ivory,.026);box(x,0,1.48,.34,.34,.11,roof,.025)
        cylinder(x,0,1.575,.10,.09,brass,n=12,bevel=.017)
    box(0,0,1.39,1.48,.20,.31,ivory,.039)
    box(0,-.117,1.39,1.34,.037,.20,roof,.016)
    letter('COLLEGE CAMPUS',0,-.142,1.39,1.22,.135,cream)
    export('gate')
for soft in [False,True]:
    for n,s in specs.items():build(n,s)
    gate()
print('PREMIUM CAMPUS ARCHITECTURE COMPLETE')
