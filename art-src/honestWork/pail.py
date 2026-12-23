# Emblem "Honest Day's Work" (#53): a dented black steel lunch pail (domed lid, wire handle, latches), lid open, and a thermos
# shaped like a bowling pin standing beside it with its red cup-cap. Worn paint, scuffs. Blender Cycles, transparent.
# Usage: python pail.py OUT.png [size] [samples]
import bpy, bmesh, addon_utils, sys, math, random
from mathutils import Vector, noise
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=sc.render.resolution_y=SZ; sc.render.film_transparent=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def worn(base,metal_show=.55):
    def f(nt,b):   # enamel paint worn through to steel on the edges and in scuffs
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=4; n.inputs['Detail'].default_value=14; n.inputs['Roughness'].default_value=.7
        cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=metal_show; cr.color_ramp.elements[1].position=metal_show+.04
        geo=nt.nodes.new('ShaderNodeNewGeometry'); pr=nt.nodes.new('ShaderNodeMapRange'); L(nt,geo.outputs['Pointiness'],pr.inputs[0]); pr.inputs[1].default_value=.5; pr.inputs[2].default_value=.56; pr.inputs[3].default_value=0; pr.inputs[4].default_value=.22
        ad=nt.nodes.new('ShaderNodeMath'); ad.operation='ADD'; L(nt,n.outputs['Fac'],ad.inputs[0]); L(nt,pr.outputs[0],ad.inputs[1])
        L(nt,ad.outputs[0],cr.inputs[0])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,cr.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(*base,1); mx.inputs[7].default_value=(.55,.55,.56,1)
        L(nt,mx.outputs[2],b.inputs['Base Color']); L(nt,cr.outputs[0],b.inputs['Metallic'])
        rr=nt.nodes.new('ShaderNodeMapRange'); L(nt,cr.outputs[0],rr.inputs[0]); rr.inputs[3].default_value=.45; rr.inputs[4].default_value=.3; L(nt,rr.outputs[0],b.inputs['Roughness'])
        s2=nt.nodes.new('ShaderNodeTexNoise'); s2.inputs['Scale'].default_value=120; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.08; L(nt,s2.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
    return f
def pinmat(nt,b):
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'; W=(.86,.83,.76,1); R=(.6,.03,.03,1)
    r.elements[0].position=0; r.elements[0].color=W; r.elements[1].position=.665; r.elements[1].color=R
    for p_,c_ in((.705,W),(.72,R),(.765,W)): e=r.elements.new(p_); e.color=c_
    m=nt.nodes.new('ShaderNodeMath'); m.operation='DIVIDE'; L(nt,sp.outputs[2],m.inputs[0]); m.inputs[1].default_value=15*.068
    L(nt,m.outputs[0],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.32; b.inputs['Coat Weight'].default_value=.3
def solid(col,rough=.5,metal=0):
    def f(nt,b): b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    return f
M_PAIL=mat('pail',worn((.03,.045,.035),.8)); M_STEEL=mat('steel',solid((.7,.7,.72),.3,1)); M_PIN=mat('pin',pinmat); M_CAP=mat('cap',worn((.55,.03,.03),.62)); M_IN=mat('in',solid((.45,.45,.46),.45,1))
def dent(o,cx,cz,r,depth):
    for v in o.data.vertices:
        d=math.hypot(v.co.x-cx,v.co.z-cz)
        if d<r and v.co.y<0: v.co.y+=depth*(1-(d/r)**2)**2
# the pail: a box body (front faces -Y), a half-cylinder domed lid hinged at the back, swung open
W_,D_,H_=1.2,.62,.6
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,H_/2)); body=bpy.context.object; body.scale=(W_,D_,H_); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.subdivide(number_cuts=24); bpy.ops.object.mode_set(mode='OBJECT')
# open top: delete the top face region
bm=bmesh.new(); bm.from_mesh(body.data); top=[f for f in bm.faces if f.normal.z>.9 and f.calc_center_median().z>H_-.01]; bmesh.ops.delete(bm,geom=top,context='FACES'); bm.to_mesh(body.data)
dent(body,-.24,.34,.15,.07); dent(body,.3,.16,.1,.045)
md=body.modifiers.new('t','SOLIDIFY'); md.thickness=.018; md=body.modifiers.new('b','BEVEL'); md.width=.02; md.segments=3; md.limit_method='ANGLE'
body.data.materials.append(M_PAIL); bpy.ops.object.shade_smooth()
# ribs pressed along the front
for x in(-.42,.42):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-D_/2-.006,H_/2)); o=bpy.context.object; o.scale=(.05,.012,H_*.8); o.data.materials.append(M_PAIL)
# lid: half cylinder along X, hinged at the back top edge, opened ~110 deg
bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=D_/2,depth=W_,location=(0,0,0),rotation=(0,math.pi/2,0)); lid=bpy.context.object
bm=bmesh.new(); bm.from_mesh(lid.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x>1e-4],context='VERTS'); bm.to_mesh(lid.data)
md=lid.modifiers.new('t','SOLIDIFY'); md.thickness=.018; lid.data.materials.append(M_PAIL); bpy.ops.object.shade_smooth()
bpy.ops.object.empty_add(location=(0,D_/2,H_)); hinge=bpy.context.object; lid.parent=hinge; lid.location=(0,-D_/2,0)
hinge.rotation_euler=(0,0,0)   # closed
# thermos rack inside the lid: two wire clips
# wire handle on the lid (bail) and latches on the front
cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.012; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(2)
for bp,p in zip(sp.bezier_points,((-.3,0,H_+D_/2-.01),(0,0,H_+D_/2+.2),(.3,0,H_+D_/2-.01))): bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'
h=bpy.data.objects.new('handle',cu); bpy.context.collection.objects.link(h); h.data.materials.append(M_STEEL)
for x in(-.33,.33):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-D_/2-.02,H_-.05)); o=bpy.context.object; o.scale=(.07,.02,.1); o.data.materials.append(M_STEEL)
    md=o.modifiers.new('b','BEVEL'); md.width=.008
# the thermos: a bowling pin, clipped inside the open lid like a real one, with a red cup for a cap, standing at the right
U=.068; P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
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
pin.location=(.95,-.18,0)
# cup-cap: a red tapered cup over the head
bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=1.3*U+.012,radius2=1.05*U+.012,depth=2.0*U,location=(.95,-.18,14.2*U)); cap=bpy.context.object; cap.data.materials.append(M_CAP)
md=cap.modifiers.new('b','BEVEL'); md.width=.01; md.segments=3; bpy.ops.object.shade_smooth()
# shadow catcher
bpy.ops.mesh.primitive_circle_add(radius=1.0,fill_type='NGON',location=(.2,0,0)); bpy.context.object.is_shadow_catcher=True
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-2.5,-2.5,3),(0,0,.4),(1,.9,.75),380,1.5); area((2.5,1.6,1.8),(0,0,.5),(.6,.75,1),180,1); area((0,-4,1),(0,0,.4),(1,1,1),25,3)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.08,.08,.09,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
co.location=(-1.5,-4.3,2.0); cam.lens=56; tgt=(.2,0,.55); co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
