# "Went All Ten Rounds" (#108): a bowling pin in its corner between rounds: satin robe with a shawl collar and belt, towel over the
# neck, standing on the corner stool, gloves hung on the ropes by their laces. Lit like a 1950s press photo (on-camera flash).
# Rendered in color; photo.py turns it into the grainy black-and-white print. Usage: python ring.py OUT.png [size] [samples]
import bpy, bmesh, addon_utils, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 640; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
import pinkit, scene as S
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ; sc.render.resolution_y=SZ; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
def M(name,col,rough=.5,metal=0,sheen=0,coat=0,aniso=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Coat Weight'].default_value=coat; b.inputs['Anisotropic'].default_value=aniso; return m
def noisy(name,c0,c1,scale,rough,bump=.2,bs=400):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=8
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(*c0,1); cr.color_ramp.elements[1].color=(*c1,1); nt.links.new(n.outputs['Fac'],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Base Color'])
    n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bs; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump
    nt.links.new(n2.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rough; return m
SATIN=M('satin',(.32,.02,.03),.18,0,.3,.4,.7); TRIM=M('trim',(.75,.6,.25),.25,0,.2,.2,.6)
TOWEL=noisy('towel',(.72,.72,.7),(.86,.86,.84),40,.95,.6,900); CANVAS=noisy('canvas',(.45,.43,.4),(.62,.6,.56),3,.9,.15,300)
LEATHER=M('glove',(.45,.02,.02),.3,0,0,.5); ROPE=M('rope',(.75,.73,.7),.5); PAD=M('pad',(.12,.12,.13),.35,0,0,.3)
WOOD=noisy('wood',(.18,.1,.05),(.3,.18,.09),6,.55,.1); POST=M('post',(.3,.3,.32),.3,1)
def link(o): bpy.context.collection.objects.link(o); return o
def smooth(o): [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
U=.1; R=lambda h: pinkit.rad(h)*U; Z0=.62   # pin base height (on the stool)
pin=pinkit.make_pin(pinkit.pin_material(white=(.85,.83,.78,1))); pin.location=(0,0,Z0)
# ---- robe: a satin shell from the knees up to the shoulders, open in a V at the front (-y), flaring toward the hem
def robe_r(h):
    r=R(h)+.03
    if h<4.5: r=R(4.5)+.03+(4.5-h)*.018      # hangs straight off the belly, flaring a little to the hem
    if h>7.6: r=max(r,.27-(h-7.6)/1.6*.12)
    return r
def shell(h0,h1,radf,gapf,m,n=96,steps=48,th=.012,name='s'):
    bm=bmesh.new(); rings=[]
    for j in range(steps+1):
        h=h0+(h1-h0)*j/steps; r=radf(h); g=gapf(h); ring=[]
        for k in range(n+1):
            a=-math.pi/2+g+(2*math.pi-2*g)*k/n          # leaves a gap of 2g centered on the front
            ring.append(bm.verts.new((r*math.cos(a),r*math.sin(a),Z0+h*U)))
        rings.append(ring)
    for a,b2 in zip(rings,rings[1:]):
        for k in range(n): bm.faces.new((a[k],a[k+1],b2[k+1],b2[k]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=link(bpy.data.objects.new(name,me))
    md=o.modifiers.new('t','SOLIDIFY'); md.thickness=th; md.offset=1; md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1
    o.data.materials.append(m); return smooth(o)
gap=lambda h: .05 if h<5.6 else .05+((h-5.6)/3.3)**1.3*.55
shell(1.2,8.9,robe_r,gap,SATIN,name='robe')
# shawl collar: a fat rolled band following the V and around the back of the neck
cu=bpy.data.curves.new('col','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.035; cu.bevel_resolution=6; sp=cu.splines.new('POLY'); pts=[]
for j in range(26): h=5.6+3.3*j/25; a=-math.pi/2+gap(h); r=robe_r(h)+.01; pts.append((r*math.cos(a),r*math.sin(a),Z0+h*U))
back=[]; hN=8.95
for k in range(1,24): a=-math.pi/2+gap(hN)+(2*math.pi-2*gap(hN))*k/24; r=robe_r(hN)+.005; back.append((r*math.cos(a),r*math.sin(a),Z0+hN*U))
for j in range(25,-1,-1): h=5.6+3.3*j/25; a=-math.pi/2-gap(h); r=robe_r(h)+.01; back.append((r*math.cos(a),r*math.sin(a),Z0+h*U))
pts+=back; sp.points.add(len(pts)-1)
for i,p in enumerate(pts): sp.points[i].co=(*p,1)
co=link(bpy.data.objects.new('collar',cu)); co.data.materials.append(TRIM)
# belt: a band at the waist, knot + two tails at the front
bpy.ops.mesh.primitive_torus_add(major_radius=robe_r(5.0)+.012,minor_radius=.022,location=(0,0,Z0+5.0*U)); b=bpy.context.object; b.scale=(1,1,.7); b.data.materials.append(TRIM); smooth(b)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.04,location=(.0,-robe_r(5.0)-.02,Z0+.5)); bpy.context.object.data.materials.append(TRIM); smooth(bpy.context.object)
for dx,ln in((-.025,.22),(.03,.17)):
    bpy.ops.mesh.primitive_cube_add(location=(dx,-robe_r(4.0)-.04,Z0+.5-ln/2)); t=bpy.context.object; t.scale=(.022,.008,ln/2); t.rotation_euler=(0,dx*3,0); t.data.materials.append(TRIM)
    md=t.modifiers.new('b','BEVEL'); md.width=.006; md.segments=2
# ---- the corner: stool, padded post, three ropes running back-left and back-right
def box(loc,dim,mat,bev=.01,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc,rotation=rot); o=bpy.context.object; o.scale=dim
    md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3; o.data.materials.append(mat); return o
box((0,0,Z0-.03),(.3,.3,.03),WOOD,.012)
for sx in(-1,1):
    for sy in(-1,1): box((sx*.24,sy*.24,(Z0-.06)/2),(.025,.025,(Z0-.06)/2),WOOD,.006,(sy*.06,-sx*.06,0))
box((0,.24,.2),(.24,.02,.02),WOOD,.005); box((.24,0,.2),(.02,.24,.02),WOOD,.005)
CX,CY=0,.62   # the corner post sits behind the pin
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.06,depth=2.2,location=(CX,CY,1.1)); bpy.context.object.data.materials.append(POST)
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.13,depth=1.45,location=(CX,CY,1.18)); pad=bpy.context.object; md=pad.modifiers.new('b','BEVEL'); md.width=.05; md.segments=4; pad.data.materials.append(PAD); smooth(pad)
for zr in(.62,1.08,1.54):
    for d in((-.7071,-.7071),(.7071,-.7071)):
        ln=6; mid=Vector((CX+d[0]*ln/2,CY+d[1]*ln/2,zr)); bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.03,depth=ln,location=mid,rotation=(math.pi/2,0,math.atan2(d[1],d[0])+math.pi/2))
        bpy.context.object.data.materials.append(ROPE); smooth(bpy.context.object)
# gloves hung by their laces over the top rope, left of the post
def glove(loc,rot):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=.1,location=loc); g=bpy.context.object; g.scale=(1,.85,1.25)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.045,location=(loc[0]+.07,loc[1]-.05,loc[2]+.02)); th=bpy.context.object; th.scale=(.8,.8,1.4)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.075,depth=.12,location=(loc[0],loc[1],loc[2]+.17)); cf=bpy.context.object
    for o in(g,th,cf): o.data.materials.append(LEATHER); smooth(o)
    cf2=cf; md=cf2.modifiers.new('b','BEVEL'); md.width=.02; md.segments=3
    # laces up to the rope
    cu=bpy.data.curves.new('lc','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.006; sp=cu.splines.new('POLY'); sp.points.add(1)
    sp.points[0].co=(loc[0],loc[1],loc[2]+.22,1); sp.points[1].co=(loc[0]+.02,loc[1]+.02,1.54,1); o=link(bpy.data.objects.new('lc',cu)); o.data.materials.append(ROPE)
    for o in(g,th,cf): o.rotation_euler=rot
glove((CX-.42,CY-.44,1.16),(0,0,-.5)); glove((CX-.62,CY-.64,1.2),(0,0,-.2))
# canvas floor, dark arena
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(CANVAS)
S.world((.004,.004,.005),1)
# on-camera flash (small, hard, from just above the lens) + a dim overhead arena light
cam=Vector((-.45,-2.9,.95)); tgt=Vector((-.08,0,1.02))
ld=bpy.data.lights.new('flash','POINT'); ld.energy=320; ld.shadow_soft_size=.05; fo=bpy.data.objects.new('f',ld); link(fo); fo.location=cam+Vector((0,0,.28))
S.area((0,-.3,4.5),(0,0,1),(1,.95,.85),220,1.2)
S.camera(tuple(cam),tuple(tgt),36)
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
