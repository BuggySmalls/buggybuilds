# "Breakfast of Champions" (monthChamp): the league's championship trophy is a cereal bowl. A polished gold loving cup whose
# bowl is full to the rim with milk and golden cereal rings (a few spilled on the plinth), two looping handles, a gold
# bowling pin as the finial on the... no lid: the pin stands in the cereal like a spoon. Black lacquer plinth with a brass plate.
# Blender Cycles, transparent. Usage: python trophy.py OUT.png [size] [samples]
import bpy, bmesh, addon_utils, sys, math, os, random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
import pinkit
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=sc.render.resolution_y=SZ; sc.render.film_transparent=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def solid(col,rough=.5,metal=0,coat=0,sss=0):
    def f(nt,b):
        b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
        if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.9,.8); b.inputs['Subsurface Scale'].default_value=.05
    return f
def cereal(nt,b):   # toasted ring: golden with darker toasted speckle
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60; n.inputs['Detail'].default_value=6
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.3,.1,.01,1); cr.color_ramp.elements[1].color=(.72,.36,.05,1); L(nt,n.outputs['Fac'],cr.inputs[0])
    L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
M_GOLD=mat('gold',solid((1.0,.72,.28),.16,1)); M_MILK=mat('milk',solid((.95,.94,.9),.12,0,0,.6)); M_CER=mat('cereal',cereal)
M_LAQ=mat('laq',solid((.006,.006,.008),.35,0,.3)); M_BRASS=mat('brass',solid((.8,.6,.25),.3,1))
M_PIN=pinkit.pin_material()
def lathe(prof,name,m,n=96,sub=1):
    bm=bmesh.new(); rings=[[bm.verts.new((r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n),z)) for k in range(n)] for r,z in prof]
    for a,b2 in zip(rings,rings[1:]):
        for k in range(n): bm.faces.new((a[k],a[(k+1)%n],b2[(k+1)%n],b2[k]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if sub: md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=sub
    o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
# plinth
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.17)); pl=bpy.context.object; pl.scale=(1.0,1.0,.34); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
md=pl.modifiers.new('b','BEVEL'); md.width=.02; md.segments=3; pl.data.materials.append(M_LAQ)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-.505,.17)); bp=bpy.context.object; bp.scale=(.6,.012,.16); bp.data.materials.append(M_BRASS); bp.modifiers.new('b','BEVEL').width=.006
# the cup: foot, stem with a knop, then a wide cereal bowl (outside + inside wall), rolled rim
prof=[(0,.34),(.36,.34),(.36,.38),(.3,.42),(.12,.47),(.08,.56),(.12,.62),(.08,.68),(.07,.76),(.16,.8),(.42,.9),(.62,1.06),(.72,1.24),(.75,1.32),(.76,1.35),(.73,1.36),(.70,1.3),(.6,1.12),(.4,.98),(.0,.94)]
cup=lathe(prof,'cup',M_GOLD)
# handles: big loops either side
for sg in(-1,1):
    c=bpy.data.curves.new('h','CURVE'); c.dimensions='3D'; c.bevel_depth=.035; c.bevel_resolution=6; sp=c.splines.new('BEZIER'); sp.bezier_points.add(3)
    pts=[(sg*.68,0,1.22),(sg*1.02,0,1.3),(sg*1.0,0,.95),(sg*.5,0,.9)]
    for bp_,p in zip(sp.bezier_points,pts): bp_.co=p; bp_.handle_left_type=bp_.handle_right_type='AUTO'
    o=bpy.data.objects.new('h',c); bpy.context.collection.objects.link(o); o.data.materials.append(M_GOLD)
# milk surface just under the rim
bpy.ops.mesh.primitive_circle_add(vertices=96,radius=.705,fill_type='NGON',location=(0,0,1.29)); mk=bpy.context.object; mk.data.materials.append(M_MILK)
# cereal rings floating, heaped a little in the middle
R=random.Random(3)
def ring(loc,rot):
    bpy.ops.mesh.primitive_torus_add(major_radius=.055,minor_radius=.026,major_segments=24,minor_segments=10,location=loc,rotation=rot); o=bpy.context.object; o.data.materials.append(M_CER); bpy.ops.object.shade_smooth()
for _ in range(70):
    a=R.uniform(0,2*math.pi); r=.64*math.sqrt(R.random()); h=1.3+.06*max(0,1-r/.5)+R.uniform(0,.02)
    ring((r*math.cos(a),r*math.sin(a),h),(R.uniform(-.5,.5),R.uniform(-.5,.5),R.uniform(0,3)))
for loc in((.55,-.62,.36),(.3,-.75,.355),(-.7,-.55,.36)):   # spilled on the plinth
    ring(loc,(R.uniform(-.2,.2),R.uniform(-.2,.2),R.uniform(0,3)))
# the gold pin standing in the cereal like a spoon, leaning on the rim
p=pinkit.make_pin(M_PIN,U=.075); p.location=(.16,.18,1.0); p.rotation_euler=(math.radians(-6),math.radians(12),0)
bpy.ops.mesh.primitive_circle_add(radius=1.6,fill_type='NGON'); bpy.context.object.is_shadow_catcher=True
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-2.4,-2.6,3.6),(0,0,1),(1,.93,.82),420,1.4); area((2.8,1.5,2.4),(0,0,1.1),(.65,.75,1),220,1.2); area((0,-4,1.2),(0,0,.9),(1,1,1),40,4); area((0,2.5,3),(0,0,1.3),(1,.9,.7),120,2)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.2,.18,.16,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
co.location=(-.4,-4.6,2.6); cam.lens=58; tgt=(0,0,.88); co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
