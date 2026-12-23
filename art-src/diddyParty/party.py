# Banner for "Diddy Party!": a dim lounge after hours. Tufted velvet banquette along the back wall, magenta and amber
# light pooling low, a slow haze, a glossy black floor. At the right end a low table crowded with generic, unbranded baby
# oil bottles, a few tipped over and leaking across the tabletop. No people. bg = room only (stretches); layer=1 adds the table.
# Usage: python party.py OUT.png [samples] [layer]
import bpy, bmesh, sys, math, os, random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S
OUT=sys.argv[1]; SMP=int(sys.argv[2]) if len(sys.argv)>2 else 64; LAYER=len(sys.argv)>3
LABEL=os.path.join(os.path.dirname(os.path.abspath(__file__)),'label.png')
sc=S.setup(1440,SMP); sc.render.resolution_y=264; sc.render.film_transparent=False
L=lambda nt,a,b: nt.links.new(a,b)
def velvet(nt,b):
    b.inputs['Base Color'].default_value=(.045,.003,.016,1); b.inputs['Roughness'].default_value=.8; b.inputs['Sheen Weight'].default_value=1; b.inputs['Sheen Tint'].default_value=(1,.35,.6,1)
def floor(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3
    b.inputs['Base Color'].default_value=(.008,.006,.01,1); b.inputs['Roughness'].default_value=.08
    rr=nt.nodes.new('ShaderNodeMapRange'); L(nt,n.outputs['Fac'],rr.inputs[0]); rr.inputs[3].default_value=.04; rr.inputs[4].default_value=.2; L(nt,rr.outputs[0],b.inputs['Roughness'])
def wall(nt,b): b.inputs['Base Color'].default_value=(.02,.012,.02,1); b.inputs['Roughness'].default_value=.6
def plastic(nt,b): b.inputs['Base Color'].default_value=(.97,.97,1,1); b.inputs['Transmission Weight'].default_value=1; b.inputs['Roughness'].default_value=.04; b.inputs['IOR'].default_value=1.49
def oil(nt,b): b.inputs['Base Color'].default_value=(1,.72,.8,1); b.inputs['Transmission Weight'].default_value=1; b.inputs['Roughness'].default_value=.02; b.inputs['IOR'].default_value=1.47
def label(nt,b):
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(LABEL); L(nt,t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.35
def brass(nt,b): b.inputs['Base Color'].default_value=(.8,.58,.25,1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.25
def marble(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=4; n.inputs['Distortion'].default_value=8; n.inputs['Detail'].default_value=10
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.48; e[0].color=(.01,.01,.012,1); e[1].position=.52; e[1].color=(.5,.42,.3,1); L(nt,n.outputs['Fac'],cr.inputs[0])
    L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.06
M=lambda n,f: S.mat(n,f)
M_VEL,M_FL,M_WALL,M_PL,M_OIL,M_LAB,M_CAP,M_BR,M_MAR=M('vel',velvet),M('fl',floor),M('wall',wall),M('pl',plastic),M('oil',oil),M('lab',label),M('cap',S.solid((.95,.95,.96),.3)),M('br',brass),M('mar',marble)
def box(loc,dim,m,bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=4
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
# room
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,0)); bpy.context.object.data.materials.append(M_FL)
box((0,3.2,3),(60,.2,6),M_WALL,0)
# tufted velvet banquette: a long seat + a back made of buttoned pillows
box((0,2.6,.25),(40,1.0,.5),M_VEL,.08)
for i in range(-40,41):
    x=i*.62; p=box((x,2.95,.95),(.6,.3,.9),M_VEL,.12); p.modifiers.new('s','SUBSURF').levels=2
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.03,location=(x+.31,2.78,.95)); bpy.context.object.data.materials.append(M_BR)
# brass rail with a few dim globe sconces along the wall
box((0,3.08,1.55),(40,.04,.04),M_BR,.01)
for x in range(-17,20,5):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.12,location=(x,2.95,1.85)); g=bpy.context.object; g.data.materials.append(M('glow',S.solid((1,.55,.25),.5,0,0,0,14)))
if LAYER:   # the table and the bottles
    t=box((5.2,.7,.42),(2.4,1.2,.08),M_MAR,.02)
    for x in(4.3,6.1):
        bpy.ops.mesh.primitive_cylinder_add(radius=.04,depth=.4,location=(x,.7,.2)); bpy.context.object.data.materials.append(M_BR)
    def lathe(prof,name,m,n=48,sy=1):
        bm=bmesh.new(); rings=[[bm.verts.new((r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n),z)) for k in range(n)] for r,z in prof]
        for a,b2 in zip(rings,rings[1:]):
            for k in range(n): bm.faces.new((a[k],a[(k+1)%n],b2[(k+1)%n],b2[k]))
        me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
        o.modifiers.new('s','SUBSURF').render_levels=1; o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in me.polygons]; o.scale=(1,sy,1); return o
    def bottle(loc,rot=(0,0,0),s=.22):
        bpy.ops.object.empty_add(location=loc); e=bpy.context.object; e.rotation_euler=rot; e.scale=(s,s,s)
        parts=[lathe([(0,0),(.36,0),(.4,.03),(.4,1.05),(.36,1.22),(.2,1.36),(.12,1.4),(.12,1.48)],'b',M_PL,sy=.62),lathe([(0,.015),(.385,.015),(.385,1.0),(.33,1.12),(0,1.12)],'o',M_OIL,sy=.6),
               lathe([(.405,.25),(.405,.85)],'l',M_LAB,sy=.63),lathe([(0,1.46),(.15,1.46),(.15,1.66),(.13,1.7),(0,1.71)],'c',M_CAP)]
        lab=parts[2]; me=lab.data; uv=me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                v=me.vertices[me.loops[li].vertex_index].co; a=math.atan2(v.x,-v.y); uv.data[li].uv=((a/math.pi)*.9+.5,(v.z-.25)/.6)
        for p in parts: p.parent=e
    R=random.Random(9)
    for k in range(22):
        x=R.uniform(4.2,6.2); y=R.uniform(.25,1.15); tip=R.random()<.18
        bottle((x,y,.46+(.07 if tip else 0)),(math.radians(90) if tip else 0,0,R.uniform(0,6.28)),.2)
    # oil spreading across the tabletop and dripping off the front edge
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.7,depth=.004,location=(5.1,.5,.462)); p=bpy.context.object; p.scale=(1.3,.5,1); p.data.materials.append(M_OIL)
# lights: magenta from the left low, amber from the right, cool top rim; haze
S.area((-7,-1.5,.6),(-4,2.6,.5),(1,.12,.5),260,2.5)
S.area((7.5,-1.6,1.2),(5,.8,.5),(1,.55,.22),200,1.2)
S.area((5.2,.3,3.0),(5.2,.7,.4),(1,.82,.9),160,.8)
S.area((-2,-1,4),(-2,2.5,.6),(.5,.3,.9),18,8)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.004,.002,.006,1)
vol=w.node_tree.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value=.05; vol.inputs['Color'].default_value=(1,.8,.9,1)
w.node_tree.links.new(vol.outputs[0],w.node_tree.nodes['World Output'].inputs['Volume'])
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
cam.lens=30; co.location=(1.9,-5.0,1.15); tgt=Vector((1.9,1.6,.7)); co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit='HORIZONTAL'
S.render(OUT)
