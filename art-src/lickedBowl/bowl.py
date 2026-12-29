# "Licked the Bowl" (#109): a Dutch Golden Age still life. A blue-and-white Delft bowl on a stone ledge, scraped clean, a few streaks
# of milk left, one stray oat ring on the ledge, and the spoon leaning in it, its handle a little bowling pin.
# Window light from the upper left, umber dark behind. Rendered here; paint.py turns it into the oil painting.
# Usage: python bowl.py OUT.png [size] [samples] [view]   view: emblem (square) | wide (1440x264 banner, bowl at the right) | widebg (no bowl)
import bpy, bmesh, addon_utils, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 640; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
import pinkit, scene as S
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
if VIEW=='emblem': sc.render.resolution_x=sc.render.resolution_y=SZ
else: sc.render.resolution_x=1440; sc.render.resolution_y=264
L=lambda nt,a,b: nt.links.new(a,b)
def link(o): bpy.context.collection.objects.link(o); return o
def smooth(o): [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
def M(name,col,rough=.5,metal=0,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; return m
# Delft porcelain: white glaze, cobalt bands at rim and foot, a scrolling wave band between, painted flowers as soft cobalt blobs
def delft():
    m=bpy.data.materials.new('delft'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sep.inputs[0])
    WH=(.86,.85,.8,1); CO=(.02,.06,.32,1)
    zr=nt.nodes.new('ShaderNodeValToRGB'); r=zr.color_ramp; r.interpolation='CONSTANT'
    r.elements[0].position=0; r.elements[0].color=WH; r.elements[1].position=.08; r.elements[1].color=CO
    for p_,c_ in((.1,WH),(.11,CO),(.12,WH),(.86,CO),(.875,WH),(.9,CO),(.97,WH)): e=r.elements.new(p_); e.color=c_
    mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=0; mr.inputs[2].default_value=.56; L(nt,sep.outputs[2],mr.inputs[0]); L(nt,mr.outputs[0],zr.inputs[0])
    at=nt.nodes.new('ShaderNodeMath'); at.operation='ARCTAN2'; L(nt,sep.outputs[1],at.inputs[0]); L(nt,sep.outputs[0],at.inputs[1])
    u=nt.nodes.new('ShaderNodeMath'); u.operation='MULTIPLY_ADD'; u.inputs[1].default_value=1/(2*math.pi); u.inputs[2].default_value=.5; L(nt,at.outputs[0],u.inputs[0])
    vv=nt.nodes.new('ShaderNodeMath'); vv.operation='MULTIPLY'; vv.inputs[1].default_value=1/.56; L(nt,sep.outputs[2],vv.inputs[0])
    cb=nt.nodes.new('ShaderNodeCombineXYZ'); L(nt,u.outputs[0],cb.inputs[0]); L(nt,vv.outputs[0],cb.inputs[1])
    im=nt.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'delft.png')); im.extension='EXTEND'; L(nt,cb.outputs[0],im.inputs[0])
    # only on the outside (normal pointing away from the axis)
    gn=nt.nodes.new('ShaderNodeNewGeometry'); dot=nt.nodes.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'; flat=nt.nodes.new('ShaderNodeVectorMath'); flat.operation='MULTIPLY'; flat.inputs[1].default_value=(1,1,0); L(nt,tc.outputs['Object'],flat.inputs[0]); L(nt,gn.outputs['Normal'],dot.inputs[0]); L(nt,flat.outputs[0],dot.inputs[1])
    out=nt.nodes.new('ShaderNodeMath'); out.operation='GREATER_THAN'; out.inputs[1].default_value=0; L(nt,dot.outputs['Value'],out.inputs[0])
            # the bands also only outside
    fin=nt.nodes.new('ShaderNodeMix'); fin.data_type='RGBA'; L(nt,out.outputs[0],fin.inputs['Factor']); fin.inputs[6].default_value=WH; L(nt,im.outputs[0],fin.inputs[7])
    L(nt,fin.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.12; b.inputs['Coat Weight'].default_value=.6; b.inputs['Subsurface Weight'].default_value=.08; return m
DELFT=delft(); STONE=bpy.data.materials.new('stone'); STONE.use_nodes=True
nt=STONE.node_tree; b=nt.nodes['Principled BSDF']; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=6; n.inputs['Detail'].default_value=10
cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.02,.014,.009,1); cr.color_ramp.elements[1].color=(.06,.042,.026,1); L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7
WALL=bpy.data.materials.new('wall'); WALL.use_nodes=True; nt=WALL.node_tree; b=nt.nodes['Principled BSDF']; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.5; n.inputs['Detail'].default_value=6
cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.01,.007,.004,1); cr.color_ramp.elements[1].color=(.035,.025,.012,1); L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95
SILVER=M('silver',(.8,.78,.74),.18,1); MILK=M('milk',(.9,.88,.82),.15); MILK.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.5
OAT=bpy.data.materials.new('oat'); OAT.use_nodes=True; nt=OAT.node_tree; b=nt.nodes['Principled BSDF']; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60
cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.35,.18,.05,1); cr.color_ramp.elements[1].color=(.62,.4,.14,1); L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8
bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
BX=0 if VIEW=='emblem' else 0
# ---- the ledge (stone slab with a front edge) and the wall
bpy.ops.mesh.primitive_cube_add(location=(0,.6,-.4)); o=bpy.context.object; o.scale=(30,1.6,.4); md=o.modifiers.new('b','BEVEL'); md.width=.03; md.segments=3; o.data.materials.append(STONE)
bpy.ops.mesh.primitive_plane_add(size=80,location=(0,3,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(WALL)
BOWL=[]
if VIEW!='widebg':
    # bowl: thin-walled lathe, foot ring, flared rim
    prof=[(0,.0),(.28,0),(.3,.05),(.33,.06),(.5,.17),(.64,.34),(.7,.5),(.715,.53),(.73,.545),(.715,.555),(.69,.53),(.67,.5),(.61,.34),(.47,.17),(.3,.09),(0,.08)]
    bm=bmesh.new(); N=128; rings=[]
    for (r,z) in prof: rings.append([bm.verts.new((r*math.cos(2*math.pi*k/N),r*math.sin(2*math.pi*k/N),z)) for k in range(N)])
    for a,b2 in zip(rings,rings[1:]):
        for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
    me=bpy.data.meshes.new('bowl'); bm.to_mesh(me); bowl=link(bpy.data.objects.new('bowl',me)); md=bowl.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2
    bowl.data.materials.append(DELFT); smooth(bowl); BOWL.append(bowl)
    # what's left: three drops of milk at the bottom
    for x,y,r in((.05,.08,.035),(-.1,-.04,.022),(.12,-.1,.016)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,.085)); o=bpy.context.object; o.scale=(1.3,1,.25); o.data.materials.append(MILK); smooth(o); BOWL.append(o)
    # the spoon: silver bowl and neck, the handle a little bowling pin; leaning in, handle up to the right
    sp=bpy.data.objects.new('spoon',None); link(sp)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.1,location=(0,0,0)); s=bpy.context.object; s.scale=(1.45,1,.32)
    bm=bmesh.new(); bm.from_mesh(s.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>.0],context='VERTS'); bm.to_mesh(s.data)
    md=s.modifiers.new('t','SOLIDIFY'); md.thickness=.008; s.data.materials.append(SILVER); smooth(s); s.parent=sp
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.014,depth=.28,location=(.27,0,.01),rotation=(0,math.pi/2,0)); s2=bpy.context.object; s2.data.materials.append(SILVER); smooth(s2); s2.parent=sp
    pin=pinkit.make_pin(pinkit.pin_material(white=(.84,.82,.76,1)),U=.044); pin.rotation_euler=(0,math.pi/2,0); pin.location=(.4,0,.01); pin.parent=sp
    sp.scale=(1.05,1.05,1.05); sp.location=(.02,-.08,.12); sp.rotation_euler=(0,math.radians(-52),math.radians(-24)); BOWL+=[s,s2,pin]
    # one oat ring on the ledge, a drop of milk
    bpy.ops.mesh.primitive_torus_add(major_radius=.05,minor_radius=.024,location=(-.85,-.42,.024),rotation=(.15,.1,0)); o=bpy.context.object; o.data.materials.append(OAT); smooth(o)
    md=o.modifiers.new('d','DISPLACE'); tx=bpy.data.textures.new('t','CLOUDS'); tx.noise_scale=.03; md.texture=tx; md.strength=.008; BOWL.append(o)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.035,location=(-.55,-.62,0)); o=bpy.context.object; o.scale=(1.4,1,.22); o.data.materials.append(MILK); smooth(o); BOWL.append(o)
    if VIEW=='wide':
        for o in BOWL:
            if o.parent is None: o.location.x+=0
S.world((.002,.0015,.001),1)
# window light, upper left, warm; nothing else but a faint bounce
kl=S.area((-2.6,-1.9,2.8),(0,0,.3),(1,.86,.66),85,1.0); kl.data.spread=math.radians(38)
S.area((-1.5,-1,3),(-.8,3,.8),(1,.8,.6),120,2)
S.area((3,-3,.6),(0,0,.2),(.6,.5,.4),18,3)
if VIEW=='emblem': S.camera((.15,-3.9,1.6),(.05,0,.4),66)
else:
    # banner: long ledge, the bowl ends up near the right end of the frame
    a=S.camera((-2.0,-9.5,1.3),(-2.0,0,.52),50)
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
