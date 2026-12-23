# Emblem for "Identical Triplets, Separate Lawyers" (Nick's idea, Dec 23 2026): three identical bowling pins in a triangle,
# each pointing at the next one. Plain pins (no costumes, no faces), glossy lacquer, one arm each. Blender Cycles.
# Usage: python pointing.py OUT.png [size] [samples] [view]   view=emblem (triangle, 3/4 from above) | lineup (three in a row, straight on)
import bpy, bmesh, addon_utils, sys, math
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else int(SZ*1.5); sc.render.resolution_y=SZ; sc.render.film_transparent=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
U=.1; P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def rad(h):
    for (h0,r0),(h1,r1) in zip(P,P[1:]):
        if h1<=h<=h0: return r1+(r0-r1)*(h-h1)/max(h0-h1,1e-6)
    return 0
def pinmat(nt,b):   # white lacquer, two red neck stripes (object Z = height)
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'
    W=(.88,.86,.82,1); R=(.62,.02,.03,1)
    r.elements[0].position=0; r.elements[0].color=W; r.elements[1].position=.665; r.elements[1].color=R
    for p_,c_ in((.705,W),(.72,R),(.765,W)): e=r.elements.new(p_); e.color=c_
    m=nt.nodes.new('ShaderNodeMath'); m.operation='DIVIDE'; L(nt,sp.outputs[2],m.inputs[0]); m.inputs[1].default_value=1.5
    L(nt,m.outputs[0],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.18; b.inputs['Coat Weight'].default_value=.7
def white(nt,b): b.inputs['Base Color'].default_value=(.88,.86,.82,1); b.inputs['Roughness'].default_value=.18; b.inputs['Coat Weight'].default_value=.7
M_PIN=mat('pin',pinmat); M_ARM=mat('arm',white)
def make_pin(name):
    bm=bmesh.new(); N=64; prof=[]
    for i in range(len(P)-1):
        (h0,r0),(h1,r1)=P[i],P[i+1]
        for t in range(6): prof.append((h0+(h1-h0)*t/6,r0+(r1-r0)*t/6))
    prof+= [P[-1],(0,0)]
    rings=[[bm.verts.new((r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N),h*U)) for k in range(N)] for h,r in prof]
    for a,b2 in zip(rings,rings[1:]):
        for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1; o.data.materials.append(M_PIN); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
def tube(pts,r0,r1,name):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=6; cu.use_fill_caps=True; cu.resolution_u=16
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for i,(bp,p) in enumerate(zip(sp.bezier_points,pts)):
        bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'; bp.radius=r0+(r1-r0)*i/(len(pts)-1)
    o=bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(o); o.data.materials.append(M_ARM); return o
def ball(c,r):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=c,segments=32,ring_count=16); o=bpy.context.object; o.data.materials.append(M_ARM); bpy.ops.object.shade_smooth(); return o
def point(base,target,side=1,H=7.4,lift=0.,reach=1.):
    """an arm from the pin's belly toward the target pin: shoulder, elbow, a fist, one finger out"""
    d=(Vector(target)-Vector(base)); d.z=0; d.normalize(); s=Vector((-d.y,d.x,0))
    if s.dot(Vector((0,-1,0)))<0: s=-s   # shoulder on the side facing the viewer, so every arm shows
    sh=Vector(base)+d*(rad(H)*U*.5)+s*(rad(H)*U*.75)+Vector((0,0,H*U))
    el=sh+d*.17*reach+s*.05+Vector((0,0,.035+lift*.5)); wr=el+d*.17*reach+Vector((0,0,.045+lift))
    tube([sh,el,wr],.046,.038,'arm'); fist=wr+d*.04; ball(fist,.062)
    tip=fist+d*.16+Vector((0,0,.015+lift*.35)); tube([fist+d*.03,tip],.022,.019,'finger'); ball(tip,.02)
    th=fist+Vector((0,0,.06))+d*.015; tube([fist,th],.02,.018,'thumb'); ball(th,.018)
CEN=(0,0,0)
if VIEW=='emblem':
    spots=[(-.8,-.12,0),(0,.42,0),(.8,-.12,0)]; tg=[1,0,1]   # the meme's loose row: the two outside pins point at the middle one, the middle one points back at the left
    for i,p in enumerate(spots):
        o=make_pin(f'pin{i}'); o.location=p; point(p,spots[tg[i]],H=(8.6,9.4,7.6)[i],lift=(.0,.1,.03)[i],reach=(.62,.6,.72)[i])
else:
    spots=[(-.82,0,0),(0,0,0),(.82,0,0)]; tg=[1,0,1]
    for i,p in enumerate(spots):
        o=make_pin(f'pin{i}'); o.location=p; point(p,spots[tg[i]],H=(8.6,9.4,7.6)[i],lift=(.0,.1,.03)[i],reach=(.8,.75,.95)[i])
    bpy.ops.mesh.primitive_plane_add(size=6,location=(0,.55,1.5),rotation=(math.pi/2,0,0)); bpy.context.object.is_shadow_catcher=True   # the lineup wall catches their shadows
# a slab of lane under them: maple boards, clear coat
def maple(nt,b):
    w=nt.nodes.new('ShaderNodeTexWave'); w.wave_type='BANDS'; w.bands_direction='X'; w.wave_profile='SAW'; w.inputs['Scale'].default_value=7; w.inputs['Distortion'].default_value=0
    g=nt.nodes.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=3; g.inputs['Detail'].default_value=8
    mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(30,1.2,1); tc=nt.nodes.new('ShaderNodeTexCoord'); L(nt,tc.outputs['Object'],mp.inputs[0]); L(nt,mp.outputs[0],g.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.5,.28,.11,1); cr.color_ramp.elements[1].color=(.78,.52,.26,1); L(nt,g.outputs['Fac'],cr.inputs[0])
    gr=nt.nodes.new('ShaderNodeMath'); gr.operation='GREATER_THAN'; L(nt,w.outputs['Fac'],gr.inputs[0]); gr.inputs[1].default_value=.965
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,gr.outputs[0],mx.inputs[0]); L(nt,cr.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.18,.08,.03,1)
    L(nt,mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.22; b.inputs['Coat Weight'].default_value=1
if VIEW=='emblem':
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=1.32,depth=.1,location=(0,.1,-.05)); sl=bpy.context.object
    md=sl.modifiers.new('b','BEVEL'); md.width=.03; md.segments=4; sl.data.materials.append(mat('maple',maple))
# shadow catcher floor
bpy.ops.mesh.primitive_circle_add(radius=1.6,fill_type='NGON',location=(0,0,-.1 if VIEW=='emblem' else 0)); fl=bpy.context.object; fl.is_shadow_catcher=True
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-1.2,-1.8,4.2),(0,0,.6),(1,.92,.82),300,1.2)      # warm key
area((2.6,1.8,1.6),(0,0,.8),(.55,.7,1),140,1)         # cool rim
area((0,-4,.8),(0,0,.6),(1,1,1),15,3)                 # soft fill
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.05,.06,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
if VIEW=='emblem': co.location=(0,-4.9,2.5); cam.lens=58; tgt=(0,.05,.58)
else: co.location=(0,-7,.95); cam.lens=62; tgt=(0,0,.8)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
