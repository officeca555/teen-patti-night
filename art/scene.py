import bpy, sys, math, random, json
from mathutils import Vector
S='/tmp/art/'; what,scale,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(4)
def mat(n,col,rough=.5,metal=0,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m,m.node_tree,b
def N(t,kind,**k):
    n=t.nodes.new(kind)
    for a,v in k.items(): setattr(n,a,v)
    return n
def bump(t,b,src,strength,dist=.01):
    u=N(t,'ShaderNodeBump'); u.inputs['Strength'].default_value=strength; u.inputs['Distance'].default_value=dist; t.links.new(src,u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
def obj(name,v,f,m,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(m); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def sweep(name,rx,ry,prof,m,n=360):
    v=[];f=[];k=len(prof)
    for i in range(n):
        t=2*math.pi*i/n; x,y=rx*math.cos(t),ry*math.sin(t); nx,ny=ry*math.cos(t),rx*math.sin(t); l=math.hypot(nx,ny); nx/=l;ny/=l
        v+=[(x+nx*u,y+ny*u,z) for u,z in prof]
    for i in range(n):
        for j in range(k): f.append((i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k))
    return obj(name,v,f,m)
def oval(w,h,cx,cz,p=2,n=32): return [(cx+math.copysign(abs(math.cos(a))**(2/p),math.cos(a))*w,cz+math.copysign(abs(math.sin(a))**(2/p),math.sin(a))*h) for a in [2*math.pi*i/n for i in range(n)]]
# ---- materials
brass,_,_=mat('brass',(.86,.58,.24),.2,1)
def leather(col):
    m,t,b=mat('leather',col,.42,Coat_Weight=.25,Coat_Roughness=.3); c=N(t,'ShaderNodeTexCoord'); v=N(t,'ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=62; t.links.new(c.outputs['Object'],v.inputs[0])
    n=N(t,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; t.links.new(c.outputs['Object'],n.inputs[0]); a=N(t,'ShaderNodeMath',operation='ADD'); t.links.new(v.outputs[0],a.inputs[0]); t.links.new(n.outputs[0],a.inputs[1]); bump(t,b,a.outputs[0],.35,.012); return m
def wood(name,a,b_,rough,sc_=1.6):
    m,t,b=mat(name,a,rough,Coat_Weight=.6,Coat_Roughness=.12); c=N(t,'ShaderNodeTexCoord'); mp=N(t,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sc_,sc_*7,sc_*7); t.links.new(c.outputs['Object'],mp.inputs[0])
    n=N(t,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.6; n.inputs['Detail'].default_value=9; n.inputs['Distortion'].default_value=1.2; t.links.new(mp.outputs[0],n.inputs[0])
    r=N(t,'ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b_,1); t.links.new(n.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs['Base Color']); bump(t,b,n.outputs[0],.06); return m
def felt(col,img=None,size=(1,1)):
    m,t,b=mat('felt',col,.95,Sheen_Weight=.55,Sheen_Roughness=.45); b.inputs['Sheen Tint'].default_value=(.35,.8,.72,1); b.inputs['Specular IOR Level'].default_value=.12
    c=N(t,'ShaderNodeTexCoord'); n=N(t,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=170; n.inputs['Detail'].default_value=4; t.links.new(c.outputs['Object'],n.inputs[0]); bump(t,b,n.outputs[0],.55,.008)
    n2=N(t,'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=2.2; t.links.new(c.outputs['Object'],n2.inputs[0]); r=N(t,'ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*[x*.72 for x in col],1); r.color_ramp.elements[1].color=(*[x*1.25 for x in col],1); t.links.new(n2.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs['Base Color'])
    if img:   # gold foil pressed into the cloth
        g=N(t,'ShaderNodeBsdfPrincipled'); g.inputs['Base Color'].default_value=(.80,.55,.24,1); g.inputs['Metallic'].default_value=.75; g.inputs['Roughness'].default_value=.45
        mp=N(t,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size[0]/2,1/size[1]/2,1); mp.inputs['Location'].default_value=(.5,.5,0); t.links.new(c.outputs['Object'],mp.inputs[0])
        i=N(t,'ShaderNodeTexImage',image=bpy.data.images.load(img),extension='CLIP'); i.image.colorspace_settings.name='Non-Color'; t.links.new(mp.outputs[0],i.inputs[0]); x=N(t,'ShaderNodeMixShader'); k=N(t,'ShaderNodeMath',operation='MULTIPLY'); k.inputs[1].default_value=.8
        t.links.new(i.outputs[0],k.inputs[0]); t.links.new(k.outputs[0],x.inputs[0]); t.links.new(b.outputs[0],x.inputs[1]); t.links.new(g.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],t.nodes['Material Output'].inputs[0])
    return m
FELT=(.008,.105,.098)
# ---- chips
ivory,_,_=mat('ivory',(.80,.74,.62),.38,Coat_Weight=.3)
CH=[mat('c%d'%i,c,.36,Coat_Weight=.35)[0] for i,c in enumerate([(.30,.012,.03),(.008,.13,.115),(.013,.012,.016),(.62,.36,.08)])]
def chip(x,y,z,m,r=.17,h=.05,rot=None):
    n=96; rot=random.random()*6 if rot is None else rot; P=[(0,h),(r*.46,h),(r*.47,h*1.03),(r*.52,h*1.03),(r*.53,h),(r*.72,h),(r*.93,h),(r,h*.86),(r,h*.14),(r*.93,0)]
    v=[];f=[];mi=[]
    for i in range(n):
        a=2*math.pi*i/n+rot; v+=[(x+math.cos(a)*u,y+math.sin(a)*u,z+w) for u,w in P]
    k=len(P)
    for i in range(n):
        spot=(i%16)<6
        for j in range(k-1): f.append((i*k+j,i*k+j+1,((i+1)%n)*k+j+1,((i+1)%n)*k+j)); mi.append(2 if j in(1,2,3) else (1 if spot and j>=5 else 1 if j==4 else 0))
    o=obj('chip',v,f,m); o.data.materials.append(ivory); o.data.materials.append(brass); o.data.polygons.foreach_set('material_index',mi); o.data.update(); return o
def stack(x,y,n,m,z=0):
    for i in range(n): chip(x+random.uniform(-.008,.008),y+random.uniform(-.008,.008),z+i*.0515,m)
def card(x,y,z,rotz,tex=None,cell=(0,0),w=.62,tilt=(0,0)):
    h=w*1.4;r=.035;pts=[]
    for cx,cy,a0 in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]: pts+=[(cx+r*math.cos(math.radians(a0+q*15)),cy+r*math.sin(math.radians(a0+q*15))) for q in range(7)]
    k=len(pts); v=[(a,b,.006) for a,b in pts]+[(a,b,0) for a,b in pts]; f=[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)]
    m,t,b=mat('card',(.86,.82,.72),.34,Coat_Weight=.2); o=obj('card',v,f,m,False); uv=o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices:
            q=v[o.data.loops[li].vertex_index]; u0,v0=q[0]/w+.5,q[1]/h+.5; uv.data[li].uv=((cell[0]+u0)/13,1-(cell[1]+1-v0)/4) if tex=='deck' else (u0,v0)
    i=N(t,'ShaderNodeTexImage',image=bpy.data.images.load(S+'deck/%s.png'%tex,check_existing=True)); t.links.new(i.outputs[0],b.inputs['Base Color'])
    o.location=(x,y,z); o.rotation_euler=(math.radians(tilt[0]),math.radians(tilt[1]),math.radians(rotz)); return o
# ---- light and camera
def area(loc,size,power,col,target=(0,0,0),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); return o
def camera(loc,target,lens):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); sc.camera=o; return o
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.017,.015,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
def render(path,W,H,alpha=False):
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=6
    sc.render.resolution_x=int(W*scale); sc.render.resolution_y=int(H*scale); sc.render.film_transparent=alpha; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA' if alpha else 'RGB'; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def table(rx,ry,img):
    n=256; obj('felt',[(rx*math.cos(2*math.pi*i/n),ry*math.sin(2*math.pi*i/n),0) for i in range(n)],[tuple(range(n))],felt(FELT,img,(rx,ry)),False)
    sweep('b1',rx,ry,oval(.028,.03,0,.02),brass); sweep('rail',rx,ry,oval(.2,.13,.225,.05,2.6),leather((.055,.012,.014)))
    sweep('b2',rx,ry,oval(.018,.022,.44,.08),brass); sweep('wood',rx,ry,oval(.13,.1,.585,0,4),wood('walnut',(.035,.012,.006),(.13,.05,.022),.28)); sweep('skirt',rx,ry,oval(.1,.5,.5,-.55,6),wood('w2',(.02,.008,.004),(.06,.024,.012),.4))
    # gold saddle stitch on the leather
    th,_,_=mat('thread',(.72,.5,.24),.6); L=0;m=int((rx+ry)*math.pi/.075);acc=[];pts=[]
    for i in range(6001):
        t=2*math.pi*i/6000; p=(rx*math.cos(t),ry*math.sin(t),t); L+=math.hypot(p[0]-pts[-1][0],p[1]-pts[-1][1]) if pts else 0; pts.append(p); acc.append(L)
    v=[];f=[];q=0
    for k in range(m):
        while acc[q]<k*L/m:q+=1
        t=pts[q][2]; nx,ny=ry*math.cos(t),rx*math.sin(t);l=math.hypot(nx,ny);nx/=l;ny/=l
        for u in (.10,):
            c=(pts[q][0]+nx*u,pts[q][1]+ny*u); s0=len(v); tx,ty=-ny,nx; z=.05+.13*(1-abs((u-.225)/.2)**2.6)**(1/2.6)+.003
            for a,b,h in [(-.022,-.006,0),(.022,-.006,0),(.022,.006,0),(-.022,.006,0),(-.016,0,.007),(.016,0,.007)]: v.append((c[0]+tx*a+nx*b,c[1]+ty*a+ny*b,z+h))
            f+=[(s0,s0+1,s0+5,s0+4),(s0+2,s0+3,s0+4,s0+5),(s0+1,s0+2,s0+5),(s0+3,s0,s0+4)]
    obj('stitch',v,f,th)
def tablelight():
    area((0,.3,5.2),2.6,330,(1,.86,.68)); area((-6,5,4.5),1.2,170,(1,.74,.5),(0,1,0),6); area((6,5,4.5),1.2,170,(1,.74,.5),(0,1,0),6); area((0,-7,4),5,60,(.62,.78,1),(0,0,0),1)
CAMS={'wide':(3.2,1.75,(0,-5.6,10.2),(0,-.1,0),33.5,2400,1620),'tall':(2.3,2.2,(0,-4.6,10.4),(0,-.1,0),39,1500,1500)}
if what in CAMS or what[:4]=='pile':
    k=what if what in CAMS else 'wide'; rx,ry,loc,tg,lens,W,H=CAMS[k]; cam=camera(loc,tg,lens)
    if what in CAMS:
        table(rx,ry,S+'deck/print-%s.png'%k); obj('floor',[(-30,-30,-2.4),(30,-30,-2.4),(30,30,-2.4),(-30,30,-2.4)],[(0,1,2,3)],wood('floor',(.010,.005,.004),(.034,.017,.010),.62,.5),False); bpy.data.materials['floor'].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=0; tablelight()
        sc.render.resolution_x,sc.render.resolution_y=W,H; from bpy_extras.object_utils import world_to_camera_view as wv; bpy.context.view_layer.update()
        json.dump({'pts':[[x,y,*wv(sc,cam,Vector((x,y,0)))[:2]] for x,y in [(-3,-2),(3,-2),(3,2),(-3,2)]]},open(S+'bl/%s.json'%k,'w')); render(S+'bl/%s.png'%what,W,H)
    else:   # chips over a shadow catcher, same camera direction as the table
        o=obj('g',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('g',(.02,.1,.09),1)[0],False); o.is_shadow_catcher=True; tablelight(); lv=int(what[4:])
        if lv==9: chip(0,0,.0,CH[3],rot=.2); bpy.data.objects.remove(o); cam.data.type='ORTHO'; cam.data.ortho_scale=.38; render(S+'bl/chip.png',160,160,True)
        else:
            L=[[(0,0,2),(.37,.05,1)],[(-.2,0,4),(.18,.08,3),(.02,-.33,2)],[(-.38,.02,6),(0,.12,8),(.38,.0,5),(-.18,-.34,4),(.2,-.33,3)],[(-.56,.06,9),(-.19,.16,12),(.19,.15,10),(.56,.05,7),(-.38,-.27,6),(0,-.23,8),(.38,-.28,5),(.0,-.6,2)]][lv]
            for i,(x,y,n) in enumerate(L): stack(x,y,n,CH[(i+lv)%4])
            if lv: chip(.62+.12*lv,-.36,0,CH[lv]); chip(-.62-.1*lv,-.32,0,CH[(lv+1)%4])
            cam.data.type='ORTHO'; cam.data.ortho_scale=2.5; cam.data.shift_y=.03; render(S+'bl/pile%d.png'%lv,640,440,True)
if what=='hero':
    obj('t',[(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],felt(FELT),False)
    c=camera((0,-6.2,2.7),(0,.1,.66),35); c.data.dof.use_dof=True; c.data.dof.focus_distance=6.1; c.data.dof.aperture_fstop=1.1
    X=.40; w.node_tree.nodes['Background'].inputs[0].default_value=(.002,.006,.006,1)
    for i,(cell,rz) in enumerate([((12,0),17),((12,1),0),((12,3),-17)]):
        o=card(X+(i-1)*.36,.35-i*.03,.79-abs(i-1)*.06,0,'deck',cell,1.0); o.rotation_euler=(math.radians(78),0,0); o.rotation_euler.rotate_axis('Z',math.radians(rz))
    stack(X-.95,-.25,7,CH[0]); stack(X-.66,-.55,4,CH[1]); stack(X+.98,-.2,9,CH[3]); stack(X+.72,-.55,5,CH[2]); stack(X+1.32,-.5,3,CH[0]); chip(X-.2,-.85,0,CH[3]); chip(X+.28,-1.0,0,CH[1])
    for i in range(9): stack(random.uniform(-6,6),random.uniform(5,9),random.randint(2,8),CH[i%4])
    area((X,-1,5),1.6,210,(1,.85,.66),(X,.2,.3)); area((-4,4,3),1,160,(1,.66,.4),(X,0,.5),3); area((5,3,3),1,140,(1,.7,.45),(X,0,.5),3); area((X-1,-6,2.8),2,120,(.8,.88,1),(X,0,.6)); render(S+'bl/hero.png',2400,1350)
if what=='phone':
    obj('t',[(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],felt(FELT),False); m=leather((.055,.012,.014))
    pr=oval(1.5,.14,-1.62,.03,5,48); n=2; v=[(x,-1.05+y,z) for x in(-6,6) for y,z in pr]; k=len(pr); obj('r',v,[(j,(j+1)%k,k+(j+1)%k,k+j) for j in range(k)],m)
    pr=oval(.03,.035,-.1,.03); k=len(pr); obj('b',[(x,-1.05+y,z) for x in(-6,6) for y,z in pr],[(j,(j+1)%k,k+(j+1)%k,k+j) for j in range(k)],brass)
    c=camera((0,-.55,9),(0,.0,0),50); c.data.type='ORTHO'; c.data.ortho_scale=4.4; area((0,1.2,3),1.4,95,(1,.86,.68),(0,.5,0)); area((0,-4,3),4,40,(1,.8,.6),(0,-1.6,0),1); render(S+'bl/phone.png',900,1800)
if what=='medal':
    E=[(.42,.008,.028),(.003,.20,.12),(.012,.05,.42),(.16,.02,.33),(.012,.012,.016),(.55,.24,.02),(.0,.23,.31),(.45,.07,.16),(.72,.66,.54)]
    for i,col in enumerate(E):
        x=(i-4)*1.2; m,t,b=mat('e',col,.3,Coat_Weight=1,Coat_Roughness=.03); b.inputs['Metallic'].default_value=.0 if i==8 else .72; b.inputs['Roughness'].default_value=.34
        c=N(t,'ShaderNodeTexCoord'); g=N(t,'ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Object'],g.inputs[0]); a=N(t,'ShaderNodeMath',operation='ARCTAN2'); t.links.new(g.outputs[1],a.inputs[0]); t.links.new(g.outputs[0],a.inputs[1]); l=N(t,'ShaderNodeVectorMath',operation='LENGTH'); t.links.new(c.outputs['Object'],l.inputs[0])
        def op(o,p,q):
            z=N(t,'ShaderNodeMath',operation=o)
            for s,r in((p,0),(q,1)):
                if isinstance(s,(int,float)): z.inputs[r].default_value=s
                elif s is not None: t.links.new(s,z.inputs[r])
            return z.outputs[0]
        wob=op('MULTIPLY',op('SINE',op('MULTIPLY',a.outputs[0],24),None),.018); h=op('SINE',op('MULTIPLY',op('ADD',l.outputs['Value'],wob),150),None)
        if i<8: bump(t,b,h,.35,.006)
        n=96; o=obj('d',[(.44*math.cos(2*math.pi*q/n),.44*math.sin(2*math.pi*q/n),.03) for q in range(n)],[tuple(range(n))],m,False); o.location.x=x
        o=sweep('r',.46,.46,oval(.045,.05,0,.04),brass,128); o.location.x=x; o=sweep('r',.385,.385,oval(.006,.008,0,.034),brass,128); o.location.x=x
        for q in range(48): bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.012,location=(x+.425*math.cos(q*math.pi/24)*.965,.425*math.sin(q*math.pi/24)*.965,.036)); bpy.context.object.data.materials.append(brass)
    c=camera((0,0,9),(0,0,0),50); c.data.type='ORTHO'; c.data.ortho_scale=10.8; area((-2,4,5),3,1100,(1,.9,.76),(0,0,0),1.2).scale=(4,1,1); area((3,-4,5),2,260,(.75,.85,1),(0,0,0)).scale=(4,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=16; render(S+'bl/medal.png',3240,360,True)
