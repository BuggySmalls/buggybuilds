# "Balls Deep in Debt" (#61). Blender Cycles.
# view=emblem: a glossy marbled bowling ball, a manila toe tag tied through the ring finger hole with string, the tag stamped IOU.
# view=banner: a pawn-shop counter at night: glass case edge, dark back wall lit red by a neon PAWN sign (left), and with
#   layer=1 the ball sitting on the counter at the right end with its pawn ticket. bg = without the ball (stretches).
# Usage: python ball.py OUT.png [size] [samples] [view] [layer]
import bpy, bmesh, addon_utils, sys, math, os
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'; LAYER=len(sys.argv)>5
TAGIMG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'tag.png')
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def marble(nt,b):   # swirled reactive-resin ball: deep purple with magenta and black veins, clear coat
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=8; n.inputs['Distortion'].default_value=6
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.35; e[0].color=(.02,.005,.03,1); e[1].position=.62; e[1].color=(.26,.02,.22,1)
    x=e.new(.5); x.color=(.07,.01,.13,1); L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.18; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03
def tag(nt,b):
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(TAGIMG); L(nt,t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8
def solid(col,rough=.5,metal=0,em=0):
    def f(nt,b):
        b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
        if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    return f
M_BALL=mat('ball',marble); M_HOLE=mat('hole',solid((.01,.005,.01),.7)); M_TAG=mat('tag',tag); M_STR=mat('str',solid((.75,.7,.6),.9))
R=.55
def make_ball(loc,rot):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=R,segments=96,ring_count=48,location=(0,0,0)); b=bpy.context.object; b.data.materials.append(M_BALL); bpy.ops.object.shade_smooth()
    holes=[]
    for (u,v,r) in((-.13,.22,.07),(.13,.22,.07),(0,-.08,.085)):   # two finger holes, one thumb hole, on the camera-facing side
        d=Vector((u,-1,v)).normalized(); bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=.6,location=d*R,rotation=d.to_track_quat('Z','Y').to_euler()); h=bpy.context.object; h.hide_render=True; holes.append((h,d,r))
        md=b.modifiers.new('h','BOOLEAN'); md.object=h; md.operation='DIFFERENCE'
    bpy.ops.object.empty_add(location=loc); rig=bpy.context.object; b.parent=rig
    for h,_,_ in holes: h.parent=rig
    rig.rotation_euler=rot; return rig,b,holes
def tag_on(rig,hole,drop):
    """manila tag on a string through the given hole: a loop, then the tag hanging down by `drop`"""
    h,d,r=hole; p0=d*R*.98; p1=d*(R+.06)+Vector((.05,0,-.02)); tagtop=p1+Vector((.16,-.06,-drop))
    c=bpy.data.curves.new('s','CURVE'); c.dimensions='3D'; c.bevel_depth=.006; sp=c.splines.new('BEZIER'); sp.bezier_points.add(2)
    for bp,p in zip(sp.bezier_points,(p0,p1,tagtop)): bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'
    o=bpy.data.objects.new('s',c); bpy.context.collection.objects.link(o); o.data.materials.append(M_STR); o.parent=rig
    bpy.ops.mesh.primitive_plane_add(size=1); t=bpy.context.object; t.scale=(.2,.38,1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    me=t.data; uv=me.uv_layers.active.data
    for poly in me.polygons:
        for li in poly.loop_indices: v=me.vertices[me.loops[li].vertex_index].co; uv[li].uv=(v.x/.2+.5,v.y/.38+.5)
    t.rotation_euler=(math.radians(90),0,math.radians(-12)); t.location=tagtop+Vector((0,0,-.19)); t.data.materials.append(M_TAG)
    md=t.modifiers.new('t','SOLIDIFY'); md.thickness=.004; t.parent=rig; return t
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.03,.035,1)
if VIEW=='emblem':
    rig,b,holes=make_ball((0,0,R),(0,0,math.radians(-15))); tag_on(rig,holes[1],.08)
    bpy.ops.mesh.primitive_circle_add(radius=.75,fill_type='NGON'); bpy.context.object.is_shadow_catcher=True
    area((-2,-2.2,2.6),(0,0,.5),(1,.92,.85),260,1.2); area((2.2,1,1.2),(0,0,.6),(1,.3,.5),150,.8); area((0,-3,.6),(0,0,.5),(.7,.8,1),25,2)
    co.location=(.4,-3.4,1.35); cam.lens=58; tgt=(.03,0,.48)
else:
    def glass(nt,b): b.inputs['Base Color'].default_value=(.8,.9,.88,1); b.inputs['Transmission Weight'].default_value=1; b.inputs['Roughness'].default_value=.05
    def wall(nt,b):
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=30; cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.05,.045,.04,1); cr.color_ramp.elements[1].color=(.11,.1,.09,1)
        L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-3,.9,1.2)); o=bpy.context.object; o.scale=(14,.1,3); o.data.materials.append(mat('wall',wall))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-3,0,-.04)); o=bpy.context.object; o.scale=(14,1.6,.08); o.data.materials.append(mat('glass',glass))   # glass counter top
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-3,-.81,-.04)); o=bpy.context.object; o.scale=(14,.02,.1); o.data.materials.append(mat('chrome',solid((.8,.8,.82),.15,1)))
    # neon PAWN on the back wall, over where the title sits, plus a smaller BUY SELL LOAN under it
    for txt,size,loc,col,em in((('PAWN',.36,(-4.62,.83,.6),(1,.08,.1),9),('BUY · SELL · LOAN',.1,(-4.62,.83,.36),(.2,.55,1),7)) if LAYER else ()):
        cu=bpy.data.curves.new('t','FONT'); cu.body=txt; cu.size=size; cu.align_x='CENTER'; cu.bevel_depth=.008; cu.extrude=.006
        o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(math.radians(90),0,0); o.data.materials.append(mat('neon',solid(col,.5,0,em)))
    if LAYER:
        rig,b,holes=make_ball((.5,-.1,R*.62),(0,0,math.radians(-25))); tag_on(rig,holes[0],.1); rig.scale=(.62,.62,.62)
    area((1.8,-1.6,1.8),(.6,0,.4),(1,.85,.7),220,.8); area((-4.6,-1.2,1.3),(-4.6,.8,.9),(1,.2,.3),90,2.0); area((-2,-3,2),(-2,0,0),(.5,.6,1),25,4)
    cam.type='ORTHO'; cam.ortho_scale=6.4; co.location=(-2.15,-6,1.45); tgt=(-2.15,0,.55)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
