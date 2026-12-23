# "Just the Tip" (#73): a full 10-pin rack on the maple pin deck, every pin standing except the head pin, which got just
# barely touched and leans back a few degrees. Blender Cycles.
# view=emblem: 3/4 from the foul-line side, transparent. view=banner: straight on from the lane, the black masking unit
# overhead, deck lights; with layer=1 the rack sits at the right end (bg render has no rack).
# Usage: python rack.py OUT.png [size] [samples] [view] [layer]
import bpy, addon_utils, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'; LAYER=len(sys.argv)>5
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
import pinkit
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def maple(nt,b):
    w=nt.nodes.new('ShaderNodeTexWave'); w.wave_type='BANDS'; w.bands_direction='X'; w.wave_profile='SAW'; w.inputs['Scale'].default_value=40 if VIEW=='emblem' else 280; w.inputs['Distortion'].default_value=0
    g=nt.nodes.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=3; g.inputs['Detail'].default_value=8
    mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(30,1.2,1); tc=nt.nodes.new('ShaderNodeTexCoord'); L(nt,tc.outputs['Object'],mp.inputs[0]); L(nt,mp.outputs[0],g.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.5,.3,.13,1); cr.color_ramp.elements[1].color=(.8,.56,.3,1); L(nt,g.outputs['Fac'],cr.inputs[0])
    gr=nt.nodes.new('ShaderNodeMath'); gr.operation='GREATER_THAN'; L(nt,w.outputs['Fac'],gr.inputs[0]); gr.inputs[1].default_value=.97
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,gr.outputs[0],mx.inputs[0]); L(nt,cr.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.2,.09,.03,1)
    L(nt,mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.18; b.inputs['Coat Weight'].default_value=1
def solid(col,rough=.5,em=0):
    def f(nt,b):
        b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
        if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    return f
M_PIN=pinkit.pin_material()
S=1.2   # 12 inches between pin centers
spots=[]
for row in range(4):
    for k in range(row+1): spots.append(((k-row/2)*S,row*S*.866))
def rack():
    for i,(x,y) in enumerate(spots):
        o=pinkit.make_pin(M_PIN,name=f'pin{i}')
        o.location=(x,y,0)
        if i==0: o.rotation_euler=(math.radians(-4),math.radians(15),0); o.location.x-=.12   # the head pin, tipped over just a touch
if VIEW=='emblem' or LAYER: rack()
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,1.6,0)); d=bpy.context.object; d.scale=(5.4 if VIEW=='emblem' else 30,5.2,1); d.data.materials.append(mat('maple',maple))
if VIEW=='emblem':
    d.scale=(4.6,4.3,1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    md=d.modifiers.new('t','SOLIDIFY'); md.thickness=.12; md=d.modifiers.new('b','BEVEL'); md.width=.03
else:
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-1.2,3.9)); mu=bpy.context.object; mu.scale=(40,.3,1.4); mu.data.materials.append(mat('mask',solid((.012,.012,.016),.6)))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,4.4,1.5)); bk=bpy.context.object; bk.scale=(40,.2,4); bk.data.materials.append(mat('pit',solid((.008,.008,.01),.9)))
    for k in range(-6,2):   # dividers between lanes: kickbacks in dark wood, 4.4 apart so none cuts the rack
        bpy.ops.mesh.primitive_cube_add(size=1,location=(k*4.4+2.2,1.6,.7)); kb=bpy.context.object; kb.scale=(.08,5.2,1.4); kb.data.materials.append(mat('kick',solid((.05,.03,.02),.4)))
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.04,.04,.05,1)
if VIEW=='emblem':
    area((-3,-4,5),(0,1.5,.6),(1,.94,.86),700,2); area((4,3,2.5),(0,1.5,.8),(.6,.75,1),260,1.5); area((0,-6,1.2),(0,1,.7),(1,1,1),60,4)
    co.location=(-1.0,-6.8,3.6); cam.lens=60; tgt=(0,1.6,.6)
else:
    area((0,-.6,2.6),(0,1.5,0),(1,.95,.85),900,4)   # deck lights under the masking unit
    ld=bpy.data.lights.new('strip','AREA'); ld.shape='RECTANGLE'; ld.size=24; ld.size_y=1; ld.energy=900; ld.color=(1,.92,.8); o=bpy.data.objects.new('strip',ld); bpy.context.collection.objects.link(o); o.location=(-12,-.3,2.6); o.rotation_euler=(math.radians(-30),0,0); o.visible_camera=False
    area((0,-6,1),(0,1,.8),(1,1,1),30,6)
    cam.type='ORTHO'; cam.ortho_scale=17.6; co.location=(-6.25,-12,4.2); tgt=(-6.25,1.6,1.05)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
