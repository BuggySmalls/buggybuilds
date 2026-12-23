# Emblem "Sleeping on the Couch" (#35): a bowling pin asleep on an old corduroy couch, head on a pillow, plaid blanket pulled up
# to the neck, base poking out the far end. Lit by the blue glow of a TV off-frame, warm lamp behind. No face. Blender Cycles.
# Usage: python couch.py OUT.png [size] [samples] [view]   view=emblem (3/4, transparent) | banner (straight on, wider)
import bpy, bmesh, addon_utils, sys, math
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
import os; NOCOUCH=bool(os.environ.get('NOCOUCH'))
TOP=VIEW=='top'; NOPIN=bool(os.environ.get('NOPIN'))
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
L=lambda nt,a,b: nt.links.new(a,b)
def cord(nt,b):   # rust corduroy: ribs running front to back
    w=nt.nodes.new('ShaderNodeTexWave'); w.wave_type='BANDS'; w.bands_direction='X'; w.inputs['Scale'].default_value=55; w.inputs['Distortion'].default_value=.3
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.3,.1,.02,1); cr.color_ramp.elements[1].color=(.62,.25,.05,1)
    mx=nt.nodes.new('ShaderNodeMath'); mx.operation='MULTIPLY_ADD'; L(nt,w.outputs['Fac'],mx.inputs[0]); mx.inputs[1].default_value=.35; L(nt,n.outputs['Fac'],mx.inputs[2])
    L(nt,mx.outputs[0],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8
    b.inputs['Sheen Weight'].default_value=.6; b.inputs['Sheen Roughness'].default_value=.4
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; L(nt,w.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
def plaid(nt,b):  # wool tartan blanket: red ground, navy bands, thin cream lines
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['UV'],sp.inputs[0])
    def bands(ax,f,th):
        m=nt.nodes.new('ShaderNodeMath'); m.operation='MULTIPLY'; L(nt,sp.outputs[ax],m.inputs[0]); m.inputs[1].default_value=f
        fr=nt.nodes.new('ShaderNodeMath'); fr.operation='FRACT'; L(nt,m.outputs[0],fr.inputs[0])
        lt=nt.nodes.new('ShaderNodeMath'); lt.operation='LESS_THAN'; L(nt,fr.outputs[0],lt.inputs[0]); lt.inputs[1].default_value=th; return lt
    def mix(a,bb,f):
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'
        for i,v in ((6,a),(7,bb)):
            if isinstance(v,tuple): x.inputs[i].default_value=v
            else: L(nt,v,x.inputs[i])
        L(nt,f,x.inputs[0]); return x.outputs[2]
    nav=nt.nodes.new('ShaderNodeMath'); nav.operation='MAXIMUM'; L(nt,bands(0,7,.28).outputs[0],nav.inputs[0]); L(nt,bands(1,7,.28).outputs[0],nav.inputs[1])
    both=nt.nodes.new('ShaderNodeMath'); both.operation='MULTIPLY'; L(nt,bands(0,7,.28).outputs[0],both.inputs[0]); L(nt,bands(1,7,.28).outputs[0],both.inputs[1])
    cream=nt.nodes.new('ShaderNodeMath'); cream.operation='MAXIMUM'; L(nt,bands(0,14,.05).outputs[0],cream.inputs[0]); L(nt,bands(1,14,.05).outputs[0],cream.inputs[1])
    c=mix((.42,.025,.03,1),(.05,.05,.12,1),nav.outputs[0]); c=mix(c,(.02,.02,.05,1),both.outputs[0]); c=mix(c,(.75,.66,.48,1),cream.outputs[0])
    L(nt,c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; b.inputs['Sheen Weight'].default_value=1; b.inputs['Sheen Roughness'].default_value=.6
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=400; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.3; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
def pinmat(nt,b):  # white lacquer with the two red neck stripes (pin lies along X, head at -X)
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'
    r.elements[0].position=0; r.elements[0].color=(.86,.84,.8,1); r.elements[1].position=.665; r.elements[1].color=(.6,.02,.03,1)
    for p,c in ((.705,(.86,.84,.8,1)),(.72,(.6,.02,.03,1)),(.765,(.86,.84,.8,1))): e=r.elements.new(p); e.color=c
    m=nt.nodes.new('ShaderNodeMath'); m.operation='DIVIDE'; L(nt,sp.outputs[0],m.inputs[0]); m.inputs[1].default_value=1.5
    L(nt,m.outputs[0],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.22; b.inputs['Coat Weight'].default_value=.6
def solid(col,rough=.5,sheen=0):
    def f(nt,b): b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen
    return f
M_CORD=mat('cord',cord); M_PLAID=mat('plaid',plaid); M_PIN=mat('pin',pinmat); M_WOOD=mat('wood',solid((.08,.035,.015),.45))
M_PILLOW=mat('pillow',solid((.8,.72,.5),.85,.6)); M_REMOTE=mat('remote',solid((.02,.02,.022),.35))
def box(name,x0,x1,y0,y1,z0,z1,m,bev=.03,seg=4,sub=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    o.scale=((x1-x0),(y1-y0),(z1-z0)); o.location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.transform_apply(scale=True); o.select_set(False)
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=seg; md.limit_method='NONE'
    if sub: md=o.modifiers.new('s','SUBSURF'); md.levels=sub; md.render_levels=sub
    o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
def cyl(name,loc,r,depth,rot,m,v=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=depth,location=loc,rotation=rot); o=bpy.context.object; o.name=name; o.data.materials.append(m)
    md=o.modifiers.new('b','BEVEL'); md.width=min(r*.3,.03); md.segments=4; bpy.ops.object.shade_smooth(); return o
# --- the couch (x along its length, front faces -Y)
box('base',-1.2,1.2,-.43,.42,.12,.34,M_CORD,.04)
box('back',-1.05,1.05,.12,.45,.3,.98,M_CORD,.09,5)
for k,(x0,x1) in enumerate(((-1.03,0),(0,1.03))): box(f'seat{k}',x0+.008,x1-.008,-.47,.16,.33,.49,M_CORD,.06,6)
if TOP:   # the banner looks down the length of a long sectional: more seat cushions to the left, no left arm
    box('base2',-4.6,-1.1,-.43,.42,.12,.34,M_CORD,.04); box('back2',-4.6,-1.0,.12,.45,.3,.98,M_CORD,.09,5)
    for k in range(4): box(f'seatx{k}',-1.03*(k+2)+.008,-1.03*(k+1)-.008,-.47,.16,.33,.49,M_CORD,.06,6)
for s in((1,) if TOP else (-1,1)):
    box(f'arm{s}',s*1.04 if s>0 else -1.27,1.27 if s>0 else -1.04,-.45,.45,.12,.62,M_CORD,.05)
    cyl(f'roll{s}',(s*1.155,0,.63),.135,.92,(math.pi/2,0,0),M_CORD)
    for y in(-.38,.36): cyl('leg',(s*1.15,y,.06),.035,.12,(0,0,0),M_WOOD,16)
# --- pillow propped against the far (right) arm
pl=box('pillow',.6,1.02,-.47,.16,.47,.7,M_PILLOW,.1,6,2); pl.rotation_euler=(0,.1,-.08)
# --- the pin, lying on its side along X, head on the pillow
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
U=.1; bm=bmesh.new(); N=64
prof=[]
for i in range(len(P)-1):
    (h0,r0),(h1,r1)=P[i],P[i+1]
    for t in range(6): prof.append((h0+(h1-h0)*t/6,r0+(r1-r0)*t/6))
prof.append(P[-1]); prof.append((0,0))
rings=[]
for h,r in prof:
    ring=[bm.verts.new((h*U,r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N))) for k in range(N)]; rings.append(ring)
for a,b2 in zip(rings,rings[1:]):
    for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
me=bpy.data.meshes.new('pin'); bm.to_mesh(me); pin=bpy.data.objects.new('pin',me); bpy.context.collection.objects.link(pin)
md=pin.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1; pin.data.materials.append(M_PIN); [setattr(p,'use_smooth',True) for p in me.polygons]
PB=-.62; ZC=.7; TILT=2.5; pin.location=(PB,-.13,ZC); pin.rotation_euler=(0,math.radians(-TILT),0)   # base end at -X (pokes out of the blanket), head up on the pillow
def pin_top(x):   # top of the pin (z) above position x, for draping the blanket
    h=(x-PB)/U; h=max(0,min(15,h)); r=0
    for (h0,r0),(h1,r1) in zip(P,P[1:]):
        if h1<=h<=h0: r=r1+(r0-r1)*(h-h1)/max(h0-h1,1e-6)
    return ZC+math.tan(math.radians(TILT))*(x-PB)+r*U
# --- the blanket: a grid draped over the pin from the neck down, falling over the front of the seat
SEAT=.49; nu,nv=140,100; X0,X1=(-.72 if TOP else -.5),.33; YB,YF=.06,-.47; HANG=.3
bm=bmesh.new(); vs=[]
for j in range(nv+1):
    v=j/nv; row=[]
    for i in range(nu+1):
        u=i/nu; x=X0+(X1-X0)*u
        top_len=YB-YF; s=v*(top_len+HANG)
        if s<=top_len:
            y=YB-s; d=abs(y+.13); pt=pin_top(min(max(x,X0),X1)); w=.27
            bump=(pt+.09-SEAT)*max(0,math.cos(min(d/w,1)*math.pi/2))**.55 if d<w else 0
            z=SEAT+.018+max(bump,0); z+=.012*math.sin(x*23+y*9)+.008*math.sin(x*47-y*31)+.01*math.sin(y*19+x*5)
            # soft fold where the blanket meets the edges
            y2=y
        else:
            t=s-top_len; ang=min(t/.06,1)*math.pi/2; y2=YF-.06*math.sin(ang)-.01*t; z=SEAT+.018-(t if t>.06 else .06*(1-math.cos(ang)))
            y2-=.05*math.sin(x*17+.7)*min(t/HANG,1)**1.1+.02*math.sin(x*41)*min(t/HANG,1)
        # ragged hem: ends are a little shorter
        row.append(bm.verts.new((x,y2,z)))
    vs.append(row)
uvl=bm.loops.layers.uv.new()
for j in range(nv):
    for i in range(nu):
        f=bm.faces.new((vs[j][i],vs[j][i+1],vs[j+1][i+1],vs[j+1][i]))
        for lp,(a,bb) in zip(f.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): lp[uvl].uv=(a/nu*.75,bb/nv*.9)
me=bpy.data.meshes.new('blanket'); bm.to_mesh(me); bl=bpy.data.objects.new('blanket',me); bpy.context.collection.objects.link(bl)
md=bl.modifiers.new('t','SOLIDIFY'); md.thickness=.018; md=bl.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1
bl.data.materials.append(M_PLAID); [setattr(p,'use_smooth',True) for p in me.polygons]
# the remote, fallen onto the seat by his feet
r=None if TOP else box('remote',-.98,-.76,-.36,-.29,SEAT,SEAT+.025,M_REMOTE,.008,3); r and setattr(r,'rotation_euler',(0,0,-.45))
if VIEW=='banner':   # the room: walnut paneling behind, brown shag on the floor
    def panel(nt,b):
        w=nt.nodes.new('ShaderNodeTexWave'); w.wave_type='BANDS'; w.bands_direction='X'; w.wave_profile='SAW'; w.inputs['Scale'].default_value=9; w.inputs['Distortion'].default_value=0
        g=nt.nodes.new('ShaderNodeTexWave'); g.wave_type='BANDS'; g.bands_direction='X'; g.inputs['Scale'].default_value=70; g.inputs['Distortion'].default_value=1.5; g.inputs['Detail'].default_value=2; g.inputs['Detail Scale'].default_value=.5
        cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.07,.03,.013,1); cr.color_ramp.elements[1].color=(.15,.07,.028,1); L(nt,g.outputs['Fac'],cr.inputs[0])
        gr=nt.nodes.new('ShaderNodeMath'); gr.operation='GREATER_THAN'; L(nt,w.outputs['Fac'],gr.inputs[0]); gr.inputs[1].default_value=.97
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,gr.outputs[0],mx.inputs[0]); L(nt,cr.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.01,.005,.003,1)
        L(nt,mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.62; b.inputs['Coat Weight'].default_value=0
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; L(nt,gr.outputs[0],bp.inputs['Height']); bp.invert=True; L(nt,bp.outputs[0],b.inputs['Normal'])
    def shag(nt,b):
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=260; n.inputs['Detail'].default_value=10
        cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.06,.035,.015,1); cr.color_ramp.elements[1].color=(.22,.13,.05,1); L(nt,n.outputs['Fac'],cr.inputs[0])
        L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.9; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
    box('wall',-9,4,.62,.7,-.1,3,mat('panel',panel),0)
    box('floor',-9,4,-3,.7,-.05,0,mat('shag',shag),0)
    box('baseboard',-9,4,.58,.62,0,.12,M_WOOD,.005,2)
    if NOCOUCH:
        for o in list(bpy.data.objects):
            if o.type=='MESH' and o.name.split('.')[0] not in('wall','floor','baseboard'): bpy.data.objects.remove(o)
if TOP and NOPIN:
    for n in('pin','blanket','pillow'): bpy.data.objects.remove(bpy.data.objects[n])
# --- lights: blue TV glow from the front right, warm lamp behind left, faint cool fill
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
area((1.5,-2.2,.7),(0,0,.5),(.2,.42,1.0),330,.4) if VIEW=='emblem' else area((-2.4,-2.6,.9),(-1.0,0,.5),(.2,.42,1.0),190,.8) if TOP else area((-1.4,-2.8,.6),(-.5,0,.5),(.2,.42,1.0),170,.5)
area((-2.2,1.6,1.9),(-.3,0,.6),(1.0,.5,.2),70,.5) if VIEW=='emblem' else area((1.9,.9,1.8),(.6,0,.5),(1.0,.55,.22),110,.4) if TOP else area((1.75,.1,1.5),(1.2,.6,.9),(1.0,.55,.22),60,.3)
area((-1.5,-3,2.5),(0,0,.4),(.6,.7,1.0),1.5,3)
if VIEW=='banner' and not TOP: area((-3.6,-2.2,.35),(-3.2,.6,.9),(.18,.38,1.0),110,1.4)   # the TV's glow washing the wall where the title sits
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.01,.012,.025,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
if VIEW=='emblem': co.location=(-2.15,-3.35,2.35); cam.lens=62; tgt=(0.02,0,.5)
elif TOP:   # from above and in front, orthographic, looking down the seat; the arm and pillow at the right end
    cam.type='ORTHO'; cam.ortho_scale=5.6; co.location=(-1.45,-3.6,2.25); tgt=(-1.45,0,.56)
else:   # straight on, orthographic, couch at the right end of a 1440x264 banner
    cam.type='ORTHO'; cam.ortho_scale=8.6; co.location=(-2.83,-6,1.52); tgt=(-2.83,0,.72)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
