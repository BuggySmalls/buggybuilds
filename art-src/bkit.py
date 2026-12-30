# Shared Blender kit (Dec 30 2026): studio light, reliefs from cairo masks, textured grids, revolved shapes, tubes, text. Used by art-src/emblems30.
import sys,os,math,random,tempfile; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, bpy, cairocffi as cairo
from scene import setup,mat,solid,area,camera,render; import pinkit
from mathutils import Vector, noise as MN
from scipy.interpolate import PchipInterpolator as PI
_h=[a for a,_ in pinkit.P[::-1]]; _f=PI(_h,[b for _,b in pinkit.P[::-1]]); pinkit.P=[(float(t),float(_f(t))) for t in np.concatenate([15-.5*np.linspace(0,1,10)**2,np.linspace(14.4,0,34)])]
O=bpy.ops; FONTS=os.path.expanduser('~/.fonts/'); rad_=math.radians
def C(x): return tuple((int(x[i:i+2],16)/255)**2.2 for i in(0,2,4)) if isinstance(x,str) else x
def M(col,**k): return mat('m',solid(C(col),**k))
def start(sz=640,smp=48,env=1.0,warm=1.0,look='AgX - Medium High Contrast'):
    sc=setup(sz,smp,look); H,W=256,512; y,x=np.mgrid[0:H,0:W]; u=x/W; v=1-y/H; e=np.zeros((H,W,4),'f4'); g=.10+.30*np.clip(v,0,1)**2; e[...,:3]=g[...,None]
    def soft(u0,v0,du,dv,k,c=(1,1,1)): m=np.clip((du-np.abs((u-u0+.5)%1-.5))*40,0,1)*np.clip((dv-np.abs(v-v0))*40,0,1); e[...,:3]+=(m*k)[...,None]*np.array(c)
    soft(.36,.70,.07,.13,5.5,(1,.96*warm,.90*warm)); soft(.66,.62,.025,.20,5.0,(.86,.93,1)); soft(.5,.93,.20,.03,2.4); soft(.02,.55,.10,.10,1.2,(.8,.88,1)); e[...,3]=1
    im=bpy.data.images.new('env',W,H,float_buffer=True); im.pixels.foreach_set(e[::-1].ravel()); im.update(); w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; t=nt.nodes.new('ShaderNodeTexEnvironment'); t.image=im; nt.links.new(t.outputs[0],nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value=env; return sc
def lit(t=(0,0,0),key=340,rim=160,fill=40,kc=(1,.94,.86),rc=(.75,.86,1)): t=Vector(t); area(t+Vector((-2.6,-3.2,3.4)),t,kc,key,1.2); area(t+Vector((3.0,1.4,2.2)),t,rc,rim,1.0); area(t+Vector((.6,-5,.4)),t,(1,1,1),fill,3)
def put(o,m,smooth=True):
    if m: o.data.materials.append(m)
    [setattr(p,'use_smooth',smooth) for p in o.data.polygons]; return o
def sph(loc,sc,m,rot=(0,0,0),seg=48): O.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc if hasattr(sc,'__len__') else(sc,)*3; return put(o,m)
def cyl(loc,r,d,m,rot=(0,0,0),v=64,r2=None):
    if r2 is None: O.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=loc,rotation=rot)
    else: O.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r2,depth=d,location=loc,rotation=rot)
    o=bpy.context.object; put(o,m); [setattr(p,'use_smooth',len(p.vertices)==4) for p in o.data.polygons]; return o
def tor(loc,R,r,m,rot=(0,0,0)): O.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=20,location=loc,rotation=rot); return put(bpy.context.object,m)
def box(loc,sc,m,rot=(0,0,0),bev=.03): O.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; O.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; return put(o,m)
def img(a):   # numpy rgb(a) 0..1, top row first -> blender image
    a=np.asarray(a,'f4'); p=tempfile.mktemp('.png'); c=a[...,[2,1,0]+([3] if a.shape[2]==4 else [])]; cv2.imwrite(p,(np.clip(c,0,1)*255).astype(np.uint8)); return bpy.data.images.load(p)
def tex(a,rough=.5,coat=0,metal=0,bump=None,alpha=False,sss=0,spec=None):
    im=img(a)
    def f(nt,b):
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Metallic'].default_value=metal
        if alpha: nt.links.new(t.outputs[1],b.inputs['Alpha'])
        if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.05
        if bump is not None: bi=nt.nodes.new('ShaderNodeTexImage'); bi.image=img(np.repeat(np.asarray(bump)[...,None],3,2)); bi.image.colorspace_settings.name='Non-Color'; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.03; nt.links.new(bi.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return mat('t',f)
def rough(col,sc=8,st=.3,col2=None,rg=.8,det=6,lo=.35,hi=.65,metal=0,coat=0,dist=.05,stretch=(1,1,1)):
    def f(nt,b):
        n=nt.nodes.new('ShaderNodeTexNoise'); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=dist; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rg; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Base Color'].default_value=(*C(col),1)
        if col2: r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*C(col),1); r.color_ramp.elements[0].position=lo; r.color_ramp.elements[1].color=(*C(col2),1); r.color_ramp.elements[1].position=hi; nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
    return mat('r',f)
def wood(a='6A3A18',b='A8703A',sc=2.2,st=.08,rg=.35,coat=.3,ax=(9,9,.7)): return rough(a,sc,st,b,rg,8,.35,.68,0,coat,.03,ax)
def grid(X,Y,Z,m,smooth=True,flip=False,close=False):
    n,k=X.shape; i=np.arange(n*k).reshape(n,k); q=[i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]]; f=np.stack(q[::-1] if flip else q,-1).reshape(-1,4); me=bpy.data.meshes.new('g'); me.from_pydata(np.stack([X,Y,Z],-1).reshape(-1,3).tolist(),[],f.tolist()); uv=me.uv_layers.new(); idx=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',idx); U=np.stack([(idx%k)/(k-1),1-(idx//k)/(n-1)],-1).astype('f4'); uv.data.foreach_set('uv',U.ravel()); o=bpy.data.objects.new('g',me); bpy.context.collection.objects.link(o); return put(o,m,smooth)
def rev(prof,m,N=128,loc=(0,0,0),rot=(0,0,0),mod=None,sub=0):   # revolve (r,z) pairs; mod(a,t,r)->r
    P=np.array(prof,float); a=np.linspace(0,2*math.pi,N+1); A,T=np.meshgrid(a,np.arange(len(P))); R=np.repeat(P[:,:1],N+1,1); Z=np.repeat(P[:,1:2],N+1,1)
    if mod: r=mod(A,T/(len(P)-1),R,Z); R,Z=r if isinstance(r,tuple) else (r,Z)
    o=grid(R*np.cos(A),R*np.sin(A),Z,m,flip=True); o.location=loc; o.rotation_euler=[rad_(q) for q in rot]
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def smoothp(pts,n=80):   # smooth (r,z) profile through points (parametric)
    p=np.array(pts,float); t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; s=np.linspace(0,t[-1],n); return np.stack([PI(t,p[:,0])(s),PI(t,p[:,1])(s)],1)
def tube(pts,r,m,taper=None,res=6,cyc=False):   # smooth tube through 3D points; r scalar or list
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=res; cu.use_fill_caps=True; sp=cu.splines.new('POLY'); P=np.array(pts,float); n=max(2,len(P)*10); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s=np.linspace(0,t[-1],n); Q=np.stack([PI(t,P[:,i])(s) for i in range(3)],1); R=np.interp(s,np.linspace(0,t[-1],len(r)),r) if hasattr(r,'__len__') else np.full(n,r); sp.points.add(n-1)
    for i in range(n): sp.points[i].co=(*Q[i],1); sp.points[i].radius=float(R[i])
    sp.use_cyclic_u=cyc; sp.use_smooth=True; o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o
def txt(s,font,size,loc,m,rot=(90,0,0),ext=.02,bev=.005,al='CENTER'):
    cu=bpy.data.curves.new('x','FONT'); cu.body=s; cu.font=bpy.data.fonts.load(FONTS+font+'.ttf'); cu.size=size; cu.extrude=ext; cu.bevel_depth=bev; cu.bevel_resolution=3; cu.align_x=al; cu.align_y='CENTER'; o=bpy.data.objects.new('x',cu); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=[rad_(q) for q in rot]; cu.materials.append(m); return o
def mask(fn,N=700,asp=1.0):   # cairo drawing in units: x -1..1, y -1..1 (up), returns N x N*asp
    w,h=int(N*asp),N; s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); c=cairo.Context(s); c.translate(w/2,h/2); c.scale(h/2,-h/2); c.set_source_rgba(1,1,1,1); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); fn(c); return np.frombuffer(s.get_data(),np.uint8).reshape(h,w,4)[...,3].astype('f4')/255
def ctext(c,t,x,y,sz,font,bold=False,al=.5,track=0):
    c.save(); c.translate(x,y); c.scale(1,-1); c.select_font_face(font,cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(sz); ws=[c.text_extents(q)[4]+track for q in t]; x0=-al*(sum(ws)-track)
    for q,a in zip(t,ws): c.move_to(x0,0); c.show_text(q); x0+=a
    c.restore(); c.new_path()
def bl(a,k): return cv2.GaussianBlur(np.asarray(a,'f4'),(0,0),k)
def puff(mk,r,p=.5): d=cv2.distanceTransform((mk>.5).astype(np.uint8),cv2.DIST_L2,5); t=np.clip(d/r,0,1); return np.sqrt(1-(1-t)**2) if p==.5 else t**p
def relief(ht,mk,sc,m,bend=0,loc=(0,0,0),rot=(0,0,0),back=0):   # height field standing in XZ, facing -y
    n,k=ht.shape; x=np.linspace(-1,1,k)*sc*k/n; z=np.linspace(1,-1,n)*sc; X,Z=np.meshgrid(x,z); Y=-ht
    if bend: a=X/bend; Rr=bend+ht; X=np.sin(a)*Rr; Y=bend-np.cos(a)*Rr
    ok=mk>.5; i=np.arange(n*k).reshape(n,k); f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1)[ok[:-1,:-1]&ok[:-1,1:]&ok[1:,1:]&ok[1:,:-1]]; use=np.unique(f); mp=np.full(n*k,-1); mp[use]=np.arange(len(use)); V=np.stack([X,Y,Z],-1).reshape(-1,3)[use]
    me=bpy.data.meshes.new('r'); me.from_pydata(V.tolist(),[],mp[f].tolist()); uv=me.uv_layers.new(); idx=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',idx); g=use[idx]; uv.data.foreach_set('uv',np.stack([(g%k)/(k-1),1-(g//k)/(n-1)],-1).astype('f4').ravel()); o=bpy.data.objects.new('r',me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=[rad_(q) for q in rot]; return put(o,m)
def join(parts,vox=.03,it=10,fac=.6):
    O.object.select_all(action='DESELECT'); [p.select_set(True) for p in parts]; bpy.context.view_layer.objects.active=parts[0]; O.object.join(); o=bpy.context.object; O.object.transform_apply(location=True,rotation=True,scale=True); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.iterations=it; s.factor=fac; return o
def disp(o,st,size,seed=0):   # clouds displacement
    t=bpy.data.textures.new('c','CLOUDS'); t.noise_scale=size; t.noise_depth=4; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=st; d.mid_level=.5; return o
def nz(x,y,z=0): return MN.noise((x,y,z))
def pin(U=.1,loc=(0,0,0),rot=(0,0,0),pm=None,N=64,sub=1): p=pinkit.make_pin(pm or pinkit.pin_material(),U=U,N=N,sub=sub); p.location=loc; p.rotation_euler=[rad_(q) for q in rot]; return p
def pin_r(h): return pinkit.rad(h)
PINP=[(-.5,.0),(-.488,.05),(-.46,.08),(-.42,.096),(-.38,.092),(-.32,.07),(-.26,.058),(-.21,.06),(-.12,.088),(-.05,.116),(.03,.146),(.10,.162),(.18,.164),(.26,.15),(.34,.126),(.43,.096),(.5,.08)]
def pinpath(c,x,y,s,d=0): c.save(); c.translate(x,y); c.rotate(rad_(d)); c.scale(s,-s); c.move_to(0,-.5); [c.line_to(-r,t) for t,r in PINP]; [c.line_to(r,t) for t,r in PINP[::-1]]; c.close_path(); c.restore()
GOLD=lambda **k: M((1.0,.60,.16),**{**dict(rough=.16,metal=1),**k}); CHROME=lambda **k: M((.86,.88,.9),**{**dict(rough=.07,metal=1),**k})
def shadow(z=0,r=3): O.mesh.primitive_circle_add(radius=r,fill_type='NGON',location=(0,0,z)); o=bpy.context.object; o.is_shadow_catcher=True; o.visible_glossy=False; return o
