# Emblem "Part of a Balanced Breakfast", 3D redo (Nick, Dec 22 2026: "same idea, better craft").
# A real cardboard cereal box, a fist punched out through the front, torn flaps bent outward, oat rings spilling.
# Usage: python render.py FRONT.png SIDE.png OUT.png [size] [samples]   (prints from box_print.py; then emblem_out.py)
# Banner layer: BANNER=1 python render.py PANEL.png SIDE.png OUT.png 528 SAMPLES -> a flat front panel (2:1) seen straight on, fist punched out of it
import bpy, bmesh, addon_utils, sys, math, random, os
BANNER=bool(os.environ.get('BANNER'))
from mathutils import Vector, Matrix
FRONT,SIDE,OUT=sys.argv[1:4]; SZ=int(sys.argv[4]) if len(sys.argv)>4 else 512; SMP=int(sys.argv[5]) if len(sys.argv)>5 else 48
addon_utils.enable('cycles')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ; sc.render.resolution_y=SZ//2 if BANNER else SZ; sc.render.film_transparent=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'
R=random.Random(4)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; build(nt,b); return m
def link(nt,a,b): nt.links.new(a,b)
def tex_coord_map(nt,img,u_axis,v_axis,u_scale,u_off,v_scale,v_off):
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); link(nt,tc.outputs['Object'],sep.inputs[0])
    def lin(ax,s,o):
        m1=nt.nodes.new('ShaderNodeMath'); m1.operation='MULTIPLY_ADD'; link(nt,sep.outputs[ax],m1.inputs[0]); m1.inputs[1].default_value=s; m1.inputs[2].default_value=o; return m1
    cm=nt.nodes.new('ShaderNodeCombineXYZ'); link(nt,lin(u_axis,u_scale,u_off).outputs[0],cm.inputs[0]); link(nt,lin(v_axis,v_scale,v_off).outputs[0],cm.inputs[1])
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); t.extension='EXTEND'; link(nt,cm.outputs[0],t.inputs[0]); return t
BW,BH,BD=(5.28,2.64,.5) if BANNER else (2.0,3.0,0.72)   # box: x -1..1, z 0..3, y -BD/2..BD/2, front faces -Y
def print_front(nt,b):
    t=tex_coord_map(nt,FRONT,'X','Z',1/BW,.5,1/BH,0); link(nt,t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.38
    b.inputs['Coat Weight'].default_value=.15
def print_side(nt,b):
    t=tex_coord_map(nt,SIDE,'Y','Z',1/BD,.5,1/BH,0); link(nt,t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.42
def solid(col,rough=.5):
    def f(nt,b): b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    return f
def cardboard(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60; n.inputs['Detail'].default_value=8
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.42,.31,.19,1); cr.color_ramp.elements[1].color=(.66,.52,.34,1)
    link(nt,n.outputs['Fac'],cr.inputs[0]); link(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; link(nt,n.outputs['Fac'],bp.inputs['Height']); link(nt,bp.outputs[0],b.inputs['Normal'])
M_FRONT=mat('front',print_front); M_SIDE=mat('side',print_side); M_TOP=mat('top',solid((.75,.05,.06),.45)); M_CARD=mat('card',cardboard)
def flapmat(nt,b):
    # printed red on the outside face, raw cardboard on the inside (backfacing)
    geo=nt.nodes.new('ShaderNodeNewGeometry'); mix=nt.nodes.new('ShaderNodeMix'); mix.data_type='RGBA'
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.42,.31,.19,1); cr.color_ramp.elements[1].color=(.66,.52,.34,1); link(nt,n.outputs['Fac'],cr.inputs[0])
    mix.inputs['B'].default_value=(.62,.04,.06,1); link(nt,cr.outputs[0],mix.inputs['A']); link(nt,geo.outputs['Backfacing'],mix.inputs['Factor'])
    link(nt,mix.outputs['Result'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6
M_FLAP=mat('flap',flapmat)
M_DARK=mat('dark',solid((.05,.03,.02),.9))
def skin(nt,b):
    b.inputs['Base Color'].default_value=(.55,.24,.13,1); b.inputs['Roughness'].default_value=.5
    b.inputs['Subsurface Weight'].default_value=.35; b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=.06
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=180; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.08
    link(nt,n.outputs['Fac'],bp.inputs['Height']); link(nt,bp.outputs[0],b.inputs['Normal'])
M_SKIN=mat('skin',skin)
def oat(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=40; n.inputs['Detail'].default_value=6
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.38,.14,.02,1); cr.color_ramp.elements[1].color=(.72,.38,.08,1)
    link(nt,n.outputs['Fac'],cr.inputs[0]); link(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; link(nt,n.outputs['Fac'],bp.inputs['Height']); link(nt,bp.outputs[0],b.inputs['Normal'])
M_OAT=mat('oat',oat)

# --- the box, with the hole cut as a pocket
HC=Vector((0,-BD/2,BH/2)); HR=.86 if BANNER else .7
bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(BW,BD,BH),verts=bm.verts); bmesh.ops.translate(bm,vec=(0,0,BH/2),verts=bm.verts)
me=bpy.data.meshes.new('box'); bm.to_mesh(me); box=bpy.data.objects.new('box',me); bpy.context.collection.objects.link(box)
for m in (M_FRONT,M_SIDE,M_TOP,M_DARK): me.materials.append(m)
for p in me.polygons:
    n=p.normal; p.material_index=0 if n.y<-.9 else 1 if abs(n.x)>.9 else 2
bv=box.modifiers.new('bev','BEVEL'); bv.width=.012; bv.segments=2
# jagged cutter prism
pts=[]; N=28
for k in range(N):
    a=2*math.pi*k/N; r=HR*(1+R.uniform(-.13,.13)*(1 if k%2 else .4)); pts.append((HC.x+r*math.cos(a),HC.z+r*.95*math.sin(a)))
bm=bmesh.new(); vs=[]
for y in (-BD/2-.2,-BD/2+.25):
    vs.append([bm.verts.new((x,y,z)) for x,z in pts])
bm.faces.new(vs[0][::-1]); bm.faces.new(vs[1])
for k in range(N): bm.faces.new((vs[0][k],vs[0][(k+1)%N],vs[1][(k+1)%N],vs[1][k]))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
cm=bpy.data.meshes.new('cut'); bm.to_mesh(cm); cut=bpy.data.objects.new('cut',cm); bpy.context.collection.objects.link(cut); cm.materials.append(M_DARK); cut.hide_render=True; cut.hide_viewport=True
bo=box.modifiers.new('hole','BOOLEAN'); bo.object=cut; bo.operation='DIFFERENCE'; bo.material_mode='TRANSFER'
bo2=box.modifiers.move(box.modifiers.find('hole'),0)
# --- torn flaps: thin wedges hinged on the rim, bent out toward the camera
for k in range(N):
    if R.random()<.25: continue
    a0=2*math.pi*k/N; a1=2*math.pi*(k+1)/N; p0=Vector((pts[k][0],-BD/2,pts[k][1])); p1=Vector((pts[(k+1)%N][0],-BD/2,pts[(k+1)%N][1]))
    mid=(p0+p1)/2; out=Vector((mid.x-HC.x,0,mid.z-HC.z)).normalized(); L=R.uniform(.2,.38)
    tip=mid+out*L*.55+Vector((0,-L*.75,0))+Vector((out.z,0,-out.x))*R.uniform(-.06,.06)
    # ragged torn edge from p0 up to the tip and back down to p1
    edge=[p0]
    for t in (.3,.55,.8):
        q=p0+(tip-p0)*t; edge.append(q+Vector((R.uniform(-.025,.025),R.uniform(-.02,.02),R.uniform(-.025,.025))))
    edge.append(tip)
    for t in (.75,.5,.25):
        q=p1+(tip-p1)*t; edge.append(q+Vector((R.uniform(-.025,.025),R.uniform(-.02,.02),R.uniform(-.025,.025))))
    edge.append(p1)
    bm=bmesh.new(); v=[bm.verts.new(q) for q in edge]; bm.faces.new(v); bmesh.ops.triangulate(bm,faces=bm.faces)
    fm=bpy.data.meshes.new('flap'); bm.to_mesh(fm); fo=bpy.data.objects.new('flap',fm); bpy.context.collection.objects.link(fo); fm.materials.append(M_FLAP)
    so=fo.modifiers.new('s','SOLIDIFY'); so.thickness=.014
# --- the fist: primitives joined, voxel remeshed into one hand, smoothed
parts=[]
def rbox(loc,size,rot=(0,0,0),bev=.09):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size
    bpy.ops.object.transform_apply(scale=True); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; b.limit_method='NONE'
    parts.append(o); return o
FX,FY,FZ=0.0,-.86,BH/2; FS=1.32 if BANNER else .95   # fist center + scale, front face toward -Y
def tube(points,radius,taper=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=radius*FS; cu.bevel_resolution=6; cu.resolution_u=16; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(points)-1)
    for bp,(x,y,z) in zip(sp.bezier_points,points): bp.co=(FX+x*FS,FY+y*FS,FZ+z*FS); bp.handle_left_type=bp.handle_right_type='AUTO'
    if taper:
        for bp,t in zip(sp.bezier_points,taper): bp.radius=t
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); parts.append(bpy.context.object)
# four curled fingers: knuckle -> middle joint (the front you see) -> down -> tip tucked back under
for x,dz,rad in ((-.335,-.03,.098),(-.11,.04,.104),(.115,.02,.103),(.335,-.06,.092)):
    tube([(x,.2,.24+dz),(x,-.16,.24+dz),(x,-.25,.08+dz*.6),(x,-.17,-.12),(x,.0,-.15)],rad,[1,1.04,1,.92,.85])
rbox((FX,FY+.32*FS,FZ+.05*FS),(.9*FS,.42*FS,.5*FS),bev=.16*FS)            # back of the hand
rbox((FX+.02*FS,FY+.18*FS,FZ-.26*FS),(.84*FS,.42*FS,.3*FS),bev=.13*FS)       # heel of the palm
tube([(-.5,.12,-.02),(-.4,-.24,-.13),(-.12,-.36,-.13),(.12,-.33,-.1)],.105,[1.25,1.1,.95,.85])   # thumb across the front
bpy.ops.mesh.primitive_cylinder_add(radius=.29,depth=1.0,location=(FX,FY+.8,FZ-.02),rotation=(math.radians(90),0,0)); parts.append(bpy.context.object)  # wrist into the hole
for o in parts: bpy.context.view_layer.objects.active=o; [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join(); fist=bpy.context.object
rm=fist.modifiers.new('r','REMESH'); rm.mode='VOXEL'; rm.voxel_size=.008
sm=fist.modifiers.new('s','SMOOTH'); sm.iterations=2; sm.factor=.5
fist.modifiers.new('sub','SUBSURF').levels=1
fist.data.materials.append(M_SKIN); bpy.ops.object.shade_smooth()
# thumbnail
bpy.ops.mesh.primitive_uv_sphere_add(radius=.06,location=(FX+.1*FS,FY-.4*FS,FZ-.09*FS)); nail=bpy.context.object; nail.scale=(1.0,.3,.75)
nail.data.materials.append(mat('nail',solid((.72,.42,.34),.22))); bpy.ops.object.shade_smooth()
# --- oat rings flying out of the hole
for i in range(11):
    a=R.uniform(0,2*math.pi); d=R.uniform(.62,1.05)
    loc=(HC.x+d*math.cos(a)*1.1,-BD/2-R.uniform(.2,1.0),HC.z+d*math.sin(a)*1.05)
    bpy.ops.mesh.primitive_torus_add(major_radius=.068,minor_radius=.029,location=loc,rotation=(R.uniform(0,6),R.uniform(0,6),R.uniform(0,6)))
    o=bpy.context.object; o.data.materials.append(M_OAT); bpy.ops.object.shade_smooth()
# everything tilts together a little for energy
root=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(root)
for o in list(bpy.context.collection.objects):
    if o is not root and o.parent is None: o.parent=root
root.rotation_euler=(0,0,0) if BANNER else (math.radians(3),0,math.radians(-34))
if BANNER:
    bpy.ops.object.select_all(action='DESELECT'); fist.select_set(True); bpy.context.view_layer.objects.active=fist; bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY')
    nail.parent=fist; nail.matrix_parent_inverse=fist.matrix_world.inverted(); fist.rotation_euler=(math.radians(8),0,math.radians(-14))
# --- camera + light
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera=cam
if BANNER:
    cam.data.type='ORTHO'; cam.data.ortho_scale=BW; cam.location=(0,-10,BH/2); cam.rotation_euler=(math.radians(90),0,0)
else:
    cam.location=(-3.4,-9.4,4.2); cam.data.lens=78
    d=Vector((0.05,0,1.42))-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.rotation_euler.y+=math.radians(-4)
def area(loc,power,size,col=(1,1,1)):
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA')); l.data.energy=power; l.data.size=size; l.data.color=col; l.location=loc
    l.rotation_euler=(Vector((0,0,1.4))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(l)
area((-4,-5,6),1600,3.5,(1,.95,.88)); area((5,-3,2),300,3,(.8,.88,1)); area((1,5,5),700,2,(1,.9,.8))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=.35
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
