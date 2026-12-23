# "Fashionably Felonious" (#45): a pin lying on its side like Dali's branch, a soft clock melted over its belly, the long side dripping toward the camera.
# Low desert sun, long shadow. view=emblem (transparent) | banner (layer: same on a lane-wood strip; no-pin bg handled in banner.py)
# Usage: python clock.py OUT.png [size] [samples]
import bpy, bmesh, addon_utils, sys, math, os
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'; NOPIN=len(sys.argv)>5
FACE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'face.png')
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def face(nt,b):
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(FACE); L(nt,t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.3; b.inputs['Coat Weight'].default_value=.5
def pinmat(nt,b):
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='hh'
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'; W=(.88,.86,.82,1); R=(.62,.02,.03,1)
    r.elements[0].position=0; r.elements[0].color=W; r.elements[1].position=.665; r.elements[1].color=R
    for p_,c_ in((.705,W),(.72,R),(.765,W)): e=r.elements.new(p_); e.color=c_
    L(nt,at.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.2; b.inputs['Coat Weight'].default_value=.6
M_FACE=mat('face',face); M_PIN=mat('pin',pinmat)
U=.1; P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def rad(h):
    for (h0,r0),(h1,r1) in zip(P,P[1:]):
        if h1<=h<=h0: return r1+(r0-r1)*(h-h1)/max(h0-h1,1e-6)
    return 0
bm=bmesh.new(); N=64; prof=[]
for i in range(len(P)-1):
    (h0,r0),(h1,r1)=P[i],P[i+1]
    for t in range(6): prof.append((h0+(h1-h0)*t/6,r0+(r1-r0)*t/6))
prof+=[P[-1],(0,0)]
rr=[[bm.verts.new((r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N),h*U)) for k in range(N)] for h,r in prof]
for a,b2 in zip(rr,rr[1:]):
    for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
me=bpy.data.meshes.new('pin'); bm.to_mesh(me); pin=bpy.data.objects.new('pin',me); bpy.context.collection.objects.link(pin)
at=me.attributes.new('hh','FLOAT','POINT')
for i,(h,_) in enumerate(prof):
    for k in range(N): at.data[i*N+k].value=h/15
md=pin.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2; pin.data.materials.append(M_PIN); [setattr(p,'use_smooth',True) for p in me.polygons]
# lay the pin down along X (head toward +X), resting on its belly
pin.rotation_euler=(0,math.radians(90),0); ZC=2.42*U; pin.location=(-7.5*U,0,ZC)
def prad(x):  # pin radius at world x
    h=x/U+7.5; return rad(min(max(h,0),15))*U
# the soft clock over the belly: wraps the top, then hangs; center pushed toward the camera (-Y) so that side hangs long
RD=.5; OY=-.22; X0=-.12; NR,NT=70,160
bm=bmesh.new(); grid=[]
def drape(px,py):
    x=X0+px; s_=py+OY; rc=max(prad(x),.09)+.016; arc=rc*math.pi/2
    if abs(s_)<arc: a=s_/rc; return Vector((x,rc*math.sin(a),ZC+rc*math.cos(a)))
    e=abs(s_)-arc; sg=1 if s_>0 else -1
    sag=e*e*(.5+.4*math.sin(px*9+1))
    return Vector((x+.05*e*math.sin(px*6),sg*(rc+.035*e+.02*math.sin(px*13)*e),ZC-e*.92-sag*.25))
for j in range(NR+1):
    row=[]
    for i in range(NT):
        r_=RD*j/NR; th=2*math.pi*i/NT; px,py=r_*math.cos(th),r_*math.sin(th)
        v=bm.verts.new(drape(px,py)); row.append((v,(px/(2*RD)+.5,-py/(2*RD)+.5)))
    grid.append(row)
uvl=bm.loops.layers.uv.new()
for j in range(NR):
    for i in range(NT):
        q=[grid[j][i],grid[j][(i+1)%NT],grid[j+1][(i+1)%NT],grid[j+1][i]]
        if j==0: f=bm.faces.new((q[0][0],q[2][0],q[3][0])) if False else None
        if j==0: continue
        f=bm.faces.new([x[0] for x in q])
        for lp,(_,uv) in zip(f.loops,q): lp[uvl].uv=uv
# center cap
cen=bm.verts.new(drape(0,0))
for i in range(NT):
    f=bm.faces.new((cen,grid[1][i][0],grid[1][(i+1)%NT][0]))
    for lp,uv in zip(f.loops,((.5,.5),grid[1][i][1],grid[1][(i+1)%NT][1])): lp[uvl].uv=uv
me=bpy.data.meshes.new('clock'); bm.to_mesh(me); ck=bpy.data.objects.new('clock',me); bpy.context.collection.objects.link(ck)
md=ck.modifiers.new('t','SOLIDIFY'); md.thickness=.014; md.offset=1; ck.data.materials.append(M_FACE); [setattr(p,'use_smooth',True) for p in me.polygons]
if VIEW=='emblem' and not os.environ.get('NOSHADOW'): bpy.ops.mesh.primitive_circle_add(radius=1.3,fill_type='NGON',location=(.3,.5,0)); bpy.context.object.is_shadow_catcher=True
elif VIEW=='emblem': pass
else:   # Dali desert: flat ochre ground to the horizon, dusk sky; the pin+clock sit at the right end, shadow running left
    def sand(nt,b):
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=6; n.inputs['Detail'].default_value=10
        cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.42,.26,.11,1); cr.color_ramp.elements[1].color=(.62,.42,.2,1); L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
    bpy.ops.mesh.primitive_plane_add(size=200); g=bpy.context.object; g.data.materials.append(mat('sand',sand))
    for o in (pin,ck) if NOPIN else (): o.hide_render=True
    for o in (pin,ck): o.location.x+=.7 if o is pin else 0
    ck.location.x+=.7
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
sun=bpy.data.lights.new('sun','SUN'); sun.energy=3.2; sun.color=(1,.82,.6); sun.angle=math.radians(2); so=bpy.data.objects.new('sun',sun); bpy.context.collection.objects.link(so)
so.rotation_euler=(math.radians(72),0,math.radians(-120)) if VIEW=='emblem' else (math.radians(83),0,math.radians(-80))   # low sun; in the banner from the right so the shadow runs left
area((1.5,-2.5,2.5),(0,0,.8),(.55,.7,1),70,3)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bgn=w.node_tree.nodes['Background']; bgn.inputs[0].default_value=(.35,.4,.5,1); bgn.inputs[1].default_value=.35
if VIEW!='emblem':   # dusk sky gradient: deep blue overhead to apricot at the horizon
    nt=w.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.5; e[0].color=(1,.62,.35,1); e[1].position=.62; e[1].color=(.12,.18,.42,1)
    nt.links.new(sp.outputs[2],cr.inputs[0]); nt.links.new(cr.outputs[0],bgn.inputs[0]); bgn.inputs[1].default_value=1.0
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
co.location=(-.55,-3.2,1.25); cam.lens=64; tgt=(.0,0,.22)
if VIEW!='emblem': co.location=(-2.2,-5.6,.55); cam.lens=34; tgt=(-2.2,0,.42)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
