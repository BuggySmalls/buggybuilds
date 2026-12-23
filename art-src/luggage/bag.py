# "Carried Like Luggage" (#38): a bowling pin that is a rolling suitcase: two wheels on a bracket at its base, a telescoping
# aluminum handle out of its head, an airline bag tag looped on its neck. Blender Cycles.
# Usage: python bag.py OUT.png [size] [samples] [view] [nopin]   view=emblem (3/4, transparent) | banner (on a baggage carousel, 1440x264)
import bpy, bmesh, addon_utils, sys, math, os
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'; NOPIN=len(sys.argv)>5
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def solid(col,rough=.5,metal=0,coat=0):
    def f(nt,b): b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    return f
def pinmat(nt,b):
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'; W=(.88,.86,.82,1); R=(.62,.02,.03,1)
    r.elements[0].position=0; r.elements[0].color=W; r.elements[1].position=.665; r.elements[1].color=R
    for p_,c_ in((.705,W),(.72,R),(.765,W)): e=r.elements.new(p_); e.color=c_
    m=nt.nodes.new('ShaderNodeMath'); m.operation='DIVIDE'; L(nt,sp.outputs[2],m.inputs[0]); m.inputs[1].default_value=1.5
    L(nt,m.outputs[0],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.2; b.inputs['Coat Weight'].default_value=.6
def tagmat(nt,b):   # airline bag tag: white stock, a green band, a barcode
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['UV'],sp.inputs[0])
    w=nt.nodes.new('ShaderNodeTexWave'); w.wave_type='BANDS'; w.bands_direction='X'; w.inputs['Scale'].default_value=90; w.inputs['Distortion'].default_value=14; w.inputs['Detail'].default_value=0
    gt=nt.nodes.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; L(nt,w.outputs['Fac'],gt.inputs[0]); gt.inputs[1].default_value=.55
    inb=nt.nodes.new('ShaderNodeMath'); inb.operation='LESS_THAN'; L(nt,sp.outputs[1],inb.inputs[0]); inb.inputs[1].default_value=.38
    inb2=nt.nodes.new('ShaderNodeMath'); inb2.operation='GREATER_THAN'; L(nt,sp.outputs[1],inb2.inputs[0]); inb2.inputs[1].default_value=.12
    m1=nt.nodes.new('ShaderNodeMath'); m1.operation='MULTIPLY'; L(nt,inb.outputs[0],m1.inputs[0]); L(nt,inb2.outputs[0],m1.inputs[1])
    bar=nt.nodes.new('ShaderNodeMath'); bar.operation='MULTIPLY'; L(nt,m1.outputs[0],bar.inputs[0]); L(nt,gt.outputs[0],bar.inputs[1])
    band=nt.nodes.new('ShaderNodeMath'); band.operation='GREATER_THAN'; L(nt,sp.outputs[1],band.inputs[0]); band.inputs[1].default_value=.72
    x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; L(nt,band.outputs[0],x.inputs[0]); x.inputs[6].default_value=(.92,.9,.84,1); x.inputs[7].default_value=(.05,.42,.22,1)
    y=nt.nodes.new('ShaderNodeMix'); y.data_type='RGBA'; L(nt,bar.outputs[0],y.inputs[0]); L(nt,x.outputs[2],y.inputs[6]); y.inputs[7].default_value=(.02,.02,.02,1)
    L(nt,y.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6
M_PIN=mat('pin',pinmat); M_ALU=mat('alu',solid((.8,.8,.82),.22,1)); M_RUB=mat('rub',solid((.02,.02,.02),.6)); M_BLK=mat('blk',solid((.03,.03,.035),.35)); M_TAG=mat('tag',tagmat); M_STR=mat('str',solid((.7,.1,.08),.7))
U=.1; P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def rad(h):
    for (h0,r0),(h1,r1) in zip(P,P[1:]):
        if h1<=h<=h0: return r1+(r0-r1)*(h-h1)/max(h0-h1,1e-6)
    return 0
objs=[]
def keep(o): objs.append(o); return o
def make_pin():
    bm=bmesh.new(); N=64; prof=[]
    for i in range(len(P)-1):
        (h0,r0),(h1,r1)=P[i],P[i+1]
        for t in range(6): prof.append((h0+(h1-h0)*t/6,r0+(r1-r0)*t/6))
    prof+=[P[-1],(0,0)]
    rr=[[bm.verts.new((r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N),h*U)) for k in range(N)] for h,r in prof]
    for a,b2 in zip(rr,rr[1:]):
        for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
    me=bpy.data.meshes.new('pin'); bm.to_mesh(me); o=bpy.data.objects.new('pin',me); bpy.context.collection.objects.link(o)
    o.modifiers.new('s','SUBSURF'); o.data.materials.append(M_PIN); [setattr(p,'use_smooth',True) for p in me.polygons]; return keep(o)
def cyl(loc,r,d,rot,m,v=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=loc,rotation=rot); o=bpy.context.object; o.data.materials.append(m)
    md=o.modifiers.new('b','BEVEL'); md.width=min(r*.25,.01); md.segments=3; bpy.ops.object.shade_smooth(); return keep(o)
def box(loc,dim,m,bev=.008):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return keep(o)
def build():
    make_pin()
    # wheel bracket at the back of the base (+Y = back), two rubber wheels
    box((0,.15,.07),(.3,.12,.1),M_BLK,.02)
    for s in(-1,1): cyl((s*.13,.2,.07),.07,.045,(0,math.pi/2,0),M_RUB); cyl((s*.13,.2,.07),.03,.05,(0,math.pi/2,0),M_ALU)
    # telescoping handle out of the top of the head: two tubes, a narrower stage, a black grip
    for s in(-1,1):
        cyl((s*.05,.0,1.5+.14),.017,.3,(0,0,0),M_ALU,16); cyl((s*.05,0,1.5+.37),.013,.2,(0,0,0),M_ALU,16)
    box((0,0,1.5+.48),(.17,.05,.055),M_BLK,.018)
    # bag tag on a red loop around the neck
    bpy.ops.mesh.primitive_torus_add(major_radius=rad(10.6)*U+.006,minor_radius=.006,location=(0,0,1.06)); t=bpy.context.object; t.data.materials.append(M_STR); keep(t)
    c=bpy.data.curves.new('s','CURVE'); c.dimensions='3D'; c.bevel_depth=.004; sp=c.splines.new('POLY'); sp.points.add(1)
    a=Vector((rad(10.6)*U*.7,-rad(10.6)*U*.7,1.06)); b=Vector((.12,-.2,.84)); sp.points[0].co=(*a,1); sp.points[1].co=(*b,1); o=bpy.data.objects.new('s',c); bpy.context.collection.objects.link(o); o.data.materials.append(M_STR); keep(o)
    bpy.ops.mesh.primitive_plane_add(size=1,location=(.13,-.26,.68)); tg=bpy.context.object; tg.scale=(.12,.32,1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    tg.rotation_euler=(math.radians(88),0,math.radians(-15)); md=tg.modifiers.new('t','SOLIDIFY'); md.thickness=.004; tg.data.materials.append(M_TAG); keep(tg)
if not NOPIN: build()
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bgn=w.node_tree.nodes['Background']
if VIEW=='emblem':
    bpy.ops.object.empty_add(); rig=bpy.context.object
    for o in objs: o.parent=rig
    rig.rotation_euler=(math.radians(-40),0,math.radians(-30))   # tipped back onto its wheels, like it's being pulled
    rig.location=(0,0,.14)
    bpy.ops.mesh.primitive_circle_add(radius=.55,fill_type='NGON',location=(0,.15,0)); bpy.context.object.is_shadow_catcher=True
    area((-2,-2.5,3),(0,0,.8),(1,.95,.88),300,1.5); area((2.5,1.5,1.5),(0,0,.9),(.6,.75,1),160,1); area((0,-4,1),(0,0,.8),(1,1,1),20,3)
    bgn.inputs[0].default_value=(.06,.06,.07,1)
    co.location=(-4.8,-.7,1.3); cam.lens=40; tgt=(0,.45,.8)
else:
    # baggage carousel: overlapping steel slats running along X, a brushed steel lip, dark wall with a strip light
    def steel(nt,b):
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=300; mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,60,1)
        tc=nt.nodes.new('ShaderNodeTexCoord'); L(nt,tc.outputs['Object'],mp.inputs[0]); L(nt,mp.outputs[0],n.inputs[0])
        b.inputs['Base Color'].default_value=(.62,.63,.65,1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.35
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.08; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
    M_ST=mat('steel',steel); M_WALL=mat('wall',solid((.07,.075,.085),.8)); M_RUBB=mat('rubb',solid((.015,.015,.015),.5))
    for i in range(-40,20):
        x=i*.14; box((x,-.05,.2),(.15,.62,.012),M_ST,.004).rotation_euler=(0,math.radians(-6),0)
    box((-3,-.42,.16),(14,.05,.12),M_ST,.01); box((-3,.32,.22),(14,.12,.2),M_RUBB,.02)   # front lip, back rubber skirt
    box((-3,-.6,.05),(14,.3,.1),M_WALL,.01)
    box((-3,1.2,1.2),(14,.05,2.4),M_WALL,0); box((-3,1.17,.95),(14,.02,.03),mat('strip',lambda nt,b:(b.inputs['Emission Color'].__setattr__('default_value',(1,.92,.75,1)),b.inputs['Emission Strength'].__setattr__('default_value',12))),0)
    if not NOPIN:   # lay the suitcase-pin on its side on the belt at the right end, handle trailing, tag up
        bpy.ops.object.empty_add(); rig=bpy.context.object
        for o in objs:
            if o.parent is None and o.name.split('.')[0] not in('steel',) and o.location.z>-1: pass
        for o in objs[:14]: o.parent=rig
        for o in objs[11:14]: o.hide_render=True     # no tag on the belt: it would stick up in the air
        rig.rotation_euler=(math.radians(-90),0,math.radians(112)); rig.scale=(.78,.78,.78); rig.location=(.5,.0,.21+.17)
    area((-4,-2.5,2.4),(-2,0,.3),(1,.93,.85),500,2.5); area((2,-2,1.4),(1.2,0,.4),(.7,.8,1),160,1.2)
    bgn.inputs[0].default_value=(.02,.02,.025,1)
    cam.type='ORTHO'; cam.ortho_scale=6.6; co.location=(-2.1,-6,1.75); tgt=(-2.1,0,.62)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.update()
if os.environ.get('DBG'):
    for o in objs: print('DBG',o.name,tuple(round(v,2) for v in o.matrix_world.translation))
    sys.exit()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
