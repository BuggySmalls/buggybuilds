# Blender pieces for the Dec 30 banners. python3 b3d.py OUTDIR name...   sprites have alpha, scenes are whole 1440x264 banners
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from scene import *; import pinkit, bpy, math, random, numpy as np
from scipy.interpolate import PchipInterpolator as PI
_h=[a for a,_ in pinkit.P[::-1]]; _f=PI(_h,[b for _,b in pinkit.P[::-1]]); pinkit.P=[(float(t),float(_f(t))) for t in np.concatenate([15-.5*np.linspace(0,1,14)**2,np.linspace(14.4,0,60)])]
OUT=sys.argv[1]; O=bpy.ops
def M(col,**k): return mat('m',solid(col,**k))
def rough(col,sc=8,st=.3,col2=None,rg=.8,det=6):   # noisy bump material
    def f(nt,b):
        n=nt.nodes.new('ShaderNodeTexNoise'); tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector']); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rg; b.inputs['Base Color'].default_value=(*col,1)
        if col2: r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*col,1); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].color=(*col2,1); r.color_ramp.elements[1].position=.65; nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
    return mat('r',f)
def put(o,m,smooth=True): o.data.materials.append(m); [setattr(p,'use_smooth',smooth) for p in o.data.polygons]; return o
def sph(loc,sc,m,rot=(0,0,0)): O.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; return put(o,m)
def cyl(loc,r,d,m,rot=(0,0,0),v=48): O.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=loc,rotation=rot); return put(bpy.context.object,m)
def tor(loc,R,r,m,rot=(0,0,0)): O.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=20,location=loc,rotation=rot); return put(bpy.context.object,m)
def box(loc,sc,m,rot=(0,0,0),bev=.03): O.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; O.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; return put(o,m)
def gridmesh(X,Y,Z,m):
    n,k=X.shape; v=np.stack([X,Y,Z],-1).reshape(-1,3); i=np.arange(n*k).reshape(n,k); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); me=bpy.data.meshes.new('g'); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('g',me); bpy.context.collection.objects.link(o); return put(o,m)
def start(sz=700,smp=64,scene=False,wc=(.08,.08,.10),ws=1): sc=setup(sz,smp); world(wc,ws); 
def banner(smp=72): sc=setup(700,smp); sc.render.resolution_x=1440; sc.render.resolution_y=264; sc.render.film_transparent=False; return sc
def nz(X,Y,s,seed): 
    from mathutils import noise as N; return np.array([N.noise((x*s+seed,y*s,seed*.7)) for x,y in zip(X.ravel(),Y.ravel())]).reshape(X.shape)
def rings():
    start(); g=M((1.0,.62,.18),rough=.14,metal=1); 
    def band(loc,rot): 
        prof=[(1.0,-.16),(1.03,-.12),(1.05,0),(1.03,.12),(1.0,.16),(.93,.15),(.92,0),(.93,-.15)]; a=np.linspace(0,2*math.pi,129); P=np.array(prof+[prof[0]]); X=P[:,0][:,None]*np.cos(a)[None]; Y=P[:,0][:,None]*np.sin(a)[None]; Z=np.repeat(P[:,1][:,None],129,1); o=gridmesh(X,Y,Z,g); o.location=loc; o.rotation_euler=[math.radians(q) for q in rot]; s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2
    band((-.72,0,.16),(0,0,0)); band((.66,.12,.40),(16,-22,0)); shadow(3); lights((0,0,0),500,300,60,(1,.5,.6)); area((0,3,3),(0,0,0),(1,.8,.9),200,2); camera((0,-5.2,4.6),(0,0,.15),62); render(OUT+'/rings.png')
def cherry():
    start(); r=mat('c',solid((.62,.004,.012),rough=.12,coat=1,sss=.15)); gm=M((.13,.30,.05),rough=.5); lf=M((.07,.33,.05),rough=.35,coat=.3)
    for x,y,t in((-.52,0,-.25),(.55,-.15,.3)):
        o=sph((x,y,-.55),(.56,.56,.53),r); me=o.data
        for v in me.vertices: d=math.hypot(v.co.x,v.co.y); v.co.z-=.32*math.exp(-(d/.28)**2) if v.co.z>0 else 0
        cu=bpy.data.curves.new('s','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.035; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(1); p=sp.bezier_points; p[0].co=(x,y,-.25); p[0].handle_right=(x*.95,y,.5); p[0].handle_left=(x,y,-.6); p[1].co=(.12,0,1.15); p[1].handle_left=(x*.35,0,.95); p[1].handle_right=(.3,0,1.3); ob=bpy.data.objects.new('s',cu); bpy.context.collection.objects.link(ob); cu.materials.append(gm)
    u,v=np.meshgrid(np.linspace(0,1,40),np.linspace(-1,1,21)); wd=.34*np.sin(np.pi*u**.8); gridmesh(.12+u*1.15,v*wd-.05,1.15-.10*u-.35*u*u+.10*np.abs(v)*wd*3-.02*np.cos(u*40)*np.abs(v),lf); lights((0,0,0),420,200,60); camera((0,-6,.5),(0.1,0,.18),92); render(OUT+'/cherry.png')
def duck():
    start(); y=mat('y',solid((1.0,.55,.02),rough=.22,coat=.7,sss=.12)); org=mat('o',solid((.95,.16,.01),rough=.3,coat=.4)); k=M((.004,.004,.005),rough=.08,coat=1)
    parts=[sph((0,0,0),(1.15,.82,.70),y),sph((-.42,0,.48),(.52,.50,.55),y),sph((-.55,0,1.02),(.56,.53,.53),y),sph((.98,0,.34),(.42,.34,.20),y,(0,math.radians(-42),0)),sph((.22,-.66,.12),(.62,.24,.36),y,(0,math.radians(-14),math.radians(6))),sph((.22,.66,.12),(.62,.24,.36),y,(0,math.radians(-14),math.radians(-6)))]
    O.object.select_all(action='DESELECT'); [p.select_set(True) for p in parts]; bpy.context.view_layer.objects.active=parts[0]; O.object.join(); o=bpy.context.object; O.object.transform_apply(location=True,rotation=True,scale=True); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.035; r.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.iterations=14; s.factor=.6; [setattr(p,'use_smooth',True) for p in o.data.polygons]
    sph((-1.13,0,.98),(.26,.25,.075),org,(0,math.radians(9),0)); sph((-1.08,0,.88),(.20,.20,.055),org,(0,math.radians(-9),0)); [sph((-.80,sy*.37,1.20),(.075,.055,.09),k) for sy in(-1,1)]
    area((-3.2,-2.6,3.4),(0,0,.4),(1,.86,.62),620,.5); area((2.6,2.2,1.8),(0,0,.3),(.4,.6,1),160,1); area((0,-5,1),(0,0,.3),(1,.9,.8),24,3); shadow(4,(0,0,-.62)); camera((-1.6,-6.2,1.5),(.05,0,.30),74); render(OUT+'/duck.png')
def fan():
    start(760,64); bk=M((.02,.12,.13),rough=.25,coat=.8); br=M((.95,.60,.22),rough=.18,metal=1); ch=M((.85,.87,.9),rough=.12,metal=1); R=1.5; rx=(math.pi/2,0,0)
    for y,rs in((-.42,(.34,.62,.90,1.16,1.40)),(.34,(.5,1.0,1.4))): [tor((0,y+.16*(q/1.5)**2*(1 if y<0 else -1),0),q,.020,ch,rx) for q in rs]
    tor((0,-.04,0),R+.02,.055,ch,rx)
    for i in range(30):
        a=i*2*math.pi/30; pts=[(.30,-.42),(.9,-.38),(1.3,-.24),(1.52,-.04)]
        cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.014; sp=cu.splines.new('POLY'); sp.points.add(3); [setattr(sp.points[j],'co',(r*math.cos(a),y,r*math.sin(a),1)) for j,(r,y) in enumerate(pts)]; o=bpy.data.objects.new('w',cu); bpy.context.collection.objects.link(o); cu.materials.append(ch)
    cyl((0,-.44,0),.32,.08,br,rx); sph((0,-.46,0),(.24,.06,.24),br); cyl((0,.35,0),.42,.7,bk,rx)
    for i in range(4):
        u,v=np.meshgrid(np.linspace(0,1,30),np.linspace(-1,1,18)); r=.22+1.05*u; wd=.52*np.sin(np.pi*np.clip(u*.86+.12,0,1))**.7; ang=v*wd/np.maximum(r,.45)*.95+i*math.pi/2+.3; gridmesh(r*np.cos(ang),v*.24*(1-.3*u),r*np.sin(ang),br).modifiers.new('t','SOLIDIFY').thickness=.02
    cyl((0,.3,-1.75),.09,1.0,bk); cyl((0,.2,-2.28),.75,.16,bk); lights((0,0,0),600,320,70); camera((-1.6,-7.4,.5),(0,0,-.34),66); render(OUT+'/fan.png')
def sandwich():
    start(620,48); cr=rough((.30,.11,.03),9,.35,(.46,.20,.06)); 
    def crumb(nt,b):
        tc=nt.nodes.new('ShaderNodeTexCoord'); v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=9; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=16; [nt.links.new(tc.outputs['Object'],q.inputs['Vector']) for q in(v,n)]; mx=nt.nodes.new('ShaderNodeMath'); mx.operation='MULTIPLY'; nt.links.new(v.outputs[0],mx.inputs[0]); nt.links.new(n.outputs[0],mx.inputs[1]); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.75; bp.inputs['Distance'].default_value=.12; nt.links.new(mx.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Base Color'].default_value=(.86,.70,.46,1); b.inputs['Roughness'].default_value=.9; b.inputs['Subsurface Weight'].default_value=.2; b.inputs['Subsurface Scale'].default_value=.06
    cb=mat('cb',crumb); W_=1.75
    for z in(.62,-.62): box((0,.06,z),(2*W_,1.6,.56),cr,bev=.15); box((0,-.02,z),(2*W_-.20,1.6,.40),cb,bev=.10)
    def sheet(z,amp,fr,m,over,th=.03,seed=0,dy=0):
        u,v=np.meshgrid(np.linspace(-W_-over,W_+over,180),np.linspace(-.86-dy,.8,40)); e=np.clip((-.45-v)/.42,0,1); Z=z+amp*np.sin(u*fr+seed+v*2)*(.35+e)+amp*.6*np.sin(u*fr*2.3+seed*2)*e-.05*e; o=gridmesh(u,v+.05*np.sin(u*fr*1.4+seed),Z,m); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=th; return o
    let=mat('l',solid((.16,.46,.05),rough=.35,coat=.3,sss=.1)); ham=mat('h',solid((.80,.29,.27),rough=.35,coat=.35,sss=.25)); tk=mat('t',solid((.80,.55,.40),rough=.45,coat=.2,sss=.2)); chz=mat('z',solid((1.,.50,.05),rough=.35,coat=.25,sss=.2)); tom=mat('tm',solid((.75,.04,.02),rough=.2,coat=.6,sss=.15))
    sheet(.30,.055,9,let,.10,.02,1,.10); sheet(.22,.05,12,let,.05,.02,3,.06); [cyl((x,-.12,.12),.62,.11,tom) for x in(-1.1,0.05,1.15)]; sheet(.02,.018,3,chz,.02,.06,2,.05); [sheet(-.08-i*.075,.028,5+i,(ham,tk)[i%2],.03,.045,i*1.7,.03) for i in range(4)]
    cyl((0,-.1,1.25),.022,1.0,M((.75,.55,.3))); sph((0,-.1,1.22),(.17,.17,.2),mat('ol',solid((.20,.26,.03),rough=.2,coat=.8))); sph((0,-.1,1.40),(.055,.055,.05),M((.7,.03,.02),rough=.3)); lights((0,0,0),560,220,90); camera((-.9,-7.4,1.5),(0,0,.16),64); render(OUT+'/sandwich.png')
def pinCollector():
    banner(56); pinkit.P=[(a,b) for a,b in pinkit.P[::5]]+[pinkit.P[-1]]; world((.30,.36,.46),.55); pm=pinkit.pin_material(white=(.80,.80,.80,1),red=(.55,.02,.03,1),rough=.35,coat=.3)
    X,Y=np.meshgrid(np.linspace(-46,46,420),np.linspace(-2,60,300)); Z=.10*nz(X,Y,.35,1)+.05*nz(X,Y,2.4,4); g=gridmesh(X,Y,Z,rough((.035,.075,.022),60,.9,(.10,.15,.045)))
    base=pinkit.make_pin(pm,U=.085,N=28,sub=0); base.modifiers.clear(); me=base.data; base.location=(0,-40,0); rnd=random.Random(3)
    for row in range(16):
        for c in range(-26,27):
            x=c*2.3; y=2.4+row*2.5
            if x<2.0-row*.35 and row<7: continue
            o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o); o.location=(x,y,-.04); o.rotation_euler=(math.radians(rnd.uniform(-2,2)),math.radians(rnd.uniform(-2.5,2.5)),rnd.uniform(0,6))
    # grass tufts
    gm=M((.05,.12,.03),rough=.7); v=[];f=[]
    for i in range(26000): 
        y=rnd.uniform(-1.2,16)**1; x=rnd.uniform(-9-y*.75,9+y*.75); hh=rnd.uniform(.08,.22); a=rnd.uniform(0,6.28); w_=.014; lx=rnd.uniform(-.07,.07); n=len(v); v+=[(x-w_*math.cos(a),y-w_*math.sin(a),-.03),(x+w_*math.cos(a),y+w_*math.sin(a),-.03),(x+lx,y+lx*.4,hh)]; f.append((n,n+1,n+2))
    me2=bpy.data.meshes.new('gr'); me2.from_pydata(v,[],f); o=bpy.data.objects.new('gr',me2); bpy.context.collection.objects.link(o); me2.materials.append(gm)
    sun=bpy.data.lights.new('s','SUN'); sun.energy=2.6; sun.angle=.05; sun.color=(1,.72,.48); so=bpy.data.objects.new('s',sun); bpy.context.collection.objects.link(so); so.rotation_euler=(math.radians(76),0,math.radians(118))
    # fog by view distance on every material
    for m in bpy.data.materials:
        nt=m.node_tree; out=nt.nodes['Material Output']; src=out.inputs[0].links[0].from_socket; cd=nt.nodes.new('ShaderNodeCameraData'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=5; mr.inputs[2].default_value=34; nt.links.new(cd.outputs['View Distance'],mr.inputs[0]); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(.46,.50,.56,1); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(mr.outputs[0],mx.inputs[0]); nt.links.new(src,mx.inputs[1]); nt.links.new(em.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs[0])
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.46,.50,.56,1); bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.9; camera((0,-4.6,1.35),(0,6,.80),30); render(OUT+'/s_cemetery.png')
def theClimb():
    banner(80); world((.05,.06,.09),1); wd=rough((.09,.035,.014),5,.12,(.16,.065,.025),.32); car=rough((.20,.010,.020),70,.6,(.30,.02,.035),.95); br=M((.95,.62,.24),rough=.2,metal=1); T_,R_=1.15,.62
    for i in range(7): z=i*R_; y=i*T_; box((0,y+.6,z-.06),(40,1.3,.12),wd,bev=.03); box((0,y+.02,z+R_/2-.1),(40,.08,R_-.1),wd,bev=.01); box((0,y+.52,z+.012),(40,1.10,.05),car,bev=.02) if 0 else None
    for i in range(7):
        z=i*R_; y=i*T_; u,v=np.meshgrid(np.linspace(-20,20,160),np.linspace(0,1,40)); prof_y=np.interp(v,[0,.40,.46,.52,1],[y+T_-.02,y+.03,y-.055,y-.055,y-.02]); prof_z=np.interp(v,[0,.40,.46,.52,1],[z+.035,z+.045,z+.02,z-.05,z-R_+.05]); gridmesh(u,prof_y,prof_z,car); cyl((0,y+T_-.09,z+.07),.042,40,br,(0,math.pi/2,0),24)
    pm=pinkit.pin_material(); 
    for loc,rot in(((3.5,1.00,.92),(18,72,14)),((6.75,-.42,.16),(0,94,8)),((5.35,1.55,1.56),(-14,-52,-10))): p=pinkit.make_pin(pm,U=.125); p.location=loc; p.rotation_euler=[math.radians(q) for q in rot]
    area((-7,-3.2,8.5),(2,2,1),(1,.80,.55),3000,.35)
    for i in range(16): c=cyl((-6.6+i*.62,-1.0,4.7),.085,6,wd); c.visible_camera=False; c.visible_glossy=False
    area((6,-6,5),(5.5,1,1),(.7,.78,1),420,2); camera((0,-12.6,5.6),(0,1.0,.98),31); render(OUT+'/s_stairs.png')
def threeHoles():
    banner(56); world((.012,.018,.045),1); X,Y=np.meshgrid(np.linspace(-9,9,1000),np.linspace(-3.2,9,520)); Z=.05*nz(X,Y,.5,2)+.018*nz(X,Y,1.8,5)+.007*nz(X,Y,8,9); H_=[(1.55,-.10,.52),(3.20,.10,.52),(4.85,-.10,.52)]; wob=.045*nz(X,Y,2.4,12)
    for hx,hy,r in H_: d=np.hypot(X-hx,(Y-hy))+wob; Z+=np.where(d<r+.05,-1.8*np.clip((r+.05-d)/.10,0,1),0)+.07*np.exp(-((d-r-.12)/.10)**2)
    for mx_,my,mr,mh in((1.95,1.28,.95,.30),(3.70,1.50,.95,.32),(5.40,1.28,.95,.33)): d=np.hypot(X-mx_,(Y-my)*1.1)+wob*1.6; Z+=mh*np.exp(-(d/mr)**2*1.6)+.07*nz(X,Y,5,20)*np.exp(-(d/mr)**2)+.05*nz(X,Y,11,24)*np.exp(-(d/mr)**2)
    gridmesh(X,Y,Z,rough((.36,.22,.12),26,.16,(.48,.31,.18),.95)); wd=M((.45,.22,.08),rough=.55); st=M((.55,.57,.6),rough=.35,metal=1); cyl((5.92,.42,.84),.034,1.35,wd,(math.radians(-8),math.radians(12),0)); tor((6.07,.32,1.56),.10,.030,wd,(math.pi/2,0,0)); box((5.77,.52,.24),(.24,.04,.36),st,(math.radians(-8),math.radians(12),0),.02)
    def spot(loc,look,e,col,sz=.9): l=bpy.data.lights.new('s','SPOT'); l.energy=e; l.color=col; l.spot_size=sz; l.spot_blend=.7; l.shadow_soft_size=.12; o=bpy.data.objects.new('s',l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    spot((-7.5,-2.0,1.7),(3.6,.2,0),3000,(1,.78,.46),.8); spot((-7.5,-.6,1.7),(3.6,.9,0),3000,(1,.78,.46),.8); area((3,8,9),(4,0,0),(.45,.6,1),520,5); camera((0,-9.0,5.0),(0,.42,.06),27); render(OUT+'/s_holes.png')
for n in sys.argv[2:]: globals()[n](); print('ok',n)
