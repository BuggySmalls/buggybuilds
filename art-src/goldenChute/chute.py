# Banner layer for "Golden Parachute" (#36): a gold silk canopy with 12 gores, lines down to a plain bowling pin hanging
# from the harness point, drifting at an angle. Lit by a low sunset. Blender Cycles, transparent.
# Usage: python chute.py OUT.png [size] [samples]
import bpy, bmesh, addon_utils, sys, math
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 600; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=int(SZ*.8); sc.render.resolution_y=SZ; sc.render.film_transparent=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def gold(nt,b):
    b.inputs['Base Color'].default_value=(1.0,.78,.28,1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.34
    b.inputs['Anisotropic'].default_value=.5
    n=nt.nodes.new('ShaderNodeTexWave'); n.inputs['Scale'].default_value=40; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.05; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
def pinmat(nt,b):
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'; W=(.88,.86,.82,1); R=(.62,.02,.03,1)
    r.elements[0].position=0; r.elements[0].color=W; r.elements[1].position=.665; r.elements[1].color=R
    for p_,c_ in((.705,W),(.72,R),(.765,W)): e=r.elements.new(p_); e.color=c_
    m=nt.nodes.new('ShaderNodeMath'); m.operation='DIVIDE'; L(nt,sp.outputs[2],m.inputs[0]); m.inputs[1].default_value=1.5
    L(nt,m.outputs[0],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.2; b.inputs['Coat Weight'].default_value=.6
def cord(nt,b): b.inputs['Base Color'].default_value=(.75,.68,.5,1); b.inputs['Roughness'].default_value=.7
M_GOLD=mat('gold',gold); M_PIN=mat('pin',pinmat); M_CORD=mat('cord',cord)
# canopy: a flattened dome, scalloped between 12 gores, with a vent hole at the top
G=12; R0=1.6; bm=bmesh.new(); NU,NV=G*16,40; rings=[]
for j in range(NV+1):
    v=.06+.94*j/NV; th=v*math.pi*.5   # 0 at the vent, pi/2 at the skirt
    ring=[]
    for i in range(NU):
        ph=2*math.pi*i/NU; g=abs(math.sin(ph*G/2))       # 0 at each seam
        r=R0*math.sin(th)*(1+.06*g*math.sin(th)); z=.95*R0*math.cos(th)*(1+.05*g)
        ring.append(bm.verts.new((r*math.cos(ph),r*math.sin(ph),z)))
    rings.append(ring)
for a,b2 in zip(rings,rings[1:]):
    for i in range(NU): bm.faces.new((a[i],a[(i+1)%NU],b2[(i+1)%NU],b2[i]))
me=bpy.data.meshes.new('canopy'); bm.to_mesh(me); can=bpy.data.objects.new('canopy',me); bpy.context.collection.objects.link(can)
md=can.modifiers.new('t','SOLIDIFY'); md.thickness=.01; can.data.materials.append(M_GOLD); [setattr(p,'use_smooth',True) for p in me.polygons]
# pin hanging below: harness point, lines from every seam on the skirt
U=.1; P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
bm=bmesh.new(); N=48; prof=[]
for i in range(len(P)-1):
    (h0,r0),(h1,r1)=P[i],P[i+1]
    for t in range(5): prof.append((h0+(h1-h0)*t/5,r0+(r1-r0)*t/5))
prof+=[P[-1],(0,0)]
rr=[[bm.verts.new((r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N),h*U)) for k in range(N)] for h,r in prof]
for a,b2 in zip(rr,rr[1:]):
    for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
me=bpy.data.meshes.new('pin'); bm.to_mesh(me); pin=bpy.data.objects.new('pin',me); bpy.context.collection.objects.link(pin)
pin.modifiers.new('s','SUBSURF'); pin.data.materials.append(M_PIN); [setattr(p,'use_smooth',True) for p in me.polygons]
HZ=-2.0; pin.location=(0,0,HZ-1.5+.02)
harness=Vector((0,0,HZ+.05))
for i in range(G):
    ph=2*math.pi*i/G; top=Vector((R0*math.cos(ph),R0*math.sin(ph),0))
    d=harness-top; c=bpy.data.curves.new('l','CURVE'); c.dimensions='3D'; c.bevel_depth=.006; sp=c.splines.new('POLY'); sp.points.add(1)
    sp.points[0].co=(*top,1); sp.points[1].co=(*harness,1); o=bpy.data.objects.new('l',c); bpy.context.collection.objects.link(o); o.data.materials.append(M_CORD)
# a strap ring around the pin's neck where the lines meet
bpy.ops.mesh.primitive_torus_add(major_radius=.1,minor_radius=.018,location=(0,0,HZ-.05)); bpy.context.object.data.materials.append(M_CORD)
# drift: tilt the whole rig
bpy.ops.object.empty_add(location=(0,0,0)); rig=bpy.context.object
for o in bpy.data.objects:
    if o.type in('MESH','CURVE'): o.parent=rig
rig.rotation_euler=(math.radians(8),math.radians(-14),0)
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-5,-3,0),(0,0,-.5),(1,.78,.5),800,2)     # low sunset from the left
area((3,-4,4),(0,0,0),(.45,.6,1),300,4)          # cool sky from above right
area((0,-6,-3),(0,0,-1),(1,.8,.6),80,4)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.38,.32,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
co.location=(0,-11,-1.9); cam.lens=55; tgt=(0,0,-.95); co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
