# "Two in the Pink, One in the Stink" (#110): macro studio shot of a ball's grip. Dark pearl coverstock,
# glossy pink urethane finger inserts, a crusted brown thumb slug. Ball-ad lighting (soft key, two colored rims).
# Usage: python grip.py OUT.png [size] [samples]
import bpy, addon_utils, sys, math
from mathutils import Vector, Quaternion
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 800; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 96
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=sc.render.resolution_y=SZ; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.004,.004,.006,1)
def nodes(m): m.use_nodes=True; return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
# coverstock: black pearl with a teal/plum swirl and fine pearl flecks under a clear coat
cov=bpy.data.materials.new('cov'); N,L,b=nodes(cov)
tc=N.new('ShaderNodeTexCoord'); ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=2.2; ns.inputs['Detail'].default_value=6; ns.inputs['Distortion'].default_value=3.5
L.new(tc.outputs['Object'],ns.inputs['Vector'])
wv=N.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=1.2; wv.inputs['Distortion'].default_value=14; wv.inputs['Detail'].default_value=5
L.new(ns.outputs['Color'],wv.inputs['Vector'])
cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements
e[0].position=.2; e[0].color=(.003,.004,.006,1); e[1].position=.95; e[1].color=(.012,.07,.085,1)
e2=e.new(.55); e2.color=(.03,.008,.04,1)
L.new(wv.outputs['Fac'],cr.inputs[0]); L.new(cr.outputs[0],b.inputs['Base Color'])
vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=900; L.new(tc.outputs['Object'],vo.inputs['Vector'])
fl=N.new('ShaderNodeMapRange'); fl.inputs[1].default_value=.0; fl.inputs[2].default_value=.06; fl.inputs[3].default_value=.85; fl.inputs[4].default_value=0
L.new(vo.outputs['Distance'],fl.inputs[0]); L.new(fl.outputs[0],b.inputs['Metallic'])
b.inputs['Roughness'].default_value=.28; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03
# pink urethane insert
pink=bpy.data.materials.new('pink'); N,L,b=nodes(pink); b.inputs['Base Color'].default_value=(.95,.16,.42,1); b.inputs['Roughness'].default_value=.18
b.inputs['Coat Weight'].default_value=.6; b.inputs['Subsurface Weight'].default_value=.25; b.inputs['Subsurface Radius'].default_value=(.4,.1,.15)
# crusted brown slug: matte, cracked, flaky lighter crust patches
brn=bpy.data.materials.new('brn'); N,L,b=nodes(brn); tc=N.new('ShaderNodeTexCoord')
n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=60; n1.inputs['Detail'].default_value=10; n1.inputs['Roughness'].default_value=.75
L.new(tc.outputs['Object'],n1.inputs['Vector'])
v1=N.new('ShaderNodeTexVoronoi'); v1.feature='DISTANCE_TO_EDGE'; v1.inputs['Scale'].default_value=45; L.new(tc.outputs['Object'],v1.inputs['Vector'])
c1=N.new('ShaderNodeValToRGB'); e=c1.color_ramp.elements; e[0].position=.36; e[0].color=(.09,.045,.016,1); e[1].position=.66; e[1].color=(.32,.18,.07,1)
L.new(n1.outputs['Fac'],c1.inputs[0]); L.new(c1.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85
mx=N.new('ShaderNodeMath'); mx.operation='MULTIPLY'; mx.inputs[1].default_value=1.0
cl=N.new('ShaderNodeMapRange'); cl.inputs[1].default_value=0; cl.inputs[2].default_value=.05; L.new(v1.outputs['Distance'],cl.inputs[0])
ad=N.new('ShaderNodeMath'); ad.operation='ADD'; L.new(cl.outputs[0],ad.inputs[0]); L.new(n1.outputs['Fac'],ad.inputs[1])
bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.01; L.new(ad.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
dark=bpy.data.materials.new('dark'); N,L,b=nodes(dark); b.inputs['Base Color'].default_value=(.01,.008,.008,1); b.inputs['Roughness'].default_value=.6
# ball
bpy.ops.mesh.primitive_uv_sphere_add(segments=320,ring_count=160,radius=1); ball=bpy.context.object; ball.data.materials.append(cov)
[setattr(p,'use_smooth',True) for p in ball.data.polygons]
# grip in the tangent plane at the north pole: two finger holes, thumb below (span ~ 1 unit, like 4.25in on a ball)
HOLES=[(-.2,.30,.104,pink,'f'),(.2,.30,.104,pink,'f'),(0,-.42,.128,brn,'t')]
def place(o,u,v,depth):
    d=Vector((u,v,1)).normalized(); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d); o.location=d*(1-depth/2+.02)
for u,v,r,m,k in HOLES:
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=.9); c=bpy.context.object; place(c,u,v,.9); c.hide_render=c.hide_viewport=True
    md=ball.modifiers.new('h','BOOLEAN'); md.operation='DIFFERENCE'; md.object=c; md.solver='EXACT'
    # insert = tube flush with the surface
    t=.035 if k=='f' else .045
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r-.001,depth=.34); o=bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r-t,depth=.5); inn=bpy.context.object; inn.hide_render=inn.hide_viewport=True
    md=o.modifiers.new('i','BOOLEAN'); md.operation='DIFFERENCE'; md.object=inn; md.solver='EXACT'
    bv=o.modifiers.new('b','BEVEL'); bv.width=.006; bv.segments=3
    o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in o.data.polygons]
    for q in (o,inn): place(q,u,v,.34)
    # trim the insert to the ball surface
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256,ring_count=128,radius=1.0); s=bpy.context.object; s.hide_render=s.hide_viewport=True
    md=o.modifiers.new('t','BOOLEAN'); md.operation='INTERSECT'; md.object=s; md.solver='EXACT'
    # bottom of the hole: dark
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=.02); bt=bpy.context.object; bt.data.materials.append(dark)
    d=Vector((u,v,1)).normalized(); bt.rotation_mode='QUATERNION'; bt.rotation_quaternion=Vector((0,0,1)).rotation_difference(d); bt.location=d*(1-.7)
    if k=='t':  # crust spilling over the lip of the thumb hole
        bpy.ops.mesh.primitive_torus_add(major_radius=r-.012,minor_radius=.013,major_segments=64,minor_segments=10); cr2=bpy.context.object
        dsp=cr2.modifiers.new('d','DISPLACE'); tx=bpy.data.textures.new('cn','CLOUDS'); tx.noise_scale=.09; tx.noise_depth=1; dsp.texture=tx; dsp.strength=.028; dsp.mid_level=.6
        cr2.data.materials.append(brn); cr2.rotation_mode='QUATERNION'; cr2.rotation_quaternion=Vector((0,0,1)).rotation_difference(d); cr2.location=d*1.0
        cr2.scale=(1,1,.3)
# lights: ball-ad studio
def area(name,loc,size,col,en,sy=None):
    l=bpy.data.lights.new(name,'AREA'); l.color=col; l.energy=en
    if sy: l.shape='RECTANGLE'; l.size=size; l.size_y=sy
    else: l.shape='DISK'; l.size=size
    o=bpy.data.objects.new(name,l); sc.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector((0,0,.6))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
area('key',(-4.6,2.2,2.2),.45,(1,.96,.92),380,6)     # long strip, grazing from the left
#area('top',(1.0,4.2,3.6),.35,(1,.97,.95),200,5)       # second strip behind, catches the top edge
area('rimM',(3.6,2.4,.8),.4,(1,.25,.6),320,4)
area('rimC',(-3.2,3.2,-.2),.4,(.2,.8,1),380,4)
area('fill',(4,-3,2),6,(.85,.88,1),40)
# a small raking spot on the grip: lights the inserts and the crust, leaves only a pin-point highlight
sp=bpy.data.lights.new('spot','SPOT'); sp.energy=260; sp.spot_size=math.radians(26); sp.spot_blend=.6; sp.shadow_soft_size=.05; sp.color=(1,.93,.85)
so=bpy.data.objects.new('spot',sp); sc.collection.objects.link(so); so.location=(-2.2,-2.6,2.6)
so.rotation_euler=(Vector((0,-.1,1))-so.location).to_track_quat('-Z','Y').to_euler()
# camera: tilted 3/4 so the grip sits diagonal (no face), shallow focus on the grip
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.lens=85; cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=5.6
G=Vector((0,-.04,1)).normalized()            # grip centre on the surface
side=Vector((.5,-1,0)).normalized(); dirv=(G*math.cos(math.radians(34))+side*math.sin(math.radians(34))).normalized()
D=float(sys.argv[4]) if len(sys.argv)>4 else 3.4
cam.location=G+dirv*D; tgt=G*.97; cam.rotation_mode='QUATERNION'
cam.rotation_quaternion=(tgt-cam.location).to_track_quat('-Z','Y')@Quaternion((0,0,1),math.radians(float(sys.argv[5]) if len(sys.argv)>5 else 28))
cam.data.dof.focus_distance=(tgt-cam.location).length
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
